"""オペレーターの つまむ手つき：棚から ひっぱって置く・重ねて強化・ひっぱって引っこし・棚へもどすと やめる・タップは今までどおり。
python3 tools/playCheck.py から呼ばれる（game/grab.js・game/controls.js）。"""
import json

STATE = """(()=>{const k=__k,s=k.sim.s,b=k.S.blueprint,g=k.S.grab;return {
  card:k.S.card, frm:k.S.from, bad:b?!!b.bad:null, lift:b?b.lift:null, cells:g?g.cells.length:-1, stacks:g?g.stacks.length:-1,
  aim:aim.hidden?'':aim.className, aimY:parseFloat(aim.style.top), hint:!hint.hidden, held:!held.hidden,
  towers:s.turrets.filter(t=>!t.type).map(t=>[t.x,t.y,!!t.up]), res:s.res.slice(), wait:s.run.move, pin:!!k.S.pin, toast:toast.textContent}})()"""
PROJECT = "([x,y])=>{const k=__k,[X,Z]=k.S.world.toWorld(x,y);return k.views.C.project({x:X,y:0,z:Z})}"

async def check_grab(pg, base, ok):
    for w, h in [(390, 844), (1024, 768)]:
        await pg.set_viewport_size(dict(width=w, height=h))
        await pg.goto(base + '?scene=operator&seed=7&dev=1')
        await pg.wait_for_function('window.__boot && __k.drawn>0 && __k.S.view==="kami"')
        await pg.evaluate('__k.sim.s.res=[30,30,5,5]')
        await pg.wait_for_function('!document.querySelector(\'#cards [data-card="0"]\').classList.contains("poor")')
        state = lambda: pg.evaluate(STATE)
        where = lambda p: pg.evaluate(PROJECT, p)
        tag = f'{w}x{h} つまむ：'
        ok(await pg.evaluate('+getComputedStyle(cards).zIndex>+getComputedStyle(rail).zIndex'), tag + '棚のカードが 操作盤の地に かくれる')
        box = await pg.locator('#cards [data-card="0"]').bounding_box()
        cx, cy = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
        async def pull(x, y, steps=8):
            await pg.mouse.move(cx, cy); await pg.mouse.down()
            await pg.mouse.move(x, y, steps=steps); await pg.wait_for_timeout(120)
        async def drop():
            await pg.mouse.up(); await pg.wait_for_timeout(250)
        # タップは今までどおり：えらぶ・もう一度で はずす
        await pg.click('#cards [data-card="0"]'); ok((await state())['card'] == 0, tag + 'タップで えらべない')
        await pg.click('#cards [data-card="0"]'); ok((await state())['card'] == -1, tag + 'もう一度のタップで はずれない')
        # 棚から ひっぱり出す：指の少し上に模型・字は出ない・置ける地面が光る
        spot = await pg.evaluate('(()=>{const k=__k,r=k.S.map.roads[k.sim.enemyRoad].pts[12];return [r[0]+2.2,r[1]]})()')
        pt = await where(spot)
        await pull(pt[0], pt[1] + 54)
        a = await state()
        ok(a['card'] == 0 and a['bad'] is False and not a['hint'] and 'grab' in a['aim'] and a['cells'] > 0, tag + 'ひっぱり出しても 模型と地面の面が出ない ' + json.dumps(a))
        ok(a['aimY'] < pt[1] + 54 - 40, tag + 'ねらいが 指の上に ずれていない')
        # 海の上では灰色（字なし）
        sea = await pg.evaluate("""(()=>{const k=__k,m=k.S.map;for(let y=2;y<m.H;y++)for(let x=0;x<m.W;x++){
          if(m.tile[y*m.W+x])continue;const [X,Z]=k.S.world.toWorld(x,y),[u,v]=k.views.C.project({x:X,y:0,z:Z});
          if(u>24&&u<innerWidth-24&&v>statusBar.getBoundingClientRect().bottom+70&&v<rail.getBoundingClientRect().top-70&&stage.contains(document.elementFromPoint(u,v))&&stage.contains(document.elementFromPoint(u,v+54)))return [u,v];}})()""")
        await pg.mouse.move(sea[0], sea[1] + 54, steps=6); await pg.wait_for_timeout(120)
        a = await state()
        ok(a['bad'] is True and 'bad' in a['aim'] and not a['hint'], tag + '置けない所で 灰色にならない ' + json.dumps(a))
        await pg.mouse.move(pt[0], pt[1] + 54, steps=6); await drop()
        a = await state()
        ok(len(a['towers']) == 1 and a['res'][1] == 28 and a['card'] == -1 and a['cells'] == -1 and not a['aim'] and not a['held'], tag + '離しても 建たない ' + json.dumps(a))
        # 同じ おもちゃを重ねる＝強化（背がのびる）
        tw = await where(a['towers'][0][:2])
        await pull(tw[0] + 3, tw[1] + 56)
        b = await state()
        ok(b['lift'] and b['bad'] is False and b['stacks'] == 2, tag + '重ねる予告が出ない ' + json.dumps(b))
        await drop()
        b = await state()
        ok(len(b['towers']) == 1 and b['towers'][0][2] and b['res'][1] == 25, tag + '重ねても 強化されない ' + json.dumps(b))
        # 設備を ひっぱる＝引っこし。元の場所へ もどすと やめる
        await pg.mouse.move(tw[0], tw[1] - 3); await pg.mouse.down()
        await pg.mouse.move(tw[0] + 60, tw[1] + 70, steps=6); await pg.mouse.move(tw[0] + 2, tw[1] + 56, steps=6); await drop()
        c = await state()
        ok(c['towers'] == b['towers'] and not c['wait'] and not c['frm'], tag + '元の場所へ もどしたのに 動いた')
        far = await where(await pg.evaluate("""(()=>{const k=__k,t=k.sim.s.turrets.find(t=>!t.type),f={x:t.x,y:t.y};
          const free=(x,y)=>[[0,0],[.7,0],[-.7,0],[0,.7],[0,-.7]].every(([a,b])=>!k.sim.canBuild(x+a,y+b,27,f));
          for(let r=4;r<10;r++)for(let a=0;a<12;a++){const x=t.x+r*Math.cos(a*.52),y=t.y-r*Math.abs(Math.sin(a*.52));if(free(x,y))return [x,y];}})()"""))
        await pg.mouse.move(tw[0], tw[1] - 3); await pg.mouse.down()
        await pg.mouse.move(tw[0] + 70, tw[1] + 70, steps=6); await pg.mouse.move(far[0], far[1] + 54, steps=8); await pg.wait_for_timeout(120)
        c = await state()
        ok(c['frm'] and c['bad'] is False and c['cells'] > 0, tag + 'ひっぱっても 引っこしの予告が出ない ' + json.dumps(c))
        await drop()
        c = await state()
        ok(len(c['towers']) == 1 and c['towers'][0][:2] != b['towers'][0][:2] and c['towers'][0][2] and c['wait'] > 0 and not c['pin'] and not c['frm'], tag + '引っこしできない ' + json.dumps(c))
        # 棚へ もどすと やめる（えらんだままにも ならない）
        await pull(pt[0], pt[1] - 40); await pg.mouse.move(cx + 60, cy, steps=6); await drop()
        d = await state()
        ok(len(d['towers']) == 1 and d['card'] == -1 and d['res'] == c['res'], tag + '棚へ もどしても やめられない ' + json.dumps(d))
    await pg.set_viewport_size(dict(width=390, height=844))
