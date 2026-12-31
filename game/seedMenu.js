import {makeMap} from './mapgen.js';
import {cargo,island,seedValue,todaySeed,timetable} from './itinerary.js';

// 「おまかせ」でも画面に出した島で出発。指定・日替わりは同じ島に再挑戦できる。
// 直前の出撃だけをメモリに置く。端末セーブにも部屋にも入力した文字列は残さない。
export function seedChoice(value,random=Math.random){
  let number=seedValue(value),fixed=!!number,used=false,last=0;
  function roll(){
    const previous=number;
    for(let i=0;i<16;i++){
      number=1+Math.floor(random()*999999999);
      if(!previous||number!==previous&&island(number).kind!==island(previous).kind)break;
    }
    if(number===previous)number=number%999999999+1;
    used=fixed=false;
    return number;
  }
  if(!number)roll();
  function select(v){
    const n=seedValue(v);
    if(!n)return false;
    number=n;fixed=true;used=false;return true;
  }
  function preview(){return used&&!fixed?roll():number;}
  function launch(){preview();used=true;return last=number;}
  function played(n){last=n;if(n===number)used=true;}
  return {get number(){return number;},get fixed(){return fixed;},get last(){return last;},select,roll,preview,launch,played};
}

function paintMap(el,m){
  const ctx=el.getContext('2d');
  if(!ctx)return;
  el.width=m.W;el.height=m.H;
  // 下見の小さな地図も、島の小さなバイオーム（森・岩場・花畑・砂浜）の色で。溶岩は暗い岩の色。
  const atlas=['#85ce87','#8f6964','#d7f4ff','#31a777','#eca872'],wild=['#85ce87','#5fa154','#bdb894','#aedb70','#ecdca4','#d3b98c','#c9c27f'];
  ctx.fillStyle='#4baebe';ctx.fillRect(0,0,m.W,m.H);
  for(let i=0;i<m.tile.length;i++){
    if(!m.tile[i])continue;
    ctx.fillStyle=m.tile[i]===2?'#ffdda0':m.tile[i]===3?'#fff3c2':m.biome[i]?atlas[m.biome[i]]:wild[m.zone?.[i]||0];
    ctx.fillRect(i%m.W,Math.floor(i/m.W),1,1);
  }
}
export function mountSeedMenu(choice,loader){
  if(loader){
    for(const b of document.querySelectorAll('[data-home]'))b.addEventListener('click',loader.cancel);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)loader.cancel();});
  }
  const el=id=>document.getElementById(id);
  const input=el('seedInput'),note=el('seedNote'),panel=el('islandCard');
  // 戦場では説明を重ねない。必要な人だけ出撃前に効果を確認できる。
  const guide=document.createElement('details');
  guide.className='postGuide';
  const title=document.createElement('summary');
  title.textContent='12種類のおもちゃの使い方';
  guide.append(title);
  for(const [name,hint,color] of cargo){
    const row=document.createElement('div'),toy=document.createElement('b');
    toy.textContent=name;toy.style.setProperty('--toy','#'+color);
    row.append(toy,hint);guide.append(row);
  }
  panel.querySelector('.seedTray').append(guide);
  panel.addEventListener('toggle',()=>{
    panel.querySelector('.editIsland').textContent=panel.open?'閉じる':'変更';
    if(!panel.open)guide.open=false;
  });
  let drawn;
  const show=()=>{
    const n=choice.number,info=island(n);
    el('seedN').textContent=n;
    el('seedName').textContent=info.name;
    el('seedTip').textContent=info.tip;
    el('seedMode').textContent=choice.fixed?(n===todaySeed()?'今日の島':'番号指定'):'おまかせ';
    panel.style.setProperty('--accent','#'+info.color);
    el('lastIsland').disabled=!choice.last;
    input.value='';
    input.placeholder='シードを入力';
    note.textContent=choice.fixed?'再戦も同じ島。おまかせで新しい島へ。':'再戦すると新しい島に出発します。';
    const deck=timetable(n)[0].pair;
    el('firstPost').textContent=deck.map(i=>cargo[i][0]).join(' と ');
    el('firstHint').textContent=deck.map(i=>cargo[i][1]).join(' ／ ');
    const pending=loader?.preview(n);
    if(drawn!==n){paintMap(el('seedMap'),pending??makeMap(n));drawn=n;}
  };
  const select=n=>{
    if(!choice.select(n)){
      note.textContent='1〜999999999 の数字を入れてね。';
      input.focus();return;
    }
    show();input.blur();
  };
  el('seedForm').onsubmit=e=>{e.preventDefault();select(input.value);};
  el('dailyIsland').onclick=()=>select(todaySeed());
  el('lastIsland').onclick=()=>select(choice.last);
  el('btnRemap').onclick=()=>{choice.roll();show();};
  el('copySeed').onclick=async()=>{
    try{
      await navigator.clipboard.writeText(String(choice.number));
      note.textContent='シードをコピーしたよ。';
    }catch{
      input.value=String(choice.number);input.focus();input.select();
      note.textContent='番号を長押ししてコピーできます。';
    }
  };
  el('playMenu').addEventListener('click',()=>{
    choice.preview();show();panel.open=false;el('playPanel').scrollTop=0;
  });
}
