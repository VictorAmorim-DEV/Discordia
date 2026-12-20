//! Servidor do Discórdia: roda no PC de quem hospeda.
//! - WebSocket (/ws): contas, canais, mensagens, presença, sinalização das chamadas
//! - HTTP: envio e download de arquivos sem limite de tamanho (gravados em disco, em streaming)
//! Áudio, câmera e tela vão direto entre os participantes (WebRTC); o servidor só "apresenta" eles.

use axum::{
    body::Body,
    extract::{
        ws::{Message, WebSocket, WebSocketUpgrade},
        DefaultBodyLimit, Path, Query, Request, State,
    },
    http::{header, HeaderValue, StatusCode},
    response::{IntoResponse, Response},
    routing::{get, post},
    Json, Router,
};
use futures::{SinkExt, StreamExt};
use rand::{distributions::Alphanumeric, Rng};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::{
    collections::HashMap,
    io::Write,
    path::PathBuf,
    sync::{
        atomic::{AtomicU64, Ordering},
        Arc, Mutex,
    },
    time::{SystemTime, UNIX_EPOCH},
};
use tokio::{io::AsyncWriteExt, sync::mpsc};
use tower::ServiceExt;
use tower_http::{cors::CorsLayer, services::ServeDir, services::ServeFile};

const MAX_VOICE: usize = 10;

#[derive(Serialize, Deserialize, Clone)]
pub struct Channel {
    pub id: String,
    pub name: String,
    pub kind: String, // "text" | "voice"
}

#[derive(Serialize, Deserialize, Clone)]
pub struct Member {
    pub uid: String,
    pub name: String,
    pub age: u32,
    pub last_seen: u64,
}

#[derive(Serialize, Deserialize, Clone)]
pub struct FileMeta {
    pub id: String,
    pub name: String,
    pub size: u64,
    pub mime: String,
}

#[derive(Serialize, Deserialize, Clone)]
pub struct Msg {
    pub id: u64,
    pub channel: String,
    pub uid: String,
    pub ts: u64,
    #[serde(default)]
    pub text: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub file: Option<FileMeta>,
    #[serde(default)]
    pub deleted: bool,
}

#[derive(Serialize, Deserialize)]
struct Persist {
    name: String,
    invite_key: String,
    owner_token: String,
    channels: Vec<Channel>,
    members: HashMap<String, Member>,
    next_id: u64,
    #[serde(default = "default_ice")]
    ice_servers: Value,
}

