#!/usr/bin/env python3
"""画面の 点検：掘る・運ぶ・砲台・敵の 波・こびとが 歩ける・海に 出ない・神さまの タップで ピンが 出る・全体図の 行き来・ページの エラーなし。
使い方:  python3 tools/playCheck.py   → さいごに「画面の点検 OK」
いる物:  Python の playwright（chromium）"""
import asyncio, functools, http.server, pathlib, sys, threading
from playwright.async_api import async_playwright
from seedCheck import check_seed
from roomCheck import check_room, check_loadout, check_result_layout
from finishCheck import check_finish
from strongholdCheck import check_strongholds
from routeCheck import check_route
from figureCheck import check_figures
from polishCheck import check_polish, arc_layout

ROOT = pathlib.Path(__file__).resolve().parent.parent

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

async def gestures(pg,ok):
    session = await pg.context.new_cdp_session(pg)
    await session.send('Emulation.setTouchEmulationEnabled', {'enabled':True,'maxTouchPoints':3})
    async def dispatch(kind,*points):
        await session.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=list(points)))
    async def center(selector,i):
        b = await pg.locator(selector).bounding_box()
        return dict(x=b['x']+b['width']/2,y=b['y']+b['height']/2,id=i)
    stick = await center('#stick',1)
    stick['x'] += 44
    place = await center('#place',2)
    trap = await center('#trap',2)
    other = await center('#trap2',2)
    ok(not await pg.locator('#order,#mates,#mode,#haul,#switchGun,#switchTrap').count(),'仲間の指示・常時表示が残っている')
    await dispatch('Start',trap)
    await dispatch('End')
    ok(await pg.evaluate('!__k.sim.s.traps.length && !__k.sim.s.run.trapCd[0] && toast.textContent.includes("ひろば")'),'広場の罠を拒否')
    # 工房前の広場では周囲の空き地へ勝手に置かない。次に道まで移動して押す。
    await pg.evaluate('__k.sim.s.res[1]=6')
    await dispatch('Start',place)
    await dispatch('End')
    ok(await pg.evaluate('!__k.sim.s.turrets.length && __k.sim.s.res[1]===6 && toast.textContent.includes("ひろば")'),'設置不可なのに移動したか、鉄を消費した')
    await pg.evaluate("""() => {
      const k=__k;
      const [x,y]=k.S.map.roads[k.sim.enemyRoad].pts[11];
      Object.assign(k.kobito,{x,y});
      place.addEventListener('pointerdown',()=>{
        window.pressedAt=[k.kobito.x,k.kobito.y].map(v=>Math.round(v*10)/10);
      },{capture:true,once:true});
    }""")
    await dispatch('Start',stick)
    await dispatch('Start',stick,place)
    ok(await pg.evaluate("""() => {
      const k=__k,t=k.sim.s.turrets[0];
      return k.stick.vec().m>.5 && aim.hidden && hint.hidden && t && t.x===pressedAt[0] &&
        t.y===pressedAt[1] && k.sim.s.res[1]===6;
    }"""), '移動中、押した瞬間の足元に投下されない')
    # 押したまま離れ、別の指を動かしても砲台の移動や追加投下はしない
    await pg.evaluate('__k.step(30)')
    await dispatch('Move',stick,dict(x=120,y=160,id=2))
    await dispatch('End',place)
    ok(await pg.evaluate("""() => {
      const s=__k.sim.s,t=s.turrets[0];
      return s.turrets.length===1 && t.x===pressedAt[0] && t.y===pressedAt[1] && s.res[1]===6 && aim.hidden;
    }"""),'ドラッグ・長押しで砲台が動くか二重に置かれた')
    second = await center('#place2',2)
    await pg.evaluate("()=>{const k=__k,[x,y]=k.S.map.roads[k.sim.enemyRoad].pts[20];Object.assign(k.kobito,{x,y})}")
    await dispatch('Start',stick,second)
    await dispatch('End',second)
    ok(await pg.evaluate('__k.sim.s.turrets[1]?.type===__k.sim.s.run.guns[1]+1 && __k.stick.vec().m>.5'),'移動中に2基目を直接投下')
    await pg.evaluate("""() => {
      const k=__k,[x,y]=k.S.map.roads[k.sim.enemyRoad].pts[14];
      Object.assign(k.kobito,{x,y});
      trap.addEventListener('pointerdown',()=>{
        window.trapAt=[k.kobito.x,k.kobito.y].map(v=>Math.round(v*10)/10);
      },{capture:true,once:true});
    }""")
    await dispatch('Start',stick,trap)
    ok(await pg.evaluate("""() => {
      const k=__k,s=k.sim.s,t=s.traps[0];
      return k.stick.vec().m>.5 && t && t.x===trapAt[0] && t.y===trapAt[1] && t.kind===s.run.traps[0] && s.run.trapCd[0]>0;
    }"""),'移動中、押した瞬間の足元に罠を置けない')
    await dispatch('Move',stick,dict(x=125,y=160,id=2))
    await dispatch('End',trap)
    await pg.wait_for_function("trapStatus.textContent.includes('秒')",timeout=4000)
    await pg.evaluate("()=>{const k=__k,[x,y]=k.S.map.roads[k.sim.enemyRoad].pts[24];Object.assign(k.kobito,{x,y})}")
    await dispatch('Start',stick,other)
    await dispatch('End',other)
    ok(await pg.evaluate('__k.sim.s.traps[1]?.kind===__k.sim.s.run.traps[1] && __k.sim.s.run.trapCd.every(v=>v>0) && __k.stick.vec().m>.5'),'移動中に2つ目の罠を直接設置')
    await dispatch('End')
    ok(await pg.evaluate('!__k.stick.vec().m && !document.querySelector("#acts .pushed")'),'指を離すと押し面が戻る')
    await pg.evaluate('Object.assign(__k.kobito,{x:pressedAt[0],y:pressedAt[1]})')
    await pg.click('#place')
    ok(await pg.evaluate('__k.sim.s.turrets.length===2 && __k.sim.s.res[1]===6 && toast.textContent.includes("近すぎ")'),'既存砲台と重なる位置に投下')
    await pg.evaluate("""() => {
      const k=__k,[x,y]=k.S.map.roads[k.sim.enemyRoad].pts[17];
      Object.assign(k.kobito,{x,y}); k.sim.s.res[1]=0;
    }""")
    await pg.click('#place')
    ok(await pg.evaluate('__k.sim.s.turrets.length===3 && __k.sim.s.res[1]===0'),'鉄ゼロでも足元投下できる')
    await pg.evaluate('__k.sim.s.res[1]=4')
    await dispatch('Start',place)
    await dispatch('Cancel')
    ok(await pg.evaluate('__k.sim.s.turrets.length===3 && __k.sim.s.res[1]===4'),'投下後の中断で消えたか二重消費')
    # 全体図では選んだカードの着地点予告と、端での取消を残す。
    await pg.evaluate("__k.setView('kami');document.querySelector('.card').click()")
    await dispatch('Start',dict(x=pg.viewport_size['width']//2,y=pg.viewport_size['height']//2,id=2))
    ok(await pg.is_visible('#aim'),'全体図の設置予告がない')
    await dispatch('Move',dict(x=3,y=170,id=2))
    await dispatch('End')
    ok(await pg.evaluate('aim.hidden && __k.sim.s.turrets.length===3 && __k.sim.s.res[1]===4'),'全体図の端で取り消せない')
    await pg.evaluate("__k.setView('kobito');__k.newWorld(7)")

async def hud_art(pg,ok):
    # SVG参照切れ・透明なボタン・ゲージ潰れは、座標だけの判定では検出できない。
    state=await pg.evaluate("""() => {
      const sheet=document.querySelectorAll('#toyKit');
      const drawn=el=>{
        const use=el.querySelector('use');
        if(!use || use.getAttribute('href')!=='#piece-'+el.dataset.art)return false;
        const box=use.getBBox();
        return box.width>0 && box.height>0;
      };
      const skin=(el,part=null)=>getComputedStyle(el,part).backgroundImage.includes('data:image/svg+xml');
      const bar=document.getElementById('statusBar');
      const els=[...bar.children].filter(el=>el.clientWidth>0);
      const old=[nWood.textContent,nIron.textContent,wallet.querySelector('b').textContent];
      nWood.textContent=nIron.textContent='999'; wallet.querySelector('b').textContent='1234';
      const bounds=els.map(e=>e.getBoundingClientRect());
      const fit=els.every((e,i)=>e.scrollWidth<=e.clientWidth+1 && bounds[i].right<=innerWidth-8 &&
        (!i||bounds[i-1].right<=bounds[i].left) && (!e.matches('button')||bounds[i].height>=44));
      const gauge=hpFill.parentElement.clientWidth>35 && life.getBoundingClientRect().left>=baseHp.querySelector('small').getBoundingClientRect().right-1;
      const bad=fit&&gauge?[]:els.map(e=>[e.id||e.className,e.clientWidth,e.scrollWidth,e.clientHeight]);
      [nWood.textContent,nIron.textContent,wallet.querySelector('b').textContent]=old;
      return [bad,fit,gauge,bar.offsetHeight<=48, !document.querySelector('#waveNote,.nCore,#mates'),sheet.length===1, [...document.querySelectorAll('[data-art]')].filter(el=>el.clientWidth>0).every(drawn),
        skin(baseHp), ...(__k.S.view==='kami'?[skin(nWood.parentElement),cards.querySelectorAll('.card use').length===5]:
        [skin(stick),skin(stick.firstElementChild,'::after'),[...acts.children].every(b=>getComputedStyle(b,'::after').backgroundImage.includes('gradient')&&drawn(b.querySelector('i'))),hpFill.parentElement.clientWidth>12])];
    }""")
    ok(not state[0] and all(state[1:]),f'{pg.viewport_size} ゲージ・ボタン枠・共通の絵 {state}')

async def layouts(pg,ok):
    for w,h in [(320,480),(320,568),(390,844),(768,1024),(1024,768),(1024,1366),(1366,1024)]:
        await pg.set_viewport_size(dict(width=w,height=h))
        await pg.evaluate("() => {__k.setView('kobito'); __k.kobito.reset()}")
        await arc_layout(pg,ok,w,h)
        await hud_art(pg,ok)
        ok(await pg.evaluate("""() => {
          const k=__k, at=x=>k.views.C.project({x,y:0,z:0})[0];
          const [a,b]=k.kobito.mates;
          return Math.abs(at(1)-at(0))<=48.1 && a.x<k.kobito.x && b.x>k.kobito.x;
        }"""), f'{w}x{h} カメラが近すぎるか仲間が重なる')
        await pg.evaluate("__k.setView('kami')")
        await hud_art(pg,ok)
        ok(await pg.evaluate("""() => {
          const top=document.getElementById("statusBar").getBoundingClientRect().bottom, bottom=rail.getBoundingClientRect().top;
          return top<bottom
            && [...cards.children].every(e=>e.scrollWidth<=e.clientWidth+1 && e.scrollHeight<=e.clientHeight+1)
            && __k.S.map.nodes.filter(n=>n.kind==='boss').every(n=>{
              const [x,z]=__k.S.world.toWorld(n.x,n.y), [u,v]=__k.views.C.project({x,y:0,z});
              return u>10 && u<innerWidth-10 && v>top+8 && v<bottom-8;
            });
        }"""), f'{w}x{h} 四隅かカードが隠れる')
        # 陸地の投影面積と、横向きでも狙った位置に戻ること。四隅は陸の端まで測る。
        result = await pg.evaluate("""() => {
          const k=__k, {views,S}=k, m=S.map;
          const us=[],vs=[], top=document.getElementById("statusBar").getBoundingClientRect().bottom, bottom=rail.getBoundingClientRect().top;
          m.tile.forEach((t,i)=>{
            if (!t) return;
            const [x,z]=S.world.toWorld(i%m.W,Math.floor(i/m.W)),[u,v]=views.C.project({x,y:0,z});
            us.push(u);vs.push(v);
          });
          const l=Math.min(...us),r=Math.max(...us),a=Math.min(...vs),b=Math.max(...vs);
          const accurate=m.nodes.every(n=>{
            const [x,z]=S.world.toWorld(n.x,n.y),p=views.ground(...views.C.project({x,y:0,z}));
            return p && Math.hypot(p.x-x,p.z-z)<.05;
          });
          return [l>3 && r<innerWidth-3 && a>top && b<bottom, accurate, (r-l)/innerWidth,(b-a)/(bottom-top)];
        }""")
        ok(result[0] and result[1] and result[2] > (.66 if h<540 else .84) and result[3]>.81,
           f'{w}x{h} 全体図の表示範囲かタップ判定 {result}')
        if w>h:
            ok(await pg.is_visible('#north'),'横持ちの北表示がない')

async def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
    errs, bad = [], []
    def ok(c, msg):
        if not c: bad.append(msg)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 390, 'height': 844})
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.goto(base + '?seed=7&dev=1'); await pg.wait_for_function('window.__boot')
        ok(await pg.is_visible('#title'), 'タイトルが 出ない')
        await check_seed(pg,ok)
        await check_room(pg,ok)
        await check_loadout(pg,ok)
        await pg.click('#playMenu')
        await pg.click('#btnSolo')
        route=await pg.evaluate('__k.sim.s.trip.route.join()')
        ok(await pg.evaluate('''() => { const {s,regions}=__k.sim, a=s.trip;
          return a.hero===1 && s.run.guns[1]===2 && a.hand[3]===10 && s.run.god===3 && a.route.join()==='1,2,3,0'; }'''), '出発時の人選・手札・旧設定よりタネ7の抽選を優先')
        await pg.evaluate('__k.sim.s.run.coins=7')
        await pg.click('#upgradeBtn')
        stopped=await pg.evaluate('__k.sim.s.t')
        await pg.click('[data-rank="0"]')
        ok(stopped==await pg.evaluate('__k.sim.s.t'),'ソロの強化中は時間停止')
        await pg.click('#workDone')
        await pg.click('#wallet')
        stopped=await pg.evaluate('__k.sim.s.t')
        await pg.click('[data-tab="2"]')
        ok(not await pg.locator('#workBody [data-region]').count() and '攻略順' not in await pg.inner_text('#workBody'),'作戦に順番の指定なし')
        ok(await pg.evaluate('''order => { const {s}=__k.sim;
          return s.trip.ranks[0]===1 && s.trip.route.join()===order && s.run.coins===0; }''',route) and stopped==await pg.evaluate('__k.sim.s.t'), '作戦中の停止・強化・地域の維持')
        await pg.click('#workDone')
        ok(await pg.is_visible('#stick') and await pg.is_visible('#acts') and not await pg.is_visible('#cards'), 'こびとの 画面の わくが 出ない')
        await gestures(pg,ok)
        ok(await pg.evaluate("JSON.parse(localStorage.getItem('kobito.workshop.build.1')).guns[1]===2"),'編成を保存')
        await pg.evaluate("localStorage.removeItem('kobito.workshop.build.1')")
        await pg.evaluate('() => {__k.sim.s.hp=3;if("life" in __k.sim.s.trip)throw Error("個人HP");}')
        await pg.wait_for_function('life.textContent==="3/10"',timeout=8000)
        ok(await pg.evaluate('baseHp.classList.contains("hurt") && hpFill.style.width==="30%" && baseHp.ariaLabel==="トイベースの耐久値"'),'拠点HPとこびとの体力が混在')
        await pg.evaluate('__k.sim.s.hp=10')
        await pg.wait_for_function('life.textContent==="10/10" && !baseHp.classList.contains("hurt")')
        # 8方向に 歩く：動く・いつも 陸の 上（まうえは すぐ ホームの 建物に 当たって 止まる）
        for dx, dy in [(1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)]:
            r = await pg.evaluate('''([dx, dy]) => { const k = window.__k; k.kobito.reset(); const x0 = k.kobito.x, y0 = k.kobito.y;
              k.stick.sim(dx, dy); let sea = 0; for (let i = 0; i < 900; i++) { k.step(1); const m = k.S.map; if (!m.tile[Math.round(k.kobito.y) * m.W + Math.round(k.kobito.x)]) sea++; }
              k.stick.sim(null); return { moved: Math.hypot(k.kobito.x - x0, k.kobito.y - y0), sea }; }''', [dx, dy])
            ok(r['moved'] > (1 if (dx, dy) == (0, -1) else 3), f'向き {dx},{dy}：歩けない（{r["moved"]:.1f}マス）'); ok(r['sea'] == 0, f'向き {dx},{dy}：海に 出た')
        # 全体図 → もどる
        await pg.click('#mapBtn')
        ok(await pg.is_visible('#cards') and await pg.is_visible('#backBtn') and await pg.is_visible('#slowNote'), '全体図が 開かない')
        await pg.mouse.click(195, 420)
        ok(await pg.evaluate('window.__k && document.querySelector("#app").classList.contains("v-kami")'), '神さまの 視点で ない')
        await pg.click('#cards .card:nth-child(2)'); ok(await pg.evaluate('__k.S.card')==1,'強化を選べない')
        await pg.click('#cards .card:nth-child(3)'); ok(await pg.evaluate('window.__k.S.card') == 2, 'ばね罠を選べない')
        await pg.click('[data-page="2"]')
        await pg.click('#cards .card:first-child')
        ok(await pg.evaluate('__k.S.card===6'),'基本のつみき砲を選べない')
        await pg.evaluate('__k.sim.economy.progress(18)')
        await pg.click('#grace')
        stopped=await pg.evaluate('__k.sim.s.t')
        await pg.click('[data-bless="1"]')
        await pg.locator('[data-perk]').first.click()
        ok(await pg.evaluate('__k.sim.s.run.bless===1 && !__k.sim.s.run.choice?.length') and stopped<await pg.evaluate('__k.sim.s.t'),'加護と止まらない信仰3択')
        await pg.click('#workDone')
        await pg.click('#backBtn'); ok(await pg.is_visible('#stick'), 'こびとの 画面に もどれない')
        await pg.click('#wallet')
        await pg.click('[data-tab="1"]')
        ok(not await pg.locator('[data-socket],[data-replace],[data-rank]').count() and await pg.evaluate('!__k.sim.s.traps.length'),'保護・回収と強化を分離')
        await pg.click('#workDone')
        await pg.click('#ask')
        ok(await pg.evaluate('__k.S.ask===0 && !workshop.open'),'合図は字をえらばず、すぐ場所えらびになる')
        await pg.click('#ask')
        ok(await pg.evaluate('__k.S.ask==null && !__k.sim.s.run.request'),'合図の取り消し')
        await pg.click('#ask')
        await pg.mouse.click(196,320)
        await pg.wait_for_selector('#request',state='visible',timeout=8000)
        ok(await pg.evaluate('!!__k.sim.s.run.request') and (await pg.inner_text('#request')).strip() in ('!','✓'),'印の吹き出しが見えない・字が入っている')
        # 神さまの 画面：陸を タップ → ピン・海を タップ → 出ない
        await pg.goto(base + '?scene=kami&seed=7&dev=1'); await pg.wait_for_function('window.__boot')
        await pg.mouse.click(195, 380); await pg.wait_for_timeout(200)
        ok(await pg.evaluate('window.__k.S.playing') and not await pg.is_visible('#backBtn'), '神さま役の 画面で ない')
        ok(await pg.evaluate('window.__k.pin.visible'), '陸を タップしても ピンが 出ない')
        await pg.evaluate('window.__k.pin.visible = false'); await pg.mouse.click(6, 420); await pg.wait_for_timeout(200)
        ok(not await pg.evaluate('window.__k.pin.visible'), '海を タップして ピンが 出た')
        # 中身：自動採掘→ 山 → ビーバーが 運ぶ → 鉄が ふえる
        await pg.goto(base + '?scene=solo&seed=7&dev=1'); await pg.wait_for_function('window.__boot')
        await pg.evaluate('(() => { const k = window.__k, v = k.sim.veins.find(v => v.res === 1); k.kobito.x = v.x + .9; k.kobito.y = v.y; })()')
        await pg.wait_for_selector('#mining')
        ok(not await pg.query_selector('#actDig'), '手動採掘が残っている')
        try: await pg.wait_for_function('(() => { const s = window.__k.sim.s; return s.piles[1] + s.bv.carry + s.res[1] >= 2; })()', timeout=15000)
        except Exception: pass
        await pg.evaluate('__k.kobito.reset()')
        await pg.wait_for_selector('#mining',state='hidden')
        hits = await pg.evaluate('__k.sim.veins.map(v=>v.hits)')
        await pg.wait_for_timeout(600)
        ok(hits == await pg.evaluate('__k.sim.veins.map(v=>v.hits)'), '離れても掘り続けた')
        ok(await pg.evaluate('(() => { const s = window.__k.sim.s; return s.piles[1] + s.bv.carry + s.res[1]; })()') >= 1, '掘っても 鉄が 出ない')
        await pg.evaluate('(() => { const k = window.__k, c = { kx: k.kobito.x, ky: k.kobito.y, bx: k.kobito.x, by: k.kobito.y }; for (let i = 0; i < 600; i++) k.sim.step(.05, c); })()')
        try: await pg.wait_for_function('+document.querySelector("#nWood").textContent >= 1', timeout=8000)   # 数は 次の こまで 変わる（おそい 機械でも 待つ）
        except Exception: pass
        ok(await pg.evaluate('window.__k.sim.s.res[1]') >= 1 and int(await pg.inner_text('#nWood')) >= 1, 'ビーバーが 運んでも ネジの 数が ふえない')
        ok(await pg.evaluate('nWood.parentElement.classList.contains("delivered") && !nIron.parentElement.classList.contains("delivered")'), '納品の印が違う')
        # 砲台：全体図で カードを えらんで 道の そばを タップ → 建つ・鉄が へる。鉄が ないと 建たない
        await pg.evaluate('window.__k.sim.s.res=[0,2,0,0]'); await pg.click('#mapBtn'); await pg.click('#cards .card:nth-child(1)')
        pt = await pg.evaluate('(() => { const k = window.__k, r = k.S.map.roads[k.sim.enemyRoad].pts[10], [X, Z] = k.S.world.toWorld(r[0] + 1.7, r[1]); return k.views.C.project({ x: X, y: 0, z: Z }); })()')
        await pg.mouse.click(pt[0], pt[1]); await pg.wait_for_timeout(200)
        ok(await pg.evaluate('window.__k.sim.s.turrets.length') == 1 and await pg.evaluate('window.__k.sim.s.res[1]') == 0, '砲台が 建たない')
        await pg.mouse.click(pt[0] + 40, pt[1]); await pg.wait_for_timeout(200)
        ok(await pg.evaluate('window.__k.sim.s.turrets.length') == 1 and not await pg.evaluate('window.__k.pin.visible'), '鉄が ないのに 建った・ピンが 出た')
        # 敵の 波：来る・映る。何も しないと 負けて「もう一度」（連打）→ 新しい 世界
        await pg.evaluate('(() => { const k = window.__k, c = { kx: 0, ky: 0, bx: 0, by: 0 }; for (let i = 0; i < 1100 && !k.sim.s.enemies.length; i++) k.sim.step(.05, c); })()')
        await pg.wait_for_function('__k.sim.s.run.alert>0')
        ok(await pg.evaluate('!/WAVE|第[0-9]+波|撃破数/.test(app.innerText)'),'ウェーブ通知か撃破数の表示が残る')
        ok(await pg.evaluate('__k.simView.count().enemies===0 && __k.sim.s.enemies.length>0'),'神さまに通常兵が見える')
        await pg.click('#backBtn')
        try: await pg.wait_for_function('window.__k.simView.count().enemies === window.__k.sim.s.enemies.length && window.__k.sim.s.enemies.length > 0', timeout=8000)
        except Exception: pass
        r = await pg.evaluate('(() => { const k = window.__k; return { e: k.sim.s.enemies.length, v: k.simView.count().enemies, w: k.sim.s.wave }; })()')
        ok(r['w'] >= 1 and r['e'] >= 1 and r['v'] == r['e'], f'敵が 出ない・映らない（{r}）')
        await pg.evaluate('(() => { const k = window.__k, c = { kx: 0, ky: 0, bx: 0, by: 0 }; for (let i = 0; i < 9000 && !k.sim.s.phase; i++) k.sim.step(.05, c); })()')
        try: await pg.wait_for_selector('#endBox', state='visible', timeout=8000)
        except Exception: pass
        ok(await pg.is_visible('#endBox') and await pg.is_visible('#endRetry'), 'おわりの 画面が 出ない')
        await check_result_layout(pg,ok)
        await pg.evaluate('(() => { const b = document.querySelector("#endRetry"); for (let i = 0; i < 6; i++) b.click(); })()')
        try: await pg.wait_for_selector('#endBox', state='hidden', timeout=8000)
        except Exception: pass
        ok(not await pg.is_visible('#endBox') and await pg.evaluate('window.__k.sim.s.phase') == 0 and await pg.evaluate('window.__k.simView.count().turrets') == 0, '「もう一度」で 新しく ならない')
        await pg.goto(base + '?scene=map&seed=5&dev=1'); await pg.wait_for_function('window.__boot')
        # 上空で未攻略の4体が巡回し、倒した地域からのみ姿が消える。
        await pg.evaluate('window.patrol=()=>__k.simView.count().patrolling')
        await pg.wait_for_function("patrol()?.length===4",timeout=8000)
        await pg.evaluate('window.before=__k.sim.posts.look(0)')
        await pg.wait_for_function("()=>{const b=__k.sim.posts.look(0);return Math.hypot(b.x-before.x,b.y-before.y)>.3}",timeout=8000)
        await pg.evaluate("__k.sim.s.cores=1")
        await pg.wait_for_function("patrol().length===3&&!patrol().includes(__k.sim.s.trip.route[0])",timeout=8000)
        # 挟撃の両方を予告する。全体図には通常兵を個別に出さない。
        await pg.evaluate("""() => {
          const {s,waves}=__k.sim;
          s.wave=waves.findIndex(w=>w.flank!=null);
          s.left=5;
          window.warnedRoads=__k.sim.raids.warning();
        }""")
        await pg.wait_for_function("""() => {
          const k=__k,g=battleFx.getContext('2d');
          return k.S.map.roads.slice(0,4).filter((_,i)=>warnedRoads&(1<<i)).filter(road=>{
            const [x,z]=k.S.world.toWorld(...road.pts[16]);
            const [u,v]=k.views.C.project({x,y:.06,z});
            const [r,gold,b,a]=g.getImageData(Math.round(u),Math.round(v),1,1).data;
            return a>120&&r>gold&&gold>b;
          }).length===2;
        }""",timeout=8000)
        await pg.evaluate("""() => {
          const k=__k,c={kx:0,ky:0,bx:0,by:0};
          for(let i=0;i<400&&(!k.sim.s.enemies.length||k.sim.s.queue);i++)k.sim.step(.05,c);
        }""")
        await pg.wait_for_function("""() => __k.sim.raids.trails()===warnedRoads &&
            new Set(__k.sim.s.enemies.map(e=>e.r)).size===2 &&
            __k.simView.count().enemies===__k.sim.s.enemies.filter(e=>e.cap).length""",timeout=8000)
        await pg.evaluate("__k.newWorld(5)")
        # 全体図で中隊長の印をタップ。全モデルが描画され、札なしで弱点が開く。
        for kind in range(4,14):
            await pg.evaluate('''kind=>{
              const {sim}=__k, s=sim.s, p=16, r=sim.enemyRoad, [x,y]=sim.at(r,p);
              const e={x,y,p,r,id:s.id++,kind,hp:9,max:9,freeze:0};
              sim.captains.attach(e); s.enemies=[e]; s.left=35;
            }''',kind)
            await pg.wait_for_function('__k.S.labels?.[0]?.id===__k.sim.s.enemies[0]?.id')
            pos=await pg.evaluate('[__k.S.labels[0].x,__k.S.labels[0].y]')
            await pg.mouse.click(*pos)
            ok(await pg.evaluate('__k.sim.s.enemies[0].cap.weak>0 && __k.sim.s.enemies[0].hp===6'),f'中隊長{kind}の印から解除')
        # 通常兵、巣の砲台と罠、両視点の情報差。ゲーム中のボタンから操作する。
        await pg.goto(base + '?scene=solo&seed=5&dev=1'); await pg.wait_for_function('window.__boot')
        await pg.evaluate("""() => {
          const c=__k.sim.s.farm.camps.find(c=>c.kind===0);
          Object.assign(__k.kobito,{x:c.x,y:c.y});
          __k.sim.s.left=150;
        }""")
        await pg.wait_for_function('__k.simView.count().wild>=3')
        await pg.click('#trap2')
        await pg.wait_for_function('__k.sim.s.farm.camps.find(c=>!c.kind).back>0')
        ok(await pg.evaluate('__k.sim.s.run.coins>=9 && __k.sim.s.traps.length===1 && __k.sim.s.traps[0].kind===1'),'巣で花火を使っても台は残る')
        ok(await pg.evaluate('__k.sim.arsenal.canDrop(__k.kobito.x,__k.kobito.y)==="bNear"'),'罠との重ね置きは禁止')
        await pg.evaluate("""()=>{
          const {sim,kobito}=__k,[x,y]=sim.at(sim.enemyRoad,14);
          Object.assign(kobito,{x,y})
        }""")
        await pg.click('#place')
        await pg.click('#wallet'); await pg.click('[data-tab="1"]')
        before=await pg.evaluate('!!__k.sim.s.turrets[0].keep')
        await pg.click('[data-keep="0"]')
        ok(before!=await pg.evaluate('__k.sim.s.turrets[0].keep'),'タレットの個別保護')
        await pg.click('#workDone')
        ok(await pg.evaluate('__k.simView.count().parts<=48 && __k.simView.count().rays<=28'),'弾・粒子の上限')
        await pg.click('#mapBtn')
        await pg.wait_for_function('__k.S.view==="kami" && __k.simView.count().wild===0')
        await pg.evaluate('__k.sim.s.farm.next=0')
        await pg.wait_for_function('__k.sim.s.farm.big && __k.simView.count().wild>0')
        await pg.evaluate('__k.newWorld(5)')
        await layouts(pg,ok)
        await check_figures(pg,base,ok)
        await check_route(pg,base,ok)
        await check_finish(pg,base,ok)
        await check_strongholds(pg,base,ok)
        await check_polish(pg,base,ok)
        await pg.close(); await b.close()
    srv.shutdown()
    for e in errs[:8]: bad.append('ページの エラー：' + e)
    print('\n'.join('NG  ' + x for x in bad) if bad else '画面の点検 OK')
    sys.exit(1 if bad else 0)

asyncio.run(main())
