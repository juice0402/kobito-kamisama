// 点検（node だけで 動く）：地図の 計算・ファイルの 行数・文法
// 使い方：node tools/check.mjs   → さいごに「点検 OK」か、落ちた 行
import './trailsCheck.mjs';
import './lookCheck.mjs';
import './pressureCheck.mjs';
import './ringCheck.mjs';
import './biomeCheck.mjs';
import './harvestCheck.mjs';
import { TUNE } from '../game/data/tune.js';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { makeMap, walkable, TILE, BOSS_BIOMES, COMMON, RARE } from '../game/mapgen.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let bad = 0, n = 0;
const ok = (c, msg) => { n++; if (!c) { bad++; console.log('NG  ' + msg); } };

// 1. 地図：同じ タネ → 同じ 地図・ちがう タネ → ちがう 地図
const sum = m => { let h = 0; for (const v of m.tile) h = (h * 31 + v) | 0; for (const v of m.biome) h = (h * 31 + v) | 0; return h + JSON.stringify([m.nodes, m.roads, m.props.length, m.blocks.length]); };
ok(sum(makeMap(7)) === sum(makeMap(7)), '同じ タネで 地図が そろわない');
ok(sum(makeMap(7)) !== sum(makeMap(8)), 'タネを 変えても 地図が 同じ');

// 2. 形：道は 8本（四隅＝ボス・左右＝一般・上下＝貴重）。ホームから 歩いて 全部に 行ける
for (const [W, H] of [[TUNE.mapW, TUNE.mapH], [48, 80], [36, 56], [64, 110]]) for (let seed = 1; seed <= 40; seed++) {
  const m = makeMap(seed, { W, H }), tag = `タネ${seed} ${W}x${H}：`, by = k => m.nodes.filter(x => x.kind === k);
  ok(m.roads.length === 8 && m.nodes.length === 9, tag + '道が 8本で ない');
  ok(by('boss').map(x => x.biome).sort().join() === BOSS_BIOMES.slice().sort().join(), tag + '四隅の 地域が そろって いない');
  ok(by('common').map(x => x.res).sort().join() === COMMON.slice().sort().join(), tag + '左右の 一般資源');
  ok(by('rare').map(x => x.res).sort().join() === RARE.slice().sort().join(), tag + '上下の 貴重資源');
  ok(by('boss').every(b => Math.abs(b.x - m.cx) > W * .2 && Math.abs(b.y - m.cy) > H * .2), tag + 'ボスが 四隅に ない');
  ok(by('common').every(b => Math.abs(b.x - m.cx) > W * .25 && Math.abs(b.y - m.cy) < H * .1), tag + '一般資源が 左右に ない');
  ok(by('rare').every(b => Math.abs(b.y - m.cy) > H * .3 && Math.abs(b.x - m.cx) < W * .1), tag + '貴重資源が 上下に ない');
  // 歩いて 行ける（物の 丸に ふさがれた マスは 通らない）
  const blocked = (x, y) => m.blocks.some(b => Math.hypot(x - b.x, y - b.y) < b.r + .3);
  const sx = Math.round(m.spawn.x), sy = Math.round(m.spawn.y), seen = new Set([sy * W + sx]), q = [[sx, sy]];
  ok(walkable(m, sx, sy) && !blocked(sx, sy), tag + 'はじめの 場所に 立てない');
  for (let i = 0; i < q.length; i++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = q[i][0] + a, y = q[i][1] + b, k = y * W + x;
    if (seen.has(k) || !walkable(m, x, y) || blocked(x, y)) continue; seen.add(k); q.push([x, y]);
  }
  for (const nd of m.nodes) if (nd.kind !== 'home') {
    let near = false;   // 行き先の ひろばの どこかに 着ける
    for (let y = Math.floor(nd.y - nd.rad); y <= nd.y + nd.rad && !near; y++) for (let x = Math.floor(nd.x - nd.rad); x <= nd.x + nd.rad; x++) if (seen.has(y * W + x) && m.tile[y * W + x] === TILE.site) { near = true; break; }
    ok(near, tag + nd.id + ' に 歩いて 行けない');
  }
  for (const r of m.roads) ok(r.pts.every(([x, y]) => walkable(m, Math.round(x), Math.round(y))), tag + r.to + ' の 道が 海に 出ている');
  ok(m.props.every(p => walkable(m, Math.round(p.x), Math.round(p.y))), tag + '物が 海に ある');
}

// 3. ファイル：400行まで・文法（engine/ と assets/ は 写した 物なので 行数は 見ない）
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
for (const f of [...walk(join(ROOT, 'game')), ...walk(join(ROOT, 'tools'))].filter(f => /\.(m?js|css|py)$/.test(f) && !/[\\/]out[\\/]/.test(f))) {
  const lines = readFileSync(f, 'utf8').split('\n').length;
  ok(lines <= 400, f.replace(ROOT, '') + ' が ' + lines + '行（400行まで）');
}
for (const f of [...walk(join(ROOT, 'game')), ...walk(join(ROOT, 'engine'))].filter(f => /\.m?js$/.test(f))) {
  try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); ok(true); } catch (e) { ok(false, f.replace(ROOT, '') + ' の 文法：' + String(e.stderr).split('\n').slice(0, 3).join(' ')); }
}

console.log(bad ? `点検 NG：${bad}こ（${n}こ中）` : `点検 OK（${n}こ）`);
process.exit(bad ? 1 : 0);
