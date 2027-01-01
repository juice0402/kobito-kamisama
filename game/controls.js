import {planAt} from './figure/blueprint.js';
// 下中央の固定スティック。別の指のボタン操作では方向を変えない。
export function mountStick(el, enabled) {
  const knob = el.firstElementChild;
  let owner = null, x = 0, y = 0;
  function move(dx, dy) {
    const length = Math.hypot(dx, dy);
    x = dx / Math.max(1, length); y = dy / Math.max(1, length);
    knob.style.transform = `translate(${x * 100}%,${y * 100}%)`;
  }
  function reset() { el.classList.remove('held'); owner = null; move(0, 0); }
  function track(e) {
    if (owner !== e.pointerId) return;
    const b = el.getBoundingClientRect(), r = b.width / 2;
    move((e.clientX - b.left - r) / (r * .66), (e.clientY - b.top - r) / (r * .66));
  }
  el.onpointerdown = e => {
    if (owner !== null || !enabled() || e.button !== 0) return;
    el.classList.add('held'); owner = e.pointerId; el.setPointerCapture(owner); track(e);
  };
  el.onpointermove = track;
  el.onpointerup = el.onpointercancel = el.onlostpointercapture = e => { if (owner === e.pointerId) reset(); };
  window.addEventListener('blur', reset);
  document.addEventListener('visibilitychange', reset);
  return { reset, sim: (dx, dy) => dx == null ? reset() : move(dx, dy),
    vec: () => {
      const m = Math.hypot(x, y);
      return m < .09 ? { x: 0, y: 0, m: 0 } : { x: x / m, y: y / m, m };
    } };
}

import {priceText} from './roleUi.js';
import { t } from './data/text.js';
const $ = id => document.getElementById(id);

// 砲台・罠は押した瞬間に足元へ1つ。指を動かしても狙い直さない。
export function feet(player) {
  // sim.build・通信と同じ 0.1 マス単位で判定する。
  return [Math.round(player.x*10)/10, Math.round(player.y*10)/10];
}

