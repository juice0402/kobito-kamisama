// ふたりの 部屋の きまり（通信も 保存も しない・ここだけで テストできる）
// 部屋：{ v, code, made, seen, host, phase 'lobby'|'run', seed, run（ゲームの 番号）, seats:[席, 席] }
// 席：null か { key, ver, on, role 'kobito'|'kami' }。2人の 役は いつも ちがう（片方が えらぶと、もう片方は 入れかわる）
export const ROLES = ['kobito', 'kami'];
export const LIMIT = { seats: 2, idleMs: 30 * 60e3, msgBytes: 1024, perSec: 20, codeLen: 5,
  passBytes: 2000, passSec: 40,       // 通すだけの 便り（こびとの 位置・世界の 知らせ）：1通の 大きさと 1秒の 数
  makeShort: [20, 10 * 60e3], makeDay: [200, 24 * 3600e3] };   // 部屋を 作る 回数（同じ 回線から）：10分に 20回・1日に 200回まで
export const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // 0 O 1 I L は 使わない（読みまちがい）

const RUDE = /FCK|FUK|FUC|FKU|SEX|ASS|KKK|DIE|CUM|NAZ|SHT|DCK|DMN|PNS|VAG|TTS|WTF|BCH|KSS|HAG|FAG|NGR|666/;   // コードに 出したくない ならび
export function makeCode(rand = Math.random, n = LIMIT.codeLen) {
  for (let k = 0; ; k++) {
    let s = ''; for (let i = 0; i < n; i++) s += CODE_CHARS[Math.floor(rand() * CODE_CHARS.length) % CODE_CHARS.length];
    if (k >= 20 || !RUDE.test(s)) return s;
  }
}
export const rudeCode = s => RUDE.test(s);
// 部屋を 作って よいか。list＝その 回線が これまでに 作った 時刻。よければ いまの 時刻を 足した 表を 返す・だめなら あと 何秒か（wait）
export function allowMake(list, now, L = LIMIT) {
  const keep = (Array.isArray(list) ? list : []).filter(t => t <= now && now - t < L.makeDay[1]).slice(-L.makeDay[0]);
  for (const [max, ms] of [L.makeShort, L.makeDay]) {
    const inside = keep.filter(t => now - t < ms);
    if (inside.length >= max) return { ok: false, list: keep, wait: Math.max(1, Math.ceil((inside[inside.length - max] + ms - now) / 1000)) };
  }
  keep.push(now); return { ok: true, list: keep };
}
export const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
export const validCode = s => s.length === LIMIT.codeLen && [...s].every(c => CODE_CHARS.includes(c));
const other = r => r === 'kobito' ? 'kami' : 'kobito';

export function newRoom(code, now) {
  return { v: 1, code, made: now, seen: now, host: 0, phase: 'lobby', seed: 0, run: 0, seats: [null, null] };
}

// 入る：同じ 合鍵なら 同じ 席に もどる。あいていれば 座る（役は 先の 人の 反対）。版が 先の 人と ちがえば 入れない
// ゲームの とちゅう（phase run）でも 入れる＝切れた 人や、出た 人の かわりの 人が 同じ 地図に 入る
export function join(room, { key, ver }, now) {
  if (typeof key !== 'string' || key.length < 16 || key.length > 64) return { err: 'key' };
  if (typeof ver !== 'string' || !ver || ver.length > 12) return { err: 'ver' };
  if (room.closed) return { err: 'none' };
  let seat = room.seats.findIndex(s => s && s.key === key);
  if (seat >= 0) {
    const s = room.seats[seat]; if (s.ver !== ver) return { err: 'ver' };
    room.seen = now; s.on = true; return { seat, fresh: false };
  }
  const first = room.seats.find(Boolean);
  if (first && first.ver !== ver) return { err: 'ver' };
  seat = room.seats.findIndex(s => !s);
  if (seat < 0) return { err: 'full' };
  if (!first) { room.host = seat; room.phase = 'lobby'; }
  room.seen = now;
  room.seats[seat] = { key, ver, on: true, role: first ? other(first.role) : 'kobito' };
  return { seat, fresh: true };
}

// 切れた：席は のこす（もどって 来られる）。待合で ゲストが 切れたら 席を あける。自分で 出た ときは いつも あける
export function drop(room, seat, now, leave = false) {
  const s = room.seats[seat]; if (!s) return;
  room.seen = now; s.on = false;
  if (leave || (room.phase === 'lobby' && seat !== room.host)) room.seats[seat] = null;
  if (leave && seat === room.host) { const o = room.seats.findIndex(x => x); if (o >= 0) room.host = o; }   // ホストが 出た：のこった 人が ホストに
  if (!room.seats.some(Boolean)) { room.phase = 'lobby'; if (leave) room.closed = true; }
}

// 役を えらぶ（待合の 間だけ）。相手が 同じ 役なら、相手は 反対の 役に なる
export function role(room, seat, v, now) {
  const s = room.seats[seat]; if (!s) return { err: 'seat' };
  if (room.phase !== 'lobby') return { err: 'phase' };
  if (!ROLES.includes(v)) return { err: 'arg' };
  room.seen = now; s.role = v;
  const o = room.seats[1 - seat]; if (o) o.role = other(v);
  return { ok: true };
}

// はじめる：ホストだけ・2人とも つながって いる ときだけ。地図の タネを 部屋が おぼえる（2人とも 同じ 地図に なる）
// ゲームの とちゅうに もう一度 送ると、新しい タネで やり直し（run が 1つ 進む）
export function go(room, seat, { seed }, now) {
  if (seat !== room.host) return { err: 'host' };
  if (!room.seats.every(s => s && s.on)) return { err: 'wait' };
  seed = Math.floor(+seed);
  if (!(seed >= 1 && seed < 1e9)) return { err: 'arg' };
  Object.assign(room, { phase: 'run', seed, run: room.run + 1, seen: now });
  return { ok: true };
}

export const empty = room => room.seats.every(s => !s || !s.on);
export const stale = (room, now) => empty(room) && now - room.seen > LIMIT.idleMs;
// 次に 片づけを 見る 時刻：だれも いなければ、さいごの 人が 出てから 30分
export const nextSweep = (room, now) => empty(room) ? Math.max(now + 1000, room.seen + LIMIT.idleMs + 500) : now + LIMIT.idleMs;

// 相手へ 見せる 形（合鍵は 出さない）
export function view(room, you) {
  return { t: 'room', code: room.code, you, host: room.host, phase: room.phase, seed: room.seed, run: room.run,
    seats: room.seats.map(s => s ? { on: s.on, role: s.role } : null) };
}
