"""仮想 Chromium。通信・敵の上限を変えずに本番描画と追加48体を比較する。"""
import subprocess
from pathlib import Path


async def check_workshop_background(page, base, ok):
    """実際に描画した縦と横のテクスチャを調べる。検査中だけ renderer を観察。"""
    await page.set_viewport_size(dict(width=390, height=844))
    await page.goto(base + '?dev=1')
    await page.wait_for_function('window.__boot && window.__k')
    await page.evaluate("""()=>{
        const r=__k.renderer, render=r.render;
        r.render=function(scene,camera){
            const result=render.call(this,scene,camera), bg=scene.background;
            if(bg?.isTexture){
                const img=bg.image;
                window.roomFrame={file:img.src.split('/').pop(),w:img.naturalWidth,h:img.naturalHeight,
                    ratio:bg.repeat.x*img.naturalWidth/(bg.repeat.y*img.naturalHeight),
                    calls:this.info.render.calls, textures:this.info.memory.textures};
            }
            return result;
        };
    }""")
    frames=[]
    for w,h,name in [(390,844,'atelier.webp'),(1024,768,'atelierWide.webp'),(768,1024,'atelier.webp')]:
        await page.set_viewport_size(dict(width=w,height=h))
        await page.wait_for_function("""([filename,ratio])=>window.roomFrame?.file===filename&&
            Math.abs(roomFrame.ratio-ratio)<.0001""", arg=[name,w/h], timeout=10000)
        frame=await page.evaluate('roomFrame')
        ok(frame['w']>=w and frame['h']>=h and frame['calls']>0, f'{w}×{h} ホームの背景が未描画')
        frames.append(frame)
    ok(frames[-1]['textures']<=frames[0]['textures'], '回転で背景が残り続ける')
    print('ATELIER WebGL OK',frames,flush=True)


async def check_tablet(page, base, ok):
    """実WebGLで描画倍率を変える。時刻入力は合成、実機の速度は測らない。"""
    tablet = await page.context.browser.new_page(viewport=dict(width=768, height=1024), device_scale_factor=2)
    try:
        await tablet.goto(base + '?scene=solo&seed=80&dev=1&perf=1')
        await tablet.wait_for_function('window.__boot && __k.drawn > 0')
        data = await tablet.evaluate("""async () => {
            const {battleResolution}=await import('./game/figure/pressure.js')
            const {renderer:r,stage,sim,simView:v}=__k, canvas=r.domElement,fx=document.getElementById('battleFx')
            const adjust=battleResolution(r),gl=r.getContext(),sizes=[]
            const stick=()=>document.getElementById('stick').getBoundingClientRect().toJSON()
            const before=stick()
            sim.s.wave=sim.waves.findIndex(w=>w.flank!=null)
            sim.s.left=5
            const roads=sim.raids.trails()
            v.loadTest(24)
            v.draw(sim,1/60,null,false)
            function render(){
                r.render(stage.scene,stage.cam)
                sizes.push([r.getPixelRatio(),gl.drawingBufferWidth,gl.drawingBufferHeight])
            }
            adjust(0,sim)
            render()
            for(let i=1;i<120;i++)adjust(i*20,sim)
            render()
            const css=[canvas.clientWidth,canvas.clientHeight,fx.width,fx.height]
            const aligned=JSON.stringify(stick())===JSON.stringify(before)
            adjust(2500,null)
            render()
            return {roads,sizes,css,aligned,errors:gl.getError(),triangles:r.info.render.triangles}
        }""")
        print('TABLET WebGL', data, flush=True)
        masks = data['roads']
        full, busy, home = data['sizes']
        ok(masks & (masks-1) and busy[0] == 1.24, '2方向の予告中、50fps相当の入力で1段調整')
        ok(full == [1.44,1105,1474] and home == [2,1536,2048] and 0 < busy[1]*busy[2] <= 1220000, '3Dの画素数と復帰')
        ok(data['aligned'] and data['css'] == [768,1024,768,1024], '入力と予告の表示寸法を維持')
        ok(data['errors'] == 0 and data['triangles'] > 0, '倍率変更後のWebGL描画')
        for w,h in [(1024,1366),(1366,1024)]:
            await tablet.set_viewport_size(dict(width=w,height=h))
            await tablet.wait_for_function("([w,h])=>__k.renderer.domElement.clientWidth===w && __k.renderer.domElement.clientHeight===h",arg=[w,h])
            probe=await tablet.evaluate("""async () => {
                const {stage,renderer:r,sim,simView:v,setView}=__k
                const {battleResolution}=await import('./game/figure/pressure.js')
                const adjust=battleResolution(r), views=[]
                adjust(1,sim)
                for(const sky of [false,true,false]){
                    setView(sky?'kami':'kobito')
                    v.draw(sim,1/60,null,sky)
                    r.render(stage.scene,stage.cam)
                    views.push([stage.cam.right-stage.cam.left,r.info.render.calls,r.info.render.triangles])
                }
                const gl=r.getContext()
                return {views,area:gl.drawingBufferWidth*gl.drawingBufferHeight,err:gl.getError()}
            }""")
            near,wide,back=probe['views']
            ok(0<probe['area']<=1650000 and probe['err']==0, f'大画面の画素数 {w}x{h}')
            ok(abs(near[0]-w/48)<.001 and near[0]==back[0] and wide[0]>near[0], '全体図から同じ視野に戻る')
            ok(all(0<draws<190 and 0<tri<200000 for _,draws,tri in probe['views']), '大画面の描画量')
            print('LARGE TABLET WebGL',w,h,probe,flush=True)
    finally:
        await tablet.close()


