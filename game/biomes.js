// 島の中の「小さなバイオーム」と、木・岩のかたまり（林・岩場）を決める計算だけ（three を使わない）。
// 同じタネからは必ず同じ結果＝2人の画面でそろう。地図の乱数の列 r() は使わず、マスごとの hash と noise だけで決める。
//
// 考え方（12/31 しょーくん「バイオームになっていない・ブレワイくらいの冒険感・コンパクトな箱庭にぎゅっと」）：
// - ボスの四地域（map.biome）はそのまま（ボスのなわばり＝しくみ）。まん中の草の島を、道にはさまれた8つの扇に分けて
//   森・岩場・花畑の小さなバイオーム（map.zone）にする。道ぞいとトイベースのまわりは、ひらけた草原（建てる・戦う場所）。
// - 木と岩は、ばらまかずに「林」「岩場」のかたまりで置く。かたまりの間には、かならず2マスの通り道を残す。
// - 扇ごとに1つ、遠くから見える大きな目印（大樹・岩の塔・藤だな）。こわせない・通れない。
export const ZONE = { meadow: 0, woods: 1, crag: 2, bloom: 3, sand: 4, site: 5, trail: 6 };
const NAMES = ['meadow', 'woods', 'crag', 'bloom', 'sand'];

// かたまりの決まり（p：芯になる割合・r：半径のはば・keep：中のマスに置く割合・kinds：[種類, 当たり半径]）
const CLUMPS = {
  woods: { p: .32, r: [1.3, 2.4], keep: .9, kinds: [['tree', .32]] },
  crag: { p: .22, r: [1, 1.8], keep: .84, kinds: [['rock', .5]] },
  bloom: { p: .011, r: [.8, 1.15], keep: .9, kinds: [['tree', .32]] },
  lava: { p: .075, r: [.85, 1.5], keep: .86, kinds: [['spire', .42], ['spire', .42], ['ember', .4]] },
  ice: { p: .08, r: [.95, 1.75], keep: .88, kinds: [['pine', .32], ['pine', .32], ['icicle', .36], ['snowrock', .5]] },
  jungle: { p: .1, r: [1.05, 1.9], keep: .9, kinds: [['palm', .28]] },
  ruins: { p: .15, r: [.85, 1.45], keep: .8, kinds: [['pillar', .36], ['pillar', .36], ['rubble', .4]] },
};
// かたまりの外に ぽつんと立つ物（草原の1本の木など）。数はひかえめ。
const SINGLES = [
  [['tree', .7, .32], ['rock', 1, .5]],
  [['spire', .5, .42], ['ember', 1, .4]],
  [['pine', .5, .32], ['icicle', .8, .36], ['snowrock', 1, .5]],
  [['palm', .6, .28], ['bush', 1, 0]],
  [['pillar', .45, .36], ['rubble', .75, .4], ['lamp', 1, .2]],
];
const BIOME_KEYS = ['grass', 'lava', 'ice', 'jungle', 'ruins'];

// 道・広場・採取場からの道のり（マス）。ななめは 1.41。
function fromTiles(W, H, source) {
  const d = new Float32Array(W * H).fill(1e9), a = 1, b = Math.SQRT2;
  for (let i = 0; i < d.length; i++) if (source(i)) d[i] = 0;
  const relax = (i, j, w) => { if (d[j] + w < d[i]) d[i] = d[j] + w; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = x + y * W;
    if (x) relax(i, i - 1, a);
    if (y) { relax(i, i - W, a); if (x) relax(i, i - W - 1, b); if (x < W - 1) relax(i, i - W + 1, b); }
  }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
    const i = x + y * W;
    if (x < W - 1) relax(i, i + 1, a);
    if (y < H - 1) { relax(i, i + W, a); if (x < W - 1) relax(i, i + W + 1, b); if (x) relax(i, i + W - 1, b); }
  }
  return d;
}

