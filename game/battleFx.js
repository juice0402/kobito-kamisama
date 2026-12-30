import {TUNE} from './data/tune.js';
import {targetRings,groundSlam,counter} from './finishView.js';
import {combatFocus} from './battleFocus.js';
import {signalRing,silhouettes} from './fieldMarks.js';
import {trail,ratchet} from './routeView.js';
// 拠点の目印、攻撃予告と着弾。両視点とも地面の座標から毎フレーム投影する。
import {cue,stars,ping} from './coopView.js';
import { fieldHints } from './farmView.js';
import { terrainFx } from './supportView.js';
import { captainSignals } from './captainView.js';
// 地域の外周ににじむ光。攻撃の赤い実線や残り時間とは違う、切れ目のある柔らかい印。
const glow={ice:'#c2fdff',lava:'#ffca6b',jungle:'#ebff93',ruins:'#f7d4ff'};
function crest(color){
  const tile=document.createElement('canvas');
  tile.width=tile.height=256;
  const g=tile.getContext('2d');
  g.translate(128,128);
  const haze=g.createRadialGradient(0,0,64,0,0,128);
  haze.addColorStop(0,color+'00');haze.addColorStop(.63,color+'42');
  haze.addColorStop(.77,color+'80');haze.addColorStop(1,color+'00');
  g.fillStyle=haze;
  for(let i=0;i<4;i++){
    g.rotate(Math.PI/2);
    g.beginPath();g.moveTo(0,0);g.arc(0,0,128,.11,Math.PI/2-.11);g.fill();
    g.fillStyle=color+'dc';g.beginPath();
    g.moveTo(100,0);g.lineTo(113,-8);g.lineTo(126,0);g.lineTo(113,8);g.fill();
    g.fillStyle=haze;
  }
  return tile;
}
export function battleFx(canvas,S,views) {
  const g=canvas.getContext('2d');
  const halos=new Map();
  let sites=[];
  function drawSites(sim){
    sites.forEach((n,i)=>{
      if(sim.trip.cleared(i))return;
      const [x,y]=screen(n.x,n.y);
      const [ax,ay]=screen(n.x+n.rad,n.y), [bx,by]=screen(n.x,n.y+n.rad);
      const w=Math.hypot(ax-x,bx-x), h=Math.hypot(ay-y,by-y);
      if(x+w<0||x-w>canvas.width||y+h<0||y-h>canvas.height)return;
      if(!halos.has(n.biome))halos.set(n.biome,crest(glow[n.biome]));
      g.drawImage(halos.get(n.biome),x-w,y-h,2*w,2*h);
    });
  }
  let current, idle, bolts=0, impacts=0, flashes=[], cores=0;
  const screen=(x,y,height=.06)=>{
    const [X,Z]=S.world.toWorld(x,y);
    return views.C.project({x:X,y:height,z:Z});
  };
  const ring=(x,y,r,color,amount=1)=>{
    const [u,v]=screen(x,y),[p,q]=screen(x+r,y),[i,j]=screen(x,y+r);
    // カメラの向きは0か90度。画面上の円でなく地面の円を使う。
    g.beginPath();
    g.ellipse(u,v,Math.hypot(p-u,i-u),Math.hypot(q-v,j-v),0,-Math.PI/2,Math.PI*(2*amount-.5));
    g.lineWidth=2.5; g.strokeStyle=color; g.stroke();
  };
  const route=trail(g,screen,ring,S);
  const focus=combatFocus();
  const hints=fieldHints(g,screen,ring,S);
  function light(x,y,f) {
    const [u,v]=screen(x,y);
    g.globalAlpha=f;
    const h=Math.min(210,Math.max(42,v));
    g.beginPath(); g.moveTo(u,v-h);
    for(let i=1;i<=7;i++) g.lineTo(u+(i%2?9:-8),v-h+i*h/8);
    g.lineTo(u,v); g.lineJoin='bevel';
    for (const [width,color] of [[9,'#ffd13eab'],[4,'#fffbd8']]) {
      g.lineWidth=width;g.strokeStyle=color;g.stroke();
    }
    ring(x,y,3-2*f,'#fffadc');
  }
  // 地上では足跡・蒸気と短い演出が動く。全体図の再出現秒は毎秒だけ更新。
  const sweeping=sim=>S.view!=='kami'||sim.s.farm.big||sim.s.trip.arena>=0;
  return (sim,dt)=>{
    const {trip:a}=sim.s;
    if (current!==sim) {
      current=sim; idle=null; bolts=impacts=cores=0; flashes=[];
      sites=S.map.nodes.filter(n=>n.kind==='boss');
    }
    if (a.bolt && a.bolt.id!==bolts) { bolts=a.bolt.id; flashes.push({...a.bolt,bolt:true,t:1}); }
    if (a.impact && a.impact.id!==impacts) { impacts=a.impact.id; flashes.push({...a.impact,t:1}); }
    if (sim.s.cores>cores) {
      cores=sim.s.cores;
      const node=sites[a.route[cores-1]];
      flashes.push({x:node.x,y:node.y,core:true,t:1});
    }
    if(sim.coop.mode>1)for(const ev of sim.s.ev)if(ev.k==='link')flashes.push({...ev,t:1});
    const hasCaptain=sim.s.enemies.some(e=>e.cap);
    S.labels=null;
    if (!S.playing) {
      idle=null; if(!canvas.hidden) canvas.hidden=true;
      return;
    }
    if(canvas.hidden) canvas.hidden=false;
    if(canvas.width!==innerWidth || canvas.height!==innerHeight) {
      canvas.width=innerWidth; canvas.height=innerHeight;
    }
    S.battleFocus=focus(sim.s,dt,S.view==='kami');
    // 静止時に加護を毎コマ描き直さない。地上は追従カメラが止まったときだけ再利用。
    const r=sim.s.run;
    if(!sweeping(sim)&&!r.request&&!a.warning&&!a.opening&&!flashes.length&&!hasCaptain&&!r.belts.length&&!r.stations.length&&!r.alert&&!a.rigs.length){
      const [x,y]=screen(r.heroX,r.heroY);
      const key=[S.view,canvas.width,canvas.height,Math.round(x),Math.round(y),cores,a.route,sim.raids.warning(),S.card,S.page,sim.s.res,sim.s.first.found,r.pouch,sim.s.bv.st,sim.s.turrets.length,Math.floor(sim.s.t),sim.s.farm.engaged,sim.s.farm.until].join();
      if(idle===key)return;
      idle=key;
    }else idle=null;
    g.clearRect(0,0,canvas.width,canvas.height);
    S.markBoxes=silhouettes(sim.s,screen,S.view==='kami');
    drawSites(sim);
    terrainFx(g,sim,screen,ring,S);
    // 全体図には道しるべを出さない。地上の道の矢印（襲撃が来る道の予告）は残す。
    if(S.view!=='kami')route(sim);
    hints(sim,dt);
    cue(g,sim,screen,ring,S);
    if(hasCaptain) S.labels=captainSignals(g,sim,screen,ring,S.view==='kami');
    const w=a.warning;
    const exposed=a.opening&&sim.s.enemies.find(e=>e.kind===2);
    if(exposed)counter(g,exposed,a.opening,screen,ring,S.view==='kami');
    for(const f of flashes) {
      g.globalAlpha=f.t;
      if(f.k==='link')stars(g,...screen(f.x,f.y),f.t,S.view==='kami');
      else if(f.form!==undefined)groundSlam(g,f,screen,ring);
      else if(f.bolt) light(f.x,f.y,f.t);
      else {
        ring(f.x,f.y,.4+(1-f.t)*2,f.core?'#fff5a3':'#ff5631');
        const [u,v]=screen(f.x,f.y);
        g.fillStyle=f.core?'#79faff':'#ffbe65';
        for(let i=0;i<12;i++){
          const d=(1-f.t)*42, k=i*Math.PI/6;
          g.fillRect(u+Math.cos(k)*d-2,v+Math.sin(k)*d-2,5,5);
        }
      }
      f.t-=dt*(f.core?1.1:f.k==='link'?1.73:2.4);
    }
    g.globalAlpha=1;
    if(flashes.length) flashes=flashes.filter(f=>f.t>0);
    if(r.request)signalRing(g,screen,r.request,S.view==='kami',S.markBoxes);
    // 反撃、落雷、合図、連携の上に危険範囲と着弾までの目盛りを置く。
    if(w)targetRings(g,w,screen,ring);
  };
}

