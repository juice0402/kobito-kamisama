// 価格・上限・同期を調べ、説明だけでなく実際に当たった結果で各装備の成長を比較。
import assert from 'node:assert/strict';
import {makeMap} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {TUNE as T} from '../game/data/tune.js';
import {GUN,PET,TRAP} from '../game/data/builds.js';
import {buddySpecial,trapSpecial} from '../game/growth.js';

const map=makeMap(7),away={kx:0,ky:0},make=kit=>createSim(map,T,kit);
const pair=id=>[id,id?0:1];
assert.equal(T.customAt,3);
assert.equal(T.rankMax,4);
assert.deepEqual(T.rankPrices,[7,14,28,56]);
assert.equal(T.bossHp.length,4);
assert(T.bossHp.every((v,i)=>!i||v>T.bossHp[i-1]));
{
  const kit={hero:5,pets:[0,1,7]};
  const sim=make(kit),r=sim.s.run,copy=make(kit);
  r.earned=r.coins=7*105+100;
  for(let j=0;j<7;j++){
    for(const cost of T.rankPrices){
      const before=r.coins;
      assert.equal(sim.economy.price(j),cost);
      assert(sim.trip.grow(j));
      assert.equal(r.coins,before-cost);
    }
    assert.equal(sim.economy.price(j),undefined);
    assert(!sim.trip.grow(j));
  }
  assert(!sim.economy.affordable()&&r.coins===100);
  const m=sim.snap();
  assert(copy.load(m)&&copy.load(m));
  assert.deepEqual(copy.s.trip.ranks,Array(7).fill(4));
  m.v[3][0]=5;
  assert(!copy.load(m));
  assert.deepEqual(copy.s.trip.ranks,Array(7).fill(4));
  assert.deepEqual(make(kit).s.trip.ranks,Array(7).fill(0));
}

function target(sim,p=15,kind=0){
  const r=sim.enemyRoad,[x,y]=sim.at(r,p);
  const e={id:sim.s.enemies.length+1,r,p,x,y,hp:100,max:100,kind,freeze:0};
  sim.s.enemies.push(e);
  return e;
}
function gun(id,rank){
  const sim=make({guns:pair(id)}),B=sim.arsenal,e=target(sim,15,2);
  B.add({x:e.x,y:e.y},id+1);
  const t=B.units()[0];
  t.cd=0;
  // すでに置いた砲もその場で育つ。寿命を巻き戻さない。
  sim.s.trip.ranks[0]=rank;
  B.tick(.05,away);
  if(id===6)B.tick(.45,away);
  sim.s.t=T.mobileLife;B.expire();
  assert(!B.count());
  return 100-e.hp;
}
for(let i=0;i<GUN.length;i++){
  assert(Math.abs(gun(i,4)-gun(i,3)*2)<.04,GUN[i][0]);
}

function trap(id,rank,pilot=true){
  const sim=make({traps:pair(id)}),B=sim.arsenal,e=target(sim),other=target(sim,15.2);
  const t={x:e.x,y:e.y,kind:id,pilot};
  other.x+=id===3?4.6:id===1?3.25:1;
  sim.s.trip.ranks[2]=rank;
  B.trigger(t,e);
  const wild={x:t.x,y:t.y,wild:0,hp:100,face:0};
  B.trigger(t,wild);
  return {dmg:100-e.hp,second:100-other.hp,wild:100-wild.hp,other,cd:B.trapDelay(0)};
}
for(let i=0;i<TRAP.length;i++){
  const low=trap(i,2),mid=trap(i,3),high=trap(i,4);
  assert(trapSpecial[i]&&!low.second&&mid.second>0,TRAP[i][0]);
  assert(high.dmg===3*mid.dmg&&high.second===3*mid.second&&high.cd<mid.cd);
  assert(high.wild>mid.wild*2.8);
  const o=mid.other;
  if(!i)assert(o.p>15.2);
  if(i===2)assert(o.freeze>0);
  if(i===3)assert(o.slow>0);
}
assert.equal(trap(0,4,false).dmg,0,'オペレーターのばねには波及しない');
{
  const sim=make(),e=target(sim,15,2);
  sim.s.trip.ranks[2]=4;
  sim.arsenal.trigger({x:e.x,y:e.y,kind:0,pilot:true},e);
  assert.equal(e.p,15,'ボスはばねで持ち場からずれない');
  assert(e.hp<100);
}
function pet(id,rank){
  const sim=make({pets:pair(id)}),e=target(sim,15,id===3?2:0),other=target(sim,15.1);
  if(id===7)e.hp=45;
  const hp=e.hp;
  sim.s.trip.ranks[4]=rank;
  sim.arsenal.tick(.05,{kx:e.x,ky:e.y});
  return {dmg:hp-e.hp,other};
}
for(let i=1;i<PET.length;i++){
  const low=pet(i,2),mid=pet(i,3),high=pet(i,4);
  assert(buddySpecial[i]&&high.dmg>2*mid.dmg,PET[i][0]);
  if([1,3,7].includes(i))assert(mid.dmg>2*low.dmg);
  if(i===2)assert(!low.other.slow&&mid.other.slow>0);
  if(i===5)assert(mid.other.p>low.other.p);
  if([4,5,6].includes(i))assert(low.other.hp===100&&mid.other.hp<100);
}
for(const [rank,n] of [[2,3],[3,4],[4,6]]){
  const sim=make(),E=sim.economy;
  sim.s.trip.ranks[4]=rank;
  for(let i=0;i<4;i++)E.unload(i,3);
  assert.deepEqual(sim.s.res,[n,n,3,3]);
  E.deposit(0,3);
  assert.equal(sim.s.res[0],n+3,'工場の生産には上乗せしない');
}
console.log('LEVEL OK 8タレット・4罠・8バディ、Lv.4専用効果・Lv.5最大・再出撃・受信上限');
