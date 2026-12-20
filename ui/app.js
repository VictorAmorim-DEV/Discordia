'use strict';
window.addEventListener('error', e => { const t = document.getElementById('toasts'); if (t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = 'Erro: ' + (e.message || e); t.appendChild(d); setTimeout(() => d.remove(), 8000); } });
window.addEventListener('unhandledrejection', e => { const t = document.getElementById('toasts'); if (t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = 'Erro: ' + (e.reason?.message || e.reason); t.appendChild(d); setTimeout(() => d.remove(), 8000); } });
/* Discórdia — interface.
   Funciona dentro do app Tauri (window.__TAURI__) e, para testes, num navegador comum. */
{
const T = window.__TAURI__ || null;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const enc = encodeURIComponent;
const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const COLORS = ['#e84855','#5865f2','#9b59ff','#e84393','#14a37f','#f0a020','#0ea5c6','#ef6c33'];
const color = k => COLORS[[...String(k)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % COLORS.length];
const initial = n => (String(n || '?').trim()[0] || '?').toUpperCase();
const initials = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
const hhmm = ts => new Date(ts).toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'});
function when(ts) {
  const d = new Date(ts), t = new Date(); const y = new Date(); y.setDate(t.getDate() - 1);
  if (d.toDateString() === t.toDateString()) return 'Hoje às ' + hhmm(ts);
  if (d.toDateString() === y.toDateString()) return 'Ontem às ' + hhmm(ts);
  return d.toLocaleDateString('pt-BR') + ' ' + hhmm(ts);
}
function size(b) {
  if (b < 1024) return b + ' B';
  const u = ['KB','MB','GB','TB']; let i = -1;
  do { b /= 1024; i++; } while (b >= 1024 && i < u.length - 1);
  return b.toFixed(b < 10 ? 1 : 0) + ' ' + u[i];
}

const IC = {
  hash: '<svg viewBox="0 0 24 24"><path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/></svg>',
  vol: '<svg viewBox="0 0 24 24"><path d="M11 5 6 9H2v6h4l5 4V5zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5"/></svg>',
  micOff: '<svg viewBox="0 0 24 24"><path d="m2 2 20 20M9 9v1a3 3 0 0 0 5.1 2.1M15 9.3V5a3 3 0 0 0-5.9-.7M17 16.9A7 7 0 0 1 5 10M19 10a7 7 0 0 1-.1 1.2M12 17v5"/></svg>',
  head: '<svg viewBox="0 0 24 24"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1v-6h3zM3 19a2 2 0 0 0 2 2h1v-6H3z"/></svg>',
  headOff: '<svg viewBox="0 0 24 24"><path d="m2 2 20 20M3 18v-6a9 9 0 0 1 2.6-6.4M8.3 3.8A9 9 0 0 1 21 12v6M3 19a2 2 0 0 0 2 2h1v-6H3zM21 15v4"/></svg>',
  cam: '<svg viewBox="0 0 24 24"><path d="m23 7-7 5 7 5z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>',
  camOff: '<svg viewBox="0 0 24 24"><path d="m2 2 20 20M16 16v1a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2M10 5h4a2 2 0 0 1 2 2v3.3l7-4.3v12"/></svg>',
  file: '<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>',
  dl: '<svg viewBox="0 0 24 24"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>',
  fs: '<svg viewBox="0 0 24 24"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></svg>',
  join: '<svg viewBox="0 0 24 24"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/></svg>',
  server: '<svg viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="8" rx="2"/><rect x="2" y="13" width="20" height="8" rx="2"/><path d="M6 7h.01M6 17h.01"/></svg>',
  chat: '<svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
};

/* ================= Armazenamento (conta, servidores, preferências) ================= */
let S = {profile: null, servers: [], hosting: null, prefs: {}};
const store = {
  async load() {
    try { return T ? await T.core.invoke('load_store') : JSON.parse(localStorage.getItem('discordia') || '{}'); }
    catch (e) { return {}; }
  },
  async save() {
    try { T ? await T.core.invoke('save_store', {data: S}) : localStorage.setItem('discordia', JSON.stringify(S)); }
    catch (e) { toast('Não consegui salvar seus dados: ' + e); }
  }
};
const P = () => S.profile;

/* ================= Interface: toasts, modais, sons ================= */
function toast(t, ms = 4500) {
  const el = document.createElement('div'); el.className = 'toast'; el.textContent = t;
  $('#toasts').appendChild(el); setTimeout(() => el.remove(), ms);
}
let modalClose = null;
function modal(html, {wide = false, onClose = null, locked = false} = {}) {
  $('#mcard').className = wide ? 'wide' : ''; $('#mcard').innerHTML = html; $('#modal').hidden = false;
  modalClose = onClose; $('#modal').dataset.locked = locked ? '1' : '';
  setTimeout(() => $('#mcard').querySelector('input,textarea,select,button')?.focus(), 30);
  return $('#mcard');
}
function closeModal() { $('#modal').hidden = true; $('#mcard').innerHTML = ''; const f = modalClose; modalClose = null; f && f(); }
$('#modal').addEventListener('mousedown', e => { if (e.target.id === 'modal' && !$('#modal').dataset.locked) closeModal(); });
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (!$('#lightbox').hidden) $('#lightbox').hidden = true;
  else if (!$('#pop').hidden) $('#pop').hidden = true;
  else if (!$('#modal').hidden && !$('#modal').dataset.locked) closeModal();
  else $('#srvMenu').hidden = true;
});

let AC = null;
function ac() {
  if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
  if (AC.state === 'suspended') AC.resume();
  return AC;
}
function beep(kind) {
  if (!AC) return;
  const f = {msg: [880], join: [523, 784], leave: [784, 523], on: [660, 990]}[kind] || [660];
  f.forEach((hz, i) => {
    const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + i * 0.1;
    o.frequency.value = hz; g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.07, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + 0.2);
  });
}
async function copy(text, btn) {
  try { await navigator.clipboard.writeText(text); if (btn) { const o = btn.textContent; btn.textContent = 'Copiado!'; setTimeout(() => btn.textContent = o, 1500); } }
  catch (e) { toast('Copie manualmente: ' + text, 8000); }
}
function openLink(url) {
  if (T?.opener?.openUrl) T.opener.openUrl(url).catch(() => {}); else window.open(url, '_blank', 'noopener');
}

/* ================= Conexões com servidores ================= */
const conns = new Map();            // chave do servidor -> Conn
let cur = null;                      // Conn selecionada
let curCh = null;                    // canal de texto aberto
let view = 'home';                   // home | text | voice
const typingMap = {};                // canal -> {uid: expira}

