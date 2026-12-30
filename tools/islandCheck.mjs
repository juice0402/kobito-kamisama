// 同じ島で同じ扉が開くこと、ふたを閉めた箱からは出ないことを両視点で比べる。
import assert from 'node:assert/strict';
import {makeMap,walkable} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {TUNE as T} from '../game/data/tune.js';

const counts=[0,0,0],cuts=new Set(),gap=new Set();
let opened=0,bridges=0;
for(let seed=1;seed<=64;seed++){
  const map=makeMap(seed),other=makeMap(seed);
  assert.deepEqual(map.ports,other.ports);assert.deepEqual(map.coves,other.coves);
  assert.deepEqual(map.tile,other.tile);
  for(const p of map.coves){
    for(let y=p.y-2;y<=p.y+2;y++)assert(walkable(map,p.x,y));
    assert(!walkable(map,p.x-2,p.y)&&!walkable(map,p.x+2,p.y));
    assert(!map.blocks.some(o=>Math.abs(o.x-p.x)<1.6&&Math.abs(o.y-p.y)<2.6));
    bridges++;
  }
  cuts.add(map.coves.map(p=>p.x+'-'+p.y).join());
  const sim=createSim(map,T),copy=createSim(other,T),{s,raids:R,waves}=sim;
  const point={kx:map.cx,ky:map.cy,bx:map.cx,by:map.cy};
  assert.equal(R.port(waves[0],s.first.lane),undefined);
  for(const w of waves.slice(1)){
    gap.add(w.gap);
    if(!w.special){
      const door=R.port(w,R.road(w)-sim.enemyRoad);
      counts[door?.slot||0]++;
    }
  }
  for(const p of map.ports){
    assert(walkable(map,p.x,p.y));
    assert(!map.blocks.some(o=>Math.hypot(p.x-o.x,p.y-o.y)<2.3));
    const mirror=other.ports.find(o=>o.i===p.i&&o.slot===p.slot);
    const j=waves.findIndex(w=>R.road(w)===p.i+sim.enemyRoad&&R.port(w,p.i)===p);
    if(j<0)continue;
    const w=waves[j];
    s.wave=j;s.left=T.raidLead*.5;s.queue=0;s.enemies.length=0;
    sim.events.prepare();sim.economy.danger();
    assert(R.opening(p)>0&&R.opening(p)<1);
    assert(copy.load(sim.snap()));
    assert.equal(copy.raids.opening(mirror),R.opening(p));
    s.left=0;sim.step(.05,point);
    const e=s.enemies[0];
    assert(e.field&&Math.hypot(e.x-p.x,e.y-p.y)<2);
    assert.equal(R.opening(p),1);
    assert(copy.load(sim.snap()));assert.equal(copy.raids.opening(mirror),1);
    assert(copy.s.enemies.every(o=>o.cap));
    assert.equal(w.units.length-1,s.queue);
    opened++;
  }
}
assert(counts.every(n=>n>100)&&cuts.size>50&&gap.size>500&&opened>200&&bridges>100);
console.log('ISLAND OK',bridges,'橋',opened,'扉、通常の先発（正面・浜・内陸）',counts);
