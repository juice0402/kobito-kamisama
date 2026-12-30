import './raidCheck.mjs';
import './upgradeCheck.mjs';
import './levelCheck.mjs';
import './finishCheck.mjs';
import './routeCheck.mjs';
import './toyCheck.mjs';
import './coopCheck.mjs';
// しくみの 点検（node だけ）：掘る → ビーバーが 運ぶ → 砲台 → 敵の 波 → 勝ち負け・写しが そろう
// 使い方：node tools/simCheck.mjs  →「しくみの 点検 OK」
import { makeMap } from '../game/mapgen.js';
import { createSim } from '../game/sim.js';
import { TUNE } from '../game/data/tune.js';

let bad = 0, n = 0;
const ok = (c, msg) => { n++; if (!c) { bad++; console.log('NG  ' + msg); } };
const run = (sim, sec, ctx, each) => { for (let i = 0; i < sec * 20 && !sim.s.phase; i++) { sim.step(.05, ctx()); each && each(); } };

// 編成の揺れと後半の密度。所要時間を各プレイで固定しない。
const counts = new Set(), types = new Set(), durations = [];
for (let seed = 1; seed <= 40; seed++) {
  const map = makeMap(seed);
  const { waves } = createSim(map, TUNE);
  counts.add(waves.length);
  ok(JSON.stringify(waves) === JSON.stringify(createSim(map,TUNE).waves), '同じ地図で中隊の抽選が違う');
  ok(waves.every((w,i) => !i || w.team !== waves[i-1].team), '同じ中隊が連続');
  for (const w of waves) types.add(w.team);
  for (let a = 0; a < 4; a++) {
    const group = waves.filter(w => w.area === a);
    ok(group.length >= TUNE.squadsMin && group.length <= TUNE.squadsMax, '中隊数が範囲外');
    ok(group.at(-1).boss && group.flatMap(w => w.units).filter(k => k === 2).length === 1, '巨人の数・順序');
  }
  ok(waves.at(-1).gap < waves[0].gap && waves.at(-1).units.length >= waves[0].units.length, '終盤の出現密度');
}
ok(counts.size > 1 && types.size === 4, '中隊の種類と回数が変わらない');

