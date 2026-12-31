#!/usr/bin/env python3
"""出撃のカットイン（game/opening.js）を、本物のページで点検する。

見ること: タイトルからの出撃で出る・出ている間は世界が止まって指を受ける・終わると消えて世界が動く／
          下見・90秒の練習・?scene= の直リンクでは出ない（?intro=1 では出る）／動きを減らす設定でも消える／
          5つの画面の大きさで、帯4本が画面に入り、勝利条件の字がはみ出さない／ボスの絵が読める／エラーなし
使い方:   python3 tools/openingCheck.py [--shot]（--shot で tools/out/opening.png にこま送りを1枚）
いる物:   Python の playwright（chromium）。--shot は Pillow も
"""
import asyncio, functools, http.server, pathlib, sys, threading
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SIZES = [(320, 568), (390, 844), (768, 1024), (1024, 768), (844, 390)]
STATE = "()=>{const e=document.getElementById('opening');return {on:!e.hidden,run:e.classList.contains('run'),t:__k.sim?__k.sim.s.t:-1,play:__k.S.playing}}"
# 止めた絵で形をはかる：カットインをもう一度出して、動きを全部 ms の時刻で止める
FREEZE = """ms=>{const e=document.getElementById('opening');e.hidden=false;e.classList.add('run');getComputedStyle(e).opacity;
  for(const a of e.getAnimations({subtree:true})){a.pause();a.currentTime=ms}}"""
SHAPE = """()=>{const e=document.getElementById('opening'),w=innerWidth,h=innerHeight,box=n=>{const r=n.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]};
  const seen=([l,t,r,b])=>Math.max(0,Math.min(r,w)-Math.max(l,0))*Math.max(0,Math.min(b,h)-Math.max(t,0));
  return {bands:[...e.querySelectorAll('.band')].map(n=>seen(box(n))/(w*h)),art:[...e.querySelectorAll('.band b')].map(n=>seen(box(n))),
    line:box(e.querySelector('strong')),tag:box(e.querySelector('small')),w,h}}"""
UNFREEZE = "()=>{const e=document.getElementById('opening');e.hidden=true;e.classList.remove('run','done');getComputedStyle(e).display}"   # 読むことで、前の動きを片づけさせる


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


