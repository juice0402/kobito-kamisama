# 地図（どこに何があるか）

出口は index.html（ビルドなし・ES モジュール）。three.js は assets/ から読む（ネットはいらない）。

## トイボックス大作戦の入口
- ゲームの正式な呼び名と決定は docs/PLAN.md。以下の作業メモには旧称と通信の識別子も残る。kobito はパイロット、kami はオペレーター。
- game/toyRoom.js と game/toyRoom.css がホーム、あそぶ、ショップ、設定と結果。game/workshop.js は編成とワークベンチの入口。game/loadout.js と game/loadout.css は出発前の2役の編成。?scene=prep で直接開き、枠ごとに候補を6件ずつ表示。パイロットは戦場の左からタレット2・罠2、バディは別段。罠は data/traps.js の offensive・support で攻撃・妨害・強化に絞り込む。オペレーターは data/builds.js の pageCards から戦闘・支援の手札を再現し、共通の2枠を固定表示。選択中の枠・絞り込み・変更後の強調は保存しない。tools/roomCheck.py で配置・入替を点検。game/rendezvous.js が既存の部屋の中で準備と再戦の合意を扱う。
- 絵はぜんぶコードから作る（AI の絵・外の素材は置かない＝しょーくん 12/29）。おもちゃ部屋の背景は game/figure/roomArt.js（窓、机、棚を立体で組んだ縦横の静止画）、結果の画面の空と丘は game/toyRoom.css の .final .hill、メニュー絵は game/art/menu.webp（4列×2行・tools/voxelSheet.mjs --menu で模型から焼く・並びは同ファイルの MENU と .a0〜.a7）。game/figure/showcase.js は戦場と同じ造形の展示。game/figurines.js が回転、拡大と図録の操作。game/data/collection.js の並びに合わせたサムネイルが game/art/catalog.webp（10列）。項目追加時は模型と一覧の順をそろえる。
- game/profile.js が端末のメダル、解放、発見とマイセットを toybox.room.1 に保存。従来の編成保存は別途維持。game/materials.js が資源4種類（つみき・ネジ／歯車・ビー玉＝産地別の4枠）の払い方：種類ごとに払う（まとめ払いなし・1/2）。値段の字 priceText・値段の札 payHtml（資源の絵 res0〜res3＋数）。game/data/net.js は k26（入江・床扉・特殊襲撃と自由に移動する中隊長・ボスの巡回、追跡と帰還、岬の巣）。準備、役割交代、初期サポート、ヘルメットの番号も両端末で同じ版を使う。
- tools/toyCheck.mjs は simCheck.mjs から、tools/roomCheck.py は playCheck.py から動く。ふたりの準備・再戦・役割交代は tools/pairCheck.py。

## 最初の遠征から防衛まで（Toybox-First-Route）

- 通常の56×92で有効（48×80 より小さい調整用の地図は通常の抽選）。例は ?scene=solo&seed=7&corner=3 。corner は0北西、1北東、2南西、3南東。ソロでのみ初回の方面を指定でき、保存済みの編成は書き換えない。タネ30の90秒試遊とは別。
- game/mapgen.js → game/routePlan.js でトイベースの南口から四方向それぞれの近い産地、巣、合流点を選ぶ。最初のタレットは草地と道路で設置可能。道の到着前の区間へ届く位置を優先。通路に木・岩を置かない。描画用の飾りを減らしても巣と試遊の乱数列をずらさない。
- game/firstRoute.js が既存の通常6枠を再配置。内陸の強化6枠と大型の候補は両側の導線を避けて先に確定。初回だけ群れの先頭と貯金箱を手前に出す。ゲーム中に進路を変えても巣はそのまま。通過・撃破の強制なし。最初の1基は敵が到着する前に寿命が来るため、帰還後の置き直しで防衛を試す。game/arsenal.js は入替用に最後の1枠を自動保護から外す。自分で全基を保護することはできる。
- game/routeView.js と game/figure/stage.js で足跡、採取、運搬、初回の工作、トイボックスの予告。オペレーター側の工場は荷物を含めず実費と納品後の共用ネジで判定。ゲーム中の画面に手順や秒数は表示しない。
- k14 の st.j は最初の方面（下位2ビット）と発見済み産地（次の2ビット）の絶対値。初打で発見。移動中の荷物は従来の b と u の手荷物。通常の巣や個体の座標は追加しない。以前の版との混在は不可。
- node tools/routeCheck.mjs は標準タネ1〜1000の通行、射程と巣の間隔、実時間の戦闘・帰還・設備・再送を検証。python3 tools/playCheck.py から routeCheck.py で WebGL の描画差分と操作部を検証。初見の人が何を選んだかは別途観察する。

## 90秒の防衛ごっこ（Toybox-Coop-v1）

- あそぶ → 90秒の練習。直接開く場合は ?scene=coop&test=3 。1は従来の隊列と猶予、2はA〜C、3はA〜D。ふたりは部屋を作った側が作戦を選び、準備と再戦に引き継ぐ。練習ではメダルを付けず、被害だけ表示。通常は従来の初回35秒・4地域で、比較用の地図は流用しない。
- game/coop.js はタネ30の第2地域で0秒のクマ、15秒の追いつく隊、35秒の赤い電池と増援、55秒の鼓笛隊と磁石、90秒の判定を作る。既存の待機列と同時数を優先。強化は危険時に延期。練習の備え付けは常設の攻撃塔1基で、パイロットの枠を使わない。練習は同じ時計を保ち、Dの案内は計算した秒数だけ出す。次の出現時刻への効果は本編で比較する。
- 本編は風船クマと速い兵のいる非ボス中隊だけが対象。道の節点数と通常速度で合流を逆算し、出現間隔だけ調整。上限、距離、次の予定に余裕がなければ従来順。踏切は印で、当たり判定や加点はない。
- 先に触ると3、2.6秒の間に相棒が続くと7。オペレーターの再入力は1.8秒後。ばねと巻き込みは連携扱いにしない。game/coopView.js が P／O の輪・星・踏切と任意の寄り道を描く。game/figure/toys.js が切れたひもと太鼓の枠、空の電池入れを描く。効果音は各端末で生成。
- 待機列と進軍中の敵がゼロになったときに準備時間を一度だけ計算。ボスは人数から除く。早期殲滅でも方向の予告6秒を削らない。巻きカギは保留。
- k14。パイロットだけが判定。st.z は処理済み中隊、初回クマIDと登場時刻、最新の連携成立番号・対象ID・地点・時刻、踏切の道番号＋1、準備終了時刻。時刻は0.1秒。c の破損欄は下位1ビットが破損、上位が発動回数。初回、復帰、重複、古い演出は鳴らさない。ready に練習番号、固定地図での st・hand・cmd に出発番号を付ける。
- node tools/coopCheck.mjs（simCheckにも組み込み）、node tools/runBalance.mjs 50 1（末尾を2、3に変更して比較）、python3 tools/pairCheck.py で点検。人同士では同じ編成で先に止める場合と踏切まで待つ場合を交代し、合図だけでも遊ぶ。5秒以上手が止まった理由と、どこで相棒に助けられたかをそれぞれ聞く。

