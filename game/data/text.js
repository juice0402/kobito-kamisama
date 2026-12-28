// 画面の 言葉の 表（言語ごと）。コードに 字を じかに 書かない（code-rules の G）
// いまは 日本語だけ。言語を 足す ときは ここに en・de … を 足す（?lang=en で ためせる）
export const TEXT = {
  ja: {
    captain:'中隊長と弱点', captainHelp:'こびとは中隊長に近づいて離れる。神さまは札を外して本体をタップ。弱点が開いたらふたりで追撃！',
    wait:'もう少し待ってね',needOre:'金鉱石が不足',needCrystal:'水晶が不足',noRepair:'体力は満タン',beltExists:'搬送中の産地です',
    pickUpgrade:'攻撃塔・採掘機・支援設備を選んでね',
    battle:'戦闘',support:'支援',basic:'基本',bless:'加護',signal:'合図',
    prep:'出発準備', tactics:'作戦', finishPrep:'決定', closePlan:'戦場へ戻る',
    pickHero:'こびとを選ぶ', hero0:'工房の親方', hero1:'走り屋', hero2:'採掘名人',
    hero0note:'体力 ＋1', hero1note:'移動が速い', hero2note:'採掘が速い',
    chooseBuddy:'仲間の得意技', buddy0:'ビーバー', buddy1:'カメ', buddy0note:'荷物を1つ多く運ぶ', buddy1note:'防衛中の連射が速い',
    chooseDeck:'神さまの手札', swapHint:'設備6枚と奇跡2枚。基本の道具は全員が使えるよ。', reserveCard:'控え',
    art0:'敵を自動で狙う',art1:'砲台を選んで火力と射程アップ',art2:'道で敵を押し戻す',art3:'範囲攻撃と3秒停止',art4:'近くのこびとを回復',art5:'木か鉄の産地で自動採掘',
    planHelp:'ソロは両方、ふたりではこびと役が人選、神さま役が手札を担当。',
    routeOrder:'攻略順', chooseNext:'行きたい地域を押すと未開戦の先頭に移動', now:'交戦中', conquered:'攻略済み',
    ice:'氷雪', lava:'溶岩', jungle:'密林', ruins:'遺跡', ownLife:'こびとの体力', chill:'凍え', down:'工房に復帰まで {n} 秒',
    rank:'こびとの強化', rank0:'体力', rank1:'移動', rank2:'運搬', rankHelp:'撃破で得たコインで工房の装備を強化。',
    growth:'強化できます', revive:'工房に復帰！', star:'星', gold:'金鉱石', crystal:'水晶', up:'強化', card5:'採掘機',
    active:'協力プレイ中は時間が進みます', pause:'作戦中は時間が止まります', onlyHero:'こびと役が強化します',
    pickTower:'砲台を選んでね', maxTower:'強化済みだよ', pickMine:'木か鉄の産地を選んでね', rigExists:'採掘機があります', maxLamp:'灯台がいっぱい', needIron:'鉄が不足', needWood:'木材が不足',
    areaClear:'{area} 攻略！', upgradeOK:'○ 強化', iceHit:'氷雪の巨人', lavaHit:'溶岩の巨人', ruinsHit:'遺跡の巨人', jungleHit:'密林の巨人',
    dodge:'赤い範囲から離れて！', homeRest:'工房や灯台のそばで回復', serve:'砲台のボタンで足元に投下',
    title: 'こびとと神さま',
    kari: '（仮）',
    lead: '地上を走るこびとと、空から見わたす神さま。',
    solo: 'ソロであそぶ',
    pair: 'ふたりであそぶ',
    soon: 'じゅんび中',
    peek: '神さまの画面を見る',
    remap: '地図をかえる',
    seed: '地図のタネ',
    north: '北', map: '全体図',
    back: 'もどる',
    toTitle: 'タイトルへ',
    drop: '足元に砲台を投下', drop_bSite: '広場', drop_bNear: '近い', drop_bMax: '上限', drop_bSea: '海', drop_bEnd: '終了',
    card0: '砲台', card1: '強化', card2: 'ばね罠', card3: '雷', card4: '灯台',
    follow: '➜ 追従', guard: '◆ 防衛', hold: '防衛する', here: '呼び戻す',
    haul0: '同行', haul1: '回収', haul2: '運搬', haul3: '帰還', mining: '自動採掘中',
    cancel: '× 取消', valid: '○ 設置可', short: '不足', unavailable: '手札にないよ', missed: '敵を選んでね',
    readyBolt: '⚡ 発動', bWoodBolt: '雷の木材不足', bWoodTrap: '罠の木材不足', bTrapMax: '罠がいっぱい', bRoad: '敵の道に置いてね',
    mate0: 'ビーバー', mate1: 'カメ',
    wood: '木材', iron: '鉄', core: '攻略',
    pinSea: 'そこは海だよ',
    slow: '低速中',
    pMake: '部屋をつくる', pJoin: '入る', pCodeHint: 'コード', pCodeLabel: '部屋のコード', pQr: 'あいてにこの QR かコードを見せてね',
    pMaking: '部屋をつくっています…', pJoining: '部屋に入っています…', pRetry: 'つなぎ直しています…',
    pDown: 'いまは部屋を作れません。ソロで遊べます', pNone: 'その部屋は見つからなかったよ', pFull: 'その部屋はもう2人いるよ',
    pVer: 'あいてと版がちがうみたい。ページを読みこみ直してね', pMany: '部屋を作りすぎたみたい。少し待ってね', pMoved: 'ほかの画面でこの部屋に入ったよ',
    roleKobito: 'こびと', roleKobitoSub: '地上を走る', roleKami: '神さま', roleKamiSub: '空から見わたす',
    pYou: 'あなた', pMate: 'あいて', pMateOff: 'あいて（お休み中）',
    pGo: 'はじめる', pWaitMate: 'あいてを待っています…', pWaitHost: '部屋を作った人が「はじめる」を押すのを待ってね',
    pLeave: '部屋を出る', pLeaveAsk: '部屋を出る？', pStay: 'やめる', pMateGone: 'あいてを待っています…', pMateLeft: 'あいてが部屋を出たよ', pMateBack: 'あいてがもどったよ',
    pinHere: 'ピン',
    swarm: '大群', rush: '速攻', armor: '重装', reserve: '増援', giant: '巨人',
    wave: 'WAVE {n}/{m}', waveNext: '次 {area}・{team} {s}秒', waveBoss: '巨人戦', waveLast: '最後の巨人', homeHp: '工房 {n}',
    waveCome: '第{n}波　{team}！', escort: '巨人＋{team}', digFar: '木や岩のそばで掘れるよ',
    bSea: 'そこは海だよ', bSite: 'ひろばには建てられないよ', bNear: '近すぎるよ', bMax: '設置数が上限だよ', bCost: '鉄がたりないよ（砲台は 鉄{n}）', bEnd: 'もうおわったよ',
    win: 'しのぎきった！', winSub: '四地域のコアを破壊したよ！', lose: 'ホームがやられた…', loseSub: '砲台を道のそばにならべてみてね', retry: 'もう一度', endWait: '部屋を作った人が「もう一度」を押すのを待ってね',
    dev: '調整',
    devView: '視点をかえる',
  },
};

const q = new URLSearchParams(location.search).get('lang');
const pick = q || (navigator.language || 'ja');
export const LANG = TEXT[pick] ? pick : TEXT[pick.split('-')[0]] ? pick.split('-')[0] : 'ja';
export const t = k => TEXT[LANG][k] ?? TEXT.ja[k] ?? k;

// data-t="名前" の 所に 言葉を 入れる
export function applyText(root = document) {
  document.documentElement.lang = LANG;
  for (const e of root.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
  for (const e of root.querySelectorAll('[data-t-label]')) e.setAttribute('aria-label', t(e.dataset.tLabel));
  for (const e of root.querySelectorAll('[data-t-ph]')) e.setAttribute('placeholder', t(e.dataset.tPh));
}
