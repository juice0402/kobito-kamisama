// 地形の成立と戦闘の成否を分ける。実画面は routeCheck.py。
import assert from 'node:assert/strict';
import {makeMap,walkable,TILE,firstLane} from '../game/mapgen.js';
import {firstRoads} from '../game/raids.js';
import {createSim} from '../game/sim.js';
import {TUNE as T} from '../game/data/tune.js';
import {basics} from '../game/materials.js';
import {distance as gap} from '../game/economy.js';
import {MOUSE,PIG} from '../game/data/farm.js';
import {nearestCamp} from '../game/fieldMarks.js';
function trip(map,lane,gun=0,setup={}){
 const order=map.nodes.slice(1,5).map(n=>n.biome);order.unshift(...order.splice(lane,1));
 return createSim(map,T,{order,guns:[gun,(gun+1)%8],...setup})
}

function line(m,a,b){
  const dx=b.x-a.x,dy=b.y-a.y,n=Math.ceil(gap(a,b)*10);
  for(let i=0;i<=n;i++)assert(walkable(m,Math.round(a.x+i*dx/n),Math.round(a.y+i*dy/n)));
  for(const o of m.blocks){
    if(o.x<Math.min(a.x,b.x)-3||o.x>Math.max(a.x,b.x)+3||o.y<Math.min(a.y,b.y)-3||o.y>Math.max(a.y,b.y)+3)continue;
    const f=Math.min(1,Math.max(0,((o.x-a.x)*dx+(o.y-a.y)*dy)/(dx*dx+dy*dy)));
    minGap=Math.min(minGap,Math.hypot(a.x+f*dx-o.x,a.y+f*dy-o.y)-o.r-.3);
  }
}
function tick(sim,o,buddy=false){
  sim.step(.05,{kx:o.x,ky:o.y,bx:o.x,by:o.y,tx:buddy?o.x:-99,ty:o.y});
  sim.s.ev.length=0;
}
function walk(sim,o,p,buddy=false){
  const n=Math.ceil(gap(o,p)/(.05*sim.trip.speed())),x=o.x,y=o.y;
  for(let i=1;i<=n;i++){
    o.x=x+(p.x-x)*i/n;o.y=y+(p.y-y)*i/n;
    tick(sim,o,buddy);
  }
}
function free(m,p){
  const u=m.tile[Math.round(p.y)*m.W+Math.round(p.x)];
  return (u===TILE.land||u===TILE.road)&&m.blocks.every(b=>gap(p,b)>b.r+.4);
}
// 出撃直後に立ち止まる、ネズミを追いかける、ほかの巣へ先回りする。
for(const lane of [0,1,2,3]){
  const m=makeMap(7),sim=trip(m,lane),{s,first:p}=sim,camps=s.farm.camps;
  const live=()=>camps.filter(c=>c.toys.length).map(c=>c.kind);
  const before=sim.farm.snap();
  assert.deepEqual(live(),[MOUSE]);
  assert.equal(camps[0].toys.filter(e=>e.scout).length,1);
  assert.equal(gap(camps[0].toys[0],p.lead),0);
  for(let i=1;i<=99;i++){
    tick(sim,m.spawn);
    assert.deepEqual(live(),i<30?[MOUSE]:[MOUSE,PIG]);
    assert.deepEqual(sim.farm.snap(),before);
    if(i>=30)assert.equal(gap(camps[1].toys[0],p.piglet),0);
  }
  tick(sim,m.spawn);
  assert(live().length>2&&live().length<camps.length);
  for(let i=0;i<40;i++)tick(sim,m.spawn);
  assert(camps.every(c=>c.cycle===1&&c.toys.length&&!c.back));
  assert.equal(s.run.coins,0);
  const fast=trip(m,lane);
  walk(fast,{...m.spawn},p.lead);
  assert(fast.s.t<1.5&&fast.s.farm.camps[1].toys.length===1);
  const early=trip(m,lane),other=early.s.farm.camps.find(c=>c.kind===6);
  tick(early,other);
  early.farm.action(other);
  assert(!other.toys.length&&!other.engaged&&!nearestCamp([other],other,null,early.s.t));
  for(let i=0;i<139;i++)tick(early,other);
  assert(other.engaged&&other.cycle===1);
}
let minGap=99,clears=0,valid=0,first=0;
const coverage=[0,0,0,0],short=[0,0,0,0],shots=[];
for(let seed=1;seed<=1000;seed++){
  const m=makeMap(seed);
  let shared;
  for(const p of m.tracks){
    assert(p,seed+' missing path');
    const {lane,side,mouse,lead,pig,piglet,walk:points,gate,second,trap,entry,index}=p;
    for(let i=1;i<points.length;i++)line(m,points[i-1],points[i]);
    assert(free(m,gate)&&free(m,trap)&&free(m,second)&&free(m,p.intercept),'places '+seed);
    assert(gap(second,trap)>=T.turretGap&&gap(second,m.nodes[0])>T.guardRadius);
    assert((lead.x-m.spawn.x)*side>0&&Math.abs(lead.x-m.spawn.x)<=4.81&&gap(lead,mouse)<T.wildLeash);
    assert(gap(mouse,piglet)<=5.25&&gap(mouse,pig)>=5&&gap(pig,piglet)<T.wildLeash);
    assert(gap(entry,p.vein)<T.mineReach&&gap(entry,m.nodes[5+index])<T.rigRange);
    const road=m.roads[lane].pts.filter(([x,y])=>gap({x,y},m.nodes[0])>=m.nodes[0].rad-.6);
    const d=Math.min(...road.map(([x,y])=>gap(gate,{x,y})));
    if(d<=T.gunStats[0][2])coverage[lane]++;
    if(d<=3.7)short[lane]++;
    const a=trip(m,lane,4,{farmPreview:true}),camps=a.s.farm.camps;
    assert.equal(a.first,p);
    assert.equal(camps.filter(c=>!c.cape).length,12);
    assert.equal(camps.filter(c=>c.cape).length,m.capes.length);
    assert.equal(gap(camps[0].toys[0],lead),0);
    assert.equal(gap(camps[1].toys[0],piglet),0);
    assert.equal(a.vein(entry.x,entry.y).node,index);
    for(let i=0;i<camps.length;i++){
      const c=camps[i];
      for(let j=0;j<i;j++)assert(gap(c,camps[j])>=5,'camp overlap '+seed);
      for(const e of c.toys)assert(walkable(m,Math.round(e.x),Math.round(e.y))&&
        c.blocks.every(b=>gap(b,e)>=b.r+.29)&&gap(c,e)<T.wildLeash);
    }
    const key=JSON.stringify(camps.slice(6).map(c=>[c.kind,c.x,c.y]));
    if(shared)assert.equal(shared,key);
    shared=key;
    valid++;
    if(seed>32)continue;
    // 実時間の移動、装填、射程、ヒット、報酬。バディを離し初号機の射撃だけで判定する。
    for(let gun=0;gun<8;gun++){
      const sim=trip(m,lane,gun),{s}=sim,hero={...m.spawn},den=s.farm.camps[0];
      tick(sim,hero);assert.equal(gap(den.toys[0],lead),0);
      walk(sim,hero,gate);
      assert.equal(sim.arsenal.drop(gate.x,gate.y),'');
      while(!den.back&&s.t<15)tick(sim,hero);
      assert.equal(s.run.coins,9,'farm '+[seed,lane,gun]);
      assert(den.back&&sim.economy.price(0)===7&&s.t<15);
      clears++;
      if(seed!==7||lane!==3)continue;
      walk(sim,hero,p.back);
      assert(sim.trip.grow(0)&&s.run.coins===2);
      // 最初のタレットはファーム用。敵が出てから同じ場所に戻って防衛用を置き直す。
      while(s.t<60){
        tick(sim,hero);
        if(s.t<34.99)assert.equal(s.wave,0);
        if(s.wave&&!first)first=s.t;
        if(s.wave&&!sim.arsenal.count()){
          assert(s.t<36);
          walk(sim,hero,gate);
          assert.equal(sim.arsenal.drop(gate.x,gate.y),'');
        }
        if(s.wave&&s.shots.some(v=>v.x===gate.x&&v.y===gate.y)){
          assert(s.enemies.some(e=>Math.abs(e.x-s.shots[0].ex)<.01)||s.run.earned>9);
          shots.push(+s.t.toFixed(2));break;
        }
      }
    }
  }
}
assert(minGap>.27&&valid===4000);
assert(coverage.every(n=>n===1000)&&short.every(n=>n>=950));
assert(first>=34.99&&first<35.1&&shots.length===8);
console.log('ROUTE geometry',valid,'clearance',minGap.toFixed(3),'range 4.9 / 3.7',coverage,short);
console.log('ROUTE mouse',clears,'depart',first.toFixed(2),'redeploy hits 7 SE',shots.join(' '));

