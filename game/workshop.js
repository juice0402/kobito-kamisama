// 出発前の選択だけをこの端末に覚える。資源・育成・戦闘結果は持ち越さない。
import { toyOf } from './data/captains.js';
import { t } from './data/text.js';
import { paintIcons } from './icons.js';
import { TUNE } from './data/tune.js';
import { HERO,GOD,PET,GUN,TRAP,GRACE,GEAR,SIGNAL,PERK,CARDS,equipment,miracles,defaultBuild,validHand,validPair } from './data/builds.js';
import { BOSS_BIOMES } from './mapgen.js';
import { num } from './economy.js';

const $=id=>document.getElementById(id), key='kobito.workshop.build.1';
export const setup=defaultBuild();
try {
  const v=JSON.parse(localStorage.getItem(key));
  if(v && num(v.hero,HERO.length)&&num(v.god,GOD.length)&&validHand(v.hand)&&validPair(v.guns,8)&&
    validPair(v.traps,4)&&validPair(v.pets,8,v.hero===5?3:2)&&(!v.order||Array.isArray(v.order)&&v.order.length===4&&
    new Set(v.order).size===4&&v.order.every(b=>BOSS_BIOMES.includes(b)))) {
    for(const k of Object.keys(setup))setup[k]=v[k];
  }
} catch { /* 保存できないブラウザもページ内で遊べる */ }

const icon=id=>'<i data-art="'+id+'"></i>';
const title=s=>'<h3>'+s+'</h3>';
const note=s=>'<p>'+s+'</p>';
const row=items=>'<div class="pick wide">'+items.join('')+'</div>';
const btn=(attr,name,sub='',art='',on=false,disabled=false)=>`<button ${attr} aria-pressed="${on}" ${disabled?'disabled':''}>
  ${art?icon(art):''}<b>${name}</b>${sub?'<small>'+sub+'</small>':''}</button>`;