// m：{seed,W,H,cx,cy,tile,biome,nodes}（道と採取場まで塗った地図）・tools：{hash,noise,TILE}
export function zoning(m, { hash, noise, TILE }) {
  const { seed, W, H, cx, cy, tile, biome, nodes } = m;
  const dRoad = fromTiles(W, H, i => tile[i] > TILE.land);
  // 扇：行き先8つを角度の順にならべ、となり合う2つの間を1つの扇にする。
  const order = nodes.slice(1).map(n => ({ n, a: Math.atan2(n.y - cy, n.x - cx) })).sort((p, q) => p.a - q.a);
  // 扇のふちは、まっすぐな線にならないように少しゆらす。
  const sector = (x, y) => {
    let a = Math.atan2(y - cy, x - cx) + (noise(seed + 81, x * .09, y * .09) - .5) * .42; let k = order.length - 1;
    if (a > Math.PI) a -= 2 * Math.PI; else if (a < -Math.PI) a += 2 * Math.PI;
    for (let i = 0; i < order.length; i++) if (a >= order[i].a) k = i;
    return k;
  };
  const pick = k => hash(seed + 611, k, 3);
  const themes = new Uint8Array(order.length), big = new Uint8Array(order.length);
  const sides = { wood: [], iron: [] }, ends = { north: [], south: [] };
  order.forEach((o, k) => {
    const p = order[(k + 1) % order.length], common = [o.n, p.n].find(n => n.kind === 'common'), rare = [o.n, p.n].find(n => n.kind === 'rare');
    const boss = [o.n, p.n].find(n => n.kind === 'boss');
    if (common && boss) { big[k] = 1; (common.res === 'wood' ? sides.wood : sides.iron)[boss.dir[1] < 0 ? 0 : 1] = k; }
    else if (rare && boss) (rare.dir[1] < 0 ? ends.north : ends.south).push(k);
  });
  // 木の採取場の側に森、鉄の側に岩場。のこりは花畑と、もう1つの森か岩場。どの地図にも3種類がそろう。
  const alt = pick(3) < .5, a = pick(1) < .5 ? 0 : 1, b = pick(2) < .5 ? 0 : 1;
  const set = (k, z) => { if (k != null) themes[k] = z; };
  set(sides.wood[a], ZONE.woods); set(sides.wood[1 - a], alt ? ZONE.bloom : ZONE.crag);
  set(sides.iron[b], ZONE.crag); set(sides.iron[1 - b], alt ? ZONE.woods : ZONE.bloom);
  const other = alt ? ZONE.crag : ZONE.woods, north = pick(4) < .5 ? ZONE.bloom : other;
  for (const k of ends.north) set(k, north);
  for (const k of ends.south) set(k, north === ZONE.bloom ? other : ZONE.bloom);
  // ふちは1マスずつ ぎざぎざに（ボクセルの島らしく）。森の中にも、ひらけた空き地を残す。
  const zoneAt = (x, y) => {
    const i = x + y * W;
    if (biome[i]) return ZONE.meadow;
    const dither = hash(seed + 73, x, y) - .5;
    if (Math.hypot(x - cx, y - cy) < 10.2 + dither || dRoad[i] < 1.9 + dither * .9) return ZONE.meadow;
    if (noise(seed + 71, x * .11, y * .11) + dither * .1 < .27) return ZONE.meadow;
    return themes[sector(x, y)];
  };
  return { dRoad, sector, themes, big, zoneAt, order };
}

