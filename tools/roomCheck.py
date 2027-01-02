"""実際のボタン・模型・端末保存の導線。"""
from motionCheck import check_motion
SIZES=[(320,480),(320,568),(360,640),(390,744),(390,844,47,34,0),
       (480,320),(568,320),(844,390,0,21,47),(768,1024),(1024,768)]
DISPLAY_SIZES=SIZES+[(320,480,20,12,0),(568,320,0,21,44),(601,325,0,21,44),(812,320,0,21,44)]

async def check_shop_layout(pg,ok):
    await pg.evaluate("""async()=>{await Promise.all(shop.getAnimations().map(a=>a.finished))}""")
    viewport=pg.viewport_size
    for w,h,*safe in DISPLAY_SIZES:
        await pg.set_viewport_size(dict(width=w,height=h))
        error=await pg.evaluate("""async ([top=0,bottom=0,side=0])=>{
            const {profile,offers}=await import('./game/profile.js');
            const rect=e=>e.getBoundingClientRect(), cards=()=>[...products.children];
            const overlap=card=>{
                const [name,badge]=[...card.querySelector('.priceLine').children].map(rect);
                return name.right>badge.left+1&&name.bottom>badge.top+1;
            };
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
                        for(const a of shop.getAnimations({subtree:true}))if(a.id==='toy-motion')a.finish();
                        const icons=[...products.querySelectorAll('.stock')].map(rect);
                        if(icons.some(b=>b.width<52||Math.abs(b.width-b.height)>1||Math.abs(b.width-icons[0].width)>1))return '画像サイズ '+id;
                        const nodes=shop.querySelectorAll('button,.priceLine,.stock,small,strong,.medal,.owned');
                        const bad=[...nodes].find(e=>!fits(e)||e.matches('button')&&rect(e).height<44);
                        if(bad)return id+' はみ出し '+bad.outerHTML.slice(0,90);
                        if(cards().some(overlap))return '商品名と価格の重なり '+id;
                        if(shop.scrollHeight>innerHeight+1||rect(products).bottom>rect(buy.parentNode).top)return 'スクロール '+id;
                    }
                    // テスト用の所持状態だけを変え、購入は確定しない。
                    profile.medals=10;tab.click();buy.click();
                    if(!fits(buy)||!buy.textContent.includes('枚で購入'))return '購入確認';
                    for(const i of ids)profile.bought.add(offers[i][0]);
                    tab.click();
                    const labels=products.querySelectorAll('.priceLine,.priceLine>*');
                    if(!buy.disabled||!fits(buy)||[...labels].some(e=>!fits(e))||cards().some(overlap))return '入手済み';
                    profile.medals=funds;
                }
            }finally{
                for(const k of Object.keys(insets))shop.style.removeProperty('--'+k);
                profile.medals=funds;profile.bought.clear();owned.forEach(i=>profile.bought.add(i));
                toysTab.click();
            }
        }""",safe)
        ok(not error,f'{w}×{h} 安全域{safe} ショップを1画面に収める {error}')
    await pg.set_viewport_size(viewport)

async def check_result_layout(pg,ok):
    # 実際に負けた直後。右下にずれたままでも is_visible は通る（#5）。
    viewport=pg.viewport_size
    try:
        for w,h,*safe in DISPLAY_SIZES:
            await pg.set_viewport_size(dict(width=w,height=h))
            error=await pg.evaluate("""([top=0,bottom=0,side=0])=>{
                const box=document.getElementById('endBox'), style=document.documentElement.style;
                const insets={st:top,sb:bottom,sl:side,sr:side};
                for(const [k,v] of Object.entries(insets))style.setProperty('--'+k,v+'px');
                try{
                    for(const a of box.getAnimations({subtree:true}))if(a.id==='toy-motion')a.finish();
                    const r=box.getBoundingClientRect();
                    if(Math.abs(r.left)>1||Math.abs(r.top)>1||
                       Math.abs(r.right-innerWidth)>1||Math.abs(r.bottom-innerHeight)>1)return '四辺のずれ';
                    if(box.scrollHeight>box.clientHeight+1||box.scrollWidth>box.clientWidth+1)return 'スクロール';
                    for(const el of box.querySelectorAll('button:not([hidden])')){
                        const b=el.getBoundingClientRect();
                        if(b.height<44||b.width<44||b.top<top-1||b.bottom>innerHeight-bottom+1||
                           b.left<side-1||b.right>innerWidth-side+1)return 'はみ出し '+el.id;
                        if(!el.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)))
                            return '押せない '+el.id;
                    }
                }finally{
                    for(const k of Object.keys(insets))style.removeProperty('--'+k);
                }
            }""",safe)
            ok(not error,f'{w}×{h} 安全域{safe} 戦績を1画面に収める {error}')
    finally:
        await pg.set_viewport_size(viewport)

