// 出身の箱 r と実際の座標は独立。護衛か寄り道を終えたら、近い側の防衛線から拠点へ。
import {fieldPath} from './fieldPath.js';
import {distance} from './economy.js';
import {BEARS,DROP,THIEF,BAND,EXPRESS,SWEEP,MAGNET,CHEST} from './data/surprises.js';

export function roaming(sim,map,T,stops){
  const {s,home,enemyRoad}=sim;
  let field,revision=-1;
  function path(){
    const life=sim.life;
    if(!field||revision!==life.revision){
      revision=life.revision;field=fieldPath({...map,blocks:life.blocks},home);
    }
    return field;
  }
  const gates=map.roads.slice(enemyRoad,enemyRoad+4).map(({pts})=>({x:pts[10][0],y:pts[10][1]}));
  const nearest=(list,p)=>list.reduce((a,b)=>distance(a,p)<distance(b,p)?a:b);
  const update=e=>{
    const d=distance(e,home);
    // 進軍表示は拠点からの距離。到着の判定が道の節点の間隔に左右されないようにする。
    e.p=d<=home.rad-.55?0:Math.max(stops[e.r]+.1,d*.82);
  };
  const mark=(p,min)=>path().nearest(p.x,p.y,min);
  const set=(e,p)=>{
    e.field=true;e.x=p.x;e.y=p.y;e.wave=s.wave;
    // 撤収済みの箱の防衛線に突然現れない。予告した側へ回り込める範囲で合流する。
    const origin=gates[e.r-enemyRoad],side=nearest(gates,e);
    e.gate=distance(e,home)>11?(distance(origin,e)<distance(side,e)+6?origin:side):null;
    e.front=gates.indexOf(e.gate??side);
    e.face=Math.atan2(home.x-e.x,home.y-e.y);
    update(e);
  };
  function assign(e,w,index){
    if(sim.coop.drill||s.wave===1||w.chase)return;
    const id=w.special||0;
    const port=sim.raids.port(w,e.r-enemyRoad);
    if(port){
      // 木橋の横や内陸から列を崩して現れる。扉の位置そのものは両端で再現できる。
      const dx=index%3-1,dy=(index%2)-.5;
      set(e,mark({x:port.x+dx*.86,y:port.y+dy}));
      if(e.style==='mole')e.hunt=0;
      if(e.cap||e.style==='dog')e.hunt=T.huntTime;
      return;
    }
    const main=id&&e.r===sim.raids.road(w)&&(id!==THIEF||index===0);
    if(!main){
      // 同じ列でも一部が林や産地を横切る。モグラと従来の追いつき隊は道を使う。
      if(e.style==='mole'||(map.seed+index+s.wave)%3===0)return;
      const [x,y]=sim.at(e.r,e.p-3);
      const sign=index%2?1:-1;
      set(e,mark({x:x+sign*4,y:y-sign*2},19));
      if(e.cap||e.style==='dog')e.hunt=T.huntTime;
      return;
    }
    const p=w.landing,angle=index*2.4+map.seed%7;
    const reach=id===DROP?4.8:id===BAND||id===BEARS?1.3:2.5;
    const scatter=index?reach:0;
    set(e,mark({x:p.x+Math.sin(angle)*scatter,y:p.y+Math.cos(angle)*scatter},12));
    e.lead=!index;e.event=id;
    if(id===DROP)e.air=T.dropTime;
    if(id===THIEF&&e.lead){e.job=mark(sim.events.factory());e.hunt=14;}
    else if(id!==CHEST)e.hunt=id===BEARS?T.huntTime*1.65:T.huntTime;
    if(e.lead&&id===EXPRESS)e.cap.time=2.4;
    if(e.lead&&id===MAGNET)e.cap.time=2;
    if(e.lead&&id===SWEEP)e.hunt=0;
  }
  function child(e,parent){
    if(!parent.field)return;
    set(e,parent);e.gate=parent.gate;e.wave=parent.wave;e.front=parent.front;
  }
  function push(e,amount){
    if(!e.field){
      e.p=Math.min(map.roads[e.r].pts.length-1,e.p+amount);
      [e.x,e.y]=sim.at(e.r,e.p);return;
    }
    path().move(e,e.x-home.x,e.y-home.y,amount);
    e.next=null;update(e);
  }
  function pull(e,to,n){
    if(!e.field)set(e,path().open(e.x,e.y)?e:mark(e));
    path().move(e,to.x-e.x,to.y-e.y,Math.min(n,distance(e,to)));
    e.next=null;update(e);
  }
  function step(e,speed,dt,hero){
    if(e.air>0){e.air=Math.max(0,e.air-dt);return;}
    if(e.charge){
      // 突進の向きは予告から固定。岩にもぶつかる。
      sim.events.charge(e,dt,path());e.next=null;update(e);return;
    }
    if(e.hunt>0&&e.job&&!e.freeze&&!e.cap.broken&&!e.cap.weak){
      // 工場の施設や鉱脈を抜けず、最寄りの足場に着いた時だけ盗む。
      e.hunt-=dt;
      if(distance(e,e.job)<1.25)sim.events.touch(e,hero);
      if(!e.job||e.hunt<=0){e.job=null;e.next=null;}
    }else if(e.hunt>0){
      e.hunt-=dt;
      const target=sim.events.bait(e,hero);
      if(target){
        const d=distance(e,target);
        if(d<1.25)sim.events.touch(e,hero);
        if(d>.65){
          const dx=target.x-e.x,dy=target.y-e.y;
          e.face=Math.atan2(dx,dy);
          if(path().move(e,dx,dy,Math.min(d,speed*dt))){
            e.next=null;update(e);return;
          }
        }
      }
    }
    if(distance(e,home)<10)e.gate=null;
    if(e.job&&(e.cap.weak||e.cap.broken)){e.job=null;e.next=null;}
    if(!e.next){
      const goal=e.job||sim.life.surge.target(e);
      e.next=goal?path().goal(e,goal,5):path().goal(e,e.gate,1+gates.indexOf(e.gate));
    }
    const q=e.next,dx=q.x-e.x,dy=q.y-e.y,d=Math.hypot(dx,dy);
    if(d>.001)e.face=Math.atan2(dx,dy);
    if(d<=speed*dt){e.x=q.x;e.y=q.y;e.next=null;}
    else if(!path().move(e,dx,dy,speed*dt)){
      // 押し戻しの後で角に寄ったら一度マスの中央を通す。
      e.next={x:Math.round(e.x),y:Math.round(e.y)};
    }
    update(e);
  }
  const leave=e=>set(e,path().open(e.x,e.y)?e:mark(e));
  function pounce(e,w,d){
    e.face=Math.atan2(w.x-e.x,w.y-e.y);
    path().move(e,w.x-e.x,w.y-e.y,Math.min(distance(e,w),d));
    e.next=null;e.hunt=0;update(e);
  }
  return sim.roam={assign,step,pull,push,mark,child,gates,leave,pounce};
}
