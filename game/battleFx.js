import {TUNE} from './data/tune.js';
import {blastTime} from './figure/impacts.js';
import * as G from './data/traps.js';
import {groundFx} from './figure/groundFx.js';
import {targetRings,groundSlam,counter} from './finishView.js';
import {combatFocus} from './battleFocus.js';
import {signalRing,silhouettes} from './fieldMarks.js';
import {trail,ratchet} from './routeView.js';
// 拠点の目印、攻撃予告と着弾。両視点とも地面の座標から毎フレーム投影する。
import {cue,stars,ping} from './coopView.js';
import { fieldHints } from './farmView.js';
import { terrainFx } from './supportView.js';
import { captainSignals } from './captainView.js';
import { reachFx } from './grab.js';
export function battleFx(canvas,S,views,scene) {
  const ground=scene?groundFx(scene,views.C):null;
  const g=canvas.getContext('2d');
  let lastBoss;
  let current, idle, bolts=0, impacts=0, flashes=[], cores=0;
  const at={x:0,y:0,z:0};   // 毎回 新しい入れ物を作らない（project は すぐ写して使うので 使い回せる）
  const screen=(x,y,height=.06)=>{
    const [X,Z]=S.world.toWorld(x,y);
    at.x=X;at.y=height;at.z=Z;
    return views.C.project(at);
  };
  // 地面だけを3Dへ。頭上の印・文字・火花は従来どおり2D。静止見本は地面を焼き込み済み。
  screen.ground=ground;
  const ring=(x,y,r,color,amount=1)=>ground?.ring(x,y,r,color,amount,g.globalAlpha,g.getLineDash());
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
  function clear(){
    idle=null;
    ground?.begin();
    g.clearRect(0,0,canvas.width,canvas.height);
  }
  const draw=(sim,dt)=>{
    const {trip:a}=sim.s;
    if (current!==sim) {
      current=sim; idle=null; bolts=impacts=cores=0; flashes=[];
      lastBoss=null;
    }
    if (a.bolt && a.bolt.id!==bolts) { bolts=a.bolt.id; flashes.push({...a.bolt,bolt:true,t:1}); }
    if (a.impact && a.impact.id!==impacts) { impacts=a.impact.id; flashes.push({...a.impact,t:1}); }
    if (sim.s.cores>cores) {
      cores=sim.s.cores;
      if(lastBoss)flashes.push({x:lastBoss.x,y:lastBoss.y,core:true,t:1});
    }
    lastBoss=sim.s.enemies.find(e=>e.kind===2);
    if(sim.coop.mode>1)for(const ev of sim.s.ev)if(ev.k==='link')flashes.push({...ev,t:1});
    const hasCaptain=sim.s.enemies.some(e=>e.cap);
    S.labels=null;
    if (!S.playing) {
      if(!canvas.hidden){clear();canvas.hidden=true;}
      return;
    }
    if(canvas.hidden) canvas.hidden=false;
    if(canvas.width!==innerWidth || canvas.height!==innerHeight) {
      canvas.width=innerWidth; canvas.height=innerHeight;
    }
    S.battleFocus=focus(sim.s,dt,S.view==='kami');
    // 静止時に加護を毎コマ描き直さない。地上は追従カメラが止まったときだけ再利用。
    const r=sim.s.run;
    if(!sweeping(sim)&&!S.grab&&!S.reach&&!r.request&&!a.warning&&!a.opening&&!flashes.length&&!hasCaptain&&!r.belts.length&&!r.stations.length&&!r.alert&&!a.rigs.length){
      const [x,y]=screen(r.heroX,r.heroY);
      const key=[S.view,canvas.width,canvas.height,Math.round(x),Math.round(y),cores,a.route,sim.raids.warning(),S.card,sim.s.res,sim.s.first.found,r.pouch,sim.s.bv.st,sim.s.turrets.length,Math.floor(sim.s.t),sim.s.farm.engaged,sim.s.farm.until].join();
      if(idle===key)return;
      idle=key;
    }else idle=null;
    g.clearRect(0,0,canvas.width,canvas.height);
    ground?.begin(S.world);
    S.markBoxes=silhouettes(sim.s,screen,S.view==='kami');
    terrainFx(g,sim,screen,ring,S);
    // オペレーターが つまんでいる間だけ：置ける地面と 重ねられる相手
    if(S.grab&&S.view==='kami')reachFx(S.grab,ground,S.time||0);
    // えらんだ塔の「とどく輪」（置けない所では灰色）
    if(S.reach&&S.view==='kami')ground?.ring(S.reach.x,S.reach.y,S.reach.r,S.reach.bad?'#c9d3dc':'#86f2ce',1,S.reach.bad?.55:.95,null,2.5);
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
    // 地面どうしが重なる時は危険範囲と時計を最後に描く。
    if(w)targetRings(g,w,screen,ring);
    ground?.end();
  };
  draw.clear=clear;
  draw.warm=()=>ground?.warm();   // 足元の予告のシェーダーを、出撃のはじめに先に作らせる
  return draw;
}