export function mountPlacement(S, views, player, getSim, commit, toast, reason) {
  const aim = $('aim'), hint = $('hint'), field = $('stage');
  const inField=(x,y)=>x>=10 && x<=innerWidth-10 && y>$('statusBar').getBoundingClientRect().bottom && y<=innerHeight-10;
  let pressing = null, drag;
  function cancel() {
    S.blueprint=null;aim.classList.remove("model");
    drag = null; pressing = null; aim.hidden = hint.hidden = true;
  }
  function bindDrop(id,slot,trap) {
    const button=$(id);
    const drop = () => {
      if (!S.playing || S.view !== 'kobito' || getSim().s.phase) return;
      const B=getSim().arsenal,[x,y]=feet(player);
      const why=trap?B.trap(slot,x,y):B.drop(x,y,slot);
      if(why)toast(reason(trap&&why==='bRoad'?'farmTrap':why));
    };
    button.onpointerdown = e => {
      if (e.button !== 0 || pressing !== null || e.clientX < 10 || e.clientX > innerWidth-10) return;
      pressing = e.pointerId; button.setPointerCapture(e.pointerId);
      drop();
    };
    button.onpointerup = button.onpointercancel = button.onlostpointercapture = e => {
      if (pressing === e.pointerId) pressing = null;
    };
    // 読み上げ・キーボードの決定も受ける。指を離した後の click で二重設置しない。
    button.onclick = e => { if (e.detail === 0 && pressing === null) drop(); };
  }
  bindDrop('place',0,false);bindDrop('place2',1,false);
  bindDrop('trap',0,true);bindDrop('trap2',1,true);

  // オペレーターのカードは、地面で予告して離した場所に確定する。
  function preview(e) {
    S.blueprint=null;aim.classList.remove("model");
    const x = e.clientX, y = e.clientY, sim = getSim();
    const hit = document.elementFromPoint(x, y);
    let p;
    if (inField(x,y) && field.contains(hit)) {
      // 全体図で重なった隊長も、札を外して個別の印から指定できる。
      const mark=S.labels?.find(m=>Math.abs(m.x-x)<=Math.max(m.w*.5,14) && Math.abs(m.y-y)<=(m.h||13));
      const captain=mark && sim.s.enemies.find(o=>o.id===mark.id && o.cap);
      if(captain&&drag.card<0)return [captain.x,captain.y,captain.id];
      if(mark||drag.blocked&&Math.hypot(drag.x-x,drag.y-y)<12){
        drag.blocked=true;hint.hidden=false;aim.hidden=true;
        hint.textContent='札を外してタップ';return;
      }
      drag.blocked=false;
      const g = views.ground(x, y);
      if (g) p = S.world.toTile(g.x, g.z).map(v => Math.round(v*10)/10);
    }
    hint.hidden = false; aim.hidden = !p;
    if (!p) { hint.textContent = t('cancel'); return; }
    // 密集した設備を指で選べるように、対象のない時だけ短い距離を補正する。
    // 同じ模型をプレビューしてからその座標で確定する。空いた地面への新設は動かさない。
    if(drag.card===1||drag.card===27&&!S.from){
      const I=sim.industry,here={x:p[0],y:p[1]};
      const direct=drag.card===1?I.target(here):I.near(here);
      if(!direct){
        let best=20;
        const offer=o=>{
          const [a,b]=S.world.toWorld(o.x,o.y);
          const [u,v]=views.C.project({x:a,y:0,z:b});
          const d=Math.hypot(u-x,v-y);
          if(d>=best)return;
          best=d;p=[o.x,o.y];
        };
        for(const o of sim.s.turrets)if(!o.type)offer(o);
        for(const o of sim.s.run.stations)offer(o);
        if(drag.card===1)for(const o of sim.s.trip.rigs)offer(sim.resNodes[o.node]);
      }
    }
    const why = drag.card < 0 ? '' : sim.canBuild(...p,drag.card,S.from);
    if(!why&&S.figures&&drag.card>=0){
      const model=planAt(sim,drag.card,...p,S.from);
      if(model){
        S.blueprint={...model,x:model.x-S.map.cx,y:model.y-S.map.cy,selection:drag.card};
        aim.classList.add("model");
      }
    }
    const [X,Z] = S.world.toWorld(...p), [sx,sy] = views.C.project({x:X,y:0,z:Z});
    aim.style.left = sx+'px'; aim.style.top = sy+'px';
    aim.classList.toggle('bad', !!why); aim.textContent = why ? '×' : '○';
    hint.textContent = why ? '× '+reason(why) : t(drag.card === 3 ? 'readyBolt' : drag.card===1 ? 'upgradeOK' : 'valid');
    if(!why && drag.card===1)hint.textContent=t('upgradeOK')+' '+priceText(sim.industry.cost(1,{x:p[0],y:p[1]}));
    if(!why && drag.card===27)hint.textContent=S.from?'移設先':'移す設備';
    return p;
  }
  field.onpointerdown = e => {
    if(S.playing && S.view==='kobito' && S.ask!=null && e.button===0) {
      if(!inField(e.clientX,e.clientY))return;
      const p=views.ground(e.clientX,e.clientY);
      const mark=S.labels?.find(m=>Math.abs(m.x-e.clientX)<=m.w*.5&&Math.abs(m.y-e.clientY)<=(m.h||14));
      const sim=getSim(),pos=p&&S.world.toTile(p.x,p.z);
      const foe=mark&&sim.s.enemies.find(o=>o.id===mark.id&&o.cap);
      if(pos && sim.economy.ask(...(foe?[foe.x,foe.y]:pos)))S.ask=null;
      else toast(t('pinSea'));
      return;
    }
    if (!S.playing || S.view !== 'kami' || drag || getSim().s.phase || e.button !== 0) return;
    drag = { id:e.pointerId, x:e.clientX, y:e.clientY, card:S.card };
    field.setPointerCapture(e.pointerId);
    if (drag.card >= 0) preview(e);
  };
  field.onpointermove = e => {
    if (e.pointerId === drag?.id && drag.card >= 0) preview(e);
  };
  field.onpointerup = e => {
    if (e.pointerId !== drag?.id) return;
    const {card,x,y} = drag;
    if (card >= 0 || Math.hypot(x-e.clientX,y-e.clientY) <= 10) {
      const p = preview(e);
      if (p) commit(p[0],p[1],card,p[2]);
      else if (card >= 0) toast(drag.blocked?'札を外してタップ':t('cancel'));
    }
    cancel();
  };
  field.onpointercancel = field.onlostpointercapture = e => {
    if (e.pointerId === drag?.id) cancel();
  };
  window.addEventListener('blur', cancel);
  document.addEventListener('visibilitychange', cancel);
  return cancel;
}
