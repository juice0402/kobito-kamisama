// 地図（mapgen.js のデータ）を 箱にして 置く。動かない物は 1回で まとめて 描く（core.js の batch）
import { T, batch } from '../engine/core.js';
import { TILE, BIOME, hash, noise } from './mapgen.js';

// 地面の色（2色を まぜて ならべる）
const GROUND = {
  [BIOME.grass]: [0x7cc152, 0x75bb4c],
  [BIOME.lava]: [0x4b3441, 0x3f2b38],
  [BIOME.ice]: [0xeaf2fb, 0xdbe7f5],
  [BIOME.jungle]: [0x2f9a62, 0x298c58],
  [BIOME.ruins]: [0x9b80ca, 0x8c71bc],
};
const ROAD = { [BIOME.grass]: [0xe4d5ad, 0xdbcba1], [BIOME.lava]: [0x9c8f8a, 0x90837e], [BIOME.ice]: [0xcfd8e2, 0xc4ced9], [BIOME.jungle]: [0xd9cc9f, 0xcfc193], [BIOME.ruins]: [0xcdc3dd, 0xc1b6d3] };
const PLAZA = [0xdad4c6, 0xcdc6b7], SITE_BOSS = [0xa3a9b4, 0x979daa], SITE_RES = [0xcbb98d, 0xc0ad80], CLIFF = 0x878d98, LAVA = 0xff7a1f;

// 置く物の形：[幅, 高さ, 奥行き, 横, 下からの高さ, 奥, 色] を ならべる（大きさ 1 の とき）
const SHAPES = {
  tree: [[.38,.21,.44,.29,.83,.23,0x68ba43],[.32,.16,.32,-.1,1.5,0,0x8edb52],[.22, .5, .22, 0, 0, 0, 0x8a5a33], [.95, .4, .95, 0, .45, 0, 0x3f9a3c], [.72, .38, .72, 0, .82, 0, 0x4aa845], [.44, .34, .44, 0, 1.17, 0, 0x57b54e]],
  restree: [[.35,.16,.35,0,1.9,0,0x79c853],[.3, .7, .3, 0, 0, 0, 0x7a4c2a], [1.2, .5, 1.2, 0, .6, 0, 0x2f8436], [.9, .46, .9, 0, 1.06, 0, 0x389140], [.56, .42, .56, 0, 1.48, 0, 0x449e49]],
  pine: [[.2, .45, .2, 0, 0, 0, 0x7a5233], [.9, .36, .9, 0, .4, 0, 0x2f7d4a], [.92, .08, .92, 0, .76, 0, 0xffffff], [.64, .34, .64, 0, .84, 0, 0x358653], [.66, .08, .66, 0, 1.18, 0, 0xffffff], [.36, .3, .36, 0, 1.26, 0, 0xffffff]],
  palm: [[.18, 1.15, .18, 0, 0, 0, 0xa9814f], [1.2, .1, .3, 0, 1.15, 0, 0x3fae55], [.3, .1, 1.2, 0, 1.2, 0, 0x35a04c], [.5, .14, .5, 0, 1.24, 0, 0x4bbb60]],
  bush: [[.62, .36, .62, 0, 0, 0, 0x3a9440], [.36, .22, .36, .1, .34, -.06, 0x48a54c]],
  rock: [[.74, .5, .62, 0, 0, 0, 0x9a9ea8], [.42, .34, .4, .34, 0, .22, 0x8a8e99], [.3, .2, .3, -.1, .5, 0, 0xa8acb6]],
  snowrock: [[.74, .46, .62, 0, 0, 0, 0xa9b6c8], [.76, .1, .64, 0, .46, 0, 0xffffff], [.4, .3, .4, .36, 0, .2, 0x97a6ba]],
  icicle: [[.34, 1, .34, 0, 0, 0, 0x8fd4ff], [.24, .6, .24, .28, 0, .12, 0x6cc2f5], [.2, .4, .2, -.24, 0, -.1, 0xb4e4ff]],
  spire: [[.56, .9, .56, 0, 0, 0, 0x3a2a35], [.34, .5, .34, 0, .9, 0, 0x4a3644], [.3, .4, .3, .34, 0, .2, 0x33242f]],
  ember: [[.6, .36, .56, 0, 0, 0, 0x3a2a35], [.2, .12, .2, 0, .36, 0, 0xff8a2a]],
  pillar: [[.44, 1.3, .44, 0, 0, 0, 0x7a62a8], [.6, .16, .6, 0, 1.3, 0, 0x8d76b8], [.6, .14, .6, 0, 0, 0, 0x6b5596]],
  rubble: [[.5, .3, .44, 0, 0, 0, 0x6f5a98], [.3, .22, .3, .3, 0, .18, 0x7d68a6]],
  lamp: [[.14, .8, .14, 0, 0, 0, 0x5d4a82], [.26, .24, .26, 0, .8, 0, 0xffd75a], [.34, .06, .34, 0, 1.04, 0, 0x5d4a82]],
  tuft: [[.1, .22, .1, 0, 0, 0, 0x5aa83e], [.1, .16, .1, .14, 0, .06, 0x64b446]],
  ore: [[.34,.25,.21,.13,.5,-.09,0],[.18,.16,.18,.23,.75,-.1,0],[.8, .5, .7, 0, 0, 0, 0x7d838f], [.46, .36, .44, .3, 0, .24, 0x6f7581], [.16, .14, .16, -.2, .5, .1, 0], [.14, .12, .14, .2, .36, .3, 0], [.14, .14, .14, 0, .3, .36, 0]],
  gem: [[.7, .2, .6, 0, 0, 0, 0x7d838f], [.3, .9, .3, 0, .2, 0, 0x58d6ff], [.22, .56, .22, .26, .2, .1, 0x35b8f0], [.2, .4, .2, -.24, .2, -.06, 0x9be8ff]],
  core: [[1.9, .22, 1.9, 0, 0, 0, 0x7f8794], [1.4, .2, 1.4, 0, .22, 0, 0x9299a6], [.22, .34, .22, .86, .1, .86, 0xf2c744], [.22, .34, .22, -.86, .1, .86, 0xf2c744], [.22, .34, .22, .86, .1, -.86, 0xf2c744], [.22, .34, .22, -.86, .1, -.86, 0xf2c744]],
  home: [
    [4,.16,3.1,0,.05,0,0x533b34], [4.3,.14,3.4,0,1.38,0,0x723924],
    [1.6,.16,.6,0,1.24,1.66,0xe96b32], [1.25,.17,.42,0,0,1.73,0xbf9364],
    [.16,1.4,.16,1.8,0,1.5,0xd2a16c], [.16,1.4,.16,-1.8,0,1.5,0xd2a16c],
    [.16,.16,.16,.33,.6,1.53,0x593522], [1.4,.16,3.3,0,2.48,0,0xffbc52],
    [3.8, 1.5, 2.9, 0, 0, 0, 0x975332], [4.2, .34, 3.3, 0, 1.5, 0, 0xf08a2b], [3.4, .34, 3.3, 0, 1.84, 0, 0xf59a3a], [2.4, .3, 3.3, 0, 2.18, 0, 0xf7a94b],
    [1.1, 1.1, .12, 0, 0, 1.46, 0xffd24a], [.44, .4, .1, -1.3, .7, 1.46, 0xffe27a], [.44, .4, .1, 1.3, .7, 1.46, 0xffe27a],
    [.5, 1.5, .5, -.8, 2.1, -.5, 0x8a8f99], [.54, .2, .54, -.8, 3, -.5, 0xd8553a], [.5, 1.3, .5, .6, 2.1, -.7, 0x8a8f99], [.54, .2, .54, .6, 2.8, -.7, 0xd8553a],
    [.5, .4, .5, -.7, 3.9, -.5, 0xffffff], [.36, .3, .36, -.5, 4.4, -.6, 0xffffff], [.44, .36, .44, .7, 3.6, -.7, 0xffffff],
    [.6, .6, .6, -2.4, 0, 1, 0xc79a54], [.5, .5, .5, -2.2, 0, 1.7, 0xb98a45], [.56, .3, .4, 2.4, 0, 1.1, 0xb9c0cc], [.56, .3, .4, 2.5, .3, 1.2, 0xa9b0bc],
  ],
};
const FLOWER = [0xffffff, 0xff9ec4, 0xffd75a, 0xc79aff];
const SPECK = { iron: 0xe3e9f1, gold: 0xffcf3a };

