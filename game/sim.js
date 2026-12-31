import {fieldLife} from './fieldLife.js';
// 世界の しくみ（計算だけ・three なし）：掘る・ビーバーが 運ぶ・砲台・敵の 波・ホームの 体力
// 動かすのは こびと役の 端末（sim.step）。神さま役は 写し（sim.load で 受けて sim.mirror で なめらかに）
// 位置は「マスの 数字」。相手に 送るのは 数字だけ（sim.snap）
import { raids,pressure } from './raids.js';
import {arenaMoves,glide} from './royalMoves.js';
import {strongholds} from './stronghold.js';
import { cooperation } from './coop.js';
import {roaming} from './roam.js';
import {encounters} from './encounters.js';
import {rollWaves} from './waves.js';

import { toyOf } from './data/captains.js';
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
  const waves = rollWaves(map.seed,T);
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
  raids(sim,T,map);
  arenaMoves(sim,map,T);
  strongholds(sim,map,T);
  const field=roaming(sim,map,T,stops);
  encounters(sim,map,T);
  fieldLife(sim,map,T);
  const epos = e => { [e.x, e.y] = sim.at(e.r, e.p); };

  // ── 掘る ──
  sim.vein = (kx, ky) => {
    let best = null, bd = T.mineReach;
    for(const v of veins){
      const x=v.x-kx,y=v.y-ky;
      if(Math.abs(x)>=bd||Math.abs(y)>=bd)continue;
      const d=Math.hypot(x,y);
      if(d<bd){bd=d;best=v;}
    }
    return best;
  };
  sim.mine = (kx, ky, moving=false) => {
    if (s.phase || s.mineCd > 0) return null;
    const v = sim.vein(kx, ky); if (!v) return null;
    if(v.node<2)s.first.found|=1<<v.node;
    s.mineCd = T.mineCd / sim.gadgets.mine({x:kx,y:ky},moving) * (a.hero===2 ? T.minerBoost : 1)/(1+E.bonus(3)*.4); v.hits++;
    // 枯渇後も時間をかけて手で端材を拾える。採掘機だけで再生産するにはLv.5が必要。
    const scrap=v.res<2 && !r.stock[v.node];
    const pop = v.hits % (T.mineHits*(scrap?T.scrapHits:1))===0 && s.piles[v.node]<T.pileMax;
    if (pop) {
      const amount=(v.res<2&&!scrap&&a.hero===2?2:1)*(sim.farm.active(GREEN)?2:1);
      const n=Math.min(amount,T.pileMax-s.piles[v.node],v.res<2&&!scrap?r.stock[v.node]:amount);
      if(v.res<2&&!scrap) r.stock[v.node]-=n;
      s.piles[v.node]+=n;
      if(n){sim.life.mail.mined(v);sim.gadgets.mined({x:kx,y:ky});}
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
    const b=s.bv, speed=T.beaverSpeed*sim.gadgets.house(b)*E.speed()*(1+.25*E.bonus(4)+.1*E.beaverRank())*(E.beaverRank()===T.rankMax?1.65:1);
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

  const speed = e => T.enemySpeed * (e.slow>0?.55:1) * C.speed(e) * C.scale(e) *
    (e.kind===RUNNER?T.runnerSpeed:e.kind===ARMOR?T.armorSpeed:1);

  function advanceWave(dt) {
    // ボスと戦っていても、隊が道に残っていても、次の襲撃の時計は止めない。
    if(!co.drill&&s.wave===waves.length&&!s.queue){
      s.wave-=32;s.relay.clear=s.wave;
    }
    if(s.left>=0&&s.wave<waves.length){
      s.left=Math.max(0,s.left-dt);
      if(!s.left&&!s.queue){
        const w=waves[s.wave++];
        s.queue=w.units.length;s.gap=0;
        sim.raids.begin(w);
        co.begin(w);sim.events.begin(w);
        s.ev.push({k:'wave',n:s.wave});
      }
    }
    if (!s.queue || (s.gap -= dt) > 0 || s.enemies.length >= T.enemyMax) return;
    const w = waves[s.wave - 1], index=w.units.length-s.queue;
    const kind=w.units[index], r=sim.raids.road(w,index);
    if(!co.drill&&sim.trip.cleared(r-enemyRoad)){s.queue--;s.gap=0;return;}
    if (!C.available(kind)) {s.gap=.2;return;}
    s.queue--;
    const reinforcements = w.units.length - s.queue === w.split;
    s.gap = s.queue ? (reinforcements ? T.reserveGap : w.gap) : 0;
    if(s.queue&&w.burst&&!w.chase&&!reinforcements&&index>=w.burst)s.gap*=.62;
    if(s.queue===w.units.length-1 && (w.chase||w.firstGap))s.gap=w.chase||w.firstGap;
    const tier=co.drill?w.area:pressure(T,s.t);
    const overtime=co.drill?0:Math.max(0,Math.floor((s.t-T.pressureAt.at(-1))/T.overTime));
    const extra=tier+overtime*4;
    const base=T.enemyHp+T.enemyHpAdd*(s.wave-1)+extra;
    const hp=toyOf[kind]?T.leaders[toyOf[kind].stats][0]+extra:kind===ARMOR?base*T.armorHp:base;
    const e = { id: s.id++, r, kind, freeze: 0, p: map.roads[r].pts.length - 1, hp, max: hp, x: 0, y: 0 };
    if(co.drill && s.wave===1)e.p=Math.min(e.p,co.start);
    C.attach(e);co.intro(e); formation.assign(e,index,w.area); epos(e); field.assign(e,w,index); s.enemies.push(e);
  }

  // ── 毎こま（こびと役の 端末） ──
  sim.step = (dt, ctx) => {
    s.shots.length = 0;
    if (s.phase) return;
    s.t += dt; s.mineCd -= dt;
    sim.arsenal.expire(dt);
    E.tick(dt,ctx); sim.industry.tick(dt);
    sim.posts.approach(ctx.kx,ctx.ky);
    sim.events.prepare();advanceWave(dt); C.tick(dt,ctx); co.delayDen?.(); sim.farm.tick(dt);
    const pilot={x:ctx.kx,y:ctx.ky};
    sim.events.tick(dt,pilot);sim.life.tick(dt,pilot);
    for (const e of s.enemies) {
      if (e.hp <= 0) continue;
      if(e.tug){
        const {from,left}=e.tug,n=Math.min(dt*1.65,left);
        if(from.hp>0)field.pull(e,from,n);
        if((e.tug.left-=n)<=0||from.hp<=0)e.tug=null;
      }
      if(e.slow>0)e.slow=Math.max(0,e.slow-dt);
      if (e.freeze > 0) { e.freeze = Math.max(0,e.freeze-dt); continue; }
      if(e.kind!==BOSS&&!sim.life.surge.lock(e)){
        const gait=e.cap?1:sim.platoon.behavior(e,dt,pilot);
        if(e.hp<=0)continue;
        const v=speed(e)*sim.events.pace(e)*gait;
        if(gait&&e.field)field.step(e,e.dig?T.molePace:Math.min(4.2,Math.min(3.3,v*1.17)*sim.life.surge.pace(e)),dt,pilot);
        else if(gait)formation.step(e,v,dt);
      }
      if(e.air>0)continue;
      const j = e.leap>0||!s.traps.length?-1:s.traps.findIndex(t => !t.pilot && Math.hypot(t.x-e.x,t.y-e.y) < T.trapRadius);
      if (j >= 0) {
        sim.arsenal.trigger(s.traps.splice(j,1)[0],e);
      }
      if (e.kind!==BOSS && e.p <= stops[e.r]) { e.arrived=true; e.hp = 0; s.hp = Math.max(0, s.hp - 1); s.ev.push({ k: 'hurt', x: e.x, y: e.y }); }
    }
    sim.arsenal.tick(dt,ctx);
    sim.trip.tick(dt,ctx);sim.gadgets.finish();sim.life.finish();sim.farm.finish();sim.life.mail.stars();C.finish();
    // 同時撃破時は先に地域を攻略済みにし、報酬の順番も変えない。
    // 撃破のないフレームでは配列を作り直さない。
    let deaths=false;
    for(const e of s.enemies)if(e.hp<=0){
      deaths=true;
      if(e.kind===BOSS&&s.hp)sim.posts.defeat(e);
    }
    if(deaths){
      for(const e of s.enemies)if(e.hp<=0){
        if(!e.arrived)s.ev.push({k:'die',id:e.id,x:e.x,y:e.y,kind:e.kind});
        sim.events.finish(e);E.loot(e);
      }
      s.enemies=s.enemies.filter(e=>e.hp>0);
    }
    sim.life.surge.finish();
    E.danger();
    beaver(dt, ctx);
    if (s.hp <= 0) { s.phase = 1; s.ev.push({ k: 'lose' }); }
    else if(co.drill && s.t>=co.duration-1e-8) {
      s.t=co.duration;s.phase=2;s.ev.push({k:'win'});
    } else if(!co.drill&&s.cores===4){s.phase=2;s.ev.push({k:'win'});}
    else if(s.wave&&!s.queue)co.clear(waves[s.wave-1]);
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
      if(e.kind===BOSS){
        if(a.warning?.move)glide(e,a.warning);
        continue;
      }
      if(e.cap){
        const c=e.cap;
        c.weak=Math.max(0,c.weak-dt);c.tap=Math.max(0,c.tap-dt);
        if(!c.broken&&!c.weak&&!e.freeze)c.time=Math.max(0,c.time-dt);
        c.active=Math.max(0,c.active-dt);
      }
      // 道に沿う通常移動はそのまま進める。補間するのは受信時のずれだけ。
      // 常に先頭を追いかける方式だと、磁石で機関車を引いた瞬間に遅れが重なる。
      if(e.field){
        if(e.air>0)e.air=Math.max(0,e.air-dt);
        // 曲がり角や突進の終端を越えないよう、受信した向きに短い距離だけ補間。
        const move=Math.min(e.predict||0,dt)*e.v;
        e.predict=Math.max(0,(e.predict||0)-dt);
        if(move){e.x+=Math.sin(e.face)*move;e.y+=Math.cos(e.face)*move;}
        continue;
      }
      const travel=e.freeze>0?0:speed(e)*dt*sim.events.pace(e);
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
