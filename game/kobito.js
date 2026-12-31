// こびとの 動き（360度に 歩く・海と 物に 当たる）と、あとを ついてくる 仲間
// 位置は「マスの 数字」（x・y）で 持つ＝あとで 通信で 送るのも この 数字
import { T } from '../engine/core.js';
import { walkable } from './mapgen.js';
import { makePenguin, makePet } from './models.js';

const R = .3;   // こびとの 体の 半径（マス）

export function createKobito(scene, getMap, getView, figures=false) {
  // フィギュア表示は座標だけ参照して型別にまとめて描く。
  const anchor=()=>{
    const g=new T.Group();
    g.userData.pose=g.userData.hero=()=>{};
    return g;
  };
  const K = { x: 0, y: 0, face: 0, moving: 0, walking: false, t: 0, model: figures?anchor():makePenguin(scene), mates: [] };
  K.model.scale.setScalar(1.35);
  const pets=new Map();
  let roster='';
  K.equip=ids=>{
    if(roster===ids.join())return;
    roster=ids.join();
    for(const m of K.mates)m.model.visible=false;
    const fight=ids.filter(i=>i!==0);
    const order=[ids.includes(0)?0:fight[1],fight[0]];
    if(ids.length===3)order.push(ids.includes(0)?fight[1]:fight[2]);
    K.mates=order.map((id,i)=>{
      if(!pets.has(id))pets.set(id,figures?anchor():makePet(scene,id));
      const model=pets.get(id);model.scale.setScalar(1.3);model.visible=true;
      return {model,id,gap:1.24,x:K.x+[ -.58,.58,0 ][i],y:K.y+(i===2?2.05:.99),face:0};
    });
    if(getView())K.draw(0);
  };

  const free = (x, y) => {
    const m = getMap();
    const tx=Math.round(x),ty=Math.round(y);
    return walkable(m,Math.round(x+R),ty)&&walkable(m,Math.round(x-R),ty)&&
      walkable(m,tx,Math.round(y+R))&&walkable(m,tx,Math.round(y-R));
  };
  const place = (o, x, y, face) => { const [X, Z] = getView().toWorld(x, y); o.position.set(X, 0, Z); o.rotation.y = face; };

  K.reset = () => {
    const s = getMap().spawn; K.x = s.x; K.y = s.y; K.face = 0; K.moving = 0; K.walking = false; K.net = null;
    // 出発時は左右に並ぶ。両方の間隔を追従距離内にして、直後に中央へ寄るのを防ぐ。
    K.mates.forEach((m, i) => { m.x = s.x + [-.58,.58,0][i]; m.y = s.y + (i===2?2.05:.99); m.face = 0; });
    K.draw(0);
  };


  // dx・dy：歩きたい 向き（長さ 1 まで）
  K.step = (dt, dx, dy, speed, blocks=getMap().blocks) => {
    const L = Math.hypot(dx, dy), go = L > .01;
    K.walking = go && speed > 0;
    if (go) {
      const sx = dx / L * speed * dt, sy = dy / L * speed * dt;
      if (free(K.x + sx, K.y)) K.x += sx;
      if (free(K.x, K.y + sy)) K.y += sy;
      for (const b of blocks) {   // 丸い 物からは 外へ おし出す（ひっかからずに すべる）
        const ox=K.x-b.x,oy=K.y-b.y,min=b.r+R;
        if(Math.abs(ox)>=min||Math.abs(oy)>=min)continue;
        const d=Math.hypot(ox,oy);
        if (d < min && d > 1e-4) { const nx = K.x + ox / d * (min - d), ny = K.y + oy / d * (min - d); if (free(nx, ny)) { K.x = nx; K.y = ny; } }
      }
      let a = Math.atan2(dx, dy) - K.face; a = Math.atan2(Math.sin(a), Math.cos(a)); K.face += a * Math.min(1, dt * 14);
    }
    K.moving += ((go ? 1 : 0) - K.moving) * Math.min(1, dt * 12);
    mates(dt); K.draw(dt);
  };

  function mates(dt) {
    let lx = K.x, ly = K.y;
    for (const [i, m] of K.mates.entries()) {
      if (m.busy) continue;   // 仕事中（運んで いる）＝位置は 世界の しくみが 決める
      if (K.wide) {   // 足が 遅い 間（stage.js が 入れる）：足元の 輪を かくさない ように、主人公の 奥へ さがる
        const k = Math.min(1, dt * 6);
        m.x += (K.x + [-.85, .85, 0][i] - m.x) * k; m.y += (K.y - (i === 2 ? 2.2 : 1.55) - m.y) * k;
        lx = m.x; ly = m.y; continue;
      }
      const ox = lx - m.x, oy = ly - m.y, d = Math.hypot(ox, oy);
      if (d > m.gap) {
        const k = (d - m.gap) / d * Math.min(1, dt * 7); m.x += ox * k; m.y += oy * k;
        let a = Math.atan2(ox, oy) - m.face; a = Math.atan2(Math.sin(a), Math.cos(a)); m.face += a * Math.min(1, dt * 10);
      }
      lx = m.x; ly = m.y;
    }
  }

  // 相手の 画面（神さま役）：届いた 位置へ なめらかに 近づける。o＝{ x, y, f 向き, m 歩いて いるか }
  K.net = null;
  K.stepRemote = dt => {
    const o = K.net;
    if (o) {
      // 動いている間だけ補間し、停止通知が届いたら最終座標で確定する。
      const d = Math.hypot(o.x - K.x, o.y - K.y);
      const k = !o.m || d > 6 ? 1 : Math.min(1, dt * 12);   // 遠すぎる ときは すぐ 合わせる
      K.x += (o.x - K.x) * k; K.y += (o.y - K.y) * k;
      let a = o.f - K.face; a = Math.atan2(Math.sin(a), Math.cos(a)); K.face += a * Math.min(1, dt * 14);
      K.moving += ((o.m ? 1 : 0) - K.moving) * Math.min(1, dt * 12);
    }
    mates(dt); K.draw(dt);
  };

  K.draw = dt => {
    K.t += dt; place(K.model, K.x, K.y, K.face); K.model.userData.pose(K.t, K.moving);
    K.mates.forEach((m, i) => { place(m.model, m.x, m.y, m.face); m.model.position.y = (m.id===4?.67:0)+Math.abs(Math.sin(K.t * 9 + i)) * .04 * K.moving; });
  };
  K.equip([0,1]);
  return K;
}
