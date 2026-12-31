// おかたづけロボは襲撃隊に含めない。往路と帰路の両方に同じ陸路を使う。
import {fieldPath} from './fieldPath.js';
import {gap,face} from './royalPath.js';

function toBeach(map,blocks,t){
  const {W,H,tile}=map;
  const nav=fieldPath({...map,blocks},t),from=nav.nearest(t.x,t.y);
  if(!from)return [];
  const first=from.x+from.y*W,prev=new Int32Array(W*H),steps=new Int32Array(W*H);
  const queue=[first],index=k=>({x:k%W,y:k/W|0});
  prev.fill(-1);prev[first]=first;
  let best;
  for(let i=0;i<queue.length;i++){
    const k=queue[i],{x,y}=index(k);
    for(const d of [1,-1,W,-W]){
      const next=k+d,q=index(next);
      if(!tile[next]||Math.abs(q.x-x)>1){
        if(steps[k]>=9){best=k;break;}
        continue;
      }
      if(prev[next]>=0||!nav.open(q.x,q.y))continue;
      prev[next]=k;steps[next]=steps[k]+1;queue.push(next);
    }
    if(best!=null)break;
  }
  if(best==null)return [];
  const points=[];
  for(let k=best;k!==first;k=prev[k])points.push(index(k));
  points.push(from,{x:t.x,y:t.y});
  return points;
}

export function tidy(sim,map,T){
  const {s}=sim,r=s.run;
  let route=[],leg=0,round=0;
  const after=new WeakMap();
  const reset=t=>after.set(t,s.t+T.tidyAfter+((map.seed+t.kind*17+round*7)%T.tidySpread));
  s.tidy=null;
  function start(t){
    route=toBeach(map,sim.life.blocks,t);round++;
    if(!route.length){reset(t);return;}
    leg=1;
    s.tidy={...route[0],slot:r.traps.indexOf(t.kind),phase:0,grab:0,face:face(route[0],route[1]),
      robot:true,hp:T.tidyHp,max:T.tidyHp};
  }
  const trap=b=>s.traps.find(t=>t.pilot&&t.kind===r.traps[b.slot]);
  function finish(){
    const b=s.tidy;
    if(!b||b.hp>0)return;
    const t=trap(b);
    if(t){
      // 持ち上げたまま通った場所が広場や建物なら、最寄りの空き地に下ろす。
      if(b.phase===2&&sim.industry.spot(t,t)){
        const options=[...route].sort((p,q)=>gap(p,b)-gap(q,b));
        const p=options.find(p=>!sim.industry.spot(p,t));
        if(p){t.x=p.x;t.y=p.y;}
      }
      reset(t);
    }
    s.ev.push({k:'pulse',x:b.x,y:b.y});
    s.tidy=null;
  }
  function tick(dt,pilot){
    if(!s.tidy){
      for(const t of s.traps)if(t.pilot){
        if(!after.has(t)||gap(pilot,t)<=T.tidyAway)reset(t);
        if(s.t>=after.get(t)){start(t);break;}
      }
      return;
    }
    const b=s.tidy,t=trap(b);
    if(!t){s.tidy=null;return;}
    if(b.hp<=0){finish();return;}
    if(b.phase===1){
      if((b.grab-=dt)<=0){b.phase=2;b.grab=0;leg=route.length-2;}
      return;
    }
    const back=b.phase===2,q=route[leg];
    const d=gap(b,q),amount=Math.min(1,(back?1.68:2.42)*dt/Math.max(d,.0001));
    if(d>.001)b.face=face(b,q);
    b.x+=(q.x-b.x)*amount;b.y+=(q.y-b.y)*amount;
    if(back){t.x=b.x;t.y=b.y;}
    if(amount!==1)return;
    leg+=back?-1:1;
    if(leg>=route.length){b.phase=1;b.grab=T.tidyGrab;}
    if(leg<0){
      s.traps.splice(s.traps.indexOf(t),1);
      r.trapCd[b.slot]=sim.arsenal.trapDelay(b.slot);
      s.tidy=null;
    }
  }
  const locked=slot=>s.tidy?.slot===slot&&s.tidy.phase>0;
  function place(t,slot){
    if(s.tidy?.slot===slot)s.tidy=null;
    reset(t);
  }
  return sim.tidy={place,tick,locked,finish};
}
