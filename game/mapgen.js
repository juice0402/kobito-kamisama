import {rnd32} from './random.js';
import {districts} from './landscape.js';
import {scenery} from './fieldLife.js';
import {headlands} from './headland.js';
import {island} from './island.js';
import {TUNE} from './data/tune.js';
import {trail} from './trails.js';
import {firstPaths,reserved} from './routePlan.js';
import {zoning,plant,finishZones,openUp} from './biomes.js';
// 地図を作る計算だけ（three を使わない・同じタネからは必ず同じ地図＝2人の画面でそろう）
// 形：まん中にホーム。道は8本＝四隅（ボス）・左右（一般資源）・上下（貴重資源）
export const TILE = { sea: 0, land: 1, road: 2, plaza: 3, site: 4 };
export const BIOME = { grass: 0, lava: 1, ice: 2, jungle: 3, ruins: 4 };
export const BOSS_BIOMES = ['lava', 'ice', 'jungle', 'ruins'];
export const COMMON = ['wood', 'iron'];      // 左右：基本資源（つみき・ネジ。オペレーターが工場で自動採掘できる）
export const RARE = ['gold', 'crystal'];     // 上下：貴重資源（歯車・ビー玉。手で掘るだけ）
// 最初に襲撃が来る道（raids.js の firstRoads と同じ乱数・ふつうの出撃のとき）。道 0・2 は左がわ、1・3 は右がわ。
export function firstLane(seed) {
  const random = rnd32(seed ^ 0xb04d5eed), route = [0, 1, 2, 3];
  for (let i = 3; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [route[i], route[j]] = [route[j], route[i]]; }
  return route[0];
}

export {rnd32};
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
  const W = (o.W || TUNE.mapW) | 0, H = (o.H || TUNE.mapH) | 0;
  const rw = o.roadWidth ?? TUNE.roadWidth, bend = o.roadBend ?? TUNE.roadBend, dens = o.density ?? TUNE.density;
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
  // 開幕の案内が向かう産地（最初に襲撃が来る道のがわ）は ネジにする＝最初の納品で 攻撃塔（ネジ2）を置ける。つみきは反対がわ。
  if (cm[firstLane(seed) % 2] !== 'iron') cm.reverse();
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy], i) => nodes.push({
    id: 'boss' + i, kind: 'boss', biome: bb[i], dir: [sx, sy], rad: 4.6,
    x: cx + sx * W / 2 * .68 + jit(1.2), y: cy + sy * H / 2 * .76 + jit(1.5),
  }));
  [-1, 1].forEach((sx, i) => nodes.push({ id: 'common' + i, kind: 'common', res: cm[i], dir: [sx, 0], rad: 3.4, x: cx + sx * W / 2 * .74 + jit(.8), y: cy + jit(H * .06) }));
  [-1, 1].forEach((sy, i) => nodes.push({ id: 'rare' + i, kind: 'rare', res: ra[i], dir: [0, sy], rad: 3.4, x: cx + jit(W * .07), y: cy + sy * H / 2 * .82 + jit(1) }));

  // マスの中心を基準に終点をそろえる。海岸からの距離は保つ。
  for(const n of nodes.slice(1)){
    n.x=cx+Math.round(n.x-cx);
    n.y=cy+Math.round(n.y-cy);
  }

  // 陸（角の丸い四角・ふちは でこぼこ）
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (x - cx) / (W / 2), dy = (y - cy) / (H / 2), e = .93 + (noise(seed, x * .16, y * .16) - .5) * .14;
    if (dx ** 4 + dy ** 4 < e ** 4) tile[idx(x, y)] = TILE.land;
  }
  const land = i => { if (!tile[i]) tile[i] = TILE.land; };
  for (const n of nodes) disk(n.x, n.y, n.rad + 1.6, land);

  // 敵・運搬・設置・描画で同じ中心線を使う。直線の間も塗り、斜めに穴を空けない。
  const roads = nodes.slice(1).map(n => {
    const pts=trail(home,n,bend,r);
    for(let i=1;i<pts.length;i++){
      const [x,y]=pts[i-1],[u,v]=pts[i];
      for(let j=0;j<=4;j++){
        const px=x+(u-x)*j/4,py=y+(v-y)*j/4;
        disk(px,py,rw+1.3,land);
        disk(px,py,rw,k=>{tile[k]=TILE.road;});
      }
    }
    return {to:n.id,pts};
  });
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
  // 木・岩は「林」「岩場」のかたまりで置く。まん中の草の島は、森・岩場・花畑の小さなバイオームに分ける（game/biomes.js）。
  const plain = (x, y) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (!inside(x + a, y + b) || tile[idx(x + a, y + b)] !== TILE.land) return false; return true; };
  const zones = zoning({seed,W,H,cx,cy,tile,biome,nodes}, {hash,noise,TILE});
  const stands=[...roads.slice(0,4).map(o=>o.pts[Math.max(0,o.pts.length-11)]),...[1,-1].flatMap(a=>[[cx+6.1*a,cy+3.1*a],[cx+8.2*a,cy-4.4*a]])];
  const {marks,trail:paths} = plant({seed,W,H,cx,cy,biome,nodes}, zones, {hash,noise,plain,density:dens,put,stands,
    free:(x,y,br)=>!reserved(tracks,x,y,br), habitat:(x,y,br)=>habitatBlocks.push({x,y,r:br})});

  const map={seed,W,H,cx,cy,tile,biome,nodes,roads,props,blocks,spawn,tracks,habitatBlocks,marks};
  island(map,rnd32(seed^0xc0973),TILE);
  // 旧ボスの箱があった中心も歩ける。地表の床扉に衝突判定は付けない。
  map.blocks=map.blocks.filter(b=>!bosses.some(n=>b.x===n.x&&b.y===n.y));
  headlands(map,TILE,BIOME,rnd32(seed^0x65c21));
  openUp(map,TILE);
  scenery(map);
  districts(map,TILE,BIOME,rnd32(seed^0x3677));
  finishZones(map,zones,{hash,TILE,trail:paths});
  // 目印と見つけ物は絵と当たりが1組。入江・岬・地域の建物づくりで絵が外されたら、当たりも外す（見えない壁を残さない）。
  const fixed=o=>o.k==='big'||o.k==='find',at=o=>o.x+W*o.y;
  const held=new Set(props.filter(fixed).map(at)),alive=new Set(map.props.filter(fixed).map(at));
  map.blocks=map.blocks.filter(o=>!held.has(at(o))||alive.has(at(o)));
  map.marks=marks.filter(o=>alive.has(at(o)));
  return map;
}

// 歩けるマスか
export const walkable = (map, x, y) => x >= 0 && y >= 0 && x < map.W && y < map.H && map.tile[y * map.W + x] !== TILE.sea;
