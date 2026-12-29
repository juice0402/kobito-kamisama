// 演出だけを各端末で生成する。非表示の兵の座標や個体数を参照しない。
import {royals,zones} from './royals.js';
import {cargoKey,express} from './mods.js';
import {TUNE} from './data/tune.js';

const cream='#fff6d8',mint='#8ffadd',navy='#162841',gold='#ffd45a';
const hues=['#ffbc34','#9fe7ff','#bbf856','#ff8152'];
export function targetRings(g,w,screen,ring){
  const progress=1-w.left/w.duration, id=w.form%4;
  g.save();
  for(const o of zones(w)){
    ring(o.x,o.y,o.r,'#ac122f');
    g.fillStyle='rgba(238,30,59,'+(.21+progress*.2)+')';g.fill();
    ring(o.x,o.y,o.r,cream,progress);
    ring(o.x,o.y,o.r*.85,'#ff4a46');
  }
  const [x,y]=screen(w.x,w.y);
  g.fillStyle=cream;g.strokeStyle='#8f1930';g.lineWidth=4;
  g.textAlign='center';g.font='bold 18px sans-serif';
  const glyph=(royals[id]?.[3]||'')+'!';
  g.strokeText(glyph,x,y+7);g.fillText(glyph,x,y+7);
  g.restore();
}
export function groundSlam(g,f,screen,ring){
  const tint=hues[f.form%4],u=1-f.t;
  for(const o of zones(f)){
    ring(o.x,o.y,o.r*(.35+.65*u),tint);
    const [x,y]=screen(o.x,o.y);
    g.fillStyle=tint;
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3;
      g.fillRect(x+Math.cos(a)*u*38-2,y+Math.sin(a)*u*27-2-48*u*f.t,4,6);
    }
  }
}
export function counter(g,e,opening,screen,ring,sky){
  g.save();
  const q=opening/TUNE.openingTime;
  ring(e.x,e.y,sky?2.53:1.86,navy);
  ring(e.x,e.y,sky?2.53:1.86,mint,q);
  const [x,y]=screen(e.x,e.y);
  g.fillStyle=mint;g.strokeStyle=navy;g.lineWidth=4;
  g.font='bold 14px sans-serif';g.textAlign='center';
  g.strokeText('反撃',x,y+18);g.fillText('反撃',x,y+18);
  g.restore();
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
