import {glide} from './royalMoves.js';
import {firstRoads} from './raids.js';
import {royalId,zones} from './royals.js';
// 1回の攻略で共有する選択、成長、建物、巨人戦。判定はこびと側だけが進める。
import {RABBIT} from './data/farm.js';
import {DEFAULT_HAND,validHand} from './data/builds.js';

const dist = (obj,x,y) => Math.hypot(obj.x-x,obj.y-y);


export function adventure(sim, map, T, setup) {
  const {s,regions} = sim;
  const hero = setup.hero ?? 0;
  const route=firstRoads(map.seed,regions,setup);
  const a = s.trip = {
    hero, hand:[...(validHand(setup.hand)?setup.hand:DEFAULT_HAND)], route,
    arena:-1,arrival:0,wounds:[null,null,null,null],
    grace:0, ice:0, opening:0,
    rigs:[], warning:null, cooldown:0, bolt:null, impact:null, serial:0
  };
  const A = sim.trip = {};
  // こびとにHPはない。予告を避け損ねると短時間だけ足と採取が鈍る。
  A.speed = () => T.speed * (1+(a.hero===1?T.runnerBoost:0)+
    (sim.farm.active(RABBIT)?.35:0)) * (1+(s.run.god===7?.2:0)+
    Math.max(s.run.wind>0?.5:0,sim.buddies.speed(),s.aides.dashEnd>s.t?s.aides.dash:0)) * (1+.2*sim.economy.bonus(0)) * (a.ice ? T.iceFactor : 1);
  A.hinder=(p,seconds)=>{
    if(a.grace||sim.economy.guard(p)||sim.industry.aura(4,p))return;
    a.ice=seconds/(1+(a.hero===0?.3:0));
    s.mineCd=Math.max(s.mineCd,a.ice*.55);
    a.grace=a.ice+T.invincible;
  };
  A.lane = () => sim.enemyRoad + (a.arena>=0?a.arena:s.first.lane);
  A.cleared = i => a.route.indexOf(i)>=0&&a.route.indexOf(i)<s.cores;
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
    for (const key of ['grace','ice','opening']) a[key]=Math.max(0,a[key]-dt);
    if(a.ice && sim.industry.aura(4,{x,y}))a.ice=0;
    const boss=s.enemies.find(e=>e.kind===2 && e.hp>0);
    a.cooldown=Math.max(0,a.cooldown-dt*(boss?.rewind>s.t?boss.clock:1));
    if (!boss || boss.freeze>0) { a.warning=null; return; }
    const biome=regions[boss.r-sim.enemyRoad];
    const pilot={x,y};
    if (!a.warning) {
      if(boss.duel)sim.duel.follow(boss,pilot,dt);
      if (a.grace || a.cooldown || dist(boss,x,y)>T.strikeReach) return;
      const duration=biome==='ruins'?T.ruinsWait:T.strikeWait;
      const rage=boss.hp<=boss.max*T.bossRage;
      a.warning={x,y,form:royalId(biome)+(rage?4:0),r:(biome==='jungle'?T.jungleRadius:T.strikeRadius)+(rage?T.rageReach:0),left:duration,duration};
      if(boss.duel)sim.duel.draw(boss,pilot,a.warning);
      return;
    }
    const w=a.warning;
    w.left-=dt*(boss.rewind>s.t?boss.clock:1);
    if(w.move)glide(boss,w);
    if(w.left>0)return;
    a.impact={x:w.x,y:w.y,r:w.r,form:w.form,id:++a.serial}; a.warning=null; a.cooldown=T.strikeGap;
    if(w.move){Object.assign(a.impact,{move:w.move,ang:w.ang,from:w.from,to:w.to});sim.duel.strike(boss,w);}
    const parts=zones(w), caught=(x,y)=>parts.some(o=>dist(o,x,y)<=o.r);
    for(const t of s.turrets)if(t.type>0&&!t.broken&&caught(t.x,t.y))t.broken=T.breakTime;
    if(caught(x,y))A.hinder({x,y},biome==='ice'?T.iceTime:biome==='lava'?T.lavaDelay:1);
    else a.opening=T.openingTime;
  };
}
