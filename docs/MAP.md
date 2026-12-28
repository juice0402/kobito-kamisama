# 地図（どこに何があるか）

出口は index.html（ビルドなし・ES モジュール）。three.js は assets/ から読む（ネットはいらない）。

## トイボックス大作戦の入口
- ゲームの正式な呼び名と決定は docs/PLAN.md。以下の作業メモには旧称と通信の識別子も残る。kobito はパイロット、kami はオペレーター。
- game/toyRoom.js と game/toyRoom.css がホーム、あそぶ、ショップ、設定と結果。game/workshop.js は出発前の編成とワークベンチ。game/rendezvous.js が既存の部屋の中で準備と再戦の合意を扱う。
- game/art/room.webp は背景、stage.webp は出発・結果、tray.webp は4列のメニュー絵。game/figure/showcase.js は戦場と同じ造形の展示。game/figurines.js が回転、拡大と図録の操作。game/data/collection.js の並びに合わせたサムネイルが game/art/catalog.webp（10列）。項目追加時は模型と一覧の順をそろえる。
- game/profile.js が端末のメダル、解放、発見とマイセットを toybox.room.1 に保存。従来の編成保存は別途維持。game/materials.js が産地別の4枠をネジ、歯車として合算。game/data/net.js は k10。準備、役割交代、初期サポート、ヘルメットの番号も両端末で同じ版を使う。
- tools/toyCheck.mjs は simCheck.mjs から、tools/roomCheck.py は playCheck.py から動く。ふたりの準備・再戦・役割交代は tools/pairCheck.py。

## フィギュアの試作（標準の描画）
- 造形の基準は比較動画 TinKing-3D.mp4 の右側。黄・紺・アイボリーのつや消し、丸い面、動く小物を使う。動画ファイルはゲームに含めない。
- game/figure/stage.js が地図と sim の状態を読む。敵の姿勢、砲身、ふた、破片や光は表示専用。攻撃予告と着弾は sim に合わせる。俯瞰では通常兵と小さな野良を描かない。
- game/figure/king.js は王冠、ひげ、歯車の盾、ハンマーとゼンマイを備えたブリキ王の関節と動き。地域ごとのボスはこの試作では同じ模型を使う。cast.js はこびとと仲間、toys.js は兵・中隊長・野良。
- game/figure/field.js は地形・道・木・資源。workshop.js は城とおもちゃ箱・砲台・罠・設備。shape.js は面・法線・頂点色、batch.js は静物の区画分け、可動部品の InstancedMesh と接地影。
- ?scene=solo&seed=7&perf=1 で地上、?scene=map&seed=7&perf=1 で俯瞰。game/figure/meter.js が毎秒の描画枚数、直近の描画回数と三角形数を出す。旧模型を比べるときは &art=classic を足す。
- node tools/figureCheck.mjs は模型の予算と描画前後の便りの一致を点検。tools/figureCheck.py は playCheck から実行。戦闘24体に描画だけの48体を足して比較する。仮想 Chromium の値と実機の速度・発熱の記録は分ける。

## いまある物（土台①：世界・2つのカメラ・ソロの画面／土台②：ふたりの部屋）
- index.html：画面のわく（タイトル・上の数・神さまのカード5わく・こびとのスティックとボタン）。字は data-t で game/data/text.js から入る
- game/main.js：はじまりと毎こまの流れ。S＝いまのようす（seed・role この端末の役・view いまの視点・solo〔false＝ふたり〕・card・pin）。newWorld(タネ)・setView('kobito'|'kami')・placePin(x,y,fromNet)・sendPos・resync
- game/mapgen.js：**地図の計算だけ（three なし・同じタネ → 同じ地図）**。makeMap(seed, {W,H,roadWidth,roadBend,density}) → { tile, biome, nodes, roads, props, blocks, spawn }
  - nodes：home＋boss0〜3（四隅・biome＝lava/ice/jungle/ruins を入れかえ）＋common0〜1（左右・res＝wood/iron）＋rare0〜1（上下・res＝gold/crystal・名前は仮）
  - roads：ホームから8本（{ to, pts }＝1マスおきの点。コンベアや敵の道にも使える）
  - props：置く物（k＝種類）／blocks：通れない丸（x・y・r）／TILE・BIOME・walkable(map,x,y)
