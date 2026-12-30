// 同じ装備を並べ替えても、支払った枠だけ成長する。実際の発射と罠の発動で確かめる。
import assert from 'node:assert/strict';
import {makeMap} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {TUNE as T} from '../game/data/tune.js';

const map=makeMap(7);
const kit={hero:5,guns:[1,0],traps:[2,0],pets:[1,0,3]};
function make(spec=kit){
  const sim=createSim(map,T,spec),r=sim.s.run;
  r.coins=r.earned=100;
  return sim;
}
const outside={kx:0,ky:0};
function target(sim){
  const r=sim.enemyRoad,p=14,[x,y]=sim.at(r,p);
  const e={x,y,r,p,id:1,kind:0,hp:100,max:100,freeze:0};
  sim.s.enemies.push(e);
  return e;
}
function shot(type,slot){
  const sim=make(),e=target(sim),B=sim.arsenal;
  B.add({x:e.x,y:e.y},type);
  const t=sim.s.turrets[0];
  t.cd=0;
  if(slot!=null)assert(sim.trip.grow(slot));
  B.tick(.05,outside);
  return [100-e.hp,t.cd];
}
for(const type of [1,2,0,-1]){
  const base=shot(type);
  for(let i=0;i<7;i++){
    const boosted=shot(type,i);
    if(kit.guns[i]===type-1)assert(boosted[0]>base[0]&&boosted[1]<base[1]);
    else assert.deepEqual(boosted,base);
  }
}
function pet(id,slot){
  const sim=make(),e=target(sim);
  if(slot!=null)assert(sim.trip.grow(slot));
  const mates=kit.pets.map(p=>({id:p,x:p===id?e.x:0,y:p===id?e.y:0}));
  sim.arsenal.tick(.05,{...outside,mates});
  return 100-e.hp;
}
for(const id of [1,3]){
  const power=pet(id);
  assert(power>0);
  for(let slot=4;slot<=6;slot++){
    if(kit.pets[slot-4]===id)assert(pet(id,slot)>power);
    else assert.equal(pet(id,slot),power);
  }
}
{
  const sim=make(),E=sim.economy,r=sim.s.run,cap=E.capacity();
  assert(sim.trip.grow(4)&&sim.trip.grow(6));
  assert.equal(E.capacity(),cap);
  assert(sim.trip.grow(5));
  assert.equal(E.capacity(),cap+1);
  assert.equal(E.beaverRank(),1);
  assert.deepEqual(r.pets,kit.pets);
  assert.deepEqual(sim.s.trip.ranks,[0,0,0,0,1,1,1]);
}
{
  const sim=make(),B=sim.arsenal,r=sim.s.run;
  assert.equal(B.trap(0,...sim.at(sim.enemyRoad,11)),'');
  assert.equal(B.trap(1,...sim.at(sim.enemyRoad,17)),'');
  sim.economy.tick(T.trapWait/2,{kx:sim.home.x,ky:sim.home.y});
  const e=target(sim),p=e.p;
  assert(sim.trip.grow(2));
  assert.equal(r.trapCd[0],B.trapDelay(0)/2);
  assert.equal(r.trapCd[1],T.trapWait/2);
  B.trigger(sim.s.traps[0],e);assert(e.freeze>T.stun);
  B.trigger(sim.s.traps[1],e);assert.equal(e.p,p+T.trapPush);
  assert(sim.trip.grow(3));
  e.p=p;B.trigger(sim.s.traps[1],e);assert(e.p>p+T.trapPush);
  const wild={x:e.x,y:e.y,wild:0,hp:100,face:0};
  B.trigger(sim.s.traps[0],wild);assert(wild.freeze>T.stun);
  const operator={x:e.x,y:e.y,kind:0};
  e.p=p;B.trigger(operator,e);assert.equal(e.p,p+T.trapPush);
  sim.s.traps.push(operator);
  const copy=make({}),packet=sim.snap();
  assert(copy.load(packet)&&copy.load(packet));
  assert.deepEqual(copy.snap().tr,packet.tr);
  assert.deepEqual(copy.s.trip.ranks,sim.s.trip.ranks);
  assert.deepEqual(copy.s.traps.map(o=>o.pilot),[true,true,false]);
  assert.equal(copy.s.run.spent,14);
  copy.resume();assert(copy.load(packet));
  for(const damage of [
    m=>m.v[3].pop(),m=>m.v[3].push(1),m=>m.v[3][1]=-1,m=>m.v[3][5]=T.rankMax+1,
    m=>m.v[3][2]=.5,m=>m.u[0].splice(8,0,0),m=>m.tr[0]=7
  ]){
    const bad=sim.snap();damage(bad);bad.a[2]=0;
    assert(!copy.load(bad));assert.equal(copy.s.hp,sim.s.hp);
  }
}
{
  const sim=make({traps:[3,1]}),B=sim.arsenal,e=target(sim);
  const wild={x:e.x,y:e.y,wild:0,hp:100,face:0};
  const bait={x:e.x,y:e.y,kind:3,pilot:true},fireworks={...bait,kind:1};
  assert(sim.trip.grow(2));
  B.trigger(bait,wild);B.trigger(bait,e);
  assert.equal(e.slow,wild.slow);assert(e.slow>5);
  B.trigger(fireworks,e);assert.equal(e.hp,100-T.trapDmg);
  assert(sim.trip.grow(3));
  B.trigger(fireworks,e);assert(e.hp<100-2*T.trapDmg);
}
{
  const sim=make({}),{trip:A,economy:E,s}=sim,r=s.run;
  assert(!('equip' in sim.arsenal)&&!('evolve' in E));
  for(const bad of [6,7,-1,NaN,'0',1.2,undefined])assert(!A.grow(bad));
  assert.equal(s.trip.ranks.length,6);
  r.heroX=sim.home.x+T.homeShop+.01;r.heroY=sim.home.y;
  assert(!A.grow(0));r.heroX=sim.home.x+T.homeShop;
  r.coins=r.earned=49;
  assert(E.affordable()&&A.grow(0)&&A.grow(0)&&A.grow(0)&&!A.grow(0));
  assert(!E.affordable()&&!r.coins&&r.spent===49&&E.price(1)===7);
  r.coins=50000;s.phase=1;assert(!A.grow(2));s.phase=0;
  for(let i=0;i<T.rankMax;i++)assert(A.grow(1));
  assert(!A.grow(1)&&E.price(1)===undefined);
  assert(make().s.trip.ranks.every(n=>!n));
}
console.log('UPGRADE OK 個別の砲・罠・バディ・費用・上限・協力と復帰');
