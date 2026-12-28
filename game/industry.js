// 建築・生産・奇跡の共通判定。座標はすべて0.1マス単位。
import { TILE,walkable } from './mapgen.js';
import {common,equipment,miracles} from './data/builds.js';
import {distance} from './economy.js';

export function industry(sim,map,T) {
  const {s,resNodes,economy:E}=sim, r=s.run,a=s.trip, I=sim.industry={};
  const nodes=resNodes.filter(n=>['wood','iron'].includes(n.res));
  const origin=i=>resNodes[i];
  const nearest=(list,p,limit)=>list.reduce((best,q)=>distance(q,p)<(best?distance(best,p):limit)?q:best,null);
  const depositAt=p=>resNodes.indexOf(nearest(nodes,p,T.rigRange));
  I.radius=t=>(t.id===4?T.lampRange:T.auraRadius)*(1+.16*r.perks[0]+.14*(t.level-1));
  I.aura=(id,p)=>{
    let best=0;
    for(const f of r.stations) if(f.id===id && distance(p,f)<=I.radius(f)) best=Math.max(best,1+.25*(f.level-1));
    return Math.min(T.auraMax,best);
  };
  const rigAt=p=>a.rigs.find(o=>o.node===depositAt(p));
  const paid=()=>s.turrets.filter(t=>!t.type);
  I.near=p=>nearest([...paid(),...r.stations],p,T.upgradeRadius);
  I.target=p=>{
    const t=I.near(p),rig=rigAt(p);
    if(!t||!rig)return t||rig;
    return distance(origin(rig.node),p)<=distance(t,p)?rig:t;
  };
  I.cost=(card,p)=>{
    let base=T.prices[card]||[];
    if(card===0) base=[0,T.turretCost];
    if(card===2) base=[T.trapCost];
    if(card===3) base=[T.boltCost];
    if(card===4) base=[T.lampCost];
    if(card===5) base=[0,T.rigCost];
    if(card===1) {
      const u=p&&I.target(p);
      if(!u) return null;
      if(u.node!==undefined) base=u.level===4?[T.rigPrices[3],0,1]:[0,T.rigPrices[u.level-1]];
      else if(u.id!==undefined) base=u.level===1?[3,2]:[3,3,0,1];
      else base=[0,T.upgradeCost];
    }
    const cut=(r.god===2?1:0)+r.perks[2];
    return base.map((n,i)=>i>1||!n?n:Math.max(1,n-cut));
  };
  I.spot=(p,skip)=>{
    const {x,y}=p;
    if(![x,y].every(Number.isFinite)||!walkable(map,Math.round(x),Math.round(y))) return 'bSea';
    const tile=map.tile[Math.round(y)*map.W+Math.round(x)];
    if(tile===TILE.plaza||tile===TILE.site) return 'bSite';
    for(const group of [s.turrets,s.traps,r.stations]) for(const t of group)
      if(t!==skip && distance(t,p)<T.turretGap) return 'bNear';
    for(const b of map.blocks) if(distance(b,p)<b.r+.4) return 'bNear';
    return '';
  };
  I.road=p=>map.tile[Math.round(p.y)*map.W+Math.round(p.x)]===TILE.road &&
    map.roads.slice(sim.enemyRoad,sim.enemyRoad+4).some(road=>road.pts.some(([x,y])=>Math.hypot(p.x-x,p.y-y)<T.trapRadius));
  I.check=(p,card,from)=>{
    const {x,y}=p;
    if(s.phase)return 'bEnd';
    if(![x,y].every(Number.isFinite)||!walkable(map,Math.round(x),Math.round(y)))return 'bSea';
    if(!common.includes(card)&&!a.hand.includes(card))return 'unavailable';
    if(card===27) {
      if(r.move>0)return 'wait';
      if(!from) return I.near(p)?'':'pickTower';
      const obj=I.near(from);
      if(!obj||distance(obj,from)>.2)return 'pickTower';
      return I.spot(p,obj);
    }
    if(card===1){
      const target=I.target(p);
      if(!target)return 'pickUpgrade';
      if(target.up || target.level>=(target.node!==undefined?5:3))return 'maxTower';
    } else if(card===5||card===13){
      const n=depositAt(p);
      if(n<0)return 'pickMine';
      if(card===5 && rigAt(p))return 'rigExists';
      if(card===13 && r.belts.includes(n))return 'beltExists';
    } else if(miracles.includes(card)) {
      if(r.miracle>0)return 'wait';
      if(card===18&&s.hp>=T.homeHp&&a.life>=sim.trip.maxLife())return 'noRepair';
      if([19,24].includes(card)&&!s.enemies.length&&!r.alert)return 'missed';
      // 落雷は不可視の兵も巻き込む。敵の有無で場所を探れないよう地面を狙える。
    } else {
      const why=I.spot(p);
      if(why)return why;
      if(card===2 && !I.road(p))return 'bRoad';
      if(card===2 && s.traps.length>=T.trapMax)return 'bTrapMax';
      if(card===0 && paid().length>=T.turretMax)return 'bMax';
      if(equipment.includes(card)&&card && r.stations.length>=T.workshopMax)return 'bMax';
      if(card===4 && r.stations.filter(t=>t.id===4).length>=T.lampMax)return 'maxLamp';
    }
    const price=I.cost(card,p);
    const lack=price?.findIndex((n,i)=>s.res[i]<n);
    return lack>=0?['needWood','needIron','needOre','needCrystal'][lack]:'';
  };
  function miracle(p,id){
    const boost=1+.35*r.perks[1];
    r.miracle=T.miracleWait*(r.god===0?.7:1);
    if(id===18){
      s.hp=Math.min(T.homeHp,s.hp+Math.round(2*boost));
      if(!a.down)a.life=Math.min(sim.trip.maxLife(),a.life+Math.round(2*boost));
    }
    if(id===20)r.wind=T.miracleTime*boost;
    if(id===25)a.grace=Math.max(a.grace,T.miracleTime*boost);
    for(const e of s.enemies) {
      if(id===3 && distance(e,p)<=T.boltRadius) {
        e.hp-=Math.round(T.boltDmg*boost);e.freeze=Math.max(e.freeze,T.stun);
      }
      if(id===19)e.freeze=Math.max(e.freeze,T.stun*boost);
      if(id===24) {
        e.p=Math.min(map.roads[e.r].pts.length-1,e.p+T.trapPush*boost);
        [e.x,e.y]=sim.at(e.r,e.p);
      }
    }
    if(id===3||id===19)sim.trip.lightning(p.x,p.y);
  }
  sim.canBuild=(x,y,card=0,from)=>I.check({x,y},card,from);
  sim.build=(x,y,card=0,from)=>{
    if(![x,y].every(Number.isFinite))return 'bSea';
    const p={x:Math.round(x*10)/10,y:Math.round(y*10)/10};
    const why=I.check(p,card,from);
    if(why)return why;
    if(card===27&&!from)return 'pickTower';
    const cost=I.cost(card,p);
    if(!(r.god===5 && card===1 && ++r.paid%4===0))cost.forEach((n,i)=>s.res[i]-=n);
    if(card===27){
      Object.assign(I.near(from),p); r.move=T.moveWait;
    } else if(card===0 || card===6) sim.arsenal.add(p,card===6?-1:0);
    else if(card===1){
      const t=I.target(p);
      if(t.level)t.level++;else t.up=true;
    } else if(card===2) s.traps.push({...p,kind:0});
    else if(card===5)a.rigs.push({node:depositAt(p),level:1,left:T.rigTime});
    else if(card===13) r.belts.push(depositAt(p));
    else if(miracles.includes(card))miracle(p,card);
    else r.stations.push({...p,id:card,level:1,cd:0});
    if(r.request && distance(p,r.request)<T.auraRadius) E.fulfil();
    if(!miracles.includes(card))s.ev.push({k:'build',...p});
    return '';
  };
  // 採集→山→引き取りを分離。運搬を担当するのは、同じ束につき最初の1者だけ。
  I.tick=dt=>{
    for(const f of a.rigs){
      const n=origin(f.node), dry=r.stock[f.node]<=0;
      if(dry && f.level<5)continue;
      f.left-=dt*(1+.5*I.aura(11,n)+(r.god===4?.35:0));
      if(f.left<=0) {
        f.left+=dry?T.rigBackup:T.rigIntervals[f.level-1];
        const count=Math.min(f.level>=3&&!dry?2:1,T.pileMax-s.piles[f.node],dry?1:r.stock[f.node]);
        if(!dry) r.stock[f.node]-=count;
        s.piles[f.node]+=count;
      }
    }
    if((r.ship-=dt)>0)return;
    r.ship=T.transferTime/E.speed();
    for(const n of nodes) {
      const i=resNodes.indexOf(n);
      if(!s.piles[i])continue;
      const belt=r.belts.includes(i),auto=a.rigs.some(f=>f.node===i && f.level>=4);
      const take=Math.min(s.piles[i],auto?T.pileMax:belt?4:I.aura(22,n)?3:I.aura(21,n)?2:0);
      if(!take)continue;
      s.piles[i]-=take;
      E.deposit(n.res==='wood'?0:1,take,n);
    }
  };
}