## ボクセルのおもちゃ（標準の描画）
- game/figure/atmosphere.js はパイロット周辺の4×4区画にタネから飛び場を決め、草地の蝶、海のカモメ、密林のホタル、氷雪の結晶、溶岩の火の粉、遺跡の紙テープをひとまとめに描く。夕暮れに草地もホタルに交代。接地影の材料を共用し最大1回・96三角形。game/battleFocus.js の uBreeze は地形の頂点だけに雲の影を落とす。全体図・交戦・ボス戦・襲撃予告・特殊襲撃・練習・視差効果を減らす設定では休む。
- node tools/atmosphereCheck.mjs は風の再現、昼夜、6つの場所、予告と配列の再利用を検査。node tools/renderBudget.mjs は出撃・交戦・大群・全体図の描画量と共有状態が変わらないことを検査。
- game/main.js は起動時のホームと編成で地図・試合・地形の模型を生成しない（S.map、sim、S.world は初回出撃前は null）。比較用の旧描画は art=classic のときだけ読み込む。game/seedMenu.js の下見は game/figure/prepare.js の islandLoader が持つ未使用の地図を使い、同じシードと地形設定で1試合だけ出撃に渡す。使用後の地図と sim は毎回作り直す。同一条件の再戦で使い回すのは静的な地形の模型のみ。
- game/figure/field.js の fieldPlan は下見中の空き時間に道・庭・海岸・列ごとの地形を分けて準備する。完成前の出撃ではその続きから作り、シーンへの追加は出撃のときだけ。番号変更・ホームに戻る・画面を隠すと下見の予約を取り消す。見本を同期で描く道具は従来通り buildField を呼べる。
- game/figure/army.js が次の隊で使う兵の型・輪郭と分解用の面を順に用意。兵の実際の出現や向きは sim から読み、全体図には通常兵を追加しない。batch.js は本体と縁取りの投影計算を共用し、外接球の判定は個別に行う。一斉出現時の InstancedMesh の生成・拡張は1フレームに各型1回。node tools/prepareCheck.mjs で下見の中断・再開、直接生成との一致、型の再利用と一斉出現を点検。
- game/figure/visibility.js の terrainBands は東西5マス、南北4マスの区画の実際の端を測る。南からの視点では列ごとに必要な区画の面だけ、東からの全体図では東用の面を選ぶ。どちらも BufferGeometry の drawRange を使う。カメラの角度や方位を変更する場合は engine/camera.js と合わせて投影範囲を確認する。
- 同ファイルの faceRanges と projectPart は可動模型の面を向きで分け、型ごとに見える範囲の和を使う。ふちどりは裏向き。分解には元の面の並びを使う。node tools/renderBudget.mjs は描画量・地形の見切れ・縦横の視点変更を検査（figureCheck.py からも実行）。GPUの速さは別途実機で確認。
- game/arsenal.js の atFeet は投下ボタン4つの足場をまとめて調べる。実際に押したときは毎回再判定。移動・攻撃も離れた候補から先に除き、境界や同順位の扱いは従来通り。
- 造形の基準は比較動画 TinKing-3D.mp4 の左側。黄・紺・アイボリーの積み木に段差と面ごとの陰影を付け、関節は連続的に動かす。動画ファイルはゲームに含めない。
- game/figure/stage.js が地図と sim の状態を読む。敵の姿勢、砲身、ふた、破片や光は表示専用。攻撃予告と着弾は sim に合わせる。俯瞰では通常兵と小さな野良を描かない。
- game/figure/scenery.js は既存の木・岩を四地域の目印に置き換え、道の直線に浅い池と木橋を描く。地図・当たり判定はそのまま。草地の小花は天面だけ、近くの花は立体。
- game/skillArc.js と skillArc.css はスティックを中心に下側へタレット2枠・罠2枠を並べる。game/roleUi.js は押し面・模型・各罠の残り時間（arsenal.trapDelay と trapCd）。合図は従来の印ひとつ。supportView.js は進軍区間の砂ぼこり、controls.js と figure/blueprint.js は有効な建築候補の模型を指を離すまで表示。
- game/figure/gardens.js の plots は判定用タイルの複製に、verge.js が実際に塗る道の土・橋・池・床扉を記録する。巣の柵は端と支柱の見える範囲まで草地の向きを選び、空きがなければ置かない。巣の復活で回さない。花壇の垣と巣石も確認する。FIELD_SEEDS=1000 node tools/fieldReadability.mjs で道の四角形との重なりと共有状態を点検。
- game/figure/duel.js の health は地上で敵だけに赤い残量を最初から表示。枠と残量は各1面を共用。batch.js の healthPlane で手前の模型と重なりにくくする。全体図は従来通り負傷した中隊長・ボスだけに残量を表示。toys.js の走る敵の赤い鉢巻きは野生のネズミに付けない。
- game/figure/outline.js と batch.js は裏向きに広げたボクセルの面を視線に沿って地面近くに置き、赤い敵と水色のワイルドトイの外周を描く。breakup.js が表示中の模型の姿勢を控え、撃破・時間切れ・入替のときだけ同じ積み木を再利用して分解する。通常兵と野生の破片は最大30個。砲台・中隊長を含めても最大40個。ボスの分解は別枠。工具や砲身の分解、視点切替、画面外移動を tools/breakupCheck.mjs で点検。
- game/figure/celebration.js は連携の反動とボス登場・変形・分解、coopView.js はふたりの光。ホームの机は toyRoom.js がタップを受けて showcase.js と cast.js で反応する。tools/polishCheck.mjs と polishCheck.py で模型・操作を点検。
- game/figure/king.js は王冠、ひげ、歯車の盾、ハンマーとゼンマイを備えたブリキ王の関節と動き。regents.js で別の3体と王を選択し、戦場・全体図・コレクションで同じ関節を動かす。cast.js と blocks.js はパイロットとバディ、toys.js は兵・中隊長・ワイルドトイ。
- game/figure/field.js は地形・道・木・資源。workshop.js は城・砲台・罠・設備。voxel.js は積み木の露出面を長方形にまとめ、同じ段数の型を再利用。shape.js は面・法線・頂点色、batch.js は静物の区画分け、可動部品の InstancedMesh と接地影。
- game/figure/verge.js は道ばたの土・草・段差（絵だけ・判定には書かない）。**地面の物は、映らない面を作らない**：戦場のカメラは南の上（縦）か東の上（横長の全体図）から見るだけなので、底・北・西の面は置かない（voxel.js の ground()・field.js の岸と草花も同じ）。同じ色が続く1/4マスは長方形にまとめ、12マスの区画はまたがない。カメラの向きを足すときは ground() と verge.js・field.js の岸を直す。
- 重さ（12/30・タネ7・390×844）：地形の三角形 73,332 → 47,718（−35%・うち道ばた 46,762 → 25,402）。1こまに描く三角形は 地上 68,278 → 50,266・全体図 114,446 → 88,832（島を広げる前の main は 51,724・89,394）。見た目は3つのタネ×縦・横・iPad の126枚で1ピクセルも変わらない。node tools/check.mjs が道ばたの上限（30,000）と面の向きを見る。
- 重さ（12/30 #11 のあと・タネ7・390×844・敵24体の混戦）：1こま 91,556 三角形・105 回の描画（#11 の前は 79,868・76）。ふえた分はほぼ敵のふちどり（outline.js＝敵の模型と同じ数の面をもう1回描く・24体で 約19,000 三角形と 26 回）。当時の地形は field.js の seen() が底・北・西を向いた面を自動で落とす（53,042 → 49,528・126枚で1ピクセルも同じ）＝地形に物を足すときに面の向きを気にしなくてよい。実機で重いときは、まずふちどりを見る。
- 見やすさの決まり（12/30・CLAUDE.md の「決まったこと」）の置き場所：敵の色＝figure/toys.js（黄色を使わない・tools/lookCheck.mjs が見る）／ふちの色＝figure/outline.js（敵と中隊長は濃いえんじ・ワイルドトイは水色）／自分の足元の白い輪＝figure/cast.js の footRing（足が遅い間は s.trip.ice を見て、むらさきの粒 → 白い粒が時計まわりにうまる。字は出さない・tools/ringCheck.mjs）／空と海と光が時間で変わる＝figure/daylight.js（段階は raids.js の pressure・main.js が毎こま呼ぶ・?dev=1 では __k.hours(sim,1000) で今の段階へ飛ぶ）／トイベースのランプと旗（倒したボスの数・襲撃の前の点滅）＝figure/base.js／木・岩・目印の小物をいつも落ちついた色に＝figure/batch.js の decor（battleFocus.js の sceneryMaterial の calm）／中隊長の赤い面と当たり判定＝captainView.js の captainSignals（名前の札は出さない・S.labels は模型の上）／置けないときのボタンの色＝skillArc.css の .poor。
- ?scene=solo&seed=7&perf=1 で地上、?scene=map&seed=7&perf=1 で俯瞰。game/figure/meter.js が毎秒の描画枚数、直近の描画回数・三角形数・3Dの描画倍率を出す。旧模型を比べるときは &art=classic を足す。
- game/main.js は既存の pace.step でフレーム間隔を決める。通常のボクセル表示中だけ game/figure/pressure.js が実際の描画間隔を計測し、襲撃の予告・進軍が2方向以上なら早めに3Dの画素数を調整する。復帰は挟撃が終わってから。ボタン、2D予告、判定と共有状態はそのまま。旧描画は従来の調整を使う。
- 同じ pressure.js の「効き目の見きわめ」（12/31・Claude）：下げても速くならない端末（省電力で毎秒30コマに止められている・計算のほうが重い）を粗いままにしない。いちばん下の段でもまだ遅いとき、下りる途中（15秒以内）に見た速さとくらべ、1割も伸びていない段まで戻して、しばらく下げない（1分 → 2分 → 4分 → 8分）。戻して1割より遅くなったら下の段へ帰り、その試合ではもう試さない。下げない間に15%より遅くなったら、待たずにもう一度ためす。試合が終わると、まっさらに戻る。node tools/pressureCheck.mjs（にせの時計・11場面・check.mjs から回る）が見る。pressure.js をさわったら、場面を足す。
- game/figure/batch.js は戦場の兵・中隊長と接地影の分割を抑え、outline.js は面の向きを分類した後で位置と色が同じ角をまとめる。node tools/miniCheck.mjs は倍率の追従と縁の全頂点を確認。node tools/renderBudget.mjs はタネ7・縦横の2方向24体と追加表示48体を含む。tools/figureCheck.py で768×1024・倍率2の画面を検査。実機FPSと発熱は端末で別に確認する。
- ホームは game/figure/showcase.js の台座・主役・バディを毎回描き、部屋は画面比に合う静止画1枚を使う。tools/room/blocks.py は積み木と塗装、toys.py は小物、build.py は部屋・カメラ・光。背景を直したらリポジトリの根で Blender 4.3 の `blender --factory-startup -b -t 8 --python-exit-code 1 -P tools/room/build.py -- tall` と末尾を `wide` にしたものを実行する。game/art/atelier.webp と atelierWide.webp を更新。外部素材は不要。試しに見る場合は末尾に `--preview` を足すと tools/out/ に小さい PNG を出す。
- node tools/figureCheck.mjs で読み込み順と画角、tools/figureCheck.py（playCheck から実行）で WebGL の縦横切り替えとテクスチャ数を点検。WebGL 非対応の展示用描画はひとり試遊版だけ。
- 机上、編成、コレクションは showcase.js。型を変更したらリポジトリの根で `node tools/voxelSheet.mjs | convert pam:- -resize 1200x -quality 83 game/art/catalog.webp` を実行。透過画像を10列に詰めて手札と一覧で共用する。資源と設備はゲーム上の種類に対応させる。
- ショップの大きな絵は game/art/shop.webp。商品や模型の変更時は `node tools/voxelSheet.mjs --shop | convert pam:- -resize 2048x1024 -quality 94 game/art/shop.webp` も実行。tools/shopModels.mjs と模型を元に offers 順の4列×2行で1点512px。戦場で使う小さい一覧画像と分けてある。
- node tools/voxelCheck.mjs は面の向き、段の先端、部品再利用、職業別の見分けを点検。node tools/figureCheck.mjs は模型の予算と描画前後の便りの一致を点検。tools/figureCheck.py は playCheck から実行。戦闘24体に描画だけの48体を足して比較する。仮想 Chromium の値と実機の速度・発熱の記録は分ける。

