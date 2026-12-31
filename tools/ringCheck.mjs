// 足元の輪の点検：足が遅い間は「むらさきの粒 → 白い粒が時計まわりにうまる」で知らせ、字は使わない。
// ふだんの白い輪（selfRing）は形もよび方も変えない。check.mjs から回る。
import assert from 'node:assert/strict';
import {footRing, RING_PIPS} from '../game/figure/cast.js';

const pen = () => { const calls = [], base = []; return { calls, base, at: (...a) => base.push(a), add: (key, _b, x = 0, y = 0, z = 0, yaw = 0, size = 1) => calls.push({key, yaw, size}) }; };
const draw = (time, ice, sky = false) => { const p = pen(); footRing(p, 3, 4, time, sky, ice); return p; };
const count = (p, key) => p.calls.filter(c => c.key === key).length;

// ふだん：白い輪1つだけ・回っている
let p = draw(1, 0);
assert.deepEqual(p.calls.map(c => c.key), ['selfRing']);
assert.notEqual(p.base[0][3], 0, 'ふだんの輪は回る');

// 当たった直後：粒は全部むらさき・輪は回らない・ふちは残る
p = draw(2, 1.6);
assert.equal(count(p, 'selfRim'), 1);
assert.equal(count(p, 'selfPipOff'), RING_PIPS);
assert.equal(count(p, 'selfRing'), 0);
assert.equal(p.base[0][3], 0, '遅い間は回らない');
const punched = p.base[0][4];

// 時間がたつほど白い粒がふえる（へらない）・粒の数はいつも同じ
let last = 0;
for (let ice = 1.6, t = 2; ice > 0; ice -= .1, t += .1) {
  p = draw(t, ice);
  const on = p.calls.filter(c => c.key === 'selfPipOn' && c.size === 1).length;
  assert.ok(on >= last, '白い粒がへった');
  assert.equal(count(p, 'selfPipOn') + count(p, 'selfPipOff'), RING_PIPS);
  last = on;
}
assert.ok(last >= RING_PIPS - 2, 'もどる直前には、ほぼうまっている');
assert.ok(p.base[0][4] < punched, '当たった瞬間だけ少しふくらむ');

// 白い粒は手前から時計まわり（上から見て）＝角度は 0 から負の向きへ
p = draw(9, .8); footRing(pen(), 0, 0, 9, false, 0);
p = draw(10, 1.6); p = draw(10.8, .8);
const yaws = p.calls.filter(c => c.key === 'selfPipOn').map(c => c.yaw);
assert.ok(yaws.length >= 5 && yaws[0] === 0 && yaws.every((a, i) => !i || a < yaws[i - 1]), '時計まわりにうまる');

// もどった瞬間：白い輪にもどって、少しはねる。そのあとは元の大きさ
draw(20, 1); p = draw(20.5, 0);
assert.deepEqual(p.calls.map(c => c.key), ['selfRing']);
const pop = p.base[0][4], calm = draw(23, 0).base[0][4];
assert.ok(pop > calm * 1.05, 'もどった瞬間にはねる');

// とちゅうで もう一度当たったら、そこから数えなおす（粒が全部むらさきにもどる）
draw(30, 1.2); draw(30.6, .6); p = draw(30.7, 1.4);
assert.equal(count(p, 'selfPipOff'), RING_PIPS);

// 全体図（オペレーターの画面）でも同じ知らせ
p = draw(40, 1, true);
assert.equal(count(p, 'selfRim'), 1);
console.log('ringCheck OK：足元の輪（ふだん・遅い間・もどる瞬間・当たりなおし・全体図）');
