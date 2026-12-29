import {royalId,zones} from './royals.js';
// 1回の攻略で共有する選択、成長、建物、巨人戦。判定はこびと側だけが進める。
import {RABBIT} from './data/farm.js';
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
    grace:0, ice:0, opening:0,
    rigs:[], warning:null, cooldown:0, bolt:null, impact:null, serial:0
  };
  const A = sim.trip = {};
  // こびとにHPはない。予告を避け損ねると短時間だけ足と採取が鈍る。
  A.speed = () => T.speed * (1+(a.hero===1?T.runnerBoost:0)+a.ranks[1]*T.strideBonus+
    (sim.farm.active(RABBIT)?.35:0)) * sim.economy.speed() * (1+.2*sim.economy.bonus(0)) * (a.ice ? T.iceFactor : 1);
  A.hinder=(p,seconds)=>{
    if(a.grace||sim.economy.guard(p)||sim.industry.aura(4,p))return;
    a.ice=seconds/(1+(a.hero===0?.3:0)+a.ranks[0]*.4);
    s.mineCd=Math.max(s.mineCd,a.ice*.55);
    a.grace=a.ice+T.invincible;
  };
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
      a.warning=null; a.cooldown=T.strikeGap; a.opening=T.openingTime;
    }
  };
  A.clear = () => {
    a.warning=null; a.cooldown=0; a.opening=0;

  };
  A.tick = (dt,{kx:x,ky:y}) => {
    for (const key of ['grace','ice','cooldown','opening']) a[key]=Math.max(0,a[key]-dt);
    if(a.ice && sim.industry.aura(4,{x,y}))a.ice=0;
    const boss=s.enemies.find(e=>e.kind===2 && e.hp>0);
    if (!boss || boss.freeze>0) { a.warning=null; return; }
    const biome=regions[boss.r-sim.enemyRoad];
    if (!a.warning) {
      if (a.grace || a.cooldown || dist(boss,x,y)>T.strikeReach) return;
      const duration=biome==='ruins'?T.ruinsWait:T.strikeWait;
      const rage=boss.hp<=boss.max*T.bossRage;
      a.warning={x,y,form:royalId(biome)+(rage?4:0),r:(biome==='jungle'?T.jungleRadius:T.strikeRadius)+(rage?T.rageReach:0),left:duration,duration};
      return;
    }
    const w=a.warning;
    if ((w.left-=dt)>0) return;
    a.impact={x:w.x,y:w.y,r:w.r,form:w.form,id:++a.serial}; a.warning=null; a.cooldown=T.strikeGap;
    const parts=zones(w), caught=(x,y)=>parts.some(o=>dist(o,x,y)<=o.r);
    for(const t of s.turrets)if(t.type>0&&!t.broken&&caught(t.x,t.y))t.broken=T.breakTime;
    if(caught(x,y))A.hinder({x,y},biome==='ice'?T.iceTime:biome==='lava'?T.lavaDelay:1);
    else a.opening=T.openingTime;
  };
}