// 玩具の衝突音。最初のタッチで一度だけ作り、同じ瞬間の命中は重い一音にまとめる。
function makeHits(ctx,noise){
  const x=noise.getChannelData(0),rate=ctx.sampleRate;
  // 連射、破裂、氷、放電、火・毒、刃。叩いた直後の減衰とノイズの割合を変える。
  return [[.064,790,.085,.069],[.244,203,.123,.071],[.108,1740,.052,.028],
    [.087,1030,.045,.071],[.105,339,.028,.094],[.094,570,.072,.055],
    [.124,562,.075,.042],[.111,358,.072,.049],[.098,1140,.057,.025]].map(([time,hz,tone,hiss],id)=>{
    const clip=ctx.createBuffer(1,Math.ceil(time*rate),rate),out=clip.getChannelData(0);
    for(let i=0;i<out.length;i++){
      const t=i/rate,f=t/time,phase=t*hz*(1-.33*f)*2*Math.PI;
      const ring=Math.sin(phase)+.35*Math.sin(phase*2.38);
      // 大砲の木箱が鳴る低い余韻、刃の擦れ、カチッとはまる2段の留め具。
      let tail=0;
      if(id===1)tail=.096*Math.sin(2*Math.PI*(93*t+1.2*(1-Math.exp(-43*t))))*(1-f)**2;
      if(id===3||id===5)tail=.033*Math.sin(phase*(id===3?1.52:1.9))*Math.sin(Math.PI*f)*(1-f);
      if(id>=6&&t>.037)tail=.086*Math.sin((t-.037)*hz*9)*(1-f)**2;
      out[i]=Math.min(1,t*1450)*(tone*ring*(1-f)**3+hiss*(x[i]||0)+tail);
    }
    return clip;
  });
}
function voice(h){
  const id=h.trap;
  if(h.gun===2||id===G.ROCKET||id===G.VENT)return 1;
  if(h.gun===4||id===G.ICE||h.weak)return 2;
  if(h.gun===3||id===G.COIL||id===G.MIRROR)return 3;
  if(h.gun===5||id===G.FLAME||id===G.TOXIN)return 4;
  if(h.gun>=6||id===G.SAW||id===G.SPRING)return 5;
  return 0;
}
export function nearestHit(s,contacts){
  let best,score=-1;
  const n=s.shots.length;
  for(let i=0;i<n+(contacts?.count||0);i++){
    const h=i<n?s.shots[i]:contacts.items[i-n];
    if(!h.hit||h.trap===undefined&&h.gun===undefined&&h.buddy!==1)continue;
    const dx=h.ex-s.run.heroX,dy=h.ey-s.run.heroY,d=dx*dx+dy*dy;
    if(d>81)continue;
    const priority=(h.weak?6:h.finish?4:voice(h)===1?3:h.ultra?2:1)-d/90;
    if(priority>score){best=h;score=priority;}
  }
  return best;
}

