import {gadgets} from './traps.js';
// ID は配列の順。手札は自由設備6つ（＋いまは使わないスペシャル2つ）。つみき砲は全員が持つ。
export const HERO=[
 ['親方','妨害を短縮'],['配達員','足が速く荷物＋1'],['採掘師','採掘が速く基本資源＋1'],
 ['発明家','タレット＋1基'],['商人','撃破収入＋1'],['調教師','バディを3匹連れる'],
 ['爆弾魔','爆風と扇の範囲拡大'],['忍者','罠の待ち時間を短縮'],['科学者','時々もう一発'],['見張り番','トイベース周辺のタレットだけ射程＋2'],
 ['仕掛け師','罠の強さ＋45％']
];
export const GOD=[
 ['速攻タイプ','つみき砲と攻撃塔の連射が速い'],['回収タイプ','資源を多く納品'],['建築タイプ','有料建築が安い'],
 ['防衛タイプ','守護の再充填を加速'],['生産タイプ','工場が高速化'],['節約タイプ','時々強化で資源を節約'],
 ['連携タイプ','タレットとバディを強化'],['運送タイプ','移動と運搬を加速'],['広域タイプ','支援設備の効果範囲を拡大'],
 ['急行タイプ','設備の自動搬送を1.6倍速に']
];
export const GUN=[
 ['連射砲','マシンガンで連射','gun'],['大砲','範囲に爆発','cannon'],['テスラ','近くの敵に連鎖','bolt'],['冷凍砲','一時減速','gem'],
 ['火炎砲','前方の扇に連続攻撃','fire'],['バリスタ','一直線に貫通','arrow'],['戻り砲','往復する二撃','return'],['狙撃砲','露出した弱点に大ダメージ','scope']
];
export const PET=[
 ['ビーバー','資源を自動運搬','beaver'],['カメ','ついて歩き自動射撃','turtle'],['イヌ','危険な方へ走り足止め','dog'],
 ['ウサギ','設置で加速・採掘も速い','rabbit'],['ハチ','集中攻撃で蜜が破裂','bee'],['ゾウ','罠に兵を集める','elephant'],
 ['ハリネズミ','針と巻き直しで罠を強化','hedge'],['サル','新しい砲に乗り連射','monkey']
];
export const TRAP=gadgets.map(([name,hint],i)=>[name,hint,['spring','flashTrap','iceTrap','baitTrap'][i]||'trap'+i]);
export const GRACE=[['追い風','移動が速くなる','wind'],['電池交換','タレットの連射が速くなる','fire'],['守護','妨害を一度防ぎ再充填','shield'],['豊穣','採掘速度アップ','drill'],['絆','バディの攻撃と運搬を加速','turtle']];
export const PERK=[['陣地拡大','設備の範囲を拡大'],['二段仕込み','スペシャルの威力・時間を強化'],['特売日','建築費を軽減'],['強力サポート','サポートアクションを強化'],['無限電池','復帰を短縮'],['おこづかい','定期的にコイン']];
// 出撃中は固定。強化回数はタレット2枠、罠2枠、バディ2〜3枠の順で共有する。
export const TRAP_SLOT=2,PET_SLOT=4;
export const gunRank=(s,id)=>s.trip.ranks[s.run.guns.indexOf(id)]??0;
export const CARDS=[
 ['攻撃塔','輪の中の敵を自動で撃つ','tower'],['強化','攻撃塔・工場・支援設備を選ぶ','upgrade'],['ばね罠','敵を押し戻す','spring'],
 ['落雷','範囲攻撃と停止','bolt'],['灯台','周囲の減速を解除','lamp'],['工場','つみき・ネジの産地に建てる','drill'],
 ['つみき砲','無料の弱い砲。1基だけ','blocks'],['時計台','輪の中のタレットと塔の連射アップ','clock'],['トーテム','輪の中のタレットと塔の威力アップ','totem'],
 ['アンテナ','輪の中のタレットと塔の射程アップ','antenna'],['ステージ','バディ・罠を強化','stage'],['発電所','資源の工場と玩具工場を加速','power'],
 ['加工場','資源の納品を増やす','factory'],['ベルト','産地からトイベースに自動搬送','belt'],['バリア','範囲内の減速を防ぐ','shield'],
 ['巨大化','タレットと爆風を拡大','expand'],['充電所','タレット復帰を短縮','battery'],['複製工場','タレットの追撃を追加','copy'],
 ['テープ','セロハンテープでトイベースを修理','heart'],['時止め','敵を一時停止','clock'],['追い風','移動と運搬を高速化','wind'],
 ['磁石','周囲の資源をまとめて回収','magnet'],['ドローン','資源を空輸','bee'],['玩具工場','近くの敵に玩具兵を送る','blocks'],
 ['ひと吹き','息を吹きかけて敵を押し戻す','return'],['無敵','パイロットを一時保護','shield'],['修理場','近所の故障を修理','upgrade'],['移設','設備か攻撃塔をつまみ、移転先をタップ','map'],
 // 28〜：攻撃の塔の種類（パイロットの砲を、オペレーターの塔としても えらべる。強さは tune の towerKinds・絵は その砲の絵）
 ['砲撃塔','当たった所のまわりも爆発','gun1'],['電撃塔','近くの敵へ次つぎ連鎖','gun2'],
 ['冷凍塔','当てた敵を遅くする','gun3'],['貫通塔','一直線に貫く。輪が広い','gun5']
];
export const equipment=[0,4,7,8,9,10,11,12,14,15,16,17,21,22,23,26];
export const miracles=[3,18,19,20,24,25];
export const common=[1,2,5,6,13,27];
// 棚の5枚＝つみき砲＋攻撃の塔2種類＋バフの塔2種類（1/2 しょーくん「5枚くらいで・つみき1＋攻撃2＋バフ2」）。
// 手札の形（設備6＋いまは使わないスペシャル2の8枚）は セーブと通信のために そのまま：はじめの4枠が 攻撃2・バフ2、あとの2枠は うめ草。
export const towerCards=[28,29,30,31];
export const attackCards=[0,...towerCards,23];
export const buffCards=equipment.filter(i=>!attackCards.includes(i));
const deckable=[...equipment,...towerCards];
export const DEFAULT_HAND=[0,28,8,7,11,12,3,18];
export const validHand=h=>Array.isArray(h)&&h.length===8&&new Set(h).size===8&&
  h.every((v,i)=>(i<6?deckable:miracles).includes(v));
