// 数字の表（調整はここだけ直す。?dev=1 の調整パネルでためせる）
// 配列の添字はLv.1からの強化回数。4回目で最大のLv.5。
const rankPrices=[7,14,28,56];
export const TUNE = {
  // 野良おもちゃ。通常6、加護6、大型は同時1。時間は秒。
  wildHp:[3,10,10,9,7,8,16,15,12,15,15,14,64,15,43],
  wildCoins:[3,10,2,2,5,6,3,3,3,3,3,3,24,6,17],
  wildReturn:38, buffReturn:88, buffTime:50, wildReach:5.3, wildLeash:2.45,
  eventFirst:85, eventGap:104, eventLife:64, wildTell:1.15, wildLock:1.35,
  farmRate:.5, farmPower:.18, flankBonus:.45, guardRadius:8, jamGrace:3.2,
  // 第2地域から一部の先頭兵が潜る。数字は進路の点と地上で足止めできる距離。
  moleStart:26, moleEnd:6.6, molePace:2, digReach:2.1, digRest:.65,
  // 地図
  mapW: 56,          // 横のマス
  mapH: 92,          // 縦のマス
  roadWidth: 1.25,   // 道の太さ（半径・マス）
  roadBend: 5,       // 曲がり角の位置の振れ幅（マス）
  density: .085,     // 木や岩の多さ
  // パイロット
  speed: 3,          // 歩く速さ（マス／秒）
  kobitoEl: 38,      // パイロットのカメラの高さの角度（度）
  kobitoAcross: 11.5, // 小さい画面の短辺に映すマス数
  tilePx: 48,         // iPadでは1マスをこの大きさに抑えて広く見せる
  followK: 9,        // カメラがついていく速さ
  // オペレーター
  kamiEl: 78,        // オペレーターの最大俯角（画面の形に合わせて調整）
  mapSlow: .25,      // ソロで全体図を開いている間の時間の速さ
  // 掘る・運ぶ（game/sim.js）
  mineReach: 1.6,    // 掘れる近さ（マス）
  mineCd: .32,       // 1回掘る間（秒）
  mineHits: 4,       // 何回掘ると資源が1こ出るか
  pileMax: 9,        // 資源の山にためられる数
  carry: 3,          // ビーバーが1回に運ぶ数
  beaverSpeed: 3.8,  // ビーバーが運ぶ速さ（マス／秒）
  // k6。上限は機能ごとに独立。連射砲〜狙撃砲の [威力、間隔、射程]。
  mobileMax:3, mobileLife:20, blockMax:1, blockDamage:.3, blockInterval:1.8, blockRange:3.4,
  gunStats:[[.72,.39,4.9],[2.4,1.55,4.6],[1.25,1.05,4.6],[1,.72,5],[.48,.34,3.7],[2.2,1.5,7],[1.1,1.32,5.1],[3,1.86,8]],
  dropDelay:.45, breakTime:8, trapWait:15, tidyAfter:60, tidySpread:31, tidyGrab:3, tidyHp:9, tidyAway:8, trapDmg:5, petRange:4.8, petAtk:1.1,
  homeShop:6, rankPrices, rankMax:rankPrices.length, customAt:3, rewards:[2,6,18],
  stash:999, workshopMax:12, auraRadius:5.8, blessingWait:5, barrierWait:14, faithStep:18, faithAdd:17,
  giftTime:21, signalWait:4, signalTime:6, moveWait:4, transferTime:2.8,
  rigIntervals:[5,3.5,2.5,2,1.5], rigFuel:40, rigBackup:5, scrapHits:3,
  miracleWait:12, miracleTime:6, auraMax:1.6, shotMax:28,
  // 値段は [つみき、ネジ、歯車、ビー玉] の順（未指定は0）。種類ごとに払う（まとめ払いなし）。基本＝つみき・ネジ／貴重＝歯車・ビー玉。
  // 置くのは基本資源・自動化（工場・ベルト）と とくべつな塔の強化には貴重資源がいる（しょーくん 1/2）。ふつうの攻撃塔と設備 Lv.2 の強化は基本資源だけ＝貴重資源がなくても守れる。
  // 自動化（工場・ベルト・工場の強化）は 貴重資源だけで払う＝基本資源が0でも、歯車が届けば自動採掘を始められる（基本がなくて詰まらない）。
  // 歯車＝工場（2）・ベルト（1）と 物理の塔の強化／ビー玉＝電撃・冷凍の塔と 設備・工場の上の段。歯車6こで、基本資源2つを自動化できる。
  // 塔は材料で分ける：ネジの塔＝攻撃塔・電撃塔／つみきの塔＝砲撃塔・冷凍塔（貫通塔は両方）。はじめの編成（攻撃塔＋砲撃塔）は つみきもネジも使う。
  prices:{7:[3],8:[0,3],9:[3,1],10:[4],11:[2,3],12:[4,2],13:[0,0,1],14:[4,0,0,1],15:[3,3,1],16:[2,2],
    17:[3,4,0,1],21:[0,4],22:[2,4,1],23:[4,3,1],26:[3,2],28:[4],29:[0,4],30:[3],31:[2,2]},
  // 強化の値段：攻撃塔（upgradePrice）・設備（facilityUp＝Lv.2・Lv.3）・工場（rigPrice＝建てる・rigUp＝Lv.2〜5）。攻撃の塔の種類は towerKinds の up。
  upgradePrice:[0,3], facilityUp:[[2,2],[3,3,0,1]], rigPrice:[0,0,2], rigUp:[[0,0,1],[0,0,0,1],[0,0,1,1],[0,0,2,2]],
  // 砲台
  // 強くする塔（時計台 7・トーテム 8・アンテナ 9）の輪が、オペレーターの塔（つみき砲・攻撃塔）にも効く強さ。
  // I.aura は Lv.1 で 1・Lv.3 で 1.5。つみき砲は無料・1基だけ・激弱（blockMax・blockDamage）。
  towerFast: .5, towerStrong: .6, towerReach: 1.2, quickTower: .15,
  // 攻撃の塔の種類（オペレーター）。kind 0 は ふつうの攻撃塔（turretDmg など）。kind 1〜 は パイロットの砲と同じ効き方で、弱めで ずっと残る。
  // gun＝砲の番号（gunStats と同じ並び：1 大砲・2 テスラ・3 冷凍砲・5 バリスタ）。値段は prices、強化（重ねる）は 威力 ×towerUp・輪 +upgradeRange。
  towerKinds:[null,
    {card:28,gun:1,dmg:1.5,cd:1.8,range:4.6,up:[3,0,1]},     // 砲撃塔：当たった所のまわり 2.5マスにも 85%
    {card:29,gun:2,dmg:.85,cd:1.1,range:4.2,up:[0,3,0,1]},   // 電撃塔：近くの敵 2体へ 80% ずつ連鎖
    {card:30,gun:3,dmg:.45,cd:1,range:4.6,up:[2,0,0,1]},     // 冷凍塔：当てた敵を 1.3秒 遅くする
    {card:31,gun:5,dmg:1.7,cd:1.7,range:6.6,up:[2,1,1]}],    // 貫通塔：一直線に貫く（ほかの敵に 80%）・輪が広い
  towerUp: 1.8,
  faith: false,      // ひらめき（特典の3択）。false＝外してある
  turretCost: 2,     // 砲台の値段（ネジ）
  turretRange: 4.6,  // 届く遠さ（マス）
  turretCd: .8,      // 撃つ間（秒）
  turretDmg: 1,      // 1発の強さ
  turretGap: 1.6,    // 砲台どうしの間（マス）
  turretMax: 24,     // 置ける数
  trapCost: 2, trapMax: 12, trapPush: 4, trapRadius: 1.6,
  boltCost: 3, boltRadius: 3, stun: 3, boltDmg: 4,
  // 番人の正面視界と足音。地面の地域色を出ても追跡し、中央の防衛圏は侵さない。
  bossStand:3.1, bossWake:7.5, bossHear:3.6, bossEntrance:.88,
  bossInner:10, bossTrail:4, bossDefense:11, bossReturnSpeed:2.9,
  bossGrace:35, bossRecovery:.01, bossHp:[700,1900,2360,2700],
  // ボスの装甲への通りやすさ。Lv.3で本来の威力。設備の攻撃やスペシャルはそのまま通る。
  bossHit:[.43,.72,1,1,1],
  runnerSpeed:1.45,
  turtleCd: 1.2,
  // 出発準備・旅の中だけの成長
  runnerBoost: .24, minerBoost: .7,
  buddyCarry: 1,
  upgradeRadius: 1.9, upgradeDamage: 1, upgradeRange: .85,
  lampCost: 4, lampMax: 3, lampRange: 4.5,
  rigRange: 3.6, rigTime: 5,
  // 巨人の予告から着弾まで。氷雪＝減速、溶岩＝長めの妨害、密林＝広域、遺跡＝短い予告
  openingTime:2.6, openingBonus:1.32,
  strikeReach: 7, strikeRadius: 1.7, strikeWait: 1.6, strikeGap: 4.4,
  jungleRadius: 2.6, ruinsWait: 1.1, iceTime: 2.4, iceFactor: .62,
  lavaDelay: 1.9, invincible: 3.2,
  // おもちゃ中隊長 [基礎体力、移動倍率、能力の間隔(秒)]
  leaders:{
    tin:[7,.86,6],bear:[6,.91,8],magnet:[7,.87,6],drum:[6,.93,5],train:[8,.86,7],
    yo:[7,.88,6],box:[6,.82,8],doll:[7,.86,5],ink:[6,.95,6],nest:[6,.92,6]
  },
  capLimit:3, capReach:1.6, pinRadius:2.25, disarmTime:1.8, comboTime:2.6,
  specialRadius:3.8, telegraph:1.25, effectTime:1.6, towerGrace:2.5, burstDamage:3,
  boostSpeed:1.34, inkSpeed:.62, windup:3.6, trainSpeed:2.2, maxCalls:2,
  bossRage:.5, rageReach:.55,
  // 敵の波とホーム
  homeHp: 10,        // ホームの体力
  raidLead: 6,        // 道と床扉で次の方向を予告する秒数
  firstWave: 35,     // 最初の波までの秒
  // トイベースへの襲撃は討伐数と切り離す。10分以降も防衛を続ければ延長できる。
  pressureAt:[140,285,435,570,675],
  raidBudget:[16,20,24,27], // 通常2・俊足3・重装4・中隊長6
  millRest:32, millTime:8, millReach:8,
  roverFirst:62, roverGap:78,
  breachFirst:88, breachBase:145, breachGap:53, breachWalk:15, breachWind:7.5,
  breachRush:11, breachSee:14.2, breachPace:2.55,
  showTime:23, huntTime:8, dropTime:2.4, prizeTime:13,
  waveBase: 4, waveAdd: 1,       // 基本人数・時間帯ごとの増員
  spawnGap: 1.55, gapDrop: .23,  // 隊内の間隔・時間帯ごとの短縮（秒）
  waveGap: 47, waveDrop: 7,      // 次の隊までの上限・時間帯ごとの短縮（秒）
  restBonus: 4, regroup: 10, regroupDrop: 2,   // 早く倒したときの次の隊までの秒数
  waveFloor:12, overTime:35,    // 最短間隔と最終帯の耐久増加の間隔（秒）
  reserveGap: 5,                 // 増援の後続が来るまで（秒）
  armorSpeed: .78, armorHp: 2,   // 重装兵の移動・体力倍率
  enemyHp: 3,        // 敵の体力
  enemyHpAdd: 0,     // 波ごとにふえる体力
  enemySpeed: .9,    // 敵の速さ（マス／秒）
  enemyMax: 24,      // 同時にいる敵の上限
};