## いまある物（土台①：世界・2つのカメラ・ソロの画面／土台②：ふたりの部屋）
- game/motion.js と game/motion.css は各画面・タブ・装備選択・出撃・全体図・結果の切り替え。画面を同期的に切り替えた後の見た目だけを担当。通信と戦闘は待たせず、操作領域とカメラの基準位置を維持する。OSの「視差効果を減らす」で演出を省く。点検は tools/motionCheck.py（playCheck.py と pairCheck.py から実行）。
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
- **game/grab.js：オペレーターの「つまむ」手つき（1/2・画面の中だけ＝通信と強さは変えない）**。棚のカードを ひっぱり出して地面へ（shelf）・設備を ひっぱって引っこし（move＝移設と同じ発注）・同じ おもちゃに重ねると強化（強化と同じ発注）。指の受け口は controls.js の mountPlacement（drag.mode＝tap・shelf・move。タップで えらぶ → 地面をタップ も 今までどおり）。grab.js は lifted（ねらいを指の少し上へ）・toyAt（指の下の ひっぱれる物）・stackAt（重ねる相手）・reachGuide（置ける地面を ます目で聞く → S.grab）・reachFx（battleFx.js から呼ぶ・figure/groundFx.js の tiles でミントの面）。つまんでいる間は #hint の字を出さない・置けない所は 模型が灰色（figure/blueprint.js の dull＝色だけ ぬりかえた形を 同じ材料で）・重ねる所は 模型が相手の上に浮く（spot.lift）。棚から出した絵は #held（operator.css）。点検は tools/grabCheck.py（playCheck.py から）
- 強化した回数は 背の高さで見せる：figure/workshop.js の risers（積み木の台）を、設備とネジ工場は figure/dispatch.js の stations、攻撃塔は figure/stage.js が 強化のぶんだけ下に重ねる（全体図は riseOf で高め）。全体図の「Lv.」の字（supportView.js）は やめた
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
- 世界の知らせ（link.world、2000字まで）は下の k29 の節を参照。送信間隔は NET.stHz、静かなときは NET.stIdle 秒。
- server/（kobito-api＝Cloudflare Workers＋Durable Objects）：src/logic.js＝部屋のきまり（計算だけ・席2つ・合鍵で同じ席にもどる・役はいつもちがう・はじめるのはホスト・30分だれもいなければ消す・部屋を作る回数の上限）／src/room.js＝部屋1つ（つなぎは休める形・ping は部屋を起こさずに答える・位置と知らせは読まずに保存せずに通すだけ）／src/index.js＝入口（/v1/health・POST /v1/rooms・/v1/rooms/<コード>/ws・ほかは試しのページ）／test/＝きまりのテスト
- 2台でためすページ：https://kobito-api.juice-juice-0402.workers.dev （main に入ると .github/workflows/server.yml が出す。リポジトリの Secrets＝CLOUDFLARE_API_TOKEN・CLOUDFLARE_ACCOUNT_ID が要る）

