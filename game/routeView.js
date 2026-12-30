// 最初の遠征。進行フラグではなく、見えた物に一度だけ反応する表示。
import {TUNE as T} from './data/tune.js';
import {screws} from './materials.js';
const navy='#23384b',gold='#ffd45a',light='#fff4cd',mint='#86f2ce';
const tau=Math.PI*2;
function bounce(selector){
  const el=document.querySelector(selector);
  if(!el||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
  el.animate?.([{translate:'0 0'},{translate:'0 -5px',filter:'brightness(1.32)'},{translate:'0 0'}],
    {duration:420,easing:'ease-out'});
}

export function trail(g,screen,ring,S){
  let current,state;
  function dot(x,y,w,h,ink,a=0){
    g.fillStyle=ink;
    g.beginPath();g.ellipse(x,y,w,h,a,0,tau);g.fill();
  }
  function screw(x,y,size){
    g.save();g.translate(x,y);g.rotate(.57);g.scale(size,size);
    g.fillStyle=navy;g.fillRect(-3,-2,6,11);
    g.fillStyle='#a3c6d8';g.fillRect(-2,-2,4,10);
    g.fillStyle=light;g.fillRect(-3,2,6,1);g.fillRect(-3,5,6,1);
    dot(0,-3,6,4,navy);dot(0,-4,5,3,'#ecfaff');dot(0,-4,3,1,navy);
    g.restore();
  }
  function steps(a,b,t,n=4){
    const dx=b.x-a.x,dy=b.y-a.y,h=Math.hypot(dx,dy)||1;
    for(let i=0;i<n;i++){
      const d=Math.min(.84,(.82+i*.54)/h),q=(i%2?1:-1)*.105/h;
      const [x,y]=screen(a.x+d*dx+dy*q,a.y+d*dy-dx*q);
      const angle=Math.atan2(dy,dx);
      const lit=Math.sin(5*t-i)>.4;
      dot(x,y,4,2.5,'#73462aa8',angle);
      dot(x,y-1,3,1.8,lit?light:'#edb954',angle);
    }
  }
  function badge(x,y){
    g.save();g.translate(x,y);g.rotate(.7);
    dot(0,0,13,13,navy);
    g.strokeStyle=gold;g.lineWidth=4;g.lineCap='round';g.beginPath();
    g.moveTo(0,7);g.lineTo(0,-3);g.stroke();
    g.beginPath();g.arc(0,-6,4,-.36,Math.PI+.36);g.stroke();
    dot(0,7,1,1,navy);g.restore();
  }
  function sky(sim,hero){
    const {s,industry:I}=sim,r=s.run,b=s.bv;
    // 使えるのは納品済みの共有在庫だけ。通常巣・個体情報・予測撃破は見ない。
    for(let i=0;i<2;i++){
      const n=sim.resNodes[i];
      if(s.first.found&(1<<i)){
        if(!state.seen[i])state.seen[i]=s.t+.001;
        if(s.t-state.seen[i]<3.2)ring(n.x,n.y,2.9+.25*Math.sin(s.t*4),gold);
      }
      if(!I.check(n,5)&&(S.card===5||s.t<state.readyUntil)){
        g.setLineDash([4,4]);ring(n.x,n.y,2.3,mint);g.setLineDash([]);
      }
    }
    const load=screws(r.pouch)>0?hero:b.st===2&&b.res<2&&b.carry?b:null;
    if(load){
      const [x,y]=screen(load.x,load.y,1);
      screw(x+9,y-10,.97);
    }
    if(!s.wave&&!s.turrets.some(t=>t.type===-1)){
      // 組み立て例は入口より先。道が変われば新しい方角だけが光る。
      const [x,y]=sim.at(sim.trip.lane(),9);
      if((s.t<6||S.card===6)&&!sim.canBuild(x,y,6)){
        ring(x,y,1.05,light);
        if(!state.blocks){state.blocks=true;bounce('#rail [data-page="2"]');}
      }
    }
    if(s.phase)return;
    const ready=sim.resNodes.slice(0,2).some(n=>!I.check(n,5));
    if(!state.factory&&ready){
      state.factory=true;state.readyUntil=s.t+4;
      if(S.page!==2)bounce('#rail [data-page="2"]');
    }
    if(state.factory&&ready&&S.page===2&&!state.card){
      state.card=true;bounce('#cards [data-card="5"]');
    }
  }
  function ground(sim,p,hero){
    const {s,arsenal:B,economy:E}=sim,{run:r,t}=s;
    const near=q=>Math.hypot(q.x-hero.x,q.y-hero.y);
    const v=sim.vein(hero.x,hero.y);
    if(v&&v.res<2&&r.stock[v.node]&&s.piles[v.node]<T.pileMax){
      const n=v.hits%T.mineHits;
      const [x,y]=screen(v.x,v.y,1.28);
      for(let j=0;j<T.mineHits;j++){
        const a=x+(j-(T.mineHits-1)*.5)*6;
        dot(a,y,3,3,navy);
        dot(a,y,2,2,j<n||!n&&v.hits&&s.mineCd>.1?gold:'#7896a6');
      }
    }
    if(E.home()&&!state.bought&&s.trip.ranks.some((_,i)=>E.price(i)<=r.coins)){
      state.bought=true;state.shop=t+2.4;bounce('#wallet');
    }
    if(t<state.shop&&E.home())badge(...screen(sim.home.x,sim.home.y+1.25,1.05));
    if(s.wave>1)return;
    const carrying=screws(r.pouch);
    if(carrying){
      const [x,y]=screen(hero.x,hero.y,.83);
      screw(x+22,y,1.24);
      g.fillStyle=navy;g.font='bold 12px sans-serif';g.fillText(String(carrying),x+31,y+6);
    }
    if(r.alert===2&&r.sector===1)return;
    const approaching=!s.wave&&sim.raids.warning()||s.wave===1&&r.sector;
    if(approaching&&!s.trip.warning){
      const lane=sim.trip.lane(),at=r.sector===1?6:11;
      const [x,y]=sim.at(lane,at);
      if(!state.warn)state.warn=t+3;
      if(t<state.warn&&near({x,y})>3.6)steps(hero,{x,y},t,3);
      if(near({x,y})<8)ring(x,y,.83+.06*Math.sin(t*20),'#f1ab49bb');
    }else if(carrying&&!E.home())steps(hero,sim.home,t);
    if(s.wave||sim.raids.warning())return;
    if(!B.count()&&near(p.gate)<4.4){
      // 相棒の設備で塞がった場合は近くの空き地へ。判定は実際の足元と同じ。
      const pad=[p.gate,p.mouse,{x:p.mouse.x,y:p.mouse.y+1}].find(o=>!B.canDrop(o.x,o.y));
      if(pad){
        g.globalAlpha=.72;g.setLineDash([5,4]);ring(pad.x,pad.y,.57,'#ffe3a1');g.setLineDash([]);
        g.globalAlpha=1;
      }
      if(!state.hop&&!B.canDrop(Math.round(hero.x*10)/10,Math.round(hero.y*10)/10)){
        state.hop=true;bounce('#place i');bounce('#place2 i');
      }
    }
    if(!s.first.found&&!carrying){
      if(near(p.mouse)<3.3&&!state.shake)state.shake=t+2.2;
      if(near(p.mouse)<5){
        steps(p.mouse,p.pig,t);
        if(t<state.shake){
          const [x,y]=screen(p.mouse.x+p.side*1.93,p.mouse.y+.16);
          for(let i=-1;i<=1;i++)dot(x+i*4,y-4,2,6,i?'#4c9635':'#a7dc49',i*.65+.3*Math.sin(t*14));
        }
      }
      if(near(p.pig)<5.4){
        if(!B.canTrap(0,p.trap.x,p.trap.y)||!B.canTrap(1,p.trap.x,p.trap.y))ring(p.trap.x,p.trap.y,.36,'#f3bc77a0');
        for(const q of [.23,.49,.72,.88]){
          const [x,y]=screen(p.trap.x+(p.entry.x-p.trap.x)*q,p.trap.y+(p.entry.y-p.trap.y)*q);
          screw(x,y+Math.sin(5*t-6*q),.47+.3*q);
        }
      }
      if(near(S.map.spawn)<2)for(const i of [0,1]){
        const [x,y]=screen(S.map.cx-p.side*(3.6+i*.84),S.map.spawn.y+.14*i);
        screw(x,y,.52);
      }
    }
  }
  return sim=>{
    if(!sim.first||sim.s.phase||sim.s.trip.warning||sim.s.run.request)return;
    if(current!==sim){
      current=sim;state={seen:[],readyUntil:0};
    }
    const r=sim.s.run,hero={x:r.heroX,y:r.heroY};
    g.save();
    if(S.view==='kami')sky(sim,hero);
    else ground(sim,sim.first,hero);
    g.restore();
  };
}

// 同じ短いノイズに金属音と低い巻き上げ音のフィルターをかける。
export function ratchet(ctx,noise,kind){
  const box=kind==='box',pop=kind==='pop';
  for(let i=0;i<(box?3:pop?2:1);i++){
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
    src.buffer=noise;src.playbackRate.value=box?.55:pop?1.5:1;
    filter.type='bandpass';filter.frequency.value=box?470+i*50:pop?2100+i*700:930;
    gain.gain.value=box?.22:pop?.32:.15;
    src.connect(filter);filter.connect(gain);gain.connect(ctx.destination);src.start(ctx.currentTime+i*(box?.12:.052));
  }
}
