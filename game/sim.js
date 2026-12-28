// 世界の しくみ（計算だけ・three なし）：掘る・ビーバーが 運ぶ・砲台・敵の 波・ホームの 体力
// 動かすのは こびと役の 端末（sim.step）。神さま役は 写し（sim.load で 受けて sim.mirror で なめらかに）
// 位置は「マスの 数字」。相手に 送るのは 数字だけ（sim.snap）
import { TILE, walkable, rnd32 } from './mapgen.js';

import { deal,toyOf } from './data/captains.js';
import { captains } from './captains.js';
import { adventure } from './adventure.js';

export const RES = ['wood', 'iron', 'gold', 'crystal'];
export const PHASE = ['play', 'lose', 'win'];
const R10 = v => Math.round(v * 10);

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
    cores: 0, guard: null, traps: [], deposits: [0,0], mineCd: 0, id: 1, shots: [], ev: [],
  };
  const regions = map.nodes.filter(n=>n.kind === 'boss').map(n=>n.biome);
  const waves = rollWaves(map.seed, regions.length, T);
  const sim = { s, waves, regions, veins, resNodes, home, enemyRoad };

  adventure(sim,map,T,setup);
  captains(sim,map,T);
  const a=s.trip,C=sim.captains;
  // 道の 上の 位置（p＝点の 番号・小数）
  sim.at = (r, p) => {
    const pts = map.roads[r].pts, i = Math.max(0, Math.min(pts.length - 2, Math.floor(p))), f = Math.max(0, Math.min(1, p - i));
    return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f];
  };
  const epos = e => { [e.x, e.y] = sim.at(e.r, e.p); };

  // ── 掘る ──
  sim.vein = (kx, ky) => {
    let best = null, bd = T.mineReach;
    for (const v of veins) { const d = Math.hypot(v.x - kx, v.y - ky); if (d < bd) { bd = d; best = v; } }
    return best;
  };
  sim.mine = (kx, ky) => {
    if (s.phase || a.down || s.mineCd > 0) return null;
    const v = sim.vein(kx, ky); if (!v) return null;
    s.mineCd = T.mineCd * (a.hero===2 ? T.minerBoost : 1); v.hits++;
    const pop = v.hits % T.mineHits === 0;
    if (pop && s.piles[v.node] < T.pileMax) s.piles[v.node]++;
    s.ev.push({ k: pop ? 'pop' : 'hit', x: v.x, y: v.y, res: v.res });
    return v;
  };

  // ── 砲台を 建てる（'' ＝ 建てられる・ほかは わけの 名前＝言葉の 表） ──
  sim.order = (x,y) => {
    if (!s.phase) s.guard = s.guard ? null : { x,y,cd:0,a:0 };
  };
  const inBolt = (x,y,e) => Math.hypot(e.x-x,e.y-y) <= T.boltRadius;
  sim.canBuild = (x, y, card = 0) => {
    if (s.phase) return 'bEnd';
    if (!(Number.isFinite(x) && Number.isFinite(y)) || !walkable(map, Math.round(x), Math.round(y))) return 'bSea';
    const check = sim.trip.check(x,y,card);
    if (check || card===1 || card===5) return check;
    const tl = map.tile[Math.round(y) * map.W + Math.round(x)];
    if (card === 3) {
      if (s.res[0] < T.boltCost) return 'bWoodBolt';
      return s.enemies.some(e => inBolt(x,y,e)) ? '' : 'missed';
    }
    if (card === 2) {
      if (s.res[0] < T.trapCost) return 'bWoodTrap';
      if (tl !== TILE.road || !map.roads.slice(enemyRoad,enemyRoad+4).some(r =>
        r.pts.some(([a,b]) => Math.hypot(x-a,y-b) < T.trapRadius))) return 'bRoad';
      if (s.traps.length >= T.trapMax) return 'bTrapMax';
    } else if (card !== 0 && card !== 4) return 'unavailable';
    if (tl === TILE.plaza || tl === TILE.site) return 'bSite';
    if (!card && s.turrets.length >= T.turretMax) return 'bMax';
    for (const t of [...s.turrets,...s.traps,...a.lamps]) if (Math.hypot(t.x - x, t.y - y) < T.turretGap) return 'bNear';
    for (const b of map.blocks) if (Math.hypot(b.x - x, b.y - y) < b.r + .4) return 'bNear';
    if (!card && s.res[1] < T.turretCost) return 'bCost';
    return '';
  };
  sim.build = (x, y, card = 0) => {
    x = R10(x) / 10; y = R10(y) / 10;
    const why = sim.canBuild(x, y, card); if (why) return why;
    if ([1,4,5].includes(card)) { sim.trip.build(x,y,card); return ''; }
    if (card === 2) {
      s.res[0] -= T.trapCost; s.traps.push({x,y}); return '';
    }
    if (card === 3) {
      s.res[0] -= T.boltCost;
      for (const e of s.enemies) if (inBolt(x,y,e)) {
        e.freeze = T.stun; e.hp -= T.boltDmg;
      }
      sim.trip.lightning(x,y);
      return '';
    }
    s.res[1] -= T.turretCost; s.turrets.push({ x, y, cd: .4, a: 0 });
    s.ev.push({ k: 'build', x, y });
    return '';
  };

  const target = t => {   // 届く 敵の うち、いちばん ホームに 近い もの
    let best = null;
    for (const e of s.enemies) if (e.hp > 0 && Math.hypot(e.x - t.x, e.y - t.y) <= T.turretRange + (t.up ? T.upgradeRange : 0) && (!best || e.p < best.p)) best = e;
    return best;
  };
  const turrets = (dt, real) => {
    for (const t of s.guard ? [...s.turrets,s.guard] : s.turrets) {
      if(t.jam>0) continue;
      t.cd -= t.ink ? dt*.5 : dt; const e = target(t); if (!e) continue;
      t.a = Math.atan2(e.x - t.x, e.y - t.y);
      if (t.cd > 0) continue;
      t.cd = t === s.guard ? T.guardCd * (a.buddy===1 ? T.buddyCd : 1) : T.turretCd; s.shots.push({ x: t.x, y: t.y, ex: e.x, ey: e.y });
      if (real) { e.hp -= C.damage(e,t,T.turretDmg + (t.up ? T.upgradeDamage : 0)); if (e.hp <= 0) s.ev.push({ k: 'die', x: e.x, y: e.y }); }
    }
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
    const b = s.bv;
    if (b.st === 0) { b.x = ctx.bx; b.y = ctx.by; const k = fullest(); if (k >= 0) { b.st = 1; b.node = k; } return; }
    if (b.st === 1) {
      const n = resNodes[b.node];
      if (!walk(b, n.x, n.y, T.beaverSpeed, dt)) return;
      const take = Math.min(T.carry + (a.buddy===0 ? T.buddyCarry : 0) + a.ranks[2], s.piles[b.node]);
      if (!take) { b.st = 3; return; }
      s.piles[b.node] -= take; b.carry = take; b.res = RES.indexOf(n.res); b.i = map.roads[roadOfNode[b.node]].pts.length - 1; b.st = 2;
      return;
    }
    if (b.st === 2) {
      const r = roadOfNode[b.node], pts = map.roads[r].pts;
      if (walk(b, pts[b.i][0], pts[b.i][1], T.beaverSpeed, dt) && --b.i < stops[r]) {
        s.res[b.res] += b.carry; if (b.res < 2) s.deposits[b.res] += b.carry; s.ev.push({ k: 'dep', x: b.x, y: b.y, res: b.res, n: b.carry }); b.carry = 0; b.st = 3;
      }
      return;
    }
    const k = fullest(); if (k >= 0) { b.st = 1; b.node = k; return; }
    walk(b, ctx.kx, ctx.ky, T.beaverSpeed * 1.25, dt);
    if (Math.hypot(ctx.kx - b.x, ctx.ky - b.y) < 1.6) b.st = 0;
  }

  const speed = e => T.enemySpeed * C.speed(e) * C.scale(e) * (e.kind === BOSS ? T.bossSpeed * (e.hp<=e.max*T.bossRage?T.rageSpeed:1) :
    e.kind === RUNNER ? T.runnerSpeed : e.kind === ARMOR ? T.armorSpeed : 1);

  function advanceWave(dt) {
    // 直前の隊が出きるまでは次の隊で上書きしない。巨人戦の間は次の地域を待たせる。
    if (s.left >= 0 && s.wave < waves.length) {
      s.left = Math.max(0, s.left - dt);
      if (!s.left && !s.queue) {
        const w = waves[s.wave++];
        s.queue = w.units.length;
        s.gap = 0;
        s.left = w.boss ? -1 : Math.max(1, T.waveGap - T.waveDrop * w.area);
        s.ev.push({ k: 'wave', n: s.wave });
      }
    }
    if (!s.queue || (s.gap -= dt) > 0 || s.enemies.length >= T.enemyMax) return;
    const w = waves[s.wave - 1], r = enemyRoad + a.route[w.area];
    const kind = w.units[w.units.length - s.queue];
    if (!C.available(kind)) {s.gap=.2;return;}
    s.queue--;
    const reinforcements = w.units.length - s.queue === w.split;
    s.gap = s.queue ? (reinforcements ? T.reserveGap : w.gap) : 0;
    const base = T.enemyHp + T.enemyHpAdd * (s.wave - 1) + w.area;
    const hp = toyOf[kind] ? T.leaders[toyOf[kind].stats][0]+w.area : kind === BOSS ? T.bossHp + w.area * T.bossGrowth : kind === ARMOR ? base * T.armorHp : base;
    const e = { id: s.id++, r, kind, freeze: 0, p: map.roads[r].pts.length - 1, hp, max: hp, x: 0, y: 0 };
    C.attach(e); epos(e); s.enemies.push(e);
  }

  // ── 毎こま（こびと役の 端末） ──
  sim.step = (dt, ctx) => {
    s.shots.length = 0;
    if (s.phase) return;
    s.t += dt; s.mineCd -= dt;
    advanceWave(dt); C.tick(dt,ctx);
    // 敵：道を ホームへ
    for (const e of s.enemies) {
      if (e.hp <= 0) continue;
      if (e.freeze > 0) { e.freeze = Math.max(0,e.freeze-dt); continue; }
      e.p -= speed(e)*dt; epos(e);
      const j = s.traps.findIndex(t => Math.hypot(t.x-e.x,t.y-e.y) < T.trapRadius);
      if (j >= 0) {
        s.traps.splice(j,1); C.spring(e); e.p = Math.min(map.roads[e.r].pts.length-1,e.p+T.trapPush); epos(e);
      }
      if (e.p <= stops[e.r]) { e.arrived=true; e.hp = 0; s.hp = e.kind === BOSS ? 0 : Math.max(0, s.hp - 1); s.ev.push({ k: 'hurt', x: e.x, y: e.y }); }
    }
    turrets(dt, true);
    C.finish(); sim.trip.tick(dt,ctx);
    for (const e of s.enemies) if (e.kind === BOSS && e.hp <= 0 && s.hp) {
      s.cores++; sim.trip.clear(); s.ev.push({k:'core',r:e.r});
    }
    s.enemies = s.enemies.filter(e => e.hp > 0);
    beaver(dt, ctx);
    if (s.hp <= 0) { s.phase = 1; s.ev.push({ k: 'lose' }); }
    else if (s.wave && !s.queue && !s.enemies.length) {
      const w = waves[s.wave - 1];
      if (s.wave === waves.length) { s.phase = 2; s.ev.push({ k: 'win' }); }
      else if (s.left < 0) s.left = T.areaBreak;
      else if (!w.boss) s.left = Math.min(s.left, Math.max(0, T.regroup - w.area * T.regroupDrop));
    }
  };

  // ── 写し（神さま役の 端末）：届く までの 間を なめらかに ──
  sim.mirror = dt => {
    s.shots.length = 0;
    if (s.phase) return;
    if (a.warning) a.warning.left=Math.max(0,a.warning.left-dt);
    s.t += dt; if (s.left > 0) s.left = Math.max(0, s.left - dt);
    for (const e of s.enemies) { e.p += (e.tp - e.p) * Math.min(1, dt * 6); if (e.freeze <= 0) e.tp -= speed(e)*dt; epos(e); }
    turrets(dt, false);
    const b = s.bv; if (b.st) { const k = Math.min(1, dt * 8); b.x += (b.tx - b.x) * k; b.y += (b.ty - b.y) * k; }
  };

  // ── 相手に 送る 形（数字だけ）と 受ける 側 ──
  sim.snap = () => ({
    k: 'st', c:C.snap(), v:sim.trip.snap(), a: [R10(s.t), s.phase, s.hp, s.wave, R10(s.left), ...s.res, s.cores, ...s.deposits],
    q: [s.queue, R10(Math.max(0, s.gap))],
    g: s.guard ? [R10(s.guard.x),R10(s.guard.y)] : [],
    tr: s.traps.flatMap(t => [R10(t.x),R10(t.y)]),
    e: s.enemies.flatMap(e => [e.id, e.r, R10(e.p), e.hp, e.max, e.kind, R10(e.freeze)]),
    tw: s.turrets.flatMap(t => [R10(t.x), R10(t.y)]),
    p: s.piles, b: [s.bv.st, R10(s.bv.x), R10(s.bv.y), s.bv.carry, s.bv.res, Math.round(s.bv.f * 100)],
  });
  sim.load = m => {
    const A = m.a, E = m.e, W = m.tw, B = m.b, int = v => Number.isFinite(v);
    if (![A, E, W, m.p, B, m.g, m.tr].every(Array.isArray) || A.length !== 12 || B.length !== 6 || E.length % 7 || W.length % 2 || m.tr.length % 2 || m.tr.length > 2*T.trapMax || ![0,2].includes(m.g.length) || ![...A, ...E, ...W, ...m.p, ...B, ...m.g, ...m.tr].every(int)) return false;
    // q は現在の中隊の残数と次の1体までの秒数×10。隊列自体は再送不要。
    const wave = A[3], q = m.q;
    if (!Number.isInteger(wave) || wave < 0 || wave > waves.length ||
        !Array.isArray(q) || q.length !== 2 || !Number.isInteger(q[0]) || q[0] < 0 ||
        q[0] > (waves[wave - 1]?.units.length ?? 0) || !int(q[1]) || q[1] < 0) return false;
    if (W.length>T.turretMax*2 || E.length>T.enemyMax*7 || m.p.length!==resNodes.length) return false;
    for (let i=0;i<E.length;i+=7) if (!Number.isInteger(E[i+1]) || !map.roads[E[i+1]]) return false;
    if (!Number.isInteger(A[9]) || A[9]<0 || A[9]>4 || !C.valid(m.c,E,W.length/2+(m.g.length?1:0))) return false;
    if (!sim.trip.load(m.v,W.length/2)) return false;
    const was = s.phase;
    s.queue = q[0]; s.gap = q[1] / 10;
    s.cores = A[9]; s.deposits = A.slice(10);
    s.guard = m.g.length ? {x:m.g[0]/10,y:m.g[1]/10,a:s.guard?.a || 0,cd:s.guard?.cd || 0} : null;
    s.traps = Array.from({length:m.tr.length/2},(_,i)=>({x:m.tr[2*i]/10,y:m.tr[2*i+1]/10}));
    s.t = A[0] / 10; s.phase = A[1] | 0; s.hp = A[2]; s.wave = A[3]; s.left = A[4] / 10; s.res = A.slice(5, 9);
    const old = new Map(s.enemies.map(e => [e.id, e])); s.enemies = [];
    for (let i = 0; i + 6 < E.length && s.enemies.length < T.enemyMax; i += 7) {
      if (!map.roads[E[i + 1]]) continue;
      const e = old.get(E[i]) || { id: E[i], r: E[i + 1], p: E[i + 2] / 10, x: 0, y: 0 };
      e.kind = E[i+5]; e.freeze = E[i+6]/10; e.tp = E[i + 2] / 10; e.hp = E[i + 3]; e.max = E[i + 4]; if (Math.abs(e.tp - e.p) > .65) e.p = e.tp;
      epos(e); s.enemies.push(e);
    }
    const n = Math.min(T.turretMax, W.length >> 1);
    if (n > s.turrets.length) s.ev.push({ k: 'build', x: W[n * 2 - 2] / 10, y: W[n * 2 - 1] / 10 });
    s.turrets = Array.from({ length: n }, (_, i) => s.turrets[i] || { x: W[i * 2] / 10, y: W[i * 2 + 1] / 10, cd: .3, a: 0 });
    s.turrets.forEach((t,i)=>{t.up=m.v[3].includes(i);});
    C.load(m.c);
    s.piles = resNodes.map((_, i) => m.p[i] | 0);
    const b = s.bv, far = Math.hypot(B[1] / 10 - b.x, B[2] / 10 - b.y) > 5 || !b.st;
    b.st = B[0] | 0; b.tx = B[1] / 10; b.ty = B[2] / 10; b.carry = B[3] | 0; b.res = B[4] | 0; b.f = B[5] / 100; if (far) { b.x = b.tx; b.y = b.ty; }
    if (s.phase && !was) s.ev.push({ k: PHASE[s.phase] });
    return true;
  };
  return sim;
}
