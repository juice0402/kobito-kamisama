// はじまり：世界を 作る・2つの 視点（こびと／神さま）・ソロと ふたり・毎こまの 流れ
// 場面を 呼ぶ URL：?scene=solo（こびと）・kami（神さまの 画面）・map（ソロの 全体図）・&seed=数字・&dev=1（調整パネル）・?room=コード（部屋に 入る）
import { T, createStage } from '../engine/core.js';
import { createVoxBatch } from '../engine/voxbatch.js';
import { mountStick, mountPlacement, feet } from './controls.js';
import { createPace } from '../engine/pace.js';
import { isDev, sceneName, mountTunePanel } from '../engine/tunepanel.js';
import { TUNE, TUNE_ROWS } from './data/tune.js';
import { NET } from './data/net.js';
import { t } from './data/text.js';
import { makeMap, walkable } from './mapgen.js';
import { buildWorld } from './worldView.js';
import { createKobito } from './kobito.js';
import { createViews } from './views.js';
import { makeCoreGem, makePin } from './models.js';
import { mountUi } from './ui.js';
import { mountPair } from './pair.js';
import { createSim } from './sim.js';
import { createSimView } from './simView.js';

import { mountWorkshop, setup } from './workshop.js';
import { DEFAULT_HAND, validHand, GOD, pageCards } from './data/builds.js';
import { acceptOrder,num } from './economy.js';
import { mountRoles } from './roleUi.js';
import { battleFx } from './battleFx.js';

let deckReady=false,seq=0, lastPin=-9;
const $ = id => document.getElementById(id);
const stageEl = $('stage'), q = new URLSearchParams(location.search);
const stage = createStage(stageEl, { sea: 0x2f7fc1 });
const vb = createVoxBatch(stage.scene), pace = createPace(stage.renderer, { adapt: true });
const views = createViews(stage, stageEl, TUNE);
const randSeed = () => Math.floor(Math.random() * 99999) + 1;

// S：いまの ようす。role＝この 端末の 役（'kobito'・'kami'）／view＝いま 映している 視点／solo＝1人（false＝ふたりの 部屋）
const S = { seed: +q.get('seed') || randSeed(), map: null, world: null, role: 'kobito', view: 'kobito', solo: true, playing: false, time: 0, cores: 0, wood: 0, iron: 0, card: -1, pin: null };
let gems = [], sent = { t: 0, x: 0, y: 0, m: 0 }, sim = null, st = { t: -9, sig: '' }, hudSig = '';
const host = () => S.solo || S.role === 'kobito';   // 世界を 動かす 端末（ソロ・こびと役）。神さま役は 写し
const kobito = createKobito(stage.scene, () => S.map, () => S.world);
const pin = makePin(stage.scene), kpos = new T.Vector3(), arrow = $('pinArrow');
const simView = createSimView(stage.scene, () => S.world);

function newWorld(seed) {
  work.close(); deckReady=false;seq=0;lastPin=-9;S.page=0;S.from=null;S.ask=null;
  S.seed = seed; S.card = -1; S.cores = 0; ui.reset();
  S.map = makeMap(seed, { W: TUNE.mapW, H: TUNE.mapH, roadWidth: TUNE.roadWidth, roadBend: TUNE.roadBend, density: TUNE.density });
  if (S.world) S.world.dispose();
  for (const g of gems) stage.scene.remove(g);
  S.world = buildWorld(stage.scene, S.map);
  gems = S.map.props.filter(p => p.k === 'core').map(p => makeCoreGem(stage.scene, ...S.world.toWorld(p.x, p.y)));
  sim = createSim(S.map, TUNE, S.solo || !host() ? setup : {...setup,god:0,hand:DEFAULT_HAND}); simView.reset(sim); st = { t: -9, sig: '' }; hudSig = '';
  views.setMap(S.map); kobito.reset(); pin.visible = false; S.pin = null; setView(S.view);
  ui.seed(seed);
}

