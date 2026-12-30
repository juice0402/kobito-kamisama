// タネを変えて全24順と、同じボス順でも襲撃方向が変わることを実際の出撃で点検する。
import assert from 'node:assert/strict';
import {makeMap} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {TUNE as T} from '../game/data/tune.js';

const orders=new Set(),corners=new Set(),forms=new Set(),patterns=new Map();
const ctx={kx:0,ky:0,bx:0,by:0};
let raids=0,pairs=0;
for(let seed=1;seed<=256;seed++){
  const map=makeMap(seed),sim=createSim(map,T),{s,waves,regions,enemyRoad,raids:R}=sim;
  const order=s.trip.route.map(i=>regions[i]),key=order.join();
  assert.equal(new Set(order).size,4);
  corners.add(s.trip.route.join());
  assert.equal(s.first.lane,s.trip.route[0]);
  assert.equal(R.road(waves[0]),enemyRoad+s.first.lane);
  const split=waves.filter(w=>w.flank!=null);
  assert(split.length===2||split.length===3);
  forms.add(split.length);
  assert.deepEqual([...new Set(split.map(w=>w.area))],[1,2]);
  const directions=waves.map(w=>R.mask(w));
  if(!patterns.has(key))patterns.set(key,new Set());
  patterns.get(key).add(directions.join());
  assert(new Set(directions.slice(0,waves.findIndex(w=>w.boss))).size>1);
  for(const w of waves){
    const roads=new Set(w.units.map((_,i)=>R.road(w,i)-enemyRoad));
    for(const i of roads)assert(s.trip.route.slice(w.area).includes(i));
    assert.equal(roads.size,w.flank==null?1:2);
    if(w.boss||!w.area||w.area===3||w.units.includes(5)&&w.units.includes(1))assert.equal(roads.size,1);
    if(w.boss)assert.equal(regions[R.road(w)-enemyRoad],order[w.area]);
  }
  if(orders.has(key))continue;
  orders.add(key);
  const copy=createSim(map,T);
  assert.deepEqual(copy.s.trip.route,s.trip.route);
  const bosses=[];
  for(const w of waves){
    // 予告の境界をまたぎ、実際に全員を出してから撃破。戦力・時間の点検は runBalance。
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
      const next=s.id;
      sim.step(.05,ctx);
      for(const e of s.enemies)if(e.id>=next&&!e.child){
        assert(!sim.trip.cleared(e.r-enemyRoad));
        actual|=1<<(e.r-enemyRoad);
        count++;
        if(e.kind===2){
          assert.equal(e.max,T.bossHp+bosses.length*T.bossGrowth);
          bosses.push(regions[e.r-enemyRoad]);
        }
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
      const guest=createSim(map,T),m=sim.snap();
      assert(guest.load(m)&&guest.load(m));
      assert.equal(guest.raids.trails(),actual);
      assert(guest.s.enemies.every(e=>e.cap||e.kind===2));
      assert.equal(guest.s.run.fronts,s.run.fronts);
    }
    raids++;
    for(const e of s.enemies)e.hp=0;
    sim.step(.05,ctx);
    if(s.enemies.length){
      assert(s.enemies.every(e=>e.child));
      for(const e of s.enemies)e.hp=0;
      sim.step(.05,ctx);
    }
    assert.equal(s.run.fronts,0);
    s.ev.length=0;
  }
  assert.deepEqual(bosses,order);
  assert.equal(s.phase,2);
  assert.equal(s.cores,4);
  assert.equal(R.trails(),0);
}
assert.equal(orders.size,24);
assert.equal(corners.size,24);
assert.equal(forms.size,2);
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
  // 足止め中に違う道の出撃が割り込まない。解決後は予告の時間を確保。
  s.wave=1;s.left=.01;
  sim.step(.05,ctx);
  assert.equal(s.wave,1);
  assert.equal(R.warning(),0);
  s.enemies.forEach(e=>e.hp=0);
  sim.step(.05,ctx);
  assert.equal(s.left,T.raidLead);
  assert.equal(R.warning(),R.mask(sim.waves[1]));
}
console.log('RAID OK',orders.size,'boss orders',corners.size,'corner orders',raids,'raids',pairs,'two-way');
