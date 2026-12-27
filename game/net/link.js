// 通信の 口（差しかえられる 形）：ふたりの 部屋との つなぎ。作る・入る・出る・役・はじめる・位置・世界の 知らせ
// ゲームは ここの 名前だけ 使う（WebSocket を じかに さわらない）。つながらなくても 止まらない＝link.s.err を 見て ソロへ
// 見る 所：link.s＝{ code, you, host, phase 'lobby'|'run', seed, run, seats:[{on,role}|null ×2], on（つながって いる）, busy, err }
// 知らせ：link.onChange(s)・onPos(便り)・onWorld(便り)。err：'down'（つながらない）・'none'（部屋が ない）・'full'・'ver'・'many'（作りすぎ）
import { NET } from '../data/net.js';

const loc = typeof location === 'undefined' ? null : location;
const q = loc && new URLSearchParams(loc.search).get('api');
const here = !!loc && /\.workers\.dev$|^127\.0\.0\.1$|^localhost$/.test(loc.hostname);
export const API = (q || (here ? loc.origin : NET.api)).replace(/\/$/, '');
export const cleanCode = s => [...String(s || '').toUpperCase()].filter(c => NET.codeChars.includes(c)).join('').slice(0, NET.codeLen);

const KEY = 'kobito.pair.key', ROOM = 'kobito.pair.room';
const store = { get: k => { try { return sessionStorage.getItem(k) || ''; } catch { return ''; } }, set: (k, v) => { try { v ? sessionStorage.setItem(k, v) : sessionStorage.removeItem(k); } catch {} } };
let mem = '';
function myKey() {   // この タブの 合鍵（つなぎ直しても 同じ 席に もどる ため。外には 出さない）
  const k = store.get(KEY); if (k) return k;
  if (!mem) mem = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  store.set(KEY, mem); return mem;
}

const fresh = () => ({ code: '', you: -1, host: 0, phase: 'lobby', seed: 0, run: 0, seats: [null, null], on: false, busy: false, err: '' });
let ws = null, tries = 0, timer = 0, beat = 0, rx = 0;

export const link = {
  s: fresh(), onChange: null, onPos: null, onWorld: null,
  inRoom: () => !!link.s.code && !link.s.err,
  me: () => link.s.seats[link.s.you] || null,
  mate: () => link.s.seats[1 - link.s.you] || null,
  isHost: () => link.s.you === link.s.host,
  saved: () => cleanCode(store.get(ROOM)),   // 読みこみ直した とき、もどる 部屋

  async create() {
    reset(); set({ ...fresh(), busy: true });
    try {
      const r = await fetch(API + '/v1/rooms', { method: 'POST' }), j = await r.json().catch(() => ({}));
      if (!r.ok || !j.code) return set({ ...fresh(), err: r.status === 429 ? 'many' : 'down' });
      set({ ...fresh(), busy: true, code: j.code }); connect();
    } catch { set({ ...fresh(), err: 'down' }); }
  },
  join(code) { code = cleanCode(code); reset(); if (code.length !== NET.codeLen) return set({ ...fresh(), err: 'none' }); set({ ...fresh(), busy: true, code }); connect(); },
  leave() { send({ t: 'leave' }); reset(); store.set(ROOM, ''); set(fresh()); },
  role(v) { send({ t: 'role', v }); },
  go(seed) { send({ t: 'go', seed }); },
  pos(o) { return raw('{"t":"p",' + JSON.stringify(o).slice(1)); },       // こびとの 位置（こびと役だけが 送る）
  world(o) { return raw('{"t":"w",' + JSON.stringify(o).slice(1)); },     // 世界の 知らせ（ピン など）
  kick() { try { ws && ws.close(); } catch {} },   // 点検用：わざと 切る
};

function set(s) { link.s = s; link.onChange && link.onChange(s); }
function patch(o) { set({ ...link.s, ...o }); }
function raw(str) { if (!ws || ws.readyState !== 1 || !link.s.on) return false; try { ws.send(str); return true; } catch { return false; } }
function send(o) { if (!ws || ws.readyState !== 1) return false; try { ws.send(JSON.stringify(o)); return true; } catch { return false; } }
function reset() { clearTimeout(timer); clearInterval(beat); timer = beat = 0; tries = 0; const w = ws; ws = null; if (w) { w.onclose = w.onmessage = w.onerror = null; try { w.close(); } catch {} } }

function connect() {
  const code = link.s.code; let w;
  try { w = new WebSocket(API.replace(/^http/, 'ws') + '/v1/rooms/' + code + '/ws'); } catch { return fail('down'); }
  ws = w; rx = Date.now();
  w.onopen = () => { if (w === ws) send({ t: 'hello', key: myKey(), ver: NET.ver }); };
  w.onmessage = e => {
    if (w !== ws || typeof e.data !== 'string') return; rx = Date.now();
    if (e.data === 'pong') return;
    let m; try { m = JSON.parse(e.data); } catch { return; }
    if (m.t === 'room') { tries = 0; store.set(ROOM, m.code); set({ ...link.s, ...m, t: undefined, on: true, busy: false, err: '' }); }
    else if (m.t === 'p') link.onPos && link.onPos(m);
    else if (m.t === 'w') link.onWorld && link.onWorld(m);
    else if (m.t === 'err' && ['none', 'full', 'ver', 'key'].includes(m.err)) fail(m.err === 'key' ? 'down' : m.err);
  };
  w.onclose = e => {
    if (w !== ws) return; ws = null; clearInterval(beat);
    if (e.code === 4009) return fail('moved');                           // 同じ 席に ほかの 画面が 入った
    if (e.code >= 4001 && e.code <= 4003) return fail(['ver', 'full', 'none'][e.code - 4001]);
    if (!link.s.on && tries === 0) {   // はじめから 入れない：サーバーが 生きて いれば「部屋が ない」・いなければ「つながらない」
      reset(); fetch(API + '/v1/health').then(r => fail(r.ok ? 'none' : 'down'), () => fail('down')); return;
    }
    if (++tries > NET.retryMax) return fail('down');
    patch({ on: false, busy: true });
    timer = setTimeout(connect, NET.retry[Math.min(tries - 1, NET.retry.length - 1)] * 1000);
  };
  clearInterval(beat);
  beat = setInterval(() => {
    if (w !== ws) return;
    if (Date.now() - rx > NET.lostSec * 1000) { try { w.close(); } catch {} return; }
    if (w.readyState === 1) { try { w.send('ping'); } catch {} }
  }, NET.pingSec * 1000);
}
function fail(err) { reset(); store.set(ROOM, ''); set({ ...fresh(), err }); }
