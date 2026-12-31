// 編成だけの選択画面。装備の枠と候補のページは保存しない。
import {HERO,GOD,PET,GUN,TRAP,GRACE,CARDS,equipment,miracles} from './data/builds.js';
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
// 左からタレット2つ、罠2つ。出撃時に押す場所と同じ呼び方にする。
const positions={guns:['左端','中央左'],traps:['中央右','右端']};
const slotName=(key,n)=>positions[key]?.[n]??String(n+1);
function slots(key,ids){
  const [title,data]=groups[key];
  const cells=ids.map((i,n)=>{
    const label=data[i][0],pos=slotName(key,n);
    return '<button data-slot="'+key+'-'+n+'" aria-label="'+title+' '+pos+'　'+label+'">'+
      art(data,i)+'<b>'+label+'</b></button>';
  });
  return '<section class="kitGroup '+key+'"><div class="kitLabel">'+title+'</div><div class="kitSlots">'+cells.join('')+'</div></section>';
}
function overview(tab,b){
  const [name,hint]=tab?GOD[b.god]:HERO[b.hero],skin=profile.skin[tab];
  const role=tab?'god':'hero',support=GRACE[profile.bless];
  const tools=tab?
    slots('equip',b.hand.slice(0,6))+slots('pray',b.hand.slice(6))+
    '<section class="kitGroup initial"><div class="kitLabel">サポート</div><div class="kitSlots">'+
    '<button data-open="initial">'+art(GRACE,profile.bless)+'<b>'+support[0]+'</b></button></div></section>':
    slots('guns',b.guns)+slots('traps',b.traps)+slots('pets',b.pets);
  return '<div id="preview" aria-hidden="true"></div><div class="kitRack">'+
    '<div class="kitHead"><button data-open="'+role+'" aria-label="'+groups[role][0]+'を変更　'+name+'　'+hint+'">'+
    '<b>'+name+'</b><small>'+hint+'</small></button>'+
    '<button data-open="skin">'+color(tab,skin)+'<b>スキン</b><small>'+SKIN[tab][skin]+'</small></button></div>'+
    '<div class="kitGrid">'+tools+'</div></div>';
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

export function createLoadout(build,save){
  let pane=null;
  function open(tab,key,slot){
    const [name,data,pool]=groups[key];
    const list=key==='equip'||key==='pray'?build.hand:build[key];
    const index=key==='pray'?slot+6:slot;
    const current=key==='skin'?profile.skin[tab]:key==='initial'?profile.bless:slot==null?list:list[index];
    let choices=pool||all(data||SKIN[tab]);
    if(data===HERO||data===GOD)choices=choices.filter(i=>profile.unlocked(tab,i));
    pane={key,slot,index,list,current,data,choices,page:Math.max(0,Math.floor(choices.indexOf(current)/limit)),
      title:name+(slot==null?'':' ・ '+slotName(key,slot)+'　'+data[current][0])};
  }
  function view(tab){
    if(!pane)return {title:'編成',html:overview(tab,build),done:'この編成で決定'};
    const {key,title,page,choices,current,data,slot,list}=pane;
    const done='編成に戻る';
    if(key==='sets')return {title,done,html:presets(tab,pane.confirm,pane.status)};
    const pages=Math.ceil(choices.length/limit);
    const buttons=choices.slice(page*limit,page*limit+limit).map(i=>{
      const picked=current===i,locked=key==='skin'&&!profile.owned(tab,i);
      const [name,hint]=data?data[i]:[SKIN[tab][i],locked?'ショップで解放':picked?'装備中':'変更する'];
      const swap=slot!=null&&!picked&&list.includes(i);
      return '<button data-'+(slot==null?key:'change')+'="'+i+'" aria-pressed="'+picked+'" '+(locked?'disabled':'')+'>'+
        (data?art(data,i):color(tab,i))+'<b>'+name+'</b><small>'+(swap?'入替 ・ ':'')+hint+'</small></button>';
    });
    const help=key==='traps'?'各1台・再タップで移設。留守中は回収ロボに注意':key==='pets'?'ビーバーがいない時は自分で納品':key==='equip'?'つみき砲・ネジ工場・ベルトは標準装備':'';
    const nav=pages>1?'<div class="kitPager"><button data-turn="-1" aria-label="前の候補">‹</button>'+
      '<span aria-live="polite">'+(page+1)+' / '+pages+'</span><button data-turn="1" aria-label="次の候補">›</button></div>':'';
    return {title,done,html:'<div class="kitChoices">'+buttons.join('')+'</div>'+
      (help?'<div class="kitHint">'+help+'</div>':'')+nav};
  }
  function select(tab,d){
    if(d.open)return open(tab,d.open);
    if(d.slot){
      const [key,n]=d.slot.split('-');
      return open(tab,key,+n);
    }
    if(!pane)return;
    const {key,index,list,choices}=pane;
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
      if(j>=0)list[j]=list[index];
      list[index]=id;
    }
    pane=null;
  }
  return {view,select,back:()=>{pane=null},picking:()=>!!pane};
}
