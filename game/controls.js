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

import { t } from './data/text.js';
const $ = id => document.getElementById(id);

// タップはそばの空き地、ドラッグは指の位置。戻す・端・別の操作の上では取り消す。
export function mountPlacement(S, views, player, getSim, commit, toast, reason) {
  const button = $('place'), aim = $('aim'), hint = $('hint');
  let drag;
  function cancel() { drag = null; aim.hidden = hint.hidden = true; }
  function near(sim) {
    for (let r = 1; r <= 4; r += .5) for (let i = 0; i < 16; i++) {
      const a = player.face + i * Math.PI / 8;
      const p = [player.x + Math.sin(a)*r, player.y + Math.cos(a)*r].map(v => Math.round(v*10)/10);
      const why = sim.canBuild(...p);
      if (!why || why === 'bCost' || why === 'bMax') return p;
    }
    return [player.x, player.y];
  }
  function preview(e) {
    const x = e.clientX, y = e.clientY, sim = getSim();
    if (Math.hypot(x-drag.x, y-drag.y) > 10) drag.moved = true;
    const hit = document.elementFromPoint(x, y);
    const off = x < 10 || x > innerWidth-10 || y < 10 || y > innerHeight-10;
    let p;
    if (!off && !drag.moved && drag.local) p = near(sim);
    else if (!off && $('stage').contains(hit) && y > $('waveNote').getBoundingClientRect().bottom) {
      const g = views.ground(x, y);
      if (g) p = S.world.toTile(g.x, g.z).map(v => Math.round(v*10)/10);
    }
    hint.hidden = false; aim.hidden = !p;
    if (!p) { hint.textContent = t('cancel'); return; }
    const why = drag.card < 0 ? '' : sim.canBuild(...p, drag.card);
    const [X,Z] = S.world.toWorld(...p), [sx,sy] = views.C.project({x:X,y:0,z:Z});
    aim.style.left = sx+'px'; aim.style.top = sy+'px';
    aim.classList.toggle('bad', !!why); aim.textContent = why ? '×' : '○';
    hint.textContent = why ? '× '+reason(why) : t(drag.card === 3 ? 'readyBolt' : 'valid');
    return p;
  }
  for (const el of [button, $('stage')]) {
    el.onpointerdown = e => {
      const local = el === button;
      if (!S.playing || local !== (S.view === 'kobito') || drag || getSim().s.phase || e.button !== 0) return;
      drag = { id:e.pointerId, x:e.clientX, y:e.clientY, local, card:local ? 0 : S.card };
      el.setPointerCapture(e.pointerId);
      if (drag.card >= 0) preview(e);
    };
    el.onpointermove = e => {
      if (e.pointerId === drag?.id && drag.card >= 0) preview(e);
    };
    el.onpointerup = e => {
      if (e.pointerId !== drag?.id) return;
      const {card,x,y} = drag;
      if (card >= 0 || Math.hypot(x-e.clientX,y-e.clientY) <= 10) {
        const p = preview(e);
        if (p) commit(...p, card);
        else if (card >= 0) toast(t('cancel'));
      }
      cancel();
    };
    el.onpointercancel = el.onlostpointercapture = e => { if (e.pointerId === drag?.id) cancel(); };
  }
  window.addEventListener('blur', cancel);
  document.addEventListener('visibilitychange', cancel);
  return cancel;
}