class Conn {
  constructor(e) {
    this.e = e; this.ws = null; this.ok = false; this.owner = false; this.dead = false; this.tries = 0;
    this.channels = []; this.members = new Map(); this.voice = {}; this.msgs = {}; this.more = {}; this.unread = new Set(); this.ice = [];
    this.open();
  }
  get key() { return this.e.key; }
  get name() { return this.e.name || this.e.addr; }
  get base() { return 'http://' + this.e.addr; }
  fileUrl(id, dl) { return `${this.base}/api/file/${enc(id)}?key=${enc(this.key)}${dl ? '&dl=1' : ''}`; }
  open() {
    let ws;
    try { ws = new WebSocket(`ws://${this.e.addr}/ws?key=${enc(this.key)}`); } catch (e) { this.retry(); return; }
    this.ws = ws;
    ws.onopen = () => { this.tries = 0; ws.send(JSON.stringify({t: 'hello', uid: P().uid, name: P().name, age: P().age, owner: this.e.owner || undefined})); };
    ws.onmessage = ev => { let d; try { d = JSON.parse(ev.data); } catch (e) { return; } this.on(d); };
    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ok = false;
      if (V.conn === this) leaveVoice(true);
      if (!this.dead) this.retry();
      render();
    };
  }
  retry() { clearTimeout(this.rt); const ms = Math.min(15000, 1000 * 2 ** this.tries++); this.rt = setTimeout(() => this.open(), ms); }
  reconnect() { const w = this.ws; this.ws = null; try { w && w.close(); } catch (e) {} this.ok = false; if (V.conn === this) leaveVoice(true); this.open(); }
  close() { this.dead = true; clearTimeout(this.rt); const w = this.ws; this.ws = null; try { w && w.close(); } catch (e) {} }
  send(o) { if (this.ws && this.ws.readyState === 1) { this.ws.send(JSON.stringify(o)); return true; } return false; }
  member(uid) { return this.members.get(uid) || {uid, name: 'Desconhecido', age: 0, online: false}; }
  textChannels() { return this.channels.filter(c => c.kind === 'text'); }
  on(d) {
    switch (d.t) {
      case 'welcome': {
        this.ok = true; this.owner = !!d.owner; this.channels = d.channels || []; this.ice = d.ice || [];
        this.members = new Map((d.members || []).map(m => [m.uid, m])); this.voice = d.voice || {};
        if (d.server?.name && d.server.name !== this.e.name) { this.e.name = d.server.name; store.save(); }
        this.msgs = {}; this.more = {};
        if (cur === this) { if (!this.channels.find(c => c.id === curCh)) curCh = lastChannel(this); if (view === 'text') this.send({t: 'history', channel: curCh}); }
        render(); break;
      }
      case 'channels': {
        this.channels = d.channels || [];
        if (cur === this && !this.channels.find(c => c.id === curCh)) { curCh = lastChannel(this); if (view === 'text') openChannel(curCh); }
        if (V.conn === this && !this.channels.find(c => c.id === V.ch)) leaveVoice();
        render(); break;
      }
      case 'server': this.e.name = d.server.name; store.save(); render(); break;
      case 'member': {
        const was = this.members.get(d.m.uid);
        this.members.set(d.m.uid, d.m); renderMembers(); renderChannels();
        if (cur === this && view === 'text' && was && was.name !== d.m.name) renderMsgs(true);
        break;
      }
      case 'history': {
        const have = this.msgs[d.channel] || [];
        const ids = new Set(have.map(m => m.id));
        this.msgs[d.channel] = d.messages.filter(m => !ids.has(m.id)).concat(have).sort((a, b) => a.id - b.id);
        this.more[d.channel] = d.more;
        if (cur === this && curCh === d.channel && view === 'text') renderMsgs(have.length === 0);
        break;
      }
      case 'msg': {
        const m = d.m, mine = m.uid === P().uid;
        if (this.msgs[m.channel]) this.msgs[m.channel].push(m);
        const viewing = cur === this && curCh === m.channel && view === 'text';
        if (viewing) { appendMsg(m); } else if (!mine) { this.unread.add(m.channel); renderChannels(); renderRail(); }
        if (typingMap[m.channel]) delete typingMap[m.channel][m.uid];
        if (!mine && (!viewing || document.hidden)) { beep('msg'); bumpTitle(); }
        break;
      }
      case 'del': {
        if (this.msgs[d.channel]) this.msgs[d.channel] = this.msgs[d.channel].filter(m => m.id !== d.id);
        if (cur === this && curCh === d.channel && view === 'text') renderMsgs(false);
        break;
      }
      case 'typing': {
        (typingMap[d.channel] = typingMap[d.channel] || {})[d.uid] = Date.now() + 4000; renderTyping(); break;
      }
      case 'voice': {
        const before = JSON.stringify(this.voice[V.ch] || []);
        this.voice = d.voice || {};
        if (V.conn === this) voiceSync(before);
        renderChannels(); if (view === 'voice' && V.conn === this) renderGrid(); break;
      }
      case 'voice_peers': if (V.conn === this && V.ch === d.channel) d.peers.forEach(uid => makePeer(uid, true)); break;
      case 'signal': if (V.conn === this) onSignal(d.from, d.data); break;
      case 'kicked': this.dead = true; toast(d.msg || 'Desconectado.'); break;
      case 'error': toast(d.msg || 'Erro no servidor.'); break;
    }
  }
}
setInterval(() => conns.forEach(c => c.send({t: 'ping'})), 25000);

let unreadTitle = 0;
function bumpTitle() { if (document.hidden) { unreadTitle++; document.title = `(${unreadTitle}) Discórdia`; } }
document.addEventListener('visibilitychange', () => { if (!document.hidden) { unreadTitle = 0; document.title = 'Discórdia'; } });

function lastChannel(c) {
  const saved = S.prefs.lastCh?.[c.key];
  if (saved && c.channels.find(x => x.id === saved && x.kind === 'text')) return saved;
  return c.textChannels()[0]?.id || null;
}

