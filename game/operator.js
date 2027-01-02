// 全体図の操作盤。ページは2つ：「塔」＝棚の5枚を つまんで置く（game/grab.js・controls.js）／「生産」＝基本資源（つみき・ネジ）の工場。
// 生産のボタンは 産地ごとに1つ。押すたびに「次の1件」（工場 → ベルト → 強化）を、通常の建築と同じ発注で1件だけ送る。
import {lines} from './dispatch.js';
import {CARDS} from './data/builds.js';
import {shortage,payHtml,rares,RES_NAME} from './materials.js';
import {paintIcons} from './icons.js';

const el=id=>document.getElementById(id);
const put=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
const same=(a,b)=>a&&b&&a.node===b.node&&a.id===b.id&&a.cost===b.cost;
const ACT={5:'建てる',13:'ベルト',1:'強化'};

export function consoleDeck(S,views,getSim,commit,reset,ui){
  const app=el('app'),shelf=el('opDeck'),note=el('opNote'),tabs=[el('opTower'),el('opLine')];
  const keys=[...document.querySelectorAll('#lines .line')];
  let current,stamp=-1,card,shown=[],held=null;
  S.page=0;
  const playing=()=>S.playing&&S.view==='kami'&&!getSim().s.phase&&!getSim().coop.drill;
  function direction(p){
    const [x,z]=S.world.toWorld(p.x,p.y);
    const [u]=views.C.project({x,y:0,z}),[a]=views.C.project({x:0,y:0,z:0});
    return Math.abs(u-a)>9?u<a?'左':'右':'';
  }
  function turn(page){
    if(S.page===page)return;
    S.page=page;
    reset();S.from=null;S.card=-1;ui.view(S);
    stamp=-1;
  }
  tabs.forEach((tab,i)=>{tab.onclick=()=>{if(playing())turn(i);};});
  // 押した瞬間に見えていた「次の1件」と、離したときの1件が同じときだけ送る（値段や場所が変わっていたら送らない）。
  keys.forEach((key,i)=>{
    key.onpointerdown=()=>{held={i,line:shown[i],sim:current};};
    key.onpointercancel=()=>{held=null;};
    key.onclick=e=>{
      const start=e.detail&&held?.i===i?held:null;
      held=null;
      if(!playing()||key.disabled||start&&start.sim!==getSim())return;
      const q=lines(getSim())[i]?.next;
      if(!(same(start?.line||shown[i],q)&&same(shown[i],q))){ui.toast('状況が変わったよ。もう一度押してね');return;}
      commit(q.x,q.y,q.id);
      stamp=-1;
    };
  });
  return sim=>{
    const open=S.view==='kami'&&S.page===1;
    if(app.classList.contains('p-line')!==open)app.classList.toggle('p-line',open);
    if(S.view!=='kami'){current=null;return;}
    const {s}=sim,{run:r,trip:a}=s;
    if(sim!==current){
      current=sim;stamp=-1;held=null;S.page=0;
      shelf.hidden=!!sim.coop.drill;
    }
    if(!playing())return;
    if(s.t>=stamp&&s.t-stamp<.12&&S.card===card)return;
    stamp=s.t;card=S.card;
    const list=lines(sim);
    let ready=false;
    list.forEach((o,i)=>{
      const key=keys[i],q=shown[i]=o?.next||null,ok=!!q&&!shortage(s.res,q.price);
      ready||=ok;
      // 1行目＝工場の名前と いまの Lv（建てる前は 産地の向き）・2行目＝次の1件（建てる・ベルト・強化）と値段
      const where=q&&!o.rig?direction(q):'';
      put(key.querySelector('b'),RES_NAME[i]+'工場'+(o?.rig?' Lv.'+o.rig.level:where?'（'+where+'）':''));
      const html=q?'<em>'+ACT[q.id]+'</em>'+payHtml(q.price,s.res):o?.rig?.level===5?'完成':o?'—':'産地なし';
      const small=key.querySelector('small');
      if(small.dataset.html!==html){small.dataset.html=html;small.innerHTML=html;paintIcons(small);}
      if(key.disabled===ok)key.disabled=!ok;
      key.setAttribute('aria-label',(q?q.name+' '+q.cost:RES_NAME[i]+'工場 完成')+(q&&!ok?' 不足':''));
    });
    tabs.forEach((tab,i)=>{
      const on=S.page===i;
      if(tab.getAttribute('aria-selected')!==String(on))tab.setAttribute('aria-selected',on);
    });
    // 「生産」のタブ：払える1件があれば印。工場がまだ無いときは 黄色で知らせる。
    const cue=ready?a.rigs.length?'ready':'first':'';
    if(shelf.dataset.focus!==cue)shelf.dataset.focus=cue;
    // 案内は1行だけ。手元の表示だけで、通常兵の場所や数は使わない。
    const danger=!!r.alert||!!sim.raids.warning();
    let msg;
    if(S.page===1)msg=!a.rigs.length&&!rares(s.res)?'工場には貴重資源（歯車・ビー玉）がいるよ。上下の産地で掘ろう'
      :'押すたびに 工場 → ベルト → 強化。基本資源が自動でふえる';
    else if(card>=0)msg=CARDS[card][0]+'　'+CARDS[card][1];
    else if(!s.turrets.some(t=>t.type<=0))msg='塔をつまんで、道のそばに置こう';
    else if(cue==='first')msg='工場を建てられるよ。「生産」をひらこう';
    else if(danger)msg='襲撃！ 塔を置いて守ろう。同じ塔を重ねると強化';
    else msg='塔を置く・重ねて強化・ひっぱって引っこし';
    put(note,msg);
  };
}