async def main(shot):
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
    errs, bad = [], []
    def ok(c, msg):
        if not c: bad.append(msg)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        async def page(q, w=390, h=844, calm=False):
            ctx = await b.new_context(viewport={'width': w, 'height': h}, reduced_motion='reduce' if calm else 'no-preference')
            pg = await ctx.new_page()
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            await pg.goto(base + q); await pg.wait_for_function('window.__boot'); return pg
        async def sortie(pg):   # タイトル → あそぶ → ソロ
            await pg.click('#playMenu'); await pg.click('#btnSolo')
        gone = "document.getElementById('opening').hidden&&__k.sim.s.t>.2"

        # 1) タイトルからの出撃：出る → 止まる → 消えて動く
        pg = await page('?seed=7&dev=1'); await sortie(pg)
        await pg.wait_for_function("document.getElementById('opening').classList.contains('run')", timeout=5000)
        await pg.wait_for_timeout(1200); s = await pg.evaluate(STATE)
        ok(s['on'] and s['play'] and s['t'] == 0, f'出ている間に世界が動いた {s}')
        ok(await pg.evaluate("()=>{const r=document.getElementById('stick').getBoundingClientRect();return !!document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('#opening')}"), '出ている間にスティックへ指がとどく')
        await pg.wait_for_function(gone, timeout=8000)
        ok(await pg.evaluate("()=>{const r=document.getElementById('stick').getBoundingClientRect();return !document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('#opening')}"), '消えたあとも指をとめている')
        ok(await pg.evaluate("fetch(new URL('game/art/bosses.webp',location.href)).then(r=>r.ok&&r.headers.get('content-type').includes('image'))"), 'ボスの絵が読めない')
        # 2) 帰って、下見と90秒の練習：出ない
        await pg.evaluate("document.getElementById('homeBtn').click()")
        for btn, name in (('btnPeek', '下見'), ('btnDrill', '90秒の練習')):
            await pg.evaluate(f"document.getElementById('{btn}').click()"); await pg.wait_for_timeout(700)
            s = await pg.evaluate(STATE); ok(s['play'] and not s['on'], f'{name}で出た {s}')
            await pg.evaluate("document.getElementById('homeBtn').click()")
        # 3) 形：5つの大きさで、帯4本が見えて、字がはみ出さない
        frames = []
        for w, h in SIZES:
            await pg.set_viewport_size({'width': w, 'height': h}); await pg.evaluate(FREEZE, 2300); await pg.wait_for_timeout(60)
            g = await pg.evaluate(SHAPE)
            ok(len(g['bands']) == 4 and all(v > .05 for v in g['bands']), f'{w}x{h} 帯が見えない {[round(v, 3) for v in g["bands"]]}')
            ok(all(v > 60 * 60 for v in g['art']), f'{w}x{h} ボスが帯に入っていない')
            for name in ('line', 'tag'):
                l, t, r, bt = g[name]; ok(l >= 0 and t >= 0 and r <= w and bt <= h and r - l > 40, f'{w}x{h} 字がはみ出す {name} {[round(v) for v in g[name]]}')
            if shot and (w, h) in ((390, 844), (1024, 768)):
                for ms in ((420, 700, 1260, 1640, 2300) if w == 390 else (2300,)):
                    await pg.evaluate(UNFREEZE); await pg.evaluate(FREEZE, ms); await pg.wait_for_timeout(120)
                    f = ROOT / 'tools' / 'out' / f'opening_{w}_{ms}.png'; f.parent.mkdir(parents=True, exist_ok=True)
                    await pg.screenshot(path=str(f)); frames.append(f)
            await pg.evaluate(UNFREEZE)
        await pg.close()
        # 4) 直リンク：出ない（点検と絵を撮る道具が待たされない）・?intro=1 では出る・?intro=0 では出ない
        pg = await page('?scene=solo&seed=7&dev=1'); await pg.wait_for_timeout(900)
        s = await pg.evaluate(STATE); ok(not s['on'] and s['t'] > 0, f'直リンクで出た {s}'); await pg.close()
        pg = await page('?scene=solo&seed=7&dev=1&intro=1')
        await pg.wait_for_function("document.getElementById('opening').classList.contains('run')", timeout=5000)
        await pg.wait_for_function(gone, timeout=8000); await pg.close()
        pg = await page('?seed=7&dev=1&intro=0'); await sortie(pg); await pg.wait_for_timeout(900)
        s = await pg.evaluate(STATE); ok(s['play'] and not s['on'] and s['t'] > 0, f'?intro=0 で出た {s}'); await pg.close()
        # 5) 動きを減らす設定：止まった絵で出て、時間が来たら消える
        pg = await page('?seed=7&dev=1', calm=True); await sortie(pg)
        await pg.wait_for_function("document.getElementById('opening').classList.contains('run')", timeout=5000)
        await pg.wait_for_timeout(500); g = await pg.evaluate(SHAPE)
        ok(all(v > .05 for v in g['bands']) and g['line'][2] <= g['w'], '動きを減らす設定で帯と字が出ない')
        await pg.wait_for_function(gone, timeout=8000); await pg.close()
        await b.close()
    srv.shutdown()
    if shot and frames:
        from PIL import Image
        ims = [Image.open(f) for f in frames]; hh = 844
        ims = [i if i.height == hh else i.resize((i.width * hh // i.height, hh)) for i in ims]
        out = Image.new('RGB', (sum(i.width for i in ims) + 8 * (len(ims) - 1), hh), 'white'); x = 0
        for i in ims:
            out.paste(i, (x, 0)); x += i.width + 8
        out.save(ROOT / 'tools' / 'out' / 'opening.png'); print('tools/out/opening.png')
    ok(not errs, 'ページのエラー ' + ' / '.join(errs[:4]))
    if bad:
        print('NG ', *bad, sep='\n  '); sys.exit(1)
    print('出撃のカットインの点検 OK')


if __name__ == '__main__':
    asyncio.run(main('--shot' in sys.argv))