function parseInvite(s) {
  s = String(s || '').trim().replace(/^discordia:\/\//i, '').replace(/^https?:\/\//i, '');
  const m = s.match(/^([^\s/]+:\d{1,5})\/([A-Za-z0-9]{6,64})(?:\/([A-Za-z0-9]{16,64}))?$/);
  return m ? {addr: m[1], key: m[2], owner: m[3]} : null;
}

function addServer(e) {
  let ex = S.servers.find(x => x.key === e.key);
  if (ex) { Object.assign(ex, e); } else { S.servers.push(e); ex = e; }
  store.save();
  let c = conns.get(e.key);
  if (c) { c.e = ex; c.reconnect(); } else { c = new Conn(ex); conns.set(e.key, c); }
  selectServer(c);
}
function removeServer(c) {
  if (V.conn === c) leaveVoice();
  c.close(); conns.delete(c.key);
  S.servers = S.servers.filter(x => x.key !== c.key); store.save();
  cur = null; view = 'home';
  const next = conns.values().next().value;
  next ? selectServer(next) : render();
}

function selectServer(c) {
  cur = c; S.prefs.lastSrv = c.key; store.save();
  if (V.conn === c && view === 'voice') { render(); return; }
  curCh = lastChannel(c);
  if (curCh) openChannel(curCh); else { view = 'text'; render(); }
}
function openChannel(id) {
  if (!cur) return;
  curCh = id; view = 'text'; cur.unread.delete(id);
  (S.prefs.lastCh = S.prefs.lastCh || {})[cur.key] = id; store.save();
  if (!cur.msgs[id] && cur.ok) cur.send({t: 'history', channel: id});
  render(); renderMsgs(true);
  setTimeout(() => $('#txt').focus(), 0);
}

/* ================= Renderização ================= */
function render() {
  renderRail(); renderHead(); renderChannels(); renderMembers(); renderUser(); renderVoicePanel();
  const showText = view === 'text' && cur, showVoice = view === 'voice' && V.conn;
  $('#homeView').hidden = !!(showText || showVoice); $('#textView').hidden = !showText; $('#voiceView').hidden = !showVoice;
  if (!showText && !showVoice) renderHome();
  if (showVoice) renderGrid();
  $('#app').classList.toggle('nomembers', !cur || view === 'voice');
  $('#membersCol').hidden = !cur || view === 'voice';
}

function renderRail() {
  $('#servers').innerHTML = [...conns.values()].map(c => {
    const unread = c.unread.size > 0 && c !== cur;
    return `<button class="railbtn${c === cur ? ' on' : ''}${c.ok ? '' : ' off'}${unread ? ' unread' : ''}" data-srv="${esc(c.key)}" title="${esc(c.name)}" aria-label="${esc(c.name)}">${esc(initials(c.name))}${c.e.hosted ? '<i class="host" title="Hospedado no seu PC"></i>' : ''}</button>`;
  }).join('');
}

function renderHead() {
  $('#srvName').textContent = cur ? cur.name : 'Discórdia';
  let icon = '', name = '', st = '';
  if (cur && view === 'text') { const ch = cur.channels.find(c => c.id === curCh); icon = IC.hash; name = ch ? ch.name : ''; }
  if (view === 'voice' && V.conn) { const ch = V.conn.channels.find(c => c.id === V.ch); icon = IC.vol; name = ch ? ch.name : 'Voz'; }
  if (cur && !cur.ok) st = cur.dead ? 'Desconectado' : 'Sem conexão com o servidor. Tentando reconectar...';
  $('#chIcon').innerHTML = icon; $('#chName').textContent = name; $('#chStatus').textContent = st;
  $('#txt').placeholder = name ? 'Conversar em #' + name : 'Conversar';
}

function vIcons(st) {
  return (st.deaf ? IC.headOff : (!st.mic ? IC.micOff : '')) + (st.cam ? IC.cam : '') + (st.scr ? '<span class="live">AO VIVO</span>' : '');
}
function renderChannels() {
  const box = $('#channels');
  if (!cur) { box.innerHTML = `<div class="emptyside">Você ainda não está em nenhum servidor. Clique no <b>+</b> para entrar no servidor de um amigo ou criar o seu.</div>`; return; }
  if (!cur.ok && !cur.channels.length) { box.innerHTML = `<div class="emptyside">Conectando a ${esc(cur.e.addr)}...<br><br>Se demorar, confira se o dono do servidor está com o Discórdia aberto.</div>`; return; }
  const add = kind => cur.owner ? `<button data-addch="${kind}" title="Criar canal" aria-label="Criar canal">${IC.plus}</button>` : '';
  const text = cur.textChannels().map(c => `<div class="ch${view === 'text' && c.id === curCh ? ' on' : ''}${cur.unread.has(c.id) ? ' unread' : ''}" data-ch="${esc(c.id)}">${IC.hash}<span>${esc(c.name)}</span></div>`).join('');
  const voice = cur.channels.filter(c => c.kind === 'voice').map(c => {
    const users = (cur.voice[c.id] || []).map(u => {
      const m = cur.member(u.uid), st = u.state || {};
      return `<div class="vu" data-user="${esc(u.uid)}"><div class="av" data-speak="${esc(u.uid)}" style="background:${color(u.uid)}">${esc(initial(m.name))}</div><span class="nm">${esc(m.name)}</span>${vIcons(st)}</div>`;
    }).join('');
    const on = V.conn === cur && V.ch === c.id && view === 'voice';
    return `<div class="ch${on ? ' on' : ''}" data-voice="${esc(c.id)}">${IC.vol}<span>${esc(c.name)}</span></div>${users}`;
  }).join('');
  box.innerHTML = `<div class="cat"><span>CANAIS DE TEXTO</span>${add('text')}</div>${text}<div class="cat"><span>CANAIS DE VOZ</span>${add('voice')}</div>${voice}`;
}

function renderMembers() {
  const col = $('#membersCol');
  if (!cur) { col.innerHTML = ''; return; }
  const list = [...cur.members.values()].sort((a, b) => (b.online - a.online) || a.name.localeCompare(b.name));
  const on = list.filter(m => m.online), off = list.filter(m => !m.online);
  const row = m => `<div class="mem${m.online ? '' : ' offl'}" data-user="${esc(m.uid)}"><div class="avw"><div class="av sm" style="background:${color(m.uid)}">${esc(initial(m.name))}</div><i class="dot"></i></div><span class="nm">${esc(m.name)}</span></div>`;
  col.innerHTML = `<div class="cat"><span>ONLINE — ${on.length}</span></div>${on.map(row).join('')}` + (off.length ? `<div class="cat"><span>OFFLINE — ${off.length}</span></div>${off.map(row).join('')}` : '');
}

function renderUser() {
  if (!P()) return;
  $('#meName').textContent = P().name;
  const av = $('#meAv'); av.textContent = initial(P().name); av.style.background = color(P().uid); av.dataset.speak = P().uid;
  $('#meSub').textContent = V.conn ? (L.scr ? 'Transmitindo tela' : L.deaf ? 'Ensurdecido' : L.mic ? 'Na chamada' : 'Microfone mudo') : 'Online';
  const micOn = L.mic && !L.deaf;
  $('#bMic').innerHTML = micOn ? IC.mic : IC.micOff; $('#bMic').classList.toggle('off', !micOn);
  $('#bDeaf').innerHTML = L.deaf ? IC.headOff : IC.head; $('#bDeaf').classList.toggle('off', L.deaf);
  $('#cMic').innerHTML = micOn ? IC.mic : IC.micOff; $('#cMic').classList.toggle('off', !micOn);
  $('#cDeaf').innerHTML = L.deaf ? IC.headOff : IC.head; $('#cDeaf').classList.toggle('off', L.deaf);
  $('#cCam').innerHTML = L.cam ? IC.cam : IC.camOff; $('#cCam').classList.toggle('live', L.cam);
  $('#cScr').classList.toggle('live', L.scr); $('#cScr').title = L.scr ? 'Parar transmissão' : 'Transmitir tela';
  $('#vpCam').classList.toggle('on', L.cam); $('#vpScr').classList.toggle('on', L.scr);
  $('#vpScr').textContent = L.scr ? 'Parar tela' : 'Tela';
}
function renderVoicePanel() {
  $('#voicePanel').hidden = !V.conn;
  if (!V.conn) return;
  const ch = V.conn.channels.find(c => c.id === V.ch);
  $('#vpSub').textContent = (ch ? ch.name : 'Voz') + ' / ' + V.conn.name;
}

function renderHome() {
  const box = $('#homeView');
  if (cur) { box.innerHTML = `<p>Escolha um canal ao lado.</p>`; return; }
  box.innerHTML = `<div class="hero">${IC.chat}</div><h1>Bem-vindo, ${esc(P()?.name || '')}!</h1>
    <p>Entre no servidor de um amigo com o convite que ele te mandou, ou crie o seu próprio servidor, que roda aqui no seu computador.</p>
    <div class="row"><button class="btn acc" data-act="join">Entrar com convite</button>${T ? '<button class="btn" data-act="host">Criar meu servidor</button>' : ''}</div>`;
}

/* ---------- mensagens ---------- */
function fmt(text) {
  let h = esc(text);
  h = h.replace(/```([\s\S]+?)```/g, (_, c) => `<code>${c}</code>`)
       .replace(/`([^`\n]+)`/g, '<code>$1</code>')
       .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>')
       .replace(/(^|[\s(])\*([^*\n]+)\*(?=$|[\s).,!?])/g, '$1<i>$2</i>')
       .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" data-link="1">$1</a>');
  return h;
}
function fileHTML(c, f) {
  const url = c.fileUrl(f.id), m = f.mime || '';
  let prev = '';
  if (/^image\//.test(m) && f.size < 40e6) prev = `<img src="${esc(url)}" alt="${esc(f.name)}" loading="lazy">`;
  else if (/^video\//.test(m)) prev = `<video src="${esc(url)}" controls preload="metadata"></video>`;
  else if (/^audio\//.test(m)) prev = `<audio src="${esc(url)}" controls preload="none"></audio>`;
  const dl = dlState[f.id];
  const act = dl?.dest ? `<button class="ib" data-reveal="${esc(f.id)}" title="Mostrar na pasta" aria-label="Mostrar na pasta">${IC.file}</button>` : `<button class="ib" data-dl="${esc(f.id)}" title="Baixar" aria-label="Baixar">${IC.dl}</button>`;
  return `${prev}<div class="fcard"><span class="fi">${IC.file}</span><div class="fn"><b>${esc(f.name)}</b><small data-xs="d${esc(f.id)}">${size(f.size)}</small><div class="prog" data-xp="d${esc(f.id)}"${dl && !dl.dest ? '' : ' hidden'}><i></i></div></div>${act}</div>`;
}
function msgHTML(c, m, prev) {
  const first = !prev || prev.uid !== m.uid || m.ts - prev.ts > 7 * 60e3;
  const mem = c.member(m.uid);
  const canDel = m.uid === P().uid || c.owner;
  const body = m.file ? fileHTML(c, m.file) : fmt(m.text);
  const head = first
    ? `<div class="av" data-user="${esc(m.uid)}" style="background:${color(m.uid)}">${esc(initial(mem.name))}</div><div class="h"><b data-user="${esc(m.uid)}" style="color:${color(m.uid)}">${esc(mem.name)}</b><time>${when(m.ts)}</time></div>`
    : `<time class="side">${hhmm(m.ts)}</time>`;
  return `<div class="m${first ? ' first' : ''}" data-id="${m.id}">${head}<div class="t">${body}</div>${canDel ? `<button class="del" data-del="${m.id}" title="Apagar" aria-label="Apagar mensagem">${IC.trash}</button>` : ''}</div>`;
}
function renderMsgs(toBottom) {
  const box = $('#msgs'); if (!cur || !curCh) { box.innerHTML = ''; return; }
  const list = cur.msgs[curCh];
  const ch = cur.channels.find(c => c.id === curCh);
  if (!list) { box.innerHTML = `<div class="sys">${cur.ok ? 'Carregando mensagens...' : 'Aguardando conexão...'}</div>`; return; }
  const keep = box.scrollHeight - box.scrollTop;
  let h = cur.more[curCh] ? `<button class="more" data-older="1">Carregar mensagens mais antigas</button>`
    : `<div class="welcome"><div class="big">${IC.hash}</div><h2>Bem-vindo a #${esc(ch?.name || '')}!</h2><p>Este é o começo do canal #${esc(ch?.name || '')}.</p></div>`;
  list.forEach((m, i) => { h += msgHTML(cur, m, list[i - 1]); });
  box.innerHTML = h;
  if (toBottom) box.scrollTop = box.scrollHeight; else box.scrollTop = box.scrollHeight - keep;
  box.querySelectorAll('img').forEach(i => i.addEventListener('load', () => { if (toBottom) box.scrollTop = box.scrollHeight; }, {once: true}));
}
function appendMsg(m) {
  const box = $('#msgs'), list = cur.msgs[curCh];
  if (!list) return;
  const near = box.scrollHeight - box.scrollTop - box.clientHeight < 150;
  box.querySelector('.sys')?.remove();
  box.insertAdjacentHTML('beforeend', msgHTML(cur, m, list[list.length - 2]));
  if (near || m.uid === P().uid) { box.scrollTop = box.scrollHeight; box.lastElementChild.querySelector('img')?.addEventListener('load', () => box.scrollTop = box.scrollHeight, {once: true}); }
}
function renderTyping() {
  const t = typingMap[curCh] || {}, now = Date.now();
  const names = Object.entries(t).filter(([u, exp]) => exp > now && u !== P().uid).map(([u]) => cur?.member(u).name).filter(Boolean);
  $('#typing').textContent = !names.length ? '' : names.length === 1 ? `${names[0]} está digitando...` : names.length < 4 ? `${names.join(', ')} estão digitando...` : 'Várias pessoas estão digitando...';
}
setInterval(renderTyping, 1000);

/* ---------- envio de mensagens e arquivos ---------- */
const txt = $('#txt');
txt.addEventListener('input', () => {
  txt.style.height = 'auto'; txt.style.height = Math.min(220, txt.scrollHeight) + 'px';
  const now = Date.now();
  if (cur && now - (txt._lt || 0) > 2500) { txt._lt = now; cur.send({t: 'typing', channel: curCh}); }
});
txt.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    const t = txt.value.trim(); if (!t || !cur) return;
    if (!cur.send({t: 'msg', channel: curCh, text: t})) { toast('Sem conexão com o servidor. A mensagem não foi enviada.'); return; }
    txt.value = ''; txt.style.height = 'auto'; txt._lt = 0;
  }
});
txt.addEventListener('paste', e => {
  const fs = [...(e.clipboardData?.files || [])];
  if (fs.length) { e.preventDefault(); fs.forEach(uploadBlob); }
});

