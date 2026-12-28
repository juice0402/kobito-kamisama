// 出発準備はこのページだけの選択。作戦中の数値は共有される世界から読む。
import { toyOf } from './data/captains.js';
import { t } from './data/text.js';
import { cardArt, paintIcons } from './icons.js';
import { DEFAULT_HAND } from './adventure.js';

const $=id=>document.getElementById(id);
export const setup={hero:0,buddy:0,hand:[...DEFAULT_HAND],order:null};
const icon=key=>'<i data-art="'+key+'"></i>';
const tile=(family,i,art,selected)=>`<button type="button" data-${family}="${i}" aria-pressed="${selected}">
  ${icon(art)}<b>${t(family+i)}</b><small>${t(family+i+'note')}</small></button>`;
const title=key=>'<h3>'+t(key)+'</h3>';
const note=key=>'<p>'+t(key)+'</p>';

export function mountWorkshop(S,getSim,command,reset) {
  const dialog=$('workshop'), body=$('workBody');
  let last='';
  function render(force=false) {
    if (!dialog.open && !force) return;
    const sim=getSim(), {s,regions,trip}=sim, a=s.trip, prep=!S.playing;
    const sig=[...s.enemies.filter(e=>e.cap).map(e=>e.kind),-1,s.wave,s.cores,s.res[2],s.res[3],...a.route,...a.ranks,a.stars,!!a.down].join();
    if (s.phase && !prep) { dialog.close(); return; }
    if (last===sig && !force) return;
    last=sig;
    $('workTitle').textContent=t(prep?'prep':'tactics');
    $('workDone').textContent=t(prep?'finishPrep':'closePlan');
    const order=prep ? setup.order || regions : a.route.map(i=>regions[i]);
    const start=prep ? 0 : trip.open();
    const route=title('routeOrder')+'<div class="route">'+order.map((r,i)=>{
      const label=!prep && i<s.cores?t('conquered'):i<start?t('now'):i+1;
      return `<button class="${r}" data-region="${r}" ${i<start?'disabled':''}>
        <strong>${label}</strong>${t(r)}</button>`;
    }).join('')+'</div>'+note('chooseNext');
    if (prep) {
      const spare=cardArt.findIndex((_,i)=>!setup.hand.includes(i));
      const people=title('pickHero')+'<div class="pick heroes">'+[0,1,2].map(i=>tile('hero',i,'worker',setup.hero===i)).join('')+'</div>'+
        title('chooseBuddy')+'<div class="pick buddies">'+['beaver','turtle'].map((key,i)=>tile('buddy',i,key,setup.buddy===i)).join('')+'</div>';
      const deck=title('chooseDeck')+'<div class="pocket">'+setup.hand.map((id,slot)=>
        `<button data-slot="${slot}" ${slot?'':'disabled'}>${icon(cardArt[id])}${t('card'+id)}</button>`).join('')+'</div>'+
        '<div class="spare">'+icon(cardArt[spare])+'<b>'+t('reserveCard')+' ・ '+t('card'+spare)+'</b><span>'+t('art'+spare)+'</span></div>'+note('swapHint');
      body.innerHTML=people+deck+route+note('planHelp');
    } else {
      const canTrain=S.solo || S.role==='kobito';
      const purse=`<div class="purse">★ ${t('star')} ${a.stars}　${t('gold')} ${s.res[2]}　${t('crystal')} ${s.res[3]}</div>`;
      const skills=title('rank')+purse+'<div class="pick ranks">'+['heart','worker','beaver'].map((art,i)=>
        `<button data-rank="${i}" ${!canTrain||a.down||(!a.stars&&!s.res[2])||a.ranks[i]>=3?'disabled':''}>${icon(art)}
        <b>${t('rank'+i)}</b><small>${'◆'.repeat(a.ranks[i])}${'◇'.repeat(3-a.ranks[i])}</small></button>`).join('')+
        '</div>'+note(canTrain?'rankHelp':'onlyHero');
      const help=title('chooseDeck')+'<div class="legend">'+a.hand.map(id=>
        '<div>'+icon(cardArt[id])+'<b>'+t('card'+id)+'</b>'+t('art'+id)+'</div>').join('')+'</div>';
      const ids=new Set([...(sim.waves[s.wave]?.leaders||[]), ...s.enemies.filter(e=>e.cap).map(e=>e.kind)]);
      const threats=ids.size?title('captain')+[...ids].map(k=>{
        const c=toyOf[k];
        return '<p>【'+c.icon+'】'+c.name+' ・ '+c.attack+' ／ '+c.weak+'</p>';
      }).join(''):'';
      body.innerHTML=note(S.solo?'pause':'active')+route+skills+threats+note('captainHelp')+help+note('homeRest');
    }
    paintIcons(body);
  }
  body.onclick=e=>{
    const b=e.target.closest('button');
    if (!b || b.disabled) return;
    const d=b.dataset, sim=getSim();
    if (d.region) {
      if (S.playing) command(sim.regions.indexOf(d.region),sim.trip.open());
      else setup.order=[d.region,...(setup.order||sim.regions).filter(r=>r!==d.region)];
    } else if (S.playing) {
      if (d.rank!==undefined && (S.solo || S.role==='kobito')) sim.trip.grow(+d.rank);
    } else if (d.slot) setup.hand[+d.slot]=cardArt.findIndex((_,id)=>!setup.hand.includes(id));
    else if (d.hero) setup.hero=+d.hero;
    else if (d.buddy) setup.buddy=+d.buddy;
    render(true);
  };
  function show() {
    reset();
    render(true);
    dialog.showModal();
    dialog.scrollTop=0;
  }
  $('btnPrep').onclick=show;
  document.querySelectorAll('.strategy').forEach(b=>b.onclick=()=>{if (!getSim().s.phase) show();});
  $('workDone').onclick=()=>dialog.close();
  return {render,close:()=>dialog.close(),paused:()=>dialog.open && S.solo};
}
