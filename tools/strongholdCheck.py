"""本編の画面から戦闘、撤退、再挑戦。勝敗を先に設定しない。"""


async def check_strongholds(pg, base, ok):
    await pg.set_viewport_size(dict(width=390, height=844))
    await pg.goto(base + '?scene=solo&seed=7&dev=1')
    await pg.wait_for_function('window.__boot && __k.S.playing')
    await pg.evaluate("""() => {
      const {s}=__k.sim;
      s.left=150;
      window.corner=(s.first.lane+2)%4;
      window.visitBoss=()=>{
        const {x,y}=window.spot=__k.sim.posts.look(corner);
        Object.assign(__k.kobito,{x,y});
      };
      window.king=()=>__k.sim.s.enemies.find(e=>e.kind===2);
      visitBoss();
    }""")
    await pg.wait_for_function('king() && __k.simView.count().enemies>0', timeout=10000)
    await pg.wait_for_function('''() => {
      const b=king(), p=window.spot;
      return b && b.duel && Math.hypot(b.x-p.x,b.y-p.y)>.32;
    }''', timeout=10000)
    ok(await pg.evaluate('king().r===__k.sim.enemyRoad+corner && !__k.sim.s.wave'), '好きな地域で最初の襲撃前に戦えない')
    await pg.evaluate("""() => {
      king().hp=king().max/2;
      __k.kobito.reset();
    }""")
    await pg.wait_for_function('!king() && __k.sim.posts.damage(corner)>0 && !__k.simView.count().enemies', timeout=8000)
    ok(await pg.evaluate('!__k.sim.s.cores && !__k.sim.s.trip.warning'), '撤退で討伐扱いになった、または予告が残った')
    await pg.evaluate('visitBoss()')
    await pg.wait_for_function('king() && king().hp<=king().max/2', timeout=10000)
    await pg.evaluate('__k.sim.s.left=.2')
    await pg.wait_for_function('__k.sim.s.wave===1 && __k.sim.s.enemies.some(e=>e.kind!==2)', timeout=8000)
    ok(await pg.evaluate('king().p===__k.sim.posts.posts[corner].p'), '襲撃が始まるとボスの所属地点が変わった')
    await pg.evaluate('king().hp=0')
    await pg.wait_for_function('!king() && __k.sim.s.cores===1', timeout=8000)
    ok(await pg.evaluate('!__k.sim.s.phase && __k.sim.s.trip.route[0]===corner && !__k.sim.posts.damage(corner)'),
       '撃破した地域だけが閉じない')
    print('STRONGHOLD PLAY OK')