## 出発と戦闘（NET.ver は k30）
- game/data/builds.js はこびと・神さま・装備・カードの台帳。ID は配列順。game/workshop.js、workshop.css が出発準備と旅の中のメニュー。編成は kobito.workshop.build.1 に保存。旧編成とマイセットの order は互換用に残し、出発時に適用しない。ソロの作戦中は停止、加護・信仰の選択中は進行。ふたりのときは常に進む。
- game/roleUi.js と role.css は役別の表示と棚。**全体図の棚は1段5枚＝無料のつみき砲＋攻撃の塔2＋バフの塔2**（builds.js の shelf(hand)・deckHand が手札を「攻撃2・バフ2」に ならべなおす・タブなし）。攻撃の塔の種類（カード 28〜31＝砲撃・電撃・冷凍・貫通）は tune の towerKinds：塔の kind に入り（arsenal.js の add・attack の towerEffect）、便りは state.js の flags の上の桁、模型は figure/stage.js が その砲を台にのせて描く（カードの絵は その砲の絵＝図鑑と catalog.webp には まだ足していない）。game/supportView.js は設備の模型、砂ぼこり、ベルト。
- **オペレーターをシンプルに（1/2・docs/OPERATOR.md）**：やることは「塔をつまんで置く」だけ・どの塔にも輪。game/operator.js の操作盤は ボタン1つ（ネジの自動採掘＝game/dispatch.js の production が決める「次の1件」）と 1行の案内。えらんだ塔の「とどく輪」は grab.js の reachOf・reachNow → controls.js が S.reach に入れて battleFx.js が描く。強くする塔（時計台 7・トーテム 8・アンテナ 9）の輪は arsenal.js の attack で オペレーターの塔にも効く（tune の towerFast・towerStrong・towerReach）。輪の中の塔には figure/dispatch.js が ミントのモーターをつける
- **資源は4種類・生産のページ（1/2・docs/OPERATOR.md）**：基本＝つみき・ネジ（左右の産地・工場で自動採掘）／貴重＝歯車・ビー玉（上下の産地・手で掘るだけ）。値段は tune の prices・upgradePrice・facilityUp・rigPrice・rigUp・towerKinds の up（[つみき, ネジ, 歯車, ビー玉]）で、industry.js の I.cost が引く（値引きは基本資源の多いほうから1回）。自動化（工場・ベルト・工場の強化）は貴重資源だけ。game/operator.js の操作盤は ページ2つ（#opTower・#opLine。S.page と #app の p-line）・「生産」は #lines のボタン2つ（game/dispatch.js の lines(sim)＝産地ごとの次の1件 step・自動の相棒と点検は production(sim)）。全体図の資源の札は #purse（ui.js の PURSE・4つ）。産地の山と資源1こは figure/harvest.js の mound・figure/field.js の resource（wood＝つみき・iron＝ネジ・gold＝歯車・crystal＝ビー玉）。図鑑の絵 catalog.webp は part4（つみき）・part5（ビー玉）を足して焼きなおした。mapgen.js の firstLane(seed)＝最初に襲撃が来る道。そのがわ（左右）の産地をネジにする。練習の相棒（practicePilot.js）と点検の相棒（tools/patrol.mjs）は、基本資源2種類を掘り、ボスへ向かう とちゅうで貴重資源の産地へ より道する。
- **しくみには残っているが、画面からは使えない物（もどすときの入口）**：スペシャル（カード 3・18・19・20・24・25＝industry.js の miracle）・ばね罠（カード 2）・サポートの切りかえと ひらめき（economy.js の bless・pick。ひらめきは tune の faith が false の間 たまらない）・設備の Lv.3 の分岐と ベルトの速達・つみき砲の回収（workshop.js の blessings・facilities＝入口だった「サポート」のボタンを外したので開けない）。手札の形（設備6＋スペシャル2の8枚）は セーブと通信のために そのまま
- game/statusEffects.js はトイベースの耐久値の下にサポート・ワイルドトイの効果をまとめる。常時は絵のみ、時間制はゲーム内の残り秒数を併記。2種類の追い風は同じ絵に集約し、パイロットはタップで説明を確認できる。頭上の文字と輪は表示しない。
- game/adventure.js の trip は地域と妨害。ボスの耐久が半分を切ると予告範囲が広がる。予告範囲に残ると短い減速と採取中断。灯台で解除、守護とバリアで防御。
- game/royalMoves.js が追跡・回り込み・突進・跳躍を決め、royals.js の zones を予告と命中判定で共用する。道の点番 p は初期の所属を保持し、判定は動く x,y を使う。figure/duel.js は巡回と警戒、可動部、複線、氷柱、装備と縫い糸を表示。
- game/platoon.js は通常兵8種の行動と被弾、formations.js は護衛・中断・連携。小型兵への参照は地上専用で送らない。simCheck から combatCheck.mjs を実行。
- game/roving.js は未攻略の4体の位置・向きをタネと試合時刻から再現。royalPath.js の通れる足場で木や水を迂回する。巡回と帰り道は戦闘中の敵リストに入れない。接近時は正面7.5マスに見通しが必要、3.6マス内は全方向。進路の罠・砲台にも反応。
- game/stronghold.js は発見時の足元で0.88秒向き直ってから交戦。地域全域と従来の中心10マス以内は戦い続ける。外に出ると4秒追跡し、トイベースから11マス以内ならすぐ離脱。離脱後はその地点から巡回に戻り、未回復ダメージを35秒保持。以後は離脱時の最大体力の1％を毎秒回復。別のボスを倒すと、再挑戦時は新しい最大体力から未回復分を引く。
- [BUDDIES.md](BUDDIES.md) に編成・回収・強化・点検手順。game/buddies.js は自動特技、game/traps.js は永続罠の効果と枠の時計、game/data/traps.js は26種の順と説明。game/tidy.js は浜への経路と持ち上げ、救出。game/figure/gadgets.js で共通模型、gearView.js で乗車や仕掛けを描く。tools/buddyCheck.mjs と trapCheck.mjs は simCheck から呼ぶ。
- game/arsenal.js は足元に無料投下、罠、仲間、つみき砲と攻撃塔。パイロットの基本攻撃はタレットの設置。左は砲台、右は草地でも使える罠。押したボタンの種類をその場で設置し、active と trapSlot は最後に設置に成功した枠。出撃中の付け替えは廃止。仲間は全自動で追従・戦闘・運搬。戦場に仲間の状態欄は出さない。タレットとつみき砲は各3基から。パイロットのタレットだけ設置から TUNE.mobileLife（標準20秒）で分解。節電中は寿命の消費が遅い。保護は入替だけに有効。残り5秒から台座に目盛り。工房付近は投下時に自動保護。コイン→保護・回収で保護を個別に切替。未保護の古い順に回収。全基保護なら投下しない。回収と上限時の入替は装填・故障・妨害の待ち時間を引き継ぐ。ベルトには乗らない。
- game/economy.js はコイン・ひらめき・サポート・合図・指示の検証。誰が倒してもパイロットの財布に一度だけ加算。トイベース内で「強化する」を押すと game/battleKit.js と game/upgrades.css が出撃した順に各装備を表示。各枠Lv.1から5まで、価格は7・14・28・56枚。再出撃時はLv.1から。
- game/industry.js は建築と生産。基本資源は木と鉄（画面の名前は つみき・ネジ）。金鉱石と水晶（歯車・ビー玉）は強化と自動化用で、採掘機やベルトの対象外。ビーバーなしでも産地から自分で運べる。採掘機は Lv.4 自動転送、Lv.5 枯渇後の低速生産。手で端材も拾える。産地から工房までのベルトは固定で木・鉄だけ搬送。支援は同じ種類を重ねても最大値だけ。
- game/data/captains.js は kind 4〜13 の中隊長の台帳と抽選。game/captains.js は弱点・接触・妨害・召喚の判定。game/captainView.js は外装・全体図の印、game/battleFx.js は地面の予告・雷・コア。強制設備はなく、こびとは移動で接触（離れて再度）、神さまは札を外して本体または印をタップ。違う役で追撃すると追加ダメージ。近くの兵も巻き込む。
- 最初は通常兵のみ、以後は直前の隊長を除き、増援型を同じ隊で重ねない。上限と能力値は game/data/tune.js。設備への妨害は短時間に制限。tools/captainCheck.mjs（simCheckから呼ぶ）で単独・協力・全組合せを点検。追加時は6条件と実機の視認性・負荷を別途確認。

