// 本番の地形・当たり判定・既存操作を使用。1枚の地図を同時に参照しても変更が漏れない。
import assert from 'node:assert/strict';
import {makeMap} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {TUNE as T} from '../game/data/tune.js';
import {RABBIT,RED,CRAB} from '../game/data/farm.js';
import {gap} from '../game/royalPath.js';
const map=makeMap(7),fresh=()=>createSim(map,T);
function soldier(sim,p,kind=0){
  const {s}=sim;
  const e={id:s.id++,kind,r:sim.enemyRoad,freeze:0,hp:38,max:38,...p};
  sim.captains.attach(e);sim.roam.leave(e);s.enemies.push(e);
  return e;
}
{
  const a=fresh(),b=fresh(),{life:L}=a;
  const untouched=b.snap();
  assert.equal(map.ridges.length,12);
  const row=map.ridges[0],p=map.ridges[1];
  assert(!a.duel.nav().free(p));
  L.crash([{...row,r:.1}]);
  assert.equal(L.fans[0],p);assert.equal(L.fans.length,1);
  assert(a.duel.nav().free(p));assert(!b.duel.nav().free(p));
  assert.equal(L.initial.length-L.blocks.length,3);
  const tree=map.natural[0];
  L.crash([{...tree,r:.1}]);
  assert(L.gone(tree.chip)&&!L.blocks.includes(tree)&&map.blocks.includes(tree));
  assert(b.load(a.snap())&&b.duel.nav().free(p));
  assert.equal(b.life.fans[0],p);
  L.tick(.05,p);assert.equal(L.fans.length,0);assert.equal(a.s.run.wind,T.miracleTime);
  assert(b.load(a.snap())&&!b.life.fans.length);
  a.s.run.wind=0;L.crash([{...p,r:.1}]);L.tick(.05,p);assert(!a.s.run.wind);
  const original=b.snap();
  for(const change of [g=>g.pop(),g=>g[0]=-1,g=>g[0]=2**30,g=>g[g.length-5]=15,
    g=>g[Math.floor(row.chip/30)]^=1<<row.chip%30,g=>g[g.length-2]=1]){
    const snap=a.snap();change(snap.lf);assert(!b.load(snap));assert.deepEqual(b.snap(),original);
  }
  assert(b.load(untouched)&&!b.duel.nav().free(p));
  const drill=createSim(map,T,{drill:3});drill.life.crash([{...tree,r:100}]);
  assert.equal(drill.life.blocks,map.blocks);
}
for(const how of ['tap','contact','late','defeat','timeout']){
  const sim=fresh(),copy=fresh(),{s,life:{surge:B}}=sim,n=sim.resNodes[0];
  s.res.fill(50);assert.equal(sim.build(n.x,n.y,5),'');s.run.stock[0]=0;
  const p=sim.roam.mark({x:n.x+1.6,y:n.y}),e=soldier(sim,p,13),o=soldier(sim,p);
  s.t=155;sim.economy.danger();B.tick();assert.equal(B.mode,1);
  assert.equal(B.target(e),n);
  B.tick();assert.equal(B.mode,2);assert(B.lock(e));
  const sync=()=>{
    const m=sim.snap();assert(copy.load(m),'中隊長の復元 '+how+' '+m.lf);
    assert.deepEqual(copy.life.pack(),sim.life.pack());
  };
  sync();
  for(const [i,z] of [[-1,999999],[-2,0+2],[-3,4],[-4,77777]]){
    const m=sim.snap();m.lf[m.lf.length+i]=z;
    assert(!copy.load(m));assert.equal(copy.life.surge.mode,2);
  }
  if(how==='late'||how==='timeout'){
    s.t=B.end;B.tick();assert.equal(B.mode,3);assert(B.jammed(0)&&B.pace(o)>1);
    const left=s.trip.rigs[0].left;sim.industry.tick(.1);assert.equal(s.trip.rigs[0].left,left);
    sync();
  }
  if(how==='contact')sim.captains.tick(.01,{kx:e.x,ky:e.y,moving:true});
  else if(how==='defeat')e.hp=0;
  else if(how==='timeout'){s.t=B.end;B.tick();}
  else assert(sim.captains.tap(e.x,e.y,e.id));
  B.finish();
  assert.equal(B.mode,0);assert(!B.jammed(0));assert.equal(B.pace(o),1);
  if(how!=='timeout')assert(o.freeze>0);
  assert.equal(s.run.stock[0],how==='late'||how==='timeout'?0:4);
}
{
  const sim=fresh(),{s,life}=sim;
  s.t=157;const p=sim.roam.mark({x:sim.home.x+17,y:sim.home.y});
  soldier(sim,p,13);soldier(sim,p);soldier(sim,p);
  life.surge.tick();assert.equal(life.surge.mode,2);assert(!life.surge.site);
  s.enemies=[];life.finish();assert(!life.surge.id);
}
{
  const sim=fresh(),{s,life}=sim;
  s.t=50;sim.farm.tick(0);
  const c=s.farm.camps.find(o=>[CRAB,RED].includes(o.kind)&&gap(o,sim.home)>13);
  const toy=c.toys[0],e=soldier(sim,{x:toy.x,y:toy.y});
  life.tick(.05,sim.home);
  assert(e.freeze&&e.hp<e.max&&c.awake>s.t&&toy.fright>s.t);
  const boss={kind:2,hp:1,x:c.x,y:c.y,freeze:0};
  s.enemies=[boss];s.t+=5;life.tick(.05,sim.home);assert.equal(toy.flee,boss);
}
for(let seed=1;seed<=12;seed++){
  const m=makeMap(seed),sim=createSim(m,T),{s,life:{scout:w}}=sim;
  s.t=T.roverFirst;w.tick(.05,sim.home);
  const e=w.camp.toys[0];assert(e&&w.camp.prints.length);
  if(seed%2){
    for(let j=0;j<1200&&w.camp.toys.length;j++){
      s.t+=.05;w.tick(.05,e);
      assert(sim.duel.nav().free(e));
    }
    assert(!w.camp.toys.length&&gap(e,m.capes[w.region])<1);
  }else{
    w.tick(.05,e);assert(sim.farm.targets.includes(e));
    const money=s.run.coins,gear=s.res[2+w.region%2];
    e.hp=0;w.finish();w.finish();
    assert.equal(s.run.coins,money+T.wildCoins[RABBIT]);assert.equal(s.res[2+w.region%2],gear+1);
    assert.equal(s.farm.until[RABBIT-RED],s.t+T.buffTime);
  }
}
console.log('FIELD LIFE OK terrain, wind, recovery, breach, wildlife, 12 journeys');
