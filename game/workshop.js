import {royalId,royals} from './royals.js';
import {variants,express,specs} from './mods.js';
// 出発前の選択だけをこの端末に覚える。資源・育成・戦闘結果は持ち越さない。
import {createLoadout} from './loadout.js';
import {turnKit} from './motion.js';
import { toyOf } from './data/captains.js';
import { t } from './data/text.js';
import { paintIcons,modelArt } from './icons.js';
import { TUNE } from './data/tune.js';
import { GUN,TRAP,GRACE,GEAR,SIGNAL,PERK,CARDS,defaultBuild } from './data/builds.js';

import {profile,validSide} from './profile.js';
import {screws,gears,priceText} from './materials.js';

const $=id=>document.getElementById(id), key='kobito.workshop.build.1';
export const setup=defaultBuild();
try {
  const v=JSON.parse(localStorage.getItem(key));
  if(validSide(v,0)&&validSide(v,1)&&profile.unlocked(0,v.hero)&&profile.unlocked(1,v.god)) {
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
  const [label,hint]=arr[i];
  return btn('data-'+name+'="'+i+'"',label,hint,modelArt(arr,i,art),sel===i);
}));
function strategy(sim,kami){
  const {s,regions}=sim;
  if(sim.coop.drill)return title('90秒の防衛ごっこ')+
    note(kami?'札を外して隊長の印をタップ。相棒からの合図も手がかり。':'ひもを先に切るか、兵が追いつくまで待つか。動いてクマに触れよう。')+
    note('ひも・電池・太鼓が壊れても、残った本体はトイベースを目指すよ。')+
    note('矢印は相棒の番。輪が消える前に P は接触、O はタップ。')+
    note('道のそばの赤い電池は連射強化。寄り道するかは自由！');
  const biome=regions[s.trip.route[Math.min(3,s.cores)]];
  const [,boss,hint]=royals[royalId(biome)];
  const ids=new Set([...(sim.waves[s.wave]?.leaders||[]),...s.enemies.filter(e=>e.cap).map(e=>e.kind)]);
  return (ids.size?title('中隊長と弱点')+[...ids].map(i=>note('【'+toyOf[i].icon+'】'+toyOf[i].name+' ・ '+toyOf[i].attack+' ／ '+toyOf[i].weak)).join(''):'')+
    note(t('captainHelp'))+title('作戦メモ　'+s.cores+'/'+regions.length)+
    note('左右のネジは建設に。上下のゼンマイ工房で歯車を集めて上位設備を作ろう。')+
    note(boss+' ・ '+hint+' 回避か落雷で反撃のチャンス。トイベースに着いたら負け。')+
    note('全体図では道の矢印と砂ぼこりが手がかり。カードを外すとピンを置けるよ。');
}
const purse=s=>'<div class="purse">コイン '+s.run.coins+'　ネジ '+screws(s.res)+'　歯車 '+gears(s.res)+'</div>';
function shop(sim){
  const {s,economy:E}=sim,r=s.run,a=s.trip,near=E.home();
  return purse(s)+title(near?'ワークベンチで装備を強化':'トイベースの近くで購入できます')+
    row(GEAR.map(([label,hint,art],i)=>{
      const price=E.price(i);
      return btn('data-rank="'+i+'"',label+' '+a.ranks[i],hint+' '+(price?'●'+price:'最大'),art,false,!near||!price||r.coins<price);
    }))+title('レンチ Lv.2 で分岐進化')+row(['連射を加速','弾丸が貫通','専用カスタム'].map((name,i)=>
      btn('data-evolve="'+(i+1)+'"',name,r.branch===i+1?'進化済み':'●'+TUNE.evolvePrice,'upgrade',r.branch===i+1,
        !near||!!r.branch||a.ranks[4]<2||r.coins<TUNE.evolvePrice)))+
    (!r.branch||r.branch===3?title('専用カスタムの効果')+r.guns.map(i=>note(GUN[i][0]+' → '+variants[i].join(' ・ '))).join(''):'')+
    note('装備とコインは今回の出発だけ有効。');
}
function kit(sim) {
  const {s,arsenal:B}=sim,r=s.run;
  return title('足元のタレット ・ 無料 '+B.count()+'/'+B.limit())+
    row(r.guns.map((id,i)=>btn('data-switch="'+i+'"',GUN[id][0],GUN[id][1],modelArt(GUN,id),r.active===i)))+
    title('タレットの保護')+note('トイベースから'+TUNE.guardRadius+'マス以内は自動で保護。上限では保護していない古い砲台から入替。')+
    row(B.units().map((t,i)=>btn('data-keep="'+i+'"',GUN[t.type-1][0]+' '+(i+1),
      t.keep?'保護中 ・ 外す':B.next()===t?'次の回収 ・ 保護':'保護する',t.keep?'shield':modelArt(GUN,t.type-1),t.keep)))+
    btn('data-recall','保護していない砲台を回収','古い順','return',false,!B.next())+
    title('罠を選ぶ ・ 右のボタンで道や巣に設置')+row(r.traps.map((id,i)=>btn('data-trap="'+i+'"',TRAP[id][0],r.trapCd[i]?Math.ceil(r.trapCd[i])+'秒':TRAP[id][1],TRAP[id][2],r.trapSlot===i)))+
    note('資源を自分で運ぶときは、産地の中央で拾ってトイベースへ。');
}
// 戦場の吹き出しからは定型の合図だけ。送るのは従来通り番号と位置。
function signals(){
  const art=['flag','fire','base','alert','shield','drill','heart','bolt'];
  return row([4,7,0,1,2,3,5,6].map(i=>btn('data-ask="'+i+'"',SIGNAL[i],'',art[i])));
}
function blessings(sim) {
  const {run:r}=sim.s;
  return purse(sim.s)+title('ひらめき '+(r.draw>=6?'達成':r.faith+' / '+sim.economy.threshold()))+
    (r.choice?items('perk',PERK,-1,r.choice,'gem'):note('中隊長・キングトイの撃破、納品、お願いへの支援でたまるよ。'))+
    note(PERK.flatMap(([name],i)=>r.perks[i]?[name+' '+r.perks[i]]:[]).join('　'))+
    title('サポートアクション ・ 常時1つ '+(r.lock?'次まで '+Math.ceil(r.lock)+'秒':'無料'))+
    row(GRACE.map(([name,desc,art],i)=>btn('data-bless="'+i+'"',name,i===2&&r.shield?'充填 '+Math.ceil(r.shield)+'秒':desc,art,r.bless===i,!!r.lock||r.bless===i)))+
    note('サポートの選択中も戦闘は進むよ。');
}
function facilities(sim){
  const s=sim.s,r=s.run,blocks=s.turrets.filter(t=>t.type===-1).length;
  const rigs=s.trip.rigs.map(f=>note((sim.resNodes[f.node].x<sim.home.x?'西のネジ工場':'東のネジ工場')+' Lv.'+f.level+'　残り '+r.stock[f.node]+
    (f.level>=4?' 自動転送':r.belts.includes(f.node)?' ベルト搬送':'')+(f.level<5?'　次 '+priceText(sim.industry.cost(1,sim.resNodes[f.node])):'　自家生産')));
  const lines=r.belts.map((i,j)=>btn('data-express="'+j+'"',(sim.resNodes[i].x<sim.home.x?'西':'東')+'のベルト',
    express(r,j)?'速達中':'速達へ ・ 歯車1','belt',express(r,j),express(r,j)||!gears(s.res)));
  const high=r.stations.map((f,i)=>{
    if(f.level<3)return '';
    const label=CARDS[f.id][0]+' #'+(i+1)+' ・ '+(f.y<sim.home.y?'北':'南')+(f.x<sim.home.x?'西':'東');
    return f.mod?note(label+' ・ '+specs[f.mod]):title(label)+row([1,2].map(n=>
      btn('data-mod="'+i+'-'+n+'"',specs[n],n===1?'タレットを加速':'範囲拡大',n===1?'fire':'antenna')));
  }).join('');
  return purse(s)+title('基本設備')+btn('data-block','つみき砲を回収　'+blocks+'/'+TUNE.blockMax,'一番古いものから','blocks',false,!blocks)+
    rigs.join('')+note('基本のネジ工場はネジの産地に。強化で増産、Lv.4で転送、Lv.5で枯渇後も生産。ベルトは資源専用。')+
    (lines.length?row(lines)+note('速達は搬送枠が倍に。産地のネジ工場が加速し、発電所と組むとさらに増産。'):'')+
    (high?title('Lv.3 の分岐 ・ 各設備で一度だけ')+high:note('Lv.3 の支援設備で応援か広域を選べます。'))+
    note('支援設備は同種の一番強い効果を適用。強化は対象を選択、移設は対象→移設先。')+
    title('ツールボックスと基本の道具')+'<div class="legend">'+[...s.trip.hand,1,2,5,6,13,27].map(i=>'<div>'+icon(modelArt(CARDS,i))+'<b>'+CARDS[i][0]+'</b>'+CARDS[i][1]+'</div>').join('')+'</div>';
}
export function mountWorkshop(S,getSim,act,reset,toast){
  const dialog=$('workshop'),body=$('workBody'),tabs=$('workTabs');
  let last='',tab=0,editing=false,after;
  const save=()=>{profile.save();try{localStorage.setItem(key,JSON.stringify(setup));}catch{toast('今回の画面だけで使用します');}};
  const loadout=createLoadout(setup,save);
  const kami=()=>S.playing&&S.view==='kami';
  function render(force=false){
    if(!dialog.open&&!force)return;
    const sim=getSim(),s=sim.s,a=s.trip,r=s.run,prep=editing;
    if(s.phase&&!prep){dialog.close();return;}
    if((prep||tab==='signal')&&!force)return;
    const sig=[s.wave,s.cores,s.res,r.coins,r.perks,r.faith,r.choice,r.bless,Math.ceil(r.lock),Math.ceil(r.shield),r.draw,
      Math.ceil(r.ask),r.trapSlot,r.trapCd.map(Math.ceil),a.route,a.ranks,r.branch,r.stock,r.freight,r.stations.map(f=>[f.x,f.y,f.level,f.mod]),s.turrets.length,a.rigs.map(f=>f.level),r.belts,sim.economy.home(),a.hand].join();
    if(!force&&sig===last)return;
    last=sig;
    const sending=tab==='signal',screen=prep?loadout.view(tab):null,picking=prep&&loadout.picking();
    const labels=prep?['パイロット','オペレーター']:kami()?['サポート','設備','作戦']:['ワークベンチ',t('kit'),'作戦'];
    $('workTitle').textContent=sending?t('signal'):prep?screen.title:kami()?'オペレーターの支援':'パイロットの作戦';
    $('workDone').textContent=prep?screen.done:'戻る';
    dialog.classList.toggle('prepare',prep);
    dialog.dataset.tab=tab;
    document.body.classList.toggle('dressing',prep);
    dialog.classList.toggle('picking',picking);
    $('openSets').hidden=!prep||picking;
    dialog.classList.toggle('signals',sending);
    tabs.hidden=sending||picking;
    tabs.innerHTML=sending?'':labels.map((label,i)=>btn('data-tab="'+i+'"',label,'','',i===tab)).join('');
    const y=dialog.scrollTop;
    body.innerHTML=prep?screen.html:sending?signals():tab===2?strategy(sim,kami()):
      kami()?(tab?facilities(sim):blessings(sim)):(tab?kit(sim):shop(sim));
    if(!sending&&!prep&&!paused()&&(!kami()||tab!==0))body.innerHTML=note(t('active'))+body.innerHTML;
    paintIcons(body);dialog.scrollTop=y;
  }
  tabs.onclick=e=>{
    const b=e.target.closest('[data-tab]');if(!b)return;
    const dir=Math.sign(+b.dataset.tab-tab);
    tab=+b.dataset.tab;render(true);dialog.scrollTop=body.scrollTop=0;
    turnKit(dir);
  };
  $('openSets').onclick=()=>{loadout.select(tab,{open:'sets'});render(true);turnKit(1);};
  body.onclick=e=>{
    const b=e.target.closest('button');if(!b||b.disabled)return;
    const d=b.dataset,sim=getSim(),r=sim.s.run;
    if(editing){
      const before=loadout.picking();
      loadout.select(tab,d);render(true);
      if(d.turn||before!==loadout.picking())turnKit(d.turn?Number(d.turn):before?-1:1);
      return;
    }
    if(kami()){
      if(d.mod!==undefined)act('god',[5,...d.mod.split('-').map(Number)]);
      else if(d.express!==undefined)act('god',[6,+d.express]);
      else if(d.perk!==undefined)act('god',[2,+d.perk,r.draw]);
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
  };
  function show(i=0,prep=false,done){
    if(dialog.open||(!prep&&S.playing&&getSim().s.phase))return;
    editing=prep;after=done;
    reset();loadout.back();tab=i;
    dialog.showModal();render(true);dialog.scrollTop=body.scrollTop=0;
  }
  $('btnPrep').onclick=()=>show(0,true);
  $('wallet').onclick=()=>show();
  $('grace').onclick=()=>show();
  $('ask').onclick=()=>{
    if(S.ask!=null){S.ask=null;toast(t('cancel'));}
    else if(!getSim().s.run.ask) show('signal');
  };
  function back(){
    if(editing&&loadout.picking()){loadout.back();render(true);turnKit(-1);}
    else dialog.close();
  }
  $('workDone').onclick=back;
  dialog.addEventListener('cancel',e=>{
    if(editing&&loadout.picking()){e.preventDefault();back();}
  });
  dialog.addEventListener('close',()=>{
    document.body.classList.remove('dressing');
    if(editing){editing=false;save();after?.();after=null;}
  });
  const paused=()=>dialog.open&&S.solo&&!(kami()&&tab===0);
  return {render,preview:()=>dialog.open&&editing?tab:null,prepare:(i,done)=>show(i,true,done),close:()=>dialog.close(),paused};
}