## 出撃のカットイン（12/31・sim と通信は変えない）
- game/opening.js・game/opening.css：本番の出撃（ソロ・ふたり・もう一度）のはじめに、ボス4体の斜めの帯（氷雪 → 密林 → 溶岩 → 遺跡）→ 勝利条件。mountOpening(app, quiet) → play・stop・busy・backstage。言葉は game/data/text.js の openGoal・openLine、音は opening.js がコードで作る（自分の AudioContext を1つ持つ＝battleFx.js の toyClicks とまとめるのは、あとで）
- game/main.js の curtain() が出撃で呼び（下見・90秒の練習・?scene= の直リンクでは呼ばない。?intro=1 で出る・?intro=0 で出ない）、frame() は opening.busy() の間 世界を止める（10分の時計と襲撃は、帯がはけはじめてから）。backstage() が true の こまだけ、帯のうしろで世界を描く＝最初の重い1こまを先に済ませる。オペレーターがとちゅうで入りなおしたとき（届いた世界の時計が4秒より先）は、すぐ消す
- 時刻は opening.js の LEAD・BEAT・GOAL・HOLD と opening.css の --lead・--beat・--goal・--out を合わせる。帯の順は ORDER（royals.js の番号）。動かすのは transform と opacity だけ。縦長は横の4段・横長は縦の4本。出ている間は指を受ける（tools/motionCheck.py は、箱のふたが指をじゃましないことだけを見る）
- game/art/bosses.webp：ボス4体の絵（2列×2行・royals.js の番号順・opening.css の .k0〜.k3）。`node tools/bossSheet.mjs | convert pam:- -resize 1536x1536 -quality 90 game/art/bosses.webp` で模型から焼く（姿をえらぶときは --try 番号）。ボスの模型を変えたら焼きなおす
- 画の細かさ：帯のうしろで描く最初のこまで、試合の倍率（pressure.js）へ切りかえる（main.js の staged）。帯がはけるこまで画面を作りなおさない・速さをはかるのは帯がはけてから
- python3 tools/openingCheck.py [--shot]：本物のページで点検（出る・世界が止まる・消える・下見と練習と直リンクで出ない・5つの画面の大きさで字がはみ出さない・動きを減らす設定）。--shot で tools/out/opening.png

## 道から外れた場所と進軍

- game/mapgen.js → island.js は8本の道と最初の採取場所を保ち、海を掘り込み、木橋と床扉を置く。headland.js が四隅に岬を足す。中央の4扉と浜や内陸の最大8扉のうち選ばれた所だけ予告で開く。figure/harbor.js が地形と開閉を描く。
- game/waves.js は時間帯・隊の予算・密集・扉を、data/surprises.js は12種の山札を管理。game/roam.js と fieldPath.js は出身の箱と座標を分け、地形を避けて移動。ばね・突風・バディも同じ押し戻しを使う。
- game/encounters.js が予告・追跡・地面・連携と報酬をパイロット側で判定。game/figure/festival.js と daylight.js は同期した時計から投下・掃除機・塗装・突進予告と空の色を再現。90秒練習は従来の隊列と時計。
- node tools/simCheck.mjs は encounterCheck.mjs、islandCheck.mjs、roamCheck.mjs も実行。node tools/encounterBalance.mjs 24 は同じ地図と訪問順で自動建設と、写しで見えた中隊長を一度ずつタップした時を比べる。node tools/chaosCheck.mjs は遅れて届くタップと自由移動中の座標も点検。


- game/raids.js は初動の道と襲撃方向を抽選。wave.area は予定時刻に対応する編成段階。最初は1方向、途中から時々2方向。出発時点の未攻略の道に限る。隊列の途中にボスを倒したら、その地域の未出発の兵だけ取り消す。練習は従来の時計と道を使う。
- 次の方向は raidLead 秒前から床扉・ランプ・地上の道で予告。ボス戦や前の隊が残っていても襲撃を続ける。game/supportView.js の砂煙は進軍中の道ごとに先頭の区間だけ示す。

- game/battleFocus.js は交戦の強さを端末内でなめらかに変え、figure/batch.js の地形材質だけに反映。fieldMarks.js はカメラに合わせて頭上と足元を計算し、roleUi.js の合図と farmView.js の巣の印を避ける。coinFx.js は連続撃破の金額を画面だけで合算。battleFx.js は合図の輪、最後にボスの予告を描く。tools/focusCheck.mjs と figureCheck.py で確認する。

- game/data/farm.js の番号は通常6種、強化6種、大型3種。game/farm.js が地図のタネから地上の巣を決める。道、海、広場、採取場、障害物の中心には置かない。近場の足跡をたどり、巣のそばで移動・投下・罠を使って交戦。野良を挟んで砲台の反対側に回ると砲撃が強まる。通常の再出現は38秒、強化は88秒。再出現時に交戦を解除。背景の敵は時刻で管理し、離れても道路の戦闘は進む。
- お金はこびとの工房強化、基本素材は神さまの建築に即時加算。手掘りの採取品は今までどおり運んで納品する。同一強化は50秒を上書き。赤は連射、青は再設置と故障復帰、金は撃破収入、緑は手掘り、紫は仲間、白は移動。数値は game/data/tune.js。
- 大型は1か所。工房への接近中、ボスとの交戦中は新規出現を保留。恐竜は今回の出発中の砲力、貨物列車は3両それぞれに報酬と完破時に貴重資源、UFOは吸い出した木・鉄と復帰強化。UFOが逃げると吸い出した分は埋蔵量に戻す。いずれも勝利には不要。
- game/march.js は兵の3列進軍、混雑と役割に応じた横移動、短い追跡・妨害・修理・跳躍。game/farmView.js は野良の模型、足跡、強化の印、危険予告、硬貨。game/simView.js は砲口と反動、使い回す弾・破片。game/battleFx.js は地上の短い撃破音。演出は通信に乗せない。
- 第2地域以降、先頭の通常兵がときどきモグラに変わる。潜っている間は直接狙えない。こびとの足音、罠、支援設備への接近で一度だけ掘り出せる。見送ると工房前で浮上。神さまには既存の u の alert と sector で工房側の危険だけを知らせ、個別の位置や数は送らない。
- tools/farmCheck.mjs は simCheck から実行。node tools/farmBalance.mjs 60 は序盤2分の方針比較と敵24体を補充する3分相当の負荷試験。移動速度は実装と同じで、障害物を避けるマス経路の概算。指の操作や実機の描画は測らない。

