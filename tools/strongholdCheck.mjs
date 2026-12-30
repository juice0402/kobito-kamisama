// 同じ地図から任意の順に攻略。回復中・再登場中の写しも単独で復元できる。
import assert from 'node:assert/strict';
import {makeMap} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {TUNE as T} from '../game/data/tune.js';
const map=makeMap(7),fresh=()=>createSim(map,T),boss=sim=>sim.s.enemies.find(e=>e.kind===2);
function step(sim,p=map.spawn,n=1){
  for(let t=0;t<n;t++)sim.step(.05,{kx:p.x,ky:p.y,bx:p.x,by:p.y,tx:0,ty:0});
}
function encounter(sim,i){
  const p=sim.posts.posts[i];
  step(sim,p,24);
  assert.equal(sim.s.trip.arena,i);
  const e=boss(sim);
  assert(e&&e.r===p.r);
  return e;
}
function all(a){
  return a.length?a.flatMap(x=>all(a.filter(y=>x!==y)).map(t=>[x,...t])):[[]];
}
let count=0;
for(const order of all([0,1,2,3])){
  const sim=fresh(),copy=fresh(),{s}=sim;
  for(const [stage,i] of order.entries()){
    const p=sim.posts.posts[i],e=encounter(sim,i);
    assert.equal(e.hp,T.bossHp[stage]);
    assert(copy.load(sim.snap()));
    step(sim,p,20);copy.mirror(1);
    for(const v of [sim,copy]){
      const b=boss(v);
      assert.equal(b.p,p.p);
      assert.equal(v.s.run.fronts,0);
      assert.equal(v.s.run.alert,0);
    }
    const coins=s.run.coins;
    e.hp=0;step(sim,p,2);
    assert.equal(s.run.coins,coins+T.rewards[2]);
    assert.equal(s.cores,stage+1);
    assert.deepEqual(s.trip.route.slice(0,s.cores),order.slice(0,s.cores));
    assert.equal(s.phase,stage===3?2:0);
    assert.equal(s.trip.arena,-1);
    assert(copy.load(sim.snap())&&copy.load(sim.snap()));
    assert.equal(copy.s.phase,s.phase);
    assert.equal(copy.s.cores,s.cores);
    assert(!boss(copy));
    // その箱に居続けても二度目は出ない。
    step(sim,p,24);
    assert(!boss(sim));
    for(const w of sim.waves)assert(!(sim.raids.mask(w)&(1<<i)));
  }
  count++;
}
{
  const sim=fresh(),{s,posts:P}=sim,guest=fresh(),i=2,p=P.posts[i];
  s.left=300;
  step(sim,p);step(sim);
  assert.equal(s.trip.arena,-1);
  assert(!boss(sim));
  let e=encounter(sim,i);
  e.hp-=350;
  const box=map.nodes[i+1];
  step(sim,{x:box.x+T.bossLeave-.1,y:box.y});
  assert.equal(boss(sim),e);
  step(sim,{x:box.x+T.bossLeave+.1,y:box.y});
  assert(!boss(sim)&&!s.trip.warning&&!s.cores&&!s.run.coins);
  assert(!s.ev.some(e=>e.k==='die'||e.k==='core'));
  assert.equal(P.damage(i),350);
  const m=sim.snap();
  assert(guest.load(m));
  for(const o of [undefined,null,[],[1.2,2],[0,8],[5,0],[0,0,0,200,-1,0],
      [0,0,4,200,15,0],[0,0,1,100,15,1],[0,0,1,70000,15,0],[...m.o,...m.o.slice(2)]]){
    const before=guest.snap();
    assert(!guest.load({...m,o}));
    assert.deepEqual(guest.snap(),before);
  }
  step(sim,map.spawn,20*28);
  step(sim,p);
  assert(!boss(sim)&&guest.load(sim.snap()));
  assert.equal(guest.posts.damage(i),350);
  e=encounter(sim,i);
  assert.equal(e.hp,e.max-350);
  const active=sim.snap();
  assert(guest.load(active));
  assert(!guest.load({...active,o:[1,active.o[1]]}));
  assert(!guest.load({...active,o:[...active.o,...m.o.slice(2)]}));
  step(sim);
  step(sim,map.spawn,20*T.bossGrace);
  assert(Math.abs(P.damage(i)-350)<.01);
  step(sim,map.spawn,200);
  assert(Math.abs(P.damage(i)-280)<.01);
  assert(guest.load(sim.snap()));
  assert(Math.abs(guest.posts.damage(i)-280)<1);
  // 傷を残したまま別の箱を先に撃破。次の相手の最大体力と回復速度を混同しない。
  encounter(sim,1).hp=0;step(sim,P.posts[1]);
  e=encounter(sim,i);
  assert.equal(e.max,T.bossHp[1]);
  assert(e.hp>e.max-280&&e.hp<e.max-250);
  step(sim);
  step(sim,map.spawn,100*20);
  assert.equal(P.damage(i),0);
  assert.equal(sim.snap().o.length,2);
  assert.equal(encounter(sim,i).hp,T.bossHp[1]);
}
{
  // 挟撃の途中で片方を撃破しても、出発した兵は消さず、もう一方の隊を止めない。
  const sim=fresh(),{s,raids:R,waves,enemyRoad}=sim,guest=fresh();
  const wi=waves.findIndex(w=>w.flank!=null),w=waves[wi];
  const first=R.road(w)-enemyRoad,second=R.road(w,w.turn)-enemyRoad,p=sim.posts.posts[first];
  const e=encounter(sim,first);
  s.wave=wi;s.left=.01;s.t=w.at;
  step(sim,p);
  const soldier=s.enemies.find(v=>v!==e);
  assert(soldier&&s.queue&&s.wave===wi+1);
  assert(guest.load(sim.snap()));
  e.hp=0;step(sim,p);
  assert.equal(s.run.gates,1<<second);
  assert(s.enemies.includes(soldier));
  assert(guest.load(sim.snap()));
  for(let n=0;n<500&&s.queue;n++)step(sim,p);
  assert.equal(s.queue,0);
  assert(s.enemies.some(v=>v.r===enemyRoad+second));
  assert(!s.enemies.some(v=>v!==soldier&&v.r===p.r&&!v.child));
  assert(guest.load(sim.snap()));
}
{
  const strength=t=>{
    const sim=fresh(),{s}=sim;
    s.t=t;s.left=0;
    step(sim);
    return [s.enemies[0].max,s.left];
  };
  const early=strength(35),late=strength(680),overtime=strength(750);
  assert(early[0]<late[0]&&early[1]>late[1]&&overtime[0]>late[0]);
  const sim=fresh(),guest=fresh(),{s}=sim;
  s.wave=s.relay.clear=sim.waves.length;s.t=1500;s.left=.2;
  step(sim);
  assert(s.wave<sim.waves.length&&guest.load(sim.snap()));
  step(sim,map.spawn,6);
  assert(s.enemies.length&&guest.load(sim.snap()));
}
console.log('STRONGHOLD OK',count,'orders, retreat, recovery, simultaneous raids, overtime');
