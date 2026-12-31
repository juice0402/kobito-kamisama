import {statusEffects} from './statusEffects.js';
import {silhouettes,signalAt} from './fieldMarks.js';
import {mountArc} from './skillArc.js';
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
function feedback(){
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
  for(const b of document.querySelectorAll('#acts button,#rail button,#cards button')){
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
  return {move};
}

export function mountRoles(S,getSim,ui,reset) {
  let lastCoins=0, battle;
  mountArc($('acts'));
  const effects=statusEffects($('effects'),ui.toast);
  const keys=feedback(), funded=new Map();
  const guns=[$('place'),$('place2')],traps=[$('trap'),$('trap2')],dial=[-1,-1];
  const load=(button,data,id)=>{
    const el=button.querySelector('i'),previous=el.dataset.art;
    art(el,modelArt(data,id));
    if(previous!==el.dataset.art&&S.view==='kobito'&&battle===getSim())
      keys.move(el,['translateY(5px) rotate(-17deg) scale(.57)','translateY(-3px) rotate(7deg) scale(1.09)','none'],214);
  };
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
    effects(sim.s,S.view==='kami');
    if(S.view==='kobito'){
      const r=sim.s.run;
      for(let i=0;i<2;i++){
        const left=r.trapCd[i],delay=sim.arsenal.trapDelay(i);
        const mark=left>0?Math.max(0,Math.floor(120*(1-left/delay))):120;
        if(mark!==dial[i]){
          dial[i]=mark;traps[i].style.setProperty('--wound',mark*3+'deg');
        }
      }
    }
    const m=sim.s.run.request;
    const quiet=!S.playing||!m;
    if(request.hidden!==quiet)request.hidden=quiet; // 毎こま同じ値を書かない
    if(!m||!S.playing)return;
    const sky=S.view==='kami';
    const screen=(a,b,y=.06)=>{
      const [x,z]=S.world.toWorld(a,b);
      return views.C.project({x,y,z});
    };
    const [u,v]=screen(m.x,m.y);
    const label=m.done?'✓':'!';
    if(request.textContent!==label)request.textContent=label;
    const bottom=(sky?$('rail'):$('stick')).getBoundingClientRect().top-28;
    const bar=$('statusBar').getBoundingClientRect();
    const boxes=S.markBoxes?.slice()??silhouettes(sim.s,screen,sky);
    for(const id of ['effects','ask','mining','upgradeBtn']){
      const rect=$(id).getBoundingClientRect();
      if(rect.height)boxes.push({l:rect.left,t:rect.top,r:rect.right,b:rect.bottom,ui:true});
    }
    const [x,y]=signalAt(u,v,boxes,S.labels,{left:bar.left+21,right:bar.right-21,
      top:Math.min(bottom,bar.bottom+24),bottom});
    request.style.left=Math.round(x)+'px';
    request.style.top=Math.round(y)+'px';
    request.style.setProperty('--point',Math.atan2(x-u,v-y)+'rad');
    request.classList.toggle('done',m.done);
  }
  function update(sim,blocked,vein,trapBlocked) {
    const {s,arsenal:B,economy:E}=sim,r=s.run;
    pages.forEach((b,i)=>b.setAttribute('aria-pressed',S.page===i));
    const bless=$('grace');
    art(bless.querySelector('i'),GRACE[r.bless][2]);
    bless.querySelector('b').textContent=r.choice?'ひらめき':r.lock?Math.ceil(r.lock)+'秒':'サポート';
    bless.setAttribute('aria-label','サポート '+GRACE[r.bless][0]+(r.choice?' ひらめきあり':''));
    bless.classList.toggle('ready',!!r.choice);
    bless.style.setProperty('--faith',(r.draw===6?100:Math.min(100,r.faith*100/E.threshold()))+'%');
    $('baseHp').classList.toggle('threat',r.sector===1&&r.alert===2);
    const w=$('wallet');
    const upgrade=$('upgradeBtn'),near=E.home();
    const show=near&&S.playing&&S.view==='kobito'&&S.ask==null&&!s.phase;
    if(upgrade.hidden===show)upgrade.hidden=!show;
    if(show)upgrade.classList.toggle('ready',E.affordable());
    w.querySelector('b').textContent=r.coins;
    w.setAttribute('aria-label','コイン '+r.coins+'　作戦を開く');
    w.title='パイロットの作戦';
    if(r.coins>lastCoins){w.classList.remove('delivered');void w.offsetWidth;w.classList.add('delivered');}
    lastCoins=r.coins;
    const ask=$('ask'), aiming=S.ask!=null;
    ask.querySelector('b').textContent=aiming?t('cancelSignal'):r.ask?Math.ceil(r.ask)+'秒':t('signal');
    ask.classList.toggle('on',aiming);
    ask.disabled=!aiming && r.ask>0;
    const count=B.count(),limit=B.limit();
    const capacity=count<limit?count+'/'+limit:'古い順に入替';
    function key(button,data,id,reason,info){
      load(button,data,id);
      const name=data[id][0],cd=reason==='wait';
      const short=['ばね','花火','こおり','おとり','火炎','毒霧','電撃','ノコギリ','噴火','吸引','ハチミツ','シャボン','ネジ緩め','磁石','ペンキ','逆回転','加速','連射','節電','アンテナ','おうち','採掘','ミラー','ギフト','巨大化','送風'];
      button.querySelector('b').textContent=data===TRAP?short[id]:name;
      button.classList.toggle('targeted',data===TRAP&&s.tidy?.slot===r.traps.indexOf(id));
      button.querySelector('small').textContent=reason&&!cd?'設置不可 '+t('drop_'+reason):info;
      button.classList.toggle('poor',!!reason);
      button.classList.toggle('cooling',cd);
      button.setAttribute('aria-label',name+(data===TRAP?'罠':'')+'を足元に設置');
    }
    for(let i=0;i<2;i++){
      key(guns[i],GUN,r.guns[i],blocked,capacity);
      key(traps[i],TRAP,r.traps[i],trapBlocked[i],r.trapCd[i]?Math.ceil(r.trapCd[i])+'秒':'設置可');
    }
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
