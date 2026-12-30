// タネを変えて全24順と、同じ初期配置でも襲撃方向が変わることを実際の出撃で点検する。
import assert from 'node:assert/strict';
import {makeMap} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {TUNE as T} from '../game/data/tune.js';

const corners=new Set(),first=new Set(),patterns=new Map();
const ctx={kx:0,ky:0,bx:0,by:0};
let raids=0,pairs=0;
for(let seed=1;seed<=256;seed++){
  const map=makeMap(seed),sim=createSim(map,T),{s,waves,enemyRoad,raids:R}=sim;
  assert.equal(new Set(s.trip.route).size,4);
  corners.add(s.trip.route.join());
  first.add(s.first.lane);
  assert.equal(R.road(waves[0]),enemyRoad+s.first.lane);
  const directions=waves.map(w=>R.mask(w));
  const key=s.trip.route.join();
  if(!patterns.has(key))patterns.set(key,new Set());
  patterns.get(key).add(directions.join());
  assert(new Set(directions.slice(0,3)).size>1);
  for(const [index,w] of waves.entries()){
    const roads=new Set(w.units.map((_,i)=>R.road(w,i)-enemyRoad));
    for(const i of roads)assert(s.trip.route.includes(i));
    assert(!w.units.includes(2));
    assert.equal(roads.size,w.flank==null?1:2);
    if(!w.area||w.units.includes(5)&&w.units.includes(1))assert.equal(roads.size,1);
    if(roads.size===2)assert(waves[index-1].flank==null&&w.at>=T.pressureAt[0]);
  }
  for(const post of sim.posts.posts)assert(!sim.arsenal.canTrap(1,post.x,post.y),'罠の置き場 '+seed+' '+post.r);
  if(seed>24)continue;
  const copy=createSim(map,T);
  // 暴走特急は出現した瞬間の味方も倒す。出発時点で数え、衝突後の生存数と区別する。
  const departures=[],attach=sim.captains.attach;
  sim.captains.attach=e=>{departures.push(e);return attach(e);};
  assert.deepEqual(copy.s.trip.route,s.trip.route);
  for(const w of waves.slice(0,18)){
    s.t=w.at-T.raidLead-.08;
    s.left=T.raidLead+.08;
    assert.equal(R.warning(),0);
    sim.step(.1,ctx);
    const notice=R.warning();
    assert(notice&&copy.load(sim.snap()));
    assert.equal(copy.raids.warning(),notice);
    const start=s.wave;
    s.left=.04;
    let actual=0,count=0;
    for(let n=0;n<600;n++){
      departures.length=0;
      sim.step(.05,ctx);
      for(const e of departures)if(!e.child){
        assert.equal(e.kind,w.units[count]);
        assert.notEqual(e.kind,2);
        actual|=1<<(e.r-enemyRoad);
        count++;
      }
      if(!n){
        assert.equal(s.wave,start+1);
        assert(copy.load(sim.snap()));
        assert.equal(copy.raids.trails(),notice);
      }
      if(!s.queue)break;
    }
    assert.equal(actual,notice);
    assert.equal(count,w.units.length);
    if(w.flank!=null){
      pairs++;
      const m=sim.snap();
      assert(copy.load(m)&&copy.load(m));
      assert.equal(copy.raids.trails(),actual);
      assert(copy.s.enemies.every(e=>e.cap));
      assert.equal(copy.s.run.fronts,s.run.fronts);
    }
    raids++;
    s.enemies.length=0;sim.economy.danger();s.ev.length=0;
  }
  assert.equal(s.phase,0);
  assert.equal(s.cores,0);
}
assert.equal(first.size,4);
assert.equal(corners.size,24);
assert(pairs>0&&pairs<raids/2);
assert([...patterns.values()].some(p=>p.size>1));

{
  const map=makeMap(7),sim=createSim(map,T),guest=createSim(map,T);
  const {s,raids:R,enemyRoad}=sim;
  // 先頭が違う区間にいる2本。後続の兵の位置・頭数や召喚を写しに含めない。
  function soldier(i,p){
    const r=enemyRoad+i,[x,y]=sim.at(r,p);
    return {id:s.id++,r,x,y,p,kind:0,hp:3,max:3,freeze:0};
  }
  s.enemies=[soldier(0,6),soldier(2,27)];
  sim.economy.danger();
  const snap=sim.snap();
  s.enemies.push(soldier(0,13),soldier(2,32));
  sim.economy.danger();
  assert.deepEqual(sim.snap(),snap);
  assert(guest.load(snap));
  assert.deepEqual([0,1,2,3].map(guest.raids.sector),[1,0,3,0]);
  assert.equal(guest.s.enemies.length,0);
  for(const d of [null,undefined,-1,.5,4096,0,256+snap.d]){
    const before=guest.snap();
    assert(!guest.load({...snap,d,a:[snap.a[0]+1,...snap.a.slice(1)]}));
    assert.deepEqual(guest.snap(),before);
  }
  // 前の隊が残っていても予告どおり別の道から襲撃する。
  s.wave=1;s.left=.01;
  const mask=R.warning();
  assert(mask);
  sim.step(.05,ctx);
  assert.equal(s.wave,2);
  assert.equal(s.run.gates,mask);
  assert.equal(s.enemies.length,5);
  assert(guest.load(sim.snap()));
}
console.log('RAID OK',corners.size,'lane permutations',raids,'raids',pairs,'two-way');