- game/worldView.js（旧描画）：地図のデータを箱にして置く（動かない物は batch で1回）。地面の色 GROUND・ROAD、物の形 SHAPES（1行＝[幅,高さ,奥行き,横,下からの高さ,奥,色]）。toWorld(x,y)・toTile(X,Z)
- game/kobito.js：こびとの動き（360度・海と丸に当たる）と仲間2〜3匹がついてくる動き。位置は「マスの数字」。stepRemote(dt)＝相手の画面用（K.net に届いた位置へなめらかに）
- game/sim.js：**世界の しくみ（計算だけ・three なし）**。createSim(map, TUNE) → sim。sim.s＝いまの ようす（phase 0 あそび中・1 負け・2 勝ち／hp ホームの 体力／wave・left 波／res [木材, 鉄, 金鉱石, 水晶]／piles 資源の 山／enemies／turrets／bv ビーバー／shots・ev＝その こまの できごと）
  - 動かす 端末：sim.step(dt, {kx,ky,bx,by})・sim.mine(x,y) 掘る・sim.vein(x,y) そばの 資源・sim.canBuild(x,y)（'' か わけの 名前）・sim.build(x,y) 砲台
  - 写し（神さま役）：sim.load(便り)・sim.mirror(dt)。送る 形は sim.snap()（数字だけ・k:'st'）
  - 以前の 中身（#3）：資源の そばで 掘る → 山 → ビーバーが 道を 通って ホームへ → 鉄で 砲台 → 敵の 波（四隅の 1つ目の 道から）→ 5波 しのぐと 勝ち（ためし）・ホームの 体力 0 で 負け
- game/simView.js（旧描画）：sim を 映す（敵・砲台・資源の 山・ビーバーの 荷物・弾の 光・ぽんと 出る 印）
- game/models.js：動く物の形（ペンギン・ビーバー・カメ・コアの結晶・神さまのピン）
- game/views.js：2つのカメラ。set('kobito'|'kami', pos)・follow(pos, dt)・ground(画面の点)。影の範囲もここ。全体図は陸地と画面の比率で俯角を調整。横長のときは北を右にして投影とタップをそろえる。地上は短辺のマス数と TUNE.tilePx で近づきすぎを防ぐ
- game/controls.js：固定スティック。こびとの攻撃はボタンを押した瞬間に足元へ砲台を1基投下。無料。置けないときは理由を表示。神さまのカードは指で場所を指定・端へ戻して取り消し。game/icons.js：拠点、扉、合図、資源、砲台、罠などの共通絵と、金属枠・スティックの部品。起動時に一度だけSVGの絵を登録し、表示は参照を切り替える。
- game/ui.js：画面のわくの出し入れ（#app の class：title・v-kobito・v-kami・r-kami・slow）
- game/style.css：画面のわく。--top-h・--bot-h はカメラが読む（px の数字だけで書く）
- game/data/tune.js：**数字の表**（TUNE）と調整パネルの行（TUNE_ROWS）・決まりの数（RULE）
- game/data/text.js：**言葉の表**（言語ごと・いまは ja だけ）。t('名前')・?lang=
- engine/：あそび工房のボクセルエンジン（world-reroll 23c2c10 から写した：core・camera・grid・voxbatch・stick・tunepanel・fx・pace）。**ゲームの直しで engine/ は読まない・直さない**（直すなら【voxel】と相談）
- assets/three.887e3381.js：three.js を小さくした物（使える部品は T.Box/Plane Geometry・Mesh・InstancedMesh・Group・Standard/Basic/Lambert Material・Sprite など。ほかの部品を使いたいときは world-reroll の tools/slim-three.mjs で作り直す）。**読まない**

