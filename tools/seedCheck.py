# 日替わり、入力、島の戻し、地図の再現。再出撃では同じ地形でも戦闘を最初から作る。
async def check_seed(pg, ok):
    ok(await pg.evaluate('__k.S.world===null'), 'ホームで地形の模型を先に作っている')
    await pg.click('#playMenu')
    await pg.click('#islandCard > summary')
    await pg.click('.postGuide summary')
    ok(await pg.locator('.postGuide[open] b').count()==12,'便の早見表')
    await pg.click('.postGuide summary')
    await pg.fill('#seedInput', '1000000000')
    await pg.click('#seedForm .yes')
    ok(await pg.text_content('#seedN')=='7' and '数字' in await pg.text_content('#seedNote'), '不正な島の番号を採用')
    await pg.click('#dailyIsland')
    ok(len(await pg.text_content('#seedN'))==8, '日本時間の日替わり')
    await pg.click('#btnRemap')
    ok(await pg.text_content('#seedMode')=='おまかせ', '島の引き直し')
    await pg.fill('#seedInput','９９９９９９９９９')
    await pg.press('#seedInput','Enter')
    ok(await pg.text_content('#seedN')=='999999999','全角・上限のシード')
    for w,h in [(320,568),(430,932),(844,390),(768,1024),(390,844)]:
        await pg.set_viewport_size(dict(width=w,height=h))
        ok(await pg.evaluate("""()=>{
          const box=document.getElementById('playPanel')
          return box.scrollWidth<=box.clientWidth+1 && seedForm.scrollWidth<=seedForm.clientWidth+1 &&
            seedInput.getBoundingClientRect().height>=44 && seedInput.getBoundingClientRect().width>93
        }"""),f'{w}×{h} 島のシード欄')
    await pg.click('#btnSolo')
    await pg.wait_for_function('__k.S.playing && __k.S.seed===999999999')
    await pg.evaluate('''()=>{
      window.seedRun={world:__k.S.world,sim:__k.sim}
      __k.sim.s.phase=1
    }''')
    await pg.click('#endRetry')
    await pg.wait_for_function('!__k.sim.s.phase && __k.S.seed===999999999')
    ok(await pg.evaluate('__k.S.world===seedRun.world && __k.sim!==seedRun.sim'), '再戦で模型だけ再利用')
    await pg.click('#homeBtn')
    await pg.click('#playMenu')
    await pg.click('#islandCard > summary')
    await pg.click('#btnRemap')
    await pg.click('#lastIsland')
    ok(await pg.text_content('#seedN')=='999999999','ひとつ前の島')
    await pg.fill('#seedInput','7')
    await pg.click('#seedForm .yes')
    await pg.click('#btnSolo')
    await pg.wait_for_function('__k.S.playing && __k.S.seed===7')
    ok(await pg.evaluate('__k.S.world!==seedRun.world'), '違う島の模型を再利用')
    await pg.evaluate('delete window.seedRun')
    await pg.click('#homeBtn')
    print('SEED UI OK')
