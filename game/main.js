import {consoleDeck} from './operator.js';
import {practicePilot,trainingKit} from './practicePilot.js';
// はじまり：世界を 作る・2つの 視点（こびと／神さま）・ソロと ふたり・毎こまの 流れ
// 場面を 呼ぶ URL：?scene=solo（こびと）・kami（神さまの 画面）・map（ソロの 全体図）・&seed=数字・&dev=1（調整パネル）・?room=コード（部屋に 入る）
import { T, createStage } from '../engine/core.js';
import { figureView } from './figure/stage.js';
import { meter } from './figure/meter.js';
import {islandLoader} from './figure/prepare.js';
import { mountStick, mountPlacement, feet } from './controls.js';
import { createPace } from '../engine/pace.js';
import { battleResolution } from './figure/pressure.js';
import { daylight } from './figure/daylight.js';
import { isDev, sceneName, mountTunePanel } from '../engine/tunepanel.js';
import { TUNE, TUNE_ROWS } from './data/tune.js';
import { NET } from './data/net.js';
import { t } from './data/text.js';
import {seedChoice,mountSeedMenu} from './seedMenu.js';
import { walkable } from './mapgen.js';
import { createKobito } from './kobito.js';
import { createViews } from './views.js';
import { makePin } from './models.js';
import { mountUi } from './ui.js';
import {profile} from './profile.js';
import {mountRoom} from './toyRoom.js';
import {rendezvous} from './rendezvous.js';
import { mountPair } from './pair.js';
import { drillSeed } from './coop.js';
import { createSim } from './sim.js';

import { mountWorkshop, setup } from './workshop.js';
import { DEFAULT_HAND, validHand, GOD, pageCards } from './data/builds.js';
import { acceptOrder,num } from './economy.js';
import { mountRoles } from './roleUi.js';
import { battleFx,toyClicks } from './battleFx.js';
import {mountOpening} from './opening.js';

const clicks=toyClicks();
let deckReady=false,seq=0, lastPin=-9;
const $ = id => document.getElementById(id);
const stageEl = $('stage'), q = new URLSearchParams(location.search);
const figures=q.get('art')!=='classic';
// 比較用の旧描画だけ別に読む。普段の起動ではこの依存先を取得しない。
const classic=figures?null:await Promise.all([
  import('../engine/voxbatch.js'),import('./worldView.js'),import('./simView.js')
]);
stageEl.parentElement.classList.toggle('figures',figures);
const stage = createStage(stageEl, { sea: figures?0x54bbcc:0x2f7fc1, antialias: q.get('aa')!=='0' });   // ?aa=0＝ふちのなめらかさを切る（実機で重さをくらべるとき。?perf=1 といっしょに）
let drawn=0;
const readout=q.get('perf')==='1'?meter(stage.renderer):null;
// ?perf=2＝実機の自動しんだん（1秒ごとに1つだけ止めて fps をはかる・game/perfLab.js）。ふだんは読みこまない
const lab=q.get('perf')==='2'?(await import('./perfLab.js')).perfLab(stage.renderer,$('app')):null;
const vb = figures?null:classic[0].createVoxBatch(stage.scene), pace = createPace(stage.renderer, { adapt: !figures });
const resolution=figures?battleResolution(stage.renderer):null;
const views = createViews(stage, stageEl, TUNE);
const islands=seedChoice(q.get('seed'));

// S：いまの ようす。role＝この 端末の 役（'kobito'・'kami'）／view＝いま 映している 視点／solo＝1人（false＝ふたりの 部屋）
const S = { figures, seed: islands.number, map: null, world: null, role: 'kobito', view: 'kobito', solo: true, playing: false, time: 0, cores: 0, wood: 0, iron: 0, card: -1, pin: null };
let sent = { t: 0, x: 0, y: 0, m: 0 }, sim = null, st = { t: -9, sig: '' }, hudSig = '';
const host = () => S.solo || S.role === 'kobito';   // 世界を 動かす 端末（ソロ・こびと役）。神さま役は 写し
let partner=null;
const kobito = createKobito(stage.scene, () => S.map, () => S.world, figures);
const pin = makePin(stage.scene), kpos = new T.Vector3(), arrow = $('pinArrow');
const simView = figures?figureView(stage,S,kobito):classic[2].createSimView(stage.scene, () => S.world);
const hours = figures ? daylight(stage) : null;

