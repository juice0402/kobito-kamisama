import {planAt} from './figure/blueprint.js';
import {START,lifted,toyAt,stackAt,reachGuide,reachOf,reachNow} from './grab.js';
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

export function mountPlacement(S, views, player, getSim, commit, toast, reason, select) {
  const aim = $('aim'), hint = $('hint'), field = $('stage'), shelf = $('cards'), chip = $('held');
  const inField=(x,y)=>x>=10 && x<=innerWidth-10 && y>$('statusBar').getBoundingClientRect().bottom && y<=innerHeight-10;
  const onField=(x,y)=>inField(x,y) && field.contains(document.elementFromPoint(x,y));
  const guide=reachGuide();
  let pressing = null, drag, swallow = 0;
  function cancel() {
    if(drag?.mode==='move')S.from=null;
    drag?.el?.classList.remove('held');
    S.blueprint=S.grab=S.reach=null;aim.classList.remove("model","grab");
    drag = null; pressing = null; aim.hidden = hint.hidden = chip.hidden = true;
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

  // オペレーターの指。mode＝tap（カードをえらんで地面）・shelf（棚から ひっぱり出す）・move（設備を ひっぱって引っこし）。
  // どれも 離した場所に確定する。つまんでいる間は 字を出さず、模型の色と 地面の面で見せる（game/grab.js）。
  function preview(e) {
    S.blueprint=S.reach=null;aim.classList.remove("model");
    const sim = getSim(), grab = drag.mode!=='tap', x = e.clientX;
    let y = e.clientY, card = drag.card, p, id, stack = false;
    if (onField(x,y)) {
      if(grab){
        drag.far=Math.max(drag.far||0,Math.hypot(x-drag.x,y-drag.y));
        y=lifted(y,drag.top,drag.far);
        drag.blocked=false;
      }else{
        // 全体図で重なった隊長も、札を外して個別の印から指定できる。
        const mark=S.labels?.find(m=>Math.abs(m.x-x)<=Math.max(m.w*.5,14) && Math.abs(m.y-y)<=(m.h||13));
        const captain=mark && sim.s.enemies.find(o=>o.id===mark.id && o.cap);
        if(captain&&card<0)return {x:captain.x,y:captain.y,card,id:captain.id};
        if(mark||drag.blocked&&Math.hypot(drag.x-x,drag.y-y)<12){
          drag.blocked=true;hint.hidden=false;aim.hidden=true;
          hint.textContent='札を外してタップ';return;
        }
        drag.blocked=false;
      }
      const g = onField(x,y) && views.ground(x, y);
      if (g) p = S.world.toTile(g.x, g.z).map(v => Math.round(v*10)/10);
    }
    // 引っこしで 元の場所へ もどしたら やめる（待ち時間だけ ついてしまわないように）。
    if(p&&drag.mode==='move'){
      const [a,b]=S.world.toWorld(S.from.x,S.from.y), [u,v]=views.C.project({x:a,y:0,z:b});
      if(Math.hypot(u-x,v-y)<12)p=undefined;
    }
    hint.hidden = grab; aim.hidden = !p;
    // 棚の上・上の列へ もどすと やめる。つまんだ おもちゃは 指について動く。
    chip.hidden = drag.mode!=='shelf' || !!p;
    if (!chip.hidden) { chip.classList.remove('bad'); chip.style.left = x+'px'; chip.style.top = e.clientY+'px'; }
    if (!p) { hint.textContent = t('cancel'); S.grab=null; return; }
    // 密集した設備を指で選べるように、対象のない時だけ短い距離を補正する。
    // 同じ模型をプレビューしてからその座標で確定する。空いた地面への新設は動かさない。
    if(card===1||card===27&&!S.from){
      const I=sim.industry,here={x:p[0],y:p[1]};
      const direct=card===1?I.target(here):I.near(here);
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
        if(card===1)for(const o of sim.s.trip.rigs)offer(sim.resNodes[o.node]);
      }
    }
    // 同じ おもちゃの上に重ねる＝その おもちゃを強化（「強化」のカードと同じ発注）。
    const under=drag.mode!=='move'&&stackAt(sim,card,p[0],p[1]);
    if(under){p=[under.x,under.y];card=1;stack=true;}
    const why = card < 0 ? '' : sim.canBuild(...p,card,S.from);
    if(S.figures&&card>=0&&(!why||grab)){
      const model=planAt(sim,card,...p,S.from);
      if(model){
        // 置けない所では灰色。重ねる所では 相手の上に浮かせる。
        S.blueprint={...model,x:model.x-S.map.cx,y:model.y-S.map.cy,selection:S.card,bad:!!why,lift:stack?1:0};
        aim.classList.add("model");
      }
    }
    const [X,Z] = S.world.toWorld(...p), [sx,sy] = views.C.project({x:X,y:0,z:Z});
    aim.style.left = sx+'px'; aim.style.top = sy+'px';
    aim.classList.toggle('grab', grab);
    aim.classList.toggle('bad', !!why); aim.textContent = why ? '×' : '○';
    chip.classList.toggle('bad', !!why);
    if(grab){
      S.grab=guide(sim,drag.card,S.from,p[0],p[1],views.C.s);
      if(drag.mode==='shelf'&&!S.blueprint){ chip.hidden=false; chip.style.left=sx+'px'; chip.style.top=sy-18+'px'; }
    }
    hint.textContent = why ? '× '+reason(why) : t(card === 3 ? 'readyBolt' : card===1 ? 'upgradeOK' : 'valid');
    if(!why && card===1)hint.textContent=t('upgradeOK')+' '+priceText(sim.industry.cost(1,{x:p[0],y:p[1]}));
    if(!why && card===27)hint.textContent=S.from?'移設先':'移す設備';
    // えらんだ塔の「とどく輪」を ねらいの場所に出す（重ねる・引っこしのときは その塔の輪）。
    const toy=stack?under:card===27&&S.from?sim.industry.near(S.from):null;
    const reach=toy?reachNow(sim,toy):reachOf(sim,card);
    if(reach)S.reach={x:p[0],y:p[1],r:reach,bad:!!why};
    return {x:p[0],y:p[1],card,id};
  }
  const begin=(e,el,more)=>{
    const rail=$('rail').getBoundingClientRect(), deck=shelf.getBoundingClientRect();
    drag = { id:e.pointerId, x:e.clientX, y:e.clientY, card:S.card, mode:'tap',
      top:Math.min(rail.height?rail.top:innerHeight, deck.height?deck.top:innerHeight), ...more };
    el.setPointerCapture(e.pointerId);
  };
  const ready=e=>S.playing && S.view==='kami' && !drag && !getSim().s.phase && e.button===0;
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
    if (!ready(e)) return;
    // カードを えらんでいない時に 設備へ さわったら、ひっぱれる（動かさずに離せば 今までどおりの タップ）。
    begin(e,field,{toy:S.card<0?toyAt(getSim(),S,views,e.clientX,e.clientY):null});
    if (drag.card >= 0) preview(e);
  };
  function move(e) {
    if (e.pointerId !== drag?.id) return;
    const far=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>START;
    if(drag.toy&&drag.mode==='tap'&&far){
      // 設備を ひっぱった＝引っこし（「移設」のカードと同じ発注）。
      drag.mode='move';drag.card=27;S.from={x:drag.toy.x,y:drag.toy.y};
    }
    if(drag.mode==='shelf'&&!drag.out){
      // カードの上で少しゆれただけなら タップのまま。上へ ひっぱるか カードの外へ出たら つまんだ。
      const r=drag.rect, inside=e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
      if(inside&&drag.y-e.clientY<=START)return;
      drag.out=true;drag.card=drag.pick;select(drag.pick);drag.el.classList.add('held');
    }
    if (drag.card >= 0) preview(e);
  }
  function up(e) {
    if (e.pointerId !== drag?.id) return;
    const {card,x,y,mode} = drag;
    if(mode==='shelf'&&!drag.out){cancel();return;}   // タップ＝今までどおり「えらぶ」（click に まかせる）
    if (card >= 0 || Math.hypot(x-e.clientX,y-e.clientY) <= 10) {
      const p = preview(e);
      if (p) commit(p.x,p.y,p.card,p.id);
      else if (card >= 0 && mode==='tap') toast(drag.blocked?'札を外してタップ':t('cancel'));
    }
    // 棚から出した おもちゃは 1こ置いたら手をはなす（「移設」だけは 行き先をえらぶ間 えらんだまま）。
    if(mode==='shelf'){swallow=performance.now()+400;if(S.card!==27||!S.from)select(-1);}
    cancel();
  }
  function lost(e) {
    if (e.pointerId !== drag?.id) return;
    if(drag.mode==='shelf'&&drag.out)select(-1);
    cancel();
  }
  field.onpointermove = move; field.onpointerup = up;
  field.onpointercancel = field.onlostpointercapture = lost;
  // 棚のカードは、タップで えらぶ（今までどおり）・ひっぱり出すと そのまま地面へ置ける。
  shelf.addEventListener('click',e=>{ if(performance.now()<swallow){e.stopPropagation();e.preventDefault();} },true);
  for(const el of shelf.querySelectorAll('.card')){
    el.addEventListener('pointerdown',e=>{
      if(!ready(e))return;
      begin(e,el,{card:-1,mode:'shelf',pick:+el.dataset.card,el,rect:el.getBoundingClientRect()});
      chip.innerHTML=el.querySelector('i').innerHTML;
    });
    el.addEventListener('pointermove',move); el.addEventListener('pointerup',up);
    el.addEventListener('pointercancel',lost); el.addEventListener('lostpointercapture',lost);
  }
  window.addEventListener('blur', cancel);
  document.addEventListener('visibilitychange', cancel);
  return cancel;
}
