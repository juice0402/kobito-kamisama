#!/usr/bin/env python3
"""画面の 点検：こびとが 歩ける・海に 出ない・神さまの タップで ピンが 出る・全体図の 行き来・ページの エラーなし。
使い方:  python3 tools/playCheck.py   → さいごに「画面の点検 OK」
いる物:  Python の playwright（chromium）"""
import asyncio, functools, http.server, pathlib, sys, threading
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


async def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
    errs, bad = [], []
    def ok(c, msg):
        if not c: bad.append(msg)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 390, 'height': 844})
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.goto(base + '?seed=7&dev=1'); await pg.wait_for_function('window.__boot')
        ok(await pg.is_visible('#title'), 'タイトルが 出ない')
        await pg.click('#btnSolo')
        ok(await pg.is_visible('#stick') and await pg.is_visible('#acts') and not await pg.is_visible('#cards'), 'こびとの 画面の わくが 出ない')
        # 8方向に 歩く：動く・いつも 陸の 上（まうえは すぐ ホームの 建物に 当たって 止まる）
        for dx, dy in [(1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)]:
            r = await pg.evaluate('''([dx, dy]) => { const k = window.__k; k.kobito.reset(); const x0 = k.kobito.x, y0 = k.kobito.y;
              k.stick.sim(dx, dy); let sea = 0; for (let i = 0; i < 900; i++) { k.step(1); const m = k.S.map; if (!m.tile[Math.round(k.kobito.y) * m.W + Math.round(k.kobito.x)]) sea++; }
              k.stick.sim(null); return { moved: Math.hypot(k.kobito.x - x0, k.kobito.y - y0), sea }; }''', [dx, dy])
            ok(r['moved'] > (1 if (dx, dy) == (0, -1) else 3), f'向き {dx},{dy}：歩けない（{r["moved"]:.1f}マス）'); ok(r['sea'] == 0, f'向き {dx},{dy}：海に 出た')
        # 全体図 → もどる
        await pg.click('#mapBtn')
        ok(await pg.is_visible('#cards') and await pg.is_visible('#backBtn') and await pg.is_visible('#slowNote'), '全体図が 開かない')
        await pg.mouse.click(195, 420)
        ok(await pg.evaluate('window.__k && document.querySelector("#app").classList.contains("v-kami")'), '神さまの 視点で ない')
        await pg.click('#cards .card:nth-child(2)'); ok(await pg.evaluate('window.__k.S.card') == 1, 'カードを えらべない')
        await pg.click('#backBtn'); ok(await pg.is_visible('#stick'), 'こびとの 画面に もどれない')
        # 神さまの 画面：陸を タップ → ピン・海を タップ → 出ない
        await pg.goto(base + '?scene=kami&seed=7&dev=1'); await pg.wait_for_function('window.__boot')
        await pg.mouse.click(195, 380); await pg.wait_for_timeout(200)
        ok(await pg.evaluate('window.__k.S.playing') and not await pg.is_visible('#backBtn'), '神さま役の 画面で ない')
        ok(await pg.evaluate('window.__k.pin.visible'), '陸を タップしても ピンが 出ない')
        await pg.evaluate('window.__k.pin.visible = false'); await pg.mouse.click(6, 420); await pg.wait_for_timeout(200)
        ok(not await pg.evaluate('window.__k.pin.visible'), '海を タップして ピンが 出た')
        await pg.close(); await b.close()
    srv.shutdown()
    for e in errs[:8]: bad.append('ページの エラー：' + e)
    print('\n'.join('NG  ' + x for x in bad) if bad else '画面の点検 OK')
    sys.exit(1 if bad else 0)


asyncio.run(main())
