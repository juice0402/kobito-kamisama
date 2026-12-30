import {TUNE} from './data/tune.js';
import {showroom} from './figure/showcase.js';
import {entries,observe} from './data/collection.js';
import {profile,offers} from './profile.js';
import {figurines} from './figurines.js';
import {mountMotion,turnShop} from './motion.js';
const $=id=>document.getElementById(id);
const el=id=>$(id).getBoundingClientRect();
const plates=['foyer','playPanel','shop','album','settings'];
const pad=n=>String(Math.floor(n)).padStart(2,'0');
export function mountRoom({renderer,S,setup,work,ui}){
  const collection=figurines(),app=$('app');
  let page='foyer',offer=0,confirming=false,last=-1,t=0,draw,seen=-1,result='',stats='';
  let layout,geometry,tapped=-10,friend=-1;
  const quiet=matchMedia('(prefers-reduced-motion: reduce)');
  const play=document.createElement('button');
  play.id='deskPlay';play.type='button';
  play.setAttribute('aria-label','パイロットとバディに手を振る');
  $('foyer').insertBefore(play,$('mainNav'));
  play.onclick=e=>{
    if(page!=='foyer'||S.playing||t-tapped<.18)return;
    tapped=t;
    const x=e.detail?e.clientX-innerWidth*.5:0;
    friend=Math.abs(x)<play.clientWidth*.17?-1:x<0?0:1;
  };
  function balance(){
    $('funds').textContent=$('cash').textContent=profile.medals;
    $('sound').textContent=profile.quiet?'効果音　オフ':'効果音　オン';
    $('saveNote').textContent=profile.persistent?'編成とメダルはこの端末に保存します。':'保存できません。今回だけのプレイになります。';
  }
  function go(id='foyer'){
    page=id;layout=null;tapped=-10;friend=-1;
    $('title').dataset.page=id;balance();
    for(const panel of plates)$(panel).hidden=panel!==id;
    if(page==='album')collection.open();
    if(page==='shop')products(0);
  }
  for(const b of document.querySelectorAll('[data-home]'))b.onclick=()=>go();
  $('playMenu').onclick=()=>go('playPanel');
  $('shopBtn').onclick=$('medalBtn').onclick=()=>go('shop');
  $('collectionBtn').onclick=()=>go('album');
  $('settingsBtn').onclick=()=>go('settings');
  $('sound').onclick=()=>{profile.quiet=!profile.quiet;profile.save();balance()};
  function products(index){
    offer=index;confirming=false;
    const skins=offers[index][0].startsWith('s');
    $('toysTab').ariaPressed=String(!skins);$('skinTab').ariaPressed=String(skins);
    // シートは offers の順。タブで絞った後も元の位置を使う。
    $('products').innerHTML=offers.map(([id,n,name],i)=>id.startsWith('s')!==skins?'':
      '<button data-offer="'+i+'" aria-pressed="'+(i===index)+'">'+
        '<span class="productArt" aria-hidden="true"><em class="stock" style="background-position:'+100*(i%4)/3+'% '+100*Math.floor(i/4)+'%"></em></span>'+
        '<span class="priceLine"><small>'+name+'</small>'+
        (profile.bought.has(id)?'<span class="owned">入手済</span>':'<span class="medal">'+n+'</span>')+'</span></button>').join('');
    const [id,n,name,note]=offers[index],owned=profile.bought.has(id),buy=$('buy');
    $('product').textContent=name;$('productNote').textContent=note;
    buy.disabled=owned||n>profile.medals;
    buy.textContent=owned?'入手済み':buy.disabled?'あとメダル '+(n-profile.medals)+' 枚':'購入確認へ';
  }
  function choose(index){
    const previous=offer,skin=i=>Number(offers[i][0].startsWith('s'));
    products(index);
    if(previous!==index)turnShop(skin(index)-skin(previous));
  }
  $('products').onclick=e=>{
    const b=e.target.closest('[data-offer]');if(b)choose(+b.dataset.offer);
  };
  $('toysTab').onclick=()=>choose(0);$('skinTab').onclick=()=>choose(2);
  $('buy').onclick=()=>{
    if(!confirming){
      confirming=true;$('buy').textContent='メダル '+offers[offer][1]+' 枚で購入';return;
    }
    if(profile.buy(offers[offer][0]))ui.toast(profile.persistent?'編成で選べるようになったよ！':'今回のプレイだけ使えます');
    products(offer);balance();
  };
  $('endChange').onclick=()=>work.prepare(S.role==='kami'?1:0);
  $('endHome').onclick=()=>$('homeBtn').click();
  function score(sim){
    const s=sim.s;
    if(s.t>=seen+.35||s.t<seen||s.phase&&result!==S.round){
      observe(sim,profile,S.view==='kami',S.map);seen=s.t;
    }
    if(!s.phase||result===S.round)return;
    result=S.round;
    const n=S.practice?0:profile.reward(S.round,s);
    stats='攻略 '+s.cores+'/4　'+pad(s.t/60)+'分'+pad(s.t%60)+'秒　コイン '+(s.run.coins+s.run.spent);
    if(!S.practice)stats+='　シード '+S.seed;
    if(S.drill){
      $('endH').textContent=s.phase===2?'防衛成功！':'もう一度挑戦！';
      stats='トイベースの被害　'+(TUNE.homeHp-s.hp);
    }
    $('endP').textContent=stats;
    $('earned').textContent=S.practice?'練習終了':'メダル ＋'+n;
    $('endRetry').hidden=false;$('endSwap').hidden=S.solo;
    $('endBox').classList.toggle('success',s.phase===2);
    $('endRetry').ariaPressed=$('endSwap').ariaPressed='false';
  }
  function reset(){
    seen=-1;app.dataset.panel=profile.skin[1];
    S.skin=profile.skin[0];layout=null;
  }
  function arrange(view,w,h){
    const key=[view,w,h,page].join();
    if(key===layout)return geometry;
    layout=key;
    if(view==='album'||view==='pilot'||view==='operator'){
      const r=el(view==='album'?'spin':'preview');
      const px=Math.min(w*.197,h*.118);
      const fit=Math.max(.1,Math.min(r.height/3.74,r.width/4.58))/px;
      // 横画面の編成では模型の台座を装備欄の左に寄せる。
      const foot=view==='album'?.831:view==='pilot'?.74:.71;
      geometry={focus:(r.top+r.height*foot)/h,fit,centerX:(r.left+r.width/2)/w};
    }else if(view==='play'){
      const y=$('pair')&&!$('pair').hidden?document.querySelector('.pbox').getBoundingClientRect().top:el(page).top;
      geometry={focus:Math.min(.39,y/h-.036),fit:Math.min(1,Math.max(.41,(y/h-.04)/.335))};
    }else{
      const y=el('mainNav').top/h,from=el('brand').bottom/h;
      geometry={focus:y-.085,fit:Math.max(.55,Math.min(1.13,(y-from-.102)*h/(3.69*Math.min(w*.153,h*.103))))};
    }
    if(view==='home'){
      const px=Math.min(w*.153,h*.103)*geometry.fit;
      play.style.width=Math.min(w-24,5.03*px)+'px';
      play.style.height=(3.7*px)+'px';
      play.style.top=(geometry.focus*h-3.37*px)+'px';
    }
    return geometry;
  }
  const ro=new ResizeObserver(()=>layout=null);
  ['playPanel','mainNav','brand','spin','settings','pair','workshop'].forEach(id=>{if($(id))ro.observe($(id))});
  if(document.querySelector('.pbox'))ro.observe(document.querySelector('.pbox'));
  function paint(now){
    if(now-last<33||document.hidden)return;
    const dt=Math.min(.1,(now-last)/1000);last=now;
    const prep=work.preview(),w=innerWidth,h=innerHeight;
    let view=page==='album'?'album':page==='foyer'?'home':'play',state={};
    if(prep!==null){
      if(!$('preview'))return;
      view=prep===0?'pilot':'operator';
      state={entry:entries.find(e=>e.key===(prep===0?'hero'+setup.hero:'tower'+setup.hand[0]))||entries[0],yaw:.24*Math.sin(t)};
    }else if(S.waiting||page==='shop')return;
    else if($('pair')&&!$('pair').hidden)view='play';
    else if(view==='album')state=collection.state(dt);
    if(!state.pause)t+=dt;
    if(view==='home')state={react:t-tapped,friend,quiet:quiet.matches};
    draw??=showroom();
    const {scene,cam}=draw({w,h,t,view,skin:profile.skin[0],setup,...state,...arrange(view,w,h)});
    renderer.render(scene,cam);
  }
  const scene=new URLSearchParams(location.search).get('scene');
  go(scene==='collection'?'album':scene==='shop'?'shop':'foyer');
  mountMotion();
  return {home:()=>go(),paint,reset,score,stats:()=>stats};
}
