// 下中央の固定スティック。別の指のボタン操作では方向を変えない。
export function mountStick(el, enabled) {
  const knob = el.firstElementChild;
  let owner = null, x = 0, y = 0;
  function move(dx, dy) {
    const length = Math.hypot(dx, dy);
    x = dx / Math.max(1, length); y = dy / Math.max(1, length);
    knob.style.transform = `translate(${x * 100}%,${y * 100}%)`;
  }
  function reset() { owner = null; move(0, 0); }
  function track(e) {
    if (owner !== e.pointerId) return;
    const b = el.getBoundingClientRect(), r = b.width / 2;
    move((e.clientX - b.left - r) / (r * .66), (e.clientY - b.top - r) / (r * .66));
  }
  el.onpointerdown = e => {
    if (owner !== null || !enabled() || e.button !== 0) return;
    owner = e.pointerId; el.setPointerCapture(owner); track(e);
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
