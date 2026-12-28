// 1回の攻略で共有する選択、成長、建物、巨人戦。判定はこびと側だけが進める。
export const DEFAULT_HAND = [0,1,2,3,4];
const integer = (n,a,b) => Number.isInteger(n) && n>=a && n<=b;
const unique = (a,n,max) => Array.isArray(a) && a.length===n && new Set(a).size===n && a.every(i=>integer(i,0,max));
export const validHand = cards => unique(cards,5,5) && cards[0]===0;
const dist = (obj,x,y) => Math.hypot(obj.x-x,obj.y-y);
const ten = v => Math.round(10*v);

export function adventure(sim, map, T, setup) {
  const {s,regions,resNodes} = sim;
  const hero = setup.hero ?? 0, buddy = setup.buddy ?? 0;
  // 地域名で選んだ順序を、今回の地図上の番号に変換する。
  const route = regions.map((_,i)=>i);
  if (setup.order) route.sort((i,j)=>setup.order.indexOf(regions[i])-setup.order.indexOf(regions[j]));
  const a = s.trip = {
    hero, buddy, hand:[...(setup.hand || DEFAULT_HAND)], route, ranks:[0,0,0],
    stars:0, life:T.life + (hero===0 ? 1 : 0), down:0, grace:0, ice:0, heal:0,
    lamps:[], rigs:[], warning:null, cooldown:0, bolt:null, impact:null, serial:0
  };
  const A = sim.trip = {};
  A.maxLife = () => T.life + (a.hero===0 ? 1 : 0) + a.ranks[0];
  A.speed = () => a.down ? 0 : T.speed * (1+(a.hero===1 ? T.runnerBoost : 0)+a.ranks[1]*T.strideBonus) * (a.ice ? T.iceFactor : 1);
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
  A.grow = i => {
    if (s.phase || !integer(i,0,2) || a.ranks[i]>=3 || a.down) return false;
    if (a.stars) a.stars--;
    else if (s.res[2]>=T.goldCost) s.res[2]-=T.goldCost;
    else return false;
    a.ranks[i]++;
    if (!i) a.life++;
    return true;
  };
  const nearby = (list,x,y,r) => list.reduce((best,v)=>dist(v,x,y)<(best?dist(best,x,y):r)?v:best,null);
  const mineAt = (x,y) => nearby(resNodes.filter(n=>n.res==='wood'||n.res==='iron'),x,y,T.rigRange);
  const towerAt = (x,y) => nearby(s.turrets,x,y,T.upgradeRadius);
  A.check = (x,y,card) => {
    if (!a.hand.includes(card)) return 'unavailable';
    if (card===1) {
      const t=towerAt(x,y);
      if (!t) return 'pickTower';
      if (t.up) return 'maxTower';
      return s.res[1]<T.upgradeCost?'needIron':'';
    }
    if (card===5) {
      const n=mineAt(x,y);
      if (!n) return 'pickMine';
      if (a.rigs.some(r=>r.node===resNodes.indexOf(n))) return 'rigExists';
      return s.res[1]<T.rigCost?'needIron':'';
    }
    if (card===4 && a.lamps.length>=T.lampMax) return 'maxLamp';
    if (card===4 && s.res[0]<T.lampCost) return 'needWood';
    return '';
  };
  A.build = (x,y,card) => {
    if (card===1) {
      const t=towerAt(x,y); t.up=true; s.res[1]-=T.upgradeCost;
      s.ev.push({k:'build',x:t.x,y:t.y});
    } else if (card===4) {
      a.lamps.push({x,y}); s.res[0]-=T.lampCost;
    } else {
      a.rigs.push({node:resNodes.indexOf(mineAt(x,y)),left:T.rigTime}); s.res[1]-=T.rigCost;
    }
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
    if (s.cores<4) a.stars++;
  };
  A.tick = (dt,{kx:x,ky:y}) => {
    for (const r of a.rigs) {
      r.left-=dt;
      if (r.left<=0) {
        r.left+=T.rigTime;
        s.piles[r.node]=Math.min(T.pileMax,s.piles[r.node]+1); // 納品はビーバー
      }
    }
    for (const key of ['grace','ice','cooldown']) a[key]=Math.max(0,a[key]-dt);
    if (a.down) {
      a.down=Math.max(0,a.down-dt);
      if (!a.down) {
        a.life=A.maxLife(); a.grace=T.invincible;
        s.ev.push({k:'revive'});
      }
      return;
    }
    if (a.life<A.maxLife() && (dist(sim.home,x,y)<T.homeHealRange || a.lamps.some(l=>dist(l,x,y)<T.lampRange))) {
      a.heal+=dt;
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
    if (dist(w,x,y)>w.r || a.grace) return;
    if (s.res[3]>=T.shieldCost) { s.res[3]-=T.shieldCost; return; }
    a.life=Math.max(0,a.life-(biome==='lava'?T.lavaDamage:1));
    a.grace=T.invincible;
    if (biome==='ice') a.ice=T.iceTime;
    if (!a.life) { a.down=T.downTime; a.ice=0; }
  };
  // k5。連番のある最後の雷と着弾を送り、細かな光は各画面で一度だけ再生。
  const event = p=>p?[p.id,ten(p.x),ten(p.y)]:[];
  A.snap = () => {
    const w=a.warning;
    return [
      [a.hero,a.buddy,a.life,a.stars,...a.ranks,ten(a.down),ten(a.grace),ten(a.ice),ten(a.heal),ten(a.cooldown),a.serial],
      [...a.hand],[...a.route],s.turrets.flatMap((t,i)=>t.up?[i]:[]),
      a.lamps.flatMap(l=>[ten(l.x),ten(l.y)]),a.rigs.flatMap(r=>[r.node,ten(r.left)]),
      w?[ten(w.x),ten(w.y),ten(w.r),ten(w.left),ten(w.duration)]:[],event(a.bolt),event(a.impact)
    ];
  };
  A.load = (v,count) => {
    if (!Array.isArray(v) || v.length!==9 || !v.every(list=>Array.isArray(list) && list.every(Number.isSafeInteger))) return false;
    const [stats,hand,order,up,lights,rigs,hit,bolt,impact]=v;
    if (stats.length!==13 || !integer(stats[0],0,2) || !integer(stats[1],0,1) ||
        !validHand(hand) || !unique(order,4,3) || !up.every(i=>integer(i,0,count-1)) ||
        lights.length%2 || lights.length>T.lampMax*2 || rigs.length%2 || rigs.length>4 ||
        (hit.length && (hit.length!==5 || hit[4]<=0)) ||
        [bolt,impact].some(e=>e.length!==0 && e.length!==3)) return false;
    const machines=[];
    for(let i=0;i<rigs.length;i+=2) {
      if (!integer(rigs[i],0,resNodes.length-1)) return false;
      machines.push({node:rigs[i],left:rigs[i+1]/10});
    }
    const read=p=>p.length?{id:p[0],x:p[1]/10,y:p[2]/10}:null;
    [a.hero,a.buddy,a.life,a.stars]=stats;
    a.ranks=stats.slice(4,7);
    [a.down,a.grace,a.ice,a.heal,a.cooldown]=stats.slice(7,12).map(n=>n/10);
    a.serial=stats[12]; a.hand=[...hand]; a.route=[...order]; a.rigs=machines;
    a.lamps=Array.from({length:lights.length/2},(_,i)=>({x:lights[2*i]/10,y:lights[2*i+1]/10}));
    a.warning=hit.length?{x:hit[0]/10,y:hit[1]/10,r:hit[2]/10,left:hit[3]/10,duration:hit[4]/10}:null;
    a.bolt=read(bolt); a.impact=read(impact);
    return true;
  };
}
