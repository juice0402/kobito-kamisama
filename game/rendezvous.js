import {drillTitles} from './coop.js';
// 部屋の席・合鍵・開始の権限は既存のまま。合意は今回の run の中だけに閉じる。
const $=id=>document.getElementById(id);
const bit=v=>v===0||v===1;
export function rendezvous({pair,S,ui,work,room,launch,sync}){
  let known=false,run=0,seed,base,swap=0,mine=0,other=0,want=0,mate=0,restarting=false;
  const role=()=>swap?(base==='kami'?'kobito':'kami'):base;
  const tell=()=>pair.sendWorld({k:'ready',seed,run,drill:S.drill||0,swap,yes:mine,active:+S.playing});
  function show(){
    document.querySelector('#meeting .hill span').textContent=S.drill?'90秒・'+drillTitles[S.drill]:'島のシード '+seed;
    if(!known)document.querySelector('#meeting .hill span').textContent='作戦を確認中…';
    $('ready').disabled=!known;
    const pilot=role()==='kobito';
    $('leftName').textContent=pilot?'あなた':'相棒';
    $('rightName').textContent=pilot?'相棒':'あなた';
    $('leftOk').textContent=(pilot?mine:other)?'✓ 準備OK':'準備中';
    $('rightOk').textContent=(pilot?other:mine)?'✓ 準備OK':'準備中';
    $('ready').textContent=mine?'準備を取り消す':'準備完了';
    $('change').disabled=!!mine;
  }
  function start(){
    S.waiting=false;$('meeting').hidden=true;
    mine=other=1;
    launch(seed,role(),run);
    tell();sync();
  }
  function arrive(id,seat,no){
    const replay=run&&want&&want===mate;
    if(replay&&want===2)swap^=1;
    run=no;seed=id;base=seat;mine=other=mate=want=0;restarting=false;
    S.solo=false;S.playing=false;S.waiting=true;ui.play();
    if(replay)return start();
    known=pair.isHost();
    S.drill=known?+$('roomDrill').value:0;
    $('meeting').hidden=false;
    show();tell();
  }
  function leave(){
    run=mine=other=want=mate=swap=0;
    S.waiting=false;$('meeting').hidden=true;$('roomDrill').value='0';
  }
  function votes(){
    $('endSwap').ariaPressed=String(want===2);
    $('endRetry').ariaPressed=String(want===1);
    $('endP').textContent=mate?'相棒の希望　'+(mate===1?'もう一度！':'役割交代'):want?'相棒の返事を待っています…':room.stats();
    if(pair.isHost()&&want&&want===mate&&!restarting){
      restarting=true;pair.restart();
    }
  }
  function vote(choice){
    if(!run||restarting||$('endBox').hidden)return;
    want=choice;pair.sendWorld({k:'again',seed,run,want});votes();
  }
  function resync(){
    if(!run)return;
    tell();
    if(S.playing){sync();if(want)pair.sendWorld({k:'again',seed,run,want})}
  }
  function receive(m){
    if(m.k!=='ready'&&m.k!=='again')return !S.playing;
    if(!run||seed!==m.seed||run!==m.run)return true;
    if(m.k==='again'){
      if(S.playing&&[0,1,2].includes(m.want)){
        mate=m.want;if(!$('endBox').hidden)votes();
      }
    }else if(bit(m.active)&&bit(m.yes)&&bit(m.swap)){
      // 初回は部屋を作った側の選択、復帰時は進行中の相手の選択を使う。
      if(!S.playing&&(!pair.isHost()||m.active)){
        if(![0,1,2,3].includes(m.drill))return true;
        S.drill=m.drill;known=true;
      }
      if(S.playing){
        if(!m.active)resync();
      }else if(m.active){
        swap=m.swap;start();
      }else{
        other=m.yes;
        if(mine&&other)start();
        else{show();if(mine||pair.isHost()&&!other)tell()}
      }
    }
    return true;
  }
  $('ready').onclick=()=>{
    mine^=1;tell();
    if(mine&&other)start();else show();
  };
  $('roomPrep').onclick=()=>work.prepare(+(pair.role()==='kami'));
  $('change').onclick=()=>work.prepare(+(role()==='kami'));
  $('meetBack').onclick=()=>pair.askLeave();
  $('endSwap').onclick=()=>vote(2);
  $('endChange').onclick=()=>{
    vote(0);work.prepare(+(role()==='kami'));
  };
  const join=document.querySelector('.pjoin');
  function input(on){
    join.hidden=!on;$('pMake').hidden=$('enterCode').hidden=on;
    if(on)$('pCode').focus();
  }
  $('enterCode').onclick=()=>input(true);
  $('pairBack').onclick=()=>{
    if(!join.hidden&&$('pRoom').hidden)input(false);else $('pLeave').click();
  };
  $('pairClose').onclick=()=>{
    $('pLeave').click();if(!$('pair').hidden)$('pLeave').click();
    input(false);room.home();
  };
  $('copyCode').onclick=async()=>{
    try{await navigator.clipboard.writeText($('pCodeN').textContent);ui.toast('コードをコピーしました')}
    catch{ui.toast('コードを長押ししてコピーできます')}
  };
  new MutationObserver(()=>{
    const visible=!$('pair').hidden;
    $('title').inert=visible;
    if(!visible)input(false);
  }).observe($('pair'),{attributes:true,attributeFilter:['hidden']});
  return {arrive,leave,receive,resync,vote};
}
