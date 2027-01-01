// 合図の指す場所は地面に固定。吹き出しと巣の印だけを、投影した模型の外に逃がす。
import {zones} from './royals.js';
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
const overlaps=(b,x,y,w,h)=>x+w>b.l&&x-w<b.r&&y+h>b.t&&y-h<b.b;
export function silhouettes(s,screen,sky){
  const boxes=[];
  const [ox,oy]=screen(0,0),[a,b]=screen(1,0),[c,d]=screen(0,1);
  const dx=Math.hypot(a-ox,c-ox),dy=Math.hypot(b-oy,d-oy);
  const rise=Math.abs(oy-screen(0,0,1.06)[1]);
  function model(x,y,r,h,scale=1){
    const [u,v]=screen(x,y),w=Math.max(9,r*dx*scale),toe=r*dy*scale;
    boxes.push({l:u-w,r:u+w,t:v-scale*h*rise-toe*.62-4,b:v+toe*.67+3});
  }
  const scale=sky?1.55:1;
  for(const e of s.enemies){
    if(e.kind===2)model(e.x,e.y,1.64,3.39,scale);
    else if(e.cap&&!e.dig)model(e.x,e.y,1.05,2.48,scale);
  }
  model(s.run.heroX,s.run.heroY,.67,1.72,scale);
  if(s.trip.warning)for(const z of zones(s.trip.warning)){
    const [x,y]=screen(z.x,z.y),w=Math.max(15,dx*z.r),h=Math.max(13,dy*z.r);
    boxes.push({l:x-w,r:x+w,t:y-h,b:y+h,warning:true});
  }
  return boxes;
}

// 頭上から探し、画面上端では左右、最後に足元の順に探す。端では印を見失わない。
export function signalAt(u,v,boxes,labels,{left,right,top,bottom}){
  let l=u,r=u,t=v-10,b=v;
  for(const box of boxes)if(!box.warning&&!box.ui&&overlaps(box,u,v,6,40)){
    l=Math.min(l,box.l);r=Math.max(r,box.r);t=Math.min(t,box.t);b=Math.max(b,box.b);
  }
  const x=clamp(u,left,right),y=clamp(v-38,top,bottom);
  const candidates=[[x,t-28],[l-23,y],[r+23,y],[x,b+23]];
  // 警告や中隊長の札で候補が埋まっても、顔に戻さない。
  for(const offset of [0,-42,42,-84,84]){
    candidates.push([x+offset,t-62],[l-23,y+offset],[r+23,y+offset],[x+offset,b+58]);
  }
  candidates.push([left,y],[right,y],[x,top],[x,bottom],[left,top],[right,top]);
  let best,cost=Infinity;
  for(let [a,b] of candidates){
    a=clamp(a,left,right);b=clamp(b,top,bottom);
    let n=0;
    for(const target of boxes)if(overlaps(target,a,b,19,24))n+=target.warning?8:target.ui?6:4;
    if(labels?.some(m=>Math.abs(m.x-a)<m.w/2+20&&Math.abs(m.y-b)<36))n+=2;
    if(n<cost){best=[a,b];cost=n;}
    if(!n)break;
  }
  return best;
}

// 手前の半円を濃く、奥を薄く。色の脈動や点滅は使わない。
export function signalRing(g,screen,m,sky,boxes){
  const [x,y]=screen(m.x,m.y),[a,b]=screen(m.x+1,m.y),[c,d]=screen(m.x,m.y+1);
  const actor=boxes.find(o=>!o.warning&&overlaps(o,x,y,2,6));
  const radius=actor?1.38:.87;
  const w=clamp(Math.hypot(a-x,c-x)*radius,sky?10:15,64);
  const h=clamp(Math.hypot(b-y,d-y)*radius,sky?7:9,48);
  g.save();
  g.lineCap='round';
  for(const [start,alpha] of [[0,.79],[Math.PI,.32]]){
    if(actor&&start)continue;
    g.globalAlpha=alpha;
    g.beginPath();g.ellipse(x,y,w,h,0,start+.2,start+Math.PI-.2);
    g.strokeStyle=m.done?'#147569':'#c65322';g.lineWidth=4;g.stroke();
    g.strokeStyle=m.done?'#98ffdf':'#fff0a3';g.lineWidth=2;g.stroke();
  }
  g.restore();
}

// 画面に残す効果名は最寄りの1つ。境界付近を行き来しても切り替えない。
export function nearestCamp(camps,hero,previous,t){
  let selected,dist=4.35;
  for(const c of camps){
    if(c.kind<6||c.kind>=12||c.back>t||c.cycle===0)continue;
    const d=Math.hypot(c.x-hero.x,c.y-hero.y)-(previous===c ? .52 : 0);
    if(d<dist){selected=c;dist=d;}
  }
  return selected;
}
export function campSpot(x,y,w,boxes,W,H,sky=false){
  const spots=sky?[[0,0],[24,0],[-24,0],[0,25],[0,-25],[32,12],[-32,12]]:[[0,24],[0,41],[w+18,14],[-w-18,14]];
  for(const [dx,dy] of spots){
    const u=x+dx,v=y+dy;
    if(u<w+2||v<68||u>W-w-2||v>H-15||boxes.some(b=>overlaps(b,u,v,w,12)))continue;
    boxes.push({l:u-w,r:u+w,t:v-12,b:v+12});
    return [u,v];
  }
}
