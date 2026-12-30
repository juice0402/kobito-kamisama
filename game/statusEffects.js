// 画面上端に効果だけを集める。残り時間は受信・スロー・停止を含むゲーム内の秒数。
import {GRACE,CARDS} from './data/builds.js';
import {WILD,RED,REX} from './data/farm.js';
import {paintIcons} from './icons.js';

export function statusEffects(el,toast){
  const row=[];
  // 要素は使い回し、表示が変わったときだけ描き直す。
  function add(){
    const button=document.createElement('button');
    button.type='button';button.hidden=true;
    button.innerHTML='<span><i></i><b></b></span>';
    const slot={button,icon:button.querySelector('i'),clock:button.querySelector('b')};
    row.push(slot);
    button.onclick=()=>toast(slot.description);
    el.append(button);
  }
  const support=GRACE.map(([name,hint])=>name+'　'+hint+'（常時）');
  const windHint=CARDS[20][0]+'　'+CARDS[20][1];
  const wild=WILD.slice(RED,REX+1).map(([name,,effect],i)=>['wild'+(i+RED),name+'　'+effect+'アップ']);
  // 常時の支援、時間制の追い風、ワイルドトイの効果。
  for(let i=0;i<2+wild.length;i++)add();
  function show(index,art,seconds,description){
    const slot=row[index],{button,icon,clock}=slot;
    if(!art){
      if(!button.hidden)button.hidden=true;
      return;
    }
    const changed=button.hidden||icon.dataset.art!==art;
    if(!changed&&slot.seconds===seconds&&description===slot.description)return;
    if(changed){
      icon.dataset.art=art;
      paintIcons(button);
      button.hidden=false;
    }
    slot.description=description;
    slot.seconds=seconds;
    clock.textContent=seconds?seconds+'秒':'';
    button.setAttribute('aria-label',description+(seconds?'　残り'+seconds+'秒':''));
  }
  let lastSky;
  return (s,sky)=>{
    // 全体図では印の裏にあるマスにも建設できるようにしておく。
    if(sky!==lastSky){
      lastSky=sky;
      for(const {button} of row)button.tabIndex=sky?-1:0;
    }
    const {run:r,farm:f}=s,passive=GRACE[r.bless],wind=Math.ceil(r.wind);
    const merged=!sky&&r.bless===0&&wind>0;
    // 常時効果には終了時刻がない。追加の追い風がある間だけ同じ印に残り秒を重ねる。
    show(0,sky?null:passive[2],merged?wind:0,merged?
      '追い風　いつもよりさらに移動と運搬が速い！':support[r.bless]);
    show(1,wind&&!merged?'wind':null,wind,windHint);
    for(let i=0;i<wild.length;i++){
      const permanent=i===REX-RED,n=permanent?0:Math.max(0,Math.ceil(f.until[i]-s.t));
      show(i+2,(permanent?f.power:n)?wild[i][0]:null,n,wild[i][1]);
    }
  };
}