async def check_raid_floor(page):
    """両方の進路が実際の3D描画に出ていること。手前に模型がある点は除外できる。"""
    await page.wait_for_function("""() => {
      const {stage,renderer:r,S,views}=__k,fx=stage.scene.getObjectByName('groundFx')
      if(!fx?.visible||!fx.material.depthTest)return false
      const roads=S.map.roads.slice(0,4).filter((_,i)=>warnedRoads&(1<<i))
      if(roads.length!==2)return false
      const gl=r.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
      const read=visible=>{
        fx.visible=visible
        r.render(stage.scene,stage.cam)
        const pixels=new Uint8Array(w*h*4)
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
        return pixels
      }
      const before=read(false),after=read(true)
      // 砂の道はもともと赤成分が上限に近く、金色を重ねると主に青成分が下がる。
      return roads.every(road=>road.pts.slice(6).filter(([x,y])=>{
        const [X,Z]=S.world.toWorld(x,y),[u,v]=views.C.project({x:X,y:.06,z:Z})
        const i=4*((h-1-Math.floor(v*h/innerHeight))*w+Math.floor(u*w/innerWidth))
        const delta=Math.max(...[0,1,2].map(k=>Math.abs(after[i+k]-before[i+k])))
        return delta>12&&after[i]>190&&after[i]>after[i+1]&&after[i+1]>after[i+2]
      }).length>=3)
    }""",timeout=8000)


async def check_floor_depth(page,ok):
    """同じ姿勢のまま赤い面と反撃の輪を足す。地面が変わりパイロットは変わらない。"""
    result=await page.evaluate("""async()=>{
      const {groundFx}=await import('./game/figure/groundFx.js')
      const {T}=await import('./engine/core.js')
      const {S,kobito:k,views,stage,renderer:r}=__k
      const root=new T.Group(),fx=groundFx(root,views.C),{x,y}=k
      stage.scene.add(root)
      const gl=r.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
      const [X,Z]=S.world.toWorld(x,y),[u,v]=views.C.project({x:X,y:1.25,z:Z})
      const px=Math.floor(u*w/innerWidth),py=h-1-Math.floor(v*h/innerHeight)
      const read=()=>{
        r.render(stage.scene,stage.cam)
        const pixels=new Uint8Array(w*h*4)
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
        return pixels
      }
      try{
        const a=read()
        fx.begin(S.world)
        fx.area([{x,y,r:3}],1,false)
        fx.ring(x,y,1.5,'#8ffadd')
        fx.end()
        const b=read()
        let floor=0,actor=0
        for(let i=0;i<a.length;i+=4)if(Math.abs(a[i+1]-b[i+1])>4)floor++
        for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
          const n=4*((py+j)*w+px+i)
          if(a[n]!==b[n]||a[n+1]!==b[n+1]||a[n+2]!==b[n+2])actor++
        }
        return {floor,actor,error:gl.getError()}
      }finally{
        stage.scene.remove(root)
        const mesh=root.children[0]
        mesh.geometry.dispose();mesh.material.dispose()
      }
    }""")
    ok(result['floor']>150 and not result['actor'] and not result['error'], '予告を足しても顔の画素が変わらない '+str(result))


