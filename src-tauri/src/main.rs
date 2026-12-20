// Discórdia: app de computador (Tauri 2).
// A interface fica em ../ui; aqui ficam as partes que precisam do sistema:
// salvar sua conta, ligar o servidor no seu PC e enviar/baixar arquivos grandes direto do disco.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use futures::StreamExt;
use serde_json::{json, Value};
use std::{path::PathBuf, sync::Mutex, time::Instant};
use tauri::{AppHandle, Emitter, Manager, State};
use tokio::io::AsyncWriteExt;

struct Host(Mutex<Option<discordia_server::ServerHandle>>);

fn data_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let d = app.path().app_data_dir().map_err(|e| e.to_string())?;
    std::fs::create_dir_all(&d).map_err(|e| e.to_string())?;
    Ok(d)
}

#[tauri::command]
fn load_store(app: AppHandle) -> Result<Value, String> {
    let p = data_dir(&app)?.join("conta.json");
    match std::fs::read_to_string(p) {
        Ok(t) => serde_json::from_str(&t).map_err(|e| e.to_string()),
        Err(_) => Ok(json!({})),
    }
}

#[tauri::command]
fn save_store(app: AppHandle, data: Value) -> Result<(), String> {
    let dir = data_dir(&app)?;
    let tmp = dir.join("conta.json.tmp");
    std::fs::write(&tmp, serde_json::to_string_pretty(&data).map_err(|e| e.to_string())?).map_err(|e| e.to_string())?;
    std::fs::rename(tmp, dir.join("conta.json")).map_err(|e| e.to_string())
}

fn addr_label(ip: &std::net::Ipv4Addr, iface: &str) -> String {
    let o = ip.octets();
    let low = iface.to_lowercase();
    if o[0] == 26 || low.contains("radmin") {
        "Radmin VPN".into()
    } else if (o[0] == 100 && (64..128).contains(&o[1])) || low.contains("tailscale") {
        "Tailscale".into()
    } else if low.contains("zerotier") || low.starts_with("zt") {
        "ZeroTier".into()
    } else if ip.is_private() {
        "Rede local (mesma casa)".into()
    } else {
        "Internet".into()
    }
}

fn host_info_json(h: &discordia_server::ServerHandle) -> Value {
    let mut addrs = vec![];
    if let Ok(list) = local_ip_address::list_afinet_netifas() {
        for (iface, ip) in list {
            if let std::net::IpAddr::V4(v4) = ip {
                if v4.is_loopback() || v4.is_link_local() {
                    continue;
                }
                addrs.push(json!({ "label": addr_label(&v4, &iface), "ip": v4.to_string(), "iface": iface }));
            }
        }
    }
    json!({ "running": true, "port": h.port, "key": h.invite_key, "owner": h.owner_token, "name": h.name, "addrs": addrs })
}

#[tauri::command]
async fn host_start(app: AppHandle, host: State<'_, Host>, port: u16, name: String) -> Result<Value, String> {
    if let Some(h) = host.0.lock().unwrap().as_ref() {
        return Ok(host_info_json(h));
    }
    let dir = data_dir(&app)?.join("servidor");
    let h = discordia_server::start(discordia_server::Config { data_dir: dir, port, name, ui_dir: None }).await?;
    let info = host_info_json(&h);
    *host.0.lock().unwrap() = Some(h);
    Ok(info)
}

#[tauri::command]
fn host_stop(host: State<'_, Host>) {
    if let Some(mut h) = host.0.lock().unwrap().take() {
        h.stop();
    }
}

#[tauri::command]
fn host_info(host: State<'_, Host>) -> Value {
    match host.0.lock().unwrap().as_ref() {
        Some(h) => host_info_json(h),
        None => json!({ "running": false }),
    }
}

#[tauri::command]
fn server_folder(app: AppHandle) -> Result<String, String> {
    Ok(data_dir(&app)?.join("servidor").to_string_lossy().to_string())
}

#[tauri::command]
async fn public_ip() -> Result<String, String> {
    let c = reqwest::Client::builder().timeout(std::time::Duration::from_secs(6)).build().map_err(|e| e.to_string())?;
    for url in ["https://api.ipify.org", "https://icanhazip.com"] {
        if let Ok(r) = c.get(url).send().await {
            if let Ok(t) = r.text().await {
                let t = t.trim().to_string();
                if t.parse::<std::net::Ipv4Addr>().is_ok() {
                    return Ok(t);
                }
            }
        }
    }
    Err("não consegui descobrir o IP público".into())
}

