// k9 の判定を時間固定で点検。ブラウザやネットワークがなくても実行できる。
import {makeMap} from '../game/mapgen.js';
import {TUNE as T} from '../game/data/tune.js';
import {defaultBuild,validHand,shelf,miracles,equipment} from '../game/data/builds.js';
import {createSim} from '../game/sim.js';
import {acceptOrder} from '../game/economy.js';

export function checkEconomy(ok) {
  const map=makeMap(5),make=opts=>createSim(map,T,opts);
  const ctx=p=>({kx:p.x,ky:p.y,bx:p.x,by:p.y});
  const base=ctx(map.spawn);
  function advance(sim,n,c=base) {
    for(let i=0;i<n*20;i++){sim.step(.05,c);sim.s.ev.length=0;}
  }
  const sites=sim=>map.roads.slice(sim.enemyRoad,sim.enemyRoad+4).flatMap(o=>[8,11,14,17,20].map(i=>o.pts[i].map(n=>Math.round(n*10)/10)));
  const put=(sim,kind,p,hp=4)=>{
    const r=sim.enemyRoad,[x,y]=sim.at(r,p);
    const e={x,y,r,p,kind,id:sim.s.id++,hp,max:hp,freeze:0};
    sim.captains.attach(e);sim.s.enemies.push(e);return e;
  };
  const copy=(sim,name)=>{
    const m=JSON.parse(JSON.stringify(sim.snap())), b=make();
    ok(b.load(m)&&b.load(m),name+' 同じ状態を再送');
    const two=b.snap();
    for(const key of ['a','u','v','c','tw','life','e','p','tr','f'])ok(JSON.stringify(m[key])===JSON.stringify(two[key]),name+' 復元 '+key);
    return b;
  };
  {
    const a=make(),b=make(),{s,arsenal:B}=a;
    advance(a,.55);
    const x=map.spawn.x,y=map.spawn.y;
    B.add({x,y},1); B.add({x:x+5,y},0); B.add({x:x-5,y},-1);
    const first=s.turrets[0],deadline=s.t+20,m=a.snap();
    ok(first.keep&&first.expires===deadline&&m.life.length===1,'保護中も設置時点から20秒、設備には期限なし');
    ok(b.load(m)&&b.load(m)&&b.s.turrets[0].expires===m.life[0]/10,'0.55秒の丸めと再送');
    const previous=JSON.stringify(b.snap());
    for(const life of [null,[],[1,2],[-1],[m.a[0]-1],[m.a[0]+201],[.5]]){
      ok(!b.load({...m,life})&&JSON.stringify(b.snap())===previous,'期限の個数・時間・整数を変更前に検査');
    }
    advance(a,19.95);
    Object.assign(first,{broken:3,jam:2});
    ok(B.count()===1&&first.expires===deadline&&a.snap().life[0]===m.life[0],'20秒直前に装備が残り、送信する期限は一定');
    ok(b.load(a.snap()),'消滅直前の残り時間を受信');
    a.step(.05,base);
    const done=a.snap(),retired=e=>e.k==='retire';
    ok(B.count()===0&&s.turrets.length===2&&s.ev.filter(retired).length===1,'故障中も20秒で一度だけ分解、攻撃塔とつみき砲は残る');
    ok(b.load(done)&&b.load(done)&&b.s.ev.filter(retired).length===1&&!done.life.length,'受信側でも分解は一度だけ');
    const c=make(); c.load(m); c.s.ev.length=0; c.resume();
    ok(c.load(done)&&!c.s.ev.some(retired),'再接続では分解を再演しない');
    B.add({x,y},1);
    ok(B.count()===1&&B.units()[0].expires===s.t+20,'壊れた直後の同じ位置にも20秒の新品');
  }
  {
    const {hand}=defaultBuild();
    ok(validHand(hand)&&!validHand([0,...hand.slice(0,7)])&&!validHand([...hand.slice(0,7),8]),'設備と奇跡の枠');
    const all=shelf(hand);
    ok(all.length===5&&all[0]===6&&hand.slice(0,4).every(x=>all.includes(x))&&!hand.slice(4).some(x=>all.includes(x)),'棚は1段5枚：つみき砲＋攻撃2＋バフ2');
    const sim=make(), {s,arsenal:B}=sim, pts=sites(sim);
    for(let i=0;i<3;i++)ok(!B.drop(...pts[i]),'資源なしの足元投下');
    const first=s.turrets[0];first.cd=1.42;
    ok(!B.drop(...pts[3])&&B.count()===3&&!s.turrets.includes(first)&&s.turrets.at(-1).cd===1.42,'古い順で装填維持');
    ok(s.ev.filter(e=>e.k==='retire'&&e.x===first.x&&e.y===first.y).length===1,'上限入替では外れた1基を分解');
    s.turrets[0].broken=7;
    ok(B.recall(false)&&!B.drop(...pts[4])&&s.turrets.at(-1).cd>=7,'故障中の入替で即発射不可');
    for(let i=5;i<8;i++)ok(!sim.build(...pts[i],6),'無料のつみき砲');
    s.turrets[3].cd=1.6;
    ok(B.recall(true)&&!sim.build(...pts[8],6)&&s.turrets.at(-1).cd===1.6,'つみき砲の回収と再装填');
    ok(!sim.build(...pts[9],6)&&s.turrets.length===3+T.blockMax&&s.turrets.filter(t=>t.type===-1).length===1&&!s.res.some(Boolean),'無料枠は別：タレット3基と つみき砲1基');
    ok(sim.build(...pts[9],1)==='pickUpgrade'&&sim.build(...pts[10])==='needIron','無料砲を強化しない');
    copy(sim,'異なる砲台');
  }
  for(let i=0;i<8;i++){
    const sim=make({guns:[i,(i+1)%8]}),b=sim.arsenal, e=put(sim,0,18,40);
    b.drop(...sim.at(sim.enemyRoad,17)); advance(sim,1);
    ok(e.hp<40 && sim.s.turrets[0]?.type===i+1,'砲種 '+i+' の射撃');
  }
  for(let i=1;i<8;i++){
    const sim=make({pets:[0,i]}), e=put(sim,0,18,40);
    const mate={id:i,x:e.x+10,y:e.y},pos={...base,mates:[mate]};
    sim.step(.05,pos);
    ok(e.hp===40,'射程外では撃たない '+i);
    mate.x=e.x;
    sim.step(.05,pos);
    ok(e.hp<40,'戦闘オトモが自動で攻撃 '+i);
  }
  {
    const sim=make({traps:[2,3]}), {s,arsenal:B}=sim,r=s.run;
    const [first,second]=sites(sim).filter(p=>!B.canTrap(0,...p));
    ok(B.trap(0,sim.home.x,sim.home.y)==='bSite'&&!r.trapCd[0]&&!s.traps.length,'広場では罠を消費しない');
    ok(!B.trap(0,...first)&&B.canTrap(0,...second)==='wait','足元の罠の再使用待ち');
    r.trapSlot=1;
    ok(B.trap(1,...first)==='bNear'&&!r.trapCd[1]&&!B.trap(1,...second),'別枠の罠は独立、重ね置き不可');
    const mirror=copy(sim,'罠2枠'),m=sim.snap();
    ok(mirror.s.run.trapSlot===1&&mirror.s.traps.map(t=>t.kind).join()==='2,3','罠2枠と選択を復元');
    m.u[0][m.u[0].length-1]=2;
    ok(!mirror.load(m)&&mirror.s.run.trapSlot===1,'範囲外の罠枠を拒否');
  }
  for(let i=0;i<4;i++){
    const sim=make({traps:[i,(i+1)%4]}), e=put(sim,0,18,40);
    ok(!sim.arsenal.trap(0,e.x,e.y)&&sim.arsenal.trap(0,e.x,e.y)==='wait','罠の連打防止 '+i);
    sim.step(.05,base);
    ok(sim.s.traps.length===1 && (e.p>18||e.hp<40||e.slow||e.freeze),'罠の発動 '+i);
  }
  for(const who of ['足元','仲間','攻撃塔','つみき','落雷','巻込']){
    const sim=make(),s=sim.s,e=put(sim,0,18,1);
    s.res=[4,3,0,0];
    if(who==='足元')sim.arsenal.drop(e.x,e.y);
    if(who==='攻撃塔'||who==='つみき')sim.build(...sim.at(sim.enemyRoad,16),who==='つみき'?6:0);
    if(who==='つみき')e.hp=T.blockDamage;   // つみき砲は激弱＝1発で倒せる相手で「報酬が一度だけ」を見る
    if(who==='落雷')sim.build(e.x,e.y,3);
    if(who==='巻込'){const c=put(sim,4,19);sim.captains.tap(c.x,c.y);}
    const paid=s.res.join();
    advance(sim,4,who==='仲間'?{...base,tx:e.x,ty:e.y}:base);
    sim.economy.loot(e);
    ok(e.hp<=0&&s.run.coins===T.rewards[0]&&s.res.join()===paid,who+' 撃破報酬が一度だけ');
    sim.economy.loot({arrived:true,hp:0,kind:0});
    ok(s.run.earned===s.run.coins&&s.run.coins===2,'到着時に報酬なし');
  }
  {
    const sim=make(),{s,economy:E,trip:A}=sim,r=s.run;
    r.earned=r.coins=90;
    E.tick(.05,ctx(sim.resNodes[0]));
    ok(!A.grow(0)&&!A.grow(4)&&r.coins===90,'工房の外では買えない');
    E.tick(.05,base);
    ok(A.grow(4)&&A.grow(4)&&A.grow(1)&&!A.grow(6)&&r.spent===28&&r.coins+r.spent===90,'個別の強化と支払');
    ok(E.ask(map.spawn.x,map.spawn.y)&&!E.ask(map.spawn.x,map.spawn.y)&&E.bless(3)&&!E.bless(2)&&r.request.id===undefined&&!r.request.done,'印の合図・加護の切替待ち');
    E.fulfil();E.progress(16);
    ok(r.request.done&&r.faith===0&&!r.choice,'ひらめきは外した（たまらない・3択は出ない）');
    copy(sim,'成長・お願い');
    advance(sim,5.2);ok(E.bless(2),'加護の切替');
    E.progress(E.threshold());
    ok(!r.choice&&!E.pick(0,0)&&!r.perks.some(Boolean),'特典は 0 のまま');
    const fresh=make().s;
    ok(!fresh.run.coins&&!fresh.trip.ranks.some(Boolean)&&!fresh.run.draw&&!fresh.res.some(Boolean),'再出発でリセット');
  }
  {
    const sim=make(), {s}=sim, [pt,other]=sites(sim);
    const m={seed:sim.seed,seq:1,op:[0,0,...pt]};
    s.res[1]=10;
    ok(!acceptOrder(sim,{...m,seed:6})&&acceptOrder(sim,m)&&!acceptOrder(sim,m)&&s.res[1]===8,'別の世界・重複注文');
    ok(!acceptOrder(sim,{...m,seq:2,op:[0,17,...other]})&&!acceptOrder(sim,{...m,seq:3,op:[0,0,NaN,5]}),'手札外と不正な座標');
    const cd=s.turrets[0].cd;
    ok(acceptOrder(sim,{...m,seq:4,op:[0,27,...other,...pt]})&&s.turrets[0].cd===cd&&s.turrets[0].x===other[0],'移設で砲台を複製しない');
    copy(sim,'移設・操作番号');
  }
  {
    const sim=make({pets:[1,3]}),s=sim.s,v=sim.veins.find(v=>v.res===2);
    const n=sim.resNodes[v.node];
    ok(sim.build(n.x,n.y,5)==='pickMine' && sim.build(n.x,n.y,13)==='pickMine','貴重資源は自動採掘も転送も不可');
    for(let j=0;j<38;j++){sim.mine(v.x,v.y);sim.step(.05,ctx(n));}
    ok(!s.res[2]&&s.run.pouch[2]===1,'持っているだけでは使えない');
    advance(sim,1);ok(!s.run.pouch[2]&&s.res[2]===1,'ビーバーなしで納品');
  }
  {
    // ネジの産地（左右のどちらかは島ごとに変わる）。自動化は貴重資源で払う：工場＝歯車2・ベルト＝歯車1・Lv.2＝歯車1・Lv.3＝ビー玉1・Lv.4＝歯車1＋ビー玉1・Lv.5＝歯車2＋ビー玉2
    const sim=make(),s=sim.s,r=s.run,k=sim.resNodes.findIndex(o=>o.res==='iron'),n=sim.resNodes[k];
    s.res=[60,60,0,0];
    const build=id=>sim.build(n.x,n.y,id);
    ok(build(5)==='needOre','歯車なしでは工場を建てられない');
    s.res[2]=3;
    ok(!build(5)&&!build(13)&&build(13)==='beltExists'&&!s.res[2]&&s.res[0]===60&&s.res[1]===60,'ベルトの二重建築防止');
    const pt=sites(sim)[0];sim.arsenal.drop(...pt);
    const before=s.res[1];advance(sim,12);
    ok(s.turrets[0].x===pt[0] && s.turrets[0].y===pt[1],'ベルト運搬中でもタレットは固定');
    advance(sim,12);
    const total=()=>s.res[1]-before+s.piles[k]+s.bv.carry+r.stock[k];
    ok(total()===T.rigFuel && s.res[1]>before && !s.turrets.length,'タレットの分解後も採掘・ベルト・ビーバーで保存');
    s.res[2]=2;s.res[3]=2;
    for(let i=2;i<=4;i++)ok(!build(1)&&s.trip.rigs[0].level===i,'採掘機 Lv.'+i);
    r.stock[k]=0;
    ok(build(1)==='needOre'&&!s.res[3],'金鉱石なしでは最終段階に進まない');
    s.res[2]=2;
    ok(build(1)==='needCrystal','ビー玉なしでも最終段階に進まない');
    s.res[3]=2;
    ok(!build(1)&&build(1)==='maxTower'&&!s.res[2]&&!s.res[3],'Lv.5の資源消費');
    const iron=s.res[1];advance(sim,10);
    ok(s.res[1]>iron&&r.stock[k]===0,'枯渇後の低速生産');
    copy(sim,'産業');
  }
  {
    const sim=make(),{s,industry:I,economy:E}=sim,n=sim.resNodes[0];
    s.run.stations=[11,12,12].map(id=>({...n,id,level:1}));
    E.deposit(0,1,n);E.deposit(0,1,n);
    ok(s.res[0]===3 && I.aura(12,n)===1,'1個ずつの加工・同種重複を防ぐ');
    const count=boost=>{
      const sim=make(),s=sim.s;
      if(boost)s.run.stations=[{...n,id:11,level:1}];
      s.trip.rigs.push({node:0,level:1,left:5});
      for(let j=0;j<400;j++)sim.industry.tick(.05);
      return T.rigFuel-s.run.stock[0];
    };
    ok(count(1)>count(0),'発電所の採取効率');
  }
  for(const id of [...equipment,...miracles]){
    const {hand}=defaultBuild();
    if(!hand.includes(id))hand[miracles.includes(id)?6:0]=id;
    const sim=make({hand}),s=sim.s;
    s.res.fill(99);s.hp--;put(sim,0,12);
    ok(!sim.build(...sites(sim)[0],id),'カード '+id+' を使用');
    advance(sim,1);copy(sim,'設備・奇跡 '+id);
  }
  {
    const sim=make({hero:3}),{s,arsenal:B,economy:E}=sim,r=s.run,a=s.trip;
    s.id=300;
    for(let i=0;i<T.enemyMax-4;i++)put(sim,i%2?0:3,13+i*.55);
    E.danger();
    const hidden=JSON.stringify(sim.snap());s.enemies[5].p+=.25;s.enemies[1].child=true;
    ok(hidden===JSON.stringify(sim.snap())&&!sim.snap().e.length&&r.alert,'雑魚・子を個別同期しない');
    for(const k of [2,6,7,12])put(sim,k,20,30);
    a.ranks.fill(T.rankMax);s.res.fill(999);
    for(let i=0;i<T.turretMax+B.limit()+T.blockMax;i++){
      B.add({x:12+i%10,y:22+Math.floor(i/10)},i<T.turretMax?0:i<T.turretMax+B.limit()?8:-1);
      Object.assign(s.turrets.at(-1),{jam:1.2,ink:true,a:2,broken:7});
    }
    for(let i=0;i<T.trapMax;i++)s.traps.push({x:15+i,y:29,kind:0});
    for(let i=0;i<T.workshopMax;i++)r.stations.push({x:15+i,y:32,id:i%2?11:12,level:3});
    r.belts=[0,1];a.rigs=r.belts.map(node=>({node,level:5,left:1}));
    E.ask(23,42);E.progress(18);
    const bytes=Buffer.byteLength(JSON.stringify(sim.snap()));
    console.log('混雑時の状態',bytes,'バイト（兵含め24体、砲台'+s.turrets.length+'基、支援12、罠12、採掘機2）');
    ok(bytes<1900&&sim.snap().e.length===28,'送信サイズ・隊長3体とボスだけ');
    const mirror=copy(sim,'上限付近'), m=sim.snap();
    m.u[11].push(0);m.a[2]=0;
    ok(!mirror.load(m)&&mirror.s.hp===s.hp,'壊れた設備配列は反映しない');
    for(let i=0;i<500;i++){
      sim.step(.05,base);
      if(i%5===0)ok(mirror.load(sim.snap())&&s.shots.length<=T.shotMax&&mirror.s.run.coins===s.run.coins,'混雑時の同期・弾の上限');
      s.ev.length=0;
    }
  }
}