const loader=islandLoader(TUNE,figures?simView:null,()=>S.world,
  ()=>!S.playing&&!document.hidden&&!$('playPanel').hidden);
let round=0,staged=false,warmed=false;
// あとから初めて使う絵（弾・足元の予告）のシェーダーを、最初に描く こま（カットインの うしろ）で 先に作らせる＝最初の1発・最初の予告の こまが 止まらない
const warmUp=()=>{if(warmed)return;warmed=true;simView.warm?.();drawFx.warm?.();};
// 出撃のカットイン（ボス4体 → 勝利条件）。本番の出撃だけ：下見・練習・?scene= の直リンクでは出さない（?intro=1 で出す・?intro=0 で出さない）
const opening=mountOpening($('app'),()=>profile.quiet), cutIn=q.get('intro')?q.get('intro')==='1':sceneName==='start';
const curtain=()=>{ if(cutIn&&S.playing&&!S.practice&&!S.drill)opening.play(); };
function newWorld(seed,run) {
  opening.stop(); room.reset(); S.coopRun=run;
  S.round=S.solo?'s'+Date.now().toString(36)+'.'+(++round):'p'+seed+'.'+run;
  work.close(); deckReady=false;seq=0;lastPin=-9;S.page=0;S.from=null;S.ask=null;
  if(S.drill){seed=drillSeed;S.practice=true;}
  S.seed = seed; S.card = -1; S.cores = 0; ui.reset();
  const {map,plan,key}=loader.take(seed);
  S.map=map;
  // 下見の地図は1回だけ使う。同じ島の再戦でも使い回すのは静物の模型だけ。
  if(!figures||S.world?.terrainKey!==key){
    S.world?.dispose();
    S.world=figures?simView.build(map,plan):classic[1].buildWorld(stage.scene,map);
    if(figures)S.world.terrainKey=key;
  }

  const training=S.solo&&S.role==='kami'&&S.practice&&!S.drill;
  const build=S.solo || !host() ? {...setup,bless:profile.bless,drill:S.drill} : {...setup,god:0,hand:DEFAULT_HAND,drill:S.drill};
  // 旧セーブとマイセットの順番は今回の地図に持ち込まない。
  build.order=null;
  if(S.solo&&!S.drill&&/^[0-3]$/.test(q.get('corner'))){
    const order=S.map.nodes.slice(1,5).map(n=>n.biome);
    order.unshift(...order.splice(+q.get('corner'),1));build.order=order;
  }
  drawFx.clear();
  sim=createSim(S.map,TUNE,training?trainingKit(build):build); simView.reset(sim); st = { t: -9, sig: '' }; hudSig = '';
  if(sim.coop.spawn)S.map.spawn=sim.coop.spawn;
  views.setMap(S.map);
  kobito.reset();kobito.equip(sim.s.run.pets);
  partner=training?practicePilot(sim,S.map,kobito):null;
  pin.visible=false;S.pin=null;setView(S.view);
  if(S.playing&&!S.practice)islands.played(seed);
}

function setView(view) {
  stick.reset(); cancelPlacement(); S.card = -1; S.from=null; S.ask=null;hudSig="";
  S.view = view; kpos.copy(kobito.model.position);
  document.documentElement.classList.toggle('operatorPanel',view==='kami'&&!S.drill);
  views.set(view, kpos); ui.view(S);
}

