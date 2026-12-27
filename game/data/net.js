// ふたりの 通信の 数字（サーバーは server/・部屋の きまりは server/src/logic.js）
export const NET = {
  api: 'https://kobito-api.juice-juice-0402.workers.dev',   // 部屋の サーバー（試しの ページが 同じ 場所に あるときは そこを 使う）
  ver: 'k1',          // 通信の 版：送る 中身を 変えたら 上げる（ちがう 版どうしは 同じ 部屋に 入れない）
  hz: 10,             // こびとの 位置を 送る 回数（1秒に・歩いている 間だけ。止まったら 1回 送って 休む）
  pingSec: 25,        // つながって いるかの 確かめ（秒）。サーバーは 部屋を 起こさずに 答える
  lostSec: 60,        // これだけ 何も 届かなければ つなぎ直す
  retry: [1, 2, 4, 8, 15],   // つなぎ直しを 待つ 秒（さいごの 数を くり返す）
  retryMax: 12,       // これだけ 続けて だめなら あきらめる（ソロで 遊べる）
  codeLen: 5,
  codeChars: 'ABCDEFGHJKMNPQRSTUVWXYZ23456789',
};