function setView(view) {
  stick.reset(); cancelPlacement(); S.card = -1; S.from=null; S.ask=null;hudSig="";
  S.view = view; kpos.copy(kobito.model.position);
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
  const m=sim.snap(),busy=m.e.length||m.b[0]||a.down||r.request;
  const sig=JSON.stringify([m.a.slice(1,4),m.a.slice(5),m.tw,m.p,m.g,m.tr,m.v[0],a.ranks,r.alert,r.sector,r.coins,r.faith,r.spent,r.branch,a.route]);
  if (!force && S.time - st.t < (busy || sig !== st.sig ? 1 / NET.stHz : NET.stIdle)) return;
  st.t = S.time; st.sig = sig; pair.sendWorld(m);
}
function hud() {
  const s = sim.s, local = S.playing && S.view === 'kobito' && host();
  const vein=local && !s.trip.down && sim.vein(kobito.x,kobito.y);
  const near=!!vein;
  const r=s.run;
  const blocked=local?sim.arsenal.canDrop(...feet(kobito)):'';
  roles.pin(sim,views);
  const sig = [r.active,r.pets,r.coins,r.perks,r.bless,r.alert,r.faith,r.choice,Math.ceil(r.lock),
    Math.ceil(r.move),Math.ceil(r.miracle),sim.economy.home(),r.pouch,s.res,S.view,S.page,S.ask,S.from?.x,
    sim.arsenal.count(),sim.arsenal.limit(),...s.trip.hand,...s.trip.route,s.trip.hero,s.trip.life,s.trip.ranks[0],Math.ceil(s.trip.down),Math.ceil(s.trip.ice),s.res[2],blocked,s.cores,s.guard,s.bv.st,...s.deposits,s.hp, s.res[0], s.res[1], s.wave, Math.ceil(s.left), s.phase,near,vein?.node,vein && !r.stock[vein.node], TUNE.turretCost, host(), S.solo].join();
  if (sig === hudSig) return; hudSig = sig;
  ui.hand(pageCards(s.trip.hand,S.page),S);
  kobito.equip(r.pets);
  kobito.model.userData.hero(s.trip.hero);
  if (S.cores !== s.cores) {
    S.cores = s.cores; ui.view(S);
    if(s.cores) ui.toast(t('areaClear').replace('{area}',t(sim.regions[s.trip.route[s.cores-1]])));
  }
  ui.hud({ trip:s.trip, maxLife:sim.trip.maxLife(),
    region:sim.regions[s.trip.route[Math.min(3,s.cores)]], blocked, guard:s.guard, haul:s.bv.st, deposits:s.deposits, hp: s.hp, hpMax: TUNE.homeHp, wood: s.res[0], iron: s.res[1], wave: s.wave, waves: sim.waves.length, next: sim.waves[s.wave], left: s.left, phase: s.phase, near, cost: TUNE.turretCost, host: S.solo || pair.isHost() });
  roles.update(sim,blocked,vein);
}

const toTitle = () => { work.close(); S.playing = false; S.solo = true; S.role = 'kobito'; setView('kobito'); };
const ui = mountUi({
  onSolo: () => { S.solo = true; S.role = 'kobito'; S.playing = true; S.view='kobito'; newWorld(S.seed); },
  onPeek: () => { S.solo = true; S.role = 'kami'; S.playing = true; S.view='kami'; newWorld(S.seed); },
  onPair: () => pair.open(),
  onMap: () => setView('kami'),
  onBack: () => setView('kobito'),
  onTitle: () => {
    if (!S.solo && pair.inRun()) { pair.askLeave(); return false; }   // ふたりの 間は 確かめてから 出る
    toTitle();
  },
  onRemap: () => newWorld(S.seed % 100000 + 1),
  onCard: i => { S.from=null; S.card = S.card === i ? -1 : i; ui.view(S); },
  onSwitch: () => {
    if (host() && !sim.s.phase && !sim.s.trip.down)sim.s.run.active=1-sim.s.run.active;
  },
  onOrder: () => {
    if (!host() || sim.s.phase || sim.s.trip.down) return;
    const m = kobito.mates[1]; sim.order(m.x, m.y);
  },
  onRetry: () => remap(),
});