fn client() -> Result<reqwest::Client, String> {
    reqwest::Client::builder().connect_timeout(std::time::Duration::from_secs(10)).build().map_err(|e| e.to_string())
}

fn enc(s: &str) -> String {
    s.bytes()
        .map(|b| if b.is_ascii_alphanumeric() || b"-_.~".contains(&b) { (b as char).to_string() } else { format!("%{:02X}", b) })
        .collect()
}

/// Envia um arquivo do disco para o servidor, em pedaços (sem limite de tamanho).
#[tauri::command]
async fn upload_file(app: AppHandle, url: String, path: String, id: String) -> Result<Value, String> {
    let p = PathBuf::from(&path);
    let file = tokio::fs::File::open(&p).await.map_err(|e| format!("Não consegui abrir o arquivo: {e}"))?;
    let total = file.metadata().await.map_err(|e| e.to_string())?.len();
    let name = p.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_else(|| "arquivo".into());
    let mime = mime_guess::from_path(&p).first().map(|m| m.to_string()).unwrap_or_default();
    let _ = app.emit("xfer", json!({ "id": id, "done": 0, "total": total, "name": name }));
    let mut sent: u64 = 0;
    let mut last = Instant::now();
    let (app2, id2, name2) = (app.clone(), id.clone(), name.clone());
    let stream = tokio_util::io::ReaderStream::with_capacity(file, 512 * 1024).map(move |r| {
        if let Ok(b) = &r {
            sent += b.len() as u64;
            if last.elapsed().as_millis() > 150 || sent == total {
                last = Instant::now();
                let _ = app2.emit("xfer", json!({ "id": id2, "done": sent, "total": total, "name": name2 }));
            }
        }
        r
    });
    let full = format!("{url}&name={}&mime={}", enc(&name), enc(&mime));
    let res = client()?
        .post(full)
        .header(reqwest::header::CONTENT_LENGTH, total)
        .body(reqwest::Body::wrap_stream(stream))
        .send()
        .await
        .map_err(|e| format!("Falha no envio: {e}"))?;
    if !res.status().is_success() {
        return Err(format!("Servidor recusou: {}", res.text().await.unwrap_or_default()));
    }
    res.json::<Value>().await.map_err(|e| e.to_string())
}

/// Baixa um arquivo do servidor direto para o disco, com progresso.
#[tauri::command]
async fn download_file(app: AppHandle, url: String, dest: String, id: String) -> Result<(), String> {
    let res = client()?.get(&url).send().await.map_err(|e| format!("Falha no download: {e}"))?;
    if !res.status().is_success() {
        return Err(format!("Servidor respondeu {}", res.status()));
    }
    let total = res.content_length().unwrap_or(0);
    let tmp = format!("{dest}.parcial");
    let mut f = tokio::fs::File::create(&tmp).await.map_err(|e| format!("Não consegui criar o arquivo: {e}"))?;
    let mut done: u64 = 0;
    let mut last = Instant::now();
    let mut stream = res.bytes_stream();
    while let Some(chunk) = stream.next().await {
        let chunk = chunk.map_err(|e| format!("Conexão caiu no meio do download: {e}"))?;
        f.write_all(&chunk).await.map_err(|e| format!("Erro ao gravar (disco cheio?): {e}"))?;
        done += chunk.len() as u64;
        if last.elapsed().as_millis() > 150 {
            last = Instant::now();
            let _ = app.emit("xfer", json!({ "id": id, "done": done, "total": total }));
        }
    }
    f.flush().await.map_err(|e| e.to_string())?;
    drop(f);
    let _ = tokio::fs::remove_file(&dest).await;
    tokio::fs::rename(&tmp, &dest).await.map_err(|e| e.to_string())?;
    let _ = app.emit("xfer", json!({ "id": id, "done": done, "total": done }));
    Ok(())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .manage(Host(Mutex::new(None)))
        .invoke_handler(tauri::generate_handler![
            load_store, save_store, host_start, host_stop, host_info, server_folder, public_ip, upload_file, download_file
        ])
        .run(tauri::generate_context!())
        .expect("erro ao iniciar o Discórdia");
}