// 最初に襲撃が来る道のがわの産地は ネジ（開幕の案内の先で ネジが届き、攻撃塔を置ける）。反対がわが つみき。
for(let seed=1;seed<=24;seed++){
  const map=makeMap(seed),lane=firstRoads(seed,map.nodes.filter(n=>n.kind==='boss').map(n=>n.biome),{})[0];
  assert.equal(lane,firstLane(seed));
  assert.deepEqual([map.nodes[5+lane%2].res,map.nodes[6-lane%2].res],['iron','wood']);
}
let latest=0,delivered=0;
for(const lane of [0,1,2,3])for(const beaver of [true,false])for(const god of [0,2]){
  const map=makeMap(7),sim=trip(map,lane,0,{pets:beaver?[0,1]:[1,3],god});
  const copy=trip(map,(lane+1)%4),{first:p,s}=sim,o={...map.spawn};
  const before=JSON.stringify(s.farm.camps);
  assert.equal(sim.trip.lane(),sim.enemyRoad+lane);
  assert.equal(JSON.stringify(s.farm.camps),before);
  const n=sim.resNodes[p.index],den=s.farm.camps[0],pig=s.farm.camps[1];
  // 最初のひと掘りは 基本資源2こ（攻撃塔1基ぶん。建築タイプは1こ安い）。工場（自動化）は 歯車で払うので、開幕では まだ建てられない。
  const cost=2;
  assert.deepEqual([sim.industry.cost(5),sim.industry.cost(0)],[[0,0,2,0],[0,god===2?1:2,0,0]]);
  assert.equal(sim.build(...sim.at(lane,9),6),'');
  assert(sim.canBuild(n.x,n.y,5));
  walk(sim,o,p.gate,true);
  assert.equal(sim.arsenal.drop(p.gate.x,p.gate.y),'');
  while(!den.back&&s.t<15)tick(sim,o,true);
  assert(den.back);
  walk(sim,o,p.mouse,true);
  assert.equal(gap(pig.toys[0],p.piglet),0,'群れに着く前に貯金箱が遠ざかった');
  walk(sim,o,p.second,true);
  assert.equal(sim.arsenal.drop(p.second.x,p.second.y),'');
  walk(sim,o,p.trap,true);
  if(!pig.back){
    const toy=pig.toys[0];
    assert(gap(toy,p.entry)<gap(p.piglet,p.entry)&&gap(toy,pig)<T.wildLeash);
  }
  if(!pig.back)assert.equal(sim.arsenal.trap(1,p.trap.x,p.trap.y),'');
  walk(sim,o,p.entry,true);
  const v=sim.vein(o.x,o.y);
  for(let i=0;i<160&&v.hits<T.mineHits*cost;i++){
    sim.mine(o.x,o.y);tick(sim,o,true);
    if(v.hits===1){
      assert.equal(s.first.found,1<<p.index);
      assert(sim.canBuild(n.x,n.y,5)&&!basics(s.res));
      assert(copy.load(sim.snap())&&copy.first.lane===lane&&!copy.s.enemies.length);
      assert.deepEqual(copy.s.first,s.first);
    }
  }
  assert(v.hits>=T.mineHits*cost&&s.t<T.firstWave);
  latest=Math.max(latest,s.t);
  if(!beaver)assert(basics(s.run.pouch)>=cost);
  walk(sim,o,p.trap,true);walk(sim,o,p.second,true);walk(sim,o,p.mouse,true);walk(sim,o,p.gate,true);
  walk(sim,o,map.spawn,true);
  while(basics(s.res)<cost&&s.t<34.9)tick(sim,o,true);
  delivered=Math.max(delivered,s.t);
  assert(s.t<T.firstWave&&sim.trip.grow(0));
  const snap=sim.snap();
  assert(copy.load(snap)&&copy.load(snap)&&copy.canBuild(n.x,n.y,5));
  assert.deepEqual(copy.s.res,s.res);
  assert(!copy.load({...snap,j:16})&&!copy.load({...snap,j:-1}));
  // ここからは 工場のしくみ：歯車と もう片方の基本資源が届いたことにして建てる
  sim.industry.cost(5).forEach((v,i)=>{s.res[i]=Math.max(s.res[i],v);});
  assert.equal(sim.build(n.x,n.y,5),'');
  assert.equal(sim.build(n.x,n.y,5),'rigExists');
  assert(copy.load(sim.snap())&&copy.s.trip.rigs.length===1);
  const fuel=s.run.stock[p.index];
  while(s.t<42)tick(sim,o,true);
  assert(s.run.stock[p.index]<fuel&&s.wave>0);
}
console.log('ROUTE 16 trips, last harvest / delivery + return',latest.toFixed(2),delivered.toFixed(2));
{
  // 寄り道を無視しても開幕は進む。相棒が先に入口に建てても、群れを狙える。
  const map=makeMap(7),sim=trip(map,3),p=sim.first;
  assert(!sim.build(p.gate.x,p.gate.y,6));
  assert(!sim.arsenal.drop(p.mouse.x,p.mouse.y));
  for(let i=0;i<160;i++)tick(sim,p.mouse,true);
  assert(sim.s.farm.camps[0].back);
  const idle=trip(map,3);
  for(let i=0;i<760;i++)tick(idle,map.spawn);
  assert(idle.s.wave===1&&idle.s.enemies.length&&idle.s.run.coins===0&&!idle.s.first.found);
  assert(!trip(map,3,0,{drill:3}).first);
}
console.log('ROUTE OK');
