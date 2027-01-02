"""仮想端末。地図上の距離とは別に、実際の WebGL の描画差と操作部の重なりを測る。"""


async def check_route(pg, base, ok):
    for corner, w, h in [(3, 320, 568), (2, 390, 844), (1, 768, 1024), (0, 1024, 768),
                         (0, 320, 568), (3, 390, 844)]:
        await pg.set_viewport_size(dict(width=w, height=h))
        await pg.goto(base + f'?scene=solo&seed=7&corner={corner}&dev=1')
        await pg.wait_for_function('window.__boot && __k.renderer.info.render.calls')
        result = await pg.evaluate("""() => {
            const {sim,stage,kobito:k,simView:view,renderer:r,views,S}=__k;
            const {s,first:p}=sim,gl=r.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
            const boxes=[stick,place,place2,trap,trap2,ask,statusBar].map(e=>e.getBoundingClientRect());
            function test(camp) {
                const all=camp.toys,e=all[0],[x,z]=S.world.toWorld(e.x,e.y);
                const [u,v]=views.C.project({x,y:.47,z});
                const clear=u>9&&v>10&&u<innerWidth-9&&v<innerHeight-10&&
                  boxes.every(b=>u+7<b.left||u-7>b.right||v+7<b.top||v-7>b.bottom);
                const cx=Math.round(u*w/innerWidth),cy=Math.round(h-v*h/innerHeight);
                const ax=Math.max(0,cx-19),ay=Math.max(0,cy-18);
                const size=Math.min(36,w-ax,h-ay);
                if(size<8)return [Math.round(u),Math.round(v),false,0];
                const render=()=>{
                    view.draw(sim,0,k.mates[0].model,false);
                    r.render(stage.scene,stage.cam);
                    const a=new Uint8Array(size*size*4);
                    gl.readPixels(ax,ay,size,size,gl.RGBA,gl.UNSIGNED_BYTE,a);
                    return a;
                };
                const a=render();
                camp.toys=all.slice(1);
                const b=render();
                camp.toys=all;
                let changed=0;
                for(let i=0;i<a.length;i+=4)
                  if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>52)changed++;
                return [Math.round(u),Math.round(v),clear,changed];
            }
            const scout=test(s.farm.camps[0]);
            function go(o) {
                const n=Math.ceil(Math.hypot(o.x-k.x,o.y-k.y)/(.04*3));
                for(let i=0;i<n;i++){
                    const dx=o.x-k.x,dy=o.y-k.y,d=Math.hypot(dx,dy);
                    if(d<.015)break;
                    const dt=Math.min(.04,d/3);
                    k.step(dt,dx,dy,3);
                    sim.step(dt,{kx:k.x,ky:k.y,bx:k.x,by:k.y,mates:k.mates});
                    s.ev.length=s.shots.length=0;
                    views.follow(k.model.position,.04);
                }
                views.follow(k.model.position,1);
                return Math.hypot(o.x-k.x,o.y-k.y)<.03;
            }
            const gate=go(p.gate)&&!sim.arsenal.canDrop(k.x,k.y);
            const nest=go(p.mouse),pig=test(s.farm.camps[1]);
            const rest=p.walk.slice(3).every(go);
            return [p.lane,scout,pig,gate,nest,rest];
        }""")
        print('ROUTE pixels', corner, w, h, result)
        ok(result[0] == corner and all(result[3:]), f'{w}×{h} 出口から帰還までの通行と設置 {result}')
        for name, (_, _, clear, changed) in zip(('ネズミ', '貯金箱'), result[1:3]):
            ok(clear and changed > 24, f'{w}×{h} 進路{corner} {name} 本体と操作部 {result}')
    # 未加工の実時間経過。通常ボタンで最初の砲台から納品、工場までをつなぐ。
    await pg.evaluate("localStorage.removeItem('kobito.workshop.build.1')")
    await pg.goto(base + '?scene=solo&seed=7&corner=3&dev=1')
    await pg.wait_for_function('window.__boot && __k.renderer.info.render.calls')
    await pg.evaluate('() => { Object.assign(__k.kobito,__k.sim.first.gate) }')
    await pg.wait_for_function('!place.classList.contains("poor")')
    await pg.click('#place')
    await pg.wait_for_function('__k.sim.s.farm.camps[0].back>0 && __k.sim.s.run.coins>=9', timeout=50000)
    await pg.evaluate('() => { Object.assign(__k.kobito,__k.sim.first.entry) }')
    await pg.wait_for_function('__k.sim.s.first.found===2')
    await pg.wait_for_function('__k.sim.s.res[0]+__k.sim.s.res[1]>=2', timeout=90000)
    await pg.click('#mapBtn')
    # 最初の納品はネジ（開幕の案内の先の産地）：棚の攻撃塔を払える。自動化（生産のページ）は 歯車がいるので まだ押せない。
    await pg.wait_for_function('__k.sim.s.res[1]>=2 && !document.querySelector(\'#cards [data-card="0"]\').classList.contains("poor")')
    await pg.click('#opLine')
    await pg.wait_for_function('app.classList.contains("p-line") && [...document.querySelectorAll("#lines .line")].every(e=>e.disabled)')
    # 歯車が届くと、生産のボタン（産地ごと）から工場を建てられる
    await pg.evaluate('__k.sim.s.res[2]=2')
    await pg.wait_for_function('!document.querySelector(\'#lines .line[data-res="1"]\').disabled')
    await pg.click('#lines .line[data-res="1"]')
    await pg.wait_for_function('__k.sim.s.trip.rigs.length===1')
    ok(await pg.evaluate('__k.sim.s.wave===0 && __k.simView.count().wild===0'),
       '出発前にネジ工場を建設・通常巣の個体を非表示')
