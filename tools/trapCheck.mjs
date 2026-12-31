// パイロットの永続罠とオペレーターの使い切りのばねは別枠。
import assert from 'node:assert/strict';
import {makeMap} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {TUNE as T} from '../game/data/tune.js';
import {gadgets,support} from '../game/data/traps.js';
import {trapSpecial,trapUltra} from '../game/growth.js';

const map=makeMap(7);
const make=(i=1,j=i?0:1,pets=[0,1])=>createSim(map,T,{traps:[i,j],pets});
const foot=(sim,slot,p)=>sim.arsenal.trap(slot,...sim.at(sim.enemyRoad,p));
const far={x:1,y:1};
const ctx=p=>({kx:p.x,ky:p.y,tx:-99,ty:-99});
function target(sim,p=14){
  const r=sim.enemyRoad,[x,y]=sim.at(r,p);
  const e={id:sim.s.id++,r,p,x,y,kind:0,hp:1000,max:1000,freeze:0};
  sim.s.enemies.push(e);return e;
}
const step=(sim,p,n=1)=>{
  for(let j=0;j<n;j++){
    sim.s.t+=.05;sim.arsenal.tick(.05,ctx(p));sim.gadgets.finish();
  }
};
assert.equal(gadgets.length,26);
let pairs=0;
for(let i=0;i<gadgets.length;i++){
  assert(trapSpecial[i]&&trapUltra[i]);
  for(let j=i+1;j<gadgets.length;j++){
    const sim=make(i,j),{s}=sim;
    assert.equal(foot(sim,0,11),'');assert.equal(foot(sim,1,14),'');
    assert.equal(foot(sim,0,16),'wait');
    const other=s.traps[1];
    sim.economy.tick(T.trapWait,ctx(sim.home));
    assert(foot(sim,0,14));assert.equal(s.traps[1],other);
    assert.equal(foot(sim,0,16),'');
    assert.deepEqual(s.traps.map(t=>t.kind),[i,j]);
    assert.equal(s.run.trapCd[1],0);assert.equal(s.run.spent,0);
    const m=sim.snap(),copy=make();
    assert(copy.load(m));assert.deepEqual(copy.snap().tr,m.tr);
    assert(!copy.load({...m,tr:[...m.tr,m.tr[0]]}));
    assert(!copy.load({...m,gt:[...m.gt,7]}));
    assert.deepEqual(copy.snap().tr,m.tr);
    pairs++;
  }
}
for(let i=0;i<gadgets.length;i++){
  const sim=make(i),{s,gadgets:g}=sim;
  s.trip.ranks[2]=4;
  const name=gadgets[i][0];
  assert.equal(foot(sim,0,14),'');
  const t=s.traps[0],e=target(sim),o=target(sim);
  o.x+=.5;
  step(sim,t);
  if(!support(i)){
    if(i===2){assert(e.slow&&!e.freeze);step(sim,t,13);}
    assert(!g.ready(t),name);
    if(i===0)assert(e.p>14);
    if(i===2)assert(e.freeze&&e.iceMark);
    if(i===3||i===10)assert(e.slow&&e.freeze);
    if(i===5){assert(e.toxic);step(sim,far);e.hp=0;g.finish();assert(g.fog.length);}
    if(i===6)assert(o.hp<1000&&o.freeze);
    if(i===8){assert(e.hp===1000&&e.freeze);step(sim,t,19);}
    if(i===9)assert(e.freeze&&e.field);
    if(i===11)assert(e.bubble&&o.bubble);
    if(i===12)assert(e.mult>1.5);
    if(i===13)assert(e.field);
    if(i===14){assert(e.paint);e.hp=0;g.finish();assert(o.hp<1000);}
    if(i===15)assert(e.clock<.5&&e.rewind>s.t);
    if(i===25)assert(e.slow&&Math.hypot(e.x-t.x,e.y-t.y)>0);
    if([0,1,2,3,4,5,6,7,8,9,13,23].includes(i))assert(e.hp<1000,name);
    if(i===1){
      e.hp=1000;step(sim,t,105);assert(e.hp<1000,'花火が再発射');
      assert.equal(s.traps[0],t);
    }
  }else{
    const gun={x:t.x+1,y:t.y,type:1};
    if(i===16)assert(s.aides.dash>.7&&s.aides.quick===2);
    if(i===17)assert(g.gun(gun).quick&&g.gun(gun).fast>1);
    if(i===18){
      sim.arsenal.add(gun,1);const placed=s.turrets[0];
      s.t+=T.mobileLife;sim.arsenal.expire(T.mobileLife);
      assert(placed.expires>s.t&&s.turrets.length===1);
    }
    if(i===19)assert(g.gun(gun).range>=4&&g.gun(gun).far>.5);
    if(i===20)assert(g.house(gun)===2&&g.petPower(gun)>1);
    if(i===21){assert(g.mine(gun)>2);g.mined(gun);assert(s.aides.dash&& !s.aides.quick);}
    if(i===22){
      sim.arsenal.add(gun,1);g.mirror(s.turrets[0],e,10,0);
      assert(Math.abs(1000-e.hp-13.2)<.001);
    }
    if(i===24)assert.equal(g.gun(gun).big,5);
    assert.equal(g.house(far),1);
    assert.equal(g.gun(far).fast,0);
  }
  assert.equal(s.traps[0],t,name);
}
function waitFor(sim,pred){
  for(let i=0;i<1600&&!pred();i++){
    sim.s.t+=.05;sim.tidy.tick(.05,far);
  }
  assert(pred(),'おかたづけロボが到着');
}
function ambush(sim){
  assert.equal(foot(sim,0,14),'');
  const {s}=sim,t=s.traps[0];
  s.t=120;sim.tidy.tick(.05,t);assert(!s.tidy,'近くなら何分でも安全');
  s.t+=59;sim.tidy.tick(.05,far);assert(!s.tidy);
  sim.economy.tick(150,ctx(far));
  waitFor(sim,()=>!!s.tidy);
  assert(s.t<=211&&s.tidy.phase===0);
}
for(const outcome of ['move','rescue','loss','guard','tower','bolt']){
  const sim=make(1,0,outcome==='guard'?[0,6]:[0,1]),{s}=sim;
  ambush(sim);
  if(outcome==='move'){
    assert.equal(foot(sim,0,16),'');assert(!s.tidy);continue;
  }
  waitFor(sim,()=>s.tidy?.phase===1);
  assert.equal(foot(sim,0,16),'grabbed');
  assert.equal(foot(sim,1,18),'');
  const other=s.traps[1];
  const copy=make(),sync=()=>{
    const m=sim.snap();
    assert(copy.load(m));assert.deepEqual(copy.snap().gt,m.gt);
    const bad=m.gt.slice();bad[8]=T.tidyHp*10+1;
    assert(!copy.load({...m,gt:bad}));
    assert.deepEqual(copy.snap().gt,m.gt);
  };
  sync();
  if(outcome==='guard'){
    s.trip.ranks[5]=4;step(sim,far,140);
    assert(!s.tidy&&s.traps.length===2);continue;
  }
  waitFor(sim,()=>s.tidy?.phase===2);
  step(sim,far,12);
  assert.equal(s.traps[0].x,s.tidy.x);assert.equal(s.traps[0].y,s.tidy.y);
  assert.equal(foot(sim,0,16),'grabbed');sync();
  if(outcome==='loss'){
    waitFor(sim,()=>!s.tidy);
    assert.deepEqual(s.traps,[other]);assert.equal(s.run.trapCd[0],T.trapWait);
    assert.equal(foot(sim,0,16),'wait');
    sim.economy.tick(T.trapWait,ctx(far));assert.equal(foot(sim,0,16),'');
  }else{
    const b=s.tidy;
    if(outcome==='bolt'){
      b.hp=T.boltDmg;s.res.fill(50);
      assert.equal(sim.build(b.x,b.y,3),'');
    }else{
      s.trip.ranks[0]=4;
      sim.arsenal.add({x:b.x+1.3,y:b.y},outcome==='tower'?0:1);
      if(outcome==='tower')b.hp=T.turretDmg;
      step(sim,far,45);
    }
    assert(!s.tidy&&b.hp<=0,outcome);
    assert.equal(s.traps.length,2);assert.equal(s.traps[1],other);
    assert(!sim.industry.spot(s.traps[0],s.traps[0]));
  }
}
console.log('永続罠26種・移設・救出・持ち逃げ・同期 OK',pairs,'組');
