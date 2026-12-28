import {paintIcons} from './icons.js';
import {CARDS,GUN,TRAP,PET,GRACE,SIGNAL,miracles,pageCards} from './data/builds.js';
import {t} from './data/text.js';
const $=id=>document.getElementById(id);
const names=['木','鉄','鉱','晶'];
export const priceText=p=>p?.map((v,i)=>v?names[i]+v:'').join('')||'無料';

function art(el,id) {
  if(el.dataset.art===id)return;
  el.dataset.art=id;paintIcons(el.parentElement);
}
export function mountRoles(S,getSim,ui,reset) {
  let lastCoins=0;
  const pages=[...document.querySelectorAll('#rail [data-page]')];
  pages.forEach((page,i)=>page.onclick=()=>{
    reset(); S.page=i;S.card=-1;S.from=null;
    ui.hand(pageCards(getSim().s.trip.hand,i),S);ui.view(S);
  });
  const request=$('request');
  function pin(sim,views){
    const m=sim.s.run.request;
    request.hidden=!S.playing||!m;
    if(!m||!S.playing)return;
    const [x,z]=S.world.toWorld(m.x,m.y),[u,v]=views.C.project({x,y:0,z});
    const label=(m.done?'✓ ':'! ')+SIGNAL[m.id];
    if(request.textContent!==label)request.textContent=label;
    const bottom=S.view==='kami'?innerHeight-$('rail').offsetHeight-$('cards').offsetHeight-28:innerHeight*.6;
    request.style.left=Math.max(48,Math.min(innerWidth-48,u))+'px';
    request.style.top=Math.max(128,Math.min(bottom,v-38))+'px';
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
    const w=$('wallet');
    w.classList.toggle('atHome',E.home());
    w.querySelector('b').textContent=r.coins;
    w.title=E.home()?'工房で強化':'工房に戻って強化';
    if(r.coins>lastCoins){w.classList.remove('delivered');void w.offsetWidth;w.classList.add('delivered');}
    lastCoins=r.coins;
    $('switchGun').textContent='⇄ '+GUN[r.guns[1-r.active]][0];
    $('ask').querySelector('b').textContent=S.ask!=null?'取消':'道具・合図';
    $('ask').classList.toggle('on',S.ask!=null);
    const count=B.count(),limit=B.limit();
    art($('place').querySelector('i'),GUN[r.guns[r.active]][2]);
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
    const beaver=r.pets.includes(0),fighter=r.pets.find(i=>i!==0);
    $('mode').textContent=t('autoPet');
    art($('mode').parentElement.querySelector('i'),PET[fighter][2]);
    art($('haul').parentElement.querySelector('i'),beaver?'beaver':'worker');
    if(!beaver)$('haul').textContent=r.pouch.reduce((sum,n)=>sum+n,0)+'/'+E.capacity();
    if(r.pets.length>1+Number(beaver))$('mode').textContent+=' ×'+(r.pets.length-Number(beaver));
    for(const c of document.querySelectorAll('#cards .card')){
      const id=+c.dataset.card,price=sim.industry.cost(id);
      const poor=price?.some((n,i)=>n>s.res[i]);
      const wait=miracles.includes(id)?r.miracle:id===27?r.move:0;
      const text=wait?Math.ceil(wait)+'秒':id===1?'対象を選択':id===27?(S.from?'行き先':'対象を選択'):priceText(price);
      c.querySelector('small').textContent=(poor?'×':'')+text;
      c.classList.toggle('poor',!!poor);
      c.classList.toggle('cooling',!!wait);
      c.setAttribute('aria-label',CARDS[id][0]+' '+text+(poor?' 不足':''));
    }
    const tag=$('wNext');
    tag.dataset.danger=r.alert;
    if(S.view==='kami' && r.alert) tag.textContent=(r.alert===2?'⚠ 危険':'◆ 交戦')+'・'+t(sim.regions[s.trip.route[Math.min(3,s.cores)]]);
    if(S.view==='kami' && !r.alert)tag.textContent='○ 安全 '+(s.left>0?'次 '+Math.ceil(s.left)+'秒':'');
    $('mining').textContent=vein?.res<2&&!r.stock[vein.node]?'端材を回収中':t('mining');
  }
  return {update,pin};
}
