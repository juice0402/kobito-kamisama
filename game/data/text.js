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
    act0: '投げる', act1: '置く', act2: 'スキル',
    mate0: 'ビーバー', mate1: 'カメ',
    wood: '木材', iron: '鉄', core: '攻略',
    pinSea: 'そこは海だよ',
    slow: '全体図のあいだは 時間が ゆっくり',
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
}
