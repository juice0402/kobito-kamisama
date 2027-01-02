import {express,cargoKey} from './mods.js';
// 建築・生産・奇跡の共通判定。座標はすべて0.1マス単位。
import { TILE,walkable } from './mapgen.js';
import {common,equipment,miracles,towerCards} from './data/builds.js';
import {shortage,spend} from './materials.js';
import {distance} from './economy.js';

export function industry(sim,map,T) {
  const {s,resNodes,economy:E}=sim, r=s.run,a=s.trip, I=sim.industry={};
  const nodes=resNodes.filter(n=>['wood','iron'].includes(n.res));
  const origin=i=>resNodes[i];
  const nearest=(list,p,limit)=>list.reduce((best,q)=>distance(q,p)<(best?distance(best,p):limit)?q:best,null);
  const depositAt=p=>resNodes.indexOf(nearest(nodes,p,T.rigRange));
  I.depositAt=depositAt;
  I.radius=t=>(t.id===4?T.lampRange:T.auraRadius)*(1+(r.god===8?.2:0)+.16*r.perks[0]+.14*(t.level-1)+(t.mod===2?.45:0));
  I.aura=(id,p)=>{
    let best=0;
    for(const f of r.stations) if(f.id===id && distance(p,f)<=I.radius(f)) best=Math.max(best,1+.25*(f.level-1));
    return Math.min(T.auraMax,best);
  };
  // 設備は建設順。移設しても添字は不変。強化済みの設備だけ一度分岐。
  I.specialize=(i,mod)=>{
    const f=r.stations[i];
    if(s.phase||!Number.isInteger(i)||f?.level!==3||f.mod||![1,2].includes(mod))return false;
    f.mod=mod;
    s.ev.push({k:'build',x:f.x,y:f.y});return true;
  };
  I.cheer=p=>r.stations.some(f=>f.mod===1&&distance(p,f)<=I.radius(f));
  I.express=i=>{
    if(s.phase||!Number.isInteger(i)||i<0||i>=r.belts.length||express(r,i)||!spend(s.res,[0,0,1]))return false;
    r.freight|=1<<i;
    s.ev.push({k:'build',...origin(r.belts[i])});return true;
  };
  const rigAt=p=>a.rigs.find(o=>o.node===depositAt(p));
  const paid=()=>s.turrets.filter(t=>!t.type);
  const kindOf=card=>Math.max(0,T.towerKinds.findIndex(k=>k?.card===card));   // 攻撃の塔の種類（ふつうの攻撃塔は 0）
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
    if(card===5) base=T.rigPrice;
    if(card===1) {
      const u=p&&I.target(p);
      if(!u) return null;
      // いちばん上の段（これ以上 強化できない）は 値段なし＝[]。
      if(u.node!==undefined) base=T.rigUp[u.level-1]||[];
      else if(u.id!==undefined) base=T.facilityUp[u.level-1]||[];
      else base=(u.kind?T.towerKinds[u.kind]?.up:T.upgradePrice)||[];
    }
    // 値引きは1回だけ：基本資源（つみき・ネジ）の多いほうから引く。貴重資源は引かない。
    const cut=(r.god===2?1:0)+r.perks[2],at=(base[0]||0)>(base[1]||0)?0:1;
    return Array.from({length:4},(_,i)=>{const n=base[i]||0;return i===at&&n?Math.max(1,n-cut):n;});
  };
  I.spot=(p,skip)=>{
    const {x,y}=p;
    const tx=Math.round(x),ty=Math.round(y);
    if(!Number.isFinite(x)||!Number.isFinite(y)||!walkable(map,tx,ty))return 'bSea';
    const tile=map.tile[ty*map.W+tx];
    // ボスの地域で足元投下できる。床扉の周囲と採取場は空ける。
    if(tile===TILE.plaza||tile===TILE.site&&!map.nodes.some(n=>n.kind==='boss'&&distance(n,p)>1.32&&distance(n,p)<5.45)) return 'bSite';
    for(const group of [s.turrets,s.traps,r.stations]) for(const t of group)
      if(t!==skip && distance(t,p)<T.turretGap) return 'bNear';
    // 離れた木や岩の距離は測らない。縁の判定は実際に置くときと同じ。
    for(const b of sim.life.blocks){
      const d=b.r+.4;
      if(Math.abs(b.x-x)<d&&Math.abs(b.y-y)<d&&distance(b,p)<d)return 'bNear';
    }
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
      if(card===18&&s.hp>=T.homeHp)return 'noRepair';
      if([19,24].includes(card)&&!s.enemies.length&&!r.alert)return 'missed';
      // 落雷は不可視の兵も巻き込む。敵の有無で場所を探れないよう地面を狙える。
    } else {
      const why=I.spot(p);
      if(why)return why;
      if(card===2 && s.traps.filter(o=>!o.pilot).length>=T.trapMax)return 'bTrapMax';
      if((card===0||towerCards.includes(card)) && paid().length>=T.turretMax)return 'bMax';
      if(equipment.includes(card)&&card && r.stations.length>=T.workshopMax)return 'bMax';
      if(card===4 && r.stations.filter(t=>t.id===4).length>=T.lampMax)return 'maxLamp';
    }
    const price=I.cost(card,p);
    return shortage(s.res,price);
  };
  function miracle(p,id){
    const boost=1+.35*r.perks[1];
    r.miracle=T.miracleWait*(r.god===0?.7:1);
    if(id===18){
      s.hp=Math.min(T.homeHp,s.hp+Math.round(2*boost));
    }
    if(id===3){
      sim.farm.bolt(p,Math.round(T.boltDmg*boost));
      if(s.tidy&&distance(s.tidy,p)<=T.boltRadius){
        s.tidy.hp-=Math.round(T.boltDmg*boost);
        sim.tidy.finish();
      }
      sim.life.crash([{...p,r:T.boltRadius}]);
    }
    if(id===20)r.wind=T.miracleTime*boost;
    if(id===25)a.grace=Math.max(a.grace,T.miracleTime*boost);
    for(const e of s.enemies) {
      if(id===3 && distance(e,p)<=T.boltRadius) {
        e.hp-=Math.round(T.boltDmg*boost*(e.loose>s.t?e.mult:1));sim.buddies.touch(e,8);e.freeze=Math.max(e.freeze,T.stun);
      }
      if(id===19)e.freeze=Math.max(e.freeze,T.stun*boost);
      if(id===24&&e.kind!==2) {
        sim.roam.push(e,T.trapPush*boost);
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
    if(!(r.god===5 && card===1 && ++r.paid%4===0))spend(s.res,cost);
    if(card===27){
      Object.assign(I.near(from),p); r.move=T.moveWait;
    } else if(card===0 || card===6 || towerCards.includes(card)) sim.arsenal.add(p,card===6?-1:0,kindOf(card));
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
      if(sim.life.surge.jammed(f.node))continue;
      const n=origin(f.node), dry=r.stock[f.node]<=0;
      if(dry && f.level<5)continue;
      const slot=r.belts.indexOf(f.node), linked=slot>=0&&express(r,slot);
      const boost=I.aura(11,n);
      // 速達の空き箱を工場に戻す。倍率は加算し、搬送や加工を再帰させない。
      f.left-=dt*Math.min(2.65,1+.5*boost+(r.god===4?.35:0)+(linked?.45:0)+(linked&&boost?.2:0));
      if(f.left<=0) {
        f.left+=dry?T.rigBackup:T.rigIntervals[f.level-1];
        const count=Math.min(f.level>=3&&!dry?2:1,T.pileMax-s.piles[f.node],dry?1:r.stock[f.node]);
        if(!dry) r.stock[f.node]-=count;
        s.piles[f.node]+=count;
      }
    }
    if((r.ship-=dt)>0)return;
    r.ship=T.transferTime/E.speed()/(r.god===9?1.6:1);
    for(const n of nodes) {
      const i=resNodes.indexOf(n);
      if(!s.piles[i])continue;
      const slot=r.belts.indexOf(i),auto=a.rigs.some(f=>f.node===i && f.level>=4);
      const drone=I.aura(22,n),magnet=I.aura(21,n);
      const cap=slot>=0?(express(r,slot)?8:4)+(drone?2:0):drone?3:magnet?2:0;
      const take=Math.min(s.piles[i],auto?T.pileMax:cap);
      if(!take)continue;
      s.piles[i]-=take;
      if(slot>=0)r[cargoKey(slot)]=1+Math.round(s.t*10);
      E.deposit(n.res==='wood'?0:1,take,n);
    }
  };
}
