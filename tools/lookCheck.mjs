// 見やすさの決まり（しょーくん 12/30）：黄色は自分（パイロット）だけの色。敵の模型に黄色を使わない。
// node tools/check.mjs から呼ぶ。敵の模型を足す・色を変えるときに、ここで気づけるようにする。
import assert from 'node:assert/strict';
import {Shape} from '../game/figure/shape.js';
import {soldier,runner,leader,wild} from '../game/figure/toys.js';
import {helmet} from '../game/figure/blocks.js';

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
console.log('LOOK OK',foes.length,'enemy models without yellow');
