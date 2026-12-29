// 画面を先に切り替え、見えている要素だけを動かす。終了待ちで操作や通信を止めない。
const $=id=>document.getElementById(id);
const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
const playing=new Map();
const settle='cubic-bezier(.18,.78,.22,1)';
function stop(){
  for(const animation of playing.values())animation.cancel();
  playing.clear();
}
function run(el,frames,duration,delay=0,easing=settle){
  if(!el?.animate||reduce.matches||document.hidden)return;
  playing.get(el)?.cancel();
  const a=el.animate(frames,{duration,delay,easing,fill:'backwards',id:'toy-motion'});
  playing.set(el,a);
  a.onfinish=a.oncancel=()=>{if(playing.get(el)===a)playing.delete(el)};
}
const fade=(el,from=.35,ms=155)=>run(el,[{opacity:from},{opacity:1}],ms);
const enter=(el,x,y,delay=0,ms=210)=>run(el,[
  {opacity:.18,transform:'translate('+x+'px,'+y+'px)'},{opacity:1,transform:'none'}
],ms,delay);
function pop(el,delay=0){
  run(el,[
    {opacity:.12,transform:'scale(.84) rotate(-4deg)'},
    {opacity:1,transform:'scale(1.03) rotate(1deg)',offset:.72},
    {opacity:1,transform:'none'}
  ],258,delay);
}

// タブ・装備枠・手札。ボタンの当たり判定は動かさず、中の絵が順番に並ぶ。
function pieces(root,selector,dir){
  const list=root.querySelectorAll(selector);
  list.forEach((el,i)=>{
    const delay=Math.min(6,dir<0?list.length-i-1:i)*12;
    run(el,[{opacity:.2,transform:'translateX('+dir*14+'%) scale(.68)'},{opacity:1,transform:'none'}],166,delay);
  });
}
export function turnHand(dir){
  if(dir)pieces($('cards'),'.card>i',dir);
}
export function turnKit(dir){
  if(!dir)return;
  const body=$('workBody');
  fade(body,.4);
  if($('workshop').classList.contains('prepare')){
    pieces(body,'button .mini,button i,.setLabel span',dir);
    enter(body.querySelector('.kitHint'),dir*8,0,0,152);
    if($('preview'))fade($('stage'),.8);
  }else pieces(body,'button i',dir);
}
export function turnShop(dir){
  if(dir){
    fade($('products'));
    pieces($('products'),'.stock',dir);
  }
  enter($('product'),dir*10,dir?0:5,0,155);
  fade($('productNote'));
}
export function turnEntry(dir,storyOnly=false){
  enter($('story'),dir*12,0,0,155);
  if(!storyOnly){
    enter($('toyName'),dir*16,0,0,180);
    fade($('stage'),.76);
    pop($('shelf').querySelector('[aria-pressed=true] .mini'));
  }
}

