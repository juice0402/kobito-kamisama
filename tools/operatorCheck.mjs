// 操作盤で作った候補を通常の建築判定に通し、写しからも同じ指揮砲を選べること。
import assert from 'node:assert/strict';
import {makeMap} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {TUNE as T} from '../game/data/tune.js';
import {front,defend,assist,production,leadGun,lines,covers,linkReach} from '../game/dispatch.js';
import {practicePilot,trainingKit} from '../game/practicePilot.js';
import {T as Three} from '../engine/core.js';
import {createKobito} from '../game/kobito.js';
import {defaultBuild} from '../game/data/builds.js';
import {screws,gears} from '../game/materials.js';

const map=makeMap(7),make=()=>createSim(map,T);
const build=(sim,q)=>assert.equal(sim.build(q.x,q.y,q.id),'');
const pos=o=>[o.x,o.y];
{
  const host=make(),copy=make(),s=host.s;
  assert.equal(front(host),s.first.lane);
  const guard=defend(host),help=assist(host,true);
  assert.ok(guard&&help);
  // 単体の敵を追加しても、進軍区間と見えている模型が変わらない限り候補は不変。
  s.enemies.push({kind:0,x:guard.x,y:guard.y,hp:1});
  assert.deepEqual(defend(host),guard);assert.deepEqual(assist(host,true),help);
  assert.equal(assist(host),undefined);s.enemies.length=0;
  for(let i=0;i<4;i++){
    const q=defend(host);
    build(host,q);
    assert.deepEqual(pos(leadGun(s)),pos(q));
  }
  assert.equal(s.turrets.length,T.blockMax);
  assert.ok(!s.turrets.some(t=>t.x===guard.x&&t.y===guard.y));
  assert.equal(screws(s.res),0);
  const mine=make();
  mine.s.run.stock[0]=0;
  assert.equal(production(mine).node,1);
  const f=production(host);
  assert.ok(host.build(f.x,f.y,f.id));
  assert.equal(s.trip.rigs.length,0);
  s.res[0]=80;s.res[2]=2;
  for(const id of [5,5,13,13,...Array(8).fill(1)]){
    const q=production(host),n=screws(s.res),g=gears(s.res);
    assert.equal(q.id,id);
    build(host,q);
    assert.equal(screws(s.res),n-screws(q.price));
    assert.equal(gears(s.res),g-gears(q.price));
    assert.ok(copy.load(host.snap()));
    assert.deepEqual(pos(leadGun(copy.s)),pos(leadGun(s)));
    assert.equal(lines(copy.s),lines(s));
    assert.deepEqual(production(copy),production(host));
  }
  assert.equal(lines(s),2);
  assert.deepEqual(s.trip.rigs.map(o=>o.level),[5,5]);
  assert.equal(production(host),undefined);
  assert.equal(gears(s.res),0);
  s.enemies.push({kind:2,...host.posts.posts[s.first.lane],hp:700});
  const q=assist(host);build(host,q);
  assert.ok(covers(leadGun(s),s.enemies[0],linkReach(lines(s))));
  assert.deepEqual(pos(leadGun(s)),pos(q));
}

// 1発を比べる。ほかの砲を装填中にし、バディを射程外に置く。
function shot({t=0,gun=0,kind=0,lead=0,n=0,opening=0,drill=false}={}){
  const sim=createSim(map,T,{drill:drill?3:0}),{s,arsenal:B}=sim;
  const r=sim.enemyRoad,[x,y]=sim.at(r,14);
  s.t=t;s.trip.opening=opening;
  if(lead)B.add({x:x-lead,y},-1);
  for(let node=0;node<n;node++){s.trip.rigs.push({node,level:1});s.run.belts.push(node);}
  B.add({x,y},gun);
  s.turrets.at(-1).cd=0;
  const e={x:x+1,y,r,p:14,kind,freeze:0,hp:100,max:100,id:1};
  s.enemies.push(e);
  B.tick(.01,{kx:0,ky:0,bx:0,by:0,tx:0,ty:0});
  return Math.round((100-e.hp)*100);
}
const late={t:T.armorFull};
assert.equal(shot(),100);
assert.equal(shot({...late,drill:true}),100);
assert.equal(shot(late),38);
assert.equal(shot({...late,lead:2}),144);
assert.equal(shot({...late,lead:7}),38);
assert.equal(shot({...late,lead:7,n:1}),156);
assert.equal(shot({...late,lead:7,n:2}),168);
assert.equal(shot({...late,gun:1}),shot({gun:1}));
const boss={...late,gun:1,kind:2};
for(const opening of [0,1]){
  const base=shot({...boss,opening});
  assert.equal(shot({...boss,opening,lead:6}),base);
  assert.ok(Math.abs(shot({...boss,opening,lead:2})-base*(opening?1.44:1.22))<=1);
}

// 地上の相棒は実際に歩いて採取し、ビーバーに運ばせ、コインで強化する。
{
  const kit=trainingKit({...defaultBuild(),hero:5,god:3,bless:2,pets:[2,6,7]});
  assert.deepEqual([kit.hero,kit.god,kit.bless,kit.pets],[0,3,2,[0,1]]);
  const sim=createSim(map,T,kit),{s}=sim;
  const k=createKobito(new Three.Scene(),()=>map,()=>({toWorld:(x,y)=>[x,y]}),true);
  k.reset();k.equip(s.run.pets);
  const step=practicePilot(sim,map,k);
  let first=0;
  for(let i=0;i<1500&&!s.phase;i++){
    const [v,m]=k.mates,b=s.bv;
    sim.mine(k.x,k.y,k.walking);
    sim.step(.05,{kx:k.x,ky:k.y,bx:v.x,by:v.y,tx:m.x,ty:m.y,moving:k.moving>.02,mates:k.mates});
    v.busy=b.st>0;if(v.busy){v.x=b.x;v.y=b.y;v.face=b.f;}
    step(.05);s.ev.length=0;
    if(!first&&screws(s.res))first=s.t;
  }
  assert.ok(first>0&&first<T.firstWave);
  assert.ok(s.trip.ranks[0]>0&&s.run.earned>0);
}
console.log('指揮砲・工場2系統・援護・非公開の兵・等速の相棒 OK');
