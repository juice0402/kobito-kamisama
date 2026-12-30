// 世界の しくみ（計算だけ・three なし）：掘る・ビーバーが 運ぶ・砲台・敵の 波・ホームの 体力
// 動かすのは こびと役の 端末（sim.step）。神さま役は 写し（sim.load で 受けて sim.mirror で なめらかに）
// 位置は「マスの 数字」。相手に 送るのは 数字だけ（sim.snap）
import { raids } from './raids.js';
import { cooperation } from './coop.js';
import { rnd32 } from './mapgen.js';

import { deal,toyOf } from './data/captains.js';
import { captains } from './captains.js';
import { economy } from './economy.js';
import { industry } from './industry.js';
import { arsenal } from './arsenal.js';
import { state } from './state.js';
import { farm } from './farm.js';
import { GREEN } from './data/farm.js';
import { march } from './march.js';
import { adventure } from './adventure.js';

export const RES = ['wood', 'iron', 'gold', 'crystal'];
export const PHASE = ['play', 'lose', 'win'];


// 地形の抽選とは独立。地図のタネが同じなら、途中から写す端末も同じ隊列を再現できる。
const NORMAL = 0, RUNNER = 1, BOSS = 2, ARMOR = 3;
const teams = ['swarm', 'rush', 'armor', 'reserve'];

function rollWaves(seed, areas, T) {
  const random = rnd32(seed ^ 0x51acc0de);
  const pick = n => Math.floor(random() * n);
  const waves = [];
  let last = -1;
  for (let area = 0; area < areas; area++) {
    const count = T.squadsMin + pick(T.squadsMax - T.squadsMin + 1);
    for (let i = 0; i < count; i++) {
      // 同じ中隊が続かないよう、前の種類を除いて引く
      const index = last < 0 ? pick(teams.length) : (last + 1 + pick(teams.length - 1)) % teams.length;
      last = index;
      const team = teams[index], boss = i === count - 1;
      const n = T.waveBase + T.waveAdd * area + pick(2);
      const units = [], gap = Math.max(.4, T.spawnGap - T.gapDrop * area);
      let split = 0;
      if (team === 'swarm') {
        // 数で押す。後半は列の途中に俊足も混じる
        for (let j = 0; j < n + 2; j++) units.push(j > 0 && j <= area ? RUNNER : NORMAL);
      } else if (team === 'rush') {
        for (let j = 0; j < n; j++) units.push(j % 3 === 2 ? NORMAL : RUNNER);
      } else if (team === 'armor') {
        for (let j = 0; j < n - 1; j++) units.push(j % 3 === 0 ? ARMOR : NORMAL);
      } else {
        // 先発の後に間を空け、俊足が追いついてくる
        split = Math.ceil(n / 2);
        for (let j = 0; j < n + 1; j++) units.push(j < split ? NORMAL : RUNNER);
      }
      if (boss) units.push(BOSS);
      waves.push({ area, team, units, split, boss, gap });
    }
  }
  deal(waves,rnd32(seed ^ 0x63ea51c));
  return waves;
}

