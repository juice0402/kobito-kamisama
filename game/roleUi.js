import {paintIcons,modelArt} from './icons.js';
import {turnHand} from './motion.js';
import {CARDS,GUN,TRAP,GRACE,miracles,pageCards} from './data/builds.js';
import {t} from './data/text.js';
const $=id=>document.getElementById(id);
import {shortage,priceText} from './materials.js';
export {priceText};

function art(el,id) {
  if(el.dataset.art===id)return;
  el.dataset.art=id;paintIcons(el.parentElement);
}
// 背面を残したまま押し面だけが沈む。移動中の2本目の指でも反応させる。
function switches(){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const running=new WeakMap();
  function move(el,frames,duration){
    if(reduced.matches||document.hidden||!el.animate)return;
    running.get(el)?.cancel();
    running.set(el,el.animate(frames.map(transform=>({transform})),{duration,easing:'ease-out',id:'toy-key'}));
  }
  const held=new Map();
  function up(id){
    const b=held.get(id);
    held.delete(id);
    if(b&&![...held.values()].includes(b))b.classList.remove('pushed');
  }
  for(const b of document.querySelectorAll('#acts button,#kit button,#rail button,#cards button')){
    b.addEventListener('pointerdown',e=>{
      if(e.button||b.disabled)return;
      held.set(e.pointerId,b);b.classList.add('pushed');
      if(b.classList.contains('act'))move(b.querySelector('svg'),
        ['scale(1)','scale(.82)','scale(1.08)','scale(1)'],174);
    });
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])
    window.addEventListener(name,e=>up(e.pointerId),true);
  const cancel=()=>{for(const id of held.keys())up(id)};
  window.addEventListener('blur',cancel);
  document.addEventListener('visibilitychange',cancel);
  const next=(id,data,index,seconds=0)=>{
    const b=$(id);
    if(!b.firstElementChild)b.innerHTML='<span class="swap"><span>⇄</span><i></i></span><b></b>';
    const label=data[index][0],tag=b.querySelector('span span');
    b.lastElementChild.textContent=label;
    tag.textContent=seconds?Math.ceil(seconds)+'秒':'⇄';
    tag.classList.toggle('wait',!!seconds);
    b.setAttribute('aria-label',label+'に切り替え'+(seconds?'、あと'+Math.ceil(seconds)+'秒':''));
    art(b.querySelector('i'),modelArt(data,index));
  };
  return {next,move};
}