async def check_loadout_slots(pg,ok):
    # 候補の絞り込み・ページ移動では編成が変わらず、入替を2回すると元へ戻る。
    result=await pg.evaluate("""async()=>{
        const {setup}=await import('./game/workshop.js');
        const {CARDS,TRAP,shelf}=await import('./game/data/builds.js');
        const q=sel=>workBody.querySelector(sel), all=sel=>[...workBody.querySelectorAll(sel)];
        const slot=k=>q('[data-slot="'+k+'"]'), change=i=>q('[data-change="'+i+'"]');
        const before=JSON.stringify(setup), bad=[];
        const tab=i=>workTabs.children[i].click();
        function checkHand(){
            const rows=all('.hand .kitSlots');
            // 全体図の棚と同じ順：攻撃の塔2・バフの塔2（つみき砲は いつも持っていく）。スペシャルの枠は ない。
            if(rows.length!==2||all('.kitFixed').length||all('[data-slot^="pray-"]').length||all('[data-slot^="equip-"]').length!==4)
                bad.push('攻撃の塔2・バフの塔2（スペシャルの枠なし）');
            rows.forEach((r,i)=>{
                const names=[...r.querySelectorAll('b')].map(v=>v.textContent);
                if(names.join()!==shelf(setup.hand).slice(1+2*i,3+2*i).map(id=>CARDS[id][0]).join())bad.push('棚の順 '+i);
            });
        }
        const equipped=setup.traps[1];
        slot('traps-1').click();
        const seen=[];
        for(let i=1;i<=3;i++){
            q('[data-filter="'+i+'"]').click();
            const pages=Number(q('.kitPager span')?.textContent.split('/')[1]||1);
            for(let j=0;j<pages;j++){
                if(q('.kitCurrent b').textContent!==TRAP[equipped][0]||!workTitle.textContent.includes('右端'))bad.push('変更先が消えた');
                seen.push(...all('[data-change]').map(b=>+b.dataset.change));
                if(j+1<pages)q('[data-turn="1"]').click();
            }
        }
        if(seen.length!==TRAP.length||!TRAP.every((_,i)=>seen.includes(i)))bad.push('罠の分類に重複・不足');
        // 絞り込みと前後のページをランダムに行き来しても、変更前の装備を保つ。
        let seed=31;
        for(let j=0;j<32;j++){
            const nav=all('[data-filter],[data-turn]');
            seed=(Math.imul(seed,1664525)+1013904223)>>>0;
            nav[Math.floor(seed*nav.length/4294967296)].click();
            if(!q('[data-change]')||q('.kitCurrent b')?.textContent!==TRAP[equipped][0]||
               JSON.stringify(setup)!==before)bad.push('罠の連続操作 '+j);
        }
        workDone.click();
        if(JSON.stringify(setup)!==before)bad.push('戻るだけで編成が変わった');
        for(const side of [0,1]){
            tab(side);
            const key=side?'equip-0':'guns-0',items=side?setup.hand:setup.guns;
            if(side)checkHand();
            for(let j=0;j<2;j++){
                const [a,b]=items;
                slot(key).click();
                const pages=Number(q('.kitPager span')?.textContent.split('/')[1]||1);
                for(let k=1;k<pages&&!change(b);k++)q('[data-turn="1"]').click();
                if(!change(b)?.textContent.includes('交換'))bad.push('入替先の表示 '+key);
                change(b).click();
                if(items[0]!==b||items[1]!==a||!slot(key).classList.contains('kitUpdated'))bad.push('入替 '+key);
                if(side)checkHand();
            }
        }
        tab(0);
        if(JSON.stringify(setup)!==before)bad.push('2回の交換で元に戻らない');
        return bad;
    }""")
    ok(not result,'出撃と同じ装備位置・罠の絞り込み・入替 '+str(result))

