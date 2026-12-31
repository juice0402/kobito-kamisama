import {gadgets} from './traps.js';
import {buddySpecial,buddyUltra} from '../growth.js';
import {royals,royalId} from '../royals.js';
import {HERO,PET,GUN,TRAP,CARDS,equipment} from './builds.js';
import {toys} from './captains.js';
import {WILD} from './farm.js';

// 分類名はここだけで管理。ワイルドトイ以外の敵の分類は仮称。
export const sections={
  hero:'フィギュア',pet:'バディ',enemy:'バグトイ',wild:'ワイルドトイ',cap:'トリックトイ',king:'キングトイ',
  gun:'タレット',trap:'罠',tower:'タワー',place:'施設',part:'資源',award:'称号'
};
export const entries=[];
function add(group,id,name,hint,copy,art='star'){
  entries.push({key:group+id,group,id,name,hint,copy,art});
}
function addSet(group,items,lines,art){
  items.forEach(([name,hint,icon],i)=>add(group,i,name,hint,lines[i],icon||art));
}
addSet('hero',HERO.slice(0,10),[
  'あらゆる故障に対応する。｜最初に裏を二回たたく。',
  '指定された時刻に到着する。｜指定は本人が行う。',
  '床下の調査を担当している。｜先月の消しゴムが出土した。',
  '昨日、片づけの機械を発明した。｜置き場所を検討している。',
  'おつりは必ず両手で渡す。｜その間、商品は床に置かれる。',
  '動物の言葉を理解している。｜全員がもう一個ほしいと言っている。',
  '静電気には細心の注意を払う。｜下敷きは一家で一枚までとした。',
  '足音を立てずに廊下を歩く。｜リュックには鈴がついている。',
  '実験は必ず二度行う。｜一度目は録画ボタンを押し忘れる。',
  '玄関の警備を一任された。｜宅配便が来ると母を呼ぶ。'
],'worker');
addSet('pet',PET,[
  '建築用の部品を運ぶ。｜さきほど机の脚も運んだ。',
  '時速3cm。｜電池を新品にすると時速4cmになる。',
  '追跡に優れる。｜自分のしっぽについては未解決である。',
  '長い耳で遠くの音を聴く。｜袋が開いた場合に限る。',
  '花の位置を仲間に知らせる。｜壁紙が一番人気である。',
  '鼻で物を持ち上げる。｜くしゃみの際は配置を記録しておく。',
  '全身に針を備えている。｜名札は安全ピンで留めている。',
  '高い所にある物を取る。｜ほとんどは前日に自分で置いた。'
]);
export const marchStyles=['soldier','guard','mouse','spring','dog','bomb','mole','medic'];
addSet('enemy',[
  ['ブリキ兵','前の兵に追いつく。列が詰まったらまとめて罠へ。'],['盾兵','正面は盾で半減。背中に当てると転ぶ。'],['近道ネズミ','砲に近づくと走り抜ける。出口に罠を。'],['バネウサギ','最初の罠を跳ぶ。着地点にもうひとつ。'],
  ['おもちゃのイヌ','足元を狙う。ほかの兵を巻き込んでかわそう。'],['爆弾ロボ','導火線に火がついたら倒そう。兵だけを巻き込める。'],['メカモグラ','近づくか罠で地上に出す。'],['整備ロボ','修理中に一発当てて糸を切ろう。']
],[
  '右と左を正確に区別する。｜両方の靴に名前が書いてある。',
  '盾の内側に緊急連絡先がある。｜隣に立つ兵士の番号である。',
  '最短距離を算出できる。｜途中にチーズがある場合を除く。',
  '天井の高さを測定中。｜耳の先までを身長としている。',
  '止まれの合図を覚えた。｜合図を出した者が止まる。',
  '衝撃を与えないこと。｜電源は強めに押すこと。',
  '地中での視界は良好。｜布団の中も地中に含む。',
  '修理後の動作を保証している。｜余った部品は持ち帰る。'
],'alert');
const wildNotes=[
  '群れで行動する。｜点呼をすると毎回一匹多い。',
  'お金を貯めるために生まれた。｜お金を取り出す際のことは考慮されていない。',
  '机の上を平らにする。｜宿題は机の下にある。',
  '横歩きが得意。｜縦の移動は部屋を回して行う。',
  '空から安全を確認する。｜照明のひもは管轄外である。',
  '中身は届け先で判明する。｜届け先は中身に記載されている。',
  '単三形の長男。｜弟はリモコンに配属された。',
  '電池の交換を担当する。｜本人の交換日は未定。',
  '右手で金運を招く。｜左手で値札を隠している。',
  '収穫量が倍になる。｜ピーマン畑への立ち入りは禁止された。',
  '一日23時間眠る。｜残りの1時間は寝る準備をしている。',
  '一秒の遅れも許さない。｜目覚ましは五分おきに六回鳴る。',
  '対象年齢は6歳以上。｜お父さんが組み立てに失敗した。',
  'すべての車両が指定席。｜積み荷にも切符がいる。',
  '部品を回収する飛行物体。｜掃除機と同じ時間帯に目撃される。'
];
const effects=['群れを挟み撃ちにしてコインを集める。','逃げ道に罠を置く。コインが多い。','突進をよけてネジを集める。','横や後ろを狙ってネジを集める。','停止した瞬間が狙い目。','通り道に先回りする。','タレットが連射する。','タレットの再設置と復帰が早くなる。','コイン収入が増える。','手での回収量が増える。','バディの攻撃が強くなる。','移動が速くなる。','踏みつけを避ける。討伐後はタレットの火力が上がる。','車両ごとに報酬。全両を壊すと歯車が手に入る。','吸い上げたネジを回収できる。'];
WILD.forEach(([name],i)=>add('wild',i,name,(i>=6&&i<12?'50秒間、':'')+effects[i],wildNotes[i],'flag'));
const capNotes=[
  '盾は正面からの衝撃に強い。｜裏には時間割が貼ってある。',
  '空を飛ぶことに成功した。｜着陸については現在研究中。',
  '圧倒的な引力で部下を引きつける。｜人望については調査中。',
  '毎朝六時から演奏する。｜土日は五時半から行う。',
  '車内販売は終了した。｜売り子が追いつけなかった。',
  '投げると必ず手元に帰る。｜一度、隣の家を経由した。',
  '中身は極秘とされている。｜開け方は側面に大きく記載。',
  'ほつれは自分で直す。｜背中は祖母が担当する。',
  '水で落ちるインクを使用する。｜水で落ちる壁に描いている。',
  '家族全員が同居する。｜家賃は一番外側が負担している。'
];
toys.forEach((o,i)=>add('cap',o.kind,o.name,o.attack+'。弱点は'+o.weak+'。'+o.terrain+'。',capNotes[i],'shield'));
add('king',0,'ブリキ王',royals[0][2],'王冠をかぶっているという理由だけで王様に選ばれた。｜本人も詳しい経緯は知らない。','flag');
addSet('gun',GUN,[
 '一秒間に何度も発射する。｜数える係が二人に増えた。','音量は三段階。｜大、特大、隣室用。','電気が次々と伝わる。｜手をつないで見学しないこと。','触れたものを冷やす。｜夏場は麦茶を担当する。',
 '誕生日会に呼ばれた。｜ろうそくは一本で足りた。','長い矢を発射する。｜収納時は引き出しの対角線を使う。','発射した弾が戻ってくる。｜受取印が必要である。','はるか先の標的も見逃さない。｜探していた眼鏡は砲身にあった。'
]);
addSet('trap',TRAP.slice(0,4),gadgets.map(g=>g[6]));
const facilities={
  0:'標的を自動で探す。｜鏡の前では一日が終わる。',4:'夜道を明るく照らす。｜消灯時刻は午後八時。',
  5:'ネジを生産するための工場。｜建設には大量のネジが必要。',6:'輪ゴム一本で稼働する。｜輪ゴムは弁当箱から調達する。',
  7:'周囲の動作を早める。｜学校の時計には接続できない。',8:'力の象徴として建てられた。｜移動には大人を二人要する。',
  9:'遠くまでよく届く。｜台所の小言も拾う。',10:'声援が大きいほど効果的。｜集合住宅では拍手を用いる。',
  11:'一帯に電力を供給する。｜コンセントを一つ借りている。',12:'材料を余さず使う。｜切れ端は工場長の机に入れる。',
  14:'あらゆる妨害を防ぐ。｜夕食の呼び出しは通る。',15:'物を大きくする。｜部屋の広さは変わらない。',
  16:'電池を充電する。｜満タンになるまで光って知らせる。',17:'同じ物を二つ作る。｜保証書は一枚しかない。',
  21:'離れた部品も集められる。｜冷蔵庫の予定表が落ちた。',22:'荷物を空から届ける。｜不在票も空から届く。',
  23:'一日中おもちゃを作り続ける。｜片づけ係は一名。',26:'ほぼすべての故障に対応する。｜定休日は故障時。'
};
for(const i of [...equipment,5,6]){
  const [name,hint,art]=CARDS[i];add('tower',i,name,hint,facilities[i],art);
}
addSet('place',[
 ['トイベース','ここを守りながら四隅を攻略する。','base'],['ワークベンチ','コインで装備とバディを強化。Lv.4で専用効果、Lv.5で超強化。','upgrade'],
 ['ゼンマイ工房','歯車が手に入る。自動化の対象外。','iron'],['トイボックス','ふたが開くと敵のおもちゃが出てくる。','blocks']
],['この部屋の防衛拠点。｜掃除の時だけ廊下へ移る。','組み立て用の作業台。｜水平を保つため説明書を一冊挟んである。','巻きすぎに注意。｜前回は工房が二回転した。','何でも入るとされている。｜ふたを閉める場合は除く。']);
addSet('part',[
 ['ネジ','左右の産地で回収。建設と強化に使う。','wood'],['歯車','ゼンマイ工房や大型の列車で手に入る。上位設備で使う。','iron'],
 ['コイン','撃破で獲得。今回のゲームだけで使う。','coin'],['メダル','戦績発表でもらえる。ショップで使える。','coin']
],['どこかから外れたもの。｜どこから外れたのかは分からない。','一枚では仕事にならない。｜二枚になると話がかみ合う。','この世界で使える通貨。｜コンビニでは使えなかった。','よく遊んだ者に与えられる。｜宿題の進み具合は問わない。']);
addSet('award',[['当直一日目','初めて戦績発表を迎えた。'],['四隅の番人','四地域の防衛ごっこを制した。'],['工場見学','ネジ工場を稼働させた。']],
  ['初出勤を記録した。｜出勤簿は自由帳の裏側にある。','すべての角を守った。｜テーブルの角には保護材を取り付けた。','最後まで列を乱さず見学した。｜列の長さは一名。'],'flag');