const items=(name,arr,sel,options=arr.map((_,i)=>i),art)=>row(options.map(i=>{
  const [label,hint,pic]=arr[i];
  return btn('data-'+name+'="'+i+'"',label,hint,pic||art,sel===i);
}));
const handBlock=(group,label,ids,pool,data,pick)=>{
  const chosen=pick?.group===group;
  return title(label)+'<div class="pocket slots">'+ids.map((i,k)=>btn('data-slot="'+group+'-'+k+'"',data[i][0],
    group==='guns'?(k?'サブ':'メイン'):'',data[i][2],chosen&&pick.slot===k)).join('')+'</div>'+
    (chosen?items('change',data,ids[pick.slot],pool??data.map((_,i)=>i)):'');
};
function preparation(tab,pick) {
  if(tab===0) return note('枠を押して装備を入れ替えよう。')+
    handBlock('guns','タレット',setup.guns,null,GUN,pick)+
    handBlock('pets','オトモ',setup.pets,null,PET,pick)+
    note(setup.pets.includes(0)?'ビーバーが自動納品。':'拾った資源は工房に戻って納品。')+
    handBlock('traps','罠',setup.traps,null,TRAP,pick)+title('こびとを選ぶ')+items('hero',HERO,setup.hero,undefined,'worker');
  return note('枠を押してカードを交換。つみき砲・採掘機・ベルトは全員が使用可能。')+
    handBlock('equip','設備 6枚',setup.hand.slice(0,6),equipment,CARDS,pick)+
    handBlock('pray','奇跡 2枚',setup.hand.slice(6),miracles,CARDS,pick)+
    title('神さまを選ぶ')+items('god',GOD,setup.god,undefined,'gem');
}
function routePanel(sim,prep,kami){
  const {s,regions,trip}=sim,a=s.trip;
  const order=prep?setup.order||regions:a.route.map(i=>regions[i]);
  const start=prep?0:trip.open();
  const route=title(t('routeOrder')+(prep?'':'　'+s.cores+'/'+regions.length))+'<div class="route">'+order.map((region,i)=>{
    const label=!prep&&i<s.cores?t('conquered'):i<start?t('now'):i+1;
    return `<button class="${region}" data-region="${region}" ${i<start?'disabled':''}><strong>${label}</strong>${t(region)}</button>`;
  }).join('')+'</div>';
  if(prep)return route+note(t('chooseNext'))+note('こびとが最初の地域を決め、神さまは戦場のピンで提案できます。');
  const ids=new Set([...(sim.waves[s.wave]?.leaders||[]),...s.enemies.filter(e=>e.cap).map(e=>e.kind)]);
  return route+note(kami?'気になる地域を選んで、こびとにピンで提案。':t('chooseNext'))+
    (ids.size?title('中隊長と弱点')+[...ids].map(i=>note('【'+toyOf[i].icon+'】'+toyOf[i].name+' ・ '+toyOf[i].attack+' ／ '+toyOf[i].weak)).join(''):'')+
    note(t('captainHelp'))+title('作戦メモ')+
    note('鉄と木は建物に、金鉱石と水晶は上位設備に。撃破コインは工房で装備に交換。')+
    note('巨人の攻撃は赤い輪の外へ。巨人が工房に着いたら負け。')+
    note('全体図では道の矢印と砂ぼこりが手がかり。カードを外すとピンを置けるよ。');
}
const purse=(s)=>'<div class="purse">● '+s.run.coins+'　木 '+s.res[0]+'　鉄 '+s.res[1]+'　金鉱石 '+s.res[2]+'　水晶 '+s.res[3]+'</div>';
function shop(sim){
  const {s,economy:E}=sim,r=s.run,a=s.trip,near=E.home();
  return purse(s)+title(near?'工房で装備を強化':'工房の近くで購入できます')+
    row(GEAR.map(([label,hint,art],i)=>{
      const price=E.price(i);
      return btn('data-rank="'+i+'"',label+' '+a.ranks[i],hint+' '+(price?'●'+price:'最大'),art,false,!near||!price||r.coins<price);
    }))+title('レンチ Lv.2 で分岐進化')+row(['連射を加速','弾丸が貫通'].map((name,i)=>
      btn('data-evolve="'+(i+1)+'"',name,r.branch===i+1?'進化済み':'●'+TUNE.evolvePrice,'upgrade',r.branch===i+1,
        !near||!!r.branch||a.ranks[4]<2||r.coins<TUNE.evolvePrice)))+
    note('装備とコインは今回の出発だけ有効。');
}
function kit(sim) {
  const {s,arsenal:B}=sim,r=s.run;
  return title('足元のタレット ・ 無料 '+B.count()+'/'+B.limit())+
    row(r.guns.map((id,i)=>btn('data-switch="'+i+'"',GUN[id][0],GUN[id][1],GUN[id][2],r.active===i)))+
    title('タレットの保護')+note('工房から'+TUNE.guardRadius+'マス以内は自動で保護。上限では保護していない古い砲台から入替。')+
    row(B.units().map((t,i)=>btn('data-keep="'+i+'"',GUN[t.type-1][0]+' '+(i+1),
      t.keep?'保護中 ・ 外す':B.next()===t?'次の回収 ・ 保護':'保護する',t.keep?'shield':GUN[t.type-1][2],t.keep)))+
    btn('data-recall','保護していない砲台を回収','古い順','return',false,!B.next())+
    title('罠を選ぶ ・ 右のボタンで道や巣に設置')+row(r.traps.map((id,i)=>btn('data-trap="'+i+'"',TRAP[id][0],r.trapCd[i]?Math.ceil(r.trapCd[i])+'秒':TRAP[id][1],TRAP[id][2],r.trapSlot===i)))+
    note('資源を自分で運ぶときは、産地の中央で拾って工房へ。');
}
// 戦場の吹き出しからは定型の合図だけ。送るのは従来通り番号と位置。
function signals(){
  const art=['flag','fire','base','alert','shield','drill','heart','bolt'];
  return row(SIGNAL.map((n,i)=>btn('data-ask="'+i+'"',n,'',art[i])));
}
function blessings(sim) {
  const {run:r}=sim.s;
  return purse(sim.s)+title('信仰 '+(r.draw>=6?'達成':r.faith+' / '+sim.economy.threshold()))+
    (r.choice?items('perk',PERK,-1,r.choice,'gem'):note('中隊長・巨人の撃破、納品、お願いへの支援でたまるよ。'))+
    note(PERK.flatMap(([name],i)=>r.perks[i]?[name+' '+r.perks[i]]:[]).join('　'))+
    title('加護 ・ 常時1つ '+(r.lock?'次まで '+Math.ceil(r.lock)+'秒':'無料'))+
    row(GRACE.map(([name,desc,art],i)=>btn('data-bless="'+i+'"',name,i===2&&r.shield?'充填 '+Math.ceil(r.shield)+'秒':desc,art,r.bless===i,!!r.lock||r.bless===i)))+
    note('加護・信仰の選択中も戦闘は進むよ。');
}
function facilities(sim){
  const s=sim.s,r=s.run,blocks=s.turrets.filter(t=>t.type===-1).length;
  const rigs=s.trip.rigs.map(f=>note((sim.resNodes[f.node].res==='wood'?'木':'鉄')+' Lv.'+f.level+'　残り '+r.stock[f.node]+
    (f.level>=4?' 自動転送':r.belts.includes(f.node)?' ベルト搬送':'')+(f.level<5?'　次 '+sim.industry.cost(1,sim.resNodes[f.node]).map((n,i)=>n?['木','鉄','金鉱石'][i]+n:'').filter(Boolean).join('・'):'　自家生産')));
  return purse(s)+title('基本設備')+btn('data-block','つみき砲を回収　'+blocks+'/'+TUNE.blockMax,'一番古いものから','blocks',false,!blocks)+
    rigs.join('')+note('基本の採掘機は木と鉄の産地に。強化で増産、Lv.4で転送、Lv.5で枯渇後も生産。ベルトは資源専用。')+
    note('支援設備は同種の一番強い効果を適用。強化は対象を選択、移設は対象→移設先。')+
    title('手札と基本の道具')+'<div class="legend">'+[...s.trip.hand,1,2,5,6,13,27].map(i=>'<div>'+icon(CARDS[i][2])+'<b>'+CARDS[i][0]+'</b>'+CARDS[i][1]+'</div>').join('')+'</div>';
}
export function mountWorkshop(S,getSim,act,reset,toast){
  const dialog=$('workshop'),body=$('workBody'),tabs=$('workTabs');
  let last='',tab=0,pick=null;
  const kami=()=>S.playing&&S.view==='kami';
  function render(force=false){
    if(!dialog.open&&!force)return;
    const sim=getSim(),s=sim.s,a=s.trip,r=s.run,prep=!S.playing;
    if(s.phase&&!prep){dialog.close();return;}
    if(tab==='signal'&&!force)return;
    const sig=[s.wave,s.cores,s.res,r.coins,r.perks,r.faith,r.choice,r.bless,Math.ceil(r.lock),Math.ceil(r.shield),r.draw,
      Math.ceil(r.ask),r.trapSlot,r.trapCd.map(Math.ceil),a.route,a.ranks,r.branch,r.stock,s.turrets.length,a.rigs.map(f=>f.level),r.belts,sim.economy.home(),a.hand].join();
    if(!force&&sig===last)return;
    last=sig;
    const sending=tab==='signal';
    const labels=prep?['こびと','神さま','攻略順']:kami()?['加護・信仰','設備','作戦']:['工房',t('kit'),'作戦'];
    $('workTitle').textContent=sending?t('signal'):prep?'出発準備':kami()?'神さまの支援':'こびとの作戦';
    $('workDone').textContent=prep?'決定':'戻る';
    dialog.classList.toggle('signals',sending);
    tabs.hidden=sending;
    tabs.innerHTML=sending?'':labels.map((label,i)=>btn('data-tab="'+i+'"',label,'','',i===tab)).join('');
    const y=dialog.scrollTop;
    body.innerHTML=sending?signals():tab===2?routePanel(sim,prep,kami()):prep?preparation(tab,pick):
      kami()?(tab?facilities(sim):blessings(sim)):(tab?kit(sim):shop(sim));
    if(!sending&&!prep&&!paused()&&(!kami()||tab!==0))body.innerHTML=note(t('active'))+body.innerHTML;
    paintIcons(body);dialog.scrollTop=y;
  }
  tabs.onclick=e=>{
    const b=e.target.closest('[data-tab]');if(!b)return;
    tab=+b.dataset.tab;pick=null;render(true);dialog.scrollTop=0;
  };
  body.onclick=e=>{
    const b=e.target.closest('button');if(!b||b.disabled)return;
    const d=b.dataset,sim=getSim(),r=sim.s.run;
    if(d.region){
      if(!S.playing)setup.order=[d.region,...(setup.order||sim.regions).filter(v=>v!==d.region)];
      else if(kami()){act('pin',sim.regions.indexOf(d.region));dialog.close();}
      else act('route',sim.regions.indexOf(d.region));
    } else if(!S.playing){
      if(d.hero!==undefined){
        setup.hero=+d.hero;setup.pets.length=2;
        if(setup.hero===5)setup.pets.push(PET.findIndex((_,i)=>!setup.pets.includes(i)));
      }else if(d.god!==undefined)setup.god=+d.god;
      else if(d.slot){
        const [group,n]=d.slot.split('-');pick={group,slot:+n};
      }else if(d.change!==undefined&&pick){
        const {group,slot}=pick,list=setup[group]||setup.hand;
        const i=group==='pray'?slot+6:slot,j=list.indexOf(+d.change);
        if(j>=0)list[j]=list[i];list[i]=+d.change;pick=null;
      }
    }else if(kami()){
      if(d.perk!==undefined)act('god',[2,+d.perk,r.draw]);
      else if(d.bless!==undefined)act('god',[1,+d.bless]);
      else if(d.block!==undefined)act('god',[3]);
    }else if(d.rank!==undefined)sim.trip.grow(+d.rank);
    else if(d.evolve!==undefined)sim.economy.evolve(+d.evolve);
    else if(d.keep!==undefined)sim.arsenal.protect(+d.keep);
    else if(d.recall!==undefined)sim.arsenal.recall(false);
    else if(d.switch!==undefined)r.active=+d.switch;
    else if(d.trap!==undefined)r.trapSlot=+d.trap;
    else if(d.ask!==undefined){
      S.ask=+d.ask;dialog.close();toast(t('sendSignal'));return;
    }
    render(true);
    if(d.slot)body.querySelector('[data-slot="'+d.slot+'"]')?.scrollIntoView({block:'center'});
  };
  function show(i=0){
    if(S.playing&&getSim().s.phase)return;
    reset();pick=null;tab=i;
    dialog.showModal();render(true);dialog.scrollTop=0;
  }
  $('btnPrep').onclick=()=>show();
  $('wallet').onclick=()=>show();
  $('grace').onclick=()=>show();
  $('ask').onclick=()=>{
    if(S.ask!=null){S.ask=null;toast(t('cancel'));}
    else if(!getSim().s.run.ask) show('signal');
  };
  $('workDone').onclick=()=>{
    if(!S.playing)try{localStorage.setItem(key,JSON.stringify(setup));}catch{}
    dialog.close();
  };
  const paused=()=>dialog.open&&S.solo&&!(kami()&&tab===0);
  return {render,close:()=>dialog.close(),paused};
}
