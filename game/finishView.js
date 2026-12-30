// 演出だけを各端末で生成する。非表示の兵の座標や個体数を参照しない。
import {zones} from './royals.js';
import {cargoKey,express} from './mods.js';
import {TUNE} from './data/tune.js';

const cream='#fff6d8',mint='#8ffadd',navy='#162841',gold='#ffd45a';
const hues=['#eb9b80','#9fe7ff','#98e8a7','#ff8152'];
// 同じ向きの楕円をひとつのパスにする。重なる所でも透明度を足さない。
export function danger(g,areas,screen,progress,soft=false){
  g.save();
  g.beginPath();
  for(const {x,y,r} of areas){
    const [u,v]=screen(x,y),[p,q]=screen(x+r,y),[i,j]=screen(x,y+r);
    const a=Math.hypot(p-u,i-u),b=Math.hypot(q-v,j-v);
    g.moveTo(u+a,v);g.ellipse(u,v,a,b,0,0,2*Math.PI);
  }
  g.fillStyle='rgba(218,12,48,'+((soft?.085:.226)+progress*(soft?.095:.187))+')';
  g.fill();
  if(areas.length===1){g.lineWidth=2;g.strokeStyle='#b5243f';g.stroke();}
  g.restore();
}
export function targetRings(g,w,screen,ring){
  const progress=Math.min(1,1-w.left/w.duration);
  danger(g,zones(w),screen,progress);
  const r=Math.min(.67,w.r*.59);
  const v=w.move===8?1.85:0;
  // 複線の間は安全。時計も左右の線路の上にだけ載せる。
  for(const d of v?[-v,v]:[0]){
    const x=w.x+(d?d*Math.cos(w.ang):0),y=w.y-(d?d*Math.sin(w.ang):0);
    ring(x,y,r,'#942039');ring(x,y,r,cream,progress);
  }
}
export function groundSlam(g,f,screen,ring){
  const tint=hues[f.form%4],u=1-f.t;
  const spots=zones(f),step=Math.max(1,Math.ceil(spots.length/8));
  for(let k=0;k<spots.length;k+=step){
    const o=spots[k];
    const [x,y]=screen(o.x,o.y);
    g.fillStyle=tint;
    for(let j=0;j<5;j++){
      const a=j*Math.PI*.4;
      g.fillRect(x+Math.cos(a)*u*34-2,y+Math.sin(a)*u*25-2-46*u*f.t,4,6);
    }
  }
}
export function counter(g,e,opening,screen,ring,sky){
  const q=opening/TUNE.openingTime;
  ring(e.x,e.y,sky?2.53:1.86,navy);
  ring(e.x,e.y,sky?2.53:1.86,mint,q);
}
// 直近の引き取り時刻から荷箱の位置を算出。描画完了による再納品はしない。
export function parcel(g,s,i,path,sky,screen){
  const r=s.run,slot=r.belts.indexOf(i),stamp=r[cargoKey(slot)];
  if(!stamp||path.length<2)return;
  const fast=express(r,slot),u=(s.t-(stamp-1)/10)/(fast?.83:1.12);
  if(u<0||u>=1)return;
  const f=(1-u)*(path.length-1),j=Math.min(path.length-2,Math.floor(f));
  const [ax,ay]=path[j],[bx,by]=path[j+1];
  const [x,y]=screen(ax+(bx-ax)*(f-j),ay+(by-ay)*(f-j));
  g.save();g.translate(x,y);if(sky)g.scale(.68,.68);
  g.fillStyle=fast?mint:gold;g.strokeStyle=navy;g.lineWidth=2;
  g.beginPath();g.roundRect(-8,-7,16,14,3);g.fill();g.stroke();
  g.fillStyle=navy;g.fillRect(-6,-2,12,4);g.fillRect(-6,-5,4,10);
  g.restore();
}
export function captainCue(g,e,toy,screen,ring,sim){
  const c=e.cap,ratio=c.active/TUNE.effectTime,d=sim.captains.radius;
  const [x,y]=screen(e.x,e.y);
  g.save();g.globalAlpha=.74;
  if(toy.id==='train'){
    g.setLineDash([4,5]);g.strokeStyle=cream;g.lineWidth=3;
    g.beginPath();g.moveTo(x,y);
    for(let i=1;i<=6;i++)g.lineTo(...screen(...sim.at(e.r,Math.max(0,e.p-i*.7))));
    g.stroke();
  }else if(toy.id==='magnet'||toy.id==='drum'){
    ring(e.x,e.y,d*(toy.id==='magnet'?ratio:1-ratio),toy.id==='magnet'?mint:gold);
  }else if(toy.id==='ink'){
    ring(e.x,e.y,d,'#b892f1');g.fillStyle='#6841bc50';g.fill();
  }else if(toy.id==='yo'){
    const v=Math.sin(Math.PI*ratio)*d;
    ring(e.x,e.y,v,cream);
  }else if(toy.id==='doll'){
    g.fillStyle=mint;
    for(const i of [-1,1]){
      const px=x+i*14,py=y-23-(1-ratio)*21;
      g.fillRect(px-5,py-2,10,4);g.fillRect(px-2,py-5,4,10);
    }
  }else if(toy.id==='bear'||toy.id==='box'){
    ring(e.x,e.y,1.56*(1-ratio),cream);
  }
  g.restore();
}