// 連続撃破は同じノイズの響きだけ変える。警告・連携・コインの音を優先。
export function toyClicks() {
  let ctx,noise,last=-2,combo=0,warned,battle,pending,impact,wasOpen=false;
  let hits,next=0,played=-1,carried;
  function unlock(){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio||ctx)return;
    try{
      ctx=new Audio();
      noise=ctx.createBuffer(1,Math.ceil(.085*ctx.sampleRate),ctx.sampleRate);
      const x=noise.getChannelData(0);
      for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*(1-i/x.length)**4;
      hits=makeHits(ctx,noise);
      ctx.resume().catch(()=>{});
    }catch {ctx=null;}
  }
  window.addEventListener('pointerdown',unlock,{once:true});
  return (s,ground,contacts)=>{
    if(ctx?.state!=='running'||document.hidden)return;
    const link=s.ev.some(e=>e.k==='link'),cue=link||s.ev.some(e=>e.k==='open');
    if(cue)ping(ctx,link);
    const raid=!s.wave&&s.left<=TUNE.raidLead&&warned!==s;
    if(raid){warned=s;ratchet(ctx,noise,'box');}
    const a=s.trip;
    const load=s.bv?.carry||0;
    const deliver=battle===s&&carried!==load&&s.bv&&
      Math.hypot(s.bv.x-s.run.heroX,s.bv.y-s.run.heroY)<7;
    carried=load;
    if(battle!==s){played=-1;next=0;}
    if(raid||cue||a.warning&&!pending||a.impact&&a.impact.id!==impact||a.opening&&!wasOpen)
      next=ctx.currentTime+.19;
    if(battle===s){
      if(a.warning&&!pending)ratchet(ctx,noise,'box');
      if(a.impact?.id!==impact&&a.impact)ratchet(ctx,noise,'hit');
      if(a.opening&&!wasOpen&&!link)ping(ctx,true);
    }
    battle=s;pending=!!a.warning;impact=a.impact?.id;wasOpen=!!a.opening;
    if(!ground)return;
    // 歯車の場所でも、掘る音と出た音を鳴らす（前はネジの場所だけ）
    const strike=s.ev.find(e=>e.k==='hit'||e.k==='pop');
    if(strike)ratchet(ctx,noise,strike.k);
    const n=s.ev.filter(e=>e.k==='coin').length;
    if(!strike&&!s.phase&&s.t!==played&&ctx.currentTime>=next){
      const built=s.ev.find(e=>e.k==='build'&&e.place);
      const h=nearestHit(s,contacts);
      const id=built?(built.place==='gun'?6:7):deliver?8:h?voice(h):-1;
      // 撃破時はコインを先に鳴らす。弾が着く大砲・花火だけ低音を後から重ねる。
      const delayed=id===1&&h.trap!==G.VENT;
      if(id>=0&&(!n||delayed)){
        const src=ctx.createBufferSource();
        src.buffer=hits[id];
        src.playbackRate.value=id===8?(load?1.1:.86):id>=6?1:h.weak?1.16:h.ultra?.89:1;
        src.connect(ctx.destination);src.start(ctx.currentTime+(delayed?blastTime:0));
        played=s.t;next=ctx.currentTime+(id===1?.177:.103);
      }
    }
    if(!n)return;
    next=Math.max(next,ctx.currentTime+.11);
    if(ctx.currentTime-last<.09)return;
    combo=ctx.currentTime-last<1.1?Math.min(5,combo+n):0;last=ctx.currentTime;
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
    filter.type='bandpass';filter.frequency.value=1150+combo*220;filter.Q.value=1.45;
    gain.gain.value=.23;src.buffer=noise;
    src.connect(filter);filter.connect(gain);gain.connect(ctx.destination);src.start();
  };
}
