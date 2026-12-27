// こびとの 動き（360度に 歩く・海と 物に 当たる）と、あとを ついてくる 仲間
// 位置は「マスの 数字」（x・y）で 持つ＝あとで 通信で 送るのも この 数字
import { walkable } from './mapgen.js';
import { makePenguin, makeBeaver, makeTurtle } from './models.js';

const R = .3;   // こびとの 体の 半径（マス）

export function createKobito(scene, getMap, getView) {
  const K = { x: 0, y: 0, face: 0, moving: 0, t: 0, model: makePenguin(scene), mates: [] };
  K.model.scale.setScalar(1.35);
  K.mates.push({ model: makeBeaver(scene), gap: 1.25, x: 0, y: 0, face: 0 }, { model: makeTurtle(scene), gap: 1.2, x: 0, y: 0, face: 0 });

  const free = (x, y) => {
    const m = getMap();
    for (const [a, b] of [[R, 0], [-R, 0], [0, R], [0, -R]]) if (!walkable(m, Math.round(x + a), Math.round(y + b))) return false;
    return true;
  };
  const place = (o, x, y, face) => { const [X, Z] = getView().toWorld(x, y); o.position.set(X, 0, Z); o.rotation.y = face; };

  K.reset = () => {
    const s = getMap().spawn; K.x = s.x; K.y = s.y; K.face = 0; K.moving = 0;
    K.mates.forEach((m, i) => { m.x = s.x + (i ? 1.2 : -1.2); m.y = s.y + .7 + i * .2; m.face = 0; });
    K.draw(0);
  };
  K.mates.forEach(m => m.model.scale.setScalar(1.3));

  // dx・dy：歩きたい 向き（長さ 1 まで）
  K.step = (dt, dx, dy, speed) => {
    const L = Math.hypot(dx, dy), go = L > .01;
    if (go) {
      const sx = dx / L * speed * dt, sy = dy / L * speed * dt;
      if (free(K.x + sx, K.y)) K.x += sx;
      if (free(K.x, K.y + sy)) K.y += sy;
      for (const b of getMap().blocks) {   // 丸い 物からは 外へ おし出す（ひっかからずに すべる）
        const ox = K.x - b.x, oy = K.y - b.y, d = Math.hypot(ox, oy), min = b.r + R;
        if (d < min && d > 1e-4) { const nx = K.x + ox / d * (min - d), ny = K.y + oy / d * (min - d); if (free(nx, ny)) { K.x = nx; K.y = ny; } }
      }
      let a = Math.atan2(dx, dy) - K.face; a = Math.atan2(Math.sin(a), Math.cos(a)); K.face += a * Math.min(1, dt * 14);
    }
    K.moving += ((go ? 1 : 0) - K.moving) * Math.min(1, dt * 12);
    let lx = K.x, ly = K.y;
    for (const m of K.mates) {
      const ox = lx - m.x, oy = ly - m.y, d = Math.hypot(ox, oy);
      if (d > m.gap) {
        const k = (d - m.gap) / d * Math.min(1, dt * 7); m.x += ox * k; m.y += oy * k;
        let a = Math.atan2(ox, oy) - m.face; a = Math.atan2(Math.sin(a), Math.cos(a)); m.face += a * Math.min(1, dt * 10);
      }
      lx = m.x; ly = m.y;
    }
    K.draw(dt);
  };

  K.draw = dt => {
    K.t += dt; place(K.model, K.x, K.y, K.face); K.model.userData.pose(K.t, K.moving);
    K.mates.forEach((m, i) => { place(m.model, m.x, m.y, m.face); m.model.position.y = Math.abs(Math.sin(K.t * 9 + i)) * .04 * K.moving; });
  };
  return K;
}
