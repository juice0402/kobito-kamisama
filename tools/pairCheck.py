#!/usr/bin/env python3
"""ふたりの 点検：手元の サーバー（wrangler dev）に 2つの 画面で つないで、部屋の 流れを 通す。
作る → コードで 入る → 役を 入れかえる → はじめる（同じ 地図）→ こびとが 歩くと 神さまの 画面でも 動く → 神さまの ピンが こびとの 画面に 出る
→ 切れても もどれる → 出る。サーバーが ない ときは「いまは部屋を作れません」が 出て ソロで 遊べる。
使い方:  (cd server && npm ci) のあと  python3 tools/pairCheck.py   → さいごに「ふたりの点検 OK」
いる物:  Python の playwright（chromium）・server/node_modules の wrangler"""
import asyncio, os, pathlib, signal, subprocess, sys, time, urllib.request
from playwright.async_api import async_playwright
from motionCheck import track_pair_motion

ROOT = pathlib.Path(__file__).resolve().parent.parent
PORT = 8798
BASE = f'http://127.0.0.1:{PORT}'
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
bad, errs = [], []


def ok(c, msg):
    if not c: bad.append(msg)


async def page(b, url):
    pg = await b.new_page(viewport={'width': 390, 'height': 844})
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'WebSocket' not in m.text and 'ERR_CONNECTION' not in m.text and '404' not in m.text else None)
    await pg.goto(url); await pg.wait_for_function('window.__boot'); return pg