async def check_figures(page, base, ok):
    subprocess.run(['node', 'tools/figureCheck.mjs'], cwd=Path(__file__).resolve().parent.parent, check=True)
    subprocess.run(['node', 'tools/prepareCheck.mjs'], cwd=Path(__file__).resolve().parent.parent, check=True)
    subprocess.run(['node', 'tools/renderBudget.mjs'], cwd=Path(__file__).resolve().parent.parent, check=True)
    subprocess.run(['node', 'tools/miniCheck.mjs'], cwd=Path(__file__).resolve().parent.parent, check=True)
    await check_workshop_background(page,base,ok)
    await check_tablet(page,base,ok)
    await page.set_viewport_size(dict(width=390, height=844))
    await page.goto(base + '?scene=solo&seed=7&dev=1&perf=1')
    await page.wait_for_function('window.__boot && __k.renderer.info.render.calls')
    await page.evaluate('__k.sim.s.left=180')
    await check_floor_depth(page,ok)
    for mode in ['home', 'battle', 'stress', 'map']:
        if mode == 'battle':
            await page.evaluate("""() => {
                const {sim,kobito}=__k,s=sim.s;
                const [x,y]=sim.at(0,9);
                Object.assign(kobito,{x,y});
                for(let i=0;i<24;i++){
                    const kind=i===0?2:i===1?4:i%3===0?3:i%2;
                    const p=9.3+(i%8)*.57;
                    const [ex,ey]=sim.at(0,p);
                    const e={id:s.id++,kind,r:0,p,hp:120,max:120,x:ex,y:ey,freeze:0};
                    sim.captains.attach(e);s.enemies.push(e);
                }
                sim.arsenal.add({x:x+1,y},1);
                sim.arsenal.add({x:x-1,y},2);
                s.run.stations.push({x:x-2.3,y,id:7,level:1});
                s.trip.rigs.push({node:0,level:5,left:1});
                s.run.belts.push(0);
            }""")
        elif mode == 'stress':
            await page.evaluate('__k.simView.loadTest(48)')
        elif mode == 'map':
            await page.evaluate('__k.setView("kami")')
        data = await page.evaluate("""async () => {
            const {renderer:r,simView:v,sim}=__k, info=r.info.render;
            function rendered(){
                const frame=__k.drawn;
                return new Promise(resolve=>{
                    function after(t){
                        if(frame!==__k.drawn)resolve(t);
                        else requestAnimationFrame(after);
                    }
                    requestAnimationFrame(after);
                });
            }
            for(let i=0;i<4;i++)await rendered();
            const start=await rendered();
            let calls=0,tri=0,end;
            for(let i=0;i<18;i++){
                end=await rendered();calls+=info.calls;tri+=info.triangles;
            }
            const gl=r.getContext(), paper=__k.stage.scene.getObjectByName('islandBreeze');
            const light=r.info.programs.some(p=>{
                const loc=gl.getUniformLocation(p.program,'uBreeze');
                return loc!==null&&gl.getUniform(p.program,loc)[2]>0;
            });
            return {...v.count(),light,paper:paper?.visible?paper.geometry.drawRange.count/3:0,
              simCount:sim.s.enemies.length,fps:+(18000/(end-start)).toFixed(1),
              draws:Math.round(calls/18),tri:Math.round(tri/18),pixels:[r.domElement.width,r.domElement.height]};
        }""")
        print("FIGURE SwiftShader", mode, data, flush=True)
        if mode == 'home':
            ok(data['light'] and 0 < data['paper'] <= 96, '探索中だけ雲の影と折り紙を描画')
        else:
            ok(not data['light'] and data['paper'] == 0, '交戦・大群・全体図は追加演出を止める')
        ok(0 < data['draws'] < 190 and 0 < data['tri'] < 260000 and data['fps'] > 0, '描画負荷 '+mode)
        if mode == 'map':
            ok(data['enemies'] == 2 and not data['wild'], '俯瞰で王様・隊長のみ')
        if mode == 'stress':
            ok(data['enemies'] == data['simCount'] + 48 and data['simCount'] == 24, '負荷用の兵を同期しない')
        rims=await page.evaluate("""()=>{
          const names=[]
          __k.stage.scene.traverseVisible(o=>{if(o.name.startsWith('outline/'))names.push(o.name)})
          return names
        }""")
        if mode == 'battle':
            ok(all('outline/'+role in rims for role in ['enemy','captain','boss']),'通常兵・中隊長・ボスの縁を分ける')
            await page.evaluate("""()=>{
                const s=__k.sim.s,boss=s.enemies.find(e=>e.kind===2)
                s.run.request={x:boss.x,y:boss.y,left:6,done:false}
            }""")
            await page.wait_for_selector('#request',state='visible')
            placement=await page.evaluate("""()=>{
                const {S,renderer:r}=__k,gl=r.getContext()
                const el=document.getElementById('request'), rect=el.getBoundingClientRect()
                const boss=S.markBoxes[0]
                const clear=rect.bottom<=boss.t||rect.right<=boss.l||rect.left>=boss.r||rect.top>=boss.b
                const focus=r.info.programs.some(p=>{
                  const loc=gl.getUniformLocation(p.program,'uBattleFocus')
                  return loc!==null&&gl.getUniform(p.program,loc)>.9
                })
                return {clear,focus,stamp:el.textContent}
            }""")
            ok(placement['clear'] and placement['stamp']=='!', '同じ合図がボスの体を避ける')
            ok(placement['focus'],'地形専用シェーダーで交戦時の彩度を調整')
            print("FOCUS WebGL",placement,flush=True)
        if mode == 'map':
            ok('outline/enemy' not in rims and 'outline/map' in rims,'全体図には小型敵の縁を残さない')
            ok(await page.evaluate('__k.S.battleFocus===0'),'全体図は元の地形色')
    await page.goto(base+'?scene=solo&seed=7&dev=1')
    await page.wait_for_function('window.__boot && window.__k && __k.S.playing')
    for motion in ('no-preference','reduce'):
        await page.emulate_media(reduced_motion=motion)
        await page.evaluate("""()=>{
          const {sim,kobito:{x,y}}=__k
          sim.s.left=150
          sim.arsenal.add({x:x+2,y:y+1},1)
        }""")
        await page.wait_for_function('__k.simView.count().turrets===1')
        await page.evaluate('__k.sim.s.t=__k.sim.s.turrets[0].expires-.02')
        await page.wait_for_function('__k.simView.count().turrets===0')
        if motion=='reduce':
            ok(await page.evaluate('''()=>{
              const {S,stage}=__k;
              return !stage.scene.getObjectByName('islandBreeze')?.visible&&
                !S.world.group.children[0].material.userData.breeze.value.z;
            }'''), '視差効果を減らす設定で風を止める')
        if motion=='no-preference':
            ok(await page.evaluate('__k.simView.count().loose>=4'),'砲身と台座が外れる')
        else:
            ok(await page.evaluate('__k.simView.count().loose===0'),'視差効果を減らす設定では分解を省略')
        await page.wait_for_function('__k.simView.count().loose===0')
    await page.emulate_media(reduced_motion='no-preference')
    await page.goto(base + '?scene=solo&seed=7&dev=1&art=classic')
    await page.wait_for_function('window.__boot && __k.renderer.info.render.calls')
    ok(await page.is_visible('#stick'), '旧版に戻せない')