export function mountRoles(S,getSim,ui,reset) {
  let lastCoins=0, battle;
  const keys=switches(), funded=new Map();
  const load=(button,data,id)=>{
    const el=$(button).querySelector('i'),previous=el.dataset.art;
    art(el,modelArt(data,id));
    if(previous!==el.dataset.art&&S.view==='kobito'&&battle===getSim())
      keys.move(el,['translateY(5px) rotate(-17deg) scale(.57)','translateY(-3px) rotate(7deg) scale(1.09)','none'],214);
  };
  const trapKey=$('trap');
  let dial=-1;
  const pages=[...document.querySelectorAll('#rail [data-page]')];
  pages.forEach((page,i)=>page.onclick=()=>{
    const dir=Math.sign(i-S.page);
    reset(); S.page=i;S.card=-1;S.from=null;
    ui.hand(pageCards(getSim().s.trip.hand,i),S);ui.view(S);
    turnHand(dir);
  });
  const request=$('request');
  // 残り秒数の丸めとは別に、進行中の枠だけをゲーム内時間で刻む。
  function pin(sim,views){
    if(S.view==='kobito'){
      const r=sim.s.run, left=r.trapCd[r.trapSlot];
      const mark=left>0?Math.max(0,Math.floor(120*(1-left/sim.arsenal.trapDelay()))):120;
      if(mark!==dial){
        dial=mark;trapKey.style.setProperty('--wound',mark*3+'deg');
      }
    }
    const m=sim.s.run.request;
    request.hidden=!S.playing||!m;
    if(!m||!S.playing)return;
    const [x,z]=S.world.toWorld(m.x,m.y),[u,v]=views.C.project({x,y:0,z});
    const label=m.done?'✓':'!';
    if(request.textContent!==label)request.textContent=label;
    const bottom=S.view==='kami'?innerHeight-$('rail').offsetHeight-$('cards').offsetHeight-28:innerHeight*.6;
    request.style.left=Math.max(48,Math.min(innerWidth-48,u))+'px';
    const blocked=S.labels?.some(l=>Math.abs(l.x-u)<l.w/2+49&&Math.abs(l.y-v+38)<30);
    request.style.top=Math.max(128,Math.min(bottom,blocked?v+28:v-38))+'px';
    request.classList.toggle('done',m.done);
  }
  function update(sim,blocked,vein,trapBlocked) {
    const {s,arsenal:B,economy:E}=sim,r=s.run;
    pages.forEach((b,i)=>b.setAttribute('aria-pressed',S.page===i));
    const bless=$('grace');
    art(bless.querySelector('i'),GRACE[r.bless][2]);
    bless.querySelector('b').textContent=(r.choice?'★ ':'')+GRACE[r.bless][0]+(r.lock?' '+Math.ceil(r.lock):'');
    bless.classList.toggle('ready',!!r.choice);
    bless.style.setProperty('--faith',(r.draw===6?100:Math.min(100,r.faith*100/E.threshold()))+'%');
    $('baseHp').classList.toggle('threat',r.sector===1&&r.alert===2);
    const w=$('wallet');
    w.classList.toggle('atHome',E.home());
    w.querySelector('b').textContent=r.coins;
    w.setAttribute('aria-label','ワークベンチ コイン '+r.coins);
    w.title=E.home()?'ワークベンチで強化':'トイベースに戻って強化';
    if(r.coins>lastCoins){w.classList.remove('delivered');void w.offsetWidth;w.classList.add('delivered');}
    lastCoins=r.coins;
    keys.next('switchGun',GUN,r.guns[1-r.active]);
    const ask=$('ask'), aiming=S.ask!=null;
    ask.querySelector('b').textContent=aiming?t('cancelSignal'):r.ask?Math.ceil(r.ask)+'秒':t('signal');
    ask.classList.toggle('on',aiming);
    ask.disabled=!aiming && r.ask>0;
    const count=B.count(),limit=B.limit();
    load('place',GUN,r.guns[r.active]);
    $('place').querySelector('b').textContent=GUN[r.guns[r.active]][0];
    $('price').textContent=blocked?'× '+t('drop_'+blocked):count<limit?count+'/'+limit:'↻ 入替';
    $('place').classList.toggle('poor',!!blocked);
    const trap=$('trap'),slot=r.trapSlot,other=1-slot;
    const [name]=TRAP[r.traps[slot]];
    load('trap',TRAP,r.traps[slot]);
    trap.querySelector('b').textContent=name+'罠';
    trap.setAttribute('aria-label',name+'罠を足元に設置');
    $('trapStatus').textContent=trapBlocked==='wait'?'◷ '+Math.ceil(r.trapCd[slot])+'秒':
      trapBlocked?'× '+t('drop_'+trapBlocked):'✓ 設置';
    trap.classList.toggle('poor',!!trapBlocked);
    trap.classList.toggle('cooling',trapBlocked==='wait');
    keys.next('switchTrap',TRAP,r.traps[other],r.trapCd[other]);
    if(battle!==sim){battle=sim;funded.clear()}
    for(const c of document.querySelectorAll('#cards .card')){
      const id=+c.dataset.card,price=sim.industry.cost(id);
      const poor=!!shortage(s.res,price);
      const wait=miracles.includes(id)?r.miracle:id===27?r.move:0;
      // 初回描画・ページ切替で一斉に跳ねない。手持ちが実費に届いた一瞬だけ。
      const old=funded.get(c);
      if(old?.id===id&&old.poor&&!poor&&!wait&&S.view==='kami'&&old.page===S.page)
        keys.move(c.querySelector('svg'),['none','translateY(-5px) scale(1.09)','translateY(1px) scale(.98)','none'],310);
      funded.set(c,{id,poor,page:S.view==='kami'?S.page:-1});
      const text=wait?Math.ceil(wait)+'秒':id===1?'対象を選択':id===27?(S.from?'行き先':'対象を選択'):priceText(price);
      c.querySelector('small').textContent=(poor?'×':'')+text;
      c.classList.toggle('poor',!!poor);
      c.classList.toggle('cooling',!!wait);
      c.setAttribute('aria-label',CARDS[id][0]+' '+text+(poor?' 不足':''));
    }
    $('mining').textContent=vein?.res<2&&!r.stock[vein.node]?'ネジを回収中':vein?.res>=2?'ゼンマイ工房・歯車を回収中':t('mining');
  }
  return {update,pin};
}