## 島の変化と遠征中の防衛

- game/fieldLife.js は地図ごとの自然物の番号と岩・倒木の列、試合ごとの破壊と扇風機、巣への来訪と乱入を担当。sim.life.blocks がその試合の通行と建築の基準。map.blocks は元のまま。roving.js の巡回と帰路は初期地形を使い、交戦中の移動と進軍は崩れた場所を通れる。
- game/wanderer.js は時計ウサギの道・足跡・報酬。game/breach.js は進軍中の中隊長が工場へ向かう、巻く、突撃する3段階。game/figure/fieldLife.js は壊れる壁、扇風機、足跡と歯車、回るゼンマイの模型。
- tools/fieldLifeCheck.mjs は simCheck から実行。node tools/fieldLifeBalance.mjs 24 --orders で同じ24順を建設のみと巻き上げ迎撃で比較。90秒の練習では新しい仕掛けを止める。

- game/landscape.js は陸続きの浜に桟橋と踏み板を決定。sim.life.mills が足元と時刻を確認し、地上側だけで効果を確定。game/figure/districts.js が四つの建物と可動部、coast.js が海と岸、gardens.js が畑・木立と地域の地面を担当。game/views.js は桟橋が画面外に隠れないよう端の余白を確保。
- node tools/landscapeCheck.mjs で100地図、岬から踏み板までの経路と効果、再使用・再戦・同期を点検。simCheck からも実行。

## 小さなバイオームと林・岩場（12/31 フィールド特盛・NET.ver は k27）

- game/biomes.js（計算だけ・three なし・r() を使わず hash と noise だけ）：zoning＝道と採取場からの道のり dRoad・行き先8つの角度で分けた扇 sector・扇ごとのテーマ themes（木の採取場の側に森、鉄の側に岩場、のこりは花畑ともう1つ）・マスごとの zoneAt。plant＝① 大きな目印（大きい扇に1つ・k:'big'・当たり 1.05）→ ①' 目印から道までのふみ分け道 → ②' 見つけ物（k:'find'・当たり 1・四地域にも）→ ② かたまり（CLUMPS の表：芯の割合 p・半径 r・種類。ちがうかたまりとは2マスあける）→ ③ ぽつんと立つ物と草花。openUp＝入江と岬が決まったあと、とじこめられた草地（3マス以上）をふさぐ木・岩をどかす。finishZones＝map.zone（0 草原・1 森・2 岩場・3 花畑・4 砂浜・5 採取場の土・6 ふみ分け道）を書く。
- game/mapgen.js は zoning → plant → island → headlands → openUp → scenery → districts → finishZones の順。目印と見つけ物は「絵（props）と当たり（blocks）が1組」で、こわせる物（map.natural）には入れない。map.marks＝目印の一覧・map.themes＝扇のテーマ。
- game/fieldLife.js の scenery は、岬の倒木の列を habitatBlocks にも入れる（ワイルドトイの巣が列に重ならない）。
- game/figure/field.js：zoneTurf（小さなバイオームの地面の色）・地面の板は同じ biome と zone でまとめる・'big' と 'find' は wilds.js の fixture で区画の模型に描く（描画の回数はふえない）・花畑の花は色とりどり。溶岩の地面は暗い岩の色（赤い敵がしずまない）。
- game/figure/wilds.js：BIG（大樹 elder・岩の塔 tor・藤だな pergola）／FINDS（森＝たき火・きのこの輪・井戸／岩場＝石の輪・掘りかけ・石づみ／花畑＝ピクニック・巣箱・バラのアーチ／四地域＝トロッコ・けむり出し・氷の家・つり穴・木のはしら・ハンモック・たおれた柱・つぼ）／wilds＝下草（森のしだ・しげみ・きのこ・若木・丸太、岩場の小石・石だたみ、砂浜の貝・流木・砂の城）と四地域の足もと underfoot（溶岩のひびと火だまり・氷のかけら・しだ・床のかけら＝平たい面が中心）／yard＝採取場の荷台と道具／catalog＝色の点検むけの一覧。
- game/figure/scenery.js：草むら heather は zone で色を変える。目印のおもちゃ（機関車・雪だるま・鳥の木ぼり・アーチ・えんぴつ・積み木）は、敵の赤と黄色をぬいた色。林の中の木は切り株にだけ変わる（積み木は、ぽつんと立つ木の代わり）。gardens.js の畑と段々は、草原と花畑にだけ。
- game/figure/harvest.js（絵だけ・sim は変えない・しょーくん 12/31「ボルトや歯車の山を掘って、手前にポイって資源が出てくる」）：掘る物は mound＝ネジの山・歯車の山（stage.js の props が、掘るたびに つぶして もどす）・足もとの白い粒の輪・立ちどまって掘る間は主人公が山を向いて前へかがむ（k.aim・k.lean → cast.js の hero。k.face は変えない）・1こ出ると path＝山から手前へ放り出す → はずむ → ひと息 → 荷台へとびこんで山がはずむ・ネジの山はのこり（run.stock）で低くなり、かれたらさびた色。荷台に積む1こ・飛ぶ1こは field.js の resource のまま。採取場の手前（画面の下）には木と岩を立てない（biomes.js の apron）。大樹は幹を高く・白い花と小屋。見つけ物は描くときに FIND＝1.7倍（wilds.js）。足が遅い間は、お供が主人公の奥へさがる（kobito.js の mates・K.wide）。battleFx.js は歯車の場所でも掘る音を鳴らす。
- game/seedMenu.js の下見の地図も zone の色。
- 点検：node tools/biomeCheck.mjs（check.mjs から 120 の島・BIOME_SEEDS=400 でふやせる）＝同じタネで同じ島・バイオームがそろう・かたまりの間の通り道・とじこめがない・目印の絵と当たりが1組・こわせる物は 270 まで。tools/lookCheck.mjs のうしろ半分＝フィールドの模型 74 こに敵の赤がない・黄色が広くない。tools/harvestCheck.mjs＝山の模型（1つ 520 三角形まで）・放り出した資源が手前に落ちて荷台に着く。
- 重さ（12/31・タネ 7・1・123456 の島じゅう 841 か所）：1こまの三角形 スマホ 平均 17,620 → 18,359（+4%）・最大 30,348 → 29,774／iPad 平均 19,326 → 20,220・最大 33,014 → 32,388／全体図 約10.4万 → 約10.9万。トイベースの前はひらけた草原になったので、2方向の襲撃（iPad）は 50,074 → 49,024・描画 87 → 83 回。こわせる物は 平均 約160 → 約195（最大 255＝便りの lf が 6 → 9こ・便りは最大 1,061字）。