## ふたりの部屋（土台②・**大事な所＝さわったら pairCheck を回す**）
- **世界を動かすのはこびと役の端末**。神さま役は見るだけ＋指示を送る（これから足す敵・資源なども、計算はこびと役・神さま役は写し）
- 相手に届くのは数字だけ：役・地図のタネ・こびとの位置（x・y・f 向き・m 歩いているか）・ピンの位置。**字や声は送らない**（連絡 B7）
- game/net/link.js：**通信の口（差しかえられる形）**。ゲームはここの名前だけ使う＝create・join(コード)・leave・role(役)・go(タネ)・pos(位置)・world(知らせ)／link.s（code・you・host・phase・seed・run・seats・on・busy・err）／onChange・onPos・onWorld。切れたらつなぎ直す（同じ席にもどる）。つながらなければ err='down' → 画面に「いまは部屋を作れません。ソロで遊べます」（連絡 B5）
- game/pair.js：部屋の画面（作る・コードで入る・QR・役・はじめる・出る前の確かめ）と、ゲームの間のつなぎ（start・stop・mate・resync）。招待は「この住所＋?room=コード」
- game/data/net.js：通信の数字（NET）。**送る中身を変えたら NET.ver を上げる**（ちがう版どうしは同じ部屋に入れない）
- game/qr.js：QR を作る計算だけ（world-reroll から写した）
- 世界の知らせ（link.world、2000字まで）は下の k9 を参照。送信間隔は NET.stHz、静かなときは NET.stIdle 秒。
- server/（kobito-api＝Cloudflare Workers＋Durable Objects）：src/logic.js＝部屋のきまり（計算だけ・席2つ・合鍵で同じ席にもどる・役はいつもちがう・はじめるのはホスト・30分だれもいなければ消す・部屋を作る回数の上限）／src/room.js＝部屋1つ（つなぎは休める形・ping は部屋を起こさずに答える・位置と知らせは読まずに保存せずに通すだけ）／src/index.js＝入口（/v1/health・POST /v1/rooms・/v1/rooms/<コード>/ws・ほかは試しのページ）／test/＝きまりのテスト
- 2台でためすページ：https://kobito-api.juice-juice-0402.workers.dev （main に入ると .github/workflows/server.yml が出す。リポジトリの Secrets＝CLOUDFLARE_API_TOKEN・CLOUDFLARE_ACCOUNT_ID が要る）

## 出発と戦闘（k9）
- game/data/builds.js はこびと・神さま・装備・カードの台帳。ID は配列順。game/workshop.js、workshop.css が出発準備と旅の中のメニュー。端末ごとの編成と攻略順だけ kobito.workshop.build.1 に保存。既存の保存領域には触れない。ソロの作戦中は停止、加護・信仰の選択中は進行。ふたりのときは常に進む。
- game/roleUi.js と role.css は役別の表示と手札の棚。手札は設備6＋奇跡2。5枚ずつ戦闘・支援・基本の3段。つみき砲・採掘機・ベルト・強化・移設・ばね罠は全員共通。強化は対象を指で押したときに費用を表示。game/supportView.js は設備の模型、加護の輪、砂ぼこり、ベルト。
- game/adventure.js は trip（地域・巨人戦・妨害）。こびとが未開戦の地域の攻略順を決め、神さまはピンで提案。巨人は半分で加速し攻撃範囲が広がる。予告範囲に残ると短い減速と採取中断。灯台で解除、守護とバリアで防御。巨人の工房到達で即敗北。
- game/arsenal.js は足元に無料投下、罠、仲間、つみき砲と攻撃塔。こびとに直接の通常攻撃はない。左は砲台、右は敵の道や野良の巣で使える罠。どちらも押した瞬間に足元へ置き、直下のボタンで装備を切り替える。仲間は全自動で追従・戦闘・運搬。戦場に仲間の状態欄は出さない。タレットとつみき砲は各3基から。工房付近は投下時に自動保護。コイン→道具で保護を個別に切替。未保護の古い順に回収。全基保護なら投下しない。回収と上限時の入替は装填・故障・妨害の待ち時間を引き継ぐ。ベルトには乗らない。
- game/economy.js はお金・信仰・加護・合図・指示の検証。誰が倒してもこびとの財布に一度だけ加算。工房付近でコイン強化、レンチ Lv.2 から連射か貫通に進化。個別の旅の状態は持ち越さない。
- game/industry.js は建築と生産。基本資源は木と鉄。金鉱石と水晶は上位建築・強化用で、採掘機やベルトの対象外。ビーバーなしでも産地から自分で運べる。採掘機は Lv.4 自動転送、Lv.5 枯渇後の低速生産。手で端材も拾える。産地から工房までのベルトは固定で木・鉄だけ搬送。支援は同じ種類を重ねても最大値だけ。
- game/data/captains.js は kind 4〜13 の中隊長の台帳と抽選。game/captains.js は弱点・接触・妨害・召喚の判定。game/captainView.js は外装・全体図の印、game/battleFx.js は地面の予告・雷・コア。強制設備はなく、こびとは移動で接触（離れて再度）、神さまは札を外して本体または印をタップ。違う役で追撃すると追加ダメージ。近くの兵も巻き込む。
- 最初は通常兵のみ、以後は直前の隊長を除き、増援型を同じ隊で重ねない。上限と能力値は game/data/tune.js。設備への妨害は短時間に制限。tools/captainCheck.mjs（simCheckから呼ぶ）で単独・協力・全組合せを点検。追加時は6条件と実機の視認性・負荷を別途確認。