// 旧一覧の並びと発見済みのキーを維持する。
for(let i=1;i<royals.length;i++){
  const [,name,hint,,copy]=royals[i];
  add('king',i,name,hint,copy.replace('。','。｜'),'flag');
}
add('hero',10,...HERO[10],'仕掛けの位置はすべて記憶している。｜昨日の分は除く。','worker');

add('tower',13,CARDS[13][0],CARDS[13][1]+'。歯車1個で速達にできる。','行き先はトイベースに限る。｜お母さんへのお届けは玄関まで。','belt');
for(let i=4;i<TRAP.length;i++)add('trap',i,TRAP[i][0],TRAP[i][1],gadgets[i][6],TRAP[i][2]);
for(const e of entries){
  const id=e.id;
  if(e.group==='trap')e.hint+='。各1台。放置するとロボが回収。Lv.4 '+gadgets[id][2]+'／Lv.5 '+gadgets[id][3];
  if(e.group==='pet')e.hint+='。Lv.4 '+buddySpecial[id]+'／Lv.5 '+buddyUltra[id];
}
add('enemy',8,'おかたづけロボ','遠くの罠を持ち帰る。タレットや落雷で取り戻せる。','片づけは一日一回。｜別の部屋に運んでいるだけという説もある。','blocks');
export const catalogRows=Math.ceil(entries.length/10);
export function available(e,p){
  if(e.group==='hero')return p.unlocked(0,e.id);
  if(['pet','gun','trap','tower'].includes(e.group))return true;
  return p.found.has(e.key);
}
// 画面にいる相手だけを記録する。戦闘や同期には依存させない。
export function observe(sim,p,sky,map){
  const {s}=sim,r=s.run,near=o=>Math.hypot(r.heroX-o.x,r.heroY-o.y)<6.3;
  const ids=['place0','place1','part0','part2','part3'];
  if(s.tidy&&(sky||near(s.tidy)))ids.push('enemy8');
  if(s.trip.rigs.length)ids.push('award2');
  if(s.res[2]+s.res[3])ids.push('part1');
  if(s.cores)ids.push('place3');
  for(const i of s.trip.route.slice(0,s.cores))ids.push('king'+royalId(sim.regions[i]));
  if(sky||sim.resNodes.some(o=>['crystal','gold'].includes(o.res)&&near(o)))ids.push('place2');
  if(sky||map?.nodes.some(n=>n.kind==='boss'&&near(n)))ids.push('place3');
  for(const e of s.enemies){
    if(!sky&&!near(e))continue;
    if(e.kind===2)ids.push('king'+royalId(sim.regions[e.r-sim.enemyRoad]));
    else if(e.cap)ids.push('cap'+e.kind);
    else if(!sky&&!e.dig)ids.push('enemy'+Math.max(0,marchStyles.indexOf(e.style)));
  }
  if(!sky)for(const c of s.farm.camps)if(c.toys.some(near))ids.push('wild'+c.kind);
  const big=s.farm.big;
  if(big&&(sky||big.toys.some(near)))ids.push('wild'+big.kind);
  p.remember(ids);
}