// どんな手札（前の版で保存した物も）でも、はじめの4枠を「攻撃2・バフ2」に ならべなおす。2回かけても同じ。
export function deckHand(h){
  // 前の版の はじめの編成のままなら、新しい はじめの編成にする。
  const own=!validHand(h)||h.join()==='0,4,7,8,11,12,3,18'?DEFAULT_HAND:h,six=own.slice(0,6);
  const pick=(pool,spare)=>{
    const a=six.filter(i=>pool.includes(i)).slice(0,2);
    for(const i of spare)if(a.length<2&&!a.includes(i))a.push(i);
    return a;
  };
  const front=[...pick(attackCards,[0,28]),...pick(buffCards,[8,7])];
  const rest=[...new Set([...six,...deckable])].filter(i=>!front.includes(i)).slice(0,2);
  return [...front,...rest,own[6],own[7]];
}
export const validPair=(a,max,n=2)=>Array.isArray(a)&&a.length===n&&new Set(a).size===n&&a.every(i=>Number.isInteger(i)&&i>=0&&i<max);
// 全体図の棚は1段5枚：無料のつみき砲＋攻撃の塔2＋バフの塔2。スペシャル・ばね罠・強化・移設は 棚に ならべない。
export const shelf=h=>[6,h[0],h[1],h[2],h[3]];
export const defaultBuild=()=>({hero:0,god:0,buddy:0,guns:[0,1],pets:[0,1],traps:[0,1],hand:[...DEFAULT_HAND],order:null});