// 短いブリキの衝突音。連続撃破は同じノイズの響きだけ変える。音源は同時に増やさない。
export function toyClicks() {
  let ctx,noise,last=-2,combo=0,warned,battle,pending,impact,wasOpen=false;
  function unlock(){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio||ctx)return;
    try{
      ctx=new Audio();
      noise=ctx.createBuffer(1,Math.ceil(.085*ctx.sampleRate),ctx.sampleRate);
      const x=noise.getChannelData(0);
      for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*(1-i/x.length)**4;
      ctx.resume().catch(()=>{});
    }catch {ctx=null;}
  }
  window.addEventListener('pointerdown',unlock,{once:true});
  return (s,ground)=>{
    if(ctx?.state!=='running'||document.hidden)return;
    const link=s.ev.some(e=>e.k==='link');
    if(link||s.ev.some(e=>e.k==='open'))ping(ctx,link);
    if(!s.wave&&s.left<=TUNE.raidLead&&warned!==s){warned=s;ratchet(ctx,noise,'box');}
    const a=s.trip;
    if(battle===s){
      if(a.warning&&!pending)ratchet(ctx,noise,'box');
      if(a.impact?.id!==impact&&a.impact)ratchet(ctx,noise,'hit');
      if(a.opening&&!wasOpen&&!link)ping(ctx,true);
    }
    battle=s;pending=!!a.warning;impact=a.impact?.id;wasOpen=!!a.opening;
    if(!ground)return;
    const strike=s.ev.find(e=>(e.k==='hit'||e.k==='pop')&&e.res<2);
    if(strike)ratchet(ctx,noise,strike.k);
    const n=s.ev.filter(e=>e.k==='coin').length;
    if(!n||ctx.currentTime-last<.09)return;
    combo=ctx.currentTime-last<1.1?Math.min(5,combo+n):0;last=ctx.currentTime;
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
    filter.type='bandpass';filter.frequency.value=1150+combo*220;filter.Q.value=1.45;
    gain.gain.value=.23;src.buffer=noise;
    src.connect(filter);filter.connect(gain);gain.connect(ctx.destination);src.start();
  };
}