## 道から外れた場所と進軍

- game/data/farm.js の番号は通常6種、強化6種、大型3種。game/farm.js が地図のタネから地上の巣を決める。道、海、広場、採取場、障害物の中心には置かない。近場の足跡をたどり、巣のそばで移動・投下・罠を使って交戦。野良を挟んで砲台の反対側に回ると砲撃が強まる。通常の再出現は38秒、強化は88秒。再出現時に交戦を解除。背景の敵は時刻で管理し、離れても道路の戦闘は進む。
- お金はこびとの工房強化、基本素材は神さまの建築に即時加算。手掘りの採取品は今までどおり運んで納品する。同一強化は50秒を上書き。赤は連射、青は再設置と故障復帰、金は撃破収入、緑は手掘り、紫は仲間、白は移動。数値は game/data/tune.js。
- 大型は1か所。工房への接近中、巨人の進軍中は新規出現を保留。恐竜は今回の出発中の砲力、貨物列車は3両それぞれに報酬と完破時に貴重資源、UFOは吸い出した木・鉄と復帰強化。UFOが逃げると吸い出した分は埋蔵量に戻す。いずれも勝利には不要。
- game/march.js は兵の3列進軍、混雑と役割に応じた横移動、短い追跡・妨害・修理・跳躍。game/farmView.js は野良の模型、足跡、強化の印、危険予告、硬貨。game/simView.js は砲口と反動、使い回す弾・破片。game/battleFx.js は地上の短い撃破音。演出は通信に乗せない。
- 第2地域以降、先頭の通常兵がときどきモグラに変わる。潜っている間は直接狙えない。こびとの足音、罠、支援設備への接近で一度だけ掘り出せる。見送ると工房前で浮上。神さまには既存の u の alert と sector で工房側の危険だけを知らせ、個別の位置や数は送らない。
- tools/farmCheck.mjs は simCheck から実行。node tools/farmBalance.mjs 60 は序盤2分の方針比較と敵24体を補充する3分相当の負荷試験。移動速度は実装と同じで、障害物を避けるマス経路の概算。指の操作や実機の描画は測らない。

## ふたりの同期（NET.ver k9）
- 計算を確定するのはこびと役。神さまから pin（座標）、hand（地図のタネと手札8枚、神さまの番号。初回のみ）、cmd（seed、seq、op）。同じ出発で受理済みの番号は再実行しない。失敗は denied。op は [0,カード,x,y]（移設は元の座標2つも追加）、[1,加護]、[2,信仰の選択,抽選番号]、[3] つみき砲回収、[4,隊長ID,x,y]。地域選択はこびと役が行う。
- game/state.js が st の snap / load。seed を照合し、a は時刻・勝敗・工房・波・資源・進捗・納品累計、b はビーバー、p は産地の山。座標対は x と y を各10倍して丸め x×2048＋y にまとめる。tw は砲台の位置と種類・強化・発射・故障・向き、tr は罠の座標×4＋種類。u に選択中の罠の枠と両枠の再使用時間を含める。
- e はボスと中隊長だけ、7数ずつ（id・道・進み×10・体力×100・最大体力・種類・停止秒×10）。c は隊長と設備への妨害。通常兵と分裂した子の座標、待機列、個数、弾道、粒子を送らない。神さま側の情報は危険度、道の区間、砲身の向き、発射の印など。
- f は恐竜の砲力強化（この旅だけ）、交戦中フラグ、6種の強化と再出現の絶対時刻（0.1秒単位）。大型のみ出現回、退場時刻、代表位置、残耐久の合計、残り両数、予告を追加。通常・強化対象の個々の位置、挟撃の向き、砲台の保護指定は地上端末だけ。神さまは強化の巣を同じタネから描き、再出現は時計と写しで確認。
- v は人選・妨害・手札・攻略順・装備・採掘機・攻撃予告など。u は収支・信仰・加護・装備構成・設備・残量・お願い・受理番号など。神さま再接続は絶対値の写しを再送。こびと側がページごと消えた場合のセーブや役割移行には使えない。

