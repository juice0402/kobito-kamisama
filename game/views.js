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
  // 桟橋の建物と波打ち際も画面に収め、端を歩くときに照準を岸へ寄せすぎない。
  const bounds = () => {
    const {W,H,mills}=V.map,sea=mills?.length?3.4:0;
    C.setBounds(-W/2-sea,W/2+sea,-H/2-sea,H/2+sea,-.6,1.5);
  };

  // 影：こびとの 画面は こびとの まわりだけ・神さまの 画面は 地図 ぜんぶ
  const shadow = (cx, cz, R, far) => {
    stage.sun.position.set(cx + SUN.x * far, SUN.y * far, cz + SUN.z * far); stage.sun.target.position.set(cx, 0, cz);
    stage.shadowBox(R); const sc = stage.sun.shadow.camera; sc.far = 40 * far + R * 2; sc.updateProjectionMatrix();
  };

  // 地図の配列には外海も入る。地形の端だけを測り、海のために縮小しない。
  V.setMap = m => {
    V.map = m;
    let l = m.W, r = 0, t = m.H, b = 0;
    m.tile.forEach((land,i) => {
      if (!land) return;
      const x = i % m.W, z = Math.floor(i / m.W);
      l = Math.min(l,x); r = Math.max(r,x+1);
      t = Math.min(t,z); b = Math.max(b,z+1);
    });
    const shore=m.mills?.length?1.45:0;
    V.land = [(shore?-shore:l)-m.W/2,(shore?m.W+shore:r)-m.W/2,t-m.H/2,b-m.H/2];
  };

  // 横長の端末では島の長辺を横に。投影もタップ判定も同じカメラを使う。
  function overview(w,h,top,bot) {
    const [l,r,t,b] = V.land;
    const pad = 6 + Math.max(px('--sl'), px('--sr'));
    const width = w - 2*pad, height = Math.max(1,h-top-bot);
    const sideways = w > h && width / height > 1.27;
    const across = sideways ? b-t : r-l, depth = sideways ? r-l : b-t;
    const tilt = Math.asin(Math.min(1, height * across / (width * depth))) * 180 / Math.PI;
    C.setAngles(sideways ? 90 : 0, Math.min(TUNE.kamiEl, Math.max(31, tilt)));
    C.setView(w,h,top,bot);
    C.setBounds(l,r,t,b,-1.3,2);
    C.fit(pad);
    el.parentElement.classList.toggle('north-right',sideways);
  }

  // 島全体を視線方向に投影して、奥行きの精度を遊べる範囲に使う。
  // 水平に3マス、海底まで2マス、ボスや演出に上12マスの余白を残す。
  // 追従は投影窓の移動なので、島と視点が同じ間は前後の境界を動かさない。
  const {cam} = stage, near = cam.near, far = cam.far;
  function depthRange() {
    if (!cam.isOrthographicCamera) return;
    cam.updateMatrixWorld();
    const m = cam.matrixWorld.elements;
    const center = m[8]*m[12] + m[9]*m[13] + m[10]*m[14];
    const span = Math.abs(m[8])*(V.map.W/2+3) + Math.abs(m[10])*(V.map.H/2+3);
    cam.near = Math.max(near, Math.floor(center - span - 12*m[9]));
    cam.far = Math.min(far, Math.ceil(center + span + 2*m[9]));
    cam.updateProjectionMatrix();
  }

  // view：'kobito' か 'kami'。pos：こびとの 世界の 位置（Vector3）
  V.set = (view, pos) => {
    V.view = view; const [w, h] = size();
    const r = h < 540 ? Math.min(88, Math.round(h * .15)) : 88;
    el.parentElement.style.setProperty('--r', r + 'px');
    if(!V.map)return; // ホームでは画面サイズとスティックの寸法だけが必要
    const top = px('--top-h') + px('--st'), bot = px('--bot-h') + px('--sb');
    if (view === 'kami') {
      overview(w,h,top,bot);
      shadow(0, 0, Math.max(V.map.W, V.map.H) / 2 + 8, 4);
    } else {
      // 横長のタブレットは左右も使える。上は拠点HPの一列、下はスティックを避ける。
      const stickTop = (h < 540 ? 18 : 88) + 2*r;
      const reserve = w > h && h >= 680 ? 2*r : stickTop;
      C.setAngles(0, TUNE.kobitoEl);
      C.setView(w, h, top, Math.min(h * .5, reserve + px('--sb'))); bounds();
      const tiles = Math.max(TUNE.kobitoAcross, Math.min(w,h) / TUNE.tilePx);
      C.zoomTiles(tiles, tiles); C.follow(pos, 1);
    }
    depthRange();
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
