// 戦闘の強調は表示中の端末だけで行う。待機中の巣や遠くの進軍には反応しない。
export function inCombat(s,x=s.run.heroX,y=s.run.heroY){
  if(s.phase)return false;
  const near=(p,r)=>(p.x-x)**2+(p.y-y)**2<=r*r;
  if(s.trip.warning&&near(s.trip.warning,9))return true;
  // 巣への接近だけでも engaged は立つ。説明を読めるよう、攻撃が始まるまで待つ。
  if(s.farm.engaged){
    const attacked=e=>e.tell||e.hit>0||e.hp<e.max;
    for(const c of s.farm.camps)if(near(c,7)&&c.toys.some(attacked))return true;
    if(s.farm.big?.toys.some(attacked))return true;
  }
  for(const e of s.enemies)if(!e.dig&&near(e,e.kind===2?10:e.cap?8:6.5))return true;
  return s.shots.some(h=>near(h,6))||s.ev.some(e=>e.k==='wild'&&near(e,7));
}

// 敵の列が一旦切れてもすぐに色を戻さない。旋回や短い射撃の間隔で明滅させない。
export function combatFocus(){
  let current,hold=0,level=0;
  return (s,dt,sky)=>{
    const active=inCombat(s);
    if(s!==current){current=s;hold=0;level=+active;}
    hold=active?1.15:Math.max(0,hold-dt);
    level=hold?Math.min(1,level+dt/.48):Math.max(0,level-dt/1.12);
    return sky?0:level*level*(3-2*level);
  };
}

// 草木・道・背景の小物だけに使う。頂点色の輝度を保って赤と緑を控えめにする。
// 面・描画回数は追加しない。味方、資源、罠、射撃と予告の色は変更しない。
// calm：戦いの外でも いつも色を落ちつかせる量（木・岩・飾りの小物用。さわれる物は 0 のまま＝目立つ）。
export function sceneryMaterial(matte,calm=0,shared){
  const m=matte.clone();
  const focus=m.userData.focus=shared||{value:0};
  // 地形の頂点でだけ雲の影を混ぜる。xy は風で流れる位置、z は強さ。
  const breeze=m.userData.breeze={value:{x:0,y:0,z:0}};
  m.onBeforeCompile=shader=>{
    shader.uniforms.uBattleFocus=focus;
    shader.uniforms.uBreeze=breeze;
    shader.vertexShader='uniform vec3 uBreeze; uniform float uBattleFocus;\n'+shader.vertexShader.replace(
      '#include <color_vertex>',`#include <color_vertex>
      #ifndef USE_INSTANCING
      if (uBreeze.z > 0.) {
        vec2 q = position.xz - uBreeze.xy;
        vec3 folds = abs(fract(vec3(dot(q,vec2(.038,.019)),dot(q,vec2(-.023,.043)),dot(q,vec2(.057,-.014)))) - .5);
        float shade = smoothstep(.27,.65,dot(folds,vec3(.96,.74,.52)));
        vColor.rgb *= 1. + uBreeze.z * mix(vec3(.062,.032,.0),vec3(-.218,-.154,-.059),shade);
      }
      #endif
      float muted = dot(vColor.rgb, vec3(.2126,.7152,.0722));
      vColor.rgb = mix(vColor.rgb, vec3(muted)*vec3(.83,.87,.95), .27*uBattleFocus*(1.-CALM)+CALM);`.replaceAll('CALM',calm.toFixed(3)));
  };
  // 落ちつかせる量ごとに シェーダーを分ける。three.js は onBeforeCompile の「字」を鍵にするので、何もしないと
  // 量がちがう材料どうしが1つのシェーダーを共有して、先に描かれた材料の量になる（木と岩の色が試合ごとに変わっていた・1/1）。
  m.customProgramCacheKey=()=>'scenery'+calm.toFixed(3);
  return m;
}
