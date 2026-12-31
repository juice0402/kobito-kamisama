// 見やすさの決まり（しょーくん 12/30）：黄色は自分（パイロット）だけの色。敵の模型に黄色を使わない。
// node tools/check.mjs から呼ぶ。敵の模型を足す・色を変えるときに、ここで気づけるようにする。
import assert from 'node:assert/strict';
import {Shape} from '../game/figure/shape.js';
import {soldier,runner,leader,wild} from '../game/figure/toys.js';
import {helmet} from '../game/figure/blocks.js';
import {landmark,toys} from '../game/figure/scenery.js';
import {grove} from '../game/figure/field.js';
import {thicket} from '../game/figure/gardens.js';
import {catalog} from '../game/figure/wilds.js';

const srgb=v=>v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055;
// 頂点の色から「あざやかな黄色」の面の割合を出す（色相 38〜66度・あざやかさ 45%より上・明るい）。
function yellow(s){
  let n=0;
  for(let i=0;i<s.col.length;i+=3){
    const [r,g,b]=[s.col[i],s.col[i+1],s.col[i+2]].map(v=>Math.min(1,srgb(v)));
    const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;
    if(!d||max<.6||d/max<.45)continue;
    const hue=60*(max===r?((g-b)/d+6)%6:max===g?(b-r)/d+2:(r-g)/d+4);
    if(hue>=38&&hue<=66)n++;
  }
  return n/(s.col.length/3);
}
const make=build=>{const s=new Shape();build(s);return s;};
const foes=[
  ...['soldier','guard','medic'].map(k=>['兵隊 '+k,s=>soldier(s,k)]),
  ...['mouse','mole','spring','bomb','dog'].map(k=>['走る敵 '+k,s=>runner(s,k)]),
  ...[4,5,6,7,8,9,10,11,12,13].map(k=>['中隊長 '+k,s=>leader(s,k)])
];
for(const [name,build] of foes)assert(yellow(make(build))<.004,name+' に黄色が入っている（黄色は自分だけの色）');
// 点検そのものの確かめ：パイロットのヘルメットは黄色として数えられる。
assert(yellow(make(s=>helmet(s,0)))>.3,'黄色を数えられていない');
// 敵のネズミだけに、向きを変えても残る赤い鉢巻き。野生の模型には流用しない。
const mouse=make(s=>wild(s,0)),hostile=make(s=>runner(s,'mouse'));
assert(hostile.triangles>mouse.triangles);
const reds=s=>s.col.filter((v,j)=>j%3===0&&v>.55&&s.col[j+1]<.08&&s.col[j+2]<.12).length;
assert(reds(hostile)>reds(mouse));
// フィールドの決まり（しょーくん 12/31「敵とフィールドの区別がつきにくい」）：
// 飾り（木・岩・目印・見つけ物・下草・おもちゃ）に、敵の赤（あざやかな赤）を使わない。黄色も広い面では使わない。
// 資源（ネジ・歯車）と、その場所の金色は「さわれる物」なので数えない。
function tones(s){
  let red=0,gold=0;const n=s.col.length/3;
  if(!n)return [0,0];
  for(let i=0;i<s.col.length;i+=3){
    const [r,g,b]=[s.col[i],s.col[i+1],s.col[i+2]].map(v=>Math.min(1,srgb(v)));
    const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;
    if(!d)continue;
    const hue=60*(max===r?((g-b)/d+6)%6:max===g?(b-r)/d+2:(r-g)/d+4),sat=d/max;
    if((hue>=345||hue<=12)&&sat>=.6&&max>=.62)red++;
    if(hue>=38&&hue<=66&&sat>.45&&max>=.6)gold++;
  }
  return [red/n,gold/n];
}
const kinds=['tree','pine','palm','pillar','lamp','spire','icicle','rock','snowrock','ember','rubble','bush'];
const field=[
  ...Object.keys(toys).map(k=>['おもちゃ '+k,s=>landmark(s,k)]),
  ...kinds.map(k=>['木・岩 '+k,s=>grove(s,k)]),...kinds.map(k=>['茂み '+k,s=>thicket(s,k)]),
  ...catalog()
];
for(const [name,build] of field){
  const [r,y]=tones(make(build));
  assert(r<.01,name+' に敵の赤が入っている（'+(r*100).toFixed(1)+'%・フィールドの飾りは落ちついた色で）');
  assert(y<.12||name.startsWith('採取場'),name+' に黄色が多い（'+(y*100).toFixed(1)+'%・黄色は自分の色）');
}
// 点検そのものの確かめ：敵の兵隊は「赤」として数えられる。
assert(tones(make(s=>soldier(s,'soldier')))[0]>.05,'敵の赤を数えられていない');
console.log('LOOK OK',foes.length,'enemy models without yellow /',field.length,'field models without enemy red');
