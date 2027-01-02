// 編成だけの選択画面。装備の枠と候補のページは保存しない。
import {HERO,GOD,PET,GUN,TRAP,GRACE,CARDS,equipment,miracles,shelf,attackCards,buffCards,deckHand} from './data/builds.js';
import {offensive,support} from './data/traps.js';
import {profile,SKIN} from './profile.js';
import {modelArt} from './icons.js';
import {thumbnail} from './figurines.js';

const groups={
  hero:['フィギュア',HERO],god:['固有能力',GOD],initial:['サポート',GRACE],
  guns:['タレット',GUN],pets:['バディ',PET],traps:['罠',TRAP],
  equip:['設備',CARDS,equipment],pray:['スペシャル',CARDS,miracles],
  skin:['スキン'],sets:['マイセット']
};
const typeArt=['bolt','drill','upgrade','shield','power','tower','turtle','wind','scope','belt'];
const tones=[['#ffc937','#62daba','#f79baf'],['#284767','#498ccc','#a15baf']];
const color=(tab,i)=>'<i class="swatch" aria-hidden="true" style="--tone:'+tones[tab][i]+'"></i>';
const art=(data,i)=>{
  const id=data===GOD?typeArt[i]:modelArt(data,i);
  return thumbnail(id)||'<i aria-hidden="true" data-art="'+id+'"></i>';
};
const all=a=>a.map((_,i)=>i);
const limit=6;
// 画面上の位置だけを使う。出撃時のIDと保存した配列の順番は変えない。
const positions={guns:['左端','中央左'],traps:['中央右','右端']};
const jobs=['自動運搬','自動射撃','警戒','移動・採掘','集中攻撃','引き寄せ','罠の強化','砲の強化'];
const filters=['すべて','攻撃','妨害','強化'];
const trapGroup=i=>offensive(i)?1:support(i)?3:2;
const handKey=key=>key==='equip'||key==='pray';
function slotName(key,n,hand){
  if(handKey(key)){
    const index=shelf(hand).indexOf(hand[key==='pray'?n+6:n]);
    if(index>=0)return '棚の'+(index+1)+'番';
  }
  return positions[key]?.[n]??(n+1+'匹目');
}
function section(key,name,cells,note=''){
  return '<section class="kitGroup '+key+'"><div class="kitLabel">'+name+
    (note?'<span>'+note+'</span>':'')+'</div><div class="kitSlots">'+cells+'</div></section>';
}
// 狭い4列でも「びっくり／ばね」など語の境目で折り返す。
function trapLabel(name){
  if(name.length<=5)return name;
  return name.replace(/^(びっくり|こおり|おとり|火炎|毒霧|ビリビリ|ぐるぐる|どっかん|すいこみ|べたべた|シャボン|ネジ|じしゃく|ペンキ|逆回転|ダッシュ|ゼンマイ|パワー|ブースト|バディ|採掘|ものまね|巨大化)(.+)$/,
    '<span>$1</span><span>$2</span>');
}
function slot(key,n,id,build,recent){
  const [type,data]=groups[key],name=data[id][0],ref=key+'-'+n;
  const role=key==='pets'?'<small>'+jobs[id]+'</small>':'';
  const tag=key==='pray'?'<span class="kitStar" aria-hidden="true">SP</span>':'';
  return '<button data-slot="'+ref+'"'+(recent===ref?' class="kitUpdated"':'')+
    ' aria-label="'+type+' '+slotName(key,n,build.hand)+'　'+name+'を変更　'+data[id][1]+'">'+
    tag+art(data,id)+'<b>'+(key==='traps'?trapLabel(name):name)+'</b>'+role+'</button>';
}
function pilotKit(b,recent){
  return ['guns','traps','pets'].map(key=>section(key,groups[key][0],
    b[key].map((id,n)=>slot(key,n,id,b,recent)).join(''),key==='pets'?'自動で行動':'')).join('');
}
function operatorKit(b,recent){
  // 全体図の棚と同じ順：つみき砲（いつも）＋攻撃の塔2＋バフの塔2。手札の はじめの4枠だけを見せる（保存する8枠の形は そのまま）。
  const row=[0,2].map(k=>section('hand',k?'バフの塔':'攻撃の塔',
    b.hand.slice(k,k+2).map((id,i)=>slot('equip',k+i,id,b,recent)).join(''),
    k?'輪の中の味方を強くする':'<i class="kitLock" aria-hidden="true"></i>つみき砲は いつも持っていく')).join('');
  const [name,hint]=GRACE[profile.bless];
  return row+'<button class="kitSupport" data-open="initial">'+
    '<span>サポート</span>'+art(GRACE,profile.bless)+'<b>'+name+'</b><small>'+hint+'</small></button>';
}
function overview(tab,b,recent){
  const [name,hint]=tab?GOD[b.god]:HERO[b.hero],skin=profile.skin[tab],role=tab?'god':'hero';
  return '<div id="preview" aria-hidden="true"></div><div class="kitRack">'+
    '<div class="kitHead"><button data-open="'+role+'" aria-label="'+groups[role][0]+'を変更　'+name+'　'+hint+'">'+
    '<b>'+name+'</b><small>'+hint+'</small></button>'+
    '<button data-open="skin">'+color(tab,skin)+'<b>スキン</b><small>'+SKIN[tab][skin]+'</small></button></div>'+
    '<div class="kitGrid">'+(tab?operatorKit(b,recent):pilotKit(b,recent))+'</div></div>';
}
function presets(tab,confirm,status){
  return '<div class="kitSets">'+profile.sets[tab].map((v,j)=>{
    const name=v?(tab?GOD[v.god]:HERO[v.hero])[0]:'空き';
    const pictures=v?(tab?v.hand.slice(0,3).map(i=>art(CARDS,i)):
      [art(HERO,v.hero),art(GUN,v.guns[0]),art(PET,v.pets[0])]).join(''):'';
    const ask=confirm===j;
    return '<section><div class="setLabel"><b>'+(j+1)+'　'+name+'</b><span>'+pictures+'</span></div>'+
      (ask?'<button data-abort>やめる</button>':'<button data-load="'+j+'" '+(v?'':'disabled')+'>呼び出す</button>')+
      '<button data-store="'+j+'">'+(ask?'上書きする':v?'上書き':'保存')+'</button></section>';
  }).join('')+'</div><div class="kitHint" role="status">'+(status||'いまの編成を3つまで保存できます')+'</div>';
}

