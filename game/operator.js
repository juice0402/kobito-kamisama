// 全体図の操作盤。ボタンは1つだけ＝ネジの自動採掘（工場 → ベルト → 強化の「次の1件」）。
// ほかは ぜんぶ棚の塔を つまんで置く（game/grab.js・controls.js）。このボタンも 通常の建築と同じ発注を1件だけ送る。
import {production} from './dispatch.js';
import {CARDS} from './data/builds.js';
import {shortage} from './materials.js';
import {modelArt,paintIcons} from './icons.js';

const el=id=>document.getElementById(id);
const put=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
const same=(a,b)=>a&&b&&a.node===b.node&&a.id===b.id&&a.cost===b.cost;

export function consoleDeck(S,views,getSim,commit,reset,ui){
  const shelf=el('opDeck'),note=el('opNote'),line=el('opLine');
  let current,stamp=-1,card,lastLine,held=null;
  const playing=()=>S.playing&&S.view==='kami'&&!getSim().s.phase&&!getSim().coop.drill;
  function direction(p){
    const [x,z]=S.world.toWorld(p.x,p.y);
    const [u,v]=views.C.project({x,y:0,z}),[a,b]=views.C.project({x:0,y:0,z:0});
    return (Math.abs(u-a)>9?u<a?'左':'右':'')+(Math.abs(v-b)>9?v<b?'上':'下':'');
  }
  // 押した瞬間に見えていた「次の1件」と、離したときの1件が同じときだけ送る（値段や場所が変わっていたら送らない）。
  line.onpointerdown=()=>{held={line:lastLine,sim:current};};
  line.onpointercancel=()=>{held=null;};
  line.onclick=e=>{
    const start=e.detail?held:null;
    held=null;
    if(!playing()||line.disabled||start&&start.sim!==getSim())return;
    const q=production(getSim());
    if(!(same(start?.line||lastLine,q)&&same(lastLine,q))){ui.toast('状況が変わったよ。もう一度押してね');return;}
    reset();S.from=null;S.card=-1;ui.view(S);
    commit(q.x,q.y,q.id);
    stamp=-1;
  };
  return sim=>{
    if(S.view!=='kami'){current=null;return;}
    const {s}=sim,{run:r,trip:a}=s;
    if(sim!==current){
      current=sim;stamp=-1;held=null;
      shelf.hidden=!!sim.coop.drill;
    }
    if(!playing())return;
    if(s.t>=stamp&&s.t-stamp<.12&&S.card===card)return;
    stamp=s.t;card=S.card;
    const q=lastLine=production(sim);
    const cost=q?.cost||'完成';
    const area=q&&cost.length<=4?direction(q)+'・':'';
    const ready=!!q&&!shortage(s.res,q.price);
    put(line.querySelector('b'),q?.name||'工場 Lv.5');put(line.querySelector('small'),area+cost);
    if(line.disabled===ready)line.disabled=!ready;
    const i=line.querySelector('i'),art=modelArt(CARDS,q?.id??5);
    if(art!==i.dataset.art){i.dataset.art=art;paintIcons(line);}
    // 案内は1行だけ。手元の表示だけで、通常兵の場所や数は使わない。
    const danger=!!r.alert||!!sim.raids.warning();
    let msg;
    if(card>=0)msg=CARDS[card][0]+'　'+CARDS[card][1];
    else if(!s.turrets.some(t=>t.type<=0))msg='塔をつまんで、道のそばに置こう';
    else if(!a.rigs.length&&ready)msg='ネジが届いたよ。ボタンで自動採掘を始めよう';
    else if(danger)msg='襲撃！ 塔を置いて守ろう。同じ塔を重ねると強化';
    else msg='塔を置く・重ねて強化・ひっぱって引っこし';
    put(note,msg);
    const focus=ready&&!a.rigs.length?'line':'';
    if(shelf.dataset.focus!==focus)shelf.dataset.focus=focus;
  };
}
