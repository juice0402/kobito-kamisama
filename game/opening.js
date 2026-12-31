// 出撃のカットイン（しょーくん 12/31「上から、斜めカットインで、ガンガンガンがきんって4体のボスのビジュアルが入って、勝利条件『4体のボスを倒せ』ってルールが明記される」）
// ・絵と音だけ。sim も通信も変えない。main.js が busy() の間だけ世界を止める（10分の時計と襲撃は、帯がはけはじめてから動き出す）
// ・絵は game/art/bosses.webp（tools/bossSheet.mjs で模型から焼く・2列×2行・royals.js の番号順）。形と動きは opening.css（動かすのは transform と opacity だけ）
// ・音はここでコードから作る（打撃3つ → 金属のひびき → 勝利条件のドン）。設定で音を切っているときは鳴らさない
// ・出るのは、本番の出撃（ソロ・ふたり・もう一度）。下見・90秒の練習・?scene= の直リンクでは出ない（main.js の curtain）。?intro=1 で直リンクでも出る・?intro=0 で出ない
import {LANG} from './data/text.js';

// 言葉はまだここに置く（game/data/text.js は GPT の #22 がさわっているため。入ったら表へ移す）
const WORDS={ja:['勝利条件','4体のボスを倒せ']};
// 時刻（ミリ秒）。opening.css の --lead・--beat・--goal・--out と合わせる
const LEAD=240,BEAT=280,GOAL=1500,HOLD=2800,EXIT=350,WARM=330;
// 帯の順＝royals.js の番号：氷雪 → 密林 → 溶岩 → 遺跡（ブリキ王が最後の「ガキーン」）
const ORDER=[1,2,3,0];

export function mountOpening(app,quiet=()=>false){
  const el=document.createElement('div'),reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  const [label,line]=WORDS[LANG]||WORDS.ja;
  el.id='opening';el.hidden=true;
  el.innerHTML='<div class="reel"><div class="bands">'
    +ORDER.map((k,i)=>'<i class="band k'+k+(i%2?' r':'')+'" style="--i:'+i+'"><s><b></b></s></i>').join('')
    +'</div><p class="goal"><small></small><strong><em></em></strong></p></div><u></u>';
  el.querySelector('small').textContent=label;el.querySelector('em').textContent=line;
  app.append(el);
  // 絵は起動のあと、手のあいた時に読んでおく（出撃のときに待たせない）
  (window.requestIdleCallback||setTimeout)(()=>{const art=new Image();art.decoding='async';art.src=new URL('./art/bosses.webp',import.meta.url).href;});

  let until=0,t0=0,drew=0,timers=[],turn=0,ctx=null,noise=null,bus=null;
  function unlock(){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio||ctx)return;
    try{
      ctx=new Audio();
      noise=ctx.createBuffer(1,Math.ceil(.2*ctx.sampleRate),ctx.sampleRate);
      const x=noise.getChannelData(0);
      for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1;
      ctx.resume().catch(()=>{});
    }catch{ctx=null;}
  }
  window.addEventListener('pointerdown',unlock,{once:true,capture:true});

  // ガン・ガン・ガン・ガキーン → ドン。音源は鳴らし終わると自分で止まる
  function sound(){
    if(ctx?.state!=='running'||document.hidden)return;
    const c=ctx,at=c.currentTime,out=c.createGain();
    out.gain.value=.5;out.connect(c.destination);
    const fade=(g,t,vol,len)=>{g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);};
    const tone=(t,type,f0,f1,len,vol)=>{
      const o=c.createOscillator(),g=c.createGain();
      o.type=type;o.frequency.setValueAtTime(f0,t);
      if(f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,t+len*.8);
      fade(g,t,vol,len);o.connect(g);g.connect(out);o.start(t);o.stop(t+len+.03);
    };
    const hiss=(t,freq,len,vol)=>{
      const n=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
      n.buffer=noise;f.type='bandpass';f.frequency.value=freq;f.Q.value=.8;
      fade(g,t,vol,len);n.connect(f);f.connect(g);g.connect(out);n.start(t);n.stop(t+len+.03);
    };
    for(let i=0;i<4;i++){
      const t=at+(LEAD+i*BEAT+110)/1000;
      tone(t,'triangle',196-i*9,46,.21,.9);hiss(t,1500,.07,.55);
    }
    const clang=at+(LEAD+3*BEAT+110)/1000;
    for(const [f,vol,len] of [[523,.2,.7],[1318,.15,.52],[1975,.09,.4],[2637,.06,.3]])tone(clang,'sine',f,f,len,vol);
    hiss(clang,5200,.13,.5);
    const slam=at+(GOAL+90)/1000;
    tone(slam,'triangle',122,34,.42,1);hiss(slam,700,.1,.4);
    bus=out;
  }

  function stop(){
    for(const id of timers)clearTimeout(id);
    timers=[];until=t0=0;turn++;
    bus?.disconnect();bus=null;   // とちゅうで止めたら、のこりの音も止める（鳴り終わるのは 約2秒＝ふつうは もう静か）
    el.hidden=true;el.classList.remove('run','done');
  }
  // はじめる。幕（こい紺）を1こま描いてから帯を動かす＝世界を作る重い1こまと、動きだしがずれない
  function play(){
    stop();
    const mine=turn,calm=reduce.matches;
    el.hidden=false;until=Infinity;
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(mine!==turn)return;
      t0=performance.now();until=t0+HOLD;drew=0;
      el.classList.add('run');
      if(!quiet())sound();
      timers.push(setTimeout(()=>el.classList.add('done'),HOLD),setTimeout(stop,HOLD+(calm?0:EXIT)));
    }));
  }
  // 世界を止めておく間か
  const busy=()=>until>0&&performance.now()<until;
  // 帯のうしろで世界を描いてよい こまか：最初の重い1こまは帯が動きだしてから。あとは時々と、はける直前だけ（帯の動きに力を残す）
  function backstage(){
    const now=performance.now();
    if(!t0||now<t0+WARM)return false;
    if(now>until-170)return true;
    if(now-drew<190)return false;
    drew=now;return true;
  }
  return {play,stop,busy,backstage};
}
