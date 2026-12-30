// 4体×2技×2段階。予告の固定、接触、途中復元、通常兵の巻き込みを実際の時計で確認。
import assert from 'node:assert/strict';
import {makeMap} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {zones,royalId} from '../game/royals.js';
import {TUNE as T} from '../game/data/tune.js';

const map=makeMap(7),fresh=()=>createSim(map,T);
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const hero=o=>({kx:o.x,ky:o.y,bx:o.x,by:o.y,moving:false});
const king=sim=>sim.s.enemies.find(o=>o.kind===2);
const covered=(w,v)=>zones(w).some(p=>gap(p,v)<=p.r);
const lengths=[];
for(let i=0;i<4;i++){
  const sim=fresh(),peer=fresh(),{s}=sim,a=s.trip,n=map.nodes[1+i],p=sim.posts.posts[i];
  const dir=Math.sign(map.spawn.y-n.y);
  sim.posts.approach(n.x,n.y+dir*7.51);assert.equal(a.arena,-1);
  sim.posts.approach(n.x,n.y+dir*7.5);assert.equal(a.arena,i);
  assert(!king(sim)&&a.arrival>s.t);
  s.t=a.arrival;sim.posts.approach(p.x,p.y);
  const b=king(sim),j=royalId(n.biome);
  assert(b.duel&&gap(n,b)<5);
  let prev={...b},d=0;
  for(let k=0;k<400;k++){
    sim.step(.05,hero(p));
    const delta=gap(prev,b);
    assert(delta<.42&&gap(b,n)<8.66);
    d+=delta;prev={...b};
    if(k%5===0){
      const snap=sim.snap();
      assert(peer.load(snap));assert(gap(king(peer),b)<.1);
      if(a.warning){
        assert.equal(peer.s.trip.warning.move,a.warning.move);
        const bad=structuredClone(snap);bad.v[5][5]=9;
        assert(!peer.load(bad));
        bad.v[5][5]=a.warning.move;bad.bz[0]=-1;assert(!peer.load(bad));
      }
    }
  }
  assert(d>5);lengths.push(+d.toFixed(1));
  for(const rage of [0,1])for(const second of [0,1]){
    b.hp=b.max*(rage?.35:1);b.duel.turn=second;
    sim.trip.clear();a.grace=b.freeze=0;
    sim.trip.tick(.05,hero(p));
    const w=a.warning;
    assert.equal(w.move,1+j+4*second);
    assert.equal(w.form,j+rage*4);
    if(w.move===8)assert(!covered(w,w));
    if(w.move===7)assert(!covered(w,{x:w.x+2.1*Math.sin(w.ang),y:w.y+2.1*Math.cos(w.ang)}));
    const shape=zones(w),victim={...shape[0],kind:4,hp:20,freeze:0,cap:{active:1}};
    s.enemies.push(victim);
    const t={...shape[0],type:1};s.turrets.push(t);
    sim.trip.tick(w.duration-.11,hero(map.spawn));
    assert.deepEqual(zones(w),shape);assert(!t.broken);
    sim.trip.tick(.12,hero(map.spawn));
    assert(t.broken&&victim.hp===14&&victim.freeze>0&&!victim.cap.active&&a.opening>0);
    assert.equal(a.impact.move,w.move);assert(gap(b,w.to)<.001);
    s.turrets.pop();s.enemies.pop();
  }
  sim.trip.clear();sim.trip.tick(.05,hero(p));assert(a.warning);
  b.freeze=1;sim.trip.lightning(b.x,b.y);
  assert(!a.warning&&a.opening>0);
}
function party(style,kind=0){
  const sim=fresh(),{s}=sim,r=sim.enemyRoad;
  function make(type,n,k=0){
    const [x,y]=sim.at(r,n),e={x,y,r,p:n,style:type,id:s.id++,kind:k,hp:12,max:16,freeze:0,face:0};
    s.enemies.push(e);sim.captains.attach(e);return e;
  }
  const e=make(style,15,kind);
  const at=(o,dt=.05)=>sim.platoon.behavior(e,dt,o);
  return {e,sim,s,make,at};
}
{
  const {make,e,at}=party('soldier');
  const pal=make('guard',13);pal.x=e.x+2;pal.y=e.y;
  assert(at(map.spawn)>1&&e.march);pal.hp=0;assert.equal(at(map.spawn),1);
}
{
  const {e,sim}=party('guard',3);
  const shot=d=>sim.platoon.damage(e,{x:e.x,y:e.y+d},10);
  assert(shot(1)<6&&shot(-1)===12&&shot(1)===10);
}
for(const style of ['mouse','spring']){
  const {s,e,at}=party(style,1);s.turrets.push({...e});s.traps.push({...e});
  assert(at(map.spawn)>1.55&&e.used);at(map.spawn,1.2);assert.equal(at(map.spawn),1);
}
{
  const {e,at}=party('mole');at(map.spawn);assert(e.dig);at(e);assert(!e.dig&&e.freeze);
}
{
  const {make,e,at}=party('dog',1),o=make('soldier',14.9);
  at(o);assert(e.tell);at(map.spawn,1);
  assert(e.freeze&&o.freeze);
}
{
  const {sim,make,s,e,at}=party('bomb',3),o=make('soldier',14.9);
  s.turrets.push({...e});at(map.spawn);assert(e.tell);sim.platoon.damage(e,o,e.hp);
  assert.equal(o.hp,8);assert(!s.turrets[0].jam&&!e.tell);
}
for(const cut of [true,false]){
  const {make,e,sim,at}=party('medic'),o=make('soldier',14.9);
  at(map.spawn);assert.equal(e.patient,o);
  if(cut)sim.platoon.damage(e,o,1);
  at(map.spawn,1);assert.equal(o.hp,cut?12:14.5);
}
for(let k=4;k<=13;k++){
  const {sim,s,e,make}=party(undefined,k),C=sim.captains;
  const o=make('guard',14.7,3);
  e.cap.time=.18;o.y=e.y-.59;o.x=e.x;
  C.tick(.05,hero(map.spawn));
  if(k===4)assert.equal(o.guard,e);
  if(k===11)assert.equal(e.patient,o);
  if(k===5||k===10){
    C.tick(.2,hero(map.spawn));assert.equal(s.enemies.at(-1).style,k===5?'bomb':'spring');
  }
  if(k===7){C.tick(.2,hero(map.spawn));assert(o.haste);}
  const b={...e,cap:null,id:s.id++,kind:2,hp:90,duel:{}};
  s.enemies.push(b);s.trip.warning={};
  assert(C.tap(e.x,e.y,e.id));
  if([4,5,6,7,11].includes(k))assert(o.freeze>0);
  if(k===8)assert(e.freeze>=1);
  if(k===12)assert(o.slow>0);
  if(k===13)assert(e.cap.broken);
  C.tick(.05,{kx:e.x,ky:e.y,moving:true});
  assert(!s.trip.warning&&s.trip.opening&&b.hp===58);
}
console.log('COMBAT OK 16 techniques, 10 captains, 8 troops, 20s travel',lengths);