const ups = new Map();
function renderUploads() {
  $('#uploads').innerHTML = [...ups.values()].filter(u => u.ch === curCh && u.key === cur?.key).map(u =>
    `<div class="up"><span class="fi">${IC.file}</span><div class="fn"><b>${esc(u.name)}</b><small data-xs="${u.id}">Enviando...</small><div class="prog" data-xp="${u.id}"><i></i></div></div></div>`).join('');
}
function progress(id, done, total) {
  const pct = total ? Math.min(100, done / total * 100) : 0;
  document.querySelectorAll(`[data-xp="${id}"] i`).forEach(i => i.style.width = pct + '%');
  document.querySelectorAll(`[data-xs="${id}"]`).forEach(s => s.textContent = `${size(done)} de ${total ? size(total) : '?'} (${pct.toFixed(0)}%)`);
}
function uploadUrl(c, ch) { return `${c.base}/api/upload?key=${enc(c.key)}&uid=${enc(P().uid)}&channel=${enc(ch)}`; }
function canUpload() {
  if (!cur || !curCh) return false;
  if (!cur.ok) { toast('Sem conexão com o servidor.'); return false; }
  return true;
}
// arquivo pelo caminho no disco (app): o envio é feito em pedaços pelo motor em Rust, sem limite de tamanho
async function uploadPath(path) {
  if (!canUpload()) return;
  const c = cur, ch = curCh, id = 'u' + rid(), name = path.split(/[\\/]/).pop();
  ups.set(id, {id, name, ch, key: c.key}); renderUploads();
  try { await T.core.invoke('upload_file', {url: uploadUrl(c, ch), path, id}); }
  catch (e) { toast(`Falha ao enviar "${name}": ${e}`); }
  ups.delete(id); renderUploads();
}
// arquivo vindo do navegador (colar imagem, ou testes fora do app)
function uploadBlob(file) {
  if (!canUpload()) return;
  const c = cur, ch = curCh, id = 'u' + rid(), name = file.name || 'imagem.png';
  ups.set(id, {id, name, ch, key: c.key}); renderUploads();
  const x = new XMLHttpRequest();
  x.open('POST', uploadUrl(c, ch) + `&name=${enc(name)}&mime=${enc(file.type || '')}`);
  x.upload.onprogress = e => progress(id, e.loaded, e.total);
  x.onloadend = () => { if (x.status !== 200) toast(`Falha ao enviar "${name}": ${x.responseText || 'sem conexão'}`); ups.delete(id); renderUploads(); };
  x.send(file);
}
$('#bAttach').addEventListener('click', async () => {
  if (!canUpload()) return;
  if (T) {
    try {
      const sel = await T.dialog.open({multiple: true, title: 'Escolha os arquivos para enviar'});
      const paths = Array.isArray(sel) ? sel : sel ? [sel] : [];
      paths.forEach(p => uploadPath(typeof p === 'string' ? p : p.path));
    } catch (e) { toast('Erro ao abrir arquivos: ' + e); }
  } else $('#fileIn').click();
});
$('#fileIn').addEventListener('change', e => { [...e.target.files].forEach(uploadBlob); e.target.value = ''; });

// arrastar e soltar
if (T?.event) {
  T.event.listen('tauri://drag-enter', () => { if (view === 'text' && cur) $('#dropZone').hidden = false; });
  T.event.listen('tauri://drag-leave', () => { $('#dropZone').hidden = true; });
  T.event.listen('tauri://drag-drop', e => { $('#dropZone').hidden = true; if (view === 'text' && cur) (e.payload?.paths || []).forEach(uploadPath); });
  T.event.listen('xfer', e => {
    const {id, done, total} = e.payload;
    progress(id, done, total);
    if (id[0] === 'd' && dlState[id.slice(1)]) dlState[id.slice(1)].p = [done, total];
  });
} else {
  const tv = $('#textView');
  tv.addEventListener('dragover', e => { if (e.dataTransfer?.types?.includes('Files')) { e.preventDefault(); $('#dropZone').hidden = false; } });
  $('#dropZone').addEventListener('dragleave', () => $('#dropZone').hidden = true);
  tv.addEventListener('drop', e => { e.preventDefault(); $('#dropZone').hidden = true; [...(e.dataTransfer?.files || [])].forEach(uploadBlob); });
}

// downloads
const dlState = {};
async function download(c, f) {
  if (!T) { const a = document.createElement('a'); a.href = c.fileUrl(f.id, true); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); return; }
  let dest;
  try { dest = await T.dialog.save({defaultPath: f.name, title: 'Salvar arquivo'}); } catch (e) { toast('Erro: ' + e); return; }
  if (!dest) return;
  dlState[f.id] = {};
  document.querySelectorAll(`[data-xp="d${f.id}"]`).forEach(p => p.hidden = false);
  try {
    await T.core.invoke('download_file', {url: c.fileUrl(f.id, true), dest, id: 'd' + f.id});
    dlState[f.id] = {dest}; toast(`"${f.name}" baixado.`);
  } catch (e) { delete dlState[f.id]; toast(`Falha ao baixar "${f.name}": ${e}`); }
  if (cur === c && view === 'text') renderMsgs(false);
}

/* ================= Chamada de voz / vídeo / tela ================= */
// L = mídia local. Microfone e áudio da tela são misturados numa trilha só (Web Audio).
const L = {dest: null, gain: null, an: null, micStream: null, micSrc: null, camStream: null, scrStream: null, scrSrc: null, mic: false, deaf: false, cam: false, scr: false, scrQ: null};
// V = chamada atual. Cada participante tem uma conexão direta (WebRTC) com cada outro.
const V = {conn: null, ch: null, peers: new Map(), focus: null};
const QUAL = {'720': {w: 1280, h: 720, fps: 30, hint: 'detail', br: 2.5e6}, '1080': {w: 1920, h: 1080, fps: 30, hint: 'detail', br: 4e6}, '1080-60': {w: 1920, h: 1080, fps: 60, hint: 'motion', br: 6e6}};

function ensureAudio() {
  ac();
  if (L.dest) return;
  L.dest = AC.createMediaStreamDestination();
  L.gain = AC.createGain(); L.gain.gain.value = 0; L.gain.connect(L.dest);
  L.an = AC.createAnalyser(); L.an.fftSize = 512; L.gain.connect(L.an);
}
const outAudio = () => L.dest.stream.getAudioTracks()[0];
const camTrack = () => (L.cam && L.camStream) ? L.camStream.getVideoTracks()[0] : null;
const scrTrack = () => (L.scr && L.scrStream) ? L.scrStream.getVideoTracks()[0] : null;
const vstate = () => ({mic: L.mic && !L.deaf, deaf: L.deaf, cam: L.cam, scr: L.scr});
function pushState() { if (V.conn) V.conn.send({t: 'vstate', state: vstate()}); renderUser(); }

async function micOn() {
  ensureAudio();
  if (!L.micStream) {
    try {
      L.micStream = await navigator.mediaDevices.getUserMedia({audio: {deviceId: S.prefs.micId ? {exact: S.prefs.micId} : undefined, echoCancellation: true, noiseSuppression: true, autoGainControl: true}});
      L.micSrc = AC.createMediaStreamSource(L.micStream); L.micSrc.connect(L.gain);
    } catch (e) {
      if (S.prefs.micId) { S.prefs.micId = ''; return micOn(); }
      toast('Não consegui acessar o microfone (' + e.name + '). Confira as permissões do sistema.'); return false;
    }
  }
  L.mic = true; applyGain(); return true;
}
function micRelease() {
  L.micStream?.getTracks().forEach(t => t.stop()); try { L.micSrc?.disconnect(); } catch (e) {}
  L.micStream = null; L.micSrc = null;
}
function applyGain() { if (L.gain) L.gain.gain.value = (L.mic && !L.deaf) ? 1 : 0; V.peers.forEach(p => p.audio.muted = L.deaf); }
async function toggleMic() {
  if (L.mic && !L.deaf) { L.mic = false; }
  else { L.deaf = false; if (!L.mic && !(await micOn())) return; L.mic = true; }
  applyGain(); pushState(); renderGridSoon();
}
function toggleDeaf() { L.deaf = !L.deaf; applyGain(); pushState(); renderGridSoon(); }

