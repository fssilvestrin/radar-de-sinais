'use strict';
const { app, BrowserWindow, Tray, Menu, nativeImage, ipcMain, Notification, shell, powerMonitor, powerSaveBlocker, protocol, net, dialog, safeStorage, session } = require('electron');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');

const APP_ID = 'com.felipe.radardesinais';
app.setAppUserModelId(APP_ID);
app.setName('Radar de Sinais');
protocol.registerSchemesAsPrivileged([{ scheme: 'escudo', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

if (!app.requestSingleInstanceLock()) { app.quit(); }
else {

const START_HIDDEN = process.argv.includes('--hidden');
const UD = app.getPath('userData');
const DATA = path.join(UD, 'dados');
const BK = path.join(DATA, 'backups');
const FILE = path.join(DATA, 'radar-dados.json');
const PREFS = path.join(UD, 'programa.json');
const ICO = path.join(__dirname, 'icons', process.platform === 'win32' ? 'icon.ico' : 'icon.png');
const TRAY_ICO = path.join(__dirname, 'icons', process.platform === 'win32' ? 'tray.ico' : 'tray.png');
fs.mkdirSync(BK, { recursive: true });
const ESC = path.join(UD, 'escudos');
fs.mkdirSync(ESC, { recursive: true });

/* escudos: 1º a pasta local (pack do usuário, pelo nome do time ou id), 2º download simples, guardado no computador */
const escInFlight = new Map();
const norm = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\.(png|webp|jpe?g|svg)$/, '').replace(/[^a-z0-9]+/g, ' ').trim();
let escIdx = null, escIdxAt = 0;
function escIndex() {
  if (escIdx && Date.now() - escIdxAt < 20000) return escIdx;
  escIdx = new Map(); escIdxAt = Date.now();
  try { for (const f of fs.readdirSync(ESC)) if (/\.(png|webp|jpe?g|svg)$/i.test(f)) escIdx.set(norm(f), f); } catch (e) {}
  return escIdx;
}
const MIME = { png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg', svg: 'image/svg+xml' };
function escLocal(id, name) {
  const idx = escIndex(), n = norm(name);
  let f = idx.get(String(id)) || (n && idx.get(n));
  if (!f && n) { const short = n.replace(/\b(fc|cf|sc|ac|afc|ec|se|cr|ca|club|clube|de|futebol|football)\b/g, ' ').replace(/\s+/g, ' ').trim();
    if (short.length >= 4) for (const [k, v] of idx) { const ks = k.replace(/\b(fc|cf|sc|ac|afc|ec|se|cr|ca|club|clube|de|futebol|football)\b/g, ' ').replace(/\s+/g, ' ').trim(); if (ks === short) { f = v; break; } } }
  if (!f) return null;
  return { buf: fs.readFileSync(path.join(ESC, f)), type: MIME[f.split('.').pop().toLowerCase()] || 'image/png' };
}
async function escudo(id, name) {
  const loc = escLocal(id, name); if (loc) return loc;
  const cache = path.join(ESC, 'baixados', id + '.png'), miss = path.join(ESC, 'baixados', id + '.miss');
  if (fs.existsSync(cache)) return { buf: fs.readFileSync(cache), type: 'image/png' };
  try { if (Date.now() - fs.statSync(miss).mtimeMs < 864e5) return null; } catch (e) {}
  if (escInFlight.has(id)) return escInFlight.get(id);
  const p = (async () => {
    try {
      const r = await net.fetch('https://media.api-sports.io/football/teams/' + id + '.png');
      if (!r.ok || !/^image\//.test(r.headers.get('content-type') || '')) throw new Error('HTTP ' + r.status);
      const buf = Buffer.from(await r.arrayBuffer());
      fs.mkdirSync(path.dirname(cache), { recursive: true }); writeAtomic(cache, buf); return { buf, type: 'image/png' };
    } catch (e) { try { fs.mkdirSync(path.dirname(miss), { recursive: true }); fs.writeFileSync(miss, String(e.message || e)); } catch (er) {} return null; }
    finally { escInFlight.delete(id); }
  })();
  escInFlight.set(id, p); return p;
}
/* lista de times vistos, para saber como nomear os arquivos do pack */
let teamsSeen = null;
function addTeams(list) {
  if (!teamsSeen) teamsSeen = readJSON(path.join(ESC, '_times.json'), {});
  let ch = false;
  (list || []).forEach(t => { if (t && t.id && t.name && !teamsSeen[t.id]) { teamsSeen[t.id] = { name: String(t.name), lg: String(t.lg || '') }; ch = true; } });
  if (!ch) return;
  try {
    writeAtomic(path.join(ESC, '_times.json'), JSON.stringify(teamsSeen));
    const rows = Object.entries(teamsSeen).sort((a, b) => (a[1].lg + a[1].name).localeCompare(b[1].lg + b[1].name));
    const txt = 'Escudos do Radar de Sinais\r\n\r\nColoque nesta pasta um arquivo .png (ou .webp, .jpg, .svg) por time.\r\nO nome do arquivo pode ser o nome do time (ex.: Flamengo.png) ou o número dele (ex.: 127.png).\r\nMaiúsculas e acentos não importam. Depois clique em "Baixar escudos de novo" na bandeja ou reabra o programa.\r\n\r\nTimes que já apareceram nas suas análises (nome  →  número):\r\n\r\n' +
      rows.map(([id, t]) => (t.lg ? '[' + t.lg + ']  ' : '') + t.name + '  →  ' + id + '.png').join('\r\n') + '\r\n';
    writeAtomic(path.join(ESC, 'LEIA - lista de times.txt'), txt);
  } catch (e) {}
}
function escRetry() { escIdx = null; try { const d = path.join(ESC, 'baixados'); fs.readdirSync(d).filter(f => f.endsWith('.miss')).forEach(f => fs.unlinkSync(path.join(d, f))); } catch (e) {} }
function escInfo() { const idx = escIndex(); let dl = 0; try { dl = fs.readdirSync(path.join(ESC, 'baixados')).filter(f => f.endsWith('.png')).length; } catch (e) {} return { pack: idx.size, dl, dir: ESC, teams: Object.keys(teamsSeen || readJSON(path.join(ESC, '_times.json'), {})).length }; }

const readJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };
const writeAtomic = (f, s) => { const t = f + '.tmp'; fs.writeFileSync(t, s); fs.renameSync(t, f); };
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

/* ---------- armazenamento grande (sem o limite de ~5 MB do localStorage): um arquivo por chave ---------- */
const KV = path.join(DATA, 'kv');
fs.mkdirSync(KV, { recursive: true });
const kvOk = k => typeof k === 'string' && /^rt_[a-z0-9_]+$/i.test(k);
const kvFile = k => path.join(KV, k + '.json');
ipcMain.on('kv:get', (e, k) => { try { e.returnValue = kvOk(k) && fs.existsSync(kvFile(k)) ? fs.readFileSync(kvFile(k), 'utf8') : null; } catch (er) { e.returnValue = null; } });
ipcMain.on('kv:keys', e => { try { e.returnValue = fs.readdirSync(KV).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)); } catch (er) { e.returnValue = []; } });
const kvWrite = (k, v) => { if (!kvOk(k)) return false; if (v == null) { try { fs.unlinkSync(kvFile(k)); } catch (er) {} return true; } writeAtomic(kvFile(k), String(v)); return true; };
ipcMain.on('kv:set', (e, k, v) => { try { kvWrite(k, v); } catch (er) {} });
ipcMain.on('kv:setSync', (e, list) => { let ok = true; try { (list || []).forEach(([k, v]) => { try { kvWrite(k, v); } catch (er) { ok = false; } }); } catch (er) { ok = false; } e.returnValue = ok; });

/* ---------- cofre: chave da API e token do Telegram fora dos backups ---------- */
const SEC = path.join(UD, 'cofre.bin');
const secRead = () => { try { const b = fs.readFileSync(SEC); const t = safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(b) : b.toString('utf8'); return JSON.parse(t); } catch (e) { return {}; } };
ipcMain.on('sec:get', e => { e.returnValue = secRead(); });
ipcMain.on('sec:set', (e, o) => { try { const cur = Object.assign(secRead(), o || {}); const t = JSON.stringify(cur); fs.writeFileSync(SEC, safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(t) : Buffer.from(t, 'utf8')); } catch (er) {} });

let prefs = Object.assign({ autostart: true, paused: false, hinted: false, firstRun: true }, readJSON(PREFS, {}));
const savePrefs = () => { try { writeAtomic(PREFS, JSON.stringify(prefs, null, 1)); } catch (e) {} };

function applyAutostart() {
  if (process.platform !== 'win32' && process.platform !== 'darwin') return;
  if (!app.isPackaged) return;
  app.setLoginItemSettings({ openAtLogin: !!prefs.autostart, path: process.execPath, args: ['--hidden'], name: 'Radar de Sinais' });
}

let win = null, tray = null, quitting = false, status = 'Radar de Sinais';
/* ---------- celular: página simples servida pelo próprio Radar na rede de casa (link com chave secreta) ---------- */
const http = require('http'), os = require('os');
let mobSrv = null, mobState = '{"L":[]}', mobTok = null;
const mobTokGet = () => { if (!mobTok) { mobTok = prefs.mobTok || crypto.randomBytes(12).toString('hex'); if (!prefs.mobTok) { prefs.mobTok = mobTok; savePrefs(); } } return mobTok; };
const mobIps = () => Object.values(os.networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => i.address);
/* 1.61.1: a página do celular só atende aparelhos da rede local (casa) — nunca um endereço da internet */
function mobLocal(ip) { ip = String(ip || '').replace(/^::ffff:/, ''); return ip === '::1' || /^127\./.test(ip) || /^10\./.test(ip) || /^192\.168\./.test(ip) || /^172\.(1[6-9]|2\d|3[01])\./.test(ip) || /^169\.254\./.test(ip) || /^f[cd][0-9a-f]{2}:/i.test(ip) || /^fe80:/i.test(ip); }
function mobStart(port) {
  if (mobSrv) return true;
  const tok = mobTokGet();
  mobSrv = http.createServer((req, res) => {
    try {
      if (!mobLocal(req.socket && req.socket.remoteAddress)) { res.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' }); res.end('Só na rede de casa.'); return; }
      /* 1.82: ícone e fonte são arquivos públicos do app (sem dado nenhum): abrem sem a chave, para a tela inicial do celular e a fonte Inter funcionarem */
      const u0 = new URL(req.url, 'http://x');
      if (u0.pathname === '/icon.png') { res.writeHead(200, { 'content-type': 'image/png', 'cache-control': 'max-age=86400' }); res.end(fs.readFileSync(path.join(__dirname, 'icons', 'icon.png'))); return; }
      if (u0.pathname === '/inter.woff2') { res.writeHead(200, { 'content-type': 'font/woff2', 'cache-control': 'max-age=604800' }); res.end(fs.readFileSync(path.join(__dirname, 'fonts', 'inter-latin-wght-normal.woff2'))); return; }
      const u = new URL(req.url, 'http://x'), tq = Buffer.from(String(u.searchParams.get('t') || '')), tb = Buffer.from(tok), ok = tq.length === tb.length && crypto.timingSafeEqual(tq, tb);
      if (!ok) { res.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' }); res.end('Link inválido. Abra o link mostrado em Ajustes › Celular.'); return; }
      if (u.pathname === '/s.json') { res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(mobState); return; }
      if (u.pathname === '/manifest.webmanifest') { res.writeHead(200, { 'content-type': 'application/manifest+json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify({ name: 'Radar de Sinais', short_name: 'Radar', start_url: '/?t=' + encodeURIComponent(tok), scope: '/', display: 'standalone', background_color: '#07090A', theme_color: '#07090A', icons: [{ src: '/icon.png', sizes: '512x512', type: 'image/png', purpose: 'any' }] })); return; }
      if (u.pathname === '/') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': "default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; font-src 'self'; img-src 'self' data:; manifest-src 'self'; connect-src 'self'" }); res.end(fs.readFileSync(path.join(__dirname, 'mobile.html'), 'utf8')); return; }
      res.writeHead(404); res.end();
    } catch (e) { try { res.writeHead(500); res.end(); } catch (_) {} }
  });
  mobSrv.on('error', () => { mobSrv = null; });
  mobSrv.listen(port || 8787, '0.0.0.0');
  return true;
}
function mobStop() { if (mobSrv) { try { mobSrv.close(); } catch (e) {} mobSrv = null; } }
ipcMain.on('mob:push', (e, s) => { if (typeof s === 'string' && s.length < 2e6) mobState = s; });
ipcMain.on('mob:set', (e, on, port) => { if (on) mobStart(port); else mobStop(); });
ipcMain.on('mob:info', e => { e.returnValue = { on: !!mobSrv, tok: mobTokGet(), ips: mobIps() }; });
ipcMain.on('mob:newtok', e => { prefs.mobTok = crypto.randomBytes(12).toString('hex'); mobTok = prefs.mobTok; savePrefs(); mobStop(); e.returnValue = mobTok; });


function show() {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.show(); win.focus();
}
function send(ch, ...a) { if (win && !win.isDestroyed()) win.webContents.send(ch, ...a); }

function notify(title, body, fid) {
  if (!Notification.isSupported()) return;
  const n = new Notification({ title, body, icon: ICO, silent: false });
  n.on('click', () => { show(); if (fid) setTimeout(() => send('cmd', 'jogo:' + fid), 250); });
  n.show();
}

function savedBounds() {
  const b = prefs.bounds; if (!b) return null;
  try {
    const { screen } = require('electron'); const w = screen.getDisplayMatching(b).workArea;
    if (b.x + 100 > w.x + w.width || b.y + 60 > w.y + w.height || b.x + b.width < w.x + 100 || b.y < w.y - 20) return null;
    return b;
  } catch (e) { return null; }
}
function createWindow() {
  const sb = savedBounds();
  win = new BrowserWindow({
    width: sb ? sb.width : 1340, height: sb ? sb.height : 880, x: sb ? sb.x : undefined, y: sb ? sb.y : undefined, minWidth: 1040, minHeight: 660,
    show: false, backgroundColor: '#07090A', title: 'Radar de Sinais', icon: ICO,
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#0e0f11', symbolColor: '#a0a5af', height: 40 },
    webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false, contextIsolation: true, sandbox: true, spellcheck: false, autoplayPolicy: 'no-user-gesture-required' }
  });
  win.removeMenu();
  win.loadFile(path.join(__dirname, 'index.html'));
  win.once('ready-to-show', () => { if (!START_HIDDEN) { if (prefs.max) win.maximize(); win.show(); } });
  let bt = null;
  const keep = () => { clearTimeout(bt); bt = setTimeout(() => { if (!win || win.isDestroyed() || win.isMinimized()) return; prefs.max = win.isMaximized(); if (!prefs.max && win.isVisible()) prefs.bounds = win.getBounds(); savePrefs(); }, 600); };
  ['resize', 'move', 'maximize', 'unmaximize'].forEach(ev => win.on(ev, keep));
  win.on('close', e => {
    if (quitting) return;
    e.preventDefault();
    win.hide();
    if (!prefs.hinted) {
      notify('O Radar continua ligado', 'Ele fica na bandeja, perto do relógio, analisando e avisando sozinho. Para fechar de vez: clique com o botão direito no ícone → Sair.');
      prefs.hinted = true; savePrefs();
    }
  });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); } });
}

/* janela flutuante (sempre no topo) */
let mini = null, lastMini = null, theme = 'dark';
function openMini() {
  if (mini && !mini.isDestroyed()) { mini.show(); mini.focus(); return; }
  const b = prefs.miniBounds || {};
  mini = new BrowserWindow({ width: b.width || 340, height: b.height || 460, x: b.x, y: b.y, minWidth: 260, minHeight: 200, frame: false, alwaysOnTop: true, skipTaskbar: true,
    backgroundColor: theme === 'light' ? '#f5f7f6' : '#050706', title: 'Radar · próximos sinais', icon: ICO, show: false,
    webPreferences: { preload: path.join(__dirname, 'preload-mini.js'), contextIsolation: true, sandbox: true, backgroundThrottling: false } });
  mini.setAlwaysOnTop(true, 'floating'); mini.removeMenu();
  mini.loadFile(path.join(__dirname, 'mini.html'));
  mini.once('ready-to-show', () => mini.show());
  mini.webContents.on('did-finish-load', () => { if (lastMini) mini.webContents.send('mini:data', lastMini); });
  let t = null; const keep = () => { clearTimeout(t); t = setTimeout(() => { if (mini && !mini.isDestroyed()) { prefs.miniBounds = mini.getBounds(); savePrefs(); } }, 500); };
  mini.on('move', keep); mini.on('resize', keep);
  mini.on('closed', () => { mini = null; if (!quitting) { prefs.miniOpen = false; savePrefs(); } if (tray) tray.setContextMenu(buildMenu()); });
  prefs.miniOpen = true; savePrefs(); if (tray) tray.setContextMenu(buildMenu());
}
function buildMenu() {
  return Menu.buildFromTemplate([
    { label: 'Abrir Radar de Sinais', click: show },
    { label: 'Janela flutuante (sempre no topo)', type: 'checkbox', checked: !!(mini && !mini.isDestroyed()), click: () => { if (mini && !mini.isDestroyed()) mini.close(); else openMini(); } },
    { type: 'separator' },
    { label: 'Analisar jogos agora', click: () => send('cmd', 'analisar') },
    { label: 'Conferir resultados', click: () => send('cmd', 'conferir') },
    { type: 'separator' },
    { label: 'Pausar avisos', type: 'checkbox', checked: !!prefs.paused, click: m => { prefs.paused = m.checked; savePrefs(); send('cmd', prefs.paused ? 'pausar' : 'retomar'); } },
    { label: 'Iniciar com o Windows', type: 'checkbox', checked: !!prefs.autostart, click: m => { prefs.autostart = m.checked; savePrefs(); applyAutostart(); } },
    { label: 'Ajustes…', click: () => { show(); send('cmd', 'ajustes'); } },
    { label: 'Abrir pasta de backups', click: () => shell.openPath(BK) },
    { type: 'separator' },
    { label: 'Sair', click: () => { quitting = true; app.quit(); } }
  ]);
}
function createTray() {
  let img = nativeImage.createFromPath(TRAY_ICO);
  if (img.isEmpty()) img = nativeImage.createFromPath(ICO);
  tray = new Tray(img);
  tray.setToolTip(status);
  tray.setContextMenu(buildMenu());
  tray.on('click', show);
  tray.on('double-click', show);
}

/* ---------- IPC ---------- */
ipcMain.on('data:load', e => { try { e.returnValue = fs.readFileSync(FILE, 'utf8'); } catch (er) { e.returnValue = null; } });
ipcMain.on('data:save', (e, s) => {
  try {
    if (typeof s !== 'string' || !s.startsWith('{')) return;
    writeAtomic(FILE, s);
    writeAtomic(path.join(BK, 'radar-' + ymd(new Date()) + '.json'), s);
    const old = fs.readdirSync(BK).filter(f => /^radar-\d{4}-\d\d-\d\d\.json$/.test(f)).sort().reverse().slice(30);
    old.forEach(f => { try { fs.unlinkSync(path.join(BK, f)); } catch (er) {} });
    if (prefs.cloudDir) {
      try {
        const d = path.join(prefs.cloudDir, 'Radar de Sinais');
        fs.mkdirSync(d, { recursive: true });
        fs.writeFileSync(path.join(d, 'radar-backup.json'), s);
        fs.writeFileSync(path.join(d, 'radar-' + ymd(new Date()) + '.json'), s);
        fs.readdirSync(d).filter(f => /^radar-\d{4}-\d\d-\d\d\.json$/.test(f)).sort().reverse().slice(14).forEach(f => { try { fs.unlinkSync(path.join(d, f)); } catch (er) {} });
      } catch (er) {}
    }
  } catch (er) {}
});
/* 1.57 · base de odds reais (cresce por meses): um arquivo próprio, uma vez por dia, na pasta de backups e na nuvem */
ipcMain.on('odds:save', (e, s) => {
  try {
    if (typeof s !== 'string' || !s.startsWith('{') || !s.includes('"tipo":"odds"')) return;
    writeAtomic(path.join(BK, 'radar-odds.json'), s);
    if (prefs.cloudDir) { try { const d = path.join(prefs.cloudDir, 'Radar de Sinais'); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'radar-odds.json'), s); } catch (er) {} }
  } catch (er) {}
});
ipcMain.on('notify', (e, t, b, fid) => notify(String(t || ''), String(b || ''), Number(fid) || 0));
ipcMain.on('prefs:get', e => { e.returnValue = prefs; });
ipcMain.on('prefs:set', (e, p) => {
  if (p && typeof p.autostart === 'boolean' && p.autostart !== prefs.autostart) { prefs.autostart = p.autostart; applyAutostart(); }
  savePrefs(); if (tray) tray.setContextMenu(buildMenu());
});
ipcMain.on('open:backups', () => shell.openPath(BK));
ipcMain.on('mini:data', (e, d) => { lastMini = d; if (mini && !mini.isDestroyed()) mini.webContents.send('mini:data', d); });
ipcMain.on('mini:open', () => { if (mini && !mini.isDestroyed()) mini.close(); else openMini(); });
ipcMain.on('mini:close', () => { if (mini && !mini.isDestroyed()) mini.close(); });
ipcMain.on('mini:go', (e, fid) => { show(); send('cmd', 'jogo:' + (Number(fid) || 0)); });
ipcMain.on('theme', (e, t) => {
  theme = t === 'light' ? 'light' : 'dark';
  try { if (win && !win.isDestroyed()) { win.setBackgroundColor(theme === 'light' ? '#f4f5f7' : '#0e0f11'); if (process.platform === 'win32') win.setTitleBarOverlay({ color: theme === 'light' ? '#f4f5f7' : '#0e0f11', symbolColor: theme === 'light' ? '#525862' : '#a0a5af', height: 40 }); } } catch (er) {}
  try { if (mini && !mini.isDestroyed()) mini.setBackgroundColor(theme === 'light' ? '#f5f7f6' : '#050706'); } catch (er) {}
});
/* relatório em PDF */
/* Telegram pelo processo principal (sem CORS); só os métodos que o app usa */
const TG_OK = new Set(['sendMessage', 'editMessageText', 'getUpdates', 'answerCallbackQuery', 'deleteWebhook']);
ipcMain.handle('tg:call', async (e, token, method, params) => {
  if (!TG_OK.has(method) || !/^\d+:[\w-]+$/.test(String(token || ''))) return { ok: false, description: 'chamada inválida' };
  try {
    const body = new URLSearchParams();
    Object.entries(params || {}).forEach(([k, v]) => { if (v != null) body.set(k, typeof v === 'object' ? JSON.stringify(v) : String(v)); });
    const r = await net.fetch('https://api.telegram.org/bot' + token + '/' + method, { method: 'POST', body });
    try { return await r.json(); } catch (_) { return { ok: r.ok, description: 'erro ' + r.status }; }
  } catch (err) { return { ok: false, description: 'sem conexão', net: true }; }
});
/* 1.80 · Ticklay (exchange): só leitura, sem login. Sessão própria em memória (sem cookies, nada gravado em disco),
   uma consulta só (buscar jogo de futebol pelo nome, que já traz as odds), fila com 6 s entre
   chamadas, no máximo 200 por dia e 10 s de espera. A resposta volta enxuta (só código, nome, início e os melhores preços). */
