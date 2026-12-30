// 既に進軍中の中隊長が、工場か合流した兵を利用する。単独で発生する増援はない。
// 1=工場へ進む、2=ゼンマイを巻く、3=突撃。終了・中断で持ち場へ戻す。
import {gap} from './royalPath.js';
export function breach(sim,T){
  const {s,home,resNodes}=sim;
  const B={id:0,site:0,mode:0,end:0,next:T.breachFirst};
  const captain=()=>s.enemies.find(e=>e.id===B.id&&e.cap);
  const plant=()=>resNodes[B.site-1];
  const team=(p,d)=>s.enemies.filter(e=>e.kind!==2&&e.hp>0&&!e.air&&!e.dig&&gap(e,p)<=d);
  const stopped=e=>!e||e.hp<=0||e.freeze>0||e.cap.weak||e.cap.broken||e.slow>0;
  const cue=(p,k='pulse')=>s.ev.push({k,x:p.x,y:p.y});
  const eligible=e=>e.cap&&!stopped(e)&&!e.air&&!e.job&&!e.charge&&!e.sack&&!e.lead&&!e.tried;
  // 資源を掘り尽くしたあとも工場のゼンマイは狙われる。同じ場所への連続出撃は避ける。
  let nextPlant=0;
  function start(e,site){
    if(!e.field)sim.roam.leave(e);
    e.next=null;e.tried=true;e.hunt=0;
    B.mode=site?1:2;B.site=site;B.id=e.id;
    B.end=s.t+(site?T.breachWalk:T.breachWind);
    B.next=s.t+T.breachGap;
    if(site)nextPlant=s.t+T.breachGap*2.5;
    cue(e);
  }
  function stop(e,turn){
    if(e){
      e.next=null;
      if(turn&&!e.arrived){
        // 追撃の余地を残す。弱点タップ1回だけで全員を倒せない。
        for(const o of team(e,5.3))if(o!==e){
          o.freeze=Math.max(1.75,o.freeze);o.hp-=2;
        }
        if(B.site&&B.mode===2){
          const i=B.site-1;
          s.run.stock[i]=Math.min(T.rigFuel,s.run.stock[i]+4);
        }
        cue(e,'fix');
      }
    }
    B.id=B.mode=B.site=B.end=0;
  }
  function pick(){
    if(s.t<B.next)return;
    B.next=s.t+.32;
    for(const e of s.enemies){
      if(s.t<nextPlant)break;
      if(!eligible(e)||gap(e,home)<12)continue;
      for(const {node} of s.trip.rigs)if(gap(e,resNodes[node])<T.breachSee){
        start(e,node+1);return;
      }
    }
    if(s.t<T.breachBase)return;
    for(const e of s.enemies){
      if(!eligible(e))continue;
      const d=gap(home,e);
      if(d>=14&&d<=23&&team(e,6.4).length>=3){start(e,0);return;}
    }
  }
  B.target=e=>B.mode===1&&B.id===e.id?plant():null;
  B.lock=e=>B.mode===2&&B.id===e.id;
  B.jammed=i=>B.mode===3&&B.site===i+1&&B.end>s.t;
  B.tick=()=>{
    if(!B.mode){pick();return;}
    const e=captain();
    if(stopped(e)){stop(e,true);return;}
    if(B.mode===1){
      if(gap(e,plant())<=2.5){
        B.mode=2;B.end=s.t+T.breachWind;
        e.face=Math.atan2(plant().x-e.x,plant().y-e.y);e.next=null;cue(e);
      }else if(s.t>=B.end)stop(e,false);
    }else if(B.mode===2&&s.t>=B.end){
      B.mode=3;B.end=s.t+T.breachRush;
      // 突進は現場の兵だけ。見てから止めても間に合う。
      for(const o of team(e,7.5)){
        if(o===e||!o.cap){
          if(!o.field)sim.roam.leave(o);
          o.sprinting=B.id;o.hunt=0;o.next=null;o.gate=null;
        }
      }
      cue(e);
    }else if(B.mode===3&&s.t>=B.end)stop(e,false);
  };
  B.finish=()=>{
    if(!B.id)return;
    const e=captain();
    if(stopped(e))stop(e,true);
  };
  B.pace=e=>B.mode===1&&e.id===B.id?1.55:B.mode===3&&e.sprinting===B.id?T.breachPace:1;
  // 巻いている盾は常設砲にだけ強い。近づいて止める・タレット・支援・罠が有効。
  B.cover=(e,t)=>t.type<=0&&B.id&&e.id===B.id?(B.mode===2?.22:B.mode===3?.46:1):1;
  B.pack=clock=>B.mode&&captain()?.hp>0?[B.id,B.mode,B.site,clock(B.end)]:[0,0,0,0];
  B.valid=([id,mode,site,end],en,now,rigs)=>{
    if(!mode)return !id&&!site&&!end;
    if(sim.coop.drill||mode<1||mode>3||id<=0||site<0||site>resNodes.length||(!site&&mode===1))return false;
    if(site&&!rigs.some((n,j)=>j%3===0&&n===site-1))return false;
    if(!en.some((n,j)=>j%7===0&&n===id&&en[j+5]>=4))return false;
    return end>=now-1&&end<=now+Math.ceil(10*[0,T.breachWalk,T.breachWind,T.breachRush][mode])+1;
  };
  B.load=([id,mode,site,end])=>Object.assign(B,{id,mode,site,end:end/10});
  return B;
}
