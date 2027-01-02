// 画面の 言葉の 表（言語ごと）。コードに 字を じかに 書かない（code-rules の G）
// いまは 日本語だけ。言語を 足す ときは ここに en・de … を 足す（?lang=en で ためせる）
export const TEXT = {
  ja: {
    captain:'中隊長と弱点', captainHelp:'パイロットは中隊長に近づいて離れる。オペレーターは札を外して本体をタップ。弱点が開いたらふたりで追撃！',
    wait:'もう少し待ってね',needOre:'歯車が不足',needCrystal:'ビー玉が不足',noRepair:'体力は満タン',beltExists:'搬送中の産地です',
    pickUpgrade:'攻撃塔・工場・支援設備を選んでね',
    battle:'戦闘',support:'支援',basic:'基本',bless:'サポートアクション',signal:'合図', cancelSignal:'取消', sendSignal:'合図を送る場所をタップ', kit:'道具',
    prep:'編成', tactics:'作戦', finishPrep:'決定', closePlan:'戦場へ戻る',
    pickHero:'フィギュアを選ぶ', hero0:'親方', hero1:'走り屋', hero2:'採掘名人',
    hero0note:'妨害を短縮', hero1note:'移動が速い', hero2note:'採掘が速い',
    chooseBuddy:'バディの得意技', buddy0:'ビーバー', buddy1:'カメ', buddy0note:'荷物を1つ多く運ぶ', buddy1note:'ついて歩き自動射撃',
    chooseDeck:'オペレーターのツールボックス', swapHint:'設備6枚とスペシャル2枚。基本の道具は全員が使えるよ。', reserveCard:'控え',
    art0:'敵を自動で狙う',art1:'砲台を選んで火力と射程アップ',art2:'敵を押し戻す',art3:'範囲攻撃と3秒停止',art4:'近くの減速を解除',art5:'つみき・ネジの産地で自動採掘',
    planHelp:'ソロは両方、ふたりではパイロット役が人選、オペレーター役がツールボックスを担当。',
    ice:'氷雪', lava:'溶岩', jungle:'密林', ruins:'遺跡', base:'トイベース', baseLife:'トイベースの耐久値',
    rank:'強化する', rank0:'タレット', rank1:'罠', rank2:'バディ', rankHelp:'トイベースで強化。Lv.4で専用効果、Lv.5で最大。',
    growth:'強化できます', star:'星', gold:'歯車', crystal:'ビー玉', up:'強化', card5:'工場',
    active:'協力プレイ中は時間が進みます', pause:'作戦中は時間が止まります', onlyHero:'パイロット役が強化します',
    pickTower:'砲台を選んでね', maxTower:'強化済みだよ', pickMine:'つみきかネジの産地を選んでね', rigExists:'工場があります', maxLamp:'灯台がいっぱい', needIron:'ネジが不足', needWood:'つみきが不足',
    areaClear:'{area} 攻略！', upgradeOK:'○ 強化', iceHit:'テディクイーン', lavaHit:'レールタイタン', ruinsHit:'ブリキ王', jungleHit:'ブロックザウルス',
    dodge:'赤い範囲から離れて！', homeRest:'灯台のそばで減速解除', serve:'左で砲台、右で足元に罠',
    title: 'トイボックス大作戦',
    lead: '今日のあそびは、基地を守る防衛ごっこ。',
    solo: 'ひとりで遊ぶ',
    pair: 'ふたりで遊ぶ',
    soon: 'じゅんび中',
    peek: 'オペレーターで練習',
    remap: '地図をかえる',
    seed: '地図のタネ',
    north: '北', map: '全体図',
    back: 'もどる',
    toTitle: 'ホームへ',
    drop: '足元に砲台を投下', drop_bSite: '広場', drop_bNear: '近い', drop_bMax: '上限', drop_bSea: '海', drop_bEnd: '終了',
    card0: '砲台', card1: '強化', card2: 'ばね罠', card3: '雷', card4: '灯台',
    grabbed:'ロボを倒して取り戻そう', drop_grabbed:'回収中', drop_bRoad: '道・巣', locked:'コインを押して保護を外そう', drop_locked:'保護中', drop_bTrapMax: '上限',
    mining: '資源を回収中',
    cancel: '× 取消', valid: '○ 設置可', short: '不足', unavailable: 'ツールボックスにないよ', missed: '敵を選んでね',
    readyBolt: '⚡ 発動', bWoodBolt: '雷の資源不足', bWoodTrap: '罠の資源不足', bTrapMax: '罠がいっぱい', farmTrap:'道か巣の近くに置こう', bRoad: '敵の道に置いてね',
    mate0: 'ビーバー', mate1: 'カメ',
    wood: 'つみき', iron: 'ネジ', core: '攻略',
    pinSea: 'そこは海だよ',
    slow: '低速中',
    pMake: '部屋をつくる', pJoin: '入る', pCodeHint: 'コード', pCodeLabel: '部屋のコード', pQr: 'あいてにこの QR かコードを見せてね',
    pMaking: '部屋をつくっています…', pJoining: '部屋に入っています…', pRetry: 'つなぎ直しています…',
    pDown: 'いまは部屋を作れません。ソロで遊べます', pNone: 'その部屋は見つからなかったよ', pFull: 'その部屋はもう2人いるよ',
    pVer: 'あいてと版がちがうみたい。ページを読みこみ直してね', pMany: '部屋を作りすぎたみたい。少し待ってね', pMoved: 'ほかの画面でこの部屋に入ったよ',
    roleKobito: 'パイロット', roleKobitoSub: '地上を走る', roleKami: 'オペレーター', roleKamiSub: '空から見わたす',
    pYou: 'あなた', pMate: 'あいて', pMateOff: 'あいて（お休み中）',
    pGo: '編成確認へ', pWaitMate: 'あいてを待っています…', pWaitHost: '部屋を作った人が「編成確認へ」を押すのを待ってね',
    pLeave: '部屋を出る', pLeaveAsk: '部屋を出る？', pStay: 'やめる', pMateGone: 'あいてを待っています…', pMateLeft: 'あいてが部屋を出たよ', pMateBack: 'あいてがもどったよ',
    pinHere: 'ピン',
    swarm: '大群', rush: '速攻', armor: '重装', reserve: '増援', giant: 'キングトイ',
    digFar: '資源の山に近づこう',
    bSea: 'そこは海だよ', bSite: 'ひろばには建てられないよ', bNear: '近すぎるよ', bMax: '設置数が上限だよ', bCost: 'ネジがたりないよ（砲台は ネジ{n}）', bEnd: 'もうおわったよ',
    openGoal: '勝利条件', openLine: '4体のボスを倒せ',   // 出撃のカットイン（game/opening.js）
    win: '大成功！', winSub: '四地域のコアを破壊したよ！', lose: 'あと一歩！', loseSub: '次の作戦を考えよう', retry: 'もう一度！', endWait: '部屋を作った人が「もう一度！」を押すのを待ってね',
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
