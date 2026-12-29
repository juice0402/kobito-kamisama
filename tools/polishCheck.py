"""戦場で指を押した時・離した時の見え方と、ホームで反応する範囲。"""
async def check_effects(pg,ok):
    await pg.evaluate("""()=>{
      const s=__k.sim.s
      s.left=150
      Object.assign(s.run,{bless:0,wind:8.7,lock:25})
    }""")
    await pg.wait_for_function('effects.firstElementChild.querySelector("b").textContent.endsWith("秒")')
    visible=pg.locator('#effects button:not([hidden])')
    ok(await visible.count()==1 and await visible.evaluate("""e=>{
      const rect=e.getBoundingClientRect()
      return e.querySelector('i').dataset.art==='wind' &&
        parseInt(e.querySelector('b').textContent)===Math.ceil(__k.sim.s.run.wind) &&
        rect.top>=baseHp.getBoundingClientRect().bottom && rect.height>=44 && rect.width>=44
    }"""),'常時サポートと時間制の追い風を耐久値の下に1つだけ表示。秒数は効果時間')
    await visible.click()
    ok(await pg.evaluate('toast.textContent.includes("移動") && toast.textContent.includes("運搬")'),'印を押すと効果が分かる')
    await pg.evaluate("""()=>{
      const s=__k.sim.s
      Object.assign(s.run,{bless:1,wind:6})
      s.farm.until.fill(s.t+30)
      s.farm.power=1
    }""")
    await pg.wait_for_function('effects.querySelectorAll("button:not([hidden])").length===9')
    ok(await visible.evaluate_all("""all=>{
      const edge=ask.getBoundingClientRect().left
      return all.filter(b=>b.querySelector('i').dataset.art==='wind').length===1 &&
        all.filter(b=>b.textContent.endsWith('秒')).length===7 &&
        all.every(b=>b.getBoundingClientRect().right<edge &&
          document.getElementById(b.querySelector('use').getAttribute('href').slice(1)))
    }"""),'効果が全部重なっても合図と重ならず、時間制の7つにだけ秒数')
    await pg.evaluate("""()=>{
      const s=__k.sim.s
      Object.assign(s.run,{bless:0,wind:.15,lock:0})
      s.farm.until.fill(0)
      s.farm.power=0
    }""")
    await pg.wait_for_function('__k.sim.s.run.wind===0 && !effects.firstElementChild.textContent')
    ok(await visible.count()==1 and await visible.get_attribute('aria-label')=='追い風　移動が速くなる（常時）',
       '追い風が切れたら常時アイコンだけに戻る')


async def check_polish(pg,base,ok):
    await pg.set_viewport_size(dict(width=390,height=844))
    await pg.goto(base+'?scene=solo&seed=7&dev=1')
    await pg.wait_for_function('window.__boot && window.__k && __k.S.playing')
    await pg.wait_for_function('trap.classList.contains("poor") && !trap.classList.contains("cooling")')
    await check_effects(pg,ok)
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
    await pg.evaluate("""()=>{
      const k=__k,[x,y]=k.S.map.roads[k.sim.enemyRoad].pts[18]
      Object.assign(k.kobito,{x,y})
    }""")
    await pg.wait_for_function('!trap2.classList.contains("poor")')
    await pg.click('#trap2')
    await pg.wait_for_function('trap2.classList.contains("cooling") && trap.classList.contains("cooling")')
    ok(await pg.evaluate('trapStatus2.textContent.includes("秒") && __k.sim.s.run.trapCd[0]<__k.sim.s.run.trapCd[1]'),'罠は両枠とも独立した円と秒数')
    await pg.click('#wallet')
    await pg.click('[data-tab="1"]')
    ok(await pg.locator('[data-socket]:disabled').count()==4,'遠征先では付け替えない')
    await pg.click('#workDone')
    await pg.evaluate('__k.kobito.reset()')
    await pg.wait_for_function('__k.sim.economy.home()')
    await pg.click('#wallet')
    await pg.click('[data-tab="1"]')
    ok(await pg.locator('[data-socket="traps-0"]').is_disabled(),'待ち時間中の罠を別の装備に交換できない')
    await pg.click('[data-socket="guns-1"]')
    await pg.locator('[data-replace]:enabled').first.click()
    await pg.click('#workDone')
    await pg.wait_for_function('place2.querySelector("i").dataset.art==="gun"+__k.sim.s.run.guns[1]')
    ok(await pg.evaluate('document.querySelectorAll("#acts button i svg").length===4 && !__k.sim.s.turrets.length'),'交換した模型を反映し、交換だけでは設置しない')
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


async def arc_layout(pg,ok,w,h):
    # 円同士の距離とヒット領域を測る。スティックの四隅はもともと透明。
    result = await pg.evaluate("""() => {
      const box=e=>e.getBoundingClientRect(),key=e=>{
        const b=box(e)
        return {x:b.left+b.width/2,y:b.top+b.height/2,r:b.width/2,b}
      }
      const permit=bottom=>{
        const app=document.getElementById('app')
        app.style.setProperty('--sb',bottom+'px')
        try{
          const s=key(stick),keys=[place,place2,trap,trap2],row=keys.map(key)
          const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
          const check=(p,i)=>{
            const b=p.b,e=keys[i],other=i<2?place:trap
            return b.left>=8&&b.right<=innerWidth-8&&b.bottom<=innerHeight-bottom-3&&
              b.height>=44&&b.width===b.height&&(!i||p.x>row[i-1].x)&&
              e.className.split(' ')[1]===other.className.split(' ')[1]&&
              e.contains(document.elementFromPoint(p.x,p.y))&&
              dist(p,s)>s.r+p.r+4&&Math.abs(dist(p,s)-dist(row[0],s))<.3&&
              row.slice(i+1).every(q=>dist(p,q)>p.r+q.r+3)&&
              e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.clientHeight+1
          }
          return row.every(check)&&row[1].x<s.x&&row[2].x>s.x&&row[0].y<row[1].y&&
            Math.abs(row[2].y-row[1].y)<.3&&row[3].y<row[2].y&&
            box(ask).height>=44&&box(ask).bottom<s.b.top&&box(ask).top>=box(statusBar).bottom&&
            box(wallet).left>=box(life).right&&box(wallet).right<=box(mapBtn).left
        }finally{app.style.removeProperty('--sb')}
      }
      const s=key(stick)
      return [innerHeight-s.y,2*s.r,permit(0),permit(34)]
    }""")
    rad = min(88, int(h*.15+.5)) if h<540 else 88
    ok(result == [(18 if h<540 else 88)+rad,2*rad,True,True],f'{w}x{h} スティックと4つの円弧 {result}')