// 木・岩・目印を置く。ctx：{map の部分, zones, plain(x,y), free(px,py,r)＝通り道の予約に当たらない, put(kind,x,y,r,more), habitat(x,y,r)}
export function plant(m, zones, { hash, noise, plain, free, put, habitat, density, stands = [] }) {
  const { seed, W, H, cx, cy, biome, nodes } = m, { dRoad, sector, themes, big, zoneAt } = zones;
  const owner = new Int16Array(W * H);   // かたまりの番号（0＝なし）。木や岩のあるマス
  const far = (x, y, id, gap) => {
    for (let v = -gap; v <= gap; v++) for (let u = -gap; u <= gap; u++) {
      const X = x + u, Y = y + v;
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const o = owner[X + Y * W];
      if (o && o !== id) return false;
    }
    return true;
  };
  const solid = (x, y, r) => { for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) if (!plain(x + u, y + v)) return false; return true; };
  const nodeGap = (x, y) => Math.min(...nodes.map(n => Math.hypot(x - n.x, y - n.y) - n.rad));
  // 採取場の手前（画面の下）は、木や岩を立てない＝掘る山と、手前に出てくる資源が木にかくれない
  const apron = (x, y) => nodes.some(n => (n.kind === 'common' || n.kind === 'rare') && Math.abs(x - n.x) < 4.4 && y > n.y && y - n.y < n.rad + 4.4);
  let id = 0;

  // ① 大きな目印：大きい扇ごとに1つ。道と採取場から いちばん奥まった所に立てる。
  const marks = [];
  themes.forEach((zone, k) => {
    if (!big[k] || !zone) return;
    let best = null, score = 3.4;
    for (let y = 4; y < H - 4; y++) for (let x = 4; x < W - 4; x++) {
      if (biome[x + y * W] || sector(x, y) !== k || zoneAt(x, y) !== zone || !solid(x, y, 2)) continue;
      const v = Math.min(dRoad[x + y * W], 7) + Math.min(nodeGap(x, y), 5) * .2 - Math.hypot(x - cx, y - cy) * .04 + hash(seed + 643, x, y) * .9;
      if (v > score && free(x, y, 1.6)) { score = v; best = { x, y }; }
    }
    if (!best) return;
    id++;
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) owner[best.x + u + (best.y + v) * W] = id;
    const mark = { x: best.x, y: best.y, zone, kind: NAMES[zone] };
    marks.push(mark); habitat(best.x, best.y, 1.5);
    put('big', best.x, best.y, 1.05, { b: 0, zone, big: mark.kind });
  });

  // ①' ふみ分け道：目印から いちばん近い道まで、1マスの土の道をのばす（絵は地面の色だけ）。この上には木も岩も置かない。
  const trail = new Uint8Array(W * H);
  for (const mark of marks) {
    let x = mark.x, y = mark.y;
    for (let n = 0; n < 48 && dRoad[x + y * W] > .5; n++) {
      if (Math.max(Math.abs(x - mark.x), Math.abs(y - mark.y)) > 1) trail[x + y * W] = 1;
      let next = null, low = Infinity;
      for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
        const X = x + u, Y = y + v;
        if ((!u && !v) || X < 1 || Y < 1 || X >= W - 1 || Y >= H - 1 || dRoad[X + Y * W] >= dRoad[x + y * W]) continue;
        const cost = dRoad[X + Y * W] + hash(seed + 931, X, Y) * .7;
        if (cost < low) { low = cost; next = [X, Y]; }
      }
      if (!next) break;
      [x, y] = next;
    }
  }
  const onTrail = (x, y) => { for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if (trail[x + u + (y + v) * W]) return true; return false; };

  // ②' 小さな見つけ物（たき火・石の輪・ピクニック・氷の家など）：かたまりの間の空き地に、はなして置く。通れない・こわせない。
  const finds = [];
  for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) {
    const i = x + y * W, b = biome[i], zone = b ? 0 : zoneAt(x, y);
    if ((!b && !zone) || hash(seed + 921, x, y) >= (b ? .02 : .034) || dRoad[i] < 3 || !solid(x, y, 1) || !far(x, y, 0, 2) || onTrail(x, y)) continue;
    if (nodeGap(x, y) < 3.5 || marks.concat(finds).some(q => Math.hypot(q.x - x, q.y - y) < (b ? 9 : 7.5)) || !free(x, y, 1.75)) continue;
    id++; owner[i] = id; finds.push({ x, y });
    habitat(x, y, 1.6);
    put('find', x, y, 1, { b, zone, find: Math.floor(hash(seed + 923, x, y) * 3) });
  }

  // ②'' おもちゃの目印の足場：四地域の道のそばと、トイベースのまわりに、ぽつんと1つ立つ物を先に置く
  // （絵の側〔figure/scenery.js の details〕が、これを機関車・雪だるま・えんぴつ などに置きかえる）。
  for (const [ax, ay] of stands) {
    let best = null;
    // まず近く（5マス・まわり3マスあき）でさがし、なければ少し広く・少しつめてさがす。
    for (const [reach, gap] of [[5, 3], [8, 2]]) {
      let near = reach + .2;
      for (let y = Math.max(2, Math.round(ay) - reach); y <= Math.min(H - 3, Math.round(ay) + reach); y++)
        for (let x = Math.max(2, Math.round(ax) - reach); x <= Math.min(W - 3, Math.round(ax) + reach); x++) {
          const i = x + y * W, d = Math.hypot(x - ax, y - ay);
          if (d >= near || !plain(x, y) || owner[i] || dRoad[i] < 1.3 || onTrail(x, y) || !far(x, y, 0, biome[i] === 1 ? 3 : gap)) continue;
          const row = SINGLES[biome[i]][0];
          if (!free(x, y, row[2])) continue;
          near = d; best = { x, y, row };
        }
      if (best) break;
    }
    if (!best) continue;
    owner[best.x + best.y * W] = -1;
    habitat(best.x, best.y, best.row[2]);
    put(best.row[0], best.x, best.y, best.row[2], { b: biome[best.x + best.y * W] });
  }

  // ② かたまり：芯のマスから半径の中に、同じ種類を寄せて置く。ほかのかたまりとは2マスあける。
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
    const i = x + y * W, b = biome[i], zone = b ? 0 : zoneAt(x, y), key = b ? BIOME_KEYS[b] : NAMES[zone];
    const spec = CLUMPS[key]; if (!spec || !plain(x, y)) continue;
    // 四地域は、もとの「木や岩の多さ」のむら（noise）が濃い所にだけ芯を置く＝濃い所と、ひらけた所ができる
    const rich = b ? noise(seed + 3, x * .12, y * .12) : 1;
    if (hash(seed + 901, x, y) >= spec.p * (b ? .35 + rich * 1.5 : 1) * density / .085) continue;
    if (dRoad[i] < 2.2) continue;
    const radius = spec.r[0] + (spec.r[1] - spec.r[0]) * hash(seed + 903, x, y), kind = spec.kinds[Math.floor(hash(seed + 905, x, y) * spec.kinds.length)];
    const cells = [], reach = Math.ceil(radius);
    for (let v = -reach; v <= reach; v++) for (let u = -reach; u <= reach; u++) {
      const X = x + u, Y = y + v, j = X + Y * W;
      // 遺跡は柱の列（1マスおき）。ほかは丸いかたまり
      if (key === 'ruins' && kind[0] === 'pillar' ? (hash(seed + 911, x, y) < .5 ? v : u) || (u + v) % 2 : Math.hypot(u, v) > radius + (hash(seed + 907, X, Y) - .5) * .5) continue;
      if (!plain(X, Y) || biome[j] !== b || (!b && zoneAt(X, Y) !== zone) || dRoad[j] < 2 || owner[j] || onTrail(X, Y) || apron(X, Y)) continue;
      if (hash(seed + 909, X, Y) > spec.keep && (u || v)) continue;
      cells.push([X, Y]);
    }
    if (cells.length < 2 || !cells.every(([X, Y]) => far(X, Y, 0, 2))) continue;
    id++;
    let placed = 0;
    for (const [X, Y] of cells) {
      const px = X + (hash(seed + 13, X, Y) - .5) * .32, py = Y + (hash(seed + 15, X, Y) - .5) * .32;
      habitat(px, py, kind[1]);
      if (!free(px, py, kind[1])) continue;
      owner[X + Y * W] = id; placed++;
      put(kind[0], px, py, kind[1], { b, clump: id });
    }
    if (!placed) id--;
  }

  // ③ ぽつんと立つ物と草花。かたまりのそば（2マス）には置かない＝かたまりの形をくずさない。
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = x + y * W, b = biome[i];
    if (!plain(x, y) || owner[i] || trail[i]) continue;
    const h = hash(seed + 7, x, y), zone = b ? 0 : zoneAt(x, y);
    const d = density * (.45 + noise(seed + 3, x * .12, y * .12) * 1.3) * (b ? .16 : zone ? .05 : .1);
    if (h < d) {
      if (!far(x, y, 0, 2)) continue;
      const q = hash(seed + 9, x, y), row = SINGLES[b].find(e => q <= e[1]);
      const px = x + (hash(seed + 13, x, y) - .5) * .5, py = y + (hash(seed + 15, x, y) - .5) * .5;
      if (row[2] && apron(px, py)) continue;
      if (row[2]) habitat(px, py, row[2]);
      if (row[2] && !free(px, py, row[2])) continue;
      if (row[2]) owner[i] = -1;
      put(row[0], px, py, row[2], { b });
    } else if (!b && zone === ZONE.bloom ? h > .62 : !b && zone === ZONE.meadow && h > .93)
      put(zone === ZONE.bloom ? (h > .7 ? 'flower' : 'tuft') : h > .965 ? 'flower' : 'tuft', x + (h - .96) * (zone === ZONE.bloom ? 1.1 : 6), y, 0, { b: 0, zone });
  }
  return { marks, trail };
}

