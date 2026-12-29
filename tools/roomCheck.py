"""実際のボタン・模型・端末保存の導線。"""
async def check_shop_layout(pg,ok):
    await pg.evaluate("""async()=>{await Promise.all(shop.getAnimations().map(a=>a.finished))}""")
    sizes=[(320,480),(320,568),(360,640),(390,744),(390,844,47,34,0),
           (480,320),(568,320),(844,390,0,21,47),(768,1024),(1024,768)]
    viewport=pg.viewport_size
    for w,h,*safe in sizes:
        await pg.set_viewport_size(dict(width=w,height=h))
        error=await pg.evaluate("""async ([top=0,bottom=0,side=0])=>{
            const {profile,offers}=await import('./game/profile.js');
            const rect=e=>e.getBoundingClientRect(), cards=()=>[...products.children];
            const fits=e=>{
                const b=rect(e);
                return b.top>=top-1&&b.left>=side-1&&b.right<=innerWidth-side+1&&b.bottom<=innerHeight-bottom+1
                    &&b.height>0&&e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.clientHeight+1;
            };
            const insets={st:top,sb:bottom,sl:side,sr:side};
            for(const [k,v] of Object.entries(insets))shop.style.setProperty('--'+k,v+'px');
            const funds=profile.medals,owned=[...profile.bought];
            try{
                for(const tab of [toysTab,skinTab]){
                    tab.click();
                    const ids=cards().map(c=>c.dataset.offer);
                    if(ids.length!==4)return '商品数';
                    for(const id of ids){
                        products.querySelector('[data-offer="'+id+'"]').click();
                        const icons=[...products.querySelectorAll('.stock')].map(rect);
                        if(icons.some(b=>b.width<52||Math.abs(b.width-b.height)>1||Math.abs(b.width-icons[0].width)>1))return '画像サイズ '+id;
                        const nodes=shop.querySelectorAll('button,.priceLine,.stock,small,strong,.medal,.owned');
                        const bad=[...nodes].find(e=>!fits(e)||e.matches('button')&&rect(e).height<44);
                        if(bad)return id+' はみ出し '+bad.outerHTML.slice(0,90);
                        if(shop.scrollHeight>innerHeight+1||rect(products).bottom>rect(buy.parentNode).top)return 'スクロール '+id;
                    }
                    // テスト用の所持状態だけを変え、購入は確定しない。
                    profile.medals=10;tab.click();buy.click();
                    if(!fits(buy)||!buy.textContent.includes('枚で購入'))return '購入確認';
                    for(const i of ids)profile.bought.add(offers[i][0]);
                    tab.click();
                    if(!buy.disabled||!fits(buy)||cards().some(c=>!fits(c.querySelector('.priceLine'))))return '入手済み';
                    profile.medals=funds;
                }
            }finally{
                for(const k of Object.keys(insets))shop.style.removeProperty('--'+k);
                profile.medals=funds;profile.bought.clear();owned.forEach(i=>profile.bought.add(i));
                toysTab.click();
            }
        }""",safe)
        ok(not error,f'{w}×{h} ショップを1画面に収める {error}')
    await pg.set_viewport_size(viewport)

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
    await check_shop_layout(pg,ok)
    async def product_icons():
        return await pg.evaluate('''async () => {
            const icons=[...document.querySelectorAll('#products .stock')];
            if(icons.length!==4)return false;
            const sheet=new Image();
            sheet.src='game/art/shop.webp';
            await sheet.decode();
            return sheet.naturalWidth===2048&&sheet.naturalHeight===1024&&icons.every(el=>{
                const i=Number(el.closest('button').dataset.offer), s=getComputedStyle(el);
                return s.backgroundImage.includes(sheet.src)&&s.backgroundSize==='400% 200%'&&
                    Math.abs(parseFloat(s.backgroundPositionX)-100*(i%4)/3)<.01&&
                    parseFloat(s.backgroundPositionY)===100*Math.floor(i/4)&&
                    el.clientWidth>0&&Math.abs(el.clientHeight-el.clientWidth)<=1;
            });
        }''')
    ok(await product_icons(),'おもちゃ全4点に専用の512px画像')
    await pg.click('[data-offer="6"]')
    ok(await pg.inner_text('#product')=='仕掛け師' and await pg.is_disabled('#buy'),'仕掛け師の選択と価格')
    await pg.click('#skinTab')
    ok(await product_icons(),'スキン全4点に専用の512px画像')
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
    await pg.select_option('#drillMode','2')
    await pg.click('#btnDrill')
    await pg.wait_for_function('__k.sim.coop.mode===2&&__k.S.seed===30&&__k.sim.s.enemies[0]?.kind===5')
    await pg.click('#mapBtn')
    await pg.wait_for_function('__k.S.view==="kami"&&__k.S.labels?.length')
    await pg.click('#backBtn')
    await pg.click('#homeBtn')
    ok(await pg.evaluate('!__k.S.drill&&__k.S.seed===7'),'練習から元の地図へ')
