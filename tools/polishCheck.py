"""戦場で指を押した時・離した時の見え方と、ホームで反応する範囲。"""
async def check_polish(pg,base,ok):
    await pg.set_viewport_size(dict(width=390,height=844))
    await pg.goto(base+'?scene=solo&seed=7&dev=1')
    await pg.wait_for_function('window.__boot && window.__k && __k.S.playing')
    await pg.wait_for_function('trap.classList.contains("poor") && !trap.classList.contains("cooling")')
    await pg.evaluate("""()=>{
      const k=__k,[x,y]=k.S.map.roads[k.sim.enemyRoad].pts[14]
      Object.assign(k.kobito,{x,y})
      k.sim.s.left=150
    }""")
    await pg.wait_for_function('!trap.classList.contains("poor")')
    box=await pg.locator('#trap').bounding_box()
    await pg.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2)
    await pg.mouse.down()
    ok(await pg.evaluate('trap.classList.contains("pushed") && __k.sim.s.run.trapCd[0]>0'),'罠の押し面と投下が同期')
    await pg.mouse.up()
    await pg.wait_for_function('trap.classList.contains("cooling") && parseFloat(trap.style.getPropertyValue("--wound"))>0')
    ok(await pg.evaluate("""!trap.classList.contains('pushed') && trapStatus.textContent.includes('秒') &&
        getComputedStyle(trap,'::before').backgroundImage.includes('conic-gradient')"""),'待ち時間の円と秒数')
    await pg.click('#switchTrap')
    await pg.wait_for_function('!trap.classList.contains("cooling") && switchTrap.textContent.includes("秒")')
    ok(await pg.evaluate('document.querySelectorAll("#kit button .swap i svg").length===2'),'控えの装備に模型を表示')
    await pg.click('#mapBtn')
    await pg.click('[data-page="2"]')
    await pg.click('#cards .card:first-child')
    await pg.wait_for_function('__k.S.card===6')
    # 実際のカメラの投影を使い、HUDと重ならない広い空き地を選ぶ。
    point=await pg.evaluate("""()=>{
      const {S,views,sim}=__k
      for (let x=-11;x<=11;x++)for(let z=-11;z<=11;z++){
        if(sim.canBuild(x+S.map.cx,z+S.map.cy,6))continue
        const [u,v]=views.C.project({x,y:0,z})
        if(u>18&&u<innerWidth-18&&v>140&&v<innerHeight-230&&
          stage.contains(document.elementFromPoint(u,v)))return [u,v]
      }
    }""")
    assert point,'建設プレビュー用の空き地'
    await pg.mouse.move(*point)
    await pg.mouse.down()
    ok(await pg.evaluate('__k.S.blueprint?.card===6 && aim.classList.contains("model") && !__k.sim.s.turrets.length'),'確定前につみき砲を半透明で表示')
    await pg.mouse.move(2,5)
    await pg.mouse.up()
    ok(await pg.evaluate('!__k.S.blueprint && aim.hidden && !__k.sim.s.turrets.length'),'画面外で取り消すと模型だけ消える')
    await pg.mouse.click(*point)
    ok(await pg.evaluate('!__k.S.blueprint && __k.sim.s.turrets.length===1'),'確定しても模型が残らず実物は1台')
    await pg.goto(base+'?dev=1')
    await pg.wait_for_function('window.__boot && deskPlay.clientWidth>100')
    await pg.click('#deskPlay')
    ok(await pg.evaluate("""!__k.S.playing && deskPlay.getBoundingClientRect().bottom <
      mainNav.getBoundingClientRect().top"""),'机をタップしてもメニューと干渉しない')
