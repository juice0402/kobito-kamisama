import {firstPaths,reserved} from './routePlan.js';
// 地図を作る計算だけ（three を使わない・同じタネからは必ず同じ地図＝2人の画面でそろう）
// 形：まん中にホーム。道は8本＝四隅（ボス）・左右（一般資源）・上下（貴重資源）
export const TILE = { sea: 0, land: 1, road: 2, plaza: 3, site: 4 };
export const BIOME = { grass: 0, lava: 1, ice: 2, jungle: 3, ruins: 4 };
export const BOSS_BIOMES = ['lava', 'ice', 'jungle', 'ruins'];
export const COMMON = ['wood', 'iron'];      // 左右：神さまが自動採掘タワーを建てられる（あとの段）
export const RARE = ['gold', 'crystal'];     // 上下：貴重資源（名前は仮）

export function rnd32(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
export function hash(s, x, y) {
  let h = (Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177)) | 0;
  h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296;
}
export function noise(s, x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(s, xi, yi), b = hash(s, xi + 1, yi), c = hash(s, xi, yi + 1), d = hash(s, xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// o：{ W, H, roadWidth, roadBend, density }
export function makeMap(seed, o = {}) {
  const W = (o.W || 48) | 0, H = (o.H || 80) | 0, rw = o.roadWidth ?? 1.25, bend = o.roadBend ?? 5, dens = o.density ?? .085;
  const cx = (W - 1) / 2, cy = (H - 1) / 2, r = rnd32(seed), N = W * H;
  const tile = new Uint8Array(N), biome = new Uint8Array(N), idx = (x, y) => y * W + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const jit = a => (r() - .5) * 2 * a;
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // まるく ぬる（fn(マスの番号) を 半径 rad の中の マスに）
  const disk = (px, py, rad, fn) => {
    for (let y = Math.floor(py - rad); y <= Math.ceil(py + rad); y++) for (let x = Math.floor(px - rad); x <= Math.ceil(px + rad); x++)
      if (inside(x, y) && Math.hypot(x - px, y - py) <= rad) fn(idx(x, y), x, y);
  };

  // 行き先 8つ（順番は いつも 同じ：ボス4・一般2・貴重2）
  const home = { id: 'home', kind: 'home', x: cx, y: cy, rad: 4.6 };
  const bb = shuffle(BOSS_BIOMES), cm = shuffle(COMMON), ra = shuffle(RARE), nodes = [home];
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy], i) => nodes.push({
    id: 'boss' + i, kind: 'boss', biome: bb[i], dir: [sx, sy], rad: 4.6,
    x: cx + sx * W / 2 * .68 + jit(1.2), y: cy + sy * H / 2 * .76 + jit(1.5),
  }));
  [-1, 1].forEach((sx, i) => nodes.push({ id: 'common' + i, kind: 'common', res: cm[i], dir: [sx, 0], rad: 3.4, x: cx + sx * W / 2 * .74 + jit(.8), y: cy + jit(H * .06) }));
  [-1, 1].forEach((sy, i) => nodes.push({ id: 'rare' + i, kind: 'rare', res: ra[i], dir: [0, sy], rad: 3.4, x: cx + jit(W * .07), y: cy + sy * H / 2 * .82 + jit(1) }));

  // 陸（角の丸い四角・ふちは でこぼこ）
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (x - cx) / (W / 2), dy = (y - cy) / (H / 2), e = .93 + (noise(seed, x * .16, y * .16) - .5) * .14;
    if (dx ** 4 + dy ** 4 < e ** 4) tile[idx(x, y)] = TILE.land;
  }
  const land = i => { if (!tile[i]) tile[i] = TILE.land; };
  for (const n of nodes) disk(n.x, n.y, n.rad + 1.6, land);

  // 道（ホームから ゆるく 曲がって のびる）
  const roads = [];
  for (const n of nodes) {
    if (n === home) continue;
    const dx = n.x - home.x, dy = n.y - home.y, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, k = bend * Math.min(1, L / 30);
    const o1 = jit(k), o2 = jit(k), pts = [];
    const c1 = [home.x + dx * .33 + nx * o1, home.y + dy * .33 + ny * o1], c2 = [home.x + dx * .67 + nx * o2, home.y + dy * .67 + ny * o2];
    const steps = Math.ceil(L * 2.5); let lx = 1e9, ly = 1e9;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps, a = (1 - t) ** 3, b = 3 * (1 - t) ** 2 * t, c = 3 * (1 - t) * t * t, d = t ** 3;
      let px = a * home.x + b * c1[0] + c * c2[0] + d * n.x, py = a * home.y + b * c1[1] + c * c2[1] + d * n.y;
      // 北側の入口だけ、広場の手前で外周のカーブを通す。以降は地図本来の線形。
      if(W===48&&H===80&&n.kind==='boss'&&dy<0&&t<.38){
        const q=Math.min(1,Math.max(0,(t-.13)/.25));
        const mix=1-q*q*(3-2*q);
        const dx0=(4.11+.033*o1)*Math.min(1.34,t/.126);
        px+=(cx+Math.sign(dx)*dx0-px)*mix;
        py+=(cy-2.36*t/.126-py)*mix;
      }
      disk(px, py, rw + 1.3, land); disk(px, py, rw, i => { tile[i] = TILE.road; });
      if (Math.hypot(px - lx, py - ly) >= 1 || s === steps) { pts.push([Math.round(px * 100) / 100, Math.round(py * 100) / 100]); lx = px; ly = py; }
    }
    roads.push({ to: n.id, pts });
  }
  disk(home.x, home.y, home.rad, i => { tile[i] = TILE.plaza; });
  for (const n of nodes) if (n !== home) disk(n.x, n.y, n.rad, i => { tile[i] = TILE.site; });

  // 四隅の 地域（ほかは 草原）
  const bosses = nodes.filter(n => n.kind === 'boss');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = idx(x, y); if (!tile[i]) continue;
    for (const b of bosses) {
      const d = Math.hypot((x - b.x) / (W * .26), (y - b.y) / (H * .2)) + (noise(seed + 5, x * .2, y * .2) - .5) * .35;
      if (d < 1) { biome[i] = BIOME[b.biome]; break; }
    }
  }

  // 置く物（k：種類 v：0〜1 の ばらつき）と、通れない 丸
  const props = [], blocks = [{ x: cx, y: cy - 1.3, r: 2.35 }];
  const put = (k, x, y, br, more) => { props.push(Object.assign({ k, x, y, v: r() }, more)); if (br) blocks.push({ x, y, r: br }); };
  put('home', cx, cy - 1.3, 0);
  for (const n of nodes) {
    if (n.kind === 'boss') put('core', n.x, n.y, 1.15, { b: BIOME[n.biome], node: n.id });
    else if (n.kind !== 'home') {
      const kind = n.res === 'wood' ? 'restree' : n.res === 'crystal' ? 'gem' : 'ore', cnt = n.res === 'wood' ? 7 : 5;
      for (let j = 0; j < cnt; j++) {
        const a = j / cnt * Math.PI * 2 + jit(.25), d = 1.5 + r() * .9;
        put(kind, n.x + Math.cos(a) * d, n.y + Math.sin(a) * d, .5, { res: n.res, node: n.id });
      }
    }
  }
  const spawn={x:cx,y:cy+2.9};
  const tracks=firstPaths({W,H,cx,cy,spawn,props,tile,roads,nodes,blocks},TILE);
  const habitatBlocks=blocks.slice();
  const DECO = [
    [['tree', .7, .32], ['rock', .82, .5], ['flower', 1, 0]],
    [['spire', .5, .42], ['ember', 1, .4]],
    [['pine', .5, .32], ['icicle', .8, .36], ['snowrock', 1, .5]],
    [['palm', .6, .28], ['bush', 1, 0]],
    [['pillar', .45, .36], ['rubble', .75, .4], ['lamp', 1, .2]],
  ];
  const plain = (x, y) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (!inside(x + a, y + b) || tile[idx(x + a, y + b)] !== TILE.land) return false; return true; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = idx(x, y); if (tile[i] !== TILE.land || !plain(x, y)) continue;
    const h = hash(seed + 7, x, y), d = dens * (.45 + noise(seed + 3, x * .12, y * .12) * 1.3);
    if (h < d) {
      const q = hash(seed + 9, x, y), row = DECO[biome[i]].find(e => q <= e[1]);
      const px=x+(hash(seed+13,x,y)-.5)*.5, py=y+(hash(seed+15,x,y)-.5)*.5;
      if(row[2])habitatBlocks.push({x:px,y:py,r:row[2]});
      // 装飾の抽選列と既存の90秒試遊の生息地を保つ。
      if(row[2]&&reserved(tracks,px,py,row[2]))r();
      else put(row[0],px,py,row[2],{b:biome[i]});
    } else if (biome[i] === BIOME.grass && h > .93) put(h > .965 ? 'flower' : 'tuft', x + (h - .96) * 6, y, 0, { b: 0 });
  }

  return { seed, W, H, cx, cy, tile, biome, nodes, roads, props, blocks, spawn,tracks,habitatBlocks };
}

// 歩けるマスか
export const walkable = (map, x, y) => x >= 0 && y >= 0 && x < map.W && y < map.H && map.tile[y * map.W + x] !== TILE.sea;
