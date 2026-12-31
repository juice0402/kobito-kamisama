#!/usr/bin/env python3
"""重さの内訳を、本物のページで はかる（ペンギンリロールの #84 と同じ やり方＝CPU を4倍 おそくして 関数ごと）。

使い方:  python3 tools/perfProbe.py <何を> [場面] [幅x高さx倍率]
  何を   cpu ＝1こまの JS を 関数ごと（CPU 4倍おそく・5秒）
         dom ＝1こまの HUD の書きかえ（スタイル・レイアウトの回数と、変わった部品）
         gpu ＝1こまの GPU への書きこみ・描く物の一覧・重ね塗り（重なりの平均）
         boot＝起動と出撃で 時間を使う関数（CPU 4倍おそく）・読みこむファイルの数
  場面   battle（地上・敵24体と砲と罠＝tools/figureCheck.py と同じ置き方）／map（その全体図）／calm（出撃した直後）。boot では使わない
  大きさ 768x1024x2（iPad mini・省くと これ）／1024x1366x2（iPad Pro）／390x844x3（スマホ）
注意:    作業場は GPU が ソフト描画なので、fps と「(program)」の時間は 実機と ちがう。JS・DOM・描く量の 内訳と、前後の くらべに 使う。
         実機の fps・p95・3D の倍率は ?perf=1（game/figure/meter.js）。画面収録しながら はからない（それだけで 重くなる）。
いる物:  Python の playwright（chromium）
"""
import asyncio, collections, functools, http.server, pathlib, sys, threading, time
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
WHAT = sys.argv[1] if len(sys.argv) > 1 else 'cpu'
MODE = sys.argv[2] if len(sys.argv) > 2 else 'battle'
W, H, DPR = [int(x) for x in (sys.argv[3] if len(sys.argv) > 3 else '768x1024x2').split('x')]
RATE, SECS = 4, 5
BATTLE = """() => { const {sim,kobito}=__k,s=sim.s; const [x,y]=sim.at(0,9); Object.assign(kobito,{x,y});
  for(let i=0;i<24;i++){ const kind=i===0?2:i===1?4:i%3===0?3:i%2, p=9.3+(i%8)*.57, [ex,ey]=sim.at(0,p);
    const e={id:s.id++,kind,r:0,p,hp:9000,max:9000,x:ex,y:ey,freeze:0}; sim.captains.attach(e); s.enemies.push(e); }
  sim.arsenal.add({x:x+1,y},1); sim.arsenal.add({x:x-1,y},2); s.run.stations.push({x:x-2.3,y,id:7,level:1});
  s.trip.rigs.push({node:0,level:5,left:1}); s.run.belts.push(0); s.hp=1e6; }"""
MUT = """()=>{window.__mut={n:0,attr:{},text:{}};new MutationObserver(l=>{for(const m of l){__mut.n++;const t=m.target.nodeType===3?m.target.parentElement:m.target,id=(t&&(t.id||t.className||t.tagName))+'';
  const bag=m.type==='attributes'?__mut.attr:__mut.text,k=m.type==='attributes'?id+'@'+m.attributeName:id;bag[k]=(bag[k]||0)+1}}).observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true})}"""
