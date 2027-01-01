// 全体図の棚。近道も通常の「カードを選んで地面をタップ」と同じ発注を1件だけ送る。
import {front,defend,assist,production,leadGun,lines,covers,linkReach} from './dispatch.js';
import {TUNE} from './data/tune.js';
import {CARDS} from './data/builds.js';
import {shortage} from './materials.js';
import {modelArt,paintIcons} from './icons.js';

const el=id=>document.getElementById(id);
const put=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
const same=(a,b)=>a&&b&&a.node===b.node&&a.id===b.id&&a.cost===b.cost;

export function consoleDeck(S,views,getSim,commit,reset,ui){
  const shelf=el('opDeck'),note=el('opNote'),guard=el('opGuard'),line=el('opLine'),aid=el('opAid');
  const app=el('app');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let current,stamp=-1,card,page,lastLine,lastLane=-1,previous,held=null;
  const playing=()=>S.playing&&S.view==='kami'&&!getSim().s.phase&&!getSim().coop.drill;
  function direction(p){
    const [x,z]=S.world.toWorld(p.x,p.y);
    const [u,v]=views.C.project({x,y:0,z}),[a,b]=views.C.project({x:0,y:0,z:0});
    return (Math.abs(u-a)>9?u<a?'左':'右':'')+(Math.abs(v-b)>9?v<b?'上':'下':'');
  }
  function click(button,action){
    button.onpointerdown=()=>{held={button,line:lastLine,lane:lastLane,sim:current};};
    button.onpointercancel=()=>{held=null;};
    button.onclick=e=>{
      const start=e.detail?held:null;
      held=null;
      if(!playing()||button.disabled||start&&(start.sim!==getSim()||start.button!==button))return;
      const p=action(getSim(),start);
      if(!p){ui.toast('状況が変わったよ。もう一度選んでね');return;}
      reset();S.from=null;S.card=-1;ui.view(S);
      commit(p.x,p.y,p.id);
      stamp=-1;
    };
  }
  click(guard,(sim,start)=>defend(sim,start?.lane??lastLane));
  click(line,(sim,start)=>{
    const q=production(sim);
    return same(start?.line||lastLine,q)&&same(lastLine,q)?q:null;
  });
  click(aid,sim=>assist(sim,true));

  function key(button,title,info,ready,art){
    put(button.querySelector('b'),title);put(button.querySelector('small'),info);
    if(button.disabled===ready)button.disabled=!ready;
    const i=button.querySelector('i');
    if(art&&art!==i.dataset.art){i.dataset.art=art;paintIcons(button);}
  }
  return sim=>{
    if(S.view!=='kami'){current=null;return;}
    const {s}=sim,{run:r,trip:a}=s;
    if(sim!==current){
      current=sim;stamp=-1;previous=null;held=null;
      shelf.hidden=!!sim.coop.drill;
      delete app.dataset.coach;
    }
    if(!playing())return;
    if(s.t>=stamp&&s.t-stamp<.12&&S.card===card&&S.page===page)return;
    stamp=s.t;card=S.card;page=S.page;
    const n=lines(s),lead=leadGun(s),boss=s.enemies.find(e=>e.kind===2);
    const target=boss||{x:r.heroX,y:r.heroY};
    const active=covers(lead,target,linkReach(n));
    const lane=front(sim);
    lastLane=lane;
    const where=lane<0?'待機':direction(sim.posts.posts[lane]);
    key(guard,'つみき砲','無料・'+where,lane>=0);
    key(aid,boss?'ボス援護':'相棒援護',active?'援護中':'無料・つみき砲',!active);
    lastLine=production(sim);
    const q=lastLine;
    const cost=q?.cost||'完成';
    const area=q&&cost.length<=4?direction(q)+'・':'';
    key(line,q?.name||'工場 Lv.5',area+cost,!!q&&!shortage(s.res,q.price),modelArt(CARDS,q?.id??5));
    let towers=0,linked=0;
    for(const t of s.turrets)if(t.type===0){
      towers++;
      if(covers(lead,t,linkReach(n)))linked++;
    }
    const alert=sim.raids.warning(),trails=sim.raids.trails(),two=!!(trails&(trails-1));
    const danger=!!r.alert||!!alert;
    const empowered=lane>=0&&covers(lead,point(sim,lane),6);
    // 通知は手元だけ。タップ位置や個々の撃破を通常兵の探知に使わない。
    // 資源を工場だけに使い切らないよう、手札にある防衛手段を案内する。
    const slot=a.hand.indexOf(0),tool=slot>=0?0:2,tab=slot>1?1:0;
    const offer=lead&&empowered&&(a.rigs.length||danger)&&!shortage(s.res,sim.industry.cost(tool))&&
      (tool===0 ? linked<2&&towers<TUNE.turretMax : !s.traps.some(t=>!t.pilot));
    let msg,coach='';
    if(card===0&&lead)msg='指揮砲の少し横をタップして攻撃塔を建てよう';
    else if(card===2)msg='敵が通る道の上をタップしてばね罠を設置';
    else if(card>=0)msg=card===6?'道のそばに設置。最後の1基が指揮砲':card===1?'強化する設備を選んでね':card===27?(S.from?'移設先を選んでね':'動かす設備を選んでね'):CARDS[card][0]+'　'+CARDS[card][1];
    else if(!lead&&lane>=0)msg='まずは「つみき砲」で来る道を守ろう';
    else if(boss&&a.warning&&a.hand.includes(3)&&!r.miracle&&!shortage(s.res,sim.industry.cost(3)))msg='ボスの大技！ 落雷を当てると中断';
    else if(two)msg='２方向から襲撃！ 指揮砲の候補は'+where;
    else if(danger&&!empowered&&lane>=0)msg=where+'から襲撃！ '+(s.t>=TUNE.armorBegin?'指揮砲で装甲を貫こう':'つみき砲で攻撃塔を強化');
    else if(offer){
      coach=page===tab?'card'+tool:'tab'+tab;
      const label=page===tab?'':'「'+(tab?'支援':'戦闘')+'」の';
      msg=label+(tool===2?'ばね罠を道の上に置こう':linked?'攻撃塔を指揮砲のそばにもう１基':'攻撃塔を選んで指揮砲のそばに置こう');
    }
    else if(boss&&active)msg=a.opening?'今がチャンス！ 反撃の威力アップ':'援護中　指揮砲の近くでタレット強化';
    else if(boss&&!danger)msg='ボスと交戦中！ 援護か、次の防衛か';
    else if(!a.rigs.length&&q&&!line.disabled)msg='ネジが届いたよ。工場で自動採取しよう';
    else if(!lead)msg='相棒援護でパイロットの近くに設置';
    else if(!a.rigs.length&&!danger){
      const guns=s.turrets.filter(t=>t.type===-1).length;
      msg=guns<TUNE.blockMax?'つみき砲 '+guns+'/'+TUNE.blockMax+'基　最後の１基が指揮砲':'次は最古の１基を移動。近くの攻撃塔を強化';
    }
    else if(q?.id===13&&!n&&!danger)msg='ベルトで自動搬送。指揮砲もパワーアップ';
    else if(danger&&empowered&&s.t>=TUNE.armorBegin)msg='装甲を貫通中　指揮砲 ＋ 攻撃塔 '+linked+'基';
    else msg='指揮砲　攻撃塔 '+linked+'基を強化　　工場接続 '+n+'/2';
    put(note,msg);
    if(app.dataset.coach!==coach)app.dataset.coach=coach;
    const kind=coach||card>=0?'':lane>=0&&!empowered?'guard':boss&&!active?'aid':!line.disabled?'line':'';
    if(shelf.dataset.focus!==kind)shelf.dataset.focus=kind;
    if(previous&&previous.n<n&&!reduce.matches&&line.animate)
      line.querySelector('i').animate([{transform:'rotate(-20deg)'},{transform:'rotate(20deg) scale(1.17)'},{transform:'none'}],{duration:340});
    previous={n};
  };
}
function point(sim,i){
  const [x,y]=sim.at(sim.enemyRoad+i,12);
  return {x,y};
}
