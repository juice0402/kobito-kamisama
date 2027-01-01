// 画面上の道しるべと連携の演出。サーバーに描画物を渡さない。
import {TUNE as T} from './data/tune.js';
const navy='#142840',gold='#ffd45a',cream='#fff9da',mint='#89f1c2',orange='#ffad59';
const cut={5:'ひも切れ',6:'電池なし',7:'太鼓破れ'};
export function cue(g,sim,screen,ring,S){
  const {s,coop}=sim;
  if(coop.mode===1||s.phase||s.trip.warning)return;
  const sky=S.view==='kami',r=s.run;
  const m=coop.mark();
  if(m){
    const [x,y]=screen(m.x,m.y),[a,b]=screen(m.x-m.dy,m.y+m.dx),[p,q]=screen(m.x+m.dx,m.y+m.dy);
    g.save();
    g.transform(a-x,b-y,p-x,q-y,x,y);
    g.globalAlpha=.78;g.fillStyle=navy;g.fillRect(-1.18,-.27,2.36,.54);
    g.fillStyle=gold;
    for(let i=-1.15;i<1;i+=.55){
      g.beginPath();g.moveTo(i,-.23);g.lineTo(i+.27,-.23);
      g.lineTo(i+.49,.23);g.lineTo(i+.22,.23);g.fill();
    }
    g.restore();
  }
  if(sim.raids.warning()||r.request||r.alert===2||S.ask!=null||s.enemies.some(e=>e.kind===2))return;
  if(sky)return; // 全体図に方向の矢印は出さない
  const den=coop.drill && s.t>=35&&s.t<43 && s.farm.camps.find(c=>c.kind===6&&!c.back);
  if(!den && (s.relay.rest<=s.t||r.alert||s.farm.engaged))return;
  const dist=p=>Math.hypot(r.heroX-p.x,r.heroY-p.y);
  let best=den,score=Infinity,icon='ϟ';
  if(!den){
    const consider=(p,priority,mark)=>{
      const d=dist(p);
      if(d<1.65||d>19||d*priority>=score)return;
      score=d*priority;best=p;icon=mark;
    };
    if(!sky){
      for(const c of s.farm.camps)if(c.toys.length)consider(c,c.kind>=6?.7:1.2,'✦');
      for(const v of sim.veins)if(v.res>1||r.stock[v.node])consider(v,r.stock[v.node]&&s.res[0]+s.res[1]<4?.58:1.3,'⬡');
    }
    if(coop.drill){
      const [x,y]=sim.at(sim.trip.lane(),11);
      if(!sim.arsenal.canDrop(x,y))consider({x,y},sky?.6:1.1,'⌖');
    }
  }
  if(!best||dist(best)<1.5)return;
  const [x,y]=screen(r.heroX,r.heroY),[a,b]=screen(best.x,best.y);
  const ang=Math.atan2(b-y,a-x),d=Math.min(sky?32:65,Math.hypot(b-y,a-x));
  const u=x+Math.cos(ang)*d,v=y+Math.sin(ang)*d;
  if(u<18||v<115||u>innerWidth-18||v>innerHeight-(sky?152:220))return;
  g.save();g.translate(u,v);g.rotate(ang);
  g.fillStyle=navy;g.strokeStyle=gold;g.lineWidth=1.5;
  g.beginPath();g.arc(0,0,10,.45,Math.PI*2-.45);g.lineTo(16,0);g.closePath();g.fill();g.stroke();
  g.rotate(-ang);g.fillStyle=cream;g.textAlign='center';g.font='bold 14px sans-serif';g.fillText(icon,0,5);g.restore();
}
export function sign(sim,e,sky,card){
  const c=e.cap,z=sim.s.relay;
  if(sim.coop.mode===1)return '';
  if(c.broken && cut[e.kind])return sky?'×'+['紐','磁','鼓'][e.kind-5]:cut[e.kind];
  if(e.kind===5&&z.first===e.id && !c.weak && sim.s.t-z.born<4 && !sim.s.trip.warning && !sim.s.run.request)
    return sky?card>=0?'札を外してタップ':'印をタップで増援ストップ':'ひもに近づくと増援ストップ';
  return '';
}
export function pass(g,e,x,y,sky){
  const c=e.cap;
  if(!c.who||!c.weak||e.hp<=0)return;
  const other=sky?1:2,ready=c.who===other;
  const col=ready?(sky?orange:mint):cream;
  g.save();g.translate(x,y);
  if(ready && (sky?c.tap>0:c.contact))g.globalAlpha=.46;
  g.beginPath();g.arc(0,0,11,0,Math.PI*2);g.fillStyle=navy;g.fill();
  g.beginPath();g.arc(0,0,10,-Math.PI/2,-Math.PI/2+Math.PI*2*c.weak/T.comboTime);
  g.strokeStyle=col;g.lineWidth=2.5;g.stroke();
  g.fillStyle=col;g.font='900 12px sans-serif';g.textAlign='center';
  g.fillText(ready?(sky?'O':'P'):'➜',0,4);g.restore();
}
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
export function stars(g,x,y,f,sky){
  // 両役の色が交差した後だけ星と装甲が飛ぶ。危険範囲と隊長の名前を隠さない。
  const quiet=reduced?.matches,age=1-f,beat=quiet?.33:Math.max(0,(age-.21)/.79);
  g.save();g.translate(x,y-(sky?8:17));g.scale(sky?.76:1,sky?.76:1);
  g.globalAlpha=Math.min(1,f*2);
  if(quiet||age<.39){
    const d=quiet?7:Math.max(0,1-age/.26)*44;
    for(const dir of [-1,1]){
      g.save();g.scale(dir,1);g.rotate(-.31);
      g.fillStyle=dir<0?mint:orange;
      g.strokeStyle=navy;g.lineWidth=1.6;
      g.beginPath();g.moveTo(d,-5);g.lineTo(d+13,-5);g.lineTo(d+19,0);g.lineTo(d+13,5);g.lineTo(d,5);g.closePath();
      g.fill();g.stroke();g.fillStyle=cream;g.fillRect(d+3,-3,9,2);
      if(!quiet)g.fillRect(d+23,-1,10,3);
      g.restore();
    }
  }
  if(beat>0){
    const rad=Math.sqrt(beat);
    for(let i=0;i<8;i++){
      g.rotate(Math.PI/4);
      g.save();g.translate(0,-7-(i%2?29:45)*rad);g.rotate(beat*3.1);
      if(i%2){
        g.fillStyle=navy;g.fillRect(-5,-4,12,8);
        g.fillStyle=i%4===1?mint:orange;g.fillRect(-4,-4,9,6);
        g.fillStyle=cream;g.fillRect(-3,-4,7,2);
      }else{
        g.fillStyle=gold;g.lineWidth=1.5;g.strokeStyle='#813e20';g.beginPath();
        for(let j=0;j<10;j++){
          const d=(j%2?4:9)*(1-.42*beat);
          g.lineTo(d*Math.sin(j*Math.PI/5),-d*Math.cos(j*Math.PI/5));
        }
        g.closePath();g.fill();g.stroke();
      }
      g.restore();
    }
    if(!quiet&&beat<.32){
      g.fillStyle=cream;
      g.fillRect(-12,-2,24,4);g.fillRect(-2,-12,4,24);
    }
  }
  g.restore();
}
// 同じ瞬間の複数成立はまとめる。初撃と追撃が同一配信内でも二音で鳴る。
export function ping(ctx,linked){
  for(const hz of linked?[660,990]:[660]){
    const tone=ctx.createOscillator(),gain=ctx.createGain();
    const t=ctx.currentTime+(hz===990?.034:0);
    tone.frequency.value=hz;gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(.066,t+.007);
    gain.gain.exponentialRampToValueAtTime(.0001,t+(linked?.31:.12));
    tone.connect(gain);gain.connect(ctx.destination);tone.start(t);tone.stop(t+.33);
  }
}