GPU = """async()=>{const {renderer:r,stage}=__k,gl=r.getContext(),T=(await import('./engine/core.js')).T;
  const up={sub:0,subBytes:0,data:0,dataBytes:0,index:0},bs=gl.bufferSubData.bind(gl),bd=gl.bufferData.bind(gl);
  gl.bufferSubData=function(t,o,d,...a){up.sub++;up.subBytes+=d.byteLength||0;if(t===gl.ELEMENT_ARRAY_BUFFER)up.index++;return bs(t,o,d,...a)};
  gl.bufferData=function(t,d,...a){up.data++;up.dataBytes+=(d&&d.byteLength)||0;if(t===gl.ELEMENT_ARRAY_BUFFER)up.index++;return bd(t,d,...a)};
  const d0=__k.drawn;await new Promise(res=>{const f=()=>{__k.drawn-d0>=6?res():requestAnimationFrame(f)};f()});const frames=__k.drawn-d0;
  gl.bufferSubData=bs;gl.bufferData=bd;for(const k in up)up[k]=+(up[k]/frames).toFixed(1);
  const list=[];stage.scene.traverseVisible(o=>{const g=o.geometry,m=o.material;if(!o.isMesh||!g)return;const all=g.index?g.index.count:g.attributes.position.count,n=Math.min(all,g.drawRange.count),inst=o.isInstancedMesh?o.count:1;
    list.push({n:o.name||o.parent?.name||'-',tri:Math.round(n/3*inst),inst,mat:m.type.replace('Mesh','').replace('Material',''),tr:+!!m.transparent})});
  list.sort((a,b)=>b.tri-a.tri);
  const add=new T.MeshBasicMaterial({color:0x080808,blending:T.AdditiveBlending,depthTest:false,depthWrite:false,transparent:true});
  const keep=stage.scene.overrideMaterial,bg=stage.scene.background,cc=r.getClearColor(new T.Color()).clone(),ca=r.getClearAlpha();
  stage.scene.overrideMaterial=add;stage.scene.background=null;r.setClearColor(0,1);r.render(stage.scene,stage.cam);
  const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,px=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);let sum=0;for(let i=0;i<px.length;i+=4)sum+=px[i];
  stage.scene.overrideMaterial=keep;stage.scene.background=bg;r.setClearColor(cc,ca);
  return {up,calls:r.info.render.calls,tris:r.info.render.triangles,ratio:r.getPixelRatio(),buf:[w,h],samples:gl.getParameter(gl.SAMPLES),layers:+(sum/(w*h)/8).toFixed(2),programs:r.info.programs.length,top:list.slice(0,14)}}"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def report(prof, title, frames=0):
    nodes = {n['id']: n for n in prof['nodes']}; own = collections.Counter(); parent = {}
    for nid, dt in zip(prof['samples'], prof['timeDeltas']): own[nid] += dt
    for n in prof['nodes']:
        for c in n.get('children', []): parent[c] = n['id']
    name = lambda n: f"{n['callFrame']['functionName'] or '(名なし)'} {(n['callFrame']['url'].split('/')[-1].split('?')[0] or '-')}:{n['callFrame']['lineNumber'] + 1}"
    byfn, byfile, incl = collections.Counter(), collections.Counter(), collections.Counter()
    for nid, t in own.items():
        n = nodes[nid]; byfn[name(n)] += t; byfile[n['callFrame']['url'].split('/')[-1].split('?')[0] or '(ブラウザ)'] += t
        seen, cur = set(), nid
        while cur is not None:
            l = name(nodes[cur])
            if l not in seen: incl[l] += t; seen.add(l)
            cur = parent.get(cur)
    rest = ('(idle)', '(program)', '(root)', '(garbage')
    busy = sum(t for l, t in byfn.items() if not l.startswith(rest)) / 1000; per = frames or 1; unit = 'ms／こま' if frames else 'ms'
    print(f'## {title}: JS {busy / per:.1f} {unit}（CPU を{RATE}倍おそく' + (f'・{frames}こま' if frames else '') + '）')
    print('  ファイルごと:', ' / '.join(f'{f} {t / 1000 / per:.2f}' for f, t in byfile.most_common(9) if f != '(ブラウザ)'))
    print('  中で呼ぶ物もふくめて:')
    for l, t in [x for x in incl.most_common(40) if not x[0].startswith(rest)][:14]: print(f'   {t / 1000 / per:8.2f}  {l}')
    print('  その関数だけ:')
    for l, t in [x for x in byfn.most_common(40) if not x[0].startswith(rest)][:14]: print(f'   {t / 1000 / per:8.2f}  {l}')


async def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=DPR)
        pg = await ctx.new_page(); cdp = await ctx.new_cdp_session(pg); reqs = []
        pg.on('request', lambda r: reqs.append(r.url.split('?')[0]))
        async def profile(start, done):
            await cdp.send('Emulation.setCPUThrottlingRate', {'rate': RATE}); await cdp.send('Profiler.enable')
            await cdp.send('Profiler.setSamplingInterval', {'interval': 300}); await cdp.send('Profiler.start'); t = time.time()
            await start(); await done(); took = time.time() - t
            return (await cdp.send('Profiler.stop'))['profile'], took
        if WHAT == 'boot':
            prof, took = await profile(lambda: pg.goto(base + '?seed=7&dev=1&intro=0'), lambda: pg.wait_for_function('window.__boot', timeout=120000))
            print(f'起動 {took:.2f}秒・読みこむファイル {len(reqs)}（js {sum(u.endswith(".js") for u in reqs)}・css {sum(u.endswith(".css") for u in reqs)}）'); report(prof, '起動')
            await pg.wait_for_timeout(2500); await pg.click('#playMenu'); await pg.wait_for_timeout(1200)
            prof, took = await profile(lambda: pg.evaluate("document.getElementById('btnSolo').click()"), lambda: pg.wait_for_function('__k.S.playing && __k.drawn>3', timeout=120000))
            print(f'出撃 {took:.2f}秒（4こま描くまで・島を先に作る空き時間は 1.2秒だけ）'); report(prof, '出撃')
        else:
            await pg.goto(base + '?scene=solo&seed=7&dev=1')
            await pg.wait_for_function('window.__boot && window.__k && __k.S.playing && __k.drawn>2', timeout=60000)
            if MODE in ('battle', 'map'): await pg.evaluate(BATTLE)
            if MODE == 'map': await pg.evaluate("__k.setView('kami')")
            await pg.wait_for_timeout(2500); head = f'{MODE} {W}x{H}x{DPR}'
            if WHAT == 'cpu':
                d0 = await pg.evaluate('__k.drawn')
                prof, _ = await profile(lambda: pg.wait_for_timeout(0), lambda: pg.wait_for_timeout(SECS * 1000))
                report(prof, head, max(1, await pg.evaluate('__k.drawn') - d0))
            elif WHAT == 'dom':
                await cdp.send('Performance.enable')
                met = lambda: cdp.send('Performance.getMetrics')
                await pg.evaluate(MUT); a = {x['name']: x['value'] for x in (await met())['metrics']}; d0 = await pg.evaluate('__k.drawn')
                await pg.wait_for_timeout(SECS * 1000)
                z = {x['name']: x['value'] for x in (await met())['metrics']}; f = max(1, await pg.evaluate('__k.drawn') - d0); mut = await pg.evaluate('__mut')
                print(f'## {head}: {f}こま')
                print(f"  1こまあたり：スタイル {(z['RecalcStyleCount'] - a['RecalcStyleCount']) / f:.2f}回 {(z['RecalcStyleDuration'] - a['RecalcStyleDuration']) * 1000 / f:.2f}ms・レイアウト {(z['LayoutCount'] - a['LayoutCount']) / f:.2f}回 {(z['LayoutDuration'] - a['LayoutDuration']) * 1000 / f:.2f}ms・部品の書きかえ {mut['n'] / f:.1f}回")
                for key, label in (('attr', '属性'), ('text', '字')): print(f'  {label}:', ' / '.join(f'{k}×{v / f:.1f}' for k, v in sorted(mut[key].items(), key=lambda x: -x[1])[:10]))
            else:
                d = await pg.evaluate(GPU)
                print(f"## {head}: 描く回数 {d['calls']}・三角形 {d['tris']}・3D の倍率 {d['ratio']}（{d['buf'][0]}×{d['buf'][1]}＝{d['buf'][0] * d['buf'][1] / 1e6:.2f}百万点）・なめらかさ ×{d['samples']}・シェーダー {d['programs']}")
                print(f"  1こまの書きこみ：bufferSubData {d['up']['sub']}回 {d['up']['subBytes'] / 1024:.1f}KB・bufferData {d['up']['data']}回 {d['up']['dataBytes'] / 1024:.1f}KB・うち面番号 {d['up']['index']}回")
                print(f"  重なりの平均 {d['layers']}枚（深さを見ないで数えた・塗る量の上限のめやす）")
                for x in d['top']: print(f"   {x['tri']:7d} 三角形 ×{x['inst']:<3d} {x['mat']:8s} {'すける ' if x['tr'] else ''}{x['n'][:50]}")
        await b.close()
    srv.shutdown()


if __name__ == '__main__':
    asyncio.run(main())
