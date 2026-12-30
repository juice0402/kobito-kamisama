// 地域にいる限り戦えること、画面に映る姿と接近判定、離脱後の位置を検査する。
import assert from 'node:assert/strict';
import {makeMap,BIOME} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {gap} from '../game/royalPath.js';
import {TUNE as T} from '../game/data/tune.js';

let corners=0,outer=0,sight=0;
for(let seed=1;seed<=100;seed++){
  const m=makeMap(seed),sim=createSim(m,T),nav=sim.duel.nav(),r=sim.posts.roam;
  assert.equal(m.capes.length,4);
  assert.equal(sim.raids.doors.length,m.ports.length+4);
  assert.equal(new Set(sim.s.farm.camps.filter(c=>c.cape).map(c=>c.kind)).size,4);
  for(const c of m.capes){
    const {i}=c,n=m.nodes[i+1];
    assert(r.inZone(i,c)&&r.allowed(i,c));
    assert(gap(c,n)>6);
    if(gap(c,n)>10)outer++;
    assert.equal(m.biome[c.x+c.y*m.W],BIOME[n.biome]);
    let p=r.look(i,0),near=Infinity;
    assert(gap(nav.plan(p,c).at(-1),c)<.01);
    for(let k=1;k<=550;k++){
      const q=r.look(i,k/10);
      assert(nav.free(q)&&gap(p,q)<=.14,'巡回 '+[seed,i,k]);
      near=Math.min(near,gap(q,c));
      p=q;
    }
    assert(near<4);
    // 正面5マス、同距離の背後、足音、進路の罠。
    const b=r.look(i),at=d=>({x:b.x+d*Math.sin(b.face),y:b.y+d*Math.cos(b.face)});
    if(r.inZone(i,at(5))&&r.inZone(i,at(-5))&&nav.clear(b,at(5))&&nav.free(at(-5))){
      assert(r.detect(i,at(5)));
      assert(!r.detect(i,at(7.6)));
      assert(!r.detect(i,at(-5)));
      assert(r.detect(i,at(-3)));
      sim.s.traps.push(at(.7));
      assert(r.detect(i,at(-5)));
      sim.s.traps.pop();
      sight++;
    }
    r.leave(i,c);
    p=c;
    for(let k=1;k<=220;k++){
      const q=r.look(i,k/10);
      assert(gap(p,q)<.3&&nav.free(q),'帰り道 '+[seed,i,k]);
      p=q;
    }
    corners++;
  }
}
assert(outer>50&&sight>40);
{
  const map=makeMap(6),sim=createSim(map,T),peer=createSim(map,T);
  const {s,posts}=sim,i=3,p=posts.look(i),c=map.capes[i];
  const step=(p,count=1)=>{for(let j=0;j<count;j++)sim.step(.05,{kx:p.x,ky:p.y,bx:p.x,by:p.y});};
  const boss=()=>s.enemies.find(e=>e.kind===2);
  step(p,22);
  const b=boss();
  assert(b?.duel);
  step(c,120);
  assert.equal(boss(),b);
  assert(gap(b,c)<7);
  const out={x:sim.home.x,y:sim.home.y+16};
  assert(!posts.roam.inZone(i,out));
  step(out,60);
  assert.equal(boss(),b);
  assert(peer.load(sim.snap()));
  assert(Math.abs(b.duel.until-peer.s.enemies.find(e=>e.kind===2).duel.until)<.06);
  step(c,25);
  assert.equal(b.duel.until,0);
  b.hp-=110;
  step(out,80);assert.equal(boss(),b);
  const last={...b};
  step(out);
  assert(!boss()&&gap(last,posts.look(i))<.3&&posts.damage(i)>0);
  const state=sim.snap(),trip=state.ro;
  assert.equal(trip.length,3);assert(peer.load(state));
  for(const ro of [null,undefined,[1],[-1,0,0],[i,0,1],[i,trip[1],trip[2]+400],[...trip,...trip]]){
    const before=peer.snap();
    assert(!peer.load({...state,ro}));
    assert.deepEqual(peer.snap(),before);
  }
  for(let k=0;k<80;k++){
    step(out,3);
    assert(peer.load(sim.snap()));
    assert(gap(posts.look(i),peer.posts.look(i))<.2);
  }
  step(posts.look(i),24);assert(boss()&&sim.snap().ro.length===0);
  step(map.spawn);assert(!boss());
  // かつて経路の短縮で最後の2.6マスを飛ばしていた海岸。
  s.t=76.7;posts.roam.leave(i,{x:44.7,y:63.8});
  assert(gap(posts.roam.look(i,79.89),posts.roam.look(i,79.9))<.04);
}
console.log('HEADLAND OK',corners,'corners',outer,'beyond 10',sight,'sight checks');
