"""仕上げで増えた選択肢と地域ごとの模型・攻撃予告。実機検証とは別。"""


from upgradeCheck import check_upgrades

async def check_finish(pg, base, ok):
    await check_upgrades(pg,base,ok)
    await pg.set_viewport_size(dict(width=320, height=568))
    await pg.goto(base + '?scene=solo&seed=7&dev=1')
    await pg.wait_for_function('window.__boot && __k.S.playing')
    await pg.evaluate('''() => {
      const {sim}=__k,s=sim.s;
      s.left=200;s.run.coins=s.run.earned=100;s.trip.ranks[0]=2;
      s.res[2]=1;
      s.run.belts.push(sim.resNodes.findIndex(n=>n.res==='iron'));
      s.run.stations.push({x:sim.home.x+5,y:sim.home.y,id:7,level:3});
    }''')
    await pg.click('#upgradeBtn')
    await pg.click('[data-rank="0"]', timeout=7000)
    ok(await pg.evaluate('__k.sim.s.trip.ranks[0]===3 && workBody.innerText.includes("双連装")'), '専用効果はその枠だけ自動で発動')
    await pg.click('#workDone')
    await pg.evaluate('__k.setView("kami")')
    await pg.click('#grace')
    await pg.click('[data-tab="1"]')
    await pg.click('[data-express="0"]', timeout=7000)
    await pg.click('[data-mod="0-2"]', timeout=7000)
    ok(await pg.evaluate('''__k.sim.s.run.stations[0].mod===2&&__k.sim.s.run.freight===1&&
         __k.sim.s.res[2]===0&&!workBody.querySelector("[data-mod]")&&workBody.scrollWidth<=workBody.clientWidth+1'''),
       '320px の設備と歯車の支払い')
    await pg.click('#workDone')
    for area in range(4):
        await pg.evaluate('''i=>{
          const k=__k;
          k.newWorld(7);
          const sim=k.sim,s=sim.s,r=sim.enemyRoad+i,p=19,[x,y]=sim.at(r,p);
          const b={x,y,r,p,id:s.id++,hp:300,max:800,kind:2,freeze:0};
          s.enemies.push(b);s.left=160;
          Object.assign(k.kobito,{x,y:y+2});
          k.kobito.draw(0);k.setView('kobito');
          sim.trip.tick(.01,{kx:x,ky:y+2});
          s.trip.warning.duration=s.trip.warning.left=15;
        }''', area)
        for view in ('kobito', 'kami'):
            await pg.evaluate('v=>__k.setView(v)',view)
            await pg.wait_for_function('__k.simView.count().enemies===1&&__k.sim.s.trip.warning?.form>=4',timeout=8000)
            ok(await pg.evaluate('''() => {
              let valid=true;__k.stage.scene.traverseVisible(o=>{
                if(o.isInstancedMesh&&!o.instanceMatrix.array.every(Number.isFinite))valid=false;
              });
              return valid&&__k.renderer.info.render.calls>0;
            }'''), '地域ごとの怒りと予告 '+str(area)+' '+view)
    print('FINISH UI OK')
