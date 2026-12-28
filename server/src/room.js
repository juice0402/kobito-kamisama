// ふたりの 部屋（Durable Object・部屋 1つに 1つ）。きまりは logic.js・ここは 通信と 保存だけ
// むだに 動かさない（連絡 B5）：つなぎは 休める 形（acceptWebSocket）・ping は 部屋を 起こさずに 答える・位置と 知らせは 保存せずに 通すだけ
import { newRoom, join, drop, role, go, view, stale, nextSweep, allowMake, LIMIT } from './logic.js';

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });

export class Room {
  constructor(state) {
    this.state = state; this.room = null; this.rate = new WeakMap();   // rate：つなぎごとの 席と 送った 数（メモだけ・休んだら 作り直す）
    try { state.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); } catch {}
    state.blockConcurrencyWhile(async () => { this.room = (await state.storage.get('room')) || null; });
  }
  save() { return this.state.storage.put('room', this.room); }
  meet(ws) { const c = { seat: (ws.deserializeAttachment() || {}).seat ?? -1, sec: 0, n: 0 }; this.rate.set(ws, c); return c; }
  // -1 は 入る 前・-2 は 出た あと（おくれた 便りが 新しい 席に 効かない ように）
  retire(ws) { this.rate.set(ws, { seat: -2, sec: 0, n: 0 }); try { ws.serializeAttachment({ seat: -2 }); } catch {} }
  seatOf(ws) { return (this.rate.get(ws) || this.meet(ws)).seat; }
  socks(seat) { return this.state.getWebSockets().filter(w => seat == null ? this.seatOf(w) >= 0 : this.seatOf(w) === seat); }
  send(ws, o) { try { ws.send(JSON.stringify(o)); } catch {} }
  castRoom(except) { for (const w of this.socks()) if (w !== except) this.send(w, view(this.room, this.seatOf(w))); }

  async fetch(req) {
    const url = new URL(req.url), now = Date.now();
    if (url.pathname === '/make') {
      if (this.room && !stale(this.room, now)) return json({ err: 'taken' }, 409);
      this.room = newRoom(url.searchParams.get('code'), now); await this.save();
      await this.state.storage.setAlarm(now + LIMIT.idleMs);
      return json({ ok: true });
    }
    if (url.pathname === '/gate') {   // 部屋を 作る 回数を 数える（回線ごとに 1つ・名前は ip:…＝部屋の コードとは かぶらない）
      const g = allowMake(await this.state.storage.get('gate'), now);
      if (!g.ok) return json({ err: 'many', wait: g.wait }, 429);
      await this.state.storage.put('gate', g.list); await this.state.storage.setAlarm(now + LIMIT.makeDay[1]);
      return json({ ok: true });
    }
    if (url.pathname === '/ws') {
      if (!this.room) return json({ err: 'none' }, 404);
      if (req.headers.get('Upgrade') !== 'websocket') return json({ err: 'upgrade' }, 426);
      const pair = new WebSocketPair();
      this.state.acceptWebSocket(pair[1]); pair[1].serializeAttachment({ seat: -1 });
      return new Response(null, { status: 101, webSocket: pair[0] });
    }
    return json({ err: 'path' }, 404);
  }

  async webSocketMessage(ws, raw) {
    if (!this.room || typeof raw !== 'string') return;
    const c = this.rate.get(ws) || this.meet(ws), now = Date.now(), sec = Math.floor(now / 1000);
    if (c.sec !== sec) { c.sec = sec; c.n = 0; }
    if (raw.startsWith('{"t":"p",') || raw.startsWith('{"t":"w",')) {   // こびとの 位置と 世界の 知らせ：席の 番号だけ 足して 相手へ（読まない・保存しない）
      if (c.seat < 0 || raw.length > LIMIT.passBytes || ++c.n > LIMIT.passSec) return;
      const s = raw.slice(0, -1) + ',"s":' + c.seat + '}';
      for (const w of this.state.getWebSockets()) if (w !== ws && this.seatOf(w) >= 0) { try { w.send(s); } catch {} }
      return;
    }
    if (raw.length > LIMIT.msgBytes || ++c.n > LIMIT.perSec || c.seat === -2) return;   // 大きすぎ・送りすぎ・出た あとは すてる
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m.t !== 'string') return;
    const R = this.room;

    if (m.t === 'hello') {
      if (c.seat !== -1) return;
      const r = join(R, m, now);
      if (r.err) { this.send(ws, { t: 'err', err: r.err }); ws.close(4000 + ['key', 'ver', 'full', 'none'].indexOf(r.err), r.err); return; }
      for (const old of this.socks(r.seat)) if (old !== ws) { this.retire(old); try { old.close(4009, 'moved'); } catch {} }   // 同じ 席の 古い つなぎは 切る
      c.seat = r.seat; ws.serializeAttachment({ seat: r.seat });
      await this.save(); this.castRoom(); return;
    }
    if (c.seat < 0) return;
    if (m.t === 'role') { const r = role(R, c.seat, m.v, now); if (r.err) return this.send(ws, { t: 'err', err: r.err }); await this.save(); this.castRoom(); return; }
    if (m.t === 'go') { const r = go(R, c.seat, m, now); if (r.err) return this.send(ws, { t: 'err', err: r.err }); await this.save(); this.castRoom(); return; }   // はじまりは 部屋の 知らせ（phase run・run・seed）で 伝わる
    if (m.t === 'leave') { drop(R, c.seat, now, true); this.retire(ws); await this.save(); this.castRoom(); try { ws.close(1000, 'leave'); } catch {} return; }
  }

  async webSocketClose(ws, code) { try { ws.close(code === 1005 || code === 1006 ? 1000 : code, 'bye'); } catch {} await this.gone(ws); }
  async webSocketError(ws) { await this.gone(ws); }
  async gone(ws) {
    const seat = this.seatOf(ws); if (!this.room || !(seat >= 0)) return;
    this.retire(ws);
    if (this.socks(seat).some(w => w !== ws && w.readyState === 1)) return;   // 新しい つなぎが もう ある
    drop(this.room, seat, Date.now()); await this.save(); this.castRoom(ws);
  }

  // だれも いない まま 30分で 部屋を 消す
  async alarm() {
    const now = Date.now();
    if (!this.room) { await this.state.storage.deleteAll(); return; }   // 部屋で ない 物（作った 回数の 表）：1日 作らなければ 消す
    if (this.socks().length === 0 && stale(this.room, now)) { this.room = null; await this.state.storage.deleteAll(); return; }
    await this.state.storage.setAlarm(nextSweep(this.room, now));
  }
}
