"""実際のボタン・模型・端末保存の導線。"""
async def check_room(pg,ok):
    for w,h in [(320,568),(768,1024),(1024,768),(390,844)]:
        await pg.set_viewport_size(dict(width=w,height=h))
        await pg.wait_for_function("document.querySelector('#playMenu').offsetHeight>=44")
        ok(await pg.evaluate('''() => {
            const buttons=[...mainNav.children],rect=e=>e.getBoundingClientRect();
            return buttons.every(e=>rect(e).width>=44&&rect(e).height>=44&&rect(e).bottom<=innerHeight&&e.scrollWidth<=e.clientWidth+1)
              &&rect(playMenu).top>rect(brand).bottom;
        }'''),f'{w} ホームの押しやすさ')
    await pg.click('#settingsBtn')
    await pg.click('#sound')
    ok(await pg.evaluate("JSON.parse(localStorage.getItem('toybox.room.1')).quiet"),'音の保存')
    await pg.click('#sound')
    await pg.click('#settings [data-home]')
    await pg.click('#shopBtn')
    ok(await pg.is_disabled('#buy'),'メダル不足で買える')
    await pg.click('#skinTab')
    ok(await pg.locator('[data-offer]').count()==4,'スキン')
    await pg.click('#shop [data-home]')
    await pg.click('#collectionBtn')
    await pg.click('#hintTab')
    ok(await pg.evaluate('story.innerText.length>0 && !story.innerText.includes("undefined")'),'攻略')
    await pg.click('#aboutTab')
    await pg.click('#closer')
    await pg.click('#rotate')
    await pg.click('#freeze')
    r=await pg.locator('#spin').bounding_box()
    x,y=r['x']+r['width']/2,r['y']+r['height']/2
    await pg.mouse.move(x,y)
    await pg.mouse.down()
    await pg.mouse.move(x+78,y)
    await pg.mouse.up()
    ok(await pg.evaluate("rotate.ariaPressed==='false' && freeze.ariaPressed==='true'"),'手で回転')
    await pg.select_option('#group','king')
    ok(await pg.is_visible('#mystery') and await pg.is_hidden('#camera'),'未発見')
    await pg.click('#album [data-home]')
    await pg.click('#playMenu')
    await pg.click('#playPanel [data-home]')