// 神さまの ピン（行き先の 印）。x・y は マスの 数字＝相手にも 同じ 数字を 送る（字は 送らない）
function placePin(x, y, fromNet) {
  if (!(Number.isFinite(x) && Number.isFinite(y)) || !walkable(S.map, Math.round(x), Math.round(y))) { if (!fromNet) ui.toast(t('pinSea')); return; }
  if (!fromNet && S.time-lastPin<2) return;
  lastPin=S.time;
  const [X, Z] = S.world.toWorld(x, y); pin.position.set(X, 0, Z); pin.visible = true; pin.userData.t = 0;
  S.pin = { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
  if (!fromNet && !S.solo) pair.sendWorld({ k: 'pin', x: S.pin.x, y: S.pin.y });
}

// 砲台を 建てる（神さまの 画面で カードを えらんで 地面を タップ）。神さま役は こびと役の 端末に 頼む（数字だけ）
function tryBuild(x, y, card, id) {
  if (card < 0) {
    const captain=sim.captains.near(x,y);
    if (captain) {
      command('god',[4,id??captain.id,x,y]);
      return;
    }
    return placePin(x,y);
  }
  const why = sim.canBuild(x,y,card,S.from);
  if (why) return ui.toast(reason(why));
  if(card===27 && !S.from){
    const target=sim.industry.near({x,y});
    S.from={x:target.x,y:target.y};ui.toast('移設先を選んでね');return;
  }
  command('god',[0,card,x,y,...(S.from?[S.from.x,S.from.y]:[])]);
  S.from=null;
}
const reason = key => t(key).replace('{n}', TUNE.turretCost);
// 世界の ようすを 相手へ（動きが ある 間は NET.stHz・ない 間は NET.stIdle 秒に 1回）
function sendState(force) {
  if (!force && S.time-(st.checked??st.t)<1/NET.stHz) return;
  st.checked=S.time;
  const {run:r,trip:a}=sim.s;
  const m=sim.snap(),busy=m.e.length||m.b[0]||sim.s.farm.big||r.request;
  const sig=JSON.stringify([m.a.slice(1,4),m.a.slice(5),m.z,m.j,m.d,m.q,m.o,m.am,r.pouch,m.tw,m.life,m.p,m.f,r.guns,r.traps,r.trapSlot,m.tr,m.gt,m.v[0],a.ranks,r.alert,r.sector,r.coins,r.faith,r.spent,a.route]);
  if (!force && S.time - st.t < (busy || sig !== st.sig ? 1 / NET.stHz : NET.stIdle)) return;
  st.t = S.time; st.sig = sig; pair.sendWorld({...m,skin:S.skin,run:S.coopRun});
}
function hud() {
  const s = sim.s, local = S.playing && S.view === 'kobito' && host();
  const vein=local && sim.vein(kobito.x,kobito.y);
  const near=!!vein;
  const r=s.run;
  const {blocked,trapBlocked}=local?sim.arsenal.atFeet(...feet(kobito)):{blocked:'',trapBlocked:['','']};
  roles.pin(sim,views);
  panel(sim);
  const sig = [r.guns,r.traps,Math.ceil(r.trapCd[0]),Math.ceil(r.trapCd[1]),trapBlocked,s.tidy?.slot,s.tidy?.phase,r.pets,s.trip.ranks,r.coins,r.perks,r.bless,
    r.faith,r.choice,Math.ceil(r.lock),Math.ceil(r.ask),Math.ceil(r.move),Math.ceil(r.miracle),sim.economy.home(),
    s.res,S.view,S.page,S.ask,S.from?.x,sim.arsenal.count(),sim.arsenal.limit(),...s.trip.hand,s.trip.hero,
    Math.ceil(s.trip.ice),blocked,s.cores,...s.deposits,s.hp,TUNE.homeHp,s.phase,r.sector,r.alert,
    near,vein?.node,vein && !r.stock[vein.node],TUNE.turretCost,host(),S.solo].join();
  if (sig === hudSig) return; hudSig = sig;
  ui.hand(pageCards(s.trip.hand,S.page),S);
  kobito.equip(r.pets);
  kobito.model.userData.hero(s.trip.hero);
  if (S.cores !== s.cores) {
    S.cores = s.cores;
    if(s.cores) ui.toast(t('areaClear').replace('{area}',t(sim.regions[s.trip.route[s.cores-1]])));
  }
  ui.hud({trip:s.trip,deposits:s.deposits,hp:s.hp,hpMax:TUNE.homeHp,res:s.res,
    phase:s.phase,near,host:S.solo || pair.isHost()});
  roles.update(sim,blocked,vein,trapBlocked);
}

const toTitle = () => {
  if(S.drill){S.drill=0;S.seed=S.menuSeed||islands.number}
  opening.stop(); meeting.leave(); room.home(); work.close(); S.playing = false; S.solo = true; S.role = 'kobito'; setView('kobito'); };
const ui = mountUi({
  onSolo: () => {
    S.practice=false; S.solo = true; S.role = 'kobito'; S.playing = true; S.view='kobito';
    newWorld(S.drill?drillSeed:islands.launch()); curtain();
  },
  onPeek: () => { S.practice=true; S.solo = true; S.role = 'kami'; S.playing = true; S.view='kami'; newWorld(islands.number); },
  onPair: () => pair.open(),
  onMap: () => setView('kami'),
  onBack: () => setView('kobito'),
  onTitle: () => {
    if (!S.solo && pair.inRun()) { pair.askLeave(); return false; }   // ふたりの 間は 確かめてから 出る
    toTitle();
  },
  onCard: i => { S.from=null; S.card = S.card === i ? -1 : i; ui.view(S); },
  onRetry: () => S.solo?remap():meeting.vote(1),
});

// ふたりの 部屋：はじまり・おわり・相手の ようす・届いた 位置と 知らせ
const sendPos = force => {
  // 歩行の絵の余韻を移動入力として送らない。停止時は丸めた最後の位置を必ず一度送る。
  const m = kobito.walking ? 1 : 0;
  const x=Math.round(kobito.x*100)/100, y=Math.round(kobito.y*100)/100;
  if (!force && m===sent.m && x===sent.x && y===sent.y) return;
  sent = { t:S.time,x,y,m };
  pair.sendPos({ x,y, f: Math.round(kobito.face * 100) / 100, m });
};
// いまの ようすを 送り直す（こびと役＝位置・神さま役＝ピン）
const resync = () => { if(S.role==='kami')sim.resume(); if (S.role === 'kobito') { sendPos(true); sendState(true); } else { pair.sendWorld({k:'hand',run:S.coopRun,seed:S.seed,hand:setup.hand,god:setup.god,bless:profile.bless}); if (S.pin) pair.sendWorld({ k: 'pin', x: S.pin.x, y: S.pin.y }); } };
const pair = mountPair({
  newSeed: () => S.drill||+$('roomDrill').value?drillSeed:islands.launch(),
  start: (...args)=>meeting.arrive(...args),
  stop: () => { toTitle(); ui.home(); },   // 部屋を なくした（わけは 部屋の 画面に 出る）
  left: () => { toTitle(); ui.home(); },
  mate: on => { ui.toast(t(on ? 'pMateBack' : 'pMateLeft')); if (on) meeting.resync(); },   // 相手が 来た・もどった
  resync: () => meeting.resync(),
  pos: m => { if (S.role === 'kami' && [m.x, m.y, m.f].every(Number.isFinite)) kobito.net = { x: m.x, y: m.y, f: m.f, m: m.m ? 1 : 0 }; },
  world: m => {
    if(meeting.receive(m))return;
    if(['st','cmd','hand'].includes(m.k) && m.run!==S.coopRun)return;
    if (m.k === 'pin') placePin(+m.x, +m.y, true);
    else if (m.k === 'st') { if (S.role==='kami' && m.seed===S.seed && sim.load(m)){if(sim.s.t>4)opening.stop();if(num(m.skin,3))S.skin=m.skin;seq=Math.max(seq,sim.s.run.served)} }
    else if (m.k==='hand' && host() && m.seed===S.seed && !deckReady && validHand(m.hand) && num(m.god,GOD.length)) {
      deckReady=true; if(num(m.bless,5))sim.s.run.bless=m.bless; sim.s.run.god=m.god; sim.s.trip.hand=[...m.hand]; sendState(true);
    } else if(m.k==='cmd' && host() && m.seed===S.seed && Number.isSafeInteger(m.seq) && m.seq>sim.s.run.served) {
      if(!acceptOrder(sim,m))pair.sendWorld({k:'denied',seq:m.seq});
      sendState(true);
    } else if(m.k==='denied' && !host() && m.seq===seq)ui.toast('状況が変わったよ。もう一度選んでね');
  },
});

const stick = mountStick($('stick'), () => S.playing && !sim.s.phase && S.view === 'kobito');

const cancelPlacement = mountPlacement(S, views, kobito, () => sim, tryBuild, ui.toast, reason,
  card => { S.from=null; S.card=card; ui.view(S); });   // 棚から ひっぱり出した カードを えらぶ・置いたら はなす

function command(kind,value) {
  if(kind==='god'){
    const m={k:'cmd',run:S.coopRun,seed:S.seed,op:value,seq:++seq};
    if(host())acceptOrder(sim,m);
    else pair.sendWorld(m);
  }
}
const panel=consoleDeck(S,views,()=>sim,tryBuild,cancelPlacement,ui);
const roles=mountRoles(S,()=>sim,ui,cancelPlacement);
const work=mountWorkshop(S,()=>sim,command,()=>{stick.reset();cancelPlacement();},ui.toast);
const room=mountRoom({S,setup,work,ui,renderer:stage.renderer});
const meeting=rendezvous({S,work,room,ui,pair,sync:resync,launch:(seed,role,run)=>{
  S.practice=false;S.playing=true;S.role=S.view=role;newWorld(seed,run);curtain();
}});
const drawFx=battleFx($('battleFx'),S,views,stage.scene);

// こびとの 画面で、ピンが 画面の 外に ある とき：はしに 矢印
const playerMark = $('playerMark');
let lastMark = '';
function drawArrow() {
  // 全体図ではこびとの場所を示す。画面を引いても指示のピンと区別できる。
  if (S.view === 'kami') {
    const [u,v] = views.C.project(kobito.model.position);
    const transform = 'translate(' + Math.round(u) + 'px,' + Math.round(v) + 'px)';
    if (lastMark !== transform) { playerMark.style.transform = transform; lastMark = transform; }
  }
  const show = S.playing && S.view === 'kobito' && pin.visible;
  if (show) {
    const [sx, sy] = views.C.project(pin.position), w = stageEl.clientWidth, h = stageEl.clientHeight, pad = 34, top = 110, bot = 190;
    if (sx < 0 || sx > w || sy < top - 40 || sy > h - bot + 40) {
      const [kx, ky] = views.C.project(kobito.model.position), a = Math.atan2(sy - ky, sx - kx);
      const x = Math.max(pad, Math.min(w - pad, sx)), y = Math.max(top, Math.min(h - bot, sy));
      arrow.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`; arrow.style.setProperty('--a', (a * 180 / Math.PI + 90).toFixed(0) + 'deg');
      if (arrow.hidden) arrow.hidden = false;
      return;
    }
  }
  if (!arrow.hidden) arrow.hidden = true;   // 毎こま同じ値を書かない
}

function frame(now) {
  requestAnimationFrame(frame);
  let dt = pace.step(now); if(dt<0)return;
  if(!S.playing||work.preview()!==null){resolution?.(now,null);if(lab)lab.on=false;room.paint(now);return}
  if(work.paused())return;
  if(opening.busy()){   // カットインの間：世界は止めたまま。最初の重い1こまだけ、帯のうしろで先に描いておく
    // 試合の画の細かさへは、帯のうしろで描く最初のこまで切りかえる（帯がはけるこまで画面を作りなおさない・はかるのは帯がはけてから）
    if(opening.backstage()){if(!staged){staged=true;resolution?.(now,sim);}hours?.(sim,dt);simView.draw(sim,0,kobito.mates[0].model,S.view==='kami');hud();warmUp();stage.renderer.render(stage.scene,stage.cam);drawn++;}
    return;
  }
  staged=false;
  if(!lab)resolution?.(now,sim);
  else{if(!lab.on){lab.on=true;resolution?.(now,sim);lab.arm();}lab.tick(now,!!sim.raids.warning()||sim.s.enemies.length>0);}   // しんだんの間は倍率を動かさない
  if (S.solo && S.role === 'kobito' && S.view === 'kami') dt *= TUNE.mapSlow;   // ソロで 全体図を 開いている 間は ゆっくり
  S.time += dt;
  if (hours) hours(sim, dt);   // 空と海の色：襲撃の段階に合わせて 昼 → 夕方 → 夜
  if (S.playing&&!lab?.off.sim) {   // 世界の しくみ：動かす 端末は 計算・写しは なめらかに
    const bv=kobito.mates[0],b=sim.s.bv, fighter=kobito.mates[1];
    if (host()) { sim.mine(kobito.x, kobito.y, kobito.walking); sim.step(dt, { kx: kobito.x, ky: kobito.y, moving:kobito.moving>.02, tx:fighter.x,ty:fighter.y, mates:kobito.mates, bx: bv.x, by: bv.y });
      if (!S.solo) sendState(false);
    }
    else sim.mirror(dt);
    bv.busy=bv.id===0 && b.st>0;
    if(bv.busy){bv.x=b.x;bv.y=b.y;bv.face=b.f;}
  }
  if (S.playing && S.role === 'kobito') {
    const v = S.view === 'kobito' ? stick.vec() : { x: 0, y: 0, m: 0 }, [dx, dy] = views.C.screenToWorldDir(v.x * v.m, v.y * v.m);
    kobito.step(dt, dx, dy, sim.trip.speed(),sim.life.blocks);
    if (!S.solo && S.time - sent.t >= 1 / NET.hz) sendPos(false);   // 歩いて いる 間だけ 送る（止まったら 1回 送って 休む）
  } else if (partner&&!sim.s.phase)partner(dt);
  else if (S.playing && !S.solo) kobito.stepRemote(dt);
  else kobito.draw(dt);
  views.follow(kobito.model.position, dt);

  if(S.time-lastPin>12)pin.visible=false;
  if (pin.visible) { pin.userData.t += dt; pin.position.y = Math.abs(Math.sin(pin.userData.t * 3)) * .25; const s = 1 + Math.sin(pin.userData.t * 4) * .12; pin.userData.ring.scale.set(s, s, 1); pin.userData.ring.position.y = .03 - pin.position.y; }
  if(!profile.quiet&&!lab?.off.snd)clicks(sim.s,S.playing&&S.view==='kobito',sim.gadgets.contacts);
  if(!lab?.off.fx)drawFx(sim,dt); work.render();
  if(!lab?.off.view)simView.draw(sim, dt, kobito.mates[0].model, S.view === 'kami'); if(!lab?.off.hud)hud();room.score(sim);
  drawArrow();
  vb?.sync(); warmUp(); if(!lab?.off.draw)stage.renderer.render(stage.scene, stage.cam); drawn++; readout?.(now); lab?.done();
}

window.addEventListener('resize', () => setView(S.view));
const remap = () => { if (S.solo) { newWorld(S.practice?S.seed:islands.launch()); curtain(); } else pair.restart(); };   // ふたりの 間は ホストだけ（部屋が 新しい タネを 配る）
mountTunePanel({
  btn: $('tuneBtn'), tune: TUNE, rows: TUNE_ROWS, label: 'トイボックス大作戦・調整', toast: ui.toast,
  onChange: k => { if (['mapW', 'mapH', 'roadBend', 'density', '*'].includes(k)) { if(S.solo&&S.playing)newWorld(S.seed);else loader.cancel(); } else setView(S.view); },
  actions: [[t('remap'), remap], [t('devView'), () => { if (S.solo) setView(S.view === 'kami' ? 'kobito' : 'kami'); }]],
});

function practice(){
  S.menuSeed=S.seed;S.drill=+$('drillMode').value;
  ui.start('solo');
}
$('btnDrill').onclick=practice;
mountSeedMenu(islands,loader);
if(!['solo','map','kami','operator','coop'].includes(sceneName)){room.reset();setView(S.view);}
if(sceneName==='coop'){
  if(['1','2','3'].includes(q.get('test')))$('drillMode').value=q.get('test');
  practice();
}else if (sceneName === 'solo' || sceneName === 'map') { ui.start('solo'); if (sceneName === 'map') setView('kami'); }
else if (sceneName === 'kami'||sceneName==='operator') ui.start('peek');
else if (sceneName === 'prep') work.prepare(0);
if (isDev) window.__k = { stage, hours, renderer:stage.renderer, get drawn(){return drawn;}, get sim() { return sim; }, simView, S, kobito, views, stick, pin, pair, newWorld, setView, placePin, step: (n, dt = .05) => { for (let i = 0; i < n; i++) { const v = stick.vec(); kobito.step(dt, v.x, v.y, TUNE.speed); } views.follow(kobito.model.position, 1); } };
requestAnimationFrame(frame);
window.__boot = performance.now();
