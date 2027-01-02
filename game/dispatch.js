// オペレーターの「生産」のページ：基本資源（つみき・ネジ）の産地ごとに、次の1件（工場 → ベルト → 強化）を決める。
// 共有している設備と産地だけを見る。通常兵の位置や数は参照しない。貴重資源（歯車・ビー玉）の産地は自動化できない。
import {priceText,RES_NAME} from './materials.js';

const BASIC=['wood','iron'];
// 産地 node（resNodes の番号）の次の1件。価格と場所も確定する。もう無いとき（Lv.5・そばの別の設備が先に強化される）は null。
export function step(sim,node){
  const {s,resNodes,industry:I}=sim,p=resNodes[node],f=s.trip.rigs.find(o=>o.node===node);
  const id=!f?5:!s.run.belts.includes(node)?13:1;
  if(id===1&&(f.level===5||I.target(p)!==f))return null;
  const price=I.cost(id,p),res=BASIC.indexOf(p.res);
  return {x:p.x,y:p.y,id,node,res,level:f?.level||0,price,cost:priceText(price),
    name:id===5?RES_NAME[res]+'工場':id===13?RES_NAME[res]+'のベルト':RES_NAME[res]+'工場 Lv.'+(f.level+1)};
}
// 生産のページの2件（つみき・ネジの順。産地の左右は島ごとに変わる）。産地がない島では null。
export const lines=sim=>BASIC.map(k=>{
  const node=sim.resNodes.findIndex(n=>n.res===k);
  return node<0?null:{node,next:step(sim,node),rig:sim.s.trip.rigs.find(o=>o.node===node)};
});
// 自動の相棒と点検用：2つの産地を通した「次の1件」（工場 → ベルト → Lv の低いほうから。のこりの多い産地を先に）。
export function production(sim){
  const r=sim.s.run,first=r.stock[0]>=r.stock[1]?0:1;
  let next,priority=Infinity;
  for(const i of [first,1-first]){
    const q=step(sim,i);
    if(!q)continue;
    const weight=q.id===5?0:q.id===13?1:1+q.level;
    if(weight<priority){next=q;priority=weight;}
  }
  return next;
}
