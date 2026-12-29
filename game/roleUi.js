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
export function mountRoles(S,getSim,ui,reset) {
  let lastCoins=0;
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
    $('switchGun').textContent='⇄ '+GUN[r.guns[1-r.active]][0];
    const ask=$('ask'), aiming=S.ask!=null;
    ask.querySelector('b').textContent=aiming?t('cancelSignal'):r.ask?Math.ceil(r.ask)+'秒':t('signal');
    ask.classList.toggle('on',aiming);
    ask.disabled=!aiming && r.ask>0;
    const count=B.count(),limit=B.limit();
    art($('place').querySelector('i'),modelArt(GUN,r.guns[r.active]));
    $('place').querySelector('b').textContent=GUN[r.guns[r.active]][0];
    $('price').textContent=blocked?'× '+t('drop_'+blocked):count<limit?count+'/'+limit:'↻ 入替';
    $('place').classList.toggle('poor',!!blocked);
    const trap=$('trap'),slot=r.trapSlot,other=1-slot;
    const [name,,icon]=TRAP[r.traps[slot]],next=TRAP[r.traps[other]][0];
    art(trap.querySelector('i'),icon);
    trap.querySelector('b').textContent=name+'罠';
    trap.setAttribute('aria-label',name+'罠を足元に設置');
    $('trapStatus').textContent=trapBlocked==='wait'?'◷ '+Math.ceil(r.trapCd[slot])+'秒':
      trapBlocked?'× '+t('drop_'+trapBlocked):'✓ 設置';
    trap.classList.toggle('poor',!!trapBlocked);
    trap.classList.toggle('cooling',trapBlocked==='wait');
    $('switchTrap').textContent='⇄ '+next+(r.trapCd[other]?'\n'+Math.ceil(r.trapCd[other])+'秒':'');
    $('switchTrap').setAttribute('aria-label',next+'罠に切り替え');
    for(const c of document.querySelectorAll('#cards .card')){
      const id=+c.dataset.card,price=sim.industry.cost(id);
      const poor=!!shortage(s.res,price);
      const wait=miracles.includes(id)?r.miracle:id===27?r.move:0;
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
