// オペレーターの ただ1つのボタン「ネジの自動採掘」の、次の1件（工場 → ベルト → 強化）を決める。
// 共有している設備と産地だけを見る。通常兵の位置や数は参照しない。
import {priceText} from './materials.js';

// 一手ごとに価格と場所を確定。畑の近くの塔が工場の代わりに強化されるのを防ぐ。
export function production(sim){
  const {s,resNodes,industry:I}=sim,r=s.run;
  // 採取が済んでいない産地を優先。枯れた工場はLv.5で端材の再生産に戻せる。
  const first=r.stock[0]>=r.stock[1]?0:1;
  let next,priority=Infinity;
  for(const i of [first,1-first]){
    const p=resNodes[i],f=s.trip.rigs.find(o=>o.node===i);
    const belt=r.belts.includes(i);
    const id=!f?5:!belt?13:1;
    if(id===1&&(f.level===5||I.target(p)!==f))continue;
    const weight=id===5?0:id===13?1:1+f.level;
    if(weight>=priority)continue;
    const price=I.cost(id,p);
    next={x:p.x,y:p.y,id,node:i,name:id===5?'ネジ工場':id===13?'ベルト':'工場 Lv.'+(f.level+1),cost:priceText(price),price};
    priority=weight;
  }
  return next;
}
