# 地図（どこに何があるか）

出口は index.html（ビルドなし・ES モジュール）。three.js は assets/ から読む（ネットはいらない）。

## いまある物（土台①：世界・2つのカメラ・ソロの画面）
- index.html：画面のわく（タイトル・上の数・神さまのカード5わく・こびとのスティックとボタン）。字は data-t で game/data/text.js から入る
- game/main.js：はじまりと毎こまの流れ。S＝いまのようす（seed・role この端末の役・view いまの視点・solo・card）。newWorld(タネ)・setView('kobito'|'kami')・placePin(x,y)
- game/mapgen.js：**地図の計算だけ（three なし・同じタネ → 同じ地図）**。makeMap(seed, {W,H,roadWidth,roadBend,density}) → { tile, biome, nodes, roads, props, blocks, spawn }
  - nodes：home＋boss0〜3（四隅・biome＝lava/ice/jungle/ruins を入れかえ）＋common0〜1（左右・res＝wood/iron）＋rare0〜1（上下・res＝gold/crystal・名前は仮）
  - roads：ホームから8本（{ to, pts }＝1マスおきの点。コンベアや敵の道にも使える）
  - props：置く物（k＝種類）／blocks：通れない丸（x・y・r）／TILE・BIOME・walkable(map,x,y)
- game/worldView.js：地図のデータを箱にして置く（動かない物は batch で1回）。地面の色 GROUND・ROAD、物の形 SHAPES（1行＝[幅,高さ,奥行き,横,下からの高さ,奥,色]）。toWorld(x,y)・toTile(X,Z)
- game/kobito.js：こびとの動き（360度・海と丸に当たる）と仲間2匹がついてくる動き。位置は「マスの数字」
- game/models.js：動く物の形（ペンギン・ビーバー・カメ・コアの結晶・神さまのピン）
- game/views.js：2つのカメラ。set('kobito'|'kami', pos)・follow(pos, dt)・ground(画面の点)。影の範囲もここ
- game/ui.js：画面のわくの出し入れ（#app の class：title・v-kobito・v-kami・r-kami・slow）
- game/style.css：画面のわく。--top-h・--bot-h はカメラが読む（px の数字だけで書く）
- game/data/tune.js：**数字の表**（TUNE）と調整パネルの行（TUNE_ROWS）・決まりの数（RULE）
- game/data/text.js：**言葉の表**（言語ごと・いまは ja だけ）。t('名前')・?lang=
- engine/：あそび工房のボクセルエンジン（world-reroll 23c2c10 から写した：core・camera・grid・voxbatch・stick・tunepanel・fx・pace）。**ゲームの直しで engine/ は読まない・直さない**（直すなら【voxel】と相談）
- assets/three.887e3381.js：three.js を小さくした物（使える部品は T.Box/Plane Geometry・Mesh・InstancedMesh・Group・Standard/Basic/Lambert Material・Sprite など。ほかの部品を使いたいときは world-reroll の tools/slim-three.mjs で作り直す）。**読まない**

## 場面を呼ぶ URL
- ?scene=solo（こびと）・kami（神さま役の画面）・map（ソロの全体図）・なし＝タイトル
- &seed=数字（地図のタネ）・&dev=1（調整パネル・window.__k）・&lang=ja

## 確かめの道具
- node tools/check.mjs：地図の計算（そろう・8本・歩いて行ける）・400行・文法 →「点検 OK」
- python3 tools/playCheck.py：画面（歩く・海に出ない・全体図・カード・ピン・エラーなし）→「画面の点検 OK」
- python3 tools/shot.py [場面…] [--seed 数字] [--dev]：スクショを1枚にならべる（tools/out/shots.png）
- .github/workflows/check.yml：PR ごとに node tools/check.mjs

## まだない物（次の段）
- 土台②：2人の部屋（Cloudflare の Durable Objects・server/）と通信の口（game/net/）。送るのはタネ・こびとの位置（マスの数字）・ピン
- 敵・資源を集める・ビーバーとカメの仕事・コンベア・カードの中身・ボス・ホームの中（罠・装備）・セーブ・音