function setTrack(idx, track) {
  V.peers.forEach(p => { const tr = p.pc.getTransceivers()[idx]; if (tr) tr.sender.replaceTrack(track).catch(() => {}); });
  tuneAll();
}
function tuneAll() {
  const n = Math.max(1, V.peers.size);
  V.peers.forEach(p => {
    const trs = p.pc.getTransceivers();
    [[1, n > 3 ? 6e5 : 1.2e6], [2, L.scrQ?.br || 4e6]].forEach(([i, br]) => {
      const s = trs[i]?.sender; if (!s) return;
      try { const prm = s.getParameters(); if (!prm.encodings || !prm.encodings.length) prm.encodings = [{}]; prm.encodings[0].maxBitrate = br; s.setParameters(prm).catch(() => {}); } catch (e) {}
    });
  });
}
async function toggleCam() {
  if (L.cam) { L.camStream?.getTracks().forEach(t => t.stop()); L.camStream = null; L.cam = false; }
  else {
    try { L.camStream = await navigator.mediaDevices.getUserMedia({video: {deviceId: S.prefs.camId ? {exact: S.prefs.camId} : undefined, width: {ideal: 1280}, height: {ideal: 720}, frameRate: {ideal: 30}}}); L.cam = true; }
    catch (e) { toast('Não consegui acessar a câmera (' + e.name + ').'); return; }
  }
  setTrack(1, camTrack()); pushState(); renderGridSoon();
}
async function toggleScreen() {
  if (L.scr) { stopScreen(); return; }
  if (!navigator.mediaDevices?.getDisplayMedia) { toast('Este sistema não permite transmitir a tela.'); return; }
  const q = QUAL[$('#qual').value] || QUAL['1080'];
  try {
    L.scrStream = await navigator.mediaDevices.getDisplayMedia({
      video: {width: {ideal: q.w}, height: {ideal: q.h}, frameRate: {ideal: q.fps, max: q.fps}},
      audio: {echoCancellation: false, noiseSuppression: false, autoGainControl: false},
      systemAudio: 'include', selfBrowserSurface: 'exclude'
    });
  } catch (e) { if (e.name !== 'NotAllowedError') toast('Não consegui transmitir a tela (' + e.name + ').'); return; }
  const vt = L.scrStream.getVideoTracks()[0];
  try { vt.contentHint = q.hint; } catch (e) {}
  vt.addEventListener('ended', stopScreen);
  const at = L.scrStream.getAudioTracks()[0];
  if (at) { ensureAudio(); L.scrSrc = AC.createMediaStreamSource(new MediaStream([at])); L.scrSrc.connect(L.dest); }
  L.scrQ = q; L.scr = true; V.focus = 'scr:' + P().uid;
  setTrack(2, vt); pushState(); renderGridSoon();
  if (!at) toast('Transmitindo sem som. Para enviar o áudio, marque "Compartilhar áudio" na janela de seleção.', 7000);
}
function stopScreen() {
  if (!L.scr) return;
  L.scrStream?.getTracks().forEach(t => t.stop()); try { L.scrSrc?.disconnect(); } catch (e) {}
  L.scrSrc = null; L.scrStream = null; L.scr = false;
  setTrack(2, null); pushState(); renderGridSoon();
}

async function joinVoice(c, ch) {
  if (V.conn === c && V.ch === ch) { view = 'voice'; cur = c; render(); return; }
  if (!c.ok) { toast('Sem conexão com o servidor.'); return; }
  if (V.conn) leaveVoice();
  ensureAudio();
  V.conn = c; V.ch = ch; V.focus = null;
  if (!L.mic) await micOn();
  if (V.conn !== c) return;
  c.send({t: 'voice_join', channel: ch, state: vstate()});
  cur = c; view = 'voice'; beep('join'); render();
}
function leaveVoice(silent) {
  if (!V.conn) return;
  const c = V.conn;
  if (!silent) c.send({t: 'voice_leave'});
  V.peers.forEach((p, uid) => closePeer(uid));
  V.conn = null; V.ch = null; V.focus = null;
  if (L.cam) { L.camStream?.getTracks().forEach(t => t.stop()); L.camStream = null; L.cam = false; }
  if (L.scr) stopScreen();
  micRelease(); L.mic = false; applyGain();
  beep('leave');
  if (view === 'voice') { view = cur ? 'text' : 'home'; if (cur && curCh) { render(); renderMsgs(true); return; } }
  render();
}
// compara a lista de quem está na sala com as conexões abertas
function voiceSync(before) {
  const list = V.conn.voice[V.ch] || [];
  if (!list.find(u => u.uid === P().uid)) {
    // o servidor tirou a gente da sala (canal apagado ou reconexão)
    if (before.includes(P().uid)) { leaveVoice(true); toast('Você saiu da chamada.'); }
    return;
  }
  const uids = new Set(list.map(u => u.uid));
  V.peers.forEach((p, uid) => { if (!uids.has(uid)) { closePeer(uid); beep('leave'); } });
  const was = new Set(JSON.parse(before || '[]').map(u => u.uid));
  list.forEach(u => { if (u.uid !== P().uid && !was.has(u.uid) && was.size) beep('join'); });
  if (!V.focus) { const s = list.find(u => u.state?.scr); if (s) V.focus = 'scr:' + s.uid; }
  else if (V.focus.startsWith('scr:')) { const u = list.find(x => 'scr:' + x.uid === V.focus); if (!u || !u.state?.scr) V.focus = null; }
}
function sig(to, data) { V.conn?.send({t: 'signal', to, data}); }

function makePeer(uid, init) {
  closePeer(uid);
  const pc = new RTCPeerConnection({iceServers: V.conn.ice || []});
  const p = {uid, pc, init, pending: [], audio: new Audio(), cam: null, scr: null, an: null};
  p.audio.autoplay = true; p.audio.muted = L.deaf; p.audio.volume = S.prefs.vol?.[uid] ?? 1;
  V.peers.set(uid, p);
  if (init) {
    pc.addTransceiver(outAudio(), {direction: 'sendrecv'});
    pc.addTransceiver(camTrack() || 'video', {direction: 'sendrecv'});
    pc.addTransceiver(scrTrack() || 'video', {direction: 'sendrecv'});
  }
  pc.onicecandidate = e => { if (e.candidate) sig(uid, {c: e.candidate.toJSON()}); };
  pc.ontrack = e => {
    const i = pc.getTransceivers().indexOf(e.transceiver);
    if (i === 0) {
      const st = new MediaStream([e.track]);
      p.audio.srcObject = st;
      p.audio.play().then(() => $('#audioHint').hidden = true).catch(() => $('#audioHint').hidden = false);
      try { const src = AC.createMediaStreamSource(st); p.an = AC.createAnalyser(); p.an.fftSize = 512; src.connect(p.an); } catch (err) {}
    } else if (i === 1) p.cam = new MediaStream([e.track]);
    else if (i === 2) p.scr = new MediaStream([e.track]);
    renderGridSoon();
  };
  pc.onconnectionstatechange = () => {
    if (pc.connectionState === 'failed' && V.peers.get(uid) === p && p.init) {
      setTimeout(() => { if (V.peers.get(uid) === p) makePeer(uid, true); }, 1500);
    }
    renderGridSoon();
  };
  if (init) {
    (async () => {
      try { const o = await pc.createOffer(); await pc.setLocalDescription(o); sig(uid, {sdp: pc.localDescription}); tuneAll(); }
      catch (e) { console.warn(e); }
    })();
  }
  return p;
}
function closePeer(uid) {
  const p = V.peers.get(uid); if (!p) return;
  V.peers.delete(uid);
  try { p.pc.close(); } catch (e) {}
  p.audio.srcObject = null;
  renderGridSoon();
}
async function onSignal(from, data) {
  try {
    if (data.sdp?.type === 'offer') {
      const p = makePeer(from, false), pc = p.pc;
      await pc.setRemoteDescription(data.sdp);
      const tr = pc.getTransceivers();
      tr.forEach(t => { t.direction = 'sendrecv'; });
      await tr[0]?.sender.replaceTrack(outAudio());
      await tr[1]?.sender.replaceTrack(camTrack());
      await tr[2]?.sender.replaceTrack(scrTrack());
      await pc.setLocalDescription(await pc.createAnswer());
      sig(from, {sdp: pc.localDescription});
      for (const c of p.pending.splice(0)) await pc.addIceCandidate(c).catch(() => {});
      tuneAll();
    } else if (data.sdp?.type === 'answer') {
      const p = V.peers.get(from); if (!p) return;
      await p.pc.setRemoteDescription(data.sdp);
      for (const c of p.pending.splice(0)) await p.pc.addIceCandidate(c).catch(() => {});
    } else if (data.c) {
      const p = V.peers.get(from); if (!p) return;
      if (p.pc.remoteDescription) await p.pc.addIceCandidate(data.c).catch(() => {}); else p.pending.push(data.c);
    }
  } catch (e) { console.warn('sinal', e); }
}

