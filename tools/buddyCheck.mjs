// 新しい仕事は全自動。仲間の枠を入れ替えても、戦闘・採取・運搬で役割が混ざらない。
import assert from 'node:assert/strict';
import {makeMap} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {TUNE as T} from '../game/data/tune.js';
import {buddySpecial,buddyUltra} from '../game/growth.js';
import {mount} from '../game/buddies.js';

const map=makeMap(7);
const make=(id,n=4,traps=[1,0])=>{
  const sim=createSim(map,T,{pets:[0,id],traps});
  sim.s.trip.ranks[5]=n;
  return sim;
};
function add(sim,p=14,r=sim.enemyRoad){
  const [x,y]=sim.at(r,p),e={x,y,r,p,kind:0,freeze:0,hp:1000,max:1000,id:sim.s.id++};
  sim.s.enemies.push(e);
  return e;
}
const ctx=e=>({kx:e.x,ky:e.y,tx:-100,ty:-100});
for(let id=0;id<8;id++)assert(buddySpecial[id]&&buddyUltra[id]);
{
  const sim=make(7),{s,arsenal:B}=sim,e=add(sim);
  const [x,y]=sim.at(0,16);
  assert.equal(B.drop(x,y,0),'');
  const first=mount(s);
  B.add({x:x-1,y},0);
  assert.equal(mount(s),first);
  assert.equal(B.drop(e.x,e.y,0),'');
  const second=mount(s);
  assert(first!==second);
  s.turrets[0].broken=s.turrets[1].broken=10;
  const shots=[];
  for(let i=0;i<3;i++){
    second.cd=0;const before=e.hp;
    B.tick(.05,ctx(e));shots.push(before-e.hp);
    assert(Math.abs(second.cd-T.gunStats[0][1]/2.15)<.001);
  }
  assert(Math.abs(shots[2]-shots[0]*2)<.02&&shots[1]===shots[0]);
  assert.equal(first.expires,T.mobileLife);
  second.expires=0;B.expire();
  assert.equal(mount(s),first);
}
{
  const sim=createSim(map,T,{pets:[2,3]}),{s,arsenal:B,economy:E}=sim;
  s.trip.ranks[5]=4;
  assert(B.drop(sim.home.x,sim.home.y));
  assert.equal(sim.buddies.speed(),0);
  assert.equal(B.drop(...sim.at(0,14)),'');
  assert.equal(sim.buddies.speed(),.5);
  assert.equal(sim.gadgets.mine(sim.home,false),4/3);
  assert.equal(sim.gadgets.mine(sim.home,true),1);
  s.t=1;B.tick(1,ctx(sim.home));
  assert.equal(B.drop(...sim.at(0,16)),'');
  assert.equal(s.aides.runEnd,2.5);
  assert.equal(B.trap(1,...sim.at(0,18)),'');
  assert.equal(s.aides.runEnd,6);
  assert.equal(E.capacity(),3);
  s.piles[0]=4;
  E.tick(.05,ctx(sim.resNodes[0]));
  assert.equal(s.run.pouch.reduce((a,b)=>a+b),3);
  assert.equal(s.piles[0],1);
  assert.deepEqual(s.deposits,[0,0]);
  E.tick(.05,ctx(sim.home));assert.equal(s.deposits[0]+s.deposits[1],3);
  s.t=6;assert.equal(sim.buddies.speed(),0);
}
{
  const sim=make(2),{s}=sim,first=add(sim,6),other=add(sim,9,1);
  const near=add(sim,6.25),dig=add(sim,4);dig.dig=1;
  sim.arsenal.tick(.05,ctx(first));
  assert.equal(s.aides.scout.e,first);
  assert(first.slow&&near.slow&&!dig.slow&&!other.slow);
  s.t=1.25;sim.arsenal.tick(.05,ctx(first));assert.equal(s.aides.scout.e,other);
  assert.equal(sim.snap().e.length,0);
}
for(const n of [2,3,4]){
  const sim=make(4,n),{s}=sim,e=add(sim),near=add(sim);
  near.x+=3;
  sim.arsenal.tick(.05,ctx(e));assert.equal(s.aides.honey.e,e);
  sim.buddies.touch(e,1);
  assert.equal(sim.snap().gt[5],0);
  sim.buddies.touch(e,8);
  if(n===2){assert(s.aides.honey);sim.buddies.touch(e,1);}
  assert(!s.aides.honey);
  assert.equal(1000-e.hp,[5,6,12][n-2]);
  assert.equal(1000-near.hp,n===4?12:0);
  sim.arsenal.tick(.05,ctx(e));assert(!s.aides.honey);
}
{
  const sim=make(5),{s}=sim;
  const soldiers=Array.from({length:6},()=>add(sim,13)),boss=add(sim,13);
  boss.kind=2;
  const [x,y]=sim.at(0,14);
  assert.equal(sim.arsenal.trap(0,x,y),'');
  const old=boss.y;
  sim.buddies.start(.05,ctx({x,y}),s.enemies);
  assert.equal(soldiers.filter(e=>e.y<old&&e.slow).length,5);
  assert.equal(boss.y,old);
}
{
  const sim=make(6),e=add(sim),{s}=sim;
  assert.equal(sim.arsenal.trap(0,e.x,e.y),'');
  sim.arsenal.tick(.05,ctx(e));
  assert.equal(e.hp,1000-T.trapDmg-6);
  const late=add(sim);late.x+=3;
  s.t=.71;sim.arsenal.tick(.05,ctx(e));
  assert.equal(1000-late.hp,6);
  assert.equal(e.hp,1000-T.trapDmg-12);
  assert.equal(s.traps.length,1);
}
{
  const sim=make(1),e=add(sim),line=add(sim);
  line.x++;
  sim.arsenal.tick(.05,{kx:e.x,ky:e.y,tx:e.x-1,ty:e.y});
  assert(Math.abs(1000-e.hp-12*T.petAtk)<.02);
  assert(line.hp<1000);
}
console.log('バディ8匹の役割・超強化 OK');
// 全2匹・調教師の全3匹を逆順に並べ、各段階を買って復元。調教師の3枠目も含む。
let sets=0;
for(let i=0;i<8;i++)for(let j=i+1;j<8;j++)for(let k=j;k<8;k++){
  const pets=k===j?[j,i]:[k,j,i],kit={hero:k===j?0:5,pets};
  const sim=createSim(map,T,kit),copy=createSim(map,T);
  const {s}=sim;
  s.run.earned=s.run.coins=pets.length*105;
  for(let n=0;n<=4;n++){
    for(let l=0;l<pets.length;l++){
      if(n)assert(sim.trip.grow(4+l));
      assert.equal(s.trip.ranks[4+l],n);
    }
    assert(copy.load(sim.snap()));
    assert.deepEqual(copy.s.run.pets,pets);
    assert.deepEqual(copy.s.trip.ranks,s.trip.ranks);
    assert.equal(sim.economy.capacity(),T.carry+(pets.includes(0)?T.buddyCarry+n:0));
  }
  assert.equal(s.run.coins,0);sets++;
}
assert.equal(sets,84);
{
  const sim=make(6,4,[0,1]),{s}=sim,e=add(sim);
  assert.equal(sim.arsenal.trap(0,e.x,e.y),'');
  sim.arsenal.tick(.05,ctx(e));
  assert(e.p>14&&e.hp===994,'ばねで飛んだ相手にも針が命中');
  assert.equal(s.run.trapCd[0],T.trapWait/2);
}
console.log('2匹28組・調教師56組の購入と復元 OK');
{
  const sim=make(4),copy=make(1),leader=add(sim);
  leader.kind=4;sim.captains.attach(leader);
  sim.arsenal.tick(.05,ctx(leader));
  sim.buddies.touch(leader,1);
  const packet=sim.snap();
  assert(copy.load(packet));
  assert.equal(copy.s.aides.honey.e,copy.s.enemies[0]);
  assert.equal(copy.s.aides.honey.count,1);
  assert.deepEqual(copy.snap().gt,packet.gt);
  packet.gt[5]=4;assert(!copy.load(packet),'存在しない中隊長の蜜を拒否');
}