// 入江と岬が決まったあとに見る：林や岩場が海ぎわをふさいで、とじこめられた草地（3マス以上）を作っていたら、
// ふさいでいる木・岩をどかす（採取場・目印・見つけ物は動かさない）。道さがし（fieldPath）と同じ「半径+0.4・たてよこ」で数える。
export function openUp(m, TILE) {
  const { W, H, tile } = m;
  const loose = o => { const p = m.props.find(q => q.x === o.x && q.y === o.y); return p && !p.res && !p.node && !['home', 'core', 'big', 'find'].includes(p.k); };
  for (let pass = 0; pass < 4; pass++) {
    const open = Uint8Array.from(tile, Boolean), by = new Map();
    for (const b of m.blocks) {
      const r = b.r + .4;
      for (let y = Math.max(0, Math.ceil(b.y - r)); y <= Math.min(H - 1, b.y + r); y++)
        for (let x = Math.max(0, Math.ceil(b.x - r)); x <= Math.min(W - 1, b.x + r); x++)
          if ((x - b.x) ** 2 + (y - b.y) ** 2 < r * r) { open[y * W + x] = 0; by.set(y * W + x, b); }
    }
    const seen = new Uint8Array(W * H), fill = (start, mark, keep) => {
      const pool = [start], cells = []; seen[start] = mark;
      while (pool.length) {
        const k = pool.pop(), x = k % W; cells.push(k);
        for (const d of [1, -1, W, -W]) {
          const j = k + d;
          if (j < 0 || j >= W * H || seen[j] || !open[j] || !keep(j) || (d === 1 && x === W - 1) || (d === -1 && !x)) continue;
          seen[j] = mark; pool.push(j);
        }
      }
      return cells;
    };
    fill(Math.round(m.spawn.x) + Math.round(m.spawn.y) * W, 1, () => true);
    const drop = new Set();
    for (let i = 0; i < open.length; i++) {
      if (!open[i] || seen[i] || tile[i] !== TILE.land) continue;
      const cells = fill(i, 2, j => tile[j] === TILE.land);
      if (cells.length < 3) continue;
      for (const k of cells) for (const d of [1, -1, W, -W]) { const b = by.get(k + d); if (b && loose(b)) drop.add(b); }
    }
    if (!drop.size) return;
    m.props = m.props.filter(p => ![...drop].some(b => b.x === p.x && b.y === p.y));
    m.blocks = m.blocks.filter(b => !drop.has(b));
  }
}

// 海や岬まで決まったあとに、マスごとの小さなバイオームを書きこむ（絵と飾りが読む）。海ぎわの草は砂浜。
export function finishZones(m, zones, { hash, TILE, trail }) {
  const { W, H, tile, biome, seed } = m, zone = m.zone = new Uint8Array(W * H);
  const dSea = fromTiles(W, H, i => !tile[i]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = x + y * W;
    if (!tile[i] || biome[i]) continue;
    const edge = x < 1 || y < 1 || x >= W - 1 || y >= H - 1 ? 0 : dSea[i];
    zone[i] = tile[i] === TILE.site ? ZONE.site : tile[i] === TILE.land && trail[i] ? ZONE.trail : tile[i] === TILE.land && edge < 1.5 + (hash(seed + 77, x, y) - .5) * 1.5 ? ZONE.sand : tile[i] === TILE.land ? zones.zoneAt(x, y) : ZONE.meadow;
  }
  m.themes = Array.from(zones.themes);
}