## 島のシードと空の差し入れ

- game/seedMenu.js・seedMenu.css はプレビュー、数字1〜999999999、日替わり、日本時間の同一日付で共通のシード、再挑戦。前の島の番号だけをメモリに持ち、端末セーブは増やさない。通常のふたりも出発時に割り振った run を照合し、同じタネで再戦しても前の試合の st / cmd / hand は受けない。
- game/itinerary.js は気候・便の時刻と荷物。game/airmail.js は着地できる足場、選択、応援、帰り便の迎撃と救援。game/fieldLife.js から呼ぶ。game/figure/airmail.js の模型・動き・天気は計算を変えない。game/arsenal.js は修理と罠、game/sim.js は手掘りと分裂前の中隊長の追撃。
- node tools/itineraryCheck.mjs と tools/seedCheck.py は通常の仕組み・画面の点検から実行。tools/figureCheck.mjs で全便の模型、tools/pairCheck.py で交代後の選択、tools/chaosCheck.mjs でランダムな受取を検査。

## ふたりの同期（NET.ver は k30・塔の便りに「攻撃の塔の種類」・資源は4種類で払う）

- st.am は通常 [救援済み便番号、未使用なら0]。配達中だけ続けて便番号、2地点の圧縮座標、状態（下位2ビットは未選択0・選択1/2、4が連携、8が浮き輪）、受取時刻と拠点での作動時刻（各×10、未作動0）。荷物と初動の時刻・色はタネから復元。写しでは報酬・ダメージ・修理を繰り返さない。

- st.ml は北西・北東・南西・南東の4か所の再使用時刻×10。未使用は0。地形と可動部はタネと時刻から再現する。chaosCheck で踏み板へ向かう操作と時刻の一致を検査。

- st.lf に自然物30個ごとの破壊ビット、使用済み扇風機の4ビット、中隊長ID、段階、工場の産地番号+1（集合時は0）、期限×10を送る。所属・時刻・壁と扇風機の整合を受信前に点検。時計ウサギや一般兵の座標は送らない。
- 計算を確定するのはこびと役。神さまから pin（座標）、hand（地図のタネと手札8枚、神さまの番号。初回のみ）、cmd（seed、seq、op）。同じ出発で受理済みの番号は再実行しない。失敗は denied。op は [0,カード,x,y]（移設は元の座標2つも追加）、[1,加護]、[2,信仰の選択,抽選番号]、[3] つみき砲回収、[4,隊長ID,x,y]、[5,建設順,分岐1か2]、[6,ベルトの建設順]。地域選択はこびと役が行う。
- game/royalState.js は現地ボスの bz [位置,向き,技の回数,速さ,追跡期限×10] または空配列を担当。ro は帰り道を起点に再現する地域ごとの [地域番号,位置,帰り始めた時刻×10] を最大4組。再戦時に取り除く。v[5] の予告は従来5値に技番号、始点、終点、角度、残りミリ秒を追加。v[7] の着弾には末尾のミリ秒以外の4値を追加。受信側は予告済みの動きだけを進める。操作形式の追加なし。
- game/state.js が st の snap / load。seed を照合し、a は時刻・勝敗・工房・波・資源・進捗・納品累計、b はビーバー、p は産地の山。座標対は x と y を各10倍して丸め x×2048＋y にまとめる。tw は砲台の位置と種類・強化・発射・故障・向き。life は tw の type>0 だけを順に並べた分解時刻（ゲーム開始からの秒数×10）。時間の進行だけで送信頻度を増やさず、パイロット側が撤去を確定。tr は罠の座標×64＋持ち主（パイロット32、オペレーター0）＋種類。gt はウサギ・パネルの期限、速度、両枠の作動表示の期限、公開中の敵に付く蜜の添字と段階。ロボがいる時のみ対象枠＋段階、座標、耐久、持ち上げの残り、向きを追加。通常兵・野生への蜜、イヌの対象、追い針は送らない。v[3] はタレット2・罠2・バディ2（調教師は3）の順の強化回数。u[0] から旧分岐番号を削除。u に選択中の罠の枠と両枠の再使用時間を含める。
- q は [0] または [出来事番号,開始時刻×10,地点]。その後に自由移動する中隊長だけ [e の添字,座標,角度,状態] を追加。状態は下から種類4ビット、先頭1、袋のネジ2、突進の段階2、残りは降下時間×10。普通の兵や子の数と位置は送らない。開始前は予告。受信時にタップの効果や報酬を再計算しない。
- d は下位8ビットが4本の進軍区間（地域ごとに2ビット、0なし・1内・2中・3外）、上位4ビットが出撃中の地域。予告はタネと未攻略の道から再現。v[2] は先頭から討伐済みの順、残りは未攻略の道。初動方向 j は固定。
- o は交戦中の地域番号＋1（0はなし）と登場時刻×10。以降は負傷中の地域ごとに番号、ダメージ×100、回復開始時刻×10、離脱時の討伐数。回復のたびに送らず両端末で計算。
- e はボスと中隊長だけ、7数ずつ（id・道・進み×10・体力×100・最大体力・種類・停止秒×10）。c は隊長と設備への妨害。通常兵と分裂した子の座標、待機列、個数、弾道、粒子を送らない。神さま側の情報は危険度、道の区間、砲身の向き、発射の印など。
- f は恐竜の砲力強化（この旅だけ）、交戦中フラグ、6種の強化と内陸6か所＋岬4か所（練習は内陸のみ）の再出現の絶対時刻（0.1秒単位）。大型のみ出現回、退場時刻、代表位置、残耐久の合計、残り両数、予告を追加。通常・強化対象の個々の位置、挟撃の向き、砲台の保護指定は地上端末だけ。神さまは強化の巣を同じタネから描き、再出現は時計と写しで確認。
- v は人選・妨害・手札・攻略順・装備・採掘機・攻撃予告など。v[3] は装備順の6〜7枠、強化回数は整数0〜4。u は収支・信仰・加護・装備構成・設備・残量・お願い・受理番号など。神さま再接続は絶対値の写しを再送。こびと側がページごと消えた場合のセーブや役割移行には使えない。

### 地域ボスと設備の点検

- game/royals.js の地域名が模型、コレクション、予告と判定の共通キー。v[0] 末尾は反撃可能な残り時間×10。v[5] は予告地点・半径×10・残り×10・全長×10・種類（0〜3、怒りは＋4）。v[7] の着弾も種類と半径を運ぶ。演出は game/finishView.js。予告の途中で怒りに入っても形は変わらない。
- game/mods.js のタレット、game/growth.js の罠とバディはLv.4で専用効果が自動発動。Lv.5で砲撃は2倍、罠とバディは各特技の超強化。ビーバー自身が運ぶネジはLv.4で1個追加、Lv.5で元の荷の2倍。歯車・工場・ベルトは対象外。
- u[0] 末尾に速達のビット列、各ベルトの直近の引取時刻×10＋1（0は未搬送）。u[11] の設備は位置と 種別×4＋レベル＋分岐×128 の組。移設しても順番を変えない。使う歯車を一回だけ引くのはパイロット側。表示する荷箱で再加算しない。
- パイロットのタレットは威力と連射、罠は種類に応じた効果と再使用、バディは特技（ビーバーは運搬量と速度）を各枠ごとに強化。オペレーターはサポート→設備でLv.3支援設備の応援か広域、またはベルトの速達を選ぶ。仕掛け師と急行タイプはショップで解放。以前の購入キーと一覧の項目順は維持。
- game/data/tune.js の bossHp は倒した数で引く耐久。bossHit はタレット・罠・バディのレベル別の対ボス補正。node tools/levelBalance.mjs 24 は同じ地図で直行、狩りと防衛、Lv.4止め、防衛だけを比較する。
- tools/levelCheck.mjs が全20装備の上限と効果を点検。tools/upgradeCheck.mjs と tools/upgradeCheck.py が強化の独立性・復帰と画面を確認。tools/finishCheck.mjs は simCheck から実行。4地域の通常・怒り、回避・命中、専用効果、資源・メダル、再送・壊れた同期を検査。node tools/finishCheck.mjs --walk で初動8,000試行も実行。tools/finishCheck.py は playCheck から実行し、pairCheck.py では両ブラウザの支援設備・歯車を照合する。

