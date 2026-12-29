// 動く物の形（こびと＝ペンギン・仲間のビーバーとカメ・コアの結晶・神さまのピン）。絵はコードだけ
import { T, bx } from '../engine/core.js';

const NAVY = 0x2a3148, WHITE = 0xffffff, ORANGE = 0xf5a623, HELMET = 0xf7c531;

// こびと（ペンギン）。+z が 前
export function makePenguin(parent) {
  const g = new T.Group(), body = new T.Group(); g.add(body);
  bx(body, .5, .55, .45, 0, .42, 0, NAVY, null, true); bx(body, .34, .4, .06, 0, .38, .23, WHITE);
  bx(body, .44, .34, .4, 0, .84, 0, NAVY, null, true); bx(body, .38, .26, .08, 0, .82, .22, WHITE);
  bx(body, .067, .08, .04, -.095, .865, .275, 0x1a1a22); bx(body, .067, .08, .04, .095, .865, .275, 0x1a1a22);
  bx(body, .145, .082, .13, 0, .79, .32, ORANGE);
  bx(body, .5, .12, .46, 0, 1.03, 0, HELMET, null, true); bx(body, .5, .05, .12, 0, .98, .26, HELMET);
  bx(body, .36, .34, .14, 0, .46, -.29, 0xe07b2a);
  // 帽子のリブとヘッドライト、リュックのふたと留め具
  bx(body,.36,.07,.38,0,1.12,0,0xffd550);
  bx(body,.09,.04,.42,0,1.17,0,0xffe397);
  bx(body,.16,.14,.06,0,1.07,.25,0x65492c);
  bx(body,.1,.09,.05,0,1.07,.3,0xfff6bc);
  bx(body,.4,.1,.19,0,.6,-.3,0xb95026);
  bx(body,.1,.09,.04,0,.54,-.41,HELMET);
  // 赤いスカーフと肩紐。後ろからもこびとを見失わないように。
  bx(body,.54,.085,.51,0,.65,0,0xf44725);
  bx(body,.13,.22,.07,-.16,.55,.25,0xde3427);
  for (const side of [-1,1]) bx(body,.07,.27,.05,.21*side,.41,.226,0xb86427);
  // 帽子のラインは職種ごとに切り替える。共用の材質を塗り直さない。
  const stripes=[0xffce38,0x25e4ff,0xff567d,0x38d27e,0xff943b,0xc3a1fe,0xff4353,0x6a85ad,0xd0ffa9].map(color=>bx(body,.17,.065,.46,0,1.18,0,color));
  g.userData.hero=i=>stripes.forEach((stripe,k)=>{stripe.visible=i===k;});
  g.userData.hero(0);
  const wl = bx(body, .08, .36, .26, -.29, .44, 0, NAVY), wr = bx(body, .08, .36, .26, .29, .44, 0, NAVY);
  const fl = bx(g, .16, .07, .22, -.12, .035, .06, ORANGE), fr = bx(g, .16, .07, .22, .12, .035, .06, ORANGE);
  parent.add(g);
  // t：時間 m：歩いているか（0〜1）
  g.userData.pose = (t, m) => {
    const s = Math.sin(t * 13) * m;
    body.position.y = Math.abs(s) * .06; body.rotation.z = s * .09;
    fl.position.z = .06 + s * .12; fr.position.z = .06 - s * .12;
    wl.rotation.x = s * .5; wr.rotation.x = -s * .5;
  };
  return g;
}

// 仲間：ビーバー（運ぶ係）
export function makeBeaver(parent) {
  const g = new T.Group(), B = 0x9a5f32, D = 0x6e4324;
  bx(g, .42, .34, .5, 0, .22, 0, B, null, true); bx(g, .36, .3, .3, 0, .46, .22, B, null, true);
  bx(g, .1, .1, .06, -.14, .64, .2, D); bx(g, .1, .1, .06, .14, .64, .2, D);
  bx(g, .05, .06, .03, -.09, .5, .38, 0x1a1a22); bx(g, .05, .06, .03, .09, .5, .38, 0x1a1a22);
  bx(g, .12, .1, .04, 0, .38, .38, WHITE); bx(g, .3, .06, .34, 0, .08, -.4, D);
  bx(g,.15,.075,.08,0,.46,.395,0x38231c);
  bx(g,.36,.065,.32,0,.55,-.08,0xdb923a);
  bx(g, .3, .14, .24, 0, .46, -.08, 0xb9c0cc);
  parent.add(g); return g;
}