for (const seed of [7, 123, 4242, 11]) {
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
  const trap = map.roads[sample.trip.lane()].pts[14];
  sample.s.run.trapSlot=1;
  ok(!sample.build(...trap,2) && sample.s.res[0] === 4, tag+'ばねの設置');
  ok(copy.load(sample.snap()) && copy.s.run.trapSlot===1 && copy.s.traps.length === 1, tag+'使用枠と罠の同期');
  ok(!('g' in sample.snap()),tag+'廃止した防衛位置は送らない');
  run(sample,36,()=>k);
  const foe = sample.s.enemies[0];
  const mid = sample.snap();
  ok(copy.load(mid) && copy.s.wave === sample.s.wave && !copy.s.enemies.length && copy.s.run.alert>0, tag+'兵の位置は伏せて交戦状態を復元');
  ok(!copy.load({...mid,e:[100,0]}) && !copy.load({...mid,e:null}),tag+'中隊の不正な列');
  const fast = createSim(map, TUNE), slow = createSim(map, TUNE);
  run(slow, TUNE.firstWave + 20 + TUNE.restBonus, () => k);
  run(fast, TUNE.firstWave + 20 + TUNE.restBonus, () => k, () => {
    for (const e of fast.s.enemies) e.hp = 0;
  });
  ok(fast.s.wave >= 2 && slow.s.wave === 1, tag+'早期撃破で次の波が早まらない');
  ok(!sample.build(foe.x,foe.y,3) && foe.freeze && sample.s.res[0] === 1,tag+'雷');
  ok(copy.load(sample.snap()) && !copy.s.enemies.length && copy.s.trip.bolt,tag+'雷の同期');
  run(sample,43,()=>k);
  ok(!sample.s.traps.length && sample.build(...trap,26) === 'unavailable',tag+'罠消費・未編成拒否');
  // 4. 常設塔と、稼いだコインで育てたタレットで勝てる・写しが そろう
  for (const r of map.roads.filter(r=>r.to.startsWith('boss'))) {
    for (const i of [9,12,15,18,21]) sim.build(...r.pts[i]);
  }
  const mir = createSim(map, TUNE); let worst = 0, big = 0, shots = 0;
  const seen = new Set(), arrived = [];
  run(sim, 1200, () => k, () => {
    for (const e of sim.s.enemies) if (!e.child && !seen.has(e.id)) {
      seen.add(e.id); arrived.push([e.r, e.kind]);
    }
    if(Math.round(sim.s.t*20)%20===0){
      sim.trip.grow(0);
      const front=sim.s.enemies.find(e=>e.kind===2)||sim.s.enemies[0];
      if(front&&sim.arsenal.count()<sim.arsenal.limit()){
        for(const p of [10.5,13.5,16.5,19.5,7,23])if(!sim.arsenal.drop(...sim.at(front.r,p),0))break;
      }
    }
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
  durations.push(sim.s.t);
  ok(sim.s.cores === 4 && mir.s.cores === 4 && sim.s.wave === sim.waves.length,tag+'全中隊と4地域の攻略');
  const planned = sim.waves.flatMap(w => w.units.map((kind,i) => [sim.raids.road(w,i), kind]));
  ok(JSON.stringify(arrived) === JSON.stringify(planned),tag+'実際の出現順と中隊の予定が違う');
  ok(shots > 20, tag + '砲台が 撃たない');
  ok(mir.s.phase === 2 && mir.s.turrets.length === sim.s.turrets.length && mir.s.hp === sim.s.hp, tag + '写しの 結果が ちがう');
  ok(worst < 1, tag + '写しの 敵が ずれる（' + worst.toFixed(2) + 'マス）');
  ok(big < 1900, tag + '便りが 大きすぎる（' + big + '字・2000まで）');
  // 5. こわれた 便りは 受けない
  ok(!mir.load({ a: [1, 2], e: [], tw: [], p: [], b: [] }) && !mir.load({ a: 'x' }) && !mir.load({ a: [0, 0, 1, 1, 1, 0, 0, 0, 0], e: ['a'], tw: [], p: [], b: [] }), tag + 'こわれた 便りを 受けた');
}
ok(Math.max(...durations) - Math.min(...durations) > 60, '引きによる時間の差が小さい');


import {checkFarm} from './farmCheck.mjs';
checkFarm(ok);
// 地域の先頭だけが潜る候補。第1地域と中隊長・ボスには混ぜない。
{
  let moles=0;
  for(let seed=1;seed<=10;seed++){
    const x=createSim(makeMap(seed),TUNE);
    for(const area of [0,1,2,3]){
      const w=x.waves.findIndex(o=>o.area===area);
      x.s.wave=w;x.s.cores=area;x.s.left=0;x.s.queue=0;x.s.gap=0;x.s.enemies=[];
      x.step(.05,{kx:x.home.x,ky:x.home.y,bx:x.home.x,by:x.home.y});
      const lead=x.s.enemies[0];
      if(lead.style==='mole'){
        moles++;ok(area>0&&!lead.cap&&lead.kind!==2,'モグラの出現地域と種類');
      }
    }
  }
  ok(moles>0&&moles<30,'モグラは毎回同じ隊にいない');
}
import {checkEconomy} from './economyCheck.mjs';
checkEconomy(ok);
import {checkCaptains} from './captainCheck.mjs';
checkCaptains(ok);
{
  const map=makeMap(5), T=TUNE, sim=createSim(map,T,{hero:1}),{s,trip:A}=sim;
  const ctx={kx:map.cx,ky:map.cy,bx:map.cx,by:map.cy}, a=s.trip;
  ok(A.speed()>T.speed && !('life' in a)&&!('down' in a) && !A.grow(0),'走り屋、強化不足');
  s.res=[15,15,2,0];s.run.coins=21;
  ok(A.grow(0) && A.grow(1) && A.grow(2) && !A.grow(2) && !s.run.coins && s.res[2]===2,'強化はお金のみ');
  const r=map.roads[sim.enemyRoad].pts;
  ok(!sim.build(...r[12]) && !sim.build(...r[12],1) && sim.build(...r[12],1)==='maxTower' && s.res[1]===11,'強化の二重課金なし');
  ok(!sim.build(...r[17],4),'灯台の建設');
  a.ice=4;run(sim,3.2,()=>({...ctx,kx:r[17][0],ky:r[17][1]}));
  ok(!a.ice,'灯台の減速解除');
  const n=sim.resNodes.find(n=>n.res==='wood');
  ok(!sim.build(n.x,n.y,5) && sim.build(n.x,n.y,5)==='rigExists','採掘機の設置と重複');
  run(sim,20,()=>ctx);ok(s.deposits[0]>0,'採掘機からビーバーを経由して納品');
  ok(A.choose(3) && a.route[0]===3,'地域を選択');
  s.left=0;sim.step(.05,ctx);
  ok(s.enemies[0].r===sim.enemyRoad+3 && !A.choose(3) && A.choose(2) && a.route[1]===2,'開戦後は次地域を選択');
  const copy=createSim(map,T), m=sim.snap();
  ok(copy.load(m) && JSON.stringify(copy.snap().v)===JSON.stringify(m.v),'装備、成長、設備、順番が一致');
  m.v[2]=[1,1,2,3];
  ok(!copy.load(m) && copy.s.trip.route[0]===3,'壊れた順序は反映しない');
  for(const mode of ['dodge','shield','hit','repeat','bolt','lava','jungle','ruins']) {
    const copy=createSim(map,T),sim=createSim(map,T),s=sim.s,a=s.trip, id=sim.regions.indexOf(['lava','jungle','ruins'].includes(mode)?mode:'ice');
    const r=sim.enemyRoad+id, [x,y]=sim.at(r,21), local={...ctx,kx:x,ky:y};
    const giant={id:1,r,p:21,x,y,hp:30,max:30,kind:2,freeze:0};
    s.enemies.push(giant);sim.step(.05,local);
    ok(a.warning && copy.load(sim.snap()) && !!copy.s.trip.warning,mode+' 予告を同期');
    if(mode==='jungle') ok(a.warning.r===T.jungleRadius,'密林の範囲');
    if(mode==='ruins') ok(a.warning.left===T.ruinsWait,'遺跡の速さ');
    if(mode==='shield') sim.economy.bless(2);
    if(mode==='bolt') {s.res[0]=3;ok(!sim.build(x,y,3) && !a.warning && a.bolt,'雷で予告中断');}
    run(sim,1.8,()=>mode==='dodge'?ctx:local);
    if(['dodge','shield','bolt'].includes(mode)) ok(!a.ice && !s.res[3],mode+' 妨害を回避');
    else ok(a.ice && sim.trip.speed()>0 && sim.trip.speed()<T.speed && s.hp===T.homeHp,'減速だけ '+mode);
    if(mode==='repeat') {
      const before=a.ice;
      sim.trip.hinder({x,y},3);
      ok(a.ice===before && !('down' in a),'連続拘束なし');
    }
    ok(copy.load(sim.snap()) && Math.abs(copy.s.trip.ice-a.ice)<.051 && copy.s.trip.serial===a.serial,mode+' 着弾同期');
    giant.hp=0;sim.step(.05,local);ok(s.cores===1 && s.run.coins===T.rewards[2] && !a.warning,'コアの報酬');
  }
}

// 任意のバランス計測。鉄の採掘開始を8.5秒後と仮定し、納品された鉄で各道5基を順番に建てる。
// 実際の指操作と全体図の減速は含めない。時間は勝利した地図のみ。
if (process.argv.includes('--balance')) {
  const times = [], peaks = [0,0,0,0], samples = [0,0,0,0];
  for (let seed = 1; seed <= 200; seed++) {
    const map = makeMap(seed), sim = createSim(map,TUNE), s = sim.s;
    const iron = sim.veins.find(v => v.res === 1);
    const sites = map.roads.filter(r => r.to.startsWith('boss')).flatMap(r => [9,12,15,18,21].map(i => r.pts[i]));
    let next = 0;
    const peak = [0,0,0,0];
    for (let i = 0; i < 24000 && !s.phase; i++) {
      const p = i > 170 ? iron : map.spawn;
      if (p === iron) sim.mine(p.x,p.y);
      sim.step(.05, {kx:p.x,ky:p.y,bx:p.x,by:p.y});
      if (s.res[1] >= TUNE.turretCost && sites.length && i >= next) {
        sim.build(...sites.shift()); next = i + 50;
      }
      if (s.wave) {
        const a = sim.waves[s.wave-1].area;
        peak[a] = Math.max(peak[a], s.enemies.length);
      }
      s.ev.length = 0;
    }
    ok(s.phase !== 0, '終了しない地図 '+seed);
    if (s.phase === 2) times.push(s.t);
    peak.forEach((v,i) => { if (v) { peaks[i] += v; samples[i]++; } });
  }
  times.sort((a,b) => a-b);
  console.log('勝利',times.length,'/200　最短・中央値・最長（秒）', [times[0],times[Math.floor(times.length/2)],times.at(-1)].map(Math.round));
  console.log('各地域で同時に出た最多数の平均',peaks.map((p,i) => (p/samples[i]).toFixed(1)));
}
console.log(bad ? `しくみの 点検 NG：${bad}こ（${n}こ中）` : `しくみの 点検 OK（${n}こ）`);
process.exit(bad ? 1 : 0);
