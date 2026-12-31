// 画面の細かさを自動で下げるしくみ（game/figure/pressure.js）を、にせの時計で回す点検。
// 見ること：下げても速くならない端末（省電力で毎秒30コマに止められている・計算のほうが重い）を
// 粗いままにしない／下げて速くなる端末は今までどおり下げる／見まちがえて戻したら、すぐ下の段へ帰る。
// 本物の端末の速さは、はからない。node tools/check.mjs から呼ぶ。pressure.js をさわったら場面を足す。
import assert from 'node:assert/strict';
import { battleResolution, scales } from '../game/figure/pressure.js';

const names = ['window', 'document', 'innerWidth', 'innerHeight'];
const saved = names.map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]);
globalThis.window = { addEventListener() {}, devicePixelRatio: 2 };
globalThis.document = { addEventListener() {}, hidden: false };
globalThis.innerWidth = 768;
globalThis.innerHeight = 1024;
try {
  const levels = scales(768, 1024, 2);
  assert.deepEqual(levels, [1.44, 1.24, 1.06, .94], 'iPad mini の段');

  // fpsAt(段, 秒)：その段で出る毎秒のコマ数。flank(秒)：2方向の襲撃中か。
  // 返すもの：level＝さいごの段／changes＝切りかえた回数／share[段]＝その段にいた時間の割合。
  // span＝[はじめ, おわり]（秒）を渡すと、share はその間だけの割合。
  function play(fpsAt, seconds, flank = () => false, span = [0, seconds]) {
    let ratio = levels[0], now = 1000, changes = 0;
    const time = levels.map(() => 0);
    const step = battleResolution({ getPixelRatio: () => ratio, setPixelRatio: v => { ratio = v; changes++; } });
    for (const end = now + seconds * 1000; now < end;) {
      const t = (now - 1000) / 1000, at = levels.indexOf(ratio), dt = 1000 / fpsAt(at, t);
      now += dt;
      if (t >= span[0] && t < span[1]) time[at] += dt;
      step(now, { raids: { trails: () => flank(t) ? 3 : 1 } });
    }
    return { level: levels.indexOf(ratio), changes, share: time.map(v => v / (span[1] - span[0]) / 1000) };
  }
  const table = list => level => list[level];
  const note = r => JSON.stringify({ ...r, share: r.share.map(v => +v.toFixed(3)) });
  let r;

  r = play(() => 60, 120);
  assert(r.level === 0 && r.changes === 0, '速い端末は下げない ' + note(r));

  r = play(table([40, 52, 60, 60]), 120);
  assert(r.level === 1 && r.changes === 1, '絵が重い端末は、1段下げて落ちつく ' + note(r));

  r = play(table([24, 33, 45, 58]), 300);
  assert(r.share[3] > .9 && r.share[0] < .01, 'とても重い端末は、下限まで下げて使う ' + note(r));

  r = play(table([10, 14, 20, 28]), 120);
  assert(r.level === 3 && r.changes === 3 && r.share[3] > .9, '下限でも遅いが効き目はある端末は、下限のまま ' + note(r));

  // 毎秒15コマより遅い端末（下げるしくみの物さしは15で頭打ち）でも、下げて速くなるなら下限のまま。
  r = play(table([4, 6, 8, 11]), 180);
  assert(r.level === 3 && r.changes === 3 && r.share[3] > .85, 'とても遅い端末でも、効き目があれば下限のまま ' + note(r));

  // 1コマだけの長い引っかかり（2秒おきに 0.3秒）がまじっても、見きわめは変わらない。
  {
    let beat = 0;
    r = play((level, t) => t - beat >= 2 ? (beat = t, 3.4) : 30, 600);
    assert(r.level === 0 && r.share[0] > .95, '引っかかりがまじっても、30コマ止まりを見分ける ' + note(r));
    beat = 0;
    r = play((level, t) => t - beat >= 2 ? (beat = t, 3.4) : [24, 33, 45, 58][level], 300);
    assert(r.share[3] > .85 && r.share[0] < .02, '引っかかりがまじっても、重い端末は下げたまま ' + note(r));
  }

  // 省電力：どの段でも毎秒30コマ。10分のうち、粗い時間は 4% より少ない（1分・2分・4分・8分おきに数秒ためすだけ）。
  r = play(() => 30, 600);
  assert(r.level === 0 && r.share[0] > .96 && r.changes <= 16, '毎秒30コマに止められた端末を粗いままにしない ' + note(r));

  // 計算のほうが重い端末：2方向の襲撃の間ずっと毎秒50コマ。細かさでは変わらないので戻す。
  r = play(() => 50, 120, () => true);
  assert(r.level === 0 && r.share[0] > .9, '細かさと関係なく遅い端末を粗いままにしない ' + note(r));

  // 30コマ止まり＋いちばん細かい段だけ絵が重い：効き目のある1段だけ下げる。
  r = play(table([20, 30, 30, 30]), 600);
  assert(r.level === 1 && r.share[1] > .95, '効き目のある段まで戻る ' + note(r));

  // 省電力のまま、100〜160秒だけ絵が重くなる（敵がふえた）：「下げない」と決めた後でも、待たずに下げる。
  r = play((level, t) => Math.min(30, t >= 100 && t < 160 ? [20, 34, 50, 60][level] : 60), 200, () => false, [100, 160]);
  assert(r.share[0] < .05 && r.share[1] > .85, '下げないと決めた後でも、重くなったらすぐ下げる ' + note(r));

  // 2方向の襲撃の間だけ少し重い：下げて、襲撃が終わって速ければ元に戻る（GPT のしくみのまま）。
  r = play(table([50, 60, 60, 60]), 90, t => t < 30);
  assert(r.level === 0 && r.changes === 2 && r.share[1] > .25 && r.share[1] < .5, '襲撃の間だけ下げて、終わったら戻す ' + note(r));

  // 下りている間に敵がふえて重くなり、「下げても変わらない」と見まちがえる場面：
  // いちど戻すが、戻したら遅いと分かった所で下限へ帰り、その試合ではもう戻さない。
  r = play((level, t) => level ? [0, 38, 37, 36][level] : t < 1.6 ? 40 : 15, 300);
  assert(r.level === 3 && r.changes === 5 && r.share[0] < .015 && r.share[3] > .97, '見まちがえて戻しても、すぐ下限へ帰る ' + note(r));

  // 試合の外（ホーム）に出たら、いつも元の細かさ。次の試合は、まっさらから。
  {
    let ratio = levels[0], now = 1000;
    const step = battleResolution({ getPixelRatio: () => ratio, setPixelRatio: v => { ratio = v; } });
    const sim = { raids: { trails: () => 1 } };
    for (let i = 0; i < 300; i++) { now += 1000 / (ratio === levels[0] ? 40 : 60); step(now, sim); }
    assert(ratio < levels[0]);
    step(now += 16, null);
    assert.equal(ratio, 2, 'ホームでは元の細かさ');
    for (let i = 0; i < 300; i++) { now += 1000 / (ratio === levels[0] ? 40 : 60); step(now, sim); }
    assert(ratio < levels[0], '次の試合でも、重ければ下げる');
  }
  for (const [w,h] of [[768,1024],[1024,768],[1024,1366],[1366,1024],[820,1180]]) {
    const steps=scales(w,h,2);
    assert.equal(steps.length,4);
    for(let i=0;i<steps.length;i++){
      const v=steps[i],area=Math.floor(w*v)*Math.floor(h*v);
      assert(v>=.75&&(!i||v<steps[i-1]));
      assert(area<=[1650000,1220000,900000,800000][i]);
    }
    assert.deepEqual(steps,scales(h,w,2));
  }
  assert.deepEqual(scales(390,844,3),[2,1.68,1.42,1.2]);
  assert.equal(scales(1024,1366,1)[0],1);
  console.log('PRESSURE OK 14 scenes + 5 tablet layouts');
} finally {
  for (const [k, d] of saved) if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k];
}
