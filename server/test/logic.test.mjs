// 部屋の きまりの テスト：cd server && npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { newRoom, join, drop, role, go, view, stale, allowMake, makeCode, validCode, cleanCode, rudeCode, LIMIT } from '../src/logic.js';

const K = n => String(n).repeat(16), V = 'k1';
const two = () => { const r = newRoom('ABCDE', 0); join(r, { key: K(1), ver: V }, 1); join(r, { key: K(2), ver: V }, 2); return r; };

test('コード：5字・まぎらわしい 字は 使わない', () => {
  for (let i = 0; i < 200; i++) assert.ok(validCode(makeCode()));
  const seq = [...'FCK27', ...'ABCDE'].map(c => ('ABCDEFGHJKMNPQRSTUVWXYZ23456789'.indexOf(c) + .5) / 31); let i = 0;
  assert.equal(makeCode(() => seq[i++ % seq.length]), 'ABCDE'); assert.ok(rudeCode('FCK27'));   // 出したくない ならびは 作り直す
  assert.equal(cleanCode(' ab-c2e '), 'ABC2E'); assert.ok(!validCode('ABCD')); assert.ok(!validCode('ABCD0'));
});
test('入る：1人目が ホストで こびと・2人目は 神さま・3人目は 入れない', () => {
  const r = two();
  assert.deepEqual(view(r, 0).seats, [{ on: true, role: 'kobito' }, { on: true, role: 'kami' }]); assert.equal(r.host, 0);
  assert.equal(join(r, { key: K(3), ver: V }, 3).err, 'full');
  assert.equal(JSON.stringify(view(r, 1)).includes(K(1)), false);   // 合鍵は 出さない
});
test('入る：合鍵が 短い・版が ちがうと 入れない', () => {
  const r = newRoom('ABCDE', 0);
  assert.equal(join(r, { key: 'x', ver: V }, 1).err, 'key');
  join(r, { key: K(1), ver: V }, 1); assert.equal(join(r, { key: K(2), ver: 'k0' }, 2).err, 'ver');
});
test('役：えらぶと 相手は 反対に なる・ゲームの 間は 変えられない', () => {
  const r = two();
  assert.ok(role(r, 0, 'kami', 3).ok); assert.deepEqual(r.seats.map(s => s.role), ['kami', 'kobito']);
  assert.ok(role(r, 1, 'kami', 4).ok); assert.deepEqual(r.seats.map(s => s.role), ['kobito', 'kami']);
  assert.equal(role(r, 0, 'dragon', 5).err, 'arg');
  go(r, 0, { seed: 9 }, 6); assert.equal(role(r, 0, 'kami', 7).err, 'phase');
});
test('はじめる：ホストだけ・2人 そろって から・タネを おぼえる', () => {
  const r = newRoom('ABCDE', 0); join(r, { key: K(1), ver: V }, 1);
  assert.equal(go(r, 0, { seed: 5 }, 2).err, 'wait');
  join(r, { key: K(2), ver: V }, 3);
  assert.equal(go(r, 1, { seed: 5 }, 4).err, 'host'); assert.equal(go(r, 0, { seed: 0 }, 4).err, 'arg');
  assert.ok(go(r, 0, { seed: 4242 }, 5).ok); assert.deepEqual([r.phase, r.seed, r.run], ['run', 4242, 1]);
  assert.ok(go(r, 0, { seed: 7 }, 6).ok); assert.deepEqual([r.seed, r.run], [7, 2]);   // やり直し
});
test('切れた：ゲームの 間は 席が のこって 同じ 席に もどれる・待合の ゲストは 席が あく', () => {
  const r = two(); drop(r, 1, 5); assert.equal(r.seats[1], null);
  join(r, { key: K(2), ver: V }, 6); go(r, 0, { seed: 3 }, 7);
  drop(r, 1, 8); assert.deepEqual(view(r, 0).seats[1], { on: false, role: 'kami' });
  assert.deepEqual(join(r, { key: K(2), ver: V }, 9), { seat: 1, fresh: false }); assert.equal(r.phase, 'run');
});
test('出た：ホストが 出たら のこった 人が ホスト・かわりの 人は 同じ 地図に 入る・みんな 出たら 閉じる', () => {
  const r = two(); go(r, 0, { seed: 3 }, 3);
  drop(r, 0, 4, true); assert.equal(r.host, 1); assert.equal(r.seats[0], null);
  const j = join(r, { key: K(3), ver: V }, 5); assert.equal(j.seat, 0); assert.equal(r.seats[0].role, 'kobito'); assert.deepEqual([r.phase, r.seed], ['run', 3]);
  drop(r, 0, 6, true); drop(r, 1, 7, true); assert.ok(r.closed); assert.equal(join(r, { key: K(4), ver: V }, 8).err, 'none');
});
test('片づけ：だれも いない まま 30分', () => {
  const r = two(); go(r, 0, { seed: 3 }, 3); drop(r, 0, 10); drop(r, 1, 10);
  assert.ok(!stale(r, 10 + LIMIT.idleMs)); assert.ok(stale(r, 11 + LIMIT.idleMs));
});
test('部屋を 作る 回数：10分に 20回まで', () => {
  let list = []; for (let i = 0; i < 20; i++) { const g = allowMake(list, 1000 + i); assert.ok(g.ok); list = g.list; }
  const g = allowMake(list, 2000); assert.ok(!g.ok); assert.ok(g.wait > 0);
  assert.ok(allowMake(list, 1000 + LIMIT.makeShort[1] + 20).ok);
});
