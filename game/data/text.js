// 画面の 言葉の 表（言語ごと）。コードに 字を じかに 書かない（code-rules の G）
// いまは 日本語だけ。言語を 足す ときは ここに en・de … を 足す（?lang=en で ためせる）
export const TEXT = {
  ja: {
    title: 'こびとと神さま',
    kari: '（仮）',
    lead: '地上を走るこびとと、空から見わたす神さま。',
    solo: 'ソロであそぶ',
    pair: 'ふたりであそぶ',
    soon: 'じゅんび中',
    peek: '神さまの画面を見る',
    remap: '地図をかえる',
    seed: '地図のタネ',
    map: '全体図',
    back: 'もどる',
    toTitle: 'タイトルへ',
    card0: '砲台', card1: 'コンベア', card2: 'ばね', card3: '雷', card4: '灯台',
    act0: '投げる', act1: '置く', act2: 'スキル', dig: '掘る',
    mate0: 'ビーバー', mate1: 'カメ',
    wood: '木材', iron: '鉄', core: '攻略',
    pinSea: 'そこは海だよ',
    slow: '全体図のあいだは 時間が ゆっくり',
    pMake: '部屋をつくる', pJoin: '入る', pCodeHint: 'コード', pCodeLabel: '部屋のコード', pQr: 'あいてにこの QR かコードを見せてね',
    pMaking: '部屋をつくっています…', pJoining: '部屋に入っています…', pRetry: 'つなぎ直しています…',
    pDown: 'いまは部屋を作れません。ソロで遊べます', pNone: 'その部屋は見つからなかったよ', pFull: 'その部屋はもう2人いるよ',
    pVer: 'あいてと版がちがうみたい。ページを読みこみ直してね', pMany: '部屋を作りすぎたみたい。少し待ってね', pMoved: 'ほかの画面でこの部屋に入ったよ',
    roleKobito: 'こびと', roleKobitoSub: '地上を走る', roleKami: '神さま', roleKamiSub: '空から見わたす',
    pYou: 'あなた', pMate: 'あいて', pMateOff: 'あいて（お休み中）',
    pGo: 'はじめる', pWaitMate: 'あいてを待っています…', pWaitHost: '部屋を作った人が「はじめる」を押すのを待ってね',
    pLeave: '部屋を出る', pLeaveAsk: '部屋を出る？', pStay: 'やめる', pMateGone: 'あいてを待っています…', pMateLeft: 'あいてが部屋を出たよ', pMateBack: 'あいてがもどったよ',
    pinHere: 'ピン',
    wave: '波 {n}/{m}', waveNext: 'つぎまで {s}秒', waveLast: 'さいごの波', homeHp: 'ホーム {n}',
    waveCome: '敵の波 {n} が来た！', digFar: '木や岩のそばで掘れるよ',
    bSea: 'そこは海だよ', bSite: 'ひろばには建てられないよ', bNear: '近すぎるよ', bMax: '砲台はこれ以上置けないよ', bCost: '鉄がたりないよ（砲台は 鉄{n}）', bEnd: 'もうおわったよ',
    win: 'しのぎきった！', winSub: 'ためしの版はここまで。ボスはこれから', lose: 'ホームがやられた…', loseSub: '砲台を道のそばにならべてみてね', retry: 'もう一度', endWait: '部屋を作った人が「もう一度」を押すのを待ってね',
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