fn default_ice() -> Value {
    json!([{ "urls": ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"] }])
}

struct Client {
    uid: String,
    owner: bool,
    tx: mpsc::UnboundedSender<String>,
    voice: Option<String>,
    vstate: Value,
}

struct Data {
    p: Persist,
    msgs: HashMap<String, Vec<Msg>>,
    files: HashMap<String, FileMeta>,
    clients: HashMap<u64, Client>,
}

struct Inner {
    dir: PathBuf,
    data: Mutex<Data>,
    conn_seq: AtomicU64,
    key: String,
}

type Shared = Arc<Inner>;

pub struct Config {
    pub data_dir: PathBuf,
    pub port: u16,
    pub name: String,
    /// Pasta com a interface (opcional): serve o app pelo navegador, útil para testes.
    pub ui_dir: Option<PathBuf>,
}

pub struct ServerHandle {
    pub port: u16,
    pub invite_key: String,
    pub owner_token: String,
    pub name: String,
    stop: Option<tokio::sync::oneshot::Sender<()>>,
}

impl ServerHandle {
    pub fn stop(&mut self) {
        if let Some(s) = self.stop.take() {
            let _ = s.send(());
        }
    }
}

fn now() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis() as u64).unwrap_or(0)
}

fn rand_str(n: usize) -> String {
    rand::thread_rng().sample_iter(&Alphanumeric).take(n).map(char::from).collect()
}

fn clean(s: &str, max: usize) -> String {
    s.chars().filter(|c| !c.is_control() || *c == '\n').take(max).collect::<String>().trim().to_string()
}

fn chan_name(s: &str, kind: &str) -> String {
    let s = clean(s, 32);
    if kind == "text" {
        let s: String = s
            .to_lowercase()
            .chars()
            .map(|c| if c.is_whitespace() { '-' } else { c })
            .filter(|c| c.is_alphanumeric() || *c == '-' || *c == '_')
            .collect();
        if s.is_empty() { "canal".into() } else { s }
    } else if s.is_empty() {
        "Voz".into()
    } else {
        s
    }
}

impl Inner {
    fn save_state(&self, d: &Data) {
        let tmp = self.dir.join("state.json.tmp");
        if let Ok(txt) = serde_json::to_string_pretty(&d.p) {
            if std::fs::write(&tmp, txt).is_ok() {
                let _ = std::fs::rename(&tmp, self.dir.join("state.json"));
            }
        }
    }
    fn append_log(&self, line: &Value) {
        if let Ok(mut f) = std::fs::OpenOptions::new().create(true).append(true).open(self.dir.join("messages.jsonl")) {
            let _ = writeln!(f, "{}", line);
        }
    }
    fn files_dir(&self) -> PathBuf {
        self.dir.join("files")
    }
}

fn load(dir: &PathBuf, name: &str) -> Result<Data, String> {
    std::fs::create_dir_all(dir.join("files")).map_err(|e| format!("Não consegui criar a pasta do servidor: {e}"))?;
    let sp = dir.join("state.json");
    let p: Persist = if sp.exists() {
        let txt = std::fs::read_to_string(&sp).map_err(|e| e.to_string())?;
        serde_json::from_str(&txt).map_err(|e| format!("state.json inválido: {e}"))?
    } else {
        Persist {
            name: clean(name, 40),
            invite_key: rand_str(16),
            owner_token: rand_str(32),
            channels: vec![
                Channel { id: rand_str(8), name: "geral".into(), kind: "text".into() },
                Channel { id: rand_str(8), name: "jogos".into(), kind: "text".into() },
                Channel { id: rand_str(8), name: "Sala de voz".into(), kind: "voice".into() },
                Channel { id: rand_str(8), name: "Jogando".into(), kind: "voice".into() },
            ],
            members: HashMap::new(),
            next_id: 1,
            ice_servers: default_ice(),
        }
    };
    let mut msgs: HashMap<String, Vec<Msg>> = HashMap::new();
    let mut files = HashMap::new();
    if let Ok(txt) = std::fs::read_to_string(dir.join("messages.jsonl")) {
        let mut all: Vec<Msg> = Vec::new();
        let mut idx: HashMap<u64, usize> = HashMap::new();
        for line in txt.lines() {
            let Ok(v) = serde_json::from_str::<Value>(line) else { continue };
            if v.get("del").is_some() {
                if let Some(i) = v["del"].as_u64().and_then(|id| idx.get(&id).copied()) {
                    all[i].deleted = true;
                    all[i].text.clear();
                    all[i].file = None;
                }
            } else if let Ok(m) = serde_json::from_value::<Msg>(v) {
                idx.insert(m.id, all.len());
                all.push(m);
            }
        }
        for m in all {
            if m.deleted {
                continue;
            }
            if let Some(f) = &m.file {
                files.insert(f.id.clone(), f.clone());
            }
            msgs.entry(m.channel.clone()).or_default().push(m);
        }
    }
    Ok(Data { p, msgs, files, clients: HashMap::new() })
}

pub async fn start(cfg: Config) -> Result<ServerHandle, String> {
    let data = load(&cfg.data_dir, &cfg.name)?;
    let key = data.p.invite_key.clone();
    let owner = data.p.owner_token.clone();
    let name = data.p.name.clone();
    let inner = Arc::new(Inner { dir: cfg.data_dir.clone(), data: Mutex::new(data), conn_seq: AtomicU64::new(1), key: key.clone() });
    {
        let d = inner.data.lock().unwrap();
        inner.save_state(&d);
    }
    let mut app = Router::new()
        .route("/ws", get(ws_handler))
        .route("/api/info", get(info))
        .route("/api/upload", post(upload))
        .route("/api/file/:id", get(file))
        .layer(DefaultBodyLimit::disable())
        .layer(CorsLayer::permissive())
        .with_state(inner.clone());
    if let Some(ui) = cfg.ui_dir {
        app = app.fallback_service(ServeDir::new(ui));
    }
    let listener = tokio::net::TcpListener::bind(("0.0.0.0", cfg.port))
        .await
        .map_err(|e| format!("Não consegui abrir a porta {}: {e}", cfg.port))?;
    let port = listener.local_addr().map(|a| a.port()).unwrap_or(cfg.port);
    let (tx, rx) = tokio::sync::oneshot::channel::<()>();
    tokio::spawn(async move {
        let _ = axum::serve(listener, app)
            .with_graceful_shutdown(async {
                let _ = rx.await;
            })
            .await;
    });
    Ok(ServerHandle { port, invite_key: key, owner_token: owner, name, stop: Some(tx) })
}

#[derive(Deserialize)]
struct KeyQ {
    key: String,
}

async fn info(State(s): State<Shared>, Query(q): Query<KeyQ>) -> Response {
    if q.key != s.key {
        return (StatusCode::UNAUTHORIZED, "chave inválida").into_response();
    }
    let d = s.data.lock().unwrap();
    Json(json!({ "ok": true, "name": d.p.name })).into_response()
}

#[derive(Deserialize)]
struct UpQ {
    key: String,
    uid: String,
    channel: String,
    name: String,
    #[serde(default)]
    mime: String,
}

async fn upload(State(s): State<Shared>, Query(q): Query<UpQ>, body: Body) -> Response {
    if q.key != s.key {
        return (StatusCode::UNAUTHORIZED, "chave inválida").into_response();
    }
    {
        let d = s.data.lock().unwrap();
        if !d.p.members.contains_key(&q.uid) {
            return (StatusCode::FORBIDDEN, "usuário desconhecido").into_response();
        }
        if !d.p.channels.iter().any(|c| c.id == q.channel && c.kind == "text") {
            return (StatusCode::BAD_REQUEST, "canal inválido").into_response();
        }
    }
    let id = uuid::Uuid::new_v4().simple().to_string();
    let path = s.files_dir().join(&id);
    let mut f = match tokio::fs::File::create(&path).await {
        Ok(f) => f,
        Err(e) => return (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    };
    let mut size: u64 = 0;
    let mut stream = body.into_data_stream();
    while let Some(chunk) = stream.next().await {
        let ok = match chunk {
            Ok(c) => {
                size += c.len() as u64;
                f.write_all(&c).await.is_ok()
            }
            Err(_) => false,
        };
        if !ok {
            drop(f);
            let _ = tokio::fs::remove_file(&path).await;
            return (StatusCode::BAD_REQUEST, "envio interrompido ou disco cheio").into_response();
        }
    }
    if f.flush().await.is_err() {
        let _ = tokio::fs::remove_file(&path).await;
        return (StatusCode::INTERNAL_SERVER_ERROR, "erro ao gravar").into_response();
    }
    drop(f);
    let meta = FileMeta {
        id: id.clone(),
        name: { let n = clean(&q.name, 200); if n.is_empty() { "arquivo".into() } else { n } },
        size,
        mime: clean(&q.mime, 100),
    };
    let mut d = s.data.lock().unwrap();
    let mid = d.p.next_id;
    d.p.next_id += 1;
    let m = Msg { id: mid, channel: q.channel.clone(), uid: q.uid.clone(), ts: now(), text: String::new(), file: Some(meta.clone()), deleted: false };
    d.files.insert(id, meta);
    d.msgs.entry(q.channel).or_default().push(m.clone());
    s.append_log(&serde_json::to_value(&m).unwrap());
    s.save_state(&d);
    broadcast(&d, &json!({ "t": "msg", "m": m }), None);
    Json(m).into_response()
}

#[derive(Deserialize)]
struct FileQ {
    key: String,
    #[serde(default)]
    dl: u8,
}

fn pct(s: &str) -> String {
    s.bytes()
        .map(|b| if b.is_ascii_alphanumeric() || b"-_.~".contains(&b) { (b as char).to_string() } else { format!("%{:02X}", b) })
        .collect()
}

async fn file(State(s): State<Shared>, Path(id): Path<String>, Query(q): Query<FileQ>, req: Request) -> Response {
    if q.key != s.key {
        return (StatusCode::UNAUTHORIZED, "chave inválida").into_response();
    }
    if id.is_empty() || !id.chars().all(|c| c.is_ascii_hexdigit()) {
        return StatusCode::NOT_FOUND.into_response();
    }
    let meta = { s.data.lock().unwrap().files.get(&id).cloned() };
    let Some(meta) = meta else { return StatusCode::NOT_FOUND.into_response() };
    let path = s.files_dir().join(&id);
    let mut res = match ServeFile::new(path).oneshot(req).await {
        Ok(r) => r.map(Body::new),
        Err(_) => return StatusCode::INTERNAL_SERVER_ERROR.into_response(),
    };
    let h = res.headers_mut();
    if !meta.mime.is_empty() {
        if let Ok(v) = HeaderValue::from_str(&meta.mime) {
            h.insert(header::CONTENT_TYPE, v);
        }
    }
    let disp = if q.dl == 1 { "attachment" } else { "inline" };
    if let Ok(v) = HeaderValue::from_str(&format!("{disp}; filename*=UTF-8''{}", pct(&meta.name))) {
        h.insert(header::CONTENT_DISPOSITION, v);
    }
    res
}

async fn ws_handler(ws: WebSocketUpgrade, Query(q): Query<KeyQ>, State(s): State<Shared>) -> Response {
    if q.key != s.key {
        return (StatusCode::UNAUTHORIZED, "chave inválida").into_response();
    }
    ws.max_message_size(256 * 1024).on_upgrade(move |sock| client_loop(sock, s))
}

async fn client_loop(sock: WebSocket, s: Shared) {
    let (mut sink, mut stream) = sock.split();
    let (tx, mut rx) = mpsc::unbounded_channel::<String>();
    let cid = s.conn_seq.fetch_add(1, Ordering::Relaxed);
    let writer = tokio::spawn(async move {
        while let Some(m) = rx.recv().await {
            if sink.send(Message::Text(m)).await.is_err() {
                break;
            }
        }
        let _ = sink.close().await;
    });
    while let Some(Ok(msg)) = stream.next().await {
        match msg {
            Message::Text(t) => {
                if let Ok(v) = serde_json::from_str::<Value>(&t) {
                    handle(&s, cid, &tx, v);
                }
            }
            Message::Close(_) => break,
            _ => {}
        }
    }
    disconnect(&s, cid);
    drop(tx);
    let _ = tokio::time::timeout(std::time::Duration::from_secs(2), writer).await;
}

fn send(tx: &mpsc::UnboundedSender<String>, v: &Value) {
    let _ = tx.send(v.to_string());
}

fn broadcast(d: &Data, v: &Value, except: Option<u64>) {
    let txt = v.to_string();
    for (id, c) in &d.clients {
        if Some(*id) != except {
            let _ = c.tx.send(txt.clone());
        }
    }
}

fn online_uids(d: &Data) -> Vec<String> {
    d.clients.values().map(|c| c.uid.clone()).collect()
}

fn members_json(d: &Data) -> Value {
    let on = online_uids(d);
    Value::Array(
        d.p.members
            .values()
            .map(|m| json!({ "uid": m.uid, "name": m.name, "age": m.age, "last_seen": m.last_seen, "online": on.contains(&m.uid) }))
            .collect(),
    )
}

fn voice_json(d: &Data) -> Value {
    let mut map: HashMap<String, Vec<Value>> = HashMap::new();
    for c in d.clients.values() {
        if let Some(ch) = &c.voice {
            map.entry(ch.clone()).or_default().push(json!({ "uid": c.uid, "state": c.vstate }));
        }
    }
    json!(map)
}

fn send_voice(d: &Data) {
    broadcast(d, &json!({ "t": "voice", "voice": voice_json(d) }), None);
}

fn handle(s: &Shared, cid: u64, tx: &mpsc::UnboundedSender<String>, v: Value) {
    let t = v["t"].as_str().unwrap_or("");
    let mut d = s.data.lock().unwrap();

    if t == "hello" {
        let uid = clean(v["uid"].as_str().unwrap_or(""), 64);
        let name = clean(v["name"].as_str().unwrap_or(""), 32);
        let age = v["age"].as_u64().unwrap_or(0).min(150) as u32;
        if uid.len() < 8 || name.is_empty() {
            send(tx, &json!({ "t": "error", "msg": "Perfil inválido" }));
            return;
        }
        let owner = v["owner"].as_str().map(|o| o == d.p.owner_token).unwrap_or(false);
        // mesmo usuário conectado em outro lugar: derruba a conexão antiga
        let old: Vec<u64> = d.clients.iter().filter(|(_, c)| c.uid == uid).map(|(k, _)| *k).collect();
        let mut voice_changed = false;
        for k in old {
            if let Some(c) = d.clients.remove(&k) {
                voice_changed |= c.voice.is_some();
                send(&c.tx, &json!({ "t": "kicked", "msg": "Você entrou por outro lugar com esta conta." }));
            }
        }
        d.p.members.insert(uid.clone(), Member { uid: uid.clone(), name: name.clone(), age, last_seen: now() });
        d.clients.insert(cid, Client { uid: uid.clone(), owner, tx: tx.clone(), voice: None, vstate: json!({}) });
        s.save_state(&d);
        send(
            tx,
            &json!({
                "t": "welcome",
                "server": { "name": d.p.name },
                "owner": owner,
                "channels": d.p.channels,
                "members": members_json(&d),
                "voice": voice_json(&d),
                "ice": d.p.ice_servers,
                "last": d.p.next_id - 1,
            }),
        );
        broadcast(&d, &json!({ "t": "member", "m": { "uid": uid, "name": name, "age": age, "online": true, "last_seen": now() } }), Some(cid));
        if voice_changed {
            send_voice(&d);
        }
        return;
    }

    let Some(me) = d.clients.get(&cid) else { return };
    let uid = me.uid.clone();
    let is_owner = me.owner;
    let my_voice = me.voice.clone();

    match t {
        "ping" => send(tx, &json!({ "t": "pong" })),
        "history" => {
            let ch = v["channel"].as_str().unwrap_or("");
            let before = v["before"].as_u64().unwrap_or(u64::MAX);
            let list = d.msgs.get(ch).map(|l| {
                let f: Vec<&Msg> = l.iter().filter(|m| m.id < before && !m.deleted).collect();
                let start = f.len().saturating_sub(100);
                f[start..].iter().map(|m| (*m).clone()).collect::<Vec<Msg>>()
            });
            let list = list.unwrap_or_default();
            send(tx, &json!({ "t": "history", "channel": ch, "messages": list, "more": list.len() == 100 }));
        }
        "msg" => {
            let ch = v["channel"].as_str().unwrap_or("").to_string();
            let text = clean(v["text"].as_str().unwrap_or(""), 4000);
            if text.is_empty() || !d.p.channels.iter().any(|c| c.id == ch && c.kind == "text") {
                return;
            }
            let id = d.p.next_id;
            d.p.next_id += 1;
            let m = Msg { id, channel: ch.clone(), uid, ts: now(), text, file: None, deleted: false };
            d.msgs.entry(ch).or_default().push(m.clone());
            s.append_log(&serde_json::to_value(&m).unwrap());
            s.save_state(&d);
            broadcast(&d, &json!({ "t": "msg", "m": m }), None);
        }
        "del" => {
            let id = v["id"].as_u64().unwrap_or(0);
            let mut found: Option<(String, Option<String>)> = None;
            for (ch, list) in d.msgs.iter_mut() {
                if let Some(pos) = list.iter().position(|m| m.id == id) {
                    if list[pos].uid == uid || is_owner {
                        let m = list.remove(pos);
                        found = Some((ch.clone(), m.file.map(|f| f.id)));
                    }
                    break;
                }
            }
            if let Some((ch, fid)) = found {
                if let Some(fid) = fid {
                    d.files.remove(&fid);
                    let _ = std::fs::remove_file(s.files_dir().join(&fid));
                }
                s.append_log(&json!({ "del": id }));
                broadcast(&d, &json!({ "t": "del", "id": id, "channel": ch }), None);
            }
        }
        "typing" => {
            let ch = v["channel"].as_str().unwrap_or("");
            broadcast(&d, &json!({ "t": "typing", "uid": uid, "channel": ch }), Some(cid));
        }
        "voice_join" => {
            let ch = v["channel"].as_str().unwrap_or("").to_string();
            if !d.p.channels.iter().any(|c| c.id == ch && c.kind == "voice") {
                return;
            }
            let peers: Vec<String> = d.clients.iter().filter(|(k, c)| **k != cid && c.voice.as_deref() == Some(&ch)).map(|(_, c)| c.uid.clone()).collect();
            if peers.len() >= MAX_VOICE {
                send(tx, &json!({ "t": "error", "msg": format!("Esse canal de voz está cheio ({MAX_VOICE} pessoas).") }));
                return;
            }
            if let Some(c) = d.clients.get_mut(&cid) {
                c.voice = Some(ch.clone());
                c.vstate = v.get("state").cloned().unwrap_or(json!({}));
            }
            send(tx, &json!({ "t": "voice_peers", "channel": ch, "peers": peers }));
            send_voice(&d);
        }
        "voice_leave" => {
            if let Some(c) = d.clients.get_mut(&cid) {
                c.voice = None;
                c.vstate = json!({});
            }
            send_voice(&d);
        }
        "vstate" => {
            if let Some(c) = d.clients.get_mut(&cid) {
                if c.voice.is_some() {
                    c.vstate = v.get("state").cloned().unwrap_or(json!({}));
                }
            }
            send_voice(&d);
        }
        "signal" => {
            let to = v["to"].as_str().unwrap_or("");
            if my_voice.is_none() {
                return;
            }
            if let Some(c) = d.clients.values().find(|c| c.uid == to && c.voice == my_voice) {
                send(&c.tx, &json!({ "t": "signal", "from": uid, "data": v["data"] }));
            }
        }
        "chan_create" if is_owner => {
            let kind = if v["kind"].as_str() == Some("voice") { "voice" } else { "text" };
            let name = chan_name(v["name"].as_str().unwrap_or(""), kind);
            d.p.channels.push(Channel { id: rand_str(8), name, kind: kind.into() });
            s.save_state(&d);
            broadcast(&d, &json!({ "t": "channels", "channels": d.p.channels }), None);
        }
        "chan_rename" if is_owner => {
            let id = v["id"].as_str().unwrap_or("");
            if let Some(i) = d.p.channels.iter().position(|c| c.id == id) {
                let kind = d.p.channels[i].kind.clone();
                d.p.channels[i].name = chan_name(v["name"].as_str().unwrap_or(""), &kind);
                s.save_state(&d);
                broadcast(&d, &json!({ "t": "channels", "channels": d.p.channels }), None);
            }
        }
        "chan_delete" if is_owner => {
            let id = v["id"].as_str().unwrap_or("").to_string();
            let texts = d.p.channels.iter().filter(|c| c.kind == "text").count();
            let Some(c) = d.p.channels.iter().find(|c| c.id == id).cloned() else { return };
            if c.kind == "text" && texts <= 1 {
                send(tx, &json!({ "t": "error", "msg": "O servidor precisa ter pelo menos um canal de texto." }));
                return;
            }
            d.p.channels.retain(|c| c.id != id);
            let mut kicked = false;
            for c in d.clients.values_mut() {
                if c.voice.as_deref() == Some(&id) {
                    c.voice = None;
                    kicked = true;
                }
            }
            s.save_state(&d);
            broadcast(&d, &json!({ "t": "channels", "channels": d.p.channels }), None);
            if kicked {
                send_voice(&d);
            }
        }
        "server_rename" if is_owner => {
            let n = clean(v["name"].as_str().unwrap_or(""), 40);
            if !n.is_empty() {
                d.p.name = n;
                s.save_state(&d);
                broadcast(&d, &json!({ "t": "server", "server": { "name": d.p.name } }), None);
            }
        }
        _ => {}
    }
}

fn disconnect(s: &Shared, cid: u64) {
    let mut d = s.data.lock().unwrap();
    let Some(c) = d.clients.remove(&cid) else { return };
    if let Some(m) = d.p.members.get_mut(&c.uid) {
        m.last_seen = now();
    }
    s.save_state(&d);
    let still = d.clients.values().any(|x| x.uid == c.uid);
    if !still {
        if let Some(m) = d.p.members.get(&c.uid).cloned() {
            broadcast(&d, &json!({ "t": "member", "m": { "uid": m.uid, "name": m.name, "age": m.age, "online": false, "last_seen": m.last_seen } }), None);
        }
    }
    if c.voice.is_some() {
        send_voice(&d);
    }
}