function worn(pane,tab){
  const {key,data,current}=pane;
  const [name,hint]=data?data[current]:[SKIN[tab][current],'スキン'];
  return '<div class="kitCurrent">'+(data?art(data,current):color(tab,current))+
    '<div><b>'+name+'</b><small>'+hint+'</small></div><span>装備中</span></div>';
}
function trapTabs(active){
  return '<div class="kitFilters" role="group" aria-label="罠の絞り込み">'+filters.map((label,i)=>
    '<button data-filter="'+i+'" aria-pressed="'+(i===active)+'">'+label+'</button>').join('')+'</div>';
}
function candidates(tab,pane,hand){
  const {key,current,data,list,slot,page,choices}=pane;
  const start=page*limit;
  return '<div class="kitChoices">'+choices.slice(start,start+limit).map(i=>{
    const picked=current===i,locked=key==='skin'&&!profile.owned(tab,i);
    const [name,hint]=data?data[i]:[SKIN[tab][i],locked?'ショップで解放':picked?'使用中':'この色に変更'];
    const other=slot!=null&&!picked?list.indexOf(i):-1;
    // 棚に出ていない うめ草の枠（5・6枠目）にある物は、ふつうの候補として見せる
    const swap=other<0||key==='equip'&&other>3?'':slotName(key,key==='pray'?other-6:other,hand)+'と交換';
    const badge=picked?'装備中':swap;
    return '<button data-'+(slot==null?key:'change')+'="'+i+'" aria-pressed="'+picked+'" '+(locked?'disabled':'')+'>'+
      (badge?'<span class="kitBadge">'+badge+'</span>':'')+
      (data?art(data,i):color(tab,i))+'<b>'+name+'</b><small>'+hint+'</small></button>';
  }).join('')+'</div>';
}
export function createLoadout(build,save){
  let pane=null,recent=null;
  function open(tab,key,slot){
    recent=null;
    if(key==='sets'){pane={key,title:groups.sets[0]};return;}
    const [name,data,pool]=groups[key];
    const list=handKey(key)?build.hand:build[key];
    const index=key==='pray'?slot+6:slot;
    const current=key==='skin'?profile.skin[tab]:key==='initial'?profile.bless:slot==null?list:list[index];
    let choices=pool||all(data||SKIN[tab]);
    if(key==='equip')choices=slot<2?attackCards:buffCards;   // 1・2枠目は攻撃の塔、3・4枠目はバフの塔
    if(data===HERO||data===GOD)choices=choices.filter(i=>profile.unlocked(tab,i));
    const place=slot==null?'':slotName(key,slot,build.hand)+(handKey(key)?'目　':'の');
    pane={key,slot,index,list,current,data,choices,filter:0,page:Math.max(0,Math.floor(choices.indexOf(current)/limit)),
      title:place+(key==='equip'?slot<2?'攻撃の塔':'バフの塔':name)+'を変更'};
  }
  function view(tab){
    if(!pane)return {title:'編成',html:overview(tab,build,recent),done:'この編成で決定'};
    const {key,title,page,choices}=pane;
    const done='編成に戻る';
    if(key==='sets')return {title,done,html:presets(tab,pane.confirm,pane.status)};
    const count=Math.ceil(choices.length/limit);
    const help=key==='traps'?'各1台。もう一度押すと足元に移動':key==='pets'?'ビーバーがいない時は自分で納品':key==='equip'?(pane.slot<2?'輪の中の敵を撃つ塔。':'輪の中の味方を強くする・支える塔。')+'つみき砲とネジ工場は いつも持っていく':'';
    const nav=count>1?'<div class="kitPager"><button data-turn="-1" aria-label="前の候補">‹ 前へ</button>'+
      '<span aria-live="polite">'+(page+1)+' / '+count+'</span><button data-turn="1" aria-label="次の候補">次へ ›</button></div>':'';
    return {title,done,html:worn(pane,tab)+(key==='traps'?trapTabs(pane.filter):'')+
      candidates(tab,pane,build.hand)+(help?'<div class="kitHint">'+help+'</div>':'')+nav};
  }
  function select(tab,d){
    if(d.open)return open(tab,d.open);
    if(d.slot){
      const [key,n]=d.slot.split('-');
      return open(tab,key,+n);
    }
    if(!pane)return;
    const {key,index,list,choices}=pane;
    if(key==='traps'&&d.filter!=null){
      const filter=Number(d.filter);
      if(filter===pane.filter)return;
      pane.filter=filter;
      pane.choices=all(TRAP).filter(i=>!filter||trapGroup(i)===filter);
      pane.page=0;
      return;
    }
    if(d.turn){
      const pages=Math.ceil(choices.length/limit);
      pane.page=(pane.page+Number(d.turn)+pages)%pages;
      return;
    }
    if(key==='sets'){
      if(d.abort!=null){pane.confirm=null;pane.status='';return;}
      const j=Number(d.store??d.load);
      if(d.store!=null&&profile.sets[tab][j]&&pane.confirm!==j){
        pane.confirm=j;pane.status='セット '+(j+1)+' を上書きしますか？';return;
      }
      if(!profile.preset(d.store!=null?'store':'load',tab,j,build))return;
      build.hand.splice(0,8,...deckHand(build.hand));   // 前の版のセットも「攻撃2・バフ2」に ならべなおす
      save();
      if(d.store!=null){
        pane.confirm=null;pane.status='セット '+(j+1)+(profile.persistent?' に保存しました':' に今回だけ保存しました');return;
      }
    }else if(d.skin!=null&&profile.owned(tab,+d.skin))profile.skin[tab]=+d.skin;
    else if(d.initial!=null)profile.bless=+d.initial;
    else if(d.hero!=null){
      build.hero=+d.hero;
      if(build.hero!==5)build.pets.length=2;
      else if(build.pets.length===2)build.pets.push(PET.findIndex((_,i)=>!build.pets.includes(i)));
    }else if(d.god!=null)build.god=+d.god;
    else if(d.change!=null){
      const id=+d.change,j=list.indexOf(id);
      if(id!==list[index])recent=key+'-'+pane.slot;
      if(j>=0)list[j]=list[index];
      list[index]=id;
    }
    pane=null;
  }
  return {view,select,back:()=>{pane=null;recent=null},picking:()=>!!pane};
}
