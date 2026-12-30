// ふたりの 通信の 数字（サーバーは server/・部屋の きまりは server/src/logic.js）
export const NET = {
  api: 'https://kobito-api.juice-juice-0402.workers.dev',   // 部屋の サーバー（試しの ページが 同じ 場所に あるときは そこを 使う）
  ver: 'k19',          // Lv.1〜5の強化回数（0〜4）と段階別のボス耐久
  hz: 10,             // こびとの 位置を 送る 回数（1秒に・歩いている 間だけ。止まったら 1回 送って 休む）
  stHz: 4,            // 世界の ようす（敵・砲台・資源）を 送る 回数（1秒に・動きが ある 間だけ）
  stIdle: 2,          // 動きが ない 間は この 秒に 1回
  pingSec: 25,        // つながって いるかの 確かめ（秒）。サーバーは 部屋を 起こさずに 答える
  lostSec: 60,        // これだけ 何も 届かなければ つなぎ直す
  retry: [1, 2, 4, 8, 15],   // つなぎ直しを 待つ 秒（さいごの 数を くり返す）
  retryMax: 12,       // これだけ 続けて だめなら あきらめる（ソロで 遊べる）
  codeLen: 5,
  codeChars: 'ABCDEFGHJKMNPQRSTUVWXYZ23456789',
};
