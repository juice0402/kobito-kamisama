"""実ブラウザで強化の入口、個別購入、装備固定と表示領域を点検する。"""
async def check_upgrades(pg, base, ok):
    await pg.set_viewport_size(dict(width=390, height=844))
    await pg.goto(base+'?scene=solo&seed=7&dev=1')
    await pg.wait_for_function('window.__boot && __k.S.playing && !upgradeBtn.hidden')
    await pg.click('#upgradeBtn')
    ok(await pg.locator('[data-rank]:disabled').count()==6 and
       not await pg.locator('[data-replace],[data-evolve],[data-socket],#workTabs button').count() and
       'あと7' in await pg.inner_text('#workBody'),'コインがなくても装備と不足数が分かる')
    await pg.click('#workDone')
    await pg.evaluate("""async()=>{
      const {setup}=await import('./game/workshop.js');
      const saved=structuredClone(setup);
      Object.assign(setup,{hero:5,guns:[1,0],traps:[2,3],pets:[3,0,6]});
      __k.newWorld(7);
      Object.assign(setup,saved);
      const s=__k.sim.s;
      s.left=150;s.run.earned=s.run.coins=112
    }""")
    await pg.wait_for_function('upgradeBtn.classList.contains("ready") && !upgradeBtn.hidden')
    for w,h in [(320,568),(390,844),(768,1024),(1024,768),(568,320)]:
        await pg.set_viewport_size(dict(width=w,height=h))
        await pg.wait_for_function('''()=>{
          const r=upgradeBtn.getBoundingClientRect(),s=stick.getBoundingClientRect();
          return r.height>=44 && r.bottom<=s.top-7 && r.top>statusBar.getBoundingClientRect().bottom &&
            Math.abs(r.left+r.width/2-s.left-s.width/2)<1
        }''',timeout=8000)
        await pg.click('#upgradeBtn')
        layout=await pg.evaluate("""()=>{
          const keys=[...workBody.querySelectorAll('[data-rank]')];
          const models=[...workBody.querySelectorAll('.rankToy i')].map(i=>i.dataset.art).join();
          const fits=e=>e.scrollWidth<=e.clientWidth+1 && e.scrollHeight<=e.clientHeight+1;
          return [keys.length,models,fits(workshop)&&fits(workBody),keys.every(e=>{
            const r=e.getBoundingClientRect();
            return r.height>=44&&r.width>=44&&r.bottom<innerHeight&&r.top>=workDone.getBoundingClientRect().bottom;
          })];
        }""")
        ok(layout==[7,'gun1,gun0,trap2,trap3,pet3,pet0,pet6',True,True],f'強化7枠を一画面に表示 {w}×{h} {layout}')
        await pg.click('#workDone')
    await pg.set_viewport_size(dict(width=390,height=844))
    await pg.click('#upgradeBtn')
    start=await pg.evaluate('__k.sim.s.t')
    for i in [1,1]:
        await pg.click(f'[data-rank="{i}"]')
    ok(await pg.evaluate('''()=>{
      const row=workBody.querySelector('[data-rank="1"]').closest('.rankItem');
      return row.innerText.includes('次で 双連装')&&row.innerText.includes('特殊強化')
    }'''),'Lv.3で専用効果を予告')
    for i in [1,5]:
        await pg.click(f'[data-rank="{i}"]')
    ok(await pg.evaluate('''()=>{
      const row=workBody.querySelector('[data-rank="1"]').closest('.rankItem');
      return row.classList.contains('special')&&row.innerText.includes('次で威力2倍')&&row.innerText.includes('最終強化')
    }'''),'Lv.4で最終強化の説明')
    await pg.click('[data-rank="1"]')
    ok(await pg.evaluate('''()=>{
      const key=workBody.querySelector('[data-rank="1"]');
      key.click();
      return key.disabled&&key.innerText.includes('最大')&&key.querySelector('strong').hidden&&
        key.closest('.mastered').querySelector('.level').textContent==='Lv.5'
    }'''),'Lv.5で価格と次のレベルを隠して打ち止め')
    ok(await pg.evaluate("""t=>{
      const s=__k.sim.s;
      return s.t===t && s.trip.ranks.join()==="0,4,0,0,0,1,0" && !s.run.coins && s.run.spent===112 &&
        workTitle.querySelector('.funds b').textContent==='0' && workBody.innerText.includes('双連装') &&
        !workBody.querySelector('button:enabled') && s.run.guns.join()==="1,0" && s.run.traps.join()==="2,3"
    }""",start),'連続購入とビーバーの個別強化、残高、出撃時の装備')
    await pg.click('#workDone')
    await pg.evaluate('''()=>{
      const {sim,kobito:k}=__k;
      const [x,y]=sim.at(sim.enemyRoad,20);
      Object.assign(k,{x,y});
    }''')
    await pg.wait_for_function('upgradeBtn.hidden && !__k.sim.economy.home()')
    await pg.evaluate('upgradeBtn.click()')
    ok(not await pg.is_visible('#workshop'),'拠点を出ると強化不可')
    await pg.evaluate('__k.kobito.reset()')
    await pg.wait_for_function('!upgradeBtn.hidden')
    await pg.click('#mapBtn')
    await pg.wait_for_function('__k.S.view==="kami" && upgradeBtn.hidden')
    print('UPGRADE UI 6/7 slots, 5 viewports, purchases, home, roles')
