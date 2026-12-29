import {parcel} from './finishView.js';
import {T,bx} from '../engine/core.js';
import {GRACE} from './data/builds.js';

const brass=0xffbd41,blue=0x1f4565,cream=0xffefd7;
const palette={4:0xdb5b42,5:0xffb329,7:0xe59927,8:0xda5333,9:0x42cfdf,10:0xbd56cd,
  11:0x41bae8,12:0xf09036,14:0x5590fe,15:0xff834e,16:0x80c539,17:0x92bfc8,
  21:0xf15157,22:0x4bc7c5,23:0xf78095,26:0x73d688};
export function facility(root,id){
  const g=new T.Group(), c=palette[id],b=(...args)=>bx(g,...args);
  root.add(g);
  b(1,.21,.95,0,.105,0,blue);
  b(.89,.12,.85,0,.26,0,brass);
  b(.64,.56,.62,0,.59,0,c);
  b(.7,.14,.7,0,.9,0,cream);
  if(id===4){
    b(.55,.5,.5,0,1.18,0,0xffde4d,{emissive:0xf7b332});
    b(.84,.19,.84,0,1.5,0,c);b(.48,.19,.48,0,1.68,0,c);
    b(.41,.11,.11,0,.59,.31,cream);b(.11,.41,.11,0,.59,.31,cream);
  }else if(id===7){
    b(.87,.87,.35,0,1.21,0,c);b(.68,.68,.36,0,1.21,0,cream);
    b(.08,.31,.1,0,1.35,.22,blue);b(.22,.08,.1,.1,1.21,.22,blue);
  }else if(id===8 || id===10 || id===23) {
    b(.85,.52,.69,0,1.22,0,c);b(.46,.18,.42,0,1.57,0,brass);
    for(const d of [-1,1])b(.14,.17,.08,.2*d,1.24,.34,blue);
  }else if([11,12,17,26].includes(id)) {
    for(const d of [-1,1]) {
      b(.23,.5+d*.14,.3,.19*d,1.16+d*.07,0,c);
      b(.29,.12,.34,.19*d,1.39+d*.14,0,blue);
      b(.15,.18,.05,.17*d,.6,.32,cream);
    }
  }else if(id===21){
    for(const d of [-1,1]){b(.24,.45,.3,d*.25,1.16,0,c);b(.24,.14,.3,d*.25,1.45,0,cream);}
  }else{
    b(.3,.49,.3,0,1.12,0,blue);
    b(.61,.42,.57,0,1.44,0,c).rotation.y=.78;
    if(id===5||id===22)b(.99,.08,.18,0,1.68,0,brass);
  }
  g.userData.id=id;
  return g;
}
export function blocks(root){
  const g=new T.Group(),head=new T.Group();root.add(g);g.add(head);
  bx(g,.84,.18,.72,0,.12,0,0xd59a54);
  bx(g,.56,.33,.49,0,.36,0,0xeb6042);
  head.position.y=.59;
  bx(head,.44,.24,.68,0,.06,.12,brass);
  bx(head,.48,.25,.08,0,.06,.34,0x6c422f);
  for(const d of [-1,1])bx(head,.08,.35,.08,d*.2,.22,.25,cream);
  g.userData={head,crown:new T.Group(),grow:0};
  return g;
}
const colors=['#9aefff','#ffc746','#75b6ff','#b1ff91','#ffacd0'];
// 共有済みの区間だけを塗る。砂煙は道の折れ線に沿って進み、個体位置や数を表さない。
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
export function column(g,sim,screen,S){
  const {run:r,t}=sim.s;
  const lane=sim.trip.lane(),end=S.map.roads[lane].pts.length-1;
  const a=Math.min(end-1,[0,3.1,10,20][r.sector]),z=Math.min(end,[0,10,20,end][r.sector]);
  if(!(z>a))return;
  const urgent=r.alert===2,at=p=>screen(...sim.at(lane,p));
  g.save();
  g.beginPath();g.moveTo(...at(a));
  for(let j=Math.ceil(a);j<z;j++)g.lineTo(...at(j));
  g.lineTo(...at(z));g.lineCap='round';g.lineJoin='round';
  g.lineWidth=urgent?12:9;g.strokeStyle=urgent?'#e33b3263':'#f199294f';g.stroke();
  g.lineWidth=urgent?3.5:2.5;g.strokeStyle=urgent?'#b934359e':'#b9672091';
  g.setLineDash([4,5]);g.lineDashOffset=reduced?.matches?0:t*15;g.stroke();
  if(!reduced?.matches)for(let i=0;i<11;i++){
    const u=(t*(urgent?.39:.28)+i/11)%1;
    const [x,y]=at(z-u*(z-a)),size=3+3*(i%3===0)+3*u;
    g.globalAlpha=Math.sin(u*Math.PI)*.79;
    g.fillStyle=i%3?'#ffedc1':urgent?'#ee6647':'#cd783d';
    g.fillRect(x+Math.sin(i*4+u*6)*5-size/2,y-6*u-size*.5,size,size);
  }
  g.restore();
}
export function terrainFx(g,sim,screen,ring,S){
  const {s}=sim,r=s.run, sky=S.view==='kami';
  // 道の広い区間を表す砂ぼこり。個々の敵を追跡しない。
  if(sky&&r.sector)column(g,sim,screen,S);
  for(const i of r.belts) {
    const road=S.map.roads.find(o=>o.to===sim.resNodes[i].id);
    const p=road.pts;
    g.beginPath();p.forEach(([x,y],j)=>{const [u,v]=screen(x,y);if(j)g.lineTo(u,v);else g.moveTo(u,v);});
    g.lineWidth=sky?5:12;g.strokeStyle='#354662c2';g.stroke();
    g.setLineDash([sky?4:9,sky?6:15]);g.lineDashOffset=s.t*(sky?14:40);
    g.lineWidth=sky?2:5;g.strokeStyle='#ffce55';g.stroke();g.setLineDash([]);g.lineDashOffset=0;
    parcel(g,s,i,p,sky,screen);
  }
  for(const f of r.stations){
    if(!sky && Math.hypot(f.x-r.heroX,f.y-r.heroY)>12)continue;
    g.globalAlpha=sky?.35:.24;
    ring(f.x,f.y,sim.industry.radius(f),'#fff5af');g.globalAlpha=1;
  }
  if(sky){
    for(const f of s.trip.rigs){
      const n=sim.resNodes[f.node],[x,y]=screen(n.x,n.y);
      g.fillStyle='#10243c';g.fillRect(x-14,y-26,28,14);
      g.font='bold 10px sans-serif';g.textAlign='center';g.fillStyle='#ffe294';
      g.fillText('Lv.'+f.level,x,y-15);
    }
    return;
  }
  const [x,y]=screen(r.heroX,r.heroY);
  const top=screen(r.heroX,r.heroY,S.figures?2.12:1.69)[1];
  const h=top-9;
  const ink=colors[r.bless];
  g.beginPath();g.ellipse(x,h,19,6,0,0,Math.PI*2);
  g.lineWidth=5;g.strokeStyle='#48371b99';g.stroke();g.strokeStyle=ink;g.lineWidth=3;g.stroke();
  g.textAlign='center';g.font='bold 12px sans-serif';g.strokeStyle='#193453';g.lineWidth=4;g.fillStyle=ink;
  const label=['➤','✦','◇','❖','♥'][r.bless]+' '+GRACE[r.bless][0];
  g.strokeText(label,x,h-10);g.fillText(label,x,h-10);
}