// grade de vídeo da chamada
let gridT = null;
function renderGridSoon() { renderUser(); if (gridT) return; gridT = requestAnimationFrame(() => { gridT = null; if (view === 'voice') renderGrid(); renderChannels(); }); }
const tiles = new Map();
function tileEl(id) {
  let el = tiles.get(id);
  if (!el) {
    el = document.createElement('div'); el.className = 'tile'; el.dataset.tile = id;
    el.innerHTML = `<video autoplay playsinline muted></video><div class="av"></div><div class="lbl"></div><button class="fs" title="Tela cheia" aria-label="Tela cheia">${IC.fs}</button>`;
    el.querySelector('.fs').addEventListener('click', ev => { ev.stopPropagation(); fullscreen(el); });
    el.addEventListener('click', () => { V.focus = V.focus === id ? null : id; renderGrid(); });
    el.addEventListener('dblclick', () => fullscreen(el));
    tiles.set(id, el);
  }
  return el;
}
function fullscreen(el) { (document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen?.())?.catch?.(() => {}); }
function setVideo(el, stream, mirror) {
  const v = el.querySelector('video');
  if (v.srcObject !== stream) { v.srcObject = stream; if (stream) v.play().catch(() => {}); }
  v.classList.toggle('mirror', !!mirror);
}
function renderGrid() {
  const grid = $('#grid'); if (!V.conn) return;
  const list = V.conn.voice[V.ch] || [];
  const want = [];
  list.forEach(u => {
    const me = u.uid === P().uid, st = me ? vstate() : (u.state || {}), p = V.peers.get(u.uid), m = V.conn.member(u.uid);
    const cid = 'cam:' + u.uid, el = tileEl(cid);
    const camStream = me ? L.camStream : p?.cam;
    const hasCam = !!(st.cam && camStream);
    el.classList.toggle('vid', hasCam); setVideo(el, hasCam ? camStream : null, me);
    const av = el.querySelector('.av'); av.textContent = initial(m.name); av.style.background = color(u.uid);
    el.querySelector('.lbl').innerHTML = (st.deaf ? IC.headOff : st.mic ? '' : IC.micOff) + `<span>${esc(m.name)}${me ? ' (você)' : ''}</span>`;
    el.dataset.speak = u.uid;
    const conn = !me && p ? p.pc.connectionState : 'connected';
    let stEl = el.querySelector('.state');
    const msg = me ? '' : !p ? 'conectando...' : conn === 'failed' ? 'falha na conexão, tentando de novo' : conn !== 'connected' ? 'conectando...' : '';
    if (msg) { if (!stEl) { stEl = document.createElement('div'); stEl.className = 'state'; el.appendChild(stEl); } stEl.textContent = msg; } else stEl?.remove();
    want.push(cid);
    if (st.scr) {
      const sid = 'scr:' + u.uid, se = tileEl(sid), ss = me ? L.scrStream : p?.scr;
      se.classList.add('vid'); setVideo(se, ss || null, false);
      se.querySelector('.lbl').innerHTML = `<span class="live">AO VIVO</span><span>Tela de ${esc(m.name)}</span>`;
      want.push(sid);
    }
  });
  tiles.forEach((el, id) => { if (!want.includes(id)) { el.querySelector('video').srcObject = null; el.remove(); tiles.delete(id); } });
  if (V.focus && !want.includes(V.focus)) V.focus = null;
  want.forEach(id => { const el = tiles.get(id); el.classList.toggle('big', id === V.focus); if (el.parentNode !== grid) grid.appendChild(el); });
  grid.classList.toggle('focus', !!V.focus);
}
// quem está falando (borda verde)
const lvBuf = new Uint8Array(512);
function level(an) { if (!an) return 0; an.getByteTimeDomainData(lvBuf); let s = 0; for (let i = 0; i < lvBuf.length; i++) { const x = (lvBuf[i] - 128) / 128; s += x * x; } return Math.sqrt(s / lvBuf.length); }
setInterval(() => {
  if (!V.conn) return;
  const speak = new Set();
  if (L.mic && !L.deaf && level(L.an) > 0.02) speak.add(P().uid);
  if (!L.deaf) V.peers.forEach((p, uid) => { if (level(p.an) > 0.02) speak.add(uid); });
  document.querySelectorAll('[data-speak]').forEach(el => {
    const on = speak.has(el.dataset.speak);
    el.classList.toggle(el.classList.contains('tile') ? 'speak' : 'speaking', on);
  });
}, 120);

/* ================= Hospedagem (só no app) ================= */
async function startHosting(port, name) {
  const info = await T.core.invoke('host_start', {port, name});
  S.hosting = {enabled: true, port: info.port, name: info.name}; await store.save();
  return info;
}
async function inviteModal(c) {
  let html = `<h2>Convide seus amigos</h2><p class="sub">Mande o convite. Eles colam em <b>+ → Entrar com convite</b>.</p>`;
  if (c.e.hosted && T) {
    const info = await T.core.invoke('host_info');
    if (!info.running) { toast('Seu servidor está desligado. Ligue em Configurações → Meu servidor.'); return; }
    const inv = ip => `${ip}:${info.port}/${info.key}`;
    const rows = (info.addrs || []).map(a => `<label class="f">${esc(a.label.toUpperCase())} <span style="font-weight:400">(${esc(a.iface)})</span></label><div class="inv"><code>${esc(inv(a.ip))}</code><button class="btn" data-copy="${esc(inv(a.ip))}">Copiar</button></div>`).join('');
    html += `<label class="f">INTERNET (IP PÚBLICO)</label><div class="inv"><code id="pubInv">descobrindo...</code><button class="btn" id="pubCopy" disabled>Copiar</button></div>${rows}
      <div class="note"><b>Qual usar?</b> Se vocês usam <b>Radmin VPN</b>, <b>Tailscale</b> ou <b>ZeroTier</b>, mande o convite dessa rede: funciona sem mexer no roteador.
      O convite de <b>Internet</b> só funciona se a porta <b>${info.port}</b> (TCP) estiver liberada no seu roteador e sua operadora não usar CGNAT.
      Amigos na mesma casa usam o de <b>Rede local</b>.</div>`;
    const card = modal(html + `<div class="acts"><button class="btn acc" data-close="1">Pronto</button></div>`, {wide: true});
    T.core.invoke('public_ip').then(ip => {
      const el = card.querySelector('#pubInv'); if (!el) return;
      el.textContent = inv(ip); const b = card.querySelector('#pubCopy'); b.disabled = false; b.dataset.copy = inv(ip);
    }).catch(() => { const el = card.querySelector('#pubInv'); if (el) el.textContent = 'não consegui descobrir (sem internet?)'; });
  } else {
    const inv = `${c.e.addr}/${c.key}`;
    modal(html + `<div class="inv"><code>${esc(inv)}</code><button class="btn" data-copy="${esc(inv)}">Copiar</button></div><div class="acts"><button class="btn acc" data-close="1">Pronto</button></div>`);
  }
}

/* ================= Telas: conta, adicionar servidor, configurações ================= */
function accountModal(edit) {
  const p = P() || {};
  modal(`<h2>${edit ? 'Minha conta' : 'Crie sua conta'}</h2><p class="sub">${edit ? 'Seus amigos veem essas informações.' : 'É rapidinho: só seu nome e sua idade. Fica salvo neste computador.'}</p>
    <form id="accForm"><label class="f" for="accName">NOME</label><input class="in" id="accName" maxlength="32" value="${esc(p.name || '')}" placeholder="Como seus amigos vão te ver" autocomplete="nickname">
    <label class="f" for="accAge">IDADE</label><input class="in" id="accAge" type="number" min="1" max="120" value="${esc(p.age || '')}" placeholder="Sua idade">
    <div class="err" id="accErr"></div><div class="acts">${edit ? '<button type="button" class="btn" data-close="1">Cancelar</button>' : ''}<button class="btn acc" type="submit">${edit ? 'Salvar' : 'Criar conta'}</button></div></form>`, {locked: !edit});
  $('#accForm').addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('#accName').value.trim(), age = parseInt($('#accAge').value, 10);
    if (!name) return $('#accErr').textContent = 'Escolha um nome.';
    if (!(age >= 1 && age <= 120)) return $('#accErr').textContent = 'Coloque uma idade válida.';
    const first = !S.profile;
    S.profile = {uid: S.profile?.uid || (crypto.randomUUID ? crypto.randomUUID() : rid() + rid()), name, age, created: S.profile?.created || Date.now()};
    await store.save(); closeModal();
    if (first) boot2(); else { conns.forEach(c => c.reconnect()); render(); }
  });
}

