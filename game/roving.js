// 巡回は地図と試合時刻だけから両画面で再生。離脱後だけ、帰り始めた地点と時刻を持つ。
import {BIOME,hash} from './mapgen.js';
import {face,gap} from './royalPath.js';
const {sin,cos,min,max,round,PI}=Math;
const speeds={ruins:1.04,ice:.88,jungle:1.37,lava:1.22};
export function roving(sim,map,T){
  const {s,duel,home}=sim,a=s.trip;
  const centers=map.nodes.slice(1,5);
  const loops=[],returns=[];
  const inZone=(i,p)=>{
    const b=centers[i];
    return map.biome[round(p.x)+round(p.y)*map.W]===BIOME[b.biome]||gap(b,p)<=T.bossInner;
  };
  // ボスが陸を歩ける上限。縄張りの外の短い追跡・踏み込み分を含む。
  const leash=Math.hypot(map.W*.31,map.H*.24)+6;
  const allowed=(i,p,slack=0)=>gap(p,centers[i])<leash+slack&&gap(p,home)>T.bossDefense-2-slack;
  function route(start,targets){
    const path=duel.patrol();
    let p=start,length=0;
    const legs=[];
    for(const end of targets){
      for(const q of path.plan(p,end)){
        const d=gap(p,q);
        if(d<.001)continue;
        legs.push({p,q,d,at:length,face:face(p,q)});length+=d;p=q;
      }
    }
    return {legs,length};
  }
  function circuit(i){
    const b=centers[i],nav=duel.patrol();
    const turn=hash(map.seed,i,61)<.5?1:-1;
    const way=[],cape=map.capes[i];
    // ひと回りに一度は岬の方へ大きく歩く。島ごとに折り返す位置と回る向きが違う。
    const bearing=cape?face(b,cape):0,offset=.38*hash(map.seed,i,42);
    const far=(round((bearing-offset)*3/(PI*turn))+6)%6;
    for(let j=0;j<6;j++){
      const angle=turn*PI*j/3+offset;
      const d=3.4+2.45*hash(map.seed+71,i,j);
      const coast=cape&&j===far,reach=coast?max(d,gap(b,cape)-1.8):d;
      const dir=coast?bearing:angle;
      const q=nav.stand({x:b.x+sin(dir)*reach,y:b.y+cos(dir)*reach});
      if(q)way.push(q);
    }
    const loop=route(way[0],[...way.slice(1),way[0]]);
    loop.cycle=true;
    loop.offset=hash(map.seed,36,i)*loop.length;
    return loop;
  }
  function sample(path,d,pace){
    const {legs}=path;
    const j=legs.findIndex(l=>l.at+l.d>d);
    const leg=legs[j]||legs.at(-1),{p,q,at}=leg,k=min(1,max(0,(d-at)/leg.d));
    const next=legs[j+1]||(path.cycle?legs[0]:leg);
    const a=next.face-leg.face,u=1-min(1,(1-k)*leg.d/min(.54*pace,leg.d));
    const yaw=leg.face+Math.atan2(sin(a),cos(a))*u*u*(3-2*u);
    return {x:p.x+(q.x-p.x)*k,y:p.y+(q.y-p.y)*k,face:yaw,pace};
  }
  function look(i,at=s.t){
    const b=centers[i],loop=loops[i]??=circuit(i),back=returns[i],speed=speeds[b.biome];
    if(!loop.length)return {x:b.x,y:b.y,face:0,pace:0};
    let d=loop.offset+at*speed;
    if(back){
      const elapsed=max(0,at-back.time),n=elapsed*T.bossReturnSpeed;
      if(n<back.path.length)return sample(back.path,n,T.bossReturnSpeed);
      d=back.offset+(elapsed-back.path.length/T.bossReturnSpeed)*speed;
    }
    return sample(loop,d%loop.length,speed);
  }
  function depart(i,p,time){
    const last=returns[i];
    if(last&&last.x===p.x&&last.y===p.y&&last.time===time)return;
    const loop=loops[i]??=circuit(i);
    let best=Infinity,target=centers[i],offset=0;
    for(const leg of loop.legs){
      const d=gap(p,leg.p);
      if(d<best){best=d;target=leg.p;offset=leg.at;}
    }
    const path=route(p,[target]);
    returns[i]={x:p.x,y:p.y,time,path,offset};
  }
  function leave(i,e){
    // 1/10マスの写しで足元が塞がる場合にも両端末が同じ側を回る。
    const p={x:round(e.x*10)/10,y:round(e.y*10)/10};
    const nav=duel.nav();
    let start=p;
    if(!nav.free(p)){
      let best=Infinity;
      for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++){
        const q={x:round(p.x*10+x)/10,y:round(p.y*10+y)/10};
        if(nav.free(q)&&gap(q,e)<best){start=q;best=gap(q,e);}
      }
    }
    depart(i,start,round(s.t*10)/10);
  }
  function detect(i,p){
    if(!inZone(i,p)||sim.trip.cleared(i))return false;
    const b=look(i),d=gap(p,b);
    if(d<T.bossHear)return true;
    if(d>T.bossWake)return false;
    if(s.turrets.some(o=>o.type>0&&!o.broken&&gap(o,b)<4.25)||
       s.traps.some(o=>gap(o,b)<T.trapRadius+.42))return true;
    return cos(face(b,p)-b.face)>.04&&duel.nav().clear(b,p);
  }
  const stop=i=>{returns[i]=null;};
  function pack(pos){
    const list=[];
    for(let i=0;i<4;i++)if(returns[i]){
      const q=returns[i];list.push(i,pos(q),round(q.time*10));
    }
    return list;
  }
  function unpack(list,xy){
    let j=0;
    for(let i=0;i<4;i++)if(list[j]===i){
      depart(i,xy(list[j+1]),list[j+2]/10);j+=3;
    }else stop(i);
  }
  return {look,detect,leave,stop,pack,unpack,allowed,inZone};
}
