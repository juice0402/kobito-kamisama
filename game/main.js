// はじまり：世界を 作る・2つの 視点（こびと／神さま）・毎こまの 流れ
// 場面を 呼ぶ URL：?scene=solo（こびと）・kami（神さまの 画面）・map（ソロの 全体図）・&seed=数字・&dev=1（調整パネル）
import { T, createStage } from '../engine/core.js';
import { createVoxBatch } from '../engine/voxbatch.js';
import { createStick } from '../engine/stick.js';
import { createPace } from '../engine/pace.js';
import { isDev, sceneName, mountTunePanel } from '../engine/tunepanel.js';
import { TUNE, TUNE_ROWS } from './data/tune.js';
import { t } from './data/text.js';
import { makeMap, walkable } from './mapgen.js';
import { buildWorld } from './worldView.js';
import { createKobito } from './kobito.js';
import { createViews } from './views.js';
import { makeCoreGem, makePin } from './models.js';
import { mountUi } from './ui.js';

const $ = id => document.getElementById(id);
const stageEl = $('stage'), q = new URLSearchParams(location.search);
const stage = createStage(stageEl, { sea: 0x2f7fc1 });
const vb = createVoxBatch(stage.scene), pace = createPace(stage.renderer, { adapt: true });
const views = createViews(stage, stageEl, TUNE);

// S：いまの ようす。role＝この 端末の 役（'kobito'・'kami'）／view＝いま 映している 視点／solo＝1人
const S = { seed: +q.get('seed') || (Date.now() % 100000) + 1, map: null, world: null, role: 'kobito', view: 'kobito', solo: true, playing: false, time: 0, cores: 0, wood: 0, iron: 0, card: -1 };
let gems = [];
const kobito = createKobito(stage.scene, () => S.map, () => S.world);
const pin = makePin(stage.scene), kpos = new T.Vector3();

function newWorld(seed) {
  S.seed = seed;
  S.map = makeMap(seed, { W: TUNE.mapW, H: TUNE.mapH, roadWidth: TUNE.roadWidth, roadBend: TUNE.roadBend, density: TUNE.density });
  if (S.world) S.world.dispose();
  for (const g of gems) stage.scene.remove(g);
  S.world = buildWorld(stage.scene, S.map);
  gems = S.map.props.filter(p => p.k === 'core').map(p => makeCoreGem(stage.scene, ...S.world.toWorld(p.x, p.y)));
  views.setMap(S.map); kobito.reset(); pin.visible = false; setView(S.view);
  ui.seed(seed);
}

function setView(view) {
  S.view = view; kpos.copy(kobito.model.position);
  views.set(view, kpos); ui.view(S);
}

// 神さまの ピン（行き先の 印）。x・y は マスの 数字＝あとで 相手にも 同じ 数字を 送る
function placePin(x, y) {
  if (!walkable(S.map, Math.round(x), Math.round(y))) { ui.toast(t('pinSea')); return; }
  const [X, Z] = S.world.toWorld(x, y); pin.position.set(X, 0, Z); pin.visible = true; pin.userData.t = 0;
}

const ui = mountUi({
  onSolo: () => { S.solo = true; S.role = 'kobito'; S.playing = true; setView('kobito'); },
  onPeek: () => { S.solo = true; S.role = 'kami'; S.playing = true; setView('kami'); },
  onMap: () => setView('kami'),
  onBack: () => setView('kobito'),
  onTitle: () => { S.playing = false; S.role = 'kobito'; setView('kobito'); },
  onRemap: () => newWorld(S.seed % 100000 + 1),
  onCard: i => { S.card = S.card === i ? -1 : i; ui.view(S); },
});

const stick = createStick({ stage: stageEl, el: $('stick'), charAt: () => views.C.project(kobito.model.position), on: () => S.playing && S.view === 'kobito' });

// 神さまの 画面を タップ → ピン
let down = null;
stageEl.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
stageEl.addEventListener('pointerup', e => {
  if (!down || !S.playing || S.view !== 'kami') return;
  if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12 || performance.now() - down.t > 500) return;
  const g = views.ground(e.clientX, e.clientY); if (g) placePin(...S.world.toTile(g.x, g.z));
});

function frame(now) {
  requestAnimationFrame(frame);
  let dt = pace.step(now); if (dt < 0) return;
  if (S.solo && S.role === 'kobito' && S.view === 'kami') dt *= TUNE.mapSlow;   // ソロで 全体図を 開いている 間は ゆっくり
  S.time += dt;
  if (S.playing && S.role === 'kobito') {
    const v = S.view === 'kobito' ? stick.vec() : { x: 0, y: 0, m: 0 }, [dx, dy] = views.C.screenToWorldDir(v.x * v.m, v.y * v.m);
    kobito.step(dt, dx, dy, TUNE.speed);
  } else kobito.draw(dt);
  views.follow(kobito.model.position, dt);
  for (const g of gems) { g.rotation.y = S.time * 1.2; g.position.y = 1.25 + Math.sin(S.time * 2) * .08; }
  if (pin.visible) { pin.userData.t += dt; pin.position.y = Math.abs(Math.sin(pin.userData.t * 3)) * .25; const s = 1 + Math.sin(pin.userData.t * 4) * .12; pin.userData.ring.scale.set(s, s, 1); pin.userData.ring.position.y = .03 - pin.position.y; }
  vb.sync(); stage.renderer.render(stage.scene, stage.cam);
}

window.addEventListener('resize', () => setView(S.view));
mountTunePanel({
  btn: $('tuneBtn'), tune: TUNE, rows: TUNE_ROWS, label: '【kobito】調整', toast: ui.toast,
  onChange: k => { if (['mapW', 'mapH', 'roadBend', 'density', '*'].includes(k)) newWorld(S.seed); else setView(S.view); },
  actions: [[t('remap'), () => newWorld(S.seed % 100000 + 1)], [t('devView'), () => setView(S.view === 'kami' ? 'kobito' : 'kami')]],
});

newWorld(S.seed);
if (sceneName === 'solo' || sceneName === 'map') { ui.start('solo'); if (sceneName === 'map') setView('kami'); }
else if (sceneName === 'kami') ui.start('peek');
if (isDev) window.__k = { S, kobito, views, stick, pin, newWorld, setView, placePin, step: (n, dt = .05) => { for (let i = 0; i < n; i++) { const v = stick.vec(); kobito.step(dt, v.x, v.y, TUNE.speed); } views.follow(kobito.model.position, 1); } };
requestAnimationFrame(frame);
window.__boot = performance.now();