function addModal() {
  modal(`<h2>Adicionar um servidor</h2><p class="sub">Entre no servidor de um amigo ou crie o seu.</p><div class="choice">
    <button data-act="join"><span class="ic">${IC.join}</span><span><b>Entrar com convite</b><small>Cole o convite que seu amigo te mandou</small></span></button>
    ${T ? `<button data-act="host"><span class="ic" style="background:var(--ok)">${IC.server}</span><span><b>Criar meu servidor</b><small>Roda no seu computador, com a sua internet</small></span></button>` : ''}
    </div>`);
}
function joinModal() {
  modal(`<h2>Entrar num servidor</h2><p class="sub">Cole o convite. Ele se parece com <code>200.150.10.20:7777/aB3dE5fG7hJ9kL1m</code></p>
    <form id="joinForm"><label class="f" for="invIn">CONVITE</label><input class="in" id="invIn" placeholder="IP:porta/chave" spellcheck="false">
    <div class="err" id="joinErr"></div><div class="acts"><button type="button" class="btn" data-close="1">Voltar</button><button class="btn acc" type="submit" id="joinBtn">Entrar</button></div></form>`);
  $('#joinForm').addEventListener('submit', async e => {
    e.preventDefault();
    const inv = parseInvite($('#invIn').value);
    if (!inv) return $('#joinErr').textContent = 'Esse convite não está no formato certo (IP:porta/chave).';
    $('#joinBtn').disabled = true; $('#joinErr').textContent = 'Procurando o servidor...';
    try {
      const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 8000);
      const r = await fetch(`http://${inv.addr}/api/info?key=${enc(inv.key)}`, {signal: ctl.signal}); clearTimeout(tm);
      if (r.status === 401) throw new Error('A chave do convite está errada.');
      const d = await r.json();
      closeModal(); addServer({addr: inv.addr, key: inv.key, name: d.name, ...(inv.owner ? {owner: inv.owner} : {})}); toast(`Você entrou em ${d.name}!`);
    } catch (err) {
      $('#joinBtn').disabled = false;
      $('#joinErr').textContent = err.message?.includes('chave') ? err.message : 'Não consegui falar com o servidor. Confira se o dono está com o Discórdia aberto, se vocês estão na mesma VPN (se usarem uma) e se o endereço está certo.';
    }
  });
}
function hostModal() {
  if (S.hosting?.enabled) { const mine = [...conns.values()].find(c => c.e.hosted); if (mine) { closeModal(); selectServer(mine); inviteModal(mine); return; } }
  modal(`<h2>Criar meu servidor</h2><p class="sub">O servidor roda neste computador. Ele fica no ar enquanto o Discórdia estiver aberto.</p>
    <form id="hostForm"><label class="f" for="hName">NOME DO SERVIDOR</label><input class="in" id="hName" maxlength="40" value="${esc((P()?.name || 'Meu') + ' e amigos')}">
    <label class="f" for="hPort">PORTA</label><input class="in" id="hPort" type="number" min="1024" max="65535" value="7777">
    <div class="note">Quando o Windows perguntar sobre o <b>Firewall</b>, clique em <b>Permitir</b>, senão seus amigos não conseguem entrar.</div>
    <div class="err" id="hErr"></div><div class="acts"><button type="button" class="btn" data-close="1">Voltar</button><button class="btn ok" type="submit" id="hBtn">Criar servidor</button></div></form>`);
  $('#hostForm').addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('#hName').value.trim() || 'Meu servidor', port = parseInt($('#hPort').value, 10) || 7777;
    $('#hBtn').disabled = true;
    try {
      const info = await startHosting(port, name);
      closeModal();
      addServer({addr: `127.0.0.1:${info.port}`, key: info.key, owner: info.owner, name: info.name, hosted: true});
      setTimeout(() => inviteModal(cur), 400);
    } catch (err) { $('#hBtn').disabled = false; $('#hErr').textContent = String(err); }
  });
}

async function settingsModal(tab = 'conta') {
  const tabs = [['conta', 'Minha conta'], ['av', 'Voz e vídeo']].concat(T ? [['srv', 'Meu servidor']] : []);
  let body = '';
  if (tab === 'conta') {
    body = `<div style="display:flex;gap:14px;align-items:center"><div class="av" style="width:64px;height:64px;font-size:26px;background:${color(P().uid)}">${esc(initial(P().name))}</div><div><b style="font-size:18px">${esc(P().name)}</b><div style="color:var(--mut)">${esc(P().age)} anos</div></div></div>
      <div class="acts" style="justify-content:flex-start"><button class="btn acc" data-act="editacc">Editar nome e idade</button></div>
      <div class="note">Sua conta fica salva neste computador. Os servidores lembram de você por um código interno, então mudar o nome não te tira de nenhum servidor.</div>`;
  } else if (tab === 'av') {
    let mics = [], cams = [];
    try { const ds = await navigator.mediaDevices.enumerateDevices(); mics = ds.filter(d => d.kind === 'audioinput' && d.deviceId); cams = ds.filter(d => d.kind === 'videoinput' && d.deviceId); } catch (e) {}
    const opts = (list, curId) => '<option value="">Padrão do sistema</option>' + list.map((d, i) => `<option value="${esc(d.deviceId)}"${d.deviceId === curId ? ' selected' : ''}>${esc(d.label || 'Dispositivo ' + (i + 1))}</option>`).join('');
    body = `<label class="f" for="sMic">MICROFONE</label><select class="in" id="sMic">${opts(mics, S.prefs.micId)}</select>
      <label class="f" for="sCam">CÂMERA</label><select class="in" id="sCam">${opts(cams, S.prefs.camId)}</select>
      <label class="f" for="sQual">QUALIDADE PADRÃO DA TRANSMISSÃO DE TELA</label><select class="in" id="sQual">${Object.keys(QUAL).map(k => `<option value="${k}"${(S.prefs.qual || '1080') === k ? ' selected' : ''}>${$('#qual').querySelector(`[value="${k}"]`).textContent}</option>`).join('')}</select>
      ${!mics.some(m => m.label) ? '<div class="note">Os nomes dos aparelhos aparecem depois da primeira vez que você entra numa chamada.</div>' : ''}`;
  } else {
    const info = await T.core.invoke('host_info');
    body = info.running
      ? `<p><b style="color:var(--ok)">● Ligado</b> na porta ${info.port}: <b>${esc(info.name)}</b></p><div class="row" style="justify-content:flex-start"><button class="btn acc" data-act="invite">Ver convites</button><button class="btn" data-act="folder">Abrir pasta dos dados</button><button class="btn danger" data-act="hoststop">Desligar servidor</button></div>
         <div class="note">Seu servidor liga sozinho quando você abre o Discórdia. Mensagens e arquivos ficam salvos na pasta dos dados, no seu computador.</div>`
      : S.hosting ? `<p><b style="color:var(--mut)">● Desligado</b></p><div class="row" style="justify-content:flex-start"><button class="btn ok" data-act="hoststart">Ligar servidor</button></div>`
      : `<p>Você ainda não criou um servidor.</p><div class="row" style="justify-content:flex-start"><button class="btn ok" data-act="host">Criar meu servidor</button></div>`;
  }
  modal(`<div class="tabs">${tabs.map(([k, n]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('')}</div>${body}<div class="acts"><button class="btn" data-close="1">Fechar</button></div>`, {wide: true});
  $('#sMic')?.addEventListener('change', async e => { S.prefs.micId = e.target.value; store.save(); if (L.micStream) { const was = L.mic; micRelease(); L.mic = false; if (was) await micOn(); pushState(); } });
  $('#sCam')?.addEventListener('change', async e => { S.prefs.camId = e.target.value; store.save(); if (L.cam) { await toggleCam(); await toggleCam(); } });
  $('#sQual')?.addEventListener('change', e => { S.prefs.qual = e.target.value; $('#qual').value = e.target.value; store.save(); });
}

/* ---------- cartão de perfil ---------- */
function showProfile(c, uid, x, y) {
  const m = c.member(uid), me = uid === P().uid, inCall = V.conn === c && V.peers.has(uid);
  const pop = $('#pop');
  pop.innerHTML = `<div class="ph" style="background:${color(uid)}"></div><div class="pb"><div class="av" style="background:${color(uid)}">${esc(initial(m.name))}</div>
    <h3>${esc(m.name)}${me ? ' (você)' : ''}</h3><p>${m.age ? esc(m.age) + ' anos' : ''}</p><p>${m.online ? '<span style="color:var(--ok)">● Online</span>' : 'Visto por último: ' + when(m.last_seen || 0)}</p>
    ${inCall ? `<label for="pVol">VOLUME</label><input type="range" id="pVol" min="0" max="1" step="0.05" value="${S.prefs.vol?.[uid] ?? 1}">` : ''}</div>`;
  pop.hidden = false;
  const r = pop.getBoundingClientRect();
  pop.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, x)) + 'px';
  pop.style.top = Math.max(8, Math.min(innerHeight - r.height - 8, y)) + 'px';
  $('#pVol')?.addEventListener('input', e => {
    const v = +e.target.value; (S.prefs.vol = S.prefs.vol || {})[uid] = v;
    const p = V.peers.get(uid); if (p) p.audio.volume = v; clearTimeout(pop._t); pop._t = setTimeout(() => store.save(), 400);
  });
}
document.addEventListener('mousedown', e => { if (!$('#pop').hidden && !e.target.closest('#pop')) $('#pop').hidden = true; if (!e.target.closest('#srvMenu,#srvHead')) $('#srvMenu').hidden = true; });

