// 罠は枠に一台。移設しても発射済みの効果・次の作動時刻は巻き戻さない。
import * as G from './data/traps.js';
import {trapRank,petRank} from './growth.js';
import {gap,face} from './royalPath.js';
import {grounded} from './buddies.js';
import {rnd32} from './mapgen.js';

const active=e=>grounded(e)&&!e.robot;
const troop=e=>active(e)&&e.wild===undefined&&!e.cap&&e.kind!==2&&!e.charge;
const slow=(e,n)=>{e.slow=Math.max(e.slow||0,n);};
export const boostHit=(s,e)=>e.loose>s.t?e.mult:1;
export function heading(t,home,time){
  return t.kind===G.FAN?face(home,t):time*(t.kind===G.SAW?3.1:1.92);
}
export function traps(sim,T){
  const {s,industry:I,home}=sim,r=s.run;
  const rng=rnd32(sim.seed^0x1ee78581),clocks=[0,0],nextNeedle=[0,0],casts=[0,0];
  const delayed=[],fog=[],recent=new WeakMap();
  let all=[];
  const rank=t=>trapRank(s,t);
  const hedgehog=()=>petRank(s,6);
  const radius=t=>G.trapRange(t.kind,rank(t),hedgehog());
  const slot=t=>r.traps.indexOf(t.kind);
  const ready=t=>clocks[slot(t)]<=s.t;
  const near=(t,d)=>all.filter(o=>active(o)&&gap(t,o)<=d);
  const pulse=p=>s.ev.push({k:'pulse',x:p.x,y:p.y});
  const strength=t=>1+(s.trip.hero===10?.45:0)+.25*I.aura(10,t);
  const aura=(kind,p)=>{
    if(!r.traps.includes(kind))return 0;
    for(const t of s.traps)if(t.pilot&&t.kind===kind&&gap(p,t)<=radius(t))return rank(t)+1;
    return 0;
  };
  const house=p=>{const v=aura(G.HOUSE,p);return v===5?2:1+v*.16;};
  const petPower=p=>{const v=aura(G.HOUSE,p);return v>=4?1.3:1;};
  const multiplier=(id,p,start,step,max)=>{
    const v=aura(id,p);return v===5?max:v?start+step*(v-1):0;
  };
  const normal={range:0,far:0,big:0,fast:0,quick:false};
  const weaponField=k=>k===G.RADIO||k===G.GIANT||k===G.WINDUP;
  function gun(t){
    if(!s.traps.length||!r.traps.some(weaponField))return normal;
    const radio=aura(G.RADIO,t),giant=aura(G.GIANT,t),boost=aura(G.WINDUP,t);
    return {range:radio===5?4:radio?.9+.44*radio:0,far:radio===5?.65:radio===4?.35:0,
      big:giant,fast:boost===5?1.28:boost?.23+.13*boost:0,quick:boost>=4};
  }
  function mine(p,moving){
    return (1+multiplier(G.DRILL,p,.3,.15,1.6))*(!moving&&sim.buddies.speed()?4/3:1);
  }
  function sprint(n,quick=false){
    const a=s.aides;
    a.dashEnd=s.t+(n===4?5:3);a.dash=n===4?.74:.26+n*.07;
    a.quick=quick&&n>=3?(n===4?2:1):0;
  }
  function mined(p){
    const v=aura(G.DRILL,p);
    if(v>=4)sprint(v-1);
  }
  // 飛び道具の枠を使わない、地上の描画専用の接触点。tick ごとに同じ12枠を再利用。
  const contacts={count:0,items:[],tick:0};
  function contact(t,e,trap,n,hit=false){
    for(let i=0;i<contacts.count;i++){
      const c=contacts.items[i];
      if(c.trap===trap&&c.ex===e.x&&c.ey===e.y){
        c.hit||=hit;c.finish=e.hp<=0;return;
      }
    }
    if(contacts.count>=12)return;
    const c=contacts.items[contacts.count++]??={};
    c.x=t.x;c.y=t.y;c.ex=e.x;c.ey=e.y;c.trap=trap;c.ultra=n===4;
    c.hit=hit;c.high=e.kind===2||!!e.cap;c.finish=e.hp<=0;
  }
  function ray(t,e,trap,n,echo=false,hit=true){
    if(s.shots.length<T.shotMax)s.shots.push({x:t.x,y:t.y,ex:e.x,ey:e.y,trap,ultra:n===4,echo,
      hit,finish:e.hp<=0,high:e.kind===2||!!e.cap});
  }
  function harm(t,e,power,n,source=true,detail){
    if(!active(e))return false;
    const before=e.hp;
    power*=boostHit(s,e);
    if(e.wild!==undefined)sim.farm.strike(e,t,power);
    else e.hp=Math.round((e.hp-power*(e.kind===2?T.bossHit[n]:1))*100)/100;
    if(e.hp>=before)return false;
    if(source)sim.buddies.touch(e,2);
    if(detail!==undefined)contact(t,e,detail,n,true);
    return true;
  }
  function freeze(e,sec){
    if(e.kind===2){
      if(e.resist>s.t)return;
      sec=Math.min(.82,sec);e.resist=s.t+5;
    }else if(e.cap)sec=Math.min(2,sec);
    e.freeze=Math.max(e.freeze||0,sec);
  }
  function mirror(t,e,dmg,id){
    const level=aura(G.MIRROR,t);
    if(!level||e.robot)return;
    const m=s.traps.find(o=>o.pilot&&o.kind===G.MIRROR);
    let slots=level>=4?2:1;
    for(let i=s.turrets.length-1;i>=0;i--){
      const other=s.turrets[i];
      if(other===t)break;
      if(other.type>0&&gap(m,other)<=radius(m)&&--slots===0)return;
    }
    const n=level-1,d=dmg*(.34+n*.08)*strength(m);
    const before=e.hp;
    for(let j=0;j<(level===5?2:1);j++){
      harm(m,e,d,n,j===0);
      if(id===3)slow(e,1);
      if([1,2,4,5].includes(id))for(const o of near(e,id===2?3:1.8)){
        if(o===e)continue;
        harm(m,o,d*.6,n,false,G.MIRROR);
        if(id===2)break;
      }
      if(id===6)harm(m,e,d*.6,n,false);
    }
    ray(m,e,G.MIRROR,n,false,e.hp<before);
  }
  function poison(e,n,d,spread){
    if(!e.toxic||e.toxic.end<=s.t)e.toxic={next:s.t};
    Object.assign(e.toxic,{n,d,spread,end:s.t+3.15});
  }
  function blast(p,rad,d,n){
    pulse(p);
    for(const e of near(p,rad))harm(p,e,d,n,false,p.kind);
  }
  // 印を外してから二次効果を処理する。同じ個体を再度爆発させない。
  function finish(){
    if(!r.traps.some(k=>k===G.PAINT||k===G.TOXIN||k===G.ICE))return;
    for(let pass=0;pass<all.length;pass++){
      let again=false;
      for(const e of all){
        if(e.hp>0||e.arrived||e.robot)continue;
        const ink=e.paint,tox=e.toxic,cold=e.iceMark;
        if(!ink&&!tox&&!cold)continue;
        e.paint=e.toxic=e.iceMark=null;
        if(tox?.spread&&tox.end>s.t&&fog.length<8)fog.push({x:e.x,y:e.y,...tox,end:s.t+2.8});
        if(cold?.end>s.t){
          pulse(e);
          for(const o of near(e,2.6)){
            const old=cold.n===4?o.freeze:o.slow;
            cold.n===4?freeze(o,1.25):slow(o,2.2);
            if((cold.n===4?o.freeze:o.slow)>(old||0))contact(e,o,G.ICE,cold.n);
          }
        }
        if(ink?.end>s.t){
          pulse(e);
          for(const o of near(e,ink.n===4?3.3:2.35)){
            if(ink.n>=3)o.paint=ink;
            harm(e,o,ink.d,ink.n,false,G.PAINT);
            if(o.hp<=0)again=true;
          }
        }
      }
      if(!again)break;
    }
  }
  function timeEffects(){
    for(let i=delayed.length-1;i>=0;i--){
      const q=delayed[i];
      if(q.at>s.t)continue;
      delayed.splice(i,1);
      if(q.bait){
        for(const o of near(q,q.r))if(troop(o)){sim.roam.pull(o,q,1.5);contact(q,o,G.BAIT,q.n);}
      }else blast(q,q.r,q.d,q.n);
    }
    for(let i=fog.length-1;i>=0;i--){
      const p=fog[i];
      if(p.end<=s.t){fog.splice(i,1);continue;}
      if(p.next>s.t)continue;
      p.next=s.t+.6;
      for(const o of near(p,2.25))poison(o,p.n,p.d,p.n===4);
    }
    if(!r.traps.includes(G.TOXIN)&&!r.traps.includes(G.BOX))return;
    for(const e of all)if(e.toxic&&active(e)){
      const q=e.toxic;
      if(q.end<=s.t)e.toxic=null;
      else if(q.next<=s.t){harm(e,e,q.d,q.n,false,G.TOXIN);q.next=s.t+.75;}
    }
  }
  function control(t,e,n,d,k,power){
    const ultra=n===4,special=n>=3;
    const mul=power*(1+.3*n),hedge=hedgehog(),duration=hedge<0?1:1.15+.06*hedge;
    const x=e.x,y=e.y,cold=e.freeze||0,sticky=e.slow||0;
    if(k===G.SPRING){
      if(e.wild!==undefined){freeze(e,1.35);e.tell=null;harm(t,e,d*(special?.75:.55),n,true,k);return;}
      if(e.kind!==2){
        sim.roam.push(e,T.trapPush*mul);
        if(ultra)for(const o of all)if(o!==e&&active(o)){
          const dx=e.x-x,dy=e.y-y;
          const f=Math.min(1,Math.max(0,((o.x-x)*dx+(o.y-y)*dy)/(dx*dx+dy*dy||1)));
          if(Math.hypot(x+f*dx-o.x,y+f*dy-o.y)<1.2)harm(t,o,d*.6,n,false,k);
        }
      }
    }
    if(k===G.ICE){
      freeze(e,T.stun*mul*duration);
      if(special)e.iceMark={end:s.t+Math.max(1,e.freeze),n};
    }
    if(k===G.BAIT){
      slow(e,5*mul*duration);
      if(troop(e))sim.roam.pull(e,t,1.35+.26*n);
      if(special)freeze(e,.65);
    }
    if(special)harm(t,e,d*.75,n,true,k);
    else if(e.wild!==undefined)harm(t,e,d*.55,n,true,k);
    if(e.x!==x||e.y!==y||e.freeze>cold||e.slow>sticky)contact(t,e,k,n);
  }
  function fire(t,e,list){
    if(!t.pilot){
      sim.life.mail.trap(t);
      if(e.wild!==undefined)return sim.farm.trap(t,e,{scale:1,radius:0,damage:T.trapDmg,special:false});
      sim.captains.spring(e);
      if(e.kind!==2)sim.roam.push(e,T.trapPush);
      return;
    }
    const n=rank(t),special=n>=3,ultra=n===4,k=t.kind,i=slot(t);
    const power=strength(t),d=T.trapDmg*(power+.3*Math.min(n,3))*(ultra?3:1);
    const p={x:t.x,y:t.y},rad=radius(t),h=hedgehog();
    const reach=k===G.ROCKET?(s.trip.hero===6?4:2.6)+(special?1.4:0):rad;
    const group=list||[e,...s.enemies.filter(o=>o!==e&&active(o)&&gap(t,o)<=reach)];
    const duration=h<0?1:1.15+.06*h;
    // ばねで押し返した兵も最初の針に当たる。追い針は発動時に選び直す。
    const barrage=nextNeedle[i]<=s.t;
    const pins=barrage&&h>=0&&k===G.SPRING?near(t,2.6):null;
    if(k<=G.BAIT||k===G.VACUUM)sim.captains.spring(e);
    if(k===G.ROCKET){
      const before=e.hp;
      pulse(e);
      sim.life.crash([{x:e.x,y:e.y,r:reach}]);
      const hits=near(e,reach);
      if(!hits.includes(e))hits.push(e);
      if(!list)for(const o of group)if(!hits.includes(o))hits.push(o);
      for(const o of hits)harm(t,o,d,n,true,o===e?undefined:k);
      ray(t,e,k,n,false,e.hp<before);
      if(special){
        for(const o of near(e,reach+1.4).slice(0,ultra?5:3)){
          ray(e,o,k,n,true,harm(t,o,d*.22,n,false));
        }
      }
    }else if(k<=G.BAIT){
      for(const o of special?group:[e])control(t,o,n,d,k,power);
      if(ultra&&k===G.BAIT)delayed.push({...p,n,r:rad,bait:true,at:s.t+1.5});
    }else if(k===G.COIL){
      let cur=e,src=t;
      const chain=[];
      while(cur&&chain.length<3+n){
        ray(src,cur,k,n,false,harm(t,cur,d*.52,n));chain.push(cur);src=cur;
        cur=near(src,3.5).find(o=>!chain.includes(o));
      }
      if(special)freeze(src,1.25*duration);
      if(ultra)for(const o of chain.reverse()){ray(src,o,k,n,true,harm(t,o,d*.45,n,false));src=o;}
    }else if(k===G.VENT){
      delayed.push({...p,n,kind:k,r:rad,d:d*1.44,at:s.t+.82});
      if(ultra)delayed.push({...p,n,kind:k,r:rad,d,at:s.t+1.55});
      if(special)for(const o of group){
        const prev=o.freeze||0;
        freeze(o,1.35);
        if(o.freeze>prev)contact(t,o,G.ICE,n);
      }
    }else if(k===G.BOX){
      const choices=[0,1,2,3,4];
      for(let j=0;j<(ultra?3:special?2:1);j++){
        const id=choices.splice(Math.floor(rng()*choices.length),1)[0];
        for(const o of group){
          if(id===0)freeze(o,1.7);
          if(id===1)slow(o,3);
          if(id===2&&troop(o))sim.roam.push(o,2.4);
          if(id===3)poison(o,n,d*.12,false);
          const hit=harm(t,o,d*(id===4?.92:.43),n,j===0,id===4?undefined:k);
          if(id===4)ray(t,o,k,n,false,hit);
        }
      }
    }else{
      const amount=ultra?5:special?3:1;
      for(const [j,o] of group.entries()){
        if(k===G.FLAME||k===G.SAW){
          const hit=harm(t,o,d*(k===G.FLAME?.21:.34),n,true,k===G.SAW?k:undefined);
          if(k===G.FLAME&&hit)ray(t,o,k,n);
        }
        if(k===G.TOXIN)poison(o,n,d*.16,special);
        if(k===G.VACUUM&&troop(o)){
          sim.roam.pull(o,t,ultra?4:1.68+.35*n);
          if(special)freeze(o,.93*duration);
          contact(t,o,k,n);
          if(ultra)harm(t,o,d*.38,n,true,k);
        }
        if(k===G.SYRUP){slow(o,(3+.65*n)*duration);if(special)freeze(o,ultra?1.35:.62);contact(t,o,k,n);}
        if(k===G.BUBBLE&&j<amount){
          freeze(o,(1.8+.28*n)*duration);o.bubble=s.t+(o.freeze||0);
          if(o.bubble>s.t)contact(t,o,k,n);
          if(ultra)delayed.push({x:o.x,y:o.y,n,kind:k,r:1.55,d:d*.29,at:o.bubble});
        }
        if(k===G.LOOSE){o.loose=s.t+(special?4.5:1.4)*duration;o.mult=1+power*[.16,.22,.28,.35,.61][n];contact(t,o,k,n);}
        if(k===G.MAGNET&&troop(o)){
          const other=group.find(v=>v!==o&&troop(v));
          if(other){
            sim.roam.pull(o,other,ultra?4:1.2+.35*n);contact(other,o,k,n);
            if(special&&gap(o,other)<1.25)harm(t,o,d*.43,n,true,k);
          }
        }
        if(k===G.PAINT){o.paint={end:s.t+(4+n)*duration,d:d*.8,n};contact(t,o,k,n);}
        if(k===G.REVERSE){
          contact(t,o,k,n);
          o.rewind=s.t+2.4*duration;o.clock=.72-.09*n;
          if(special)slow(o,2.6);
          if(ultra){if(o.cap)o.cap.time+=.85;if(o.tell)o.tell.left+=.4;if(o.kind===2)s.trip.cooldown+=.62;}
        }
        if(k===G.FAN&&troop(o)){
          const origin={x:o.x,y:o.y},a=heading(t,home,s.t);
          sim.roam.pull(o,{x:o.x+Math.sin(a)*3,y:o.y+Math.cos(a)*3},.57+.21*n);
          if(special)slow(o,1.15);
          contact(origin,o,k,n);
          if(ultra&&gap(o,origin)<1.32)harm(t,o,d*.65,n,true,k);
        }
      }
    }
    const period=G.gadgets[k][4];
    clocks[i]=s.t+period/(1+(h<0?0:.12+.07*h));
    casts[i]=s.t+.33;
    if(barrage){
      sim.life.mail.trap(t);sim.buddies.trigger(t,pins||all,!!pins);
      nextNeedle[i]=s.t+2.5;
    }
  }
  function tick(dt,p,targets){
    contacts.count=0;contacts.tick++;
    all=targets;
    timeEffects();
    for(const t of s.traps){
      if(!t.pilot)continue;
      const k=t.kind,n=rank(t),i=slot(t);
      if(G.support(k)){
        if(k===G.DASH&&gap(p,t)<=radius(t))sprint(n,true);
        continue;
      }
      if(!ready(t))continue;
      const cand=near(t,radius(t)),valid=[];
      for(const e of cand){
        if(k===G.ICE){
          slow(e,1.25);
          const prev=recent.get(e);
          if(!prev||prev.t!==t||s.t-prev.last>dt+.05)recent.set(e,{t,since:s.t,last:s.t});
          const now=recent.get(e);now.last=s.t;
          if(s.t-now.since<.86-.08*n)continue;
        }
        if(k===G.FLAME||k===G.SAW||k===G.FAN){
          const diff=face(t,e)-heading(t,home,s.t);
          const blades=k===G.FAN?1:n===4?4:n>=3?2:1;
          if(gap(t,e)>.7&&Math.cos(diff*blades)<Math.cos(Math.min(3,(k===G.FAN?.68:.53)*blades)))continue;
        }
        valid.push(e);
      }
      if(!valid.length)continue;
      valid.sort((x,y)=>gap(t,x)-gap(t,y));
      fire(t,valid[0],valid);
    }
  }
  return sim.gadgets={tick,finish,fire,ready,casts,contacts,gun,mine,mined,house,petPower,mirror,fog,
    battery:t=>aura(G.POWER,t),giant:t=>aura(G.GIANT,t)};
}