export function createSim(map, T, setup={}) {
  const home = map.nodes.find(n => n.kind === 'home');
  const resNodes = map.nodes.filter(n => n.res);                       // 資源の 場所（山の 番号は この 順）
  const veins = map.props.filter(p => p.res).map(p => ({ x: p.x, y: p.y, res: RES.indexOf(p.res), node: resNodes.findIndex(n => n.id === p.node), hits: 0 }));
  const enemyRoad = map.roads.findIndex(r => r.to.startsWith('boss'));
  // 道の どこで 止まるか（ホームの ひろばの はし）
  const stopOf = pts => { let i = 0; while (i < pts.length - 1 && Math.hypot(pts[i][0] - home.x, pts[i][1] - home.y) < home.rad - .6) i++; return i; };
  const stops = map.roads.map(r => stopOf(r.pts));
  const roadOfNode = resNodes.map(n => map.roads.findIndex(r => r.to === n.id));

  const s = {
    t: 0, phase: 0, hp: T.homeHp, wave: 0, left: T.firstWave, queue: 0, gap: 0,
    res: [0, 0, 0, 0], piles: resNodes.map(() => 0), enemies: [], turrets: [],
    bv: { st: 0, x: 0, y: 0, f: 0, carry: 0, res: 0, node: -1, i: 0 },   // st：0 ついていく・1 山へ・2 運ぶ・3 もどる
    cores: 0, traps: [], deposits: [0,0], mineCd: 0, id: 1, shots: [], ev: [],
  };
  const regions = map.nodes.filter(n=>n.kind === 'boss').map(n=>n.biome);
  const waves = rollWaves(map.seed, regions.length, T);
  const sim = { seed:map.seed, s, waves, regions, veins, resNodes, home, enemyRoad };

  adventure(sim,map,T,setup);
  captains(sim,map,T);
  economy(sim,map,T,setup);
  industry(sim,map,T);
  farm(sim,map,T,setup);
  arsenal(sim,map,T);
  const formation=march(sim,map,T);
  const a=s.trip,C=sim.captains, r=s.run, E=sim.economy;
  state(sim,map,T);
  // 道の 上の 位置（p＝点の 番号・小数）
  sim.at = (r, p) => {
    const pts = map.roads[r].pts, i = Math.max(0, Math.min(pts.length - 2, Math.floor(p))), f = Math.max(0, Math.min(1, p - i));
    return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f];
  };
  const co=cooperation(sim,map,T,setup,stops);
  raids(sim,T);
  const epos = e => { [e.x, e.y] = sim.at(e.r, e.p); };

  // ── 掘る ──
  sim.vein = (kx, ky) => {
    let best = null, bd = T.mineReach;
    for (const v of veins) { const d = Math.hypot(v.x - kx, v.y - ky); if (d < bd) { bd = d; best = v; } }
    return best;
  };
  sim.mine = (kx, ky) => {
    if (s.phase || s.mineCd > 0) return null;
    const v = sim.vein(kx, ky); if (!v) return null;
    if(v.node<2)s.first.found|=1<<v.node;
    s.mineCd = T.mineCd * (a.hero===2 ? T.minerBoost : 1)/(1+E.bonus(3)*.4); v.hits++;
    // 枯渇後も時間をかけて手で端材を拾える。採掘機だけで再生産するにはLv.5が必要。
    const scrap=v.res<2 && !r.stock[v.node];
    const pop = v.hits % (T.mineHits*(scrap?T.scrapHits:1))===0 && s.piles[v.node]<T.pileMax;
    if (pop) {
      const amount=(v.res<2&&!scrap&&a.hero===2?2:1)*(sim.farm.active(GREEN)?2:1);
      const n=Math.min(amount,T.pileMax-s.piles[v.node],v.res<2&&!scrap?r.stock[v.node]:amount);
      if(v.res<2&&!scrap) r.stock[v.node]-=n;
      s.piles[v.node]+=n;
    }
    s.ev.push({ k: pop ? 'pop' : 'hit', x: v.x, y: v.y, res: v.res });
    return v;
  };

  // ── ビーバー（ctx.bx・by＝ついて 歩いて いる ときの 位置） ──
  const walk = (o, x, y, sp, dt) => {
    const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy), step = sp * dt;
    if (d > 1e-3) o.f = Math.atan2(dx, dy);
    if (d <= step) { o.x = x; o.y = y; return true; }
    o.x += dx / d * step; o.y += dy / d * step; return false;
  };
  const fullest = () => { let k = -1; s.piles.forEach((n, i) => { if (n > 0 && (k < 0 || n > s.piles[k])) k = i; }); return k; };
  function beaver(dt, ctx) {
    if(!r.pets.includes(0))return;
    const b=s.bv, speed=T.beaverSpeed*E.speed()*(1+.25*E.bonus(4)+.1*E.beaverRank())*(E.beaverRank()===T.rankMax?1.65:1);
    if (b.st === 0) { b.x = ctx.bx; b.y = ctx.by; const k = fullest(); if (k >= 0) { b.st = 1; b.node = k; } return; }
    if (b.st === 1) {
      const n = resNodes[b.node];
      if (!walk(b, n.x, n.y, speed, dt)) return;
      const take = Math.min(E.capacity(), s.piles[b.node]);
      if (!take) { b.st = 3; return; }
      s.piles[b.node] -= take; b.carry = take; b.res = RES.indexOf(n.res); b.i = map.roads[roadOfNode[b.node]].pts.length - 1; b.st = 2;
      return;
    }
    if (b.st === 2) {
      const r = roadOfNode[b.node], pts = map.roads[r].pts;
      if (walk(b, pts[b.i][0], pts[b.i][1], speed, dt) && --b.i < stops[r]) {
        E.unload(b.res,b.carry,resNodes[b.node]); b.carry=0; b.st=3;
      }
      return;
    }
    const k = fullest(); if (k >= 0) { b.st = 1; b.node = k; return; }
    walk(b, ctx.kx, ctx.ky, speed * 1.25, dt);
    if (Math.hypot(ctx.kx - b.x, ctx.ky - b.y) < 1.6) b.st = 0;
  }

  const speed = e => T.enemySpeed * (e.slow>0?.55:1) * C.speed(e) * C.scale(e) * (e.kind === BOSS ? T.bossSpeed * (e.hp<=e.max*T.bossRage?T.rageSpeed:1) :
    e.kind === RUNNER ? T.runnerSpeed : e.kind === ARMOR ? T.armorSpeed : 1);

  function advanceWave(dt) {
    // 直前の隊が出きるまでは次の隊で上書きしない。巨人戦の間は次の地域を待たせる。
    if (s.left >= 0 && s.wave < waves.length) {
      const blocked=!co.drill && s.left<=T.raidLead+dt && (s.queue||s.enemies.length) && !sim.raids.ready();
      s.left = Math.max(blocked?T.raidLead:0, s.left - dt);
      if (!s.left && !s.queue) {
        const w = waves[s.wave++];
        s.queue = w.units.length;
        s.gap = 0;
        co.begin(w);
        s.ev.push({ k: 'wave', n: s.wave });
      }
    }
    if (!s.queue || (s.gap -= dt) > 0 || s.enemies.length >= T.enemyMax) return;
    const w = waves[s.wave - 1], index=w.units.length-s.queue;
    const kind=w.units[index], r=sim.raids.road(w,index);
    if (!C.available(kind)) {s.gap=.2;return;}
    s.queue--;
    const reinforcements = w.units.length - s.queue === w.split;
    s.gap = s.queue ? (reinforcements ? T.reserveGap : w.gap) : 0;
    if(s.queue===w.units.length-1 && (w.chase||w.firstGap))s.gap=w.chase||w.firstGap;
    const base = T.enemyHp + T.enemyHpAdd * (s.wave - 1) + w.area;
    const hp = toyOf[kind] ? T.leaders[toyOf[kind].stats][0]+w.area : kind === BOSS ? T.bossHp[w.area] : kind === ARMOR ? base * T.armorHp : base;
    const e = { id: s.id++, r, kind, freeze: 0, p: map.roads[r].pts.length - 1, hp, max: hp, x: 0, y: 0 };
    if(co.drill && s.wave===1)e.p=Math.min(e.p,co.start);
    C.attach(e);co.intro(e); formation.assign(e,index,w.area); epos(e); s.enemies.push(e);
  }

  // ── 毎こま（こびと役の 端末） ──
  sim.step = (dt, ctx) => {
    s.shots.length = 0;
    if (s.phase) return;
    s.t += dt; s.mineCd -= dt;
    sim.arsenal.expire();
    E.tick(dt,ctx); sim.industry.tick(dt);
    advanceWave(dt); C.tick(dt,ctx); co.delayDen?.(); sim.farm.tick(dt);
    // 敵：道を ホームへ
    for (const e of s.enemies) {
      if (e.hp <= 0) continue;
      if(e.slow>0)e.slow=Math.max(0,e.slow-dt);
      if (e.freeze > 0) { e.freeze = Math.max(0,e.freeze-dt); continue; }
      formation.step(e,speed(e),dt,ctx);
      const j = e.leap>0?-1:s.traps.findIndex(t => Math.hypot(t.x-e.x,t.y-e.y) < T.trapRadius);
      if (j >= 0) {
        sim.arsenal.trigger(s.traps.splice(j,1)[0],e);
      }
      if (e.p <= stops[e.r]) { e.arrived=true; e.hp = 0; s.hp = e.kind === BOSS ? 0 : Math.max(0, s.hp - 1); s.ev.push({ k: 'hurt', x: e.x, y: e.y }); }
    }
    sim.arsenal.tick(dt,ctx);
    sim.farm.finish(); C.finish(); sim.trip.tick(dt,ctx);
    for (const e of s.enemies) if (e.kind === BOSS && e.hp <= 0 && s.hp) {
      s.cores++; sim.trip.clear(); s.ev.push({k:'core',r:e.r});
    }
    // 罠・落雷・巻き込みでも同じ瞬間に一度だけ。拠点への到着は撃破に含めない。
    for(const e of s.enemies)if(e.hp<=0){
      if(!e.arrived)s.ev.push({k:'die',id:e.id,x:e.x,y:e.y,kind:e.kind});
      E.loot(e);
    }
    s.enemies = s.enemies.filter(e => e.hp > 0);
    E.danger();
    beaver(dt, ctx);
    if (s.hp <= 0) { s.phase = 1; s.ev.push({ k: 'lose' }); }
    else if(co.drill && s.t>=co.duration-1e-8) {
      s.t=co.duration;s.phase=2;s.ev.push({k:'win'});
    } else if (s.wave && !s.queue && !s.enemies.length) {
      const w = waves[s.wave - 1];
      if (!co.drill && s.wave === waves.length) { s.phase = 2; s.ev.push({ k: 'win' }); }
      else if (s.left < 0) s.left = T.areaBreak;
      else co.clear(w);
    }
  };

  // ── 写し（神さま役の 端末）：届く までの 間を なめらかに ──
  sim.mirror = dt => {
    s.shots.length = 0;
    if (s.phase) return;
    const tell=s.farm.big?.toys[0]?.tell;
    if(tell)tell.left=Math.max(0,tell.left-dt);
    a.opening=Math.max(0,a.opening-dt);
    if (a.warning) a.warning.left=Math.max(0,a.warning.left-dt);
    s.t += dt; if (s.left > 0) s.left = Math.max(0, s.left - dt);
    for (const e of s.enemies) {
      if(e.cap){
        const c=e.cap;
        c.weak=Math.max(0,c.weak-dt);c.tap=Math.max(0,c.tap-dt);
        if(!c.broken&&!c.weak&&!e.freeze)c.time=Math.max(0,c.time-dt);
        c.active=Math.max(0,c.active-dt);
      }
      // 道に沿う通常移動はそのまま進める。補間するのは受信時のずれだけ。
      // 常に先頭を追いかける方式だと、磁石で機関車を引いた瞬間に遅れが重なる。
      const travel=e.freeze>0?0:speed(e)*dt;
      e.p+=(e.tp-e.p)*Math.min(1,dt*6)-travel;
      e.tp-=travel;
      epos(e);
    }
    for(const t of s.turrets)t.flash=Math.max(0,t.flash-dt);
    for(const key of ['lock','miracle','wind','move','shield'])r[key]=Math.max(0,r[key]-dt);
    if(r.request && (r.request.left-=dt)<=0)r.request=null;
    const b = s.bv; if (b.st) { const k = Math.min(1, dt * 8); b.x += (b.tx - b.x) * k; b.y += (b.ty - b.y) * k; }
  };

  return sim;
}