// ふたりの 部屋：はじまり・おわり・相手の ようす・届いた 位置と 知らせ
const sendPos = force => {
  const m = kobito.moving > .5 ? 1 : 0;
  if (!force && m === sent.m && Math.hypot(kobito.x - sent.x, kobito.y - sent.y) < .02) return;
  sent = { t: S.time, x: kobito.x, y: kobito.y, m };
  pair.sendPos({ x: Math.round(kobito.x * 100) / 100, y: Math.round(kobito.y * 100) / 100, f: Math.round(kobito.face * 100) / 100, m });
};
// いまの ようすを 送り直す（こびと役＝位置・神さま役＝ピン）
const resync = () => { if (S.role === 'kobito') { sendPos(true); sendState(true); } else { pair.sendWorld({k:'hand',seed:S.seed,hand:setup.hand,god:setup.god}); if (S.pin) pair.sendWorld({ k: 'pin', x: S.pin.x, y: S.pin.y }); } };
const pair = mountPair({
  newSeed: randSeed,
  start: (seed, role) => { S.solo = false; S.role = role; S.playing = true; S.view = role === 'kami' ? 'kami' : 'kobito'; newWorld(seed); ui.play(); resync(); },
  stop: () => { toTitle(); ui.home(); },   // 部屋を なくした（わけは 部屋の 画面に 出る）
  left: () => { toTitle(); ui.home(); },
  mate: on => { ui.toast(t(on ? 'pMateBack' : 'pMateLeft')); if (on) resync(); },   // 相手が 来た・もどった
  resync: () => resync(),
  pos: m => { if (S.role === 'kami' && [m.x, m.y, m.f].every(Number.isFinite)) kobito.net = { x: m.x, y: m.y, f: m.f, m: m.m ? 1 : 0 }; },
  world: m => {
    if (m.k === 'pin') placePin(+m.x, +m.y, true);
    else if (m.k === 'st') { if (S.role==='kami' && m.seed===S.seed && sim.load(m)) seq=Math.max(seq,sim.s.run.served); }
    else if (m.k==='hand' && host() && m.seed===S.seed && !deckReady && validHand(m.hand) && num(m.god,GOD.length)) {
      deckReady=true; sim.s.run.god=m.god; sim.s.trip.hand=[...m.hand]; sendState(true);
    } else if(m.k==='cmd' && host() && m.seed===S.seed && Number.isSafeInteger(m.seq) && m.seq>sim.s.run.served) {
      if(!acceptOrder(sim,m))pair.sendWorld({k:'denied',seq:m.seq});
      sendState(true);
    } else if(m.k==='denied' && !host() && m.seq===seq)ui.toast('状況が変わったよ。もう一度選んでね');
  },
});

const stick = mountStick($('stick'), () => S.playing && !sim.s.phase && !sim.s.trip.down && S.view === 'kobito');

const cancelPlacement = mountPlacement(S, views, kobito, () => sim, tryBuild, ui.toast, reason);

function command(kind,value) {
  if(kind==='pin'){
    const p=S.map.nodes.filter(n=>n.kind==='boss')[value];placePin(p.x,p.y);
  }else if(kind==='route'){
    if(host() && sim.trip.choose(value) && !S.solo)sendState(true);
  }else if(kind==='god'){
    const m={k:'cmd',seed:S.seed,op:value,seq:++seq};
    if(host())acceptOrder(sim,m);
    else pair.sendWorld(m);
  }
}
const roles=mountRoles(S,()=>sim,ui,cancelPlacement);
const work=mountWorkshop(S,()=>sim,command,()=>{stick.reset();cancelPlacement();},kobito,ui.toast);
const drawFx=battleFx($('battleFx'),S,views);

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
      arrow.hidden = false; return;
    }
  }
  arrow.hidden = true;
}

