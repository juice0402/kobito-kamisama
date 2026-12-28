// しくみの 点検（node だけ）：掘る → ビーバーが 運ぶ → 砲台 → 敵の 波 → 勝ち負け・写しが そろう
// 使い方：node tools/simCheck.mjs  →「しくみの 点検 OK」
import { makeMap } from '../game/mapgen.js';
import { createSim } from '../game/sim.js';
import { TUNE } from '../game/data/tune.js';

let bad = 0, n = 0;
const ok = (c, msg) => { n++; if (!c) { bad++; console.log('NG  ' + msg); } };
const run = (sim, sec, ctx, each) => { for (let i = 0; i < sec * 20; i++) { sim.step(.05, ctx()); each && each(); } };

for (const seed of [7, 123, 4242]) {
  const map = makeMap(seed, { W: TUNE.mapW, H: TUNE.mapH, roadWidth: TUNE.roadWidth, roadBend: TUNE.roadBend, density: TUNE.density });
  const tag = `タネ${seed}：`;

  // 1. 何も しないと 負ける（敵が ホームに 着く）
  let sim = createSim(map, TUNE), k = { kx: map.spawn.x, ky: map.spawn.y, bx: map.spawn.x - 1, by: map.spawn.y };
  run(sim, 400, () => k);
  ok(sim.s.phase === 1 && sim.s.hp === 0, tag + '何も しないのに 負けない');

  // 2. 掘る → 山 → ビーバーが ホームへ 運ぶ → 鉄が ふえる
  sim = createSim(map, TUNE);
  const iron = sim.veins.find(v => v.res === 1), at = { kx: iron.x + .9, ky: iron.y, bx: iron.x + 2, by: iron.y };
  ok(!sim.mine(map.spawn.x, map.spawn.y), tag + '遠くから 掘れた');
  ok(sim.canBuild(sim.home.x + 8, sim.home.y) !== '', tag + '鉄が ないのに 建てられる');
  let dug = 0; run(sim, 30, () => at, () => { if (sim.mine(at.kx, at.ky)) dug++; });
  ok(dug >= TUNE.mineHits * 4, tag + '掘れない');
  ok(sim.s.res[1] >= TUNE.carry, tag + 'ビーバーが 鉄を 運ばない（鉄 ' + sim.s.res[1] + '）');
  ok(sim.s.piles.every(p => p >= 0 && p <= TUNE.pileMax), tag + '山の 数が おかしい');

  // 3. 砲台：道の そばに 建てる → 鉄が へる・同じ 所には 建てられない・海には 建てられない
  const road = map.roads[sim.enemyRoad].pts, spots = [8, 11, 14, 17, 20, 23].map(i => road[i]);
  sim.s.res[1] = 100;
  const before = sim.s.res[1];
  ok(sim.build(spots[0][0] + 1.6, spots[0][1]) === '', tag + '道の そばに 建てられない');
  ok(sim.s.res[1] === before - TUNE.turretCost, tag + '鉄が へらない');
  ok(sim.build(spots[0][0] + 1.6, spots[0][1]) === 'bNear', tag + '同じ 所に 建てられた');
  ok(sim.build(-5, -5) === 'bSea' && sim.build(NaN, 1) === 'bSea', tag + '海に 建てられた');
  ok(sim.build(sim.home.x, sim.home.y + 3) === 'bSite', tag + 'ホームの ひろばに 建てられた');

  const sample = createSim(map,TUNE), copy = createSim(map,TUNE);
  sample.s.res[0] = 6;
  const trap = road[14];
  sample.order(...road[21]);
  ok(!sample.build(...trap,2) && sample.s.res[0] === 4, tag+'ばねの設置');
  ok(copy.load(sample.snap()) && copy.s.guard && copy.s.traps.length === 1, tag+'防衛と罠の同期');
  sample.order(0,0);
  run(sample,36,()=>k);
  const foe = sample.s.enemies[0];
  ok(!sample.build(foe.x,foe.y,3) && foe.freeze && sample.s.res[0] === 1,tag+'雷');
  ok(copy.load(sample.snap()) && !copy.s.guard && copy.s.enemies[0].freeze === TUNE.stun,tag+'追従と雷の同期');
  run(sample,43,()=>k);
  ok(!sample.s.traps.length && sample.build(...trap,4) === 'unavailable',tag+'罠消費・未実装拒否');
  // 4. 砲台を ならべると 勝てる・写しが そろう
  for (const r of map.roads.filter(r=>r.to.startsWith('boss'))) {
    for (const i of [9,12,15,18,21]) sim.build(...r.pts[i]);
  }
  const mir = createSim(map, TUNE); let worst = 0, big = 0, shots = 0;
  run(sim, 700, () => k, () => {
    shots += sim.s.shots.length;
    if (Math.round(sim.s.t * 20) % 5 === 0) {
      const raw = JSON.stringify(sim.snap()); big = Math.max(big, raw.length + 12);
      ok(mir.load(JSON.parse(raw)), tag + '写しが 受けとれない');
    }
    mir.mirror(.05);
    for (const e of mir.s.enemies) { const o = sim.s.enemies.find(x => x.id === e.id); if (o) worst = Math.max(worst, Math.hypot(o.x - e.x, o.y - e.y)); }
  });
  mir.load(JSON.parse(JSON.stringify(sim.snap())));   // おわった あとの 便り
  ok(sim.s.phase === 2, tag + '砲台を ならべても 勝てない（体力 ' + sim.s.hp + '・波 ' + sim.s.wave + '）');
  console.log(tag,sim.s.t.toFixed(1),'秒',sim.s.cores,'地域');
  ok(sim.s.cores === 4 && mir.s.cores === 4 && sim.s.t > 540 && sim.s.t < 660,tag+'4地域と時間');
  ok(shots > 20, tag + '砲台が 撃たない');
  ok(mir.s.phase === 2 && mir.s.turrets.length === sim.s.turrets.length && mir.s.hp === sim.s.hp, tag + '写しの 結果が ちがう');
  ok(worst < 1, tag + '写しの 敵が ずれる（' + worst.toFixed(2) + 'マス）');
  ok(big < 1900, tag + '便りが 大きすぎる（' + big + '字・2000まで）');
  // 5. こわれた 便りは 受けない
  ok(!mir.load({ a: [1, 2], e: [], tw: [], p: [], b: [] }) && !mir.load({ a: 'x' }) && !mir.load({ a: [0, 0, 1, 1, 1, 0, 0, 0, 0], e: ['a'], tw: [], p: [], b: [] }), tag + 'こわれた 便りを 受けた');
}
console.log(bad ? `しくみの 点検 NG：${bad}こ（${n}こ中）` : `しくみの 点検 OK（${n}こ）`);
process.exit(bad ? 1 : 0);