// 調整パネルの行：[名前, ラベル, 最小, 最大, きざみ]
export const TUNE_ROWS = [
  ['speed', '歩く速さ', 1.5, 6, .1],
  ['kobitoEl', 'パイロットカメラの角度', 30, 75, 1],
  ['kobitoAcross', 'パイロット画面の短辺マス', 7, 18, .5],
  ['kamiEl', 'オペレーターカメラの最大俯角', 40, 85, 1],
  ['mapW', '地図の横マス', 36, 64, 2],
  ['mapH', '地図の縦マス', 56, 110, 2],
  ['roadBend', '曲がり角のばらつき', 0, 9, .5],
  ['density', '木や岩の多さ', 0, .2, .005],
  ['mapSlow', '全体図の間の速さ', 0, 1, .05],
  ['mineHits', '掘る回数（1こ）', 1, 10, 1],
  ['turretCost', '砲台の値段（ネジ）', 0, 10, 1],
  ['turretRange', '砲台の届く遠さ', 2, 9, .2],
  ['turretCd', '砲台の撃つ間', .2, 2, .05],
  ['firstWave', '最初の波まで（秒）', 5, 90, 5],
  ['waveGap', '波の間の上限（秒）', 30, 90, 1],
  ['enemyHp', '敵の体力', 1, 20, 1],
  ['enemySpeed', '敵の速さ', .3, 3, .1],
];

// 画面の言葉でない決まりの数字
export const RULE = {
  cores: 4,          // 四隅のコアの数
  cards: 5,          // オペレーターのカードのわく
};
