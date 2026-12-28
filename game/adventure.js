// 1回の攻略で共有する選択、成長、建物、巨人戦。判定はこびと側だけが進める。
import {DEFAULT_HAND,validHand,GEAR} from './data/builds.js';



const dist = (obj,x,y) => Math.hypot(obj.x-x,obj.y-y);


export function adventure(sim, map, T, setup) {
  const {s,regions} = sim;
  const hero = setup.hero ?? 0;
  // 地域名で選んだ順序を、今回の地図上の番号に変換する。
  const route = regions.map((_,i)=>i);
  if (setup.order) route.sort((i,j)=>setup.order.indexOf(regions[i])-setup.order.indexOf(regions[j]));
  const a = s.trip = {
    hero, hand:[...(validHand(setup.hand)?setup.hand:DEFAULT_HAND)], route, ranks:GEAR.map(()=>0),
    life:T.life + (hero===0 ? 1 : 0), down:0, grace:0, ice:0, heal:0,
    rigs:[], warning:null, cooldown:0, bolt:null, impact:null, serial:0
  };
  const A = sim.trip = {};
  A.maxLife = () => T.life + (a.hero===0 ? 1 : 0) + a.ranks[0];
  A.speed = () => a.down ? 0 : T.speed * (1+(a.hero===1 ? T.runnerBoost : 0)+a.ranks[1]*T.strideBonus) * sim.economy.speed() * (1+.2*sim.economy.bonus(0)) * (a.ice ? T.iceFactor : 1);
  A.lane = () => sim.enemyRoad + a.route[Math.min(3,s.cores)];
  A.cleared = i => a.route.indexOf(i)<s.cores;
  // 開戦済みの地域は変更しない。次の地域は巨人戦の途中でも予約できる。
  A.open = () => s.wave ? sim.waves[s.wave-1].area+1 : 0;
  A.choose = i => {
    const start=A.open(), index=a.route.indexOf(i);
    if (s.phase || index<start) return false;
    a.route.splice(start,0,...a.route.splice(index,1));
    return true;
  };
  A.lightning = (x,y) => {
    a.bolt = {x,y,id:++a.serial};
    // 落雷で巨人を止めたら、振り下ろす前の攻撃もキャンセルする。
    if (a.warning && s.enemies.some(e=>e.kind===2 && e.freeze>0)) {
      a.warning=null; a.cooldown=T.strikeGap;
    }
  };
  A.clear = () => {
    a.warning=null; a.cooldown=0;

  };
  A.tick = (dt,{kx:x,ky:y}) => {
    for (const key of ['grace','ice','cooldown']) a[key]=Math.max(0,a[key]-dt);
    if (a.down) {
      a.down=Math.max(0,a.down-dt);
      if (!a.down) {
        a.life=A.maxLife(); a.grace=T.invincible;
        s.ev.push({k:'revive'});
      }
      return;
    }
    if (a.life<A.maxLife() && (dist(sim.home,x,y)<T.homeHealRange || sim.industry.aura(4,{x,y}))) {
      a.heal+=dt*(s.run.god===3?1.5:1);
      if (a.heal>=T.healTime) { a.life++; a.heal=0; }
    } else a.heal=0;
    const boss=s.enemies.find(e=>e.kind===2 && e.hp>0);
    if (!boss || boss.freeze>0) { a.warning=null; return; }
    const biome=regions[boss.r-sim.enemyRoad];
    if (!a.warning) {
      if (a.grace || a.cooldown || dist(boss,x,y)>T.strikeReach) return;
      const duration=biome==='ruins'?T.ruinsWait:T.strikeWait;
      const rage=boss.hp<=boss.max*T.bossRage;
      a.warning={x,y,r:(biome==='jungle'?T.jungleRadius:T.strikeRadius)+(rage?T.rageReach:0),left:duration,duration};
      return;
    }
    const w=a.warning;
    if ((w.left-=dt)>0) return;
    a.impact={x:w.x,y:w.y,id:++a.serial}; a.warning=null; a.cooldown=T.strikeGap;
    for (const t of s.turrets) if(t.type>0 && !t.broken && dist(w,t.x,t.y)<=w.r) t.broken=T.breakTime;
    if (dist(w,x,y)>w.r || a.grace) return;
    if(sim.economy.guard({x,y}))return;
    a.life=Math.max(0,a.life-(biome==='lava'?T.lavaDamage:1));
    a.grace=T.invincible;
    if (biome==='ice') a.ice=T.iceTime;
    if (!a.life) { a.down=T.downTime; a.ice=0; }
  };
}