## 進行
- 近づくと自動採掘。納品累計で該当の数を光らせる。ビーバーは自動運搬し、カメはこびとを追いながら射程内の敵に自動射撃。
- 四隅から地域ごとに4〜7中隊。攻略はおおむね7〜15分。地図のタネで大群・速攻・重装・増援を抽選。後半ほど増員し、出現間隔を短縮。早く倒すと次の隊も早く来る。
- 最後の巨人を倒すとその地域のコアが壊れる。巨人がホームに届くと負け。上端は1列。両視点の左上は工房の絵と拠点HP（s.hp / TUNE.homeHp）。こびと個人に体力・ダウン・復帰待ちはない。ウェーブ・次の中隊・撃破数は表示しない。
- 合図は定型8個だけを表示。選んで地面をタップ、送る前は取り消し可。こびとのコインから工房・道具・作戦、神さまの加護から支援・設備・作戦を開く。地域の攻略数は作戦で確認。
- game/worldView.js で拠点の芝・花・8本の道に続く飛び石も静物にまとめる。game/battleFx.js は未攻略のコア周辺に地域色の淡い光を重ね、攻撃予告を手前に描く。地形の判定や通信は共通のまま。

## 場面を呼ぶ URL
- ?scene=solo（こびと）・kami（神さま役の画面）・map（ソロの全体図）・なし＝タイトル
- &seed=数字（地図のタネ）・&dev=1（調整パネル・window.__k）・&lang=ja・?room=コード（部屋に入る）・&api=住所（部屋のサーバーを変える）

## 確かめの道具
- node tools/simCheck.mjs：しくみ（掘る・運ぶ・砲台・波・勝ち負け・写しが そろう・便りの 大きさ）→「しくみの 点検 OK」
- node tools/simCheck.mjs --balance：鉄の納品で各道に5基ずつ建てる200地図の試算（ゲーム内の秒数・地域ごとの同時出現ピーク）
- tools/economyCheck.mjs は simCheck から実行。node tools/runBalance.mjs 200 で設備と育成を併用する戦略を比較。採掘・投下位置を直接指定し、移動・操作時間とソロの全体図の減速を除く。
- node tools/check.mjs：地図の計算（そろう・8本・歩いて行ける）・400行・文法 →「点検 OK」
- python3 tools/playCheck.py：画面（歩く・海に出ない・全体図・カード・ピン・エラーなし）→「画面の点検 OK」
- python3 tools/shot.py [場面…] [--seed 数字] [--dev]：スクショを1枚にならべる（tools/out/shots.png）
- (cd server && npm test)：部屋のきまりのテスト
- python3 tools/pairCheck.py：ふたりの点検（手元のサーバー wrangler dev＋2つの画面：作る・入る・役・はじめる・同じ地図・位置・ピン・読みこみ直し・やり直し・出る・サーバーがないとき）→「ふたりの点検 OK」。先に (cd server && npm ci)
- .github/workflows/check.yml：PR ごとに 上の4つ

## まだない物（次の段）
- 恒久解放・こびと側の途中セーブ・設備ごとの分岐進化・音・設定の画面（ロゴ＝連絡 B8）
- 数字は game/data/tune.js（掘る・運ぶ／砲台／敵の波）。?dev=1 の 調整パネルで ためせる
- 自動のマージの係（reroll の形を写すのは司令塔と相談）
