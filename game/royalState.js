// 写しでは技を引き直さない。同じ両端と残りミリ秒から踏み込みの途中も復元する。
import {royalId} from './royals.js';
const angle=v=>Math.round((Math.atan2(Math.sin(v),Math.cos(v))+Math.PI)*1000);
const rad=v=>v/1000-Math.PI;
const okAngle=n=>n>=0&&n<=6284;
const tenth=n=>Math.round(n*10);
export function royalState(sim,map,pos,xy,T){
  function info(visible){
    const b=visible.find(o=>o.kind===2),d=b?.duel;
    return d?[pos(b),angle(d.face),d.turn,tenth(d.pace),tenth(d.until||0)]:[];
  }
  const extra=w=>w.move?[w.move,pos(w.from),pos(w.to),angle(w.ang)]:[];
  const warning=w=>w?[pos(w),tenth(w.r),w.move?Math.round(Math.round(w.left*1000)/100):tenth(w.left),tenth(w.duration),w.form??0,
    ...extra(w),...(w.move?[Math.round(w.left*1000)]:[])]:[];
  const impact=v=>v?[v.id,pos(v),v.form??0,tenth(v.r??1.7),...extra(v)]:[];
  function valid(m,en,point){
    const a=m.bz,arena=m.o[0]-1,w=m.v[5],hit=m.v[7];
    if(!Array.isArray(a)||!a.every(Number.isSafeInteger))return false;
    const live=arena>=0&&en.some((v,i)=>i%7===5&&v===2);
    if(a.length!==(live?5:0))return false;
    const {roam}=sim.posts;
    const near=v=>point(v)&&roam.allowed(arena,xy(v),.12);
    const travel=m.ro,now=m.a[0],done=m.v[2].slice(0,m.a[9]);
    if(!Array.isArray(travel)||travel.length>12||travel.length%3||!travel.every(Number.isSafeInteger))return false;
    for(let k=0;k<travel.length;k+=3){
      const i=travel[k],v=travel[k+1],t=travel[k+2];
      if(i<0||i>3||i<=travel[k-3]||done.includes(i)||live&&i===arena||
         t<0||t>now+1||!point(v)||!roam.allowed(i,xy(v),.12))return false;
    }
    if(live&&(!near(a[0])||!okAngle(a[1])||a[2]<0||a[3]<0||a[3]>35||
      a[4]<0||a[4]>now+tenth(T.bossTrail)+1||a[4]&&a[4]<now-1))return false;
    if(!w.length&& !hit.length)return true;
    function move(v,k,form){
      return v[k]>=1&&v[k]<=8&&(v[k]-1)%4===form%4&&point(v[k+1])&&point(v[k+2])&&okAngle(v[k+3]);
    }
    if(w.length===10){
      if(!live||!move(w,5,w[4])||royalId(sim.regions[arena])!==w[4]%4||!near(w[6])||!near(w[7])||
          w[9]<0||w[9]>w[3]*100+51||Math.abs(w[9]-w[2]*100)>51)return false;
    }else if(live&&w.length)return false;
    return hit.length!==8||move(hit,4,hit[2]);
  }
  function load(m){
    sim.posts.roam.unpack(m.ro,xy);
    const s=sim.s,[p,dir,turn,pace,until]=m.bz;
    if(m.bz.length){
      const e=s.enemies.find(v=>v.kind===2);
      Object.assign(e,xy(p),{duel:{face:rad(dir),turn,pace:pace/10,until:until/10}});
    }
    const apply=(obj,v,i)=>{
      if(v.length>i)Object.assign(obj,{move:v[i],from:xy(v[i+1]),to:xy(v[i+2]),ang:rad(v[i+3])});
    };
    apply(s.trip.warning,m.v[5],5);apply(s.trip.impact,m.v[7],4);
    if(s.trip.warning?.move)s.trip.warning.left=m.v[5][9]/1000;
  }
  return {info,warning,impact,valid,load};
}