## 進行
- 近づくと自動採掘。納品累計で該当の数を光らせる。ビーバーは自動運搬し、カメはこびとを追いながら射程内の敵に自動射撃。
- 地図のタネで大群・速攻・重装・増援を抽選。進軍は最初35秒、以後の間隔は経過時間に応じ47〜12秒。早期撃破で次が早まる。675秒を過ぎると35秒ごとに体力がさらに増える。全隊を送り出した後も最後の32隊を繰り返す。
- 現地のボスを倒すとその地域のコアが壊れる。4体で勝ち、トイベースの耐久が0で負け。上端は1列。両視点の左上は工房の絵と拠点HP（s.hp / TUNE.homeHp）。こびと個人に体力・ダウン・復帰待ちはない。ウェーブ・次の中隊・撃破数は表示しない。
- 合図は字のない印1種（しょーくん 12/29「定型文はなくす」）。合図ボタン → 地面をタップ、送る前は取り消し可。届くのは場所の数字だけで、種類や字は送らない（u の ask＝[場所, 残り, 済]）。オペレーターが印のそばに建てると ✓。こびとのコインから工房・道具・作戦、神さまの加護から支援・設備・作戦を開く。地域の攻略数は作戦で確認。
- game/worldView.js で拠点の芝・花・8本の道に続く飛び石も静物にまとめる。game/battleFx.js は未攻略のコア周辺に地域色の淡い光を重ね、攻撃予告を手前に描く。地形の判定や通信は共通のまま。

## 場面を呼ぶ URL
- ?scene=solo（こびと）・kami（神さま役の画面）・map（ソロの全体図）・なし＝タイトル
- &intro=1（直リンクでも出撃のカットインを出す）・&intro=0（タイトルからの出撃でも出さない）
- &perf=1（実機の fps・p95・描く回数・3D の倍率の札）・&aa=0（ふちのなめらかさを切る＝重さをくらべるときだけ）
- &perf=2（実機の自動しんだん・game/perfLab.js）：試合の間、約1秒ごとに「1つだけ止めた形」（2D の絵・HUD・3D 半分・模型・しくみ・3D・音）へ順に切りかえて fps をはかり、「しずか／襲撃」に分けて左上の札に出す。main.js の frame() が lab.off を見て その こまだけ とばす。しんだんの間は 3D の倍率を動かさない（pressure.js を呼ばない）。ふだんは読みこまない
- &seed=数字（地図のタネ）・&dev=1（調整パネル・window.__k）・&lang=ja・?room=コード（部屋に入る）・&api=住所（部屋のサーバーを変える）

## 確かめの道具
- 引っかかりを出さない作り（1/1）：あとから初めて使う絵（弾 figure/shots.js・足元の予告 figure/groundFx.js）のシェーダーは、最初に描く こまで 先に作らせる（main.js の warmUp → simView.warm〔figure/stage.js → shots.js の warm と batch.js の warm＝木と岩・柵と巣の石・全体図の林〕・drawFx.warm〔groundFx〕。大きさ0の物を1回だけ描いて すぐ しまう）。草木の「落ちつかせる量」は battleFocus.js の sceneryMaterial（量ごとに別のシェーダー＝customProgramCacheKey。木・岩・目印と全体図の林 .4／地形と柵・巣の石 0）。新しく「試合のとちゅうで初めて出る材料」を足したら、warm を足して python3 tools/perfProbe.py shader で 0こ を見る。同じ材料を まとめ描き（InstancedMesh）と1つ描き（Mesh）の両方で使わない（batch.js の fenced・propped）。毎こま たくさん呼ぶ p.add の 鍵と組み立て方は figure/kinds.js で型ごとに1回だけ作る
- python3 tools/perfProbe.py <cpu|dom|gpu|boot|alloc|spike|shader> [battle|map|calm] [幅x高さx倍率]：重さの内訳を本物のページではかる（cpu＝CPU を4倍おそくして1こまの JS を関数ごと・dom＝HUD の書きかえ・gpu＝GPU への書きこみと描く物と重ね塗り・boot＝起動と出撃・alloc＝1こまに取るメモリ〔ゴミ集めのもと〕・spike＝ふつうに出撃して70秒の「とびぬけて長いこま」と その中の関数・shader＝試合のとちゅうで作られるシェーダーと 鍵の作りなおし〔どちらも 0 がよい〕）。作業場は GPU がソフト描画なので fps は実機とちがう＝内訳と前後のくらべに使う。12/31 の数字は docs/TABLET.md
- 試しのページ（2台でためすページ）は server/tools/public.mjs が作る：写した index.html に、game/main.js からたどれるモジュールをぜんぶ modulepreload に書き足す（import を1段ずつ待たない。リポジトリの index.html はそのまま・server/test/public.test.mjs）
- node tools/simCheck.mjs：しくみ（掘る・運ぶ・砲台・波・勝ち負け・写しが そろう・便りの 大きさ）→「しくみの 点検 OK」
- node tools/chaosCheck.mjs [タネの数] [--rich]：でたらめな操作（ボスに近づく・逃げる・また挑む・置く・罠・回収・保護・強化）で、パイロットとオペレーターの同期を回す。落ちない・便りが断られない・1,900字より小さい・ボスと進みぐあいと強化がそろう →「でたらめ同期の点検 OK」（12タネで約2秒・PR ごとに GitHub でも回る）。通信（state.js・stronghold.js・raids.js）をさわったら回す。新しい操作を足したら、この道具にも1行足す
- node tools/simCheck.mjs --balance は24地図の攻略時間を試算。
- tools/headlandCheck.mjs は100地図×4体の巡回、岬への到達、正面と背後、追跡期限、傷を持った帰還の同期と再戦を検査。
- tools/raidCheck.mjs と tools/strongholdCheck.mjs は simCheck から実行。襲撃、予告、撤退と再戦、攻略後の出撃停止、復帰、破損した知らせを検査。node tools/runBalance.mjs 24 3 orders は24通りの訪問順で実際に戦い、状態を復元して照合。
- tools/economyCheck.mjs は simCheck から実行。tools/patrol.mjs は地形と障害物を避けて移動し、初期装備で狩り・採取・防衛・買い物・現地戦を行う。時間はゲーム内の秒数。人の操作時間、通信遅延、ソロの全体図での減速は含まない。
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
