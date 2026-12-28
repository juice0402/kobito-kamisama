// 見分けやすさ・操作感・発熱は別に実機で確認。ここでは判定、組み合わせ、同期を調べる。
import { makeMap } from '../game/mapgen.js';
import { createSim } from '../game/sim.js';
import { TUNE as T } from '../game/data/tune.js';
import { toys } from '../game/data/captains.js';

export function checkCaptains(ok) {
  const map=makeMap(5), make=()=>createSim(map,T,{hero:1,pets:[0,7]});
  const away={kx:0,ky:0,bx:0,by:0,tx:0,ty:0};
  // 破損と一時露出を区別する。別の原因で停止中の設備には触れない。
  for(const id of [4,5,6,7]){
    const sim=make(),C=sim.captains,b=put(sim,id),guard=put(sim,0,20);
    sim.arsenal.add({x:b.x,y:b.y},1);
    sim.arsenal.add({x:0,y:0},1);
    const [t,o]=sim.s.turrets;Object.assign(o,{jam:1,source:-1});
    b.cap.time=0;C.tick(.05,away);
    if(id===6)ok(t.jam>0,'磁力で一時停止');
    if(id===7)ok(guard.haste,'太鼓の加速');
    C.tap(b.x,b.y,b.id); C.finish();
    ok(b.cap.broken===(id!==4)&&b.hp>0,'部分停止と生存 '+id);
    ok(!guard.haste&&!t.jam&&o.jam>0,'効果別に停止 '+id);
    const copy=make();
    ok(copy.load(sim.snap())&&copy.s.enemies[0].cap.broken===b.cap.broken,'破損を共有 '+id);
  }
  function put(sim,kind,p=21) {
    const s=sim.s,r=sim.enemyRoad,[x,y]=sim.at(r,p);
    const t=toys.find(t=>t.kind===kind);
    const hp=t?T.leaders[t.stats][0]+3:3;
    const e={x,y,r,p,id:s.id++,kind,hp,max:hp,freeze:0};
    sim.captains.attach(e);s.enemies.push(e);
    return e;
  }
  const touch=(sim,e)=>sim.step(.05,{...away,kx:e.x,ky:e.y});
  const mirror=(sim,tag)=>{
    const m=sim.snap(), copy=make();
    ok(copy.load(JSON.parse(JSON.stringify(m))) && JSON.stringify(copy.snap().c)===JSON.stringify(m.c),tag+' 装置・敵の同期');
    ok(!copy.load({...m,c:[[920],[],[]]}),tag+' 不正な添字');
  };
  const unique=new Set();
  for(let seed=1;seed<=50;seed++) {
    const sim=createSim(makeMap(seed),T);
    let last=[];
    ok(!sim.waves[0].leaders.length && sim.waves.some(w=>w.leaders.length===2),'初戦の猶予と複合');
    for(const w of sim.waves) {
      for(const k of w.leaders) unique.add(k);
      ok(!last.some(k=>w.leaders.includes(k)) && w.leaders.length<=2 && new Set(w.leaders).size===w.leaders.length,'連続・重複');
      if(w.leaders.length) last=w.leaders;
    }
  }
  ok(unique.size===toys.length,'候補すべてが出現する');
  for(const {kind,name} of toys) {
    // 同じ場所に立ち続けても再発動しない。歩いて離れ、再接触する。資材とカードはゼロ。
    let sim=make(),e=put(sim,kind);
    touch(sim,e); const after=e.hp; touch(sim,e);
    ok(after===e.hp && after>0,name+' 静止中の自動連打なし');
    for(let i=0;i<6 && e.hp>0;i++) {
      for(let j=0;j<14;j++) sim.step(.05,away);
      touch(sim,e);
    }
    ok(e.hp<=0 && sim.s.hp===T.homeHp,name+' こびとの接触だけ');
    sim=make();e=put(sim,kind);
    for(let i=0;i<180 && e.hp>0;i++) {
      if(sim.captains.tap(e.x,e.y)) ok(!sim.captains.tap(e.x,e.y),name+' タップ間隔');
      sim.step(.05,away);
    }
    ok(e.hp<=0 && sim.s.hp===T.homeHp,name+' 神さまの無消費タップだけ');
    sim=make();e=put(sim,kind); const soldier=put(sim,0,20);
    touch(sim,e); ok(soldier.hp<=0,name+' 巻き込み');
    mirror(sim,name);
    sim.captains.tap(e.x,e.y);sim.step(.05,away);
    ok(e.hp<=1,name+' 役割の異なる追撃で短縮');
    sim=make();e=put(sim,kind);
    sim.s.turrets.push({x:e.x,y:e.y,cd:0,a:0});
    e.cap.time=.01;sim.step(.05,away);mirror(sim,name);
    e.hp=0;sim.step(.05,away);
    ok(!sim.s.turrets[0].jam,name+' 撃破で妨害解除');
  }
  // 全組み合わせ、効果が同時に始まっても二人の基本操作だけで倒せる。
  for(let i=0;i<toys.length;i++) for(const b of toys.slice(i+1)) {
    const sim=make(),a=put(sim,toys[i].kind), e=put(sim,b.kind,19);
    a.cap.time=e.cap.time=.01; sim.step(.05,away);
    for(let j=0;j<200 && sim.s.enemies.some(o=>o.cap);j++) {
      const f=sim.s.enemies.find(o=>o.cap);
      if(j%12===0) touch(sim,f); else sim.step(.05,away);
      if(j%8===1) sim.captains.tap(f.x,f.y);
    }
    ok(!sim.s.enemies.some(o=>o.cap) && sim.s.hp===T.homeHp,toys[i].id+' × '+b.id);
  }
  {
    const sim=make(), m=put(sim,6), t=put(sim,4,20);
    m.cap.time=0;sim.step(.05,away);
    ok(t.cap.weak>0 && t.p>20,'磁石でブリキの盾を崩す');
  }
  {
    const sim=make(),d=put(sim,7),n=put(sim,13);
    d.cap.time=0;n.hp=0;sim.step(.05,away);sim.step(.05,away);
    ok(sim.s.enemies.filter(e=>e.child&&e.haste).length===2,'太鼓で分裂した人形が加速');
  }
  {
    const sim=make(),e=put(sim,8),box=put(sim,10,20.8);
    e.cap.time=0;sim.step(.05,away);
    ok(box.hp<=0 && e.freeze>0,'機関車で箱を破壊して転倒');
  }
  {
    const sim=make(),s=sim.s;
    for(const k of [7,12,5]) put(sim,k).cap.time=0;
    while(s.enemies.length<T.enemyMax) put(sim,0);
    for(let i=0;i<T.turretMax;i++) s.turrets.push({x:10+i,y:13,cd:5,a:0,up:true});
    for(let i=0;i<T.trapMax;i++) s.traps.push({x:30,y:35+i});
    sim.step(.05,away);mirror(sim,'上限');
    ok(s.enemies.length<=T.enemyMax && !sim.captains.available(4),'上限で召喚と中隊長の追加を止める');
    const bytes=JSON.stringify({t:'w',...sim.snap()}).length;
    ok(bytes<1900,'大量出現の通信量 '+bytes);
    console.log('同時上限の試験',s.enemies.length,'体、',bytes,'バイト');
  }
}
