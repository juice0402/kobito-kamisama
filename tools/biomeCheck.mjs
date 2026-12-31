// 小さなバイオームと「林・岩場のかたまり」の点検（node tools/check.mjs から回る）。
// 見ること：同じタネで同じ島／森・岩場・花畑がそろう／かたまりの間に通り道がある／歩ける所がぜんぶつながる／
// 目印と見つけ物は絵と当たりが1組／こわせる物の数（便りの大きさ）が上限の中。
import assert from 'node:assert/strict';
import {makeMap, TILE} from '../game/mapgen.js';
import {ZONE} from '../game/biomes.js';

const SEEDS = +process.env.BIOME_SEEDS || 120;
let marks = 0, finds = 0, most = 0, clumps = 0, pockets = 0;
for (let seed = 1; seed <= SEEDS; seed++) {
  const m = makeMap(seed), {W, H, tile, biome, zone} = m, tag = 'タネ' + seed + '：';
  const again = makeMap(seed);
  assert.deepEqual([...again.zone], [...zone], tag + '同じタネでバイオームがそろわない');
  assert.equal(JSON.stringify(again.props), JSON.stringify(m.props), tag + '同じタネで置き物がそろわない');

  // バイオーム：草の島に、草原・森・岩場・花畑・砂浜がそろう。草原（建てる・戦う場所）は3割より多い。
  const area = Array(7).fill(0); let grass = 0;
  for (let i = 0; i < zone.length; i++) if (tile[i] === TILE.land && !biome[i]) { area[zone[i]]++; grass++; }
  for (const k of [ZONE.woods, ZONE.crag, ZONE.bloom, ZONE.sand]) assert(area[k] > 40, tag + 'バイオームが足りない ' + k + '（' + area[k] + 'マス）');
  assert(area[ZONE.meadow] > grass * .3, tag + '草原がせまい');
  for (let i = 0; i < zone.length; i++) assert(!zone[i] || (tile[i] && !biome[i]), tag + '海や四地域にバイオームの番号');

  // 目印と見つけ物：絵（props）と当たり（blocks）が1組。こわせる物（natural）には入れない。
  const fixed = m.props.filter(p => p.k === 'big' || p.k === 'find');
  for (const p of fixed) {
    assert(m.blocks.some(b => b.x === p.x && b.y === p.y), tag + '目印に当たりがない');
    assert(p.chip == null, tag + '目印がこわせる物になっている');
    assert(tile[p.x + p.y * W] === TILE.land, tag + '目印が陸の上にない');
  }
  assert.equal(m.marks.length, fixed.filter(p => p.k === 'big').length, tag + '目印の一覧がずれている');
  marks += m.marks.length; finds += fixed.length - m.marks.length;
  assert(m.marks.length >= 2, tag + '大きな目印が少ない（' + m.marks.length + '）');

  // かたまり：ちがうかたまりの木や岩は、間に2マスあける（敵も味方も通れる）。
  const members = m.props.filter(p => p.clump);
  const cell = new Map(members.map(p => [Math.round(p.x) + Math.round(p.y) * W, p.clump]));
  for (const [k, id] of cell) for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) {
    const other = cell.get(k + u + v * W);
    assert(!other || other === id || Math.abs(k % W + u - k % W) > 2, tag + 'かたまりの間がつまっている');
  }
  clumps += new Set(cell.values()).size;
  most = Math.max(most, m.natural.length);
  assert(m.natural.length <= 270, tag + 'こわせる物が多すぎる（便りが大きくなる）' + m.natural.length);

  // つながり：出発地点から、木・岩・目印をよけて歩ける所へ行ける（敵の道さがしと同じ決まり＝半径+0.4・たてよこ）。
  // 岬の倒木の列（こわして通る物）は数えない＝ biomes.js の openUp と同じ見方。
  const open = Uint8Array.from(tile, Boolean), by = new Map();
  for (const b of m.blocks) {
    const r = b.r + .4;
    for (let y = Math.max(0, Math.ceil(b.y - r)); y <= Math.min(H - 1, b.y + r); y++)
      for (let x = Math.max(0, Math.ceil(b.x - r)); x <= Math.min(W - 1, b.x + r); x++)
        if ((x - b.x) ** 2 + (y - b.y) ** 2 < r * r) { open[y * W + x] = 0; by.set(y * W + x, b); }
  }
  const seen = new Uint8Array(W * H), todo = [Math.round(m.spawn.x) + Math.round(m.spawn.y) * W];
  seen[todo[0]] = 1;
  while (todo.length) {
    const k = todo.pop(), x = k % W;
    for (const d of [1, -1, W, -W]) {
      const j = k + d;
      if (j < 0 || j >= W * H || seen[j] || !open[j] || (d === 1 && x === W - 1) || (d === -1 && !x)) continue;
      seen[j] = 1; todo.push(j);
    }
  }
  // とじこめられた草地（3マス以上）のふちに、林や岩場の木・岩があってはいけない（あれば openUp がどかしているはず）。
  // 採取場のまん中・かたまりの中の1〜2マスのすき間・水車小屋のうらは、もとからある（だれも入らない）。
  for (let i = 0; i < open.length; i++) {
    if (!open[i] || seen[i] || tile[i] !== TILE.land) continue;
    const pool = [i], cells = []; seen[i] = 2;
    while (pool.length) {
      const k = pool.pop(); cells.push(k);
      for (const d of [1, -1, W, -W]) { const j = k + d; if (j >= 0 && j < W * H && open[j] && !seen[j] && tile[j] === TILE.land) { seen[j] = 2; pool.push(j); } }
    }
    pockets += cells.length;
    if (cells.length < 3) continue;
    for (const k of cells) for (const d of [1, -1, W, -W]) {
      const b = by.get(k + d);
      assert(!b || b.chip == null, tag + '林や岩場が草地をとじこめている（' + cells.length + 'マス・' + (i % W) + ',' + Math.floor(i / W) + '）');
    }
  }
  for (const p of fixed) {
    let near = false;
    for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if (seen[p.x + u + (p.y + v) * W] === 1) near = true;
    assert(near, tag + '目印のそばへ行けない');
  }
}
assert(marks / SEEDS > 3, '大きな目印が少ない（平均 ' + (marks / SEEDS).toFixed(2) + '）');
console.log('BIOME OK', SEEDS, '島・目印', (marks / SEEDS).toFixed(1), '・見つけ物', (finds / SEEDS).toFixed(1), '・かたまり', (clumps / SEEDS).toFixed(1), '・こわせる物 最大', most, '・行けないマス 合計', pockets);