const TK_HOST = 'https://exchange-api.ticklay.com/api/events';
const TK_MT = 'MATCH_ODDS,OVER_UNDER_05,OVER_UNDER_15,OVER_UNDER_25,OVER_UNDER_35,BOTH_TEAMS_TO_SCORE,CORRECT_SCORE';
const TK_GAP = 6000, TK_DAY = 200;
let tkSes = null, tkLast = 0, tkQ = Promise.resolve(), tkCnt = { d: '', n: 0 };
function tkSession() { if (!tkSes) { tkSes = session.fromPartition('tk-anon', { cache: false }); } return tkSes; }
function tkBest(P, max) { let b = null, v = 0; for (const [k, x] of Object.entries(P || {})) { const o = +((x && (x.decimalOdds || x.odds)) || k); if (!(o > 1)) continue; if (b == null || (max ? o > b : o < b)) { b = o; v = +(x && x.availableAmount) || 0; } } return b ? { o: b, v: Math.round(v) } : null; }
function tkSlim(e) {
  const m = {};
  for (const mk of Object.values(e.markets || {})) {
    for (const r of Object.values(mk.runners || {})) {
      const b = tkBest(r.backPrices, true), l = tkBest(r.layPrices, false); if (!b && !l) continue;
      m[mk.marketType + '|' + String(r.name || '').slice(0, 40)] = { b: b && b.o, bv: b && b.v, l: l && l.o, lv: l && l.v };
    }
  }
  return { id: String(e.id || ''), name: String(e.name || '').slice(0, 120), start: String(e.start || ''), live: !!e.inRunningFlag, m };
}
function tkDay() { const d = new Date().toISOString().slice(0, 10); if (tkCnt.d !== d) tkCnt = { d, n: 0 }; return tkCnt; }
ipcMain.handle('tk:get', (e, kind, arg) => {
  let url;
  if (kind === 'search') { const q = String(arg || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 .'-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40); if (q.length < 3) return { ok: false, err: 'busca inválida' }; url = TK_HOST + '?offset=0&perPage=10&sportIds=1&search=' + encodeURIComponent(q) + '&marketTypes=' + TK_MT + '&marketsLimit=10'; }
  else if (kind === 'count') return { ok: true, n: tkDay().n, max: TK_DAY };
  else return { ok: false, err: 'consulta inválida' };
  const job = tkQ.then(async () => {
    const c = tkDay(); if (c.n >= TK_DAY) return { ok: false, err: 'limite do dia', lim: true };
    const w = tkLast + TK_GAP - Date.now(); if (w > 0) await new Promise(r => setTimeout(r, w));
    tkLast = Date.now(); c.n++;
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 10000);
    try {
      const r = await tkSession().fetch(url, { method: 'GET', headers: { Accept: 'application/json' }, credentials: 'omit', signal: ac.signal });
      if (r.status === 429 || r.status === 403) return { ok: false, err: 'recusado (' + r.status + ')', stop: true };
      if (!r.ok) return { ok: false, err: 'erro ' + r.status };
      const j = await r.json();
      return { ok: true, n: c.n, events: (Array.isArray(j.events) ? j.events : []).slice(0, 10).map(tkSlim) };
    } catch (er) { return { ok: false, err: 'sem conexão', net: true }; }
    finally { clearTimeout(t); }
  });
  tkQ = job.catch(() => {});
  return job;
});
ipcMain.handle('report:pdf', async (e, html, name) => {
  const tmp = path.join(app.getPath('temp'), 'radar-relatorio.html');
  fs.writeFileSync(tmp, String(html || ''));
  const w = new BrowserWindow({ show: false, width: 900, height: 1200, webPreferences: { sandbox: true, javascript: false } });
  try {
    await w.loadFile(tmp);
    const pdf = await w.webContents.printToPDF({ printBackground: true, pageSize: 'A4', margins: { top: 0.4, bottom: 0.4, left: 0.4, right: 0.4 } });
    const r = await dialog.showSaveDialog(win, { title: 'Salvar relatório', defaultPath: path.join(app.getPath('documents'), String(name || 'Radar-relatorio.pdf')), filters: [{ name: 'PDF', extensions: ['pdf'] }] });
    if (r.canceled || !r.filePath) return null;
    fs.writeFileSync(r.filePath, pdf); shell.openPath(r.filePath); return r.filePath;
  } finally { if (!w.isDestroyed()) w.destroy(); }
});
/* 1.49.2: a bandeja mostra sempre o logo (sem bolinha de ao vivo/alerta); o estado segue no texto ao passar o mouse */
ipcMain.on('tray:state', () => {});
ipcMain.on('esc:open', () => shell.openPath(ESC));
ipcMain.on('esc:teams', (e, l) => addTeams(l));
ipcMain.on('esc:info', e => { e.returnValue = escInfo(); });
ipcMain.on('esc:retry', e => { escRetry(); e.returnValue = true; });
/* 1.33 · confiabilidade: computador acordado quando há jogo com sinal e aviso de queda (ping para um serviço externo) */
let pwrId = null;
ipcMain.on('pwr:keep', (e, on) => {
  try {
    if (on && pwrId == null) pwrId = powerSaveBlocker.start('prevent-app-suspension');
    else if (!on && pwrId != null) { if (powerSaveBlocker.isStarted(pwrId)) powerSaveBlocker.stop(pwrId); pwrId = null; }
  } catch (er) {}
});
ipcMain.handle('hb:ping', async (e, url) => {
  try {
    const u = new URL(String(url || ''));
    if (u.protocol !== 'https:') return false;
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 10000);
    const r = await net.fetch(u.toString(), { method: 'GET', headers: { 'User-Agent': 'RadarDeSinais' }, signal: ac.signal });
    clearTimeout(t);
    return r.ok;
  } catch (er) { return false; }
});
ipcMain.on('status', (e, t) => { status = String(t || 'Radar de Sinais').slice(0, 120); if (tray) tray.setToolTip(status); });
ipcMain.on('app:info', e => { e.returnValue = { version: app.getVersion(), dataDir: DATA, backupDir: BK, cloudDir: prefs.cloudDir || '' }; });
ipcMain.handle('cloud:pick', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Pasta da nuvem para a cópia do backup', properties: ['openDirectory', 'createDirectory'] });
  if (r.canceled || !r.filePaths || !r.filePaths[0]) return null;
  prefs.cloudDir = r.filePaths[0]; savePrefs(); return prefs.cloudDir;
});
ipcMain.on('cloud:clear', () => { delete prefs.cloudDir; savePrefs(); });

