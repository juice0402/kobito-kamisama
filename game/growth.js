import {gadgets} from './data/traps.js';
import {PET_SLOT,TRAP_SLOT} from './data/builds.js';

export const trapSpecial=gadgets.map(g=>g[2]),trapUltra=gadgets.map(g=>g[3]);
export const buddySpecial=['ネジを追加納品','二連射','二方向を警戒','交互設置で加速延長','二系統で蜜が破裂','集めて減速','追い針と罠の救援','三射ごとに追撃'];
export const buddyUltra=['ネジ倍増・高速運搬','三連射と貫通弾','群れに飛びつく','連続ダッシュ','特大の蜜爆弾','五体まとめて吸引','全力の二段針','全力連射と追撃'];
export const buddyGain=['荷物と速さ','威力','警戒範囲','移動速度','蜜の威力','吸い込み','針と巻き直し','連射速度'];
export const petRank=(s,id)=>{const i=s.run.pets.indexOf(id);return i===-1?-1:s.trip.ranks[PET_SLOT+i];};
export const trapRank=(s,t)=>{
  const i=s.run.traps.indexOf(t.kind);
  return i<0?0:s.trip.ranks[TRAP_SLOT+i];
};