// 仲間：カメ（砲台を 背負う）
export function makeTurtle(parent) {
  const g = new T.Group(), G = 0x6dbf3f, S = 0x9a6b3a, C = 0x2fb7c9;
  bx(g, .5, .16, .64, 0, .12, 0, G); bx(g, .48, .26, .52, 0, .32, 0, S, null, true); bx(g, .34, .1, .38, 0, .48, 0, 0xb5803f);
  bx(g, .24, .22, .24, 0, .26, .42, G, null, true); bx(g, .05, .06, .03, -.07, .3, .55, 0x1a1a22); bx(g, .05, .06, .03, .07, .3, .55, 0x1a1a22);
  bx(g,.53,.06,.55,0,.35,0,0xffbf47);
  bx(g,.19,.06,.07,0,.215,.545,0xffed95);
  bx(g, .24, .16, .24, 0, .6, -.02, C, null, true); bx(g, .08, .08, .32, -.06, .62, .2, 0x248e9c); bx(g, .08, .08, .32, .06, .62, .2, 0x248e9c);
  parent.add(g); return g;
}

// コアの結晶（ういて まわる）
export function makeCoreGem(parent, x, z) {
  const g = new T.Group(); g.position.set(x, 1.25, z);
  const a = bx(g, .5, .5, .5, 0, 0, 0, 0x45d4ff, { emissive: 0x1e8fd0, emissiveIntensity: .7, roughness: .3 }, true); a.rotation.set(Math.PI / 4, 0, Math.PI / 4);
  const b = bx(g, .28, .28, .28, 0, .42, 0, 0x9be8ff, { emissive: 0x1e8fd0, emissiveIntensity: .7, roughness: .3 }); b.rotation.set(Math.PI / 4, 0, Math.PI / 4);
  parent.add(g); return g;
}

// 神さまの ピン（行き先の 印）。2人の 画面で 同じ 所に 出す
export function makePin(parent) {
  const g = new T.Group(), Y = 0xffd21f, o = { emissive: 0xffb300, emissiveIntensity: .8, roughness: .4 };
  bx(g, .16, .7, .16, 0, .55, 0, Y, o); bx(g, .6, .6, .16, 0, 1.2, 0, Y, o); bx(g, .24, .24, .2, 0, 1.2, 0, 0xfff6c4, o);
  const ring = new T.Mesh(new T.PlaneGeometry(2.2, 2.2), new T.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: .45, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = .03; g.add(ring);
  g.userData.ring = ring; g.visible = false; parent.add(g); return g;
}

// 追加のオトモ。動きと色だけに頼らず、耳・鼻・翼や針で見分ける。
export function makePet(parent,id) {
  if(id===0)return makeBeaver(parent);
  if(id===1)return makeTurtle(parent);
  const g=new T.Group(),color=[0,0,0xbb7337,0xfff3df,0xffbd24,0x87c8eb,0xd28658,0xb56534][id];
  const b=(...args)=>bx(g,...args);
  b(.46,.35,.51,0,.27,0,color,null,true);
  b(.46,.32,.32,0,.46,.2,color,null,true);
  b(.19,.13,.12,0,.4,.37,0xffdbb0);
  for(const side of [-1,1]) {
    b(.06,.08,.04,.12*side,.51,.375,NAVY);
    b(.15,.1,.21,.13*side,.075,.06,NAVY);
    if(id===2)b(.13,.32,.2,.25*side,.48,.16,0x6f3828);
    if(id===3)b(.11,.36,.11,.13*side,.74,.17,color).rotation.z=-side*.18;
    if(id===4)b(.35,.065,.33,.28*side,.51,-.04,0xcaf7ff).rotation.z=side*.35;
    if(id===5)b(.26,.36,.1,.27*side,.48,.13,0x6299bf);
    if(id===7)b(.2,.22,.17,.25*side,.5,.19,0xffc48f);
    if(id===6)for(const z of [-.2,0,.2])b(.13,.25,.12,.15*side,.51,z,0x743e30).rotation.x=-.6;
  }
  if(id===4)b(.47,.36,.14,0,.27,-.09,NAVY);
  if(id===5)b(.12,.29,.14,0,.32,.46,color);
  else b(.085,.06,.05,0,.42,.44,NAVY);
  parent.add(g);return g;
}
