"""等速の相棒、ただ1つのボタン（ネジの自動採掘）、1段5枚の棚（つみき砲＋攻撃の塔2＋バフの塔2）、再戦を端末幅ごとに調べる。"""
PROJECT = "([x,y])=>{const k=__k,[X,Z]=k.S.world.toWorld(x,y);return k.views.C.project({x:X,y:0,z:Z})}"
# 道のそばの 置ける場所を n こ（つみき砲で聞く）
SPOTS = """n=>{const k=__k,out=[],r=k.S.map.roads[k.sim.enemyRoad+k.sim.s.first.lane].pts;
  for(const i of [12,15,9,18])for(const d of [2.2,-2.2]){const p=[Math.round((r[i][0]+d)*10)/10,r[i][1]];
    if(out.length<n&&!k.sim.canBuild(p[0],p[1],6))out.push(p);}
  return out}"""

async def check_operator(pg, base, ok):
    await pg.goto(base + '?scene=operator&seed=7&dev=1')
    await pg.wait_for_function('window.__boot && __k.drawn>0 && __k.S.view==="kami"')
    await pg.wait_for_function('Math.hypot(__k.kobito.x-__k.S.map.spawn.x,__k.kobito.y-__k.S.map.spawn.y)>1', timeout=10000)
    ok(await pg.evaluate('__k.S.solo && __k.S.practice && __k.S.role==="kami" && !app.classList.contains("slow")'), '等速の地上相棒')
    # 外した物は画面にない：操作盤のボタンは ページの切りかえ（塔・生産）だけ・棚は1段5枚（つみき砲＋攻撃の塔2＋バフの塔2）・資源の札は4つ
    ok(await pg.evaluate("""[...document.querySelectorAll('#rail button')].map(b=>b.id).join()==='opTower,opLine' && !document.querySelector('#grace,#opGuard,#opAid,#rail [data-page]')
        && document.querySelectorAll('#lines .line').length===2 && document.querySelectorAll('#purse b').length===4 && !app.classList.contains('p-line')
        && [...document.querySelectorAll('#cards .card')].map(c=>+c.dataset.card).join()===[6,...__k.sim.s.trip.hand.slice(0,4)].join()
        && __k.sim.s.trip.hand.slice(0,4).join()==='0,28,8,7'"""), 'ページは2つ（塔・生産）・棚は1段5枚（つみき砲＋攻撃の塔2＋バフの塔2）')
    # つみき砲：えらんで 道のそばをタップ → 無料で1基。もう1つ置くと 前の1基が そこへ移る（ふえない）
    spots = await pg.evaluate(SPOTS, 2)
    await pg.click('#cards [data-card="6"]')
    for n, spot in enumerate(spots):
        x, y = await pg.evaluate(PROJECT, spot)
        await pg.mouse.click(x, y)
        await pg.wait_for_function('([x,y])=>{const g=__k.sim.s.turrets.filter(t=>t.type===-1);return g.length===1&&g[0].x===x&&g[0].y===y}', arg=spot, timeout=8000)
    ok(len(spots) == 2 and await pg.evaluate('!__k.S.pin&&__k.sim.s.res.every(v=>!v)'), 'つみき砲は無料・1基だけ・ピンにならない')
    await pg.click('#cards [data-card="6"]')
    ok(await pg.evaluate('__k.S.card===-1'), 'もう一度のタップで 札が はずれない')
    for w,h in [(320,480),(320,568),(390,844),(768,1024),(1024,768)]:
        await pg.set_viewport_size(dict(width=w,height=h))
        await pg.wait_for_timeout(180)
        fit=await pg.evaluate("""()=>{
          const deck=document.querySelector('#opDeck'),nodes=[...deck.querySelectorAll('button'),...document.querySelectorAll('#cards .card')];
          const top=statusBar.getBoundingClientRect().bottom,bottom=deck.getBoundingClientRect().top;
          return top<bottom && nodes.every(el=>{
            const b=el.getBoundingClientRect(),card=el.classList.contains('card');
            return b.height>=42&&b.width>=(card?44:42)&&b.left>=0&&b.right<=innerWidth&&el.scrollWidth<=el.clientWidth+1
              && [...el.querySelectorAll('span,small,b')].every(t=>t.scrollWidth<=t.clientWidth+1)
              && el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
          });
        }""")
        # 「生産」のページ：棚と同じ場所に ボタンが2つ（つみき工場・ネジ工場）。資源の札4つも画面の中
        await pg.click('#opLine')
        await pg.wait_for_function('app.classList.contains("p-line") && opLine.getAttribute("aria-selected")==="true"')
        fit2=await pg.evaluate("""()=>{
          const keys=[...document.querySelectorAll('#lines .line')],shelf=document.querySelector('#cards');
          const purse=document.querySelector('#purse').getBoundingClientRect();
          return keys.length===2 && getComputedStyle(shelf).display==='none' && purse.left>=0 && purse.right<=innerWidth
            && [...document.querySelectorAll('#purse b')].length===4 && keys.every(el=>{
            const b=el.getBoundingClientRect();
            return b.height>=44&&b.width>=120&&b.left>=0&&b.right<=innerWidth&&el.scrollWidth<=el.clientWidth+1
              && el.querySelector('b').scrollWidth<=el.querySelector('b').clientWidth+1
              && el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
          });
        }""")
        await pg.click('#opTower')
        await pg.wait_for_function('!app.classList.contains("p-line")')
        print('操作盤', w,h,fit,fit2)
        ok(fit,f'{w}x{h} 操作盤と棚の重なり・字のあふれ')
        ok(fit2,f'{w}x{h} 生産のページの重なり・字のあふれ')
    await pg.set_viewport_size(dict(width=390,height=844))
    # 自動化は貴重資源で払う：歯車がないと 生産のボタンは押せない・歯車が届くと 産地ごとに工場を建てられる
    await pg.evaluate('__k.sim.s.res=[12,12,0,0]')
    await pg.click('#opLine')
    await pg.wait_for_function('app.classList.contains("p-line") && [...document.querySelectorAll("#lines .line")].every(e=>e.disabled)')
    await pg.evaluate('__k.sim.s.res=[12,12,6,2]')
    for total in [1,2]:
        await pg.wait_for_function(f'!document.querySelector(\'#lines .line[data-res="{total-1}"]\').disabled')
        await pg.click(f'#lines .line[data-res="{total-1}"]')
        await pg.wait_for_function('n=>__k.sim.s.trip.rigs.length===n',arg=total,timeout=7000)
    ok(await pg.evaluate('__k.sim.s.res.join()==="12,12,2,2" && __k.sim.s.trip.rigs.map(f=>__k.sim.resNodes[f.node].res).join()==="wood,iron"'), '工場は歯車2こずつ・つみきとネジの産地に1つずつ')
    await pg.click('#opTower')
    await pg.wait_for_function('!app.classList.contains("p-line")')
    await pg.click('#cards [data-card="0"]')
    await pg.wait_for_function('__k.S.card===0 && opNote.textContent.includes("攻撃塔")', timeout=7000)
    await pg.click('#cards [data-card="0"]')
    # 攻撃の塔の種類（砲撃塔）：置く → 同じ塔を重ねると強化・ちがう塔（攻撃塔）は重ならない
    await pg.evaluate('__k.sim.s.res=[20,20,4,2]')   # 砲撃塔＝つみき4・強化は つみき3＋歯車1
    spot = (await pg.evaluate(SPOTS, 2))[-1]
    x, y = await pg.evaluate(PROJECT, spot)
    await pg.click('#cards [data-card="28"]')
    await pg.wait_for_function('opNote.textContent.includes("砲撃塔")')
    await pg.mouse.click(x, y)
    await pg.wait_for_function('__k.sim.s.turrets.some(t=>t.kind===1&&!t.up)', timeout=8000)
    await pg.mouse.click(x, y)
    await pg.wait_for_function('__k.sim.s.turrets.filter(t=>t.kind===1).length===1&&__k.sim.s.turrets.some(t=>t.kind===1&&t.up)', timeout=8000)
    await pg.click('#cards [data-card="0"]')
    await pg.mouse.click(x, y); await pg.wait_for_timeout(300)
    ok(await pg.evaluate('__k.sim.s.turrets.filter(t=>!t.type).length===1&&__k.S.card===0'), 'ちがう種類の塔が 重なった・ふえた')
    await pg.click('#cards [data-card="0"]')
    await pg.click('#opLine')
    await pg.wait_for_function('document.querySelector(\'#lines .line[data-res="0"]\').innerText.includes("ベルト")')
    await pg.click('#lines .line[data-res="0"]')
    await pg.wait_for_function('__k.sim.s.run.belts.length===1',timeout=7000)
    await pg.evaluate('__k.sim.s.phase=1')
    await pg.click('#endRetry')
    await pg.wait_for_function('__k.sim.s.t<4 && !__k.sim.s.phase')
    ok(await pg.evaluate('__k.S.practice && __k.S.role==="kami" && __k.S.seed===7 && !__k.sim.s.trip.rigs.length && !__k.sim.s.turrets.length'), '練習再戦')
    await pg.click('#homeBtn')
    await pg.click('#playMenu')
    await pg.click('#btnSolo')
    await pg.wait_for_function('__k.S.playing && __k.S.role==="kobito"')
    ok(await pg.evaluate('!__k.S.practice && !__k.S.drill'), '通常戦へ戻す')
