// 採取の手ごたえの点検：掘る物は4種類の山（つみき・ネジ・歯車・ビー玉）・出た資源は山から手前へ放り出されて、荷台に着く。
// しょーくん 12/31「ボルトや歯車の山を掘って、手前にポイって資源が出てくる」。check.mjs から回る。
import assert from 'node:assert/strict';
import {Shape} from '../game/figure/shape.js';
import {harvest, mound, TOSS, BOUNCE, REST, HOP} from '../game/figure/harvest.js';
import {TUNE} from '../game/data/tune.js';

// 山の模型：4つの資源と、かれた山。重くしすぎない（1つ 520 三角形まで）
for (const res of ['wood', 'iron', 'gold', 'crystal']) for (const dry of [false, true]) {
  const s = new Shape(); mound(s, res, dry);
  assert.ok(s.triangles > 100 && s.triangles <= 520, `山 ${res} の三角形が ${s.triangles}`);
}
const tone = (res, dry) => { const s = new Shape(); mound(s, res, dry); return s.col.slice(0, 3).join(); };
assert.notEqual(tone('wood', false), tone('wood', true), 'かれた山の色が変わらない');

// 放り出し：山から出て、手前（y が大きいほう）に落ち、はずんで、荷台に着く
const H = harvest(), node = {x: 10, y: 20, res: 'wood'}, sim = {resNodes: [node]};
H.pop(sim, {x: 11.5, y: 18.5, res: 0});
assert.equal(H.flying(0), 1, '放り出した資源を数えていない');
const f = {fx: 11.5, fy: 18.5, lx: 11.2, ly: 19.7, t: 0};
const at = t => H.path({...f, t}, node);
let [x, y, z, done] = at(0);
assert.ok(Math.hypot(x - f.fx, z - f.fy) < .01 && y > .4 && !done, '山から出ていない');
assert.ok(at(TOSS * .5)[1] > 1.5, 'ポイっと高く上がらない');
[x, y, z] = at(TOSS);
assert.ok(z > f.fy + 1 && y < .3, '手前の地面に落ちていない');
assert.ok(at(TOSS + BOUNCE * .5)[1] > .5, 'はずまない');
assert.ok(at(TOSS + BOUNCE + REST * .5)[1] < .25, 'ひと息おかない');
[x, y, z, done] = at(TOSS + BOUNCE + REST + HOP);
assert.ok(done && Math.hypot(x - node.x, z - node.y) < .01, '荷台に着かない');
// とちゅうで とばない（1こまで 1.2マスより動かない）
let last = at(0);
for (let t = .02; t <= TOSS + BOUNCE + REST + HOP; t += .02) {
  const p = at(t);
  assert.ok(Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]) < 1.2, `動きが とぶ（${t.toFixed(2)}秒）`);
  last = p;
}
// 次の1こが出る前に着く（ふつうの速さ）
assert.ok(TOSS + BOUNCE + REST + HOP < TUNE.mineHits * TUNE.mineCd, '荷台に着く前に次が出る');
console.log('harvestCheck OK：ネジと歯車の山・手前へ放り出す → はずむ → 荷台へ');