// 上下に分かれるおもちゃ箱。部屋と戦場をまたぐ時と再戦時にだけ開く。
function openBox(){
  const lid=$('boxMotion'),ms=340;
  run(lid,[{visibility:'visible'},{visibility:'visible'}],ms);
  for(const [i,side] of [-1,1].entries()){
    run(lid.children[i],[
      {transform:'none'},{transform:'none',offset:.12,easing:'cubic-bezier(.45,.02,.14,1)'},
      {transform:'translateY('+side*105+'%)'}
    ],ms,0,'linear');
  }
  run(lid.lastElementChild,[
    {transform:'scale(.85) rotate(-10deg)'},{transform:'scale(1.05)',offset:.22,opacity:1},
    {transform:'scale(.72) rotate(8deg)',offset:.63,opacity:0},{opacity:0}
  ],ms,0,'linear');
}
function focus(map){
  const a={transform:'scale(.68)',opacity:0,visibility:'visible'};
  const b={transform:'scale(1.14)',opacity:0,visibility:'visible'};
  run($('viewFrame'),[map?a:b,{opacity:.95,offset:.35},map?b:a],215,0,'ease-out');
  fade($(map?'cards':'acts'),.55);
}
const field=id=>id==='map'||id==='pilot';
function scene(){
  if($('workshop').open){
    const types=$('workshop').classList;
    return types.contains('prepare')?'prep':types.contains('signals')?'signals':'tools';
  }
  if($('leaveAsk')&&!$('leaveAsk').hidden)return 'leave';
  if($('meeting')&&!$('meeting').hidden)return 'meeting';
  if($('pair')&&!$('pair').hidden){
    if(!$('pRoom').hidden)return 'room';
    return document.querySelector('.pjoin').hidden?'pair':'join';
  }
  if($('app').classList.contains('title'))return $('title').dataset.page;
  if(!$('endBox').hidden)return 'endBox';
  return $('app').classList.contains('v-kami')?'map':'pilot';
}
function arrive(id,previous){
  if(field(id)){
    if(field(previous))focus(id==='map');
    else if(previous==='tools'||previous==='signals'||previous==='leave'){
      const button=previous==='leave'?'homeBtn':previous==='signals'?'ask':id==='map'?'grace':'wallet';
      pop($(button).querySelector('i'));
      fade($('statusBar'),.62);
    }
    else openBox();
    return;
  }
  if(id==='foyer'){
    if(field(previous)||previous==='endBox'||previous==='leave')openBox();
    pop($('brand').querySelector('svg'));
    fade($('mainNav'));
    pieces($('mainNav'),'.pic',-1);
  }else if(id==='playPanel'||id==='settings'||id==='pair'){
    const drawer=id==='pair'?document.querySelector('#pair .pbox'):$(id);
    // カメラ用の寸法を読む親要素は動かさない。
    fade(drawer);
    enter(drawer.querySelector('.cream'),0,28,0,242);
    enter(drawer.querySelector('header'),0,12);
  }else if(id==='join'||id==='room'){
    enter($(id==='join'?'pHome':'pRoom'),18,0);
  }else if(id==='shop'||id==='album'){
    fade($(id));
    enter($(id).querySelector('header'),0,-14);
    if(id==='shop'){
      turnShop(1);enter(document.querySelector('#shop footer'),0,17);
    }else enter($('entry'),0,24);
  }else if(id==='prep'||id==='tools'||id==='signals'){
    fade($('workshop'),.32,180);
    enter($('workTitle'),0,-9);
    turnKit(1);
  }else if(id==='meeting'||id==='endBox'){
    fade($(id));
    enter($(id).querySelector('.hill'),0,22);
    if(id==='endBox'){
      pop($('earned'),70);
      enter($('endP'),0,10,32);
    }else enter(document.querySelector('.team'),0,17,42);
  }else if(id==='leave')fade($('leaveAsk'));
}
export function mountMotion(){
  let previous='';
  function update(){
    const next=scene();
    if(next===previous)return;
    stop();
    if(!reduce.matches&&!document.hidden)arrive(next,previous);
    previous=next;
  }
  // 同じ操作で複数の表示が変わる時は、最後の状態を一度だけ見る。
  // 通信の再描画・毎フレームの数値変更は監視しない。
  const observer=new MutationObserver(update);
  const watch=(el,key)=>{if(el)observer.observe(el,{attributes:true,attributeFilter:[key]})};
  watch($('app'),'class');watch($('title'),'data-page');watch($('workshop'),'open');
  for(const el of document.querySelectorAll('#pair,#pRoom,.pjoin,#meeting,#leaveAsk,#endBox'))watch(el,'hidden');
  document.querySelector('#playPanel details')?.addEventListener('toggle',e=>{
    if(e.target.open)enter($('btnPeek'),0,-8,0,155);
    fade($('playPanel').querySelector('summary'),.55);
  });
  document.addEventListener('visibilitychange',stop);
  window.addEventListener('pagehide',stop);
  if(reduce.addEventListener)reduce.addEventListener('change',stop);
  else reduce.addListener(stop);
  update();
}