async def main():
    subprocess.run(['node', 'tools/public.mjs'], cwd=ROOT / 'server', check=True, stdout=subprocess.DEVNULL)
    srv = subprocess.Popen(['npx', 'wrangler', 'dev', '--port', str(PORT), '--ip', '127.0.0.1'], cwd=ROOT / 'server', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
    stop = lambda: (os.killpg(srv.pid, signal.SIGKILL) if srv.poll() is None else None)   # wrangler の 子（workerd）も いっしょに 止める
    try:
        for _ in range(90):
            try:
                if urllib.request.urlopen(BASE + '/v1/health', timeout=2).status == 200: break
            except Exception: time.sleep(1)
        else:
            print('NG  手元の サーバーが 立たない'); sys.exit(1)
        async with async_playwright() as p:
            b = await p.chromium.launch(args=ARGS)
            A = await page(b, BASE + '/?dev=1')
            await track_pair_motion(A)
            await A.click('#playMenu'); await A.click('#btnPair'); await A.click('#pMake')
            await A.wait_for_function('document.querySelector("#pCodeN").textContent.length === 5')
            code = await A.text_content('#pCodeN')
            ok(await A.is_visible('#pQr svg') and await A.is_disabled('#pGo'), '部屋を 作った あとの 画面（QR・はじめるは まだ 押せない）')
            # ない 部屋・3人目
            X = await page(b, BASE + '/?dev=1'); await X.click('#playMenu'); await X.click('#btnPair'); await X.click('#enterCode'); await X.fill('#pCode', 'zzzzz'); await X.click('#pJoin')
            await X.wait_for_function('document.querySelector("#pMsg").classList.contains("bad")'); ok('見つからなかった' in await X.text_content('#pMsg'), 'ない 部屋の ひとこと')
            # 2人目：招待の 住所（?room=）で 入る
            B = await page(b, BASE + f'/?dev=1&room={code.lower()}')
            await B.wait_for_function('!document.querySelector("#pRoom").hidden'); await A.wait_for_function('!document.querySelector("#pGo").disabled')
            ok(not await A.is_visible('#pInvite'), '相手が 来たら QR を しまう'); ok(not await B.is_visible('#pGo'), 'ゲストに「はじめる」は 出ない')
            await X.fill('#pCode', code); await X.click('#pJoin'); await X.wait_for_function('document.querySelector("#pMsg").textContent.includes("2人")'); await X.close()
            role = lambda pg: pg.evaluate('window.__k.pair.role()')
            ok(await role(A) == 'kobito' and await role(B) == 'kami', 'はじめの 役（作った 人＝こびと）')
            await B.click('.prole[data-r=kobito]'); await A.wait_for_function('window.__k.pair.role() === "kami"'); await B.wait_for_function('window.__k.pair.role() === "kobito"')
            await A.click('.prole[data-r=kobito]'); await B.wait_for_function('window.__k.pair.role() === "kami"'); await A.wait_for_function('window.__k.pair.role() === "kobito"')
            # はじめる：同じ 地図・それぞれの 視点
            await A.click('#pGo')
            await B.click('#change'); await B.click('#workDone')
            await A.click('#ready')
            await B.wait_for_function('leftOk.textContent.includes("OK")')
            ok(not await A.evaluate('__k.S.playing'),'相棒の準備前に出発した')
            await B.click('#ready')
            await A.wait_for_function('window.__k.S.playing && !window.__k.S.solo'); await B.wait_for_function('window.__k.S.playing && !window.__k.S.solo')
            shown=await A.evaluate('pairMotion')
            ok(all(s in shown for s in ['#pair .cream','#pRoom','#meeting','#boxMotion']),f'部屋・出発準備・出撃の演出 {shown}')
            sa, sb = await A.evaluate('[__k.S.seed, __k.S.view, __k.S.map.nodes.map(n => n.x + "," + n.y).join()]'), await B.evaluate('[__k.S.seed, __k.S.view, __k.S.map.nodes.map(n => n.x + "," + n.y).join()]')
            ok(sa[0] == sb[0] and sa[2] == sb[2], '2人の 地図が 同じ'); ok(sa[1] == 'kobito' and sb[1] == 'kami', 'それぞれの 視点')
            ok(await A.is_visible('#stick') and not await A.is_visible('#mapBtn') and await B.is_visible('#cards') and not await B.is_visible('#backBtn'), 'ふたりの 間の 画面の わく')
            # 左上は両画面で同じ工房の残り。こびと個人の体力と区別する。
            await A.evaluate('() => {__k.sim.s.hp=7}')
            for pg in (A,B):
                await pg.wait_for_function('life.textContent==="7/10" && hpFill.style.width==="70%"',timeout=8000)
            await A.evaluate('() => {__k.sim.s.hp=10}')
            await B.wait_for_function('life.textContent==="10/10"',timeout=8000)
            await A.evaluate('__k.sim.s.run.earned=__k.sim.s.run.coins=112')
            await A.click('#upgradeBtn')
            ok(not await B.is_visible('#upgradeBtn'),'オペレーターにパイロットの強化は出さない')
            for _ in range(4):
                await A.click('[data-rank="1"]')
            await A.click('[data-rank="4"]')
            await B.wait_for_function('__k.sim.s.trip.ranks.join()==="0,4,0,0,1,0" && __k.sim.s.run.spent===112 && !__k.sim.s.run.coins',timeout=8000)
            await A.click('#workDone')
            # 初打の産地。個体位置と未納品のネジは共有在庫へ出さない。
            intro = await A.evaluate("""() => {
              const a=__k.sim,p=a.first;
              a.mine(p.entry.x,p.entry.y);
              return a.snap().j;
            }""")
            await B.wait_for_function('v=>__k.sim.snap().j===v',arg=intro,timeout=8000)
            ok(await B.evaluate('__k.simView.count().wild===0 && __k.sim.s.res.every(v=>!v)'),
               '産地発見と納品を区別')
            # こびとが 歩く → 神さまの 画面でも 動く
            await A.evaluate('window.__k.stick.sim(1, 0.4)')
            await A.wait_for_function('Math.hypot(__k.kobito.x - __k.S.map.spawn.x, __k.kobito.y - __k.S.map.spawn.y) > 2')
            pa = await A.evaluate('() => {__k.stick.sim(null); return [__k.kobito.x,__k.kobito.y]}')
            # 固定時間だけ待つと描画が遅い環境で歩行途中を測ってしまう。受信と描画を別々に確認。
            await B.wait_for_function('''([x,y])=>{
              const m=__k.kobito.net;
              return m && m.m===0 && Math.abs(m.x-x)<=.0051 && Math.abs(m.y-y)<=.0051;
            }''',arg=pa,timeout=8000)
            await B.wait_for_function('''([x,y])=>Math.hypot(__k.kobito.x-x,__k.kobito.y-y)<.01''',arg=pa,timeout=8000)
            pb = await B.evaluate('[__k.kobito.x, __k.kobito.y]')
            ok(abs(pa[0] - pb[0]) < .15 and abs(pa[1] - pb[1]) < .15, f'こびとの 位置が そろわない {pa} {pb}')
            ok(await B.evaluate('__k.kobito.net && Math.hypot(__k.kobito.net.x - __k.S.map.spawn.x, __k.kobito.net.y - __k.S.map.spawn.y)') > 1.5, 'こびとが 歩いた ぶんが 届いて いない')
            # 神さまの ピン → こびとの 画面
            await B.mouse.click(195, 300); await A.wait_for_function('window.__k.pin.visible')
            qa, qb = await A.evaluate('__k.S.pin'), await B.evaluate('__k.S.pin'); ok(qa == qb, f'ピンの 場所が そろわない {qa} {qb}')
            await A.wait_for_function('!document.querySelector("#pinArrow").hidden')   # こびとの 画面に ピンへの 矢印
            # 中身：こびと役の 鉄が 神さまの 画面にも・神さまが 砲台を 頼む → 2人とも 建つ・通常兵は地上だけに映る
            await A.evaluate('window.__k.sim.s.res[1] = 5'); await B.wait_for_function('document.querySelector("#nIron").textContent === "5"', timeout=8000)
            await B.click('#cards [data-card="0"]')
            pt = await B.evaluate('(() => { const k = window.__k, r = k.S.map.roads[k.sim.enemyRoad].pts[10], [X, Z] = k.S.world.toWorld(r[0] + 1.7, r[1]); return k.views.C.project({ x: X, y: 0, z: Z }); })()')
            await B.mouse.click(pt[0], pt[1]); await A.wait_for_function('window.__k.sim.s.turrets.length === 1', timeout=8000); await B.wait_for_function('window.__k.sim.s.turrets.length === 1 && window.__k.sim.s.res[1] === 3', timeout=8000)
            ok(await A.evaluate('__k.sim.s.res[1]') == 3 and not await B.evaluate('__k.pin.visible && __k.S.pin.x > 900'), '砲台の 値段が 引かれない')
            # 同じ塔の上へ もう1つ＝重ねて強化（「強化」のカードは なくした）
            await B.mouse.click(*pt)
            for pg in (A,B):
                await pg.wait_for_function('__k.sim.s.turrets[0]?.up && __k.sim.s.res[1] === 0', timeout=8000)   # 攻撃塔の強化＝ネジ3
            await B.click('#cards [data-card="0"]')
            ok(await B.evaluate('__k.S.card===-1 && __k.sim.s.turrets.length===1'), '重ねたのに 塔が ふえた・札が はずれない')
            await A.click('#wallet')
            await A.click('[data-tab="2"]')
            ok(not await A.locator('#workBody [data-region]').count(),'作戦から順番を変更できない')
            route=await A.evaluate('__k.sim.s.trip.route.slice()')
            await A.click('#workDone')
            ok(not await B.locator('#grace,#rail [data-page],#opGuard,#opAid').count(), 'オペレーターの画面に 外したボタンが のこっている')
            for pg in (A,B):
                await pg.wait_for_function('r=>__k.sim.s.trip.route.join()===r.join()',arg=route,timeout=8000)
            await A.evaluate('(() => { const k = window.__k, c = { kx: k.kobito.x, ky: k.kobito.y, bx: k.kobito.x, by: k.kobito.y }; k.sim.s.left=0; for (let i = 0; i < 40; i++) k.sim.step(.05, c); })()')
            await B.wait_for_function('window.__k.sim.s.run.alert>0 && __k.sim.s.enemies.length===0 && __k.simView.count().enemies===0 && window.__k.sim.s.wave === 1', timeout=8000)
            ok(await A.evaluate('__k.sim.s.enemies.length') > 0, 'こびと役に 敵が いない')
            # こびと側で強化対象を倒し、神さまには巣の再出現と効果だけを届ける。
            await A.wait_for_function('__k.sim.s.farm.camps.find(c=>c.kind===6).toys.length',timeout=20000)
            await A.evaluate("""() => {
              const f=__k.sim.s.farm;
              const camp=f.camps.find(c=>c.kind===6);
              camp.cold=false;camp.toys[0].hp=0;
              __k.sim.farm.finish();
            }""")
            farm_ok='__k.sim.farm.active(6)&&__k.sim.s.farm.camps.find(c=>c.kind===6).back>__k.sim.s.t&&__k.simView.count().wild===0'
            await B.wait_for_function(farm_ok,timeout=8000)
            # 1体撃破したときのお金は再接続しても同じ。次の兵がいれば個別位置はやはり見えない。
            coins = await A.evaluate('''() => {
              const k=__k,s=k.sim.s;
              s.enemies[0].hp=0;
              k.sim.step(.05,{kx:k.kobito.x,ky:k.kobito.y,bx:k.kobito.x,by:k.kobito.y});
              return s.run.coins;
            }''')
            ok(coins>0,'撃破コインがない')
            await B.wait_for_function('n=>__k.sim.s.run.coins===n',arg=coins,timeout=8000)
            # 次の地域の遠方にあるタレット。時間を再開時から数え直さない。
            deadline=await A.evaluate("""()=>{
              const {sim}=__k, [x,y]=sim.at(sim.enemyRoad+sim.s.trip.route[2],24)
              sim.arsenal.add({x,y},1)
              return sim.snap().life[0]
            }""")
            await B.wait_for_function('end=>__k.sim.snap().life[0]===end',arg=deadline,timeout=8000)
            # 切れても もどれる（読みこみ直し＝同じ 席・同じ 地図・ピンと 位置が もどる）
            await B.reload(); await B.wait_for_function('window.__boot'); await B.wait_for_function('window.__k && window.__k.S.playing && !window.__k.S.solo', timeout=15000)
            ok(await role(B) == 'kami' and await B.evaluate('__k.S.seed') == sa[0], '読みこみ直しても 同じ 席・同じ 地図')
            await B.wait_for_function('window.__k.kobito.net', timeout=8000)
            pb = await B.evaluate('[__k.kobito.net.x, __k.kobito.net.y]'); ok(abs(pa[0] - pb[0]) < .15, 'もどった あと こびとの 位置が 届く')
            await B.wait_for_function('window.__k.sim.s.turrets[0]?.up && window.__k.sim.s.wave === 1', timeout=8000)   # 世界の ようすも もどる
            ok(await B.evaluate('__k.sim.s.run.coins')==coins, '再接続時にコインがずれた')
            await B.wait_for_function(farm_ok,timeout=8000)
            ok(await B.evaluate('__k.sim.s.trip.ranks.join()==="0,4,0,0,1,0"'),'復帰後もLv.5とLv.2の2枠を保持')
            ok(await B.evaluate('__k.sim.snap().j')==intro,'復帰後の初期方面と発見済みの産地')
            ok(await B.evaluate('__k.sim.snap().life[0]')==deadline,'復帰後も同じタレットの期限')
            # こびとの足元の罠。未攻略の別の道を選び、転送中の消費を避ける。
            await A.evaluate("""() => {
              const k=__k,r=k.sim.enemyRoad+k.sim.s.trip.route[1];
              const [x,y]=k.S.map.roads[r].pts.find(([x,y])=>!k.sim.arsenal.canTrap(1,Math.round(x*10)/10,Math.round(y*10)/10));
              Object.assign(k.kobito,{x,y});
            }""")
            await A.click('#trap2')
            await B.wait_for_function('__k.sim.s.run.trapSlot===1 && __k.sim.s.traps.length===1',timeout=8000)
            placed = await A.evaluate('__k.sim.s.traps[0]')
            ok(placed == await B.evaluate('__k.sim.s.traps[0]') and await B.evaluate('__k.sim.s.run.trapCd[1]>0'),
               '罠の位置・種類・待ち時間が一致しない')
            ok(not await B.is_visible('#acts'), '神さまに足元の設置ボタンが表示された')
            # オペレーターの「生産」のページ（産地ごとのボタン）をパイロット端末で確定。1回押したら1件だけ・二重に引かない。自動化は歯車で払う（工場＝歯車2）。
            await A.evaluate("""() => { const s=__k.sim.s; s.res[0]=0; s.res[1]=0; s.res[2]=4; }""")
            await B.click('#opLine')
            for i in (0,1):
                await B.wait_for_function(f'app.classList.contains("p-line") && !document.querySelector(\'#lines .line[data-res="{i}"]\').disabled && __k.sim.s.res[2]==={4-2*i}',timeout=8000)
                await B.click(f'#lines .line[data-res="{i}"]')
                for pg in (A,B):
                    await pg.wait_for_function(f'__k.sim.s.trip.rigs.length==={i+1} && __k.sim.s.res[2]==={2-2*i}',timeout=8000)
            await B.wait_for_function('[...document.querySelectorAll("#lines .line")].every(e=>e.disabled)',timeout=8000)
            ok(await A.evaluate('__k.sim.s.run.served')==await B.evaluate('__k.sim.s.run.served'), '歯車がないのに ボタンが押せる・受けた発注の数がずれた')
            await B.click('#opTower')
            await B.wait_for_function('!app.classList.contains("p-line")')
            print('FINISH PAIR OK')
            # 初期方面と違う地域へ。相手にもその場にいるボスと、撤退時の傷が届く。
            i = await A.evaluate("""() => {
              const {sim,kobito}=__k,i=(sim.s.first.lane+2)%4;
              const {x,y}=sim.posts.look(i);
              Object.assign(kobito,{x,y});
              return i;
            }""")
            await B.wait_for_function(f'__k.sim.s.trip.arena==={i} && __k.sim.s.enemies.some(e=>e.kind===2 && e.r===__k.sim.enemyRoad+{i})',timeout=12000)
            await A.evaluate("""() => {
              const e=__k.sim.s.enemies.find(e=>e.kind===2);
              e.hp=e.max/2;
              __k.kobito.reset();
            }""")
            await B.wait_for_function(f'__k.sim.s.trip.arena===-1 && __k.sim.posts.damage({i})>0',timeout=8000)
            ok(await A.evaluate('__k.sim.snap().o')==await B.evaluate('__k.sim.snap().o'),'離脱した地域・保存した傷と回復開始時刻の一致')
            print('STRONGHOLD PAIR OK')
            # ホストが 地図を 変える → 2人とも 新しい 地図
            await A.evaluate('__k.sim.s.phase=1')
            await B.click('#endRetry'); await A.click('#endRetry'); await B.wait_for_function(f'window.__k.S.seed !== {sa[0]}'); ok(await A.evaluate('__k.S.seed') == await B.evaluate('__k.S.seed'), 'やり直しの 地図が 同じ')
            # 新しい地図で大型を早めに登場させ、両端末で種類・残耐久を確認。
            await A.evaluate('__k.sim.s.farm.next=0')
            await B.wait_for_function('__k.sim.s.farm.big && __k.simView.count().wild===1',timeout=8000)
            big='[__k.sim.s.farm.big.kind,__k.sim.s.farm.big.toys.reduce((n,e)=>n+e.hp,0)]'
            ok(await A.evaluate(big)==await B.evaluate(big),'大型目標の種類と残耐久')
            await A.evaluate('__k.sim.s.phase=1')
            await A.click('#endSwap'); await B.click('#endSwap')
            await B.wait_for_function('__k.S.role==="kobito" && __k.S.playing && !__k.sim.s.phase')
            await A.wait_for_function('__k.S.role==="kami"')
            await B.evaluate("""()=>{
              const {sim}=__k, [x,y]=sim.at(sim.enemyRoad,11)
              sim.arsenal.add({x,y},2)
              sim.arsenal.add({x:x+3,y},-1)
            }""")
            await A.wait_for_function('__k.sim.s.turrets.length===2 && __k.sim.snap().life.length===1',timeout=8000)
            await B.evaluate("""()=>{
              const {sim,kobito:{x,y}}=__k
              for(let i=0;i<400;i++)sim.step(.05,{kx:x,ky:y,bx:x,by:y})
            }""")
            for pg in (A,B):
                await pg.wait_for_function('__k.sim.s.turrets.length===1 && __k.sim.s.turrets[0].type===-1 && !__k.sim.snap().life.length',timeout=8000)
            print('TURRET PAIR OK 20s, reconnect, role swap')
            await B.evaluate('''() => {
              const {sim,kobito:k}=__k
              const step=()=>sim.step(.05,{kx:k.x,ky:k.y,bx:k.x,by:k.y})
              for(let j=0;j<1800&&!sim.life.mail.live;j++)step()
              const v=sim.life.mail.live
              for(let j=0;j<40&&sim.s.t<v.at+1.85;j++)step()
              k.x=v.spots[1].x;k.y=v.spots[1].y;step()
            }''')
            await A.wait_for_function('__k.sim.life.mail.live?.chosen>0',timeout=8000)
            ok(await A.evaluate('__k.sim.snap().am.slice(1,6)')==await B.evaluate('__k.sim.snap().am.slice(1,6)'), '帰り便の出発位置と選んだ荷物')
            print('AIRMAIL PAIR OK')
            await B.evaluate('__k.sim.s.hp=6')
            await A.wait_for_function('__k.sim.s.hp===6')
            ok(await A.is_visible('#cards') and await B.is_visible('#stick'),'部屋を保って役割交代')
            # 出る：2回 押す
            await B.click('#homeBtn'); ok(await B.is_visible('#leaveAsk') and await B.evaluate('!__k.S.solo'), '出る 前の 確かめが 出ない')
            await B.click('#leaveNo'); ok(not await B.is_visible('#leaveAsk') and await B.evaluate('!__k.S.solo'), '「やめる」で 部屋に のこる')
            await B.click('#homeBtn'); await B.click('#leaveYes'); await B.wait_for_function('window.__k.S.solo && document.querySelector("#app").classList.contains("title")')
            await A.wait_for_function('!document.querySelector("#mateBadge").hidden'); ok('待って' in await A.text_content('#mateBadge'), '相手が 出た あとの 札')
            await A.close(); await B.close()
            # 90秒の固定盤面。役割交代しても演出の番号は引き継がない。
            A = await page(b, BASE + '/?dev=1')
            await A.click('#playMenu'); await A.click('#btnPair'); await A.click('#pMake')
            await A.wait_for_function('pCodeN.textContent.length===5')
            await A.select_option('#roomDrill','3')
            B = await page(b, BASE + '/?dev=1&room=' + await A.text_content('#pCodeN'))
            await A.click('#pGo')
            await B.wait_for_function('document.querySelector("#meeting span").textContent.includes("90秒")')
            await B.click('#ready'); await A.click('#ready')
            for pg in (A,B):
                await pg.wait_for_function('__k.S.playing && __k.S.drill===3 && __k.sim.s.enemies[0]?.kind===5')
                ok(await pg.evaluate('__k.S.seed===30 && __k.S.practice'),'練習の地図と報酬')
            await A.evaluate("""() => {
              const {sim}=__k, b=sim.s.enemies[0];
              b.freeze=15;b.hp=7;
            }""")
            await A.click('#ask')
            await A.wait_for_function('__k.S.labels?.length')
            await A.mouse.click(*await A.evaluate('[__k.S.labels[0].x,__k.S.labels[0].y]'))
            await B.wait_for_function('__k.sim.s.run.request && __k.sim.s.run.request.id===undefined')
            await B.click('#cards [data-card="0"]')
            await B.wait_for_function('__k.S.labels?.length')
            pt=await B.evaluate('[__k.S.labels[0].x,__k.S.labels[0].y]')
            await B.mouse.click(*pt)
            ok(await B.evaluate('__k.sim.s.turrets.length===1 && !__k.sim.s.enemies[0].cap.broken'),'選択中の誤建設防止')
            await B.click('#cards [data-card="0"]')
            await B.mouse.click(*pt)
            await A.wait_for_function('__k.sim.s.enemies[0]?.cap.who===2')
            await A.evaluate("""() => {
              const {sim}=__k, b=sim.s.enemies[0];
              sim.step(.05,{kx:b.x,ky:b.y,moving:true,bx:b.x,by:b.y});
            }""")
            await B.wait_for_function('__k.sim.s.relay.serial===1')
            await B.reload()
            await B.wait_for_function('window.__boot && __k.S.playing && __k.S.drill===3 && __k.sim.s.relay.serial===1')
            ok(await B.evaluate('__k.S.seed===30 && __k.S.role==="kami"'),'90秒の作戦を復元')
            await A.evaluate("""() => {
              const {sim}=__k;
              for(let i=0;i<1800&&!sim.s.phase;i++){
                sim.step(.05,{kx:0,ky:0,moving:false,bx:0,by:0});
                sim.s.ev.length=0;
              }
            }""")
            for pg in (A,B):
                await pg.wait_for_function('!endBox.hidden && endP.textContent.includes("被害")')
                ok(await pg.text_content('#earned')=='練習終了','練習報酬なし')
            await A.click('#endSwap');await B.click('#endSwap')
            for pg in (A,B):
                await pg.wait_for_function('__k.S.playing && __k.S.drill===3 && !__k.sim.s.phase && __k.sim.s.relay.serial===0')
            ok(await B.is_visible('#stick') and await A.is_visible('#cards'),'試遊の役割交代')
            print('COOP PAIR OK')
            await A.close(); await B.close(); await b.close()
        stop(); srv.wait(timeout=15); time.sleep(1)
        # サーバーが ない とき：ひとことが 出て、ソロで 遊べる
        async with async_playwright() as p:
            b = await p.chromium.launch(args=ARGS)
            import functools, http.server, threading
            class Q(http.server.SimpleHTTPRequestHandler):
                def log_message(self, *a): pass
            st = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); threading.Thread(target=st.serve_forever, daemon=True).start()
            C = await page(b, f'http://127.0.0.1:{st.server_address[1]}/index.html?dev=1&api=http://127.0.0.1:{PORT}'); await C.click('#playMenu'); await C.click('#btnPair'); await C.click('#pMake')
            await C.wait_for_function('document.querySelector("#pMsg").classList.contains("bad")', timeout=15000); ok('ソロで遊べます' in await C.text_content('#pMsg'), 'つながらない ときの ひとこと')
            await C.click('#pairBack'); await C.click('#btnSolo'); ok(await C.evaluate('__k.S.playing && __k.S.solo'), 'つながらなくても ソロで 遊べる')
            await b.close(); st.shutdown()
    finally:
        stop()
    for e in errs[:8]: bad.append('ページの エラー：' + e)
    print('\n'.join('NG  ' + x for x in bad) if bad else 'ふたりの点検 OK')
    sys.exit(1 if bad else 0)


asyncio.run(main())