// map → 3D。返す：{ group, toWorld(x,y), tileAt(X,Z), dispose() }
export function buildWorld(scene, map) {
  const { W, H, tile, biome, seed } = map, group = new T.Group(), list = [];
  const wx = x => x - (W - 1) / 2, wz = y => y - (H - 1) / 2;
  const sea = (x, y) => x < 0 || y < 0 || x >= W || y >= H || !tile[y * W + x];

  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, t = tile[i]; if (!t) continue;
    const b = biome[i], k = (hash(seed + 21, x, y) > .5) ^ ((x + y) & 1) ? 1 : 0;
    let c;
    if (t === TILE.road) c = ROAD[b][k];
    else if (t === TILE.plaza) c = PLAZA[k];
    else if (t === TILE.site) c = (b ? SITE_BOSS : SITE_RES)[k];
    else c = b === BIOME.lava && Math.abs(noise(seed + 11, x * .33, y * .33) - .5) < .035 ? LAVA : GROUND[b][k];
    const low = t === TILE.road ? .05 : 0;
    list.push([1, .4, 1, wx(x), -.2 - low, wz(y), c]);
    if (sea(x - 1, y) || sea(x + 1, y) || sea(x, y - 1) || sea(x, y + 1)) list.push([1, .9, 1, wx(x), -.85, wz(y), CLIFF]);
  }

  for (const p of map.props) {
    const s = p.k === 'home' || p.k === 'core' ? 1 : .85 + p.v * .4, X = wx(p.x), Z = wz(p.y);
    if (p.k === 'flower') { list.push([.06, .2, .06, X, .1, Z, 0x4f9a3a], [.16, .12, .16, X, .26, Z, FLOWER[Math.floor(p.v * 4) % 4]]); continue; }
    for (const q of SHAPES[p.k]) list.push([q[0] * s, q[1] * s, q[2] * s, X + q[3] * s, (q[4] + q[1] / 2) * s, Z + q[5] * s, q[6] || SPECK[p.res] || 0xe3e9f1]);
  }

  const mesh = batch(list, group); scene.add(group);
  return {
    group, boxes: list.length,
    toWorld: (x, y) => [wx(x), wz(y)],
    toTile: (X, Z) => [X + (W - 1) / 2, Z + (H - 1) / 2],
    dispose() { scene.remove(group); mesh.dispose(); },
  };
}
