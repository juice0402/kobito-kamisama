// 2つの カメラ：こびと（斜め上から 追う）と 神さま（地図 ぜんぶが 入る 固定）。同じ 世界を 映す
import { T } from '../engine/core.js';
import { createCamera } from '../engine/camera.js';

const SUN = new T.Vector3(-7, 14, 8);

export function createViews(stage, el, TUNE) {
  const C = createCamera(stage.cam), V = { C, view: 'kobito', map: null };
  const px = name => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;

  const size = () => {
    const w = el.clientWidth || 390, h = el.clientHeight || 844;
    stage.renderer.setSize(w, h, false);
    return [w, h];
  };
  const bounds = () => { const { W, H } = V.map; C.setBounds(-W / 2, W / 2, -H / 2, H / 2, -.6, 1.5); };

  // 影：こびとの 画面は こびとの まわりだけ・神さまの 画面は 地図 ぜんぶ
  const shadow = (cx, cz, R, far) => {
    stage.sun.position.set(cx + SUN.x * far, SUN.y * far, cz + SUN.z * far); stage.sun.target.position.set(cx, 0, cz);
    stage.shadowBox(R); const sc = stage.sun.shadow.camera; sc.far = 40 * far + R * 2; sc.updateProjectionMatrix();
  };

  V.setMap = m => { V.map = m; };

  // view：'kobito' か 'kami'。pos：こびとの 世界の 位置（Vector3）
  V.set = (view, pos) => {
    V.view = view; const [w, h] = size();
    const r = h < 540 ? Math.min(88, Math.round(h * .15)) : 88;
    el.parentElement.style.setProperty('--r', r + 'px');
    const top = px('--top-h') + px('--st'), bot = px('--bot-h') + px('--sb');
    if (view === 'kami') {
      C.setAngles(0, TUNE.kamiEl); C.setView(w, h, top, bot); bounds(); C.fit(6);
      shadow(0, 0, Math.max(V.map.W, V.map.H) / 2 + 8, 4);
    } else {
      C.setAngles(0, TUNE.kobitoEl); C.setView(w, h, top, Math.min(h * .5, (h < 540 ? 18 : 88) + 2*r + px('--sb'))); bounds();
      C.zoomTiles(TUNE.kobitoAcross, TUNE.kobitoAcross); C.follow(pos, 1);
    }
  };

  V.follow = (pos, dt) => {
    if (V.view !== 'kobito') return;
    C.follow(pos, Math.min(1, dt * TUNE.followK));
    shadow(Math.round(pos.x), Math.round(pos.z), 15, 1);
  };

  // 画面の 点 → 地面の 点（世界）
  V.ground = (cx, cy) => C.pick(stage.renderer.domElement, [], cx, cy);
  return V;
}
