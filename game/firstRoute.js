// 初回の通常巣を移す。種類・数・報酬・復活時計は通常のファームと共有。
import {MOUSE,PIG,BLADE,CRAB,HELI,VAN,RED} from './data/farm.js';
import {rnd32} from './mapgen.js';
const sq=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
const xy=([x,y])=>({x,y});

export function routeAt(map,lane){
  return map.tracks?.[lane];
}
export function arrange(map,pool,lane){
  const path=routeAt(map,lane);
  if(!path||map.tracks.some(t=>!t))return;
  const {camps,events,all}=pool;
  const used=map.tracks.flatMap(t=>[t.mouse,t.pig,t.crab]);
  // まず共有される巣・大型を確定。どちらの画面でどの進行順を選んでも同じ。
  const random=rnd32(map.seed^0x763fe);
  const pick=aim=>{
    let best,score=Infinity;
    for(const p of all){
      const d=sq(aim,p);
      if(d>=score||sq(p,map.spawn)<115||used.some(q=>sq(p,q)<25))continue;
      best=p;score=d;
    }
    if(best)used.push(best);
    return best;
  };
  const road=(lane,start,n)=>xy(map.roads[lane].pts[start+Math.floor(random()*n)]);
  const positions=new Map([[MOUSE,path.mouse],[PIG,path.pig],[CRAB,path.crab]]);
  const start=Math.floor(random()*4);
  camps.filter(c=>c.kind>=RED).forEach((c,i)=>{
    positions.set(c.kind,pick(road((start+i)%4,i<4?17:11,i<4?9:8)));
  });
  const extra=events.map((_,i)=>{
    const a=(start+i)*Math.PI/2+random()*.45;
    return pick({x:map.cx+Math.cos(a)*13,y:map.cy+Math.sin(a)*18});
  });
  positions.set(BLADE,pick(road(random()<.5?6:7,17,7)));
  positions.set(VAN,pick(road(Math.floor(random()*4),10,13)));
  positions.set(HELI,pick(camps.find(c=>c.kind===HELI)));
  if(extra.some(p=>!p)||[...positions.values()].some(p=>!p))return;
  for(const c of camps)Object.assign(c,positions.get(c.kind));
  camps.sort((a,b)=>Math.min(a.kind,RED)-Math.min(b.kind,RED));
  events.splice(0,events.length,...extra);
  return path;
}

// 巣の初回だけ。再出現後は普段の巡回に戻る。
export function scout(path,c,e){
  if(!path||c.cycle!==1)return;
  if(c.kind===MOUSE){
    const i=e.slot;
    e.scout=i===0;
    e.x=i?c.x+(i===1?-.22:.55)*path.side:path.lead.x;
    e.y=i?c.y+(i===1?-.55:.4):path.lead.y;
    e.face=path.side*1.35;
  }else if(c.kind===PIG){
    e.x=path.piglet.x;e.y=path.piglet.y;e.face=path.side*1.35;
  }
}

// 追い出されたらネジの方へ短く走って振り返る。逃げ先は最短射程内。
export function escape(path,c,e,active,d,time){
  const mouse=c.kind===MOUSE;
  if(!path||c.cycle!==1||(!mouse&&c.kind!==PIG))return;
  if(!e.fleeing&&(!active||!mouse&&d>2.6&&e.hp===e.max)){
    const look=mouse?.95+.48*Math.sin(time*2+e.slot):-1.08+.28*Math.sin(time*1.5);
    e.face=path.side*look;
    return {dx:0,dy:0,speed:0};
  }
  if(!e.fleeing){
    e.fleeing=true;
    const i=e.slot,g=path.gate;
    let x,y;
    if(mouse){
      x=c.x+[.08,.7,.54][i]*path.side;y=c.y+[.38,-.54,.69][i];
      const scale=Math.min(1,3.36/Math.hypot(x-g.x,y-g.y));
      x=g.x+(x-g.x)*scale;y=g.y+(y-g.y)*scale;
    }else{
      x=path.trap.x;y=path.trap.y;
    }
    e.to={x,y};
  }
  const dx=e.to.x-e.x,dy=e.to.y-e.y;
  if(dx*dx+dy*dy<.015){
    e.weak=true;e.face=-path.side*(1.35+.4*Math.sin(time*3+e.slot));
    return {dx:0,dy:0,speed:0};
  }
  return {dx,dy,speed:mouse?2.55:1.8};
}
