"""等速の相棒、基本の指揮、工場と再戦を端末幅ごとに調べる。"""
async def check_operator(pg, base, ok):
    await pg.goto(base + '?scene=operator&seed=7&dev=1')
    await pg.wait_for_function('window.__boot && __k.drawn>0 && __k.S.view==="kami"')
    await pg.wait_for_function('Math.hypot(__k.kobito.x-__k.S.map.spawn.x,__k.kobito.y-__k.S.map.spawn.y)>1', timeout=10000)
    ok(await pg.evaluate('__k.S.solo && __k.S.practice && __k.S.role==="kami" && !app.classList.contains("slow")'), '等速の地上相棒')
    await pg.click('#opGuard')
    await pg.wait_for_function('__k.sim.s.turrets.some(t=>t.type===-1)',timeout=8000)
    ok(await pg.evaluate('__k.S.card===-1&&!__k.S.pin&&__k.sim.s.res.every(v=>!v)'), '無料配置とピンの切り分け')
    for w,h in [(320,480),(320,568),(390,844),(768,1024),(1024,768)]:
        await pg.set_viewport_size(dict(width=w,height=h))
        await pg.wait_for_timeout(180)
        fit=await pg.evaluate("""()=>{
          const deck=document.querySelector('#opDeck'),nodes=[...deck.querySelectorAll('button')];
          const top=statusBar.getBoundingClientRect().bottom,bottom=deck.getBoundingClientRect().top;
          return top<bottom && nodes.every(el=>{
            const b=el.getBoundingClientRect();
            return b.height>=42&&b.left>=0&&b.right<=innerWidth&&el.scrollWidth<=el.clientWidth+1
              && el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
          });
        }""")
        print('操作盤', w,h,fit)
        ok(fit,f'{w}x{h} 操作盤の重なり')
    await pg.set_viewport_size(dict(width=390,height=844))
    await pg.evaluate('__k.sim.s.res[0]=12')
    await pg.wait_for_function('!opLine.disabled')
    for total in [1,2]:
        await pg.click('#opLine')
        await pg.wait_for_function('n=>__k.sim.s.trip.rigs.length===n',arg=total,timeout=7000)
    await pg.wait_for_function('app.dataset.coach==="card0" && opNote.textContent.includes("攻撃塔")',timeout=7000)
    await pg.click('#rail [data-page="2"]')
    await pg.wait_for_function('app.dataset.coach==="tab0"', timeout=7000)
    await pg.click('#rail [data-page="0"]')
    await pg.click('#cards [data-card="0"]')
    await pg.wait_for_function('__k.S.card===0 && opNote.textContent.includes("タップ")', timeout=7000)
    await pg.wait_for_function('opLine.innerText.includes("ベルト")')
    await pg.click('#opLine')
    await pg.wait_for_function('__k.sim.s.run.belts.length===1',timeout=7000)
    await pg.evaluate('__k.sim.s.phase=1')
    await pg.click('#endRetry')
    await pg.wait_for_function('__k.sim.s.t<4 && !__k.sim.s.phase')
    ok(await pg.evaluate('__k.S.practice && __k.S.role==="kami" && __k.S.seed===7 && !__k.sim.s.trip.rigs.length'), '練習再戦')
    await pg.click('#opAid')
    await pg.wait_for_function('__k.sim.s.turrets.some(t=>t.type===-1)',timeout=8000)
    ok(await pg.evaluate('!__k.S.pin && __k.sim.s.res.every(v=>!v)'), '相棒の足元に無料援護')
    await pg.click('#homeBtn')
    await pg.click('#playMenu')
    await pg.click('#btnSolo')
    await pg.wait_for_function('__k.S.playing && __k.S.role==="kobito"')
    ok(await pg.evaluate('!__k.S.practice && !__k.S.drill'), '通常戦へ戻す')