function frame(now) {
  requestAnimationFrame(frame);
  let dt = pace.step(now); if (dt < 0 || work.paused()) return;
  if (S.solo && S.role === 'kobito' && S.view === 'kami') dt *= TUNE.mapSlow;   // ソロで 全体図を 開いている 間は ゆっくり
  S.time += dt;
  if (S.playing) {   // 世界の しくみ：動かす 端末は 計算・写しは なめらかに
    const bv=kobito.mates[0],b=sim.s.bv, fighter=kobito.mates[1];
    if (host()) { sim.mine(kobito.x, kobito.y); sim.step(dt, { kx: kobito.x, ky: kobito.y, moving:kobito.moving>.02, tx:fighter.x,ty:fighter.y, mates:kobito.mates, bx: bv.x, by: bv.y });
      if (sim.s.ev.some(e=>e.k==='revive')) { kobito.reset(); stick.reset(); ui.toast(t('revive')); }
      if (!S.solo) sendState(false);
    }
    else sim.mirror(dt);
    if (sim.s.trip.down) stick.reset();
    if (sim.s.wave !== st.wave) {
      if (sim.s.wave > (st.wave ?? 0)) {
        const wave = sim.waves[sim.s.wave - 1];
        const label = wave.boss ? t('escort').replace('{team}', t(wave.team)) : t(wave.team);
        ui.toast(t('waveCome').replace('{n}', sim.s.wave).replace('{team}', label));
      }
      st.wave = sim.s.wave;
    }
    const guard=sim.s.guard;
    for(const m of kobito.mates){
      m.busy=m.id===0 ? b.st>0 : !!guard;
      if(!m.busy)continue;
      if(!m.id){m.x=b.x;m.y=b.y;m.face=b.f;continue;}
      const offset=sim.arsenal.post(m.id);
      m.x=offset.x;m.y=offset.y;m.face=guard.a;
    }
  }
  if (S.playing && S.role === 'kobito') {
    const v = S.view === 'kobito' ? stick.vec() : { x: 0, y: 0, m: 0 }, [dx, dy] = views.C.screenToWorldDir(v.x * v.m, v.y * v.m);
    kobito.step(dt, dx, dy, sim.trip.speed());
    if (!S.solo && S.time - sent.t >= 1 / NET.hz) sendPos(false);   // 歩いて いる 間だけ 送る（止まったら 1回 送って 休む）
  } else if (S.playing && !S.solo) kobito.stepRemote(dt);
  else kobito.draw(dt);
  views.follow(kobito.model.position, dt);
  for (const [i,g] of gems.entries()) { g.visible = !sim.trip.cleared(i); g.scale.setScalar(S.view === 'kami' ? 2.5 : 1); g.rotation.y = S.time * 1.2; g.position.y = 1.25 + Math.sin(S.time * 2) * .08; }
  if(S.time-lastPin>12)pin.visible=false;
  if (pin.visible) { pin.userData.t += dt; pin.position.y = Math.abs(Math.sin(pin.userData.t * 3)) * .25; const s = 1 + Math.sin(pin.userData.t * 4) * .12; pin.userData.ring.scale.set(s, s, 1); pin.userData.ring.position.y = .03 - pin.position.y; }
  drawFx(sim,dt); work.render();
  simView.draw(sim, dt, kobito.mates[0].model, S.view === 'kami'); hud();
  drawArrow();
  vb.sync(); stage.renderer.render(stage.scene, stage.cam);
}

window.addEventListener('resize', () => setView(S.view));
const remap = () => { if (S.solo) newWorld(S.seed % 100000 + 1); else pair.restart(); };   // ふたりの 間は ホストだけ（部屋が 新しい タネを 配る）
mountTunePanel({
  btn: $('tuneBtn'), tune: TUNE, rows: TUNE_ROWS, label: '【kobito】調整', toast: ui.toast,
  onChange: k => { if (['mapW', 'mapH', 'roadBend', 'density', '*'].includes(k)) { if (S.solo) newWorld(S.seed); } else setView(S.view); },
  actions: [[t('remap'), remap], [t('devView'), () => { if (S.solo) setView(S.view === 'kami' ? 'kobito' : 'kami'); }]],
});

newWorld(S.seed);
if (sceneName === 'solo' || sceneName === 'map') { ui.start('solo'); if (sceneName === 'map') setView('kami'); }
else if (sceneName === 'kami') ui.start('peek');
if (isDev) window.__k = { get sim() { return sim; }, simView, S, kobito, views, stick, pin, pair, newWorld, setView, placePin, step: (n, dt = .05) => { for (let i = 0; i < n; i++) { const v = stick.vec(); kobito.step(dt, v.x, v.y, TUNE.speed); } views.follow(kobito.model.position, 1); } };
requestAnimationFrame(frame);
window.__boot = performance.now();
