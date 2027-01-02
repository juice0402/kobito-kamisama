// 地形、巣、隊列の乱数は消費しない。見本・編成前・両端末とも同じ島の予報を読める。
import {rnd32} from './random.js';

export const climates=[
  ['花ふぶき','罠が弾けると、周りの兵も花びらで減速','ff94b5'],
  ['風車雲','木橋を走ると、渡ったあとも追い風','55dec4'],
  ['星くず','中隊長を倒すと、周りの兵に星が降る','cca4ff'],
  ['氷砂糖','採取で資源が出るたび、周りの敵が凍る','9ce5ff'],
  ['ソーダ雨','雨粒でタレットの故障が早く直る','62baff'],
  ['もみじ','木や岩を崩すと、次の罠が早く使える','ff9564']
];
const places=['入江','灯台','こみち','桟橋','広場','岬','遊園地','波止場','おか','浜辺','アトリエ','工房'];
export const cargo=[
  ['ロケット','3発で大物を狙う','e85749'],
  ['雪だるま','近くの敵を凍らせる','75cafa'],
  ['乾電池','近くの砲の連射を速める','ffc349'],
  ['扇風機','追い風に乗る。拠点では兵を吹き戻す','4acabe'],
  ['磁石','近くの兵を集める。拠点ではその場にくぎ付け','f74d76'],
  ['グローブ','突き飛ばす。ボスの大技も中断','eb6136'],
  ['貯金箱','手元ならコイン、拠点なら つみきとネジ','ff8b9a'],
  ['ゼンマイ','手元なら罠、拠点ならサポートを再使用','b789f7'],
  ['花火筒','地上の敵と障害物をまとめて爆破','de72b1'],
  ['ドリル','手元なら歯車、拠点ならネジと産地の残量を補充','ec9c3d'],
  ['救急車','砲の故障と妨害を繰り返し解除','50cca8'],
  ['ラッパ','近くの中隊長をひるませ、ボスに隙を作る','efab4c']
];

export const seedValue=value=>{
  const raw=String(value??'').trim().normalize('NFKC');
  return /^[0-9]{1,9}$/.test(raw)&&+raw>0?+raw:0;
};
export const todaySeed=(now=Date.now())=>+new Date(now+9*3600000).toISOString().slice(0,10).replaceAll('-','');
export function island(seed){
  const rand=rnd32(seed^0x43c3a8d7),kind=Math.floor(rand()*climates.length);
  const [sky,tip,color]=climates[kind];
  return {kind,tip,color,name:sky+'の'+places[Math.floor(rand()*places.length)]};
}
// 1巡6便。時刻・荷物・投下する向きは別々の乱数。取り逃しても次の便を変えない。
export const landing=1.8, pickup=18, flight=4, action=9, cycle=468;
export function timetable(seed,lap=0){
  const time=rnd32(seed^Math.imul(lap+7,0x1505b73));
  const deal=rnd32(seed^Math.imul(lap+11,0x36123a5));
  const heading=rnd32(seed^Math.imul(lap+1,0x5efa361));
  const stock=cargo.map((_,i)=>i),pick=()=>stock.splice(Math.floor(deal()*stock.length),1)[0];
  const slots=[];
  for(let j=0;j<6;j++){
    const at=cycle*lap+78*j+13+Math.floor(time()*(j?26:7));
    slots.push({id:lap*6+j+1,at,pair:[pick(),pick()],angle:(heading()-.5)*1.38});
  }
  // 初便には、最初の襲撃前でも使える品を必ず一つ載せる。
  const early=id=>[3,6,9].includes(id);
  if(!lap&&!slots[0].pair.some(early)){
    const slot=slots.find(w=>w.pair.some(early)),i=slot.pair.findIndex(early),j=Math.floor(deal()*2);
    [slot.pair[i],slots[0].pair[j]]=[slots[0].pair[j],slot.pair[i]];
  }
  return slots;
}
export const delivery=(seed,id)=>timetable(seed,Math.floor((id-1)/6))[(id-1)%6];
