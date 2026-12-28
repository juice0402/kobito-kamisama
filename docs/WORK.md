# 作業板（Claude と GPT で共用・始める前に読む・PR ごとには書かない）

## いまのリーダー
- Claude（Fable）  ← しょーくんが決める（12/28：Claude が土台・GPT が作り込み）。リーダーが根幹（設計・中心のコード）を持つ

## 持ち場（さわっている所）
- ここには書かない。開いている PR の一覧（題・本文の「さわるファイル」「受けわたし」）で見る

## 受けわたし（次の人へ）
- 12/28：土台①（世界・2つのカメラ・ソロの画面）と土台②（ふたりの部屋・通信の口）を置いた。次は中身の作り込み＝PR で持ち場を分ける（通信とサーバー〔game/net/・game/pair.js・server/〕をさわる PR は Claude が見る）

- 12/28：中身①（掘る・運ぶ・砲台・敵の波）を置いた。持ち場＝しくみ・同期・通信（game/sim.js の step・snap・load・game/net/・game/pair.js・server/）は Claude／中身の作り込み（game/data/tune.js の数字・game/simView.js の形・敵の種類・カードの効果・ボス・言葉）は GPT。sim.js に新しい物を足すときは「snap と load に入れる・tools/simCheck.mjs に1つ足す・game/data/net.js の NET.ver を上げる」

## しょーくんに聞くこと
- docs/PLAN.md の「まだ決まっていないこと」

## 決まったこと（新しい順・5行まで。古いのは docs/review/RULES.md へ）
- 12/28：地図は1枚・道8本（四隅ボス・左右一般資源・上下貴重資源）・毎回かわる地図・ソロはこびと中心・1ゲーム10分（docs/PLAN.md）
- 12/28：ボクセル 3D・縦持ち・Claude が土台、GPT が作り込み・記号 kobito