/* ===== atualização automática (GitHub Releases) ===== */
/* pasta fixa das atualizações: dá para pôr uma exceção só nela no antivírus */
function updDir() { const base = process.env.LOCALAPPDATA || app.getPath('userData'), d = path.join(base, 'Radar de Sinais', 'atualizacoes'); try { fs.mkdirSync(d, { recursive: true }); } catch (e) {} return d; }
const UPD_REPO = 'fssilvestrin/radar-de-sinais';
let upd = { state: 'idle', ver: null, file: null, notes: '', err: '', pct: 0, cur: app.getVersion(), at: 0 };
const vnum = v => String(v || '').replace(/^v/, '').split('.').map(n => parseInt(n, 10) || 0);
const newer = (a, b) => { const x = vnum(a), y = vnum(b); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
function updSend() { send('upd', upd); }
function updNotify() { notify('Atualização pronta', 'Versão ' + upd.ver + ' baixada. Abra o Radar e clique em “Reiniciar e atualizar”.', 0); }
const sha256 = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
async function updCheck(manual) {
  if (upd.state === 'downloading' || upd.state === 'checking') return;
  upd.at = Date.now();
  try {
    upd.state = 'checking'; updSend();
    const r = await net.fetch(process.env.RADAR_UPD_URL || ('https://api.github.com/repos/' + UPD_REPO + '/releases/latest'), { headers: { 'User-Agent': 'RadarDeSinais', 'Accept': 'application/vnd.github+json' }, cache: 'no-store' });
    if (r.status === 404) { upd.state = 'none'; upd.err = ''; updSend(); return; }
    if (!r.ok) throw new Error('GitHub respondeu ' + r.status);
    const j = await r.json(), ver = String(j.tag_name || '').replace(/^v/, ''), a = (j.assets || []).find(x => /\.exe$/i.test(x.name));
    if (!ver || !a || !newer(ver, app.getVersion())) { upd.state = 'none'; upd.err = ''; updSend(); return; }
    if (upd.state === 'ready' && upd.ver === ver) { updSend(); return; }
    const tmp = path.join(updDir(), 'radar-atualizacao-' + ver + '.exe'), notes = String(j.body || '').slice(0, 1500);
    /* hash publicado junto (arquivo .sha256 na release ou o digest do GitHub): sem ele, não instala */
    let want = /^sha256:[0-9a-f]{64}$/i.test(a.digest || '') ? a.digest.slice(7).toLowerCase() : null;
    if (!want) { const sa = (j.assets || []).find(x => x.name === a.name + '.sha256');
      if (sa) { const hr = await net.fetch(sa.browser_download_url, { headers: { 'User-Agent': 'RadarDeSinais' } }); if (hr.ok) { const m = (await hr.text()).match(/[0-9a-f]{64}/i); if (m) want = m[0].toLowerCase(); } } }
    if (!want) throw new Error('a versão ' + ver + ' não tem o código de verificação (hash); atualização bloqueada por segurança');
    upd.hash = want;
    if (fs.existsSync(tmp) && fs.statSync(tmp).size === a.size && sha256(tmp) === want) { Object.assign(upd, { state: 'ready', ver, file: tmp, notes, err: '' }); updSend(); updNotify(); return; }
    Object.assign(upd, { state: 'downloading', ver, pct: 0, notes }); updSend();
    const d = await net.fetch(a.browser_download_url, { headers: { 'User-Agent': 'RadarDeSinais' } });
    if (!d.ok || !d.body) throw new Error('download respondeu ' + d.status);
    const part = tmp + '.part', ws = fs.createWriteStream(part), rd = d.body.getReader(); let got = 0, last = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; got += value.length;
      if (!ws.write(Buffer.from(value))) await new Promise(res => ws.once('drain', res));
      const p = Math.floor(got / a.size * 100); if (p !== last) { last = p; upd.pct = p; if (p % 5 === 0) updSend(); } }
    await new Promise(res => ws.end(res));
    if (fs.statSync(part).size !== a.size) { try { fs.unlinkSync(part); } catch (e) {} throw new Error('arquivo baixado incompleto'); }
    if (sha256(part) !== want) { try { fs.unlinkSync(part); } catch (e) {} throw new Error('o arquivo baixado não confere com o hash publicado; descartado'); }
    fs.renameSync(part, tmp);
    Object.assign(upd, { state: 'ready', file: tmp, err: '' }); updSend(); updNotify();
  } catch (e) { upd.state = 'error'; upd.err = String(e && e.message || e); updSend(); }
}
function updInstall() {
  if (upd.state !== 'ready' || !upd.file || !fs.existsSync(upd.file)) return;
  if (!upd.hash || sha256(upd.file) !== upd.hash) { try { fs.unlinkSync(upd.file); } catch (e) {} upd.state = 'error'; upd.err = 'o instalador baixado foi alterado depois do download; descartado'; updSend(); return; }
  try { require('child_process').spawn(upd.file, ['/S'], { detached: true, stdio: 'ignore' }).unref(); }
  catch (e) { upd.state = 'error'; upd.err = String(e.message || e); updSend(); return; }
  quitting = true; setTimeout(() => app.quit(), 400);
}
function updCleanup() {
  for (const T of [app.getPath('temp'), updDir()]) try { for (const f of fs.readdirSync(T)) { const m = /^radar-atualizacao-([\d.]+)\.exe(\.part)?$/.exec(f); if (m && (T !== updDir() || !newer(m[1], app.getVersion()))) fs.unlinkSync(path.join(T, f)); } } catch (e) {}
}
ipcMain.on('upd:check', () => updCheck(true));
ipcMain.on('upd:install', updInstall);
ipcMain.on('upd:get', e => { e.returnValue = upd; });


app.on('second-instance', show);
app.on('before-quit', () => { quitting = true; });
app.on('window-all-closed', () => {});

app.whenReady().then(() => {
  protocol.handle('escudo', async req => {
    const u = new URL(req.url), id = (/(\d+)/.exec(u.pathname) || [])[1];
    const r = id ? await escudo(id, u.searchParams.get('n') || '') : null;
    return r ? new Response(r.buf, { headers: { 'content-type': r.type, 'cache-control': 'no-cache' } }) : new Response('', { status: 404 });
  });
  if (prefs.firstRun) { prefs.firstRun = false; savePrefs(); applyAutostart(); }
  createWindow();
  createTray();
  if (prefs.miniOpen) setTimeout(openMini, 1500);
  powerMonitor.on('resume', () => setTimeout(() => send('cmd', 'acordou'), 15000));
  powerMonitor.on('unlock-screen', () => send('cmd', 'acordou'));
  updCleanup();
  if (app.isPackaged || process.env.RADAR_UPD_TEST) { setTimeout(() => updCheck(false), 20000); setInterval(() => updCheck(false), 4 * 3600e3); }
});

}
