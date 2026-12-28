// type 0=資源で建てた攻撃塔、-1=つみき砲、1〜8=こびとの装備。
// 手動回収と上限時の入替で、装填・故障・妨害の残り時間は同じ枠に引き継ぐ。
import {distance,num} from './economy.js';
const mobile=t=>t.type>0;
const basic=t=>t.type===-1;
const ready=t=>Math.max(t.cd||0,t.broken||0,t.jam||0);

export function arsenal(sim,map,T) {
  const {s,industry:I,captains:C,economy:E}=sim,a=s.trip,r=s.run,B=sim.arsenal={};
  const extras=[];
  const counts=pred=>s.turrets.filter(pred).length;
  B.limit=()=>T.mobileMax+(a.hero===3?1:0)+a.ranks[3];
  B.count=()=>counts(mobile);
  B.add=(p,type)=>{
    const pred=type>0?mobile:basic, reserve=type>0?r.bag:r.blocks;
    const max=type>0?B.limit():T.blockMax;
    const n=type===0?0:counts(pred);
    let delay=T.dropDelay;
    if(n>=max) {
      const old=s.turrets.splice(s.turrets.findIndex(pred),1)[0];
      delay=Math.max(delay,ready(old));
    } else if(n+reserve.length>=max)delay=Math.max(delay,reserve.shift());
    s.turrets.push({...p,type,cd:delay,a:0,broken:0,jam:0,grace:0});
  };
  B.recall=block=>{
    if(s.phase)return false;
    const index=s.turrets.findIndex(block?basic:mobile);
    if(index<0)return false;
    (block?r.blocks:r.bag).push(ready(s.turrets.splice(index,1)[0]));
    return true;
  };
  B.canDrop=(x,y)=>s.phase||a.down?'bEnd':I.spot({x,y});
  B.drop=(x,y)=>{
    const why=B.canDrop(x,y);
    if(why)return why;
    B.add({x,y},r.guns[r.active]+1);
    s.ev.push({k:'build',x,y}); return '';
  };
  B.trap=(slot,x,y)=>{
    if(!num(slot,2)||a.down||s.phase)return 'bEnd';
    if(r.trapCd[slot]>0)return 'wait';
    if(s.traps.length>=T.trapMax)return 'bTrapMax';
    const p={x,y},why=I.spot(p);
    if(why)return why;
    if(!I.road(p))return 'bRoad';
    s.traps.push({...p,kind:r.traps[slot]});
    r.trapCd[slot]=T.trapWait*(a.hero===7?.55:1)/(1+.2*a.ranks[8]);return '';
  };
  const freeze=(e,n)=>{e.slow=Math.max(e.slow||0,n);};
  B.trigger=(t,e)=>{
    const scale=1+.3*a.ranks[8]+.25*I.aura(10,t);
    C.spring(e);
    if(!t.kind){
      e.p=Math.min(map.roads[e.r].pts.length-1,e.p+T.trapPush*scale);
      [e.x,e.y]=sim.at(e.r,e.p);
    } else if(t.kind===1){
      for(const o of s.enemies)if(distance(o,t)<(a.hero===6?4:2.6))o.hp-=Math.round(T.trapDmg*scale);
    } else if(t.kind===2)e.freeze=Math.max(e.freeze,T.stun*scale);
    else for(const o of s.enemies)if(distance(o,t)<4)freeze(o,5*scale);
  };
  const target=(t,range,prefer)=>{
    let best=null,score=Infinity;
    for(const e of s.enemies) {
      if(e.hp<=0||distance(e,t)>range)continue;
      const rank=e.p-(prefer?.(e)?100:0);
      if(rank<score){best=e;score=rank;}
    }
    return best;
  };
  function hit(t,e,dmg,from=t) {
    if(e.hp<=0)return;
    e.hp=Math.round((e.hp-C.damage(e,t,dmg))*100)/100;
    if(e.hp<=0)s.ev.push({k:'die',x:e.x,y:e.y});
    if(s.shots.length<T.shotMax)s.shots.push({x:from.x,y:from.y,ex:e.x,ey:e.y});
  }
  const attack=(t,dt)=>{
    if(t.broken>0){
      const speed=1+.7*I.aura(16,t)+I.aura(26,t)+.4*r.perks[4];
      t.broken=Math.max(0,t.broken-dt*speed);return;
    }
    if(t.jam>0)return;
    t.cd=Math.max(0,t.cd-dt*(t.ink?.5:1));
    const personal=mobile(t), index=t.type-1;
    const [dmg,cd,reach]=personal?T.gunStats[index]:basic(t)?[T.blockDamage,T.blockInterval,T.blockRange]:
      [T.turretDmg+(t.up?T.upgradeDamage:0),T.turretCd,T.turretRange+(t.up?T.upgradeRange:0)];
    const range=reach+(personal?I.aura(9,t)*2:0);
    const e=target(t,range,index===7?o=>o.cap?.weak:null);
    if(!e)return;
    t.a=Math.atan2(e.x-t.x,e.y-t.y);
    if(t.cd>0)return;
    let amount=dmg;
    t.cd=cd;t.flash=.24;
    if(!personal){hit(t,e,dmg);return;}
    const big=I.aura(15,t),fast=I.aura(7,t),strong=I.aura(8,t);
    t.cd/=Math.min(3,1+fast*.45+.22*a.ranks[5]+.28*E.bonus(1)+(r.branch===1?.4:0));
    amount*=Math.min(3,1+strong*.38+big*.22+.24*a.ranks[4]+(r.god===6?.2:0));
    if(index===7 && e.cap?.weak)amount*=2;
    hit(t,e,amount);
    if(index===3)freeze(e,1.3);
    if(index===6 && extras.length<12) extras.push({t,e,amount,left:.43});
    if((a.hero===8 && ++r.chosen%4===0)||I.aura(17,t))hit(t,e,amount*.7);
    if(index===2){
      let prev=e;
      const seen=[e];
      for(let i=0;i<2;i++){
        const o=s.enemies.find(v=>v.hp>0 && !seen.includes(v) && distance(v,prev)<3.2);
        if(!o)break;
        hit(t,o,amount*.8,prev);seen.push(o);prev=o;
      }
    }
    const spread=1+big*.34+(a.hero===6?.4:0);
    const dx=Math.sin(t.a),dy=Math.cos(t.a);
    for(const o of s.enemies) {
      if(o===e||o.hp<=0)continue;
      const x=o.x-t.x,y=o.y-t.y,along=x*dx+y*dy;
      if(index===1 && distance(o,e)<=2.5*spread)hit(t,o,amount*.85,e);
      else if(index===4 && along>distance(o,t)*.7 && distance(o,t)<=range*spread)hit(t,o,amount);
      else if((index===5||r.branch===2)&&along>0&&along<=range&&Math.abs(x*dy-y*dx)<.85)hit(t,o,amount*.8);
    }
  };
  // 防衛時も仲間ごとの位置を発射点にする。モデルと判定を同じ配置にそろえる。
  B.post=pet=>{
    const i=r.pets.filter(id=>id!==0).indexOf(pet), g=s.guard;
    if(!g||i<=0)return g;
    const x=g.x+(i===1?-1:1),y=g.y+.45;
    return {x,y,jam:g.jam,ink:g.ink};
  };
  const petCd=[0,0,0];
  function companions(dt,ctx){
    r.pets.forEach((pet,i)=>{
      if(!pet || (petCd[i]-=dt)>0)return;
      const t=B.post(pet)||ctx.mates?.find(m=>m.id===pet)||{x:ctx.tx??ctx.kx,y:ctx.ty??ctx.ky};
      if(t.jam>0)return;
      const range=pet===6?2.5:pet===3?6.8:T.petRange;
      const e=target(t,range,pet===4?o=>o.kind===5:pet===3?o=>o.cap?.weak:null);
      if(!e)return;
      const buff=1+I.aura(10,t)*.4+E.bonus(4)*.33+(r.god===6?.2:0);
      const power=T.petAtk*buff*(1+a.ranks[7]*.42);
      petCd[i]=(pet===1?T.guardCd:1.55)*(s.guard?.ink?2:1)/(buff*(s.guard?1.25:1));
      if(pet===2)freeze(e,1.8);
      if(pet===5&&e.kind!==2){
        e.p=Math.min(map.roads[e.r].pts.length-1,e.p+.65);[e.x,e.y]=sim.at(e.r,e.p);
      }
      const critical=(pet===3&&e.cap?.weak)||(pet===4&&e.kind===5)||pet===6;
      hit(t,e,power*(critical?2.6:1));
      if(s.guard)s.guard.a=Math.atan2(e.x-t.x,e.y-t.y);
    });
  }
  B.tick=(dt,ctx)=>{
    for(const reserve of [r.bag,r.blocks]) for(let i=0;i<reserve.length;i++)reserve[i]=Math.max(0,reserve[i]-dt);
    for(let i=extras.length-1;i>=0;i--){
      const shot=extras[i];
      if((shot.left-=dt)>0)continue;
      extras.splice(i,1);
      if(shot.e.hp>0)hit(shot.t,shot.e,shot.amount);
    }
    for(const t of s.turrets){t.flash=Math.max(0,(t.flash||0)-dt);attack(t,dt);}
    companions(dt,ctx);
    for(const station of r.stations) if(station.id===23 && (station.cd-=dt)<=0){
      const e=target(station,I.radius(station));
      if(e){
        station.cd=2.2/(1+.5*I.aura(11,station));hit(station,e,1+station.level);
      }
    }
  };
}
