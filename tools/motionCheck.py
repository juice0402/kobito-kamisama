"""切り替えの途中で次の操作をしても画面と入力先が一致するか、実際のUIで点検。"""

async def check_motion(pg,ok):
    # 同じターン内に次の操作も実行。遅い実行機でも中間フレームを取り逃さない。
    errors=await pg.evaluate("""async()=>{
        const q=s=>document.querySelector(s), bad=[];
        const anim=()=>document.getAnimations().filter(a=>a.id==='toy-motion');
        async function tap(button,expected){
            q(button).click();
            await Promise.resolve();
            const targets=anim().map(a=>a.effect.target);
            if(!targets.some(e=>e.matches(expected)))bad.push(button+' → '+expected);
            if(targets.length!==new Set(targets).size)bad.push('同じ場所で演出が重複 '+button);
        }
        await tap('#settingsBtn','#settings .cream');
        await tap('#settings [data-home]','#mainNav');
        await tap('#shopBtn','#products');
        for(let j=0;j<3;j++){
            await tap('#skinTab','#products .stock');
            await tap('#toysTab','#products .stock');
        }
        await tap('#shop [data-home]','#mainNav');
        if(anim().some(a=>a.effect.target.closest('#shop')))bad.push('閉じた店の演出');
        await tap('#collectionBtn','#entry');
        await tap('#hintTab','#story');
        await tap('#next','#toyName');
        await tap('#album [data-home]','#mainNav');
        await tap('#btnPrep','#workshop');
        await tap('#workTabs [data-tab="1"]','.kitSlots .mini');
        await tap('[data-slot="equip-0"]','.kitChoices .mini');
        await tap('[data-turn="1"]','.kitChoices .mini');
        await tap('#workDone','.kitSlots .mini');
        const closed=new Promise(done=>workshop.addEventListener('close',done,{once:true}));
        workDone.click();await closed;
        await tap('#playMenu','#playPanel .cream');
        await tap('#btnSolo','#boxMotion');
        for(const a of anim())a.currentTime=90;
        const free=id=>getComputedStyle(q(id)).pointerEvents==='none'&&getComputedStyle(q(id)).visibility==='visible';
        if(!free('#boxMotion')||!__k.S.playing)bad.push('出撃中の操作');
        const rect=mapBtn.getBoundingClientRect();
        // 箱のふたは指をじゃましない。出撃のカットイン（opening.js）だけは、出ている間 わざと指を受ける（世界を止めているため）
        const under=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
        if(!mapBtn.contains(under)&&!under?.closest('#opening'))bad.push('出撃中の全体図ボタン');
        await tap('#mapBtn','#viewFrame');
        for(const a of anim())a.currentTime=75;
        if(!free('#viewFrame')||getComputedStyle(boxMotion).visibility!=='hidden')bad.push('全体図への切替');
        const card=q('.card'),pos=card.getBoundingClientRect();
        await tap('#rail [data-page="1"]','.card>i');
        const end=card.getBoundingClientRect();
        if(end.x!==pos.x||end.y!==pos.y||__k.S.page!==1)bad.push('手札の位置');
        await tap('#backBtn','#viewFrame');
        await tap('#homeBtn','#boxMotion');
        if(!app.classList.contains('title')||__k.S.playing)bad.push('ホームへ戻る');
        await Promise.all(anim().map(a=>a.finished));
        if(anim().length||getComputedStyle(boxMotion).visibility!=='hidden')bad.push('終了後の片付け');
        return bad;
    }""")
    ok(not errors,'画面切替 '+str(errors))
    await pg.emulate_media(reduced_motion='reduce')
    try:
        ok(await pg.evaluate("""async()=>{
            shopBtn.click();await Promise.resolve();skinTab.click();
            const still=()=>!document.getAnimations().some(a=>a.id==='toy-motion');
            const skin=still()&&skinTab.ariaPressed==='true';
            shop.querySelector('[data-home]').click();await Promise.resolve();
            return skin&&still()&&!foyer.hidden;
        }"""),'視差効果を減らす設定でも切り替えられる')
    finally:
        await pg.emulate_media(reduced_motion='no-preference')
    if not errors: print('MOTION OK ホーム・編成・選択・出撃・全体図・手札・連続操作')


async def track_pair_motion(pg):
    # 通信による画面変更を実際のアニメーション対象で記録する。部屋の状態は変更しない。
    await pg.evaluate("""()=>{
        window.pairMotion=[];
        const scenes=['#pair .cream','#pRoom','#meeting','#boxMotion','#endBox','#leaveAsk'];
        const observer=new MutationObserver(()=>queueMicrotask(()=>{
            for(const a of document.getAnimations()){
                if(a.id!=='toy-motion')continue;
                const id=scenes.find(s=>a.effect.target.matches(s));
                if(id&&!pairMotion.includes(id))pairMotion.push(id);
            }
        }));
        for(const e of [pair,pRoom,meeting,endBox,leaveAsk])observer.observe(e,{attributeFilter:['hidden']});
    }""")