async def check_loadout(pg,ok):
    viewport=pg.viewport_size
    await pg.click('#btnPrep')
    await check_loadout_slots(pg,ok)
    # 以前の順序指定を持つセットも、装備だけはそのまま使える。
    await pg.evaluate("""async()=>{
        const {setup}=await import('./game/workshop.js');
        const {BOSS_BIOMES}=await import('./game/mapgen.js');
        setup.order=[...BOSS_BIOMES].reverse();
    }""")
    await pg.click('[data-open="hero"]')
    await pg.click('[data-hero="1"]')
    await pg.click('[data-slot="guns-1"]')
    await pg.click('[data-change="2"]')
    await pg.click('#openSets')
    await pg.click('[data-store="0"]')
    await pg.click('[data-store="0"]')
    await pg.click('[data-abort]')
    await pg.click('#workDone')
    await pg.click('[data-open="hero"]')
    await pg.click('[data-hero="5"]')
    ok(await pg.is_visible('[data-slot="pets-2"]'),'調教師の3枠目')
    for w,h,*safe in SIZES:
        await pg.set_viewport_size(dict(width=w,height=h))
        error=await pg.evaluate("""([top=0,bottom=0,side=0])=>{
            const q=sel=>workshop.querySelector(sel), rect=e=>e.getBoundingClientRect();
            function test(){
                if(workshop.scrollHeight>innerHeight+1||workBody.scrollHeight>workBody.clientHeight+1)
                    return 'スクロール '+workTitle.innerText;
                const nodes=[...workshop.querySelectorAll('button')].filter(e=>e.offsetWidth);
                const boxes=nodes.map(rect);
                for(const [i,b] of boxes.entries()){
                    const e=nodes[i];
                    if(b.width<44||b.height<44||b.top<top-1||b.bottom>innerHeight-bottom+1||
                       b.left<side-1||b.right>innerWidth-side+1||e.scrollWidth>e.clientWidth+1||
                       e.scrollHeight>e.clientHeight+1)return 'はみ出し '+e.innerText+' '+b.width+'×'+b.height;
                    const j=boxes.findIndex(a=>a!==b&&a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1);
                    if(j>=0)return '重なり '+e.innerText+' / '+nodes[j].innerText;
                }
            }
            const insets={st:top,sb:bottom,sl:side,sr:side};
            for(const [k,v] of Object.entries(insets))workshop.style.setProperty('--'+k,v+'px');
            try{
                if(workTabs.children.length!==2||q('[data-region]')||workshop.innerText.includes('攻略順'))return '出発前のタブ';
                for(const tab of [0,1]){
                    workTabs.children[tab].click();
                    if(!q('#preview')?.offsetHeight)return '模型の場所';
                    let error=test();if(error)return error;
                    if(!tab){
                        const buttons=['guns-0','guns-1','traps-0','traps-1'].map(k=>rect(q('[data-slot="'+k+'"]')));
                        if(buttons.some((b,i)=>i&&(b.left<buttons[i-1].right-1||Math.abs(b.top-buttons[0].top)>1)))
                            return '左からタレット2・罠2';
                    }
                    const slots=tab?['god','equip-0','equip-3','initial']:['hero','guns-0','traps-0','pets-2'];
                    for(const key of [...slots,'skin','sets']){
                        const button=key==='sets'?openSets:q('[data-open="'+key+'"],[data-slot="'+key+'"]');
                        button.click();
                        if(!workshop.classList.contains('picking'))return '開けない '+key;
                        const pages=Number(q('.kitPager span')?.textContent.split('/')[1]||1);
                        for(let i=0;i<pages;i++){
                            error=test();if(error)return key+' '+i+' '+error;
                            if(i+1<pages)q('[data-turn="1"]').click();
                        }
                        workDone.click();
                    }
                }
            }finally{
                for(const k of Object.keys(insets))workshop.style.removeProperty('--'+k);
                if(workshop.classList.contains('picking'))workDone.click();
                workTabs.children[0].click();
            }
        }""",safe)
        ok(not error,f'{w}×{h} 編成を1画面に収める {error}')
    await pg.set_viewport_size(viewport)
    await pg.click('#openSets')
    await pg.click('[data-load="0"]')
    ok(await pg.is_hidden('[data-slot="pets-2"]') and '配達員' in await pg.inner_text('[data-open="hero"]'),'マイセットの呼び出し')
    await pg.click('[data-tab="1"]')
    await pg.click('[data-open="god"]')
    await pg.click('[data-god="3"]')
    await pg.click('[data-slot="equip-3"]')
    await pg.click('[data-change="10"]')
    await pg.click('#workDone')

async def check_room(pg,ok):
    await check_motion(pg,ok)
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