/* ---------- menu do servidor ---------- */
function toggleSrvMenu() {
  const m = $('#srvMenu');
  if (!cur) return;
  if (!m.hidden) { m.hidden = true; return; }
  m.innerHTML = `<button data-act="invite">Convidar pessoas</button>` +
    (cur.owner ? `<button data-act="newtext">Criar canal de texto</button><button data-act="newvoice">Criar canal de voz</button><button data-act="rename">Renomear servidor</button><button data-act="manage">Gerenciar canais</button>` : '') +
    `<hr>${cur.e.hosted ? '' : '<button class="danger" data-act="leave">Sair do servidor</button>'}${cur.e.hosted ? '<button data-act="srvsettings">Configurações do meu servidor</button>' : ''}`;
  m.hidden = false;
}
function promptModal(title, label, value, cb) {
  modal(`<h2>${esc(title)}</h2><form id="pf"><label class="f" for="pIn">${esc(label)}</label><input class="in" id="pIn" maxlength="40" value="${esc(value || '')}"><div class="acts"><button type="button" class="btn" data-close="1">Cancelar</button><button class="btn acc" type="submit">Salvar</button></div></form>`);
  $('#pf').addEventListener('submit', e => { e.preventDefault(); const v = $('#pIn').value.trim(); if (v) { cb(v); closeModal(); } });
}
function manageModal() {
  const c = cur;
  const row = ch => `<div class="inv"><span class="tag">${ch.kind === 'text' ? '# texto' : 'voz'}</span><code>${esc(ch.name)}</code><button class="btn" data-rench="${esc(ch.id)}">Renomear</button><button class="btn danger" data-delch="${esc(ch.id)}">Apagar</button></div>`;
  modal(`<h2>Canais</h2><p class="sub">Apagar um canal de texto apaga também o histórico dele para todos.</p>${c.channels.map(row).join('')}<div class="acts"><button class="btn" data-close="1">Fechar</button></div>`, {wide: true});
}

/* ================= Cliques (delegação) ================= */
document.addEventListener('click', async e => {
  const t = e.target.closest('button,[data-ch],[data-voice],[data-user],[data-srv],a,img');
  if (!t) return;
  const d = t.dataset;
  if (t.tagName === 'A' && d.link) { e.preventDefault(); openLink(t.href); return; }
  if (t.tagName === 'IMG' && t.closest('.m .t')) { $('#lightbox img').src = t.src; $('#lightbox').hidden = false; return; }
  if (d.srv) { const c = conns.get(d.srv); if (c) selectServer(c); return; }
  if (d.ch) { openChannel(d.ch); return; }
  if (d.voice) { joinVoice(cur, d.voice); return; }
  if (d.user && cur && t.tagName !== 'BUTTON') { const r = t.getBoundingClientRect(); showProfile(cur, d.user, r.right + 10, r.top); return; }
  if (d.close) { closeModal(); return; }
  if (d.copy) { copy(d.copy, t); return; }
  if (d.tab) { settingsModal(d.tab); return; }
  if (d.addch) { const kind = d.addch; promptModal(kind === 'text' ? 'Novo canal de texto' : 'Novo canal de voz', 'NOME DO CANAL', '', v => cur.send({t: 'chan_create', name: v, kind})); return; }
  if (d.rench) { const ch = cur.channels.find(c => c.id === d.rench); promptModal('Renomear canal', 'NOME DO CANAL', ch?.name, v => cur.send({t: 'chan_rename', id: d.rench, name: v})); return; }
  if (d.delch) { const ch = cur.channels.find(c => c.id === d.delch); if (t.dataset.sure) { cur.send({t: 'chan_delete', id: d.delch}); t.closest('.inv').remove(); } else { t.dataset.sure = '1'; t.textContent = `Apagar "${ch?.name}"?`; } return; }
  if (d.del) { if (t.dataset.sure) { cur.send({t: 'del', id: +d.del}); } else { t.dataset.sure = '1'; t.style.color = 'var(--bad)'; t.title = 'Clique de novo para apagar'; setTimeout(() => { delete t.dataset.sure; t.style.color = ''; }, 2500); } return; }
  if (d.dl) { const f = findFile(d.dl); if (f) download(cur, f); return; }
  if (d.reveal) { const s = dlState[d.reveal]; if (s?.dest) T.opener.revealItemInDir(s.dest).catch(err => toast('' + err)); return; }
  if (d.older) { const list = cur.msgs[curCh]; if (list?.length) cur.send({t: 'history', channel: curCh, before: list[0].id}); return; }
  switch (d.act) {
    case 'join': joinModal(); break;
    case 'host': hostModal(); break;
    case 'invite': $('#srvMenu').hidden = true; inviteModal(cur); break;
    case 'newtext': $('#srvMenu').hidden = true; promptModal('Novo canal de texto', 'NOME DO CANAL', '', v => cur.send({t: 'chan_create', name: v, kind: 'text'})); break;
    case 'newvoice': $('#srvMenu').hidden = true; promptModal('Novo canal de voz', 'NOME DO CANAL', '', v => cur.send({t: 'chan_create', name: v, kind: 'voice'})); break;
    case 'rename': $('#srvMenu').hidden = true; promptModal('Renomear servidor', 'NOME DO SERVIDOR', cur.name, v => cur.send({t: 'server_rename', name: v})); break;
    case 'manage': $('#srvMenu').hidden = true; manageModal(); break;
    case 'leave': $('#srvMenu').hidden = true; if (t.dataset.sure) removeServer(cur); else { t.dataset.sure = '1'; t.textContent = 'Clique de novo para sair'; $('#srvMenu').hidden = false; } break;
    case 'srvsettings': $('#srvMenu').hidden = true; settingsModal('srv'); break;
    case 'editacc': accountModal(true); break;
    case 'folder': T.opener.revealItemInDir(await T.core.invoke('server_folder')).catch(err => toast('' + err)); break;
    case 'hoststop': if (V.conn?.e.hosted) leaveVoice(); await T.core.invoke('host_stop'); S.hosting.enabled = false; await store.save(); toast('Servidor desligado. Seus amigos não conseguem entrar até você ligar de novo.'); settingsModal('srv'); break;
    case 'hoststart': try { await startHosting(S.hosting.port, S.hosting.name); conns.forEach(c => { if (c.e.hosted) c.reconnect(); }); toast('Servidor ligado.'); } catch (err) { toast('' + err); } settingsModal('srv'); break;
  }
});
document.addEventListener('contextmenu', e => { const t = e.target.closest('[data-user]'); if (t && cur) { e.preventDefault(); showProfile(cur, t.dataset.user, e.clientX, e.clientY); } });
function findFile(id) { for (const l of Object.values(cur?.msgs || {})) for (const m of l) if (m.file?.id === id) return m.file; return null; }

$('#addServer').addEventListener('click', addModal);
$('#srvHead').addEventListener('click', toggleSrvMenu);
$('#srvHead').addEventListener('keydown', e => { if (e.key === 'Enter') toggleSrvMenu(); });
$('#bSet').addEventListener('click', () => settingsModal());
$('#userPanel .who').addEventListener('click', () => settingsModal('conta'));
$('#bMic').addEventListener('click', () => V.conn ? toggleMic() : toast('Entre num canal de voz para falar.'));
$('#bDeaf').addEventListener('click', () => { L.deaf = !L.deaf; applyGain(); pushState(); });
$('#cMic').addEventListener('click', toggleMic);
$('#cDeaf').addEventListener('click', toggleDeaf);
$('#cCam').addEventListener('click', toggleCam);
$('#cScr').addEventListener('click', toggleScreen);
$('#cLeave').addEventListener('click', () => leaveVoice());
$('#vpLeave').addEventListener('click', () => leaveVoice());
$('#vpCam').addEventListener('click', toggleCam);
$('#vpScr').addEventListener('click', toggleScreen);
$('#qual').addEventListener('change', e => { S.prefs.qual = e.target.value; store.save(); });
$('#audioHint').addEventListener('click', () => { ac(); V.peers.forEach(p => p.audio.play().catch(() => {})); $('#audioHint').hidden = true; });
$('#lightbox').addEventListener('click', () => $('#lightbox').hidden = true);
$('#msgs').addEventListener('scroll', e => { const b = e.target; if (b.scrollTop < 40 && cur?.more[curCh] && !b._loading) { b._loading = 1; const l = cur.msgs[curCh]; if (l?.length) cur.send({t: 'history', channel: curCh, before: l[0].id}); setTimeout(() => b._loading = 0, 800); } });
document.addEventListener('pointerdown', () => { if (AC?.state === 'suspended') AC.resume(); }, {passive: true});

/* ================= Início ================= */
async function boot() {
  const saved = await store.load();
  S = Object.assign({profile: null, servers: [], hosting: null, prefs: {}}, saved || {});
  S.prefs = S.prefs || {};
  if (S.prefs.qual) $('#qual').value = S.prefs.qual;
  if (!S.profile) { accountModal(false); return; }
  boot2();
}
async function boot2() {
  render();
  if (T && S.hosting?.enabled) {
    try { const info = await T.core.invoke('host_start', {port: S.hosting.port, name: S.hosting.name}); const e = S.servers.find(x => x.hosted); if (e) { e.key = info.key; e.owner = info.owner; e.addr = `127.0.0.1:${info.port}`; } }
    catch (err) { toast('Não consegui ligar seu servidor: ' + err, 9000); }
  }
  S.servers.forEach(e => { if (!conns.has(e.key)) conns.set(e.key, new Conn(e)); });
  const last = S.prefs.lastSrv && conns.get(S.prefs.lastSrv);
  const first = last || conns.values().next().value;
  if (first) selectServer(first); else render();
}
boot();
}
