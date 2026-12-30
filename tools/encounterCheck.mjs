import assert from 'node:assert/strict';
import {makeMap,TILE} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {cost,rollWaves} from '../game/waves.js';
import {TUNE as T} from '../game/data/tune.js';
import {specials,BEARS,DROP,POWER,DARK,MAGNET,SWEEP,EXPRESS,THIEF,PAINT,BAND,CHEST,DASH} from '../game/data/surprises.js';

const map=makeMap(7);
const ctx={kx:map.spawn.x,ky:map.spawn.y,bx:map.spawn.x,by:map.spawn.y,moving:false};
const rounds=specials.length-1;
for(let seed=1;seed<=100;seed++){
  const waves=rollWaves(seed,T),drawn=[];
  assert(!waves[0].special&&waves[1].special<=3);
  for(const [i,w] of waves.entries()){
    if(i)assert.equal(w.units.reduce((n,k)=>n+cost(k),0),w.budget);
    if(!w.special)continue;
    if(drawn.length)assert([2,3].includes(i-drawn.at(-1)));
    drawn.push(i);
    assert.equal(w.units[0],specials[w.special][1][0]);
    assert.equal(w.leaders[0],w.units[0]);
  }
  assert.equal(new Set(drawn.slice(0,rounds).map(i=>waves[i].special)).size,rounds);
}
function scene(id){
  const sim=createSim(map,T),{s,waves}=sim;
  s.wave=waves.findIndex(w=>w.special===id);
  s.left=T.raidLead;sim.step(0,ctx);
  assert.equal(s.show.id,id);
  assert(sim.raids.warning()&&!sim.events.active());
  assert(!s.enemies.length);
  const point={...s.show};
  for(let n=0;n<121;n++)sim.step(.05,ctx);
  assert.equal(sim.events.active(),id);
  assert(Math.abs(s.show.start-point.start)<.06);
  assert.deepEqual([s.show.x,s.show.y],[point.x,point.y]);
  const e=s.enemies[0];
  assert(e?.field&&e.lead&&e.kind===specials[id][1][0]);
  return {sim,s,e,v:sim.events};
}
let frames=0,largest=0;
for(let id=1;id<=rounds;id++){
  const {sim,s,e,v}=scene(id),copy=createSim(map,T);
  const t={x:1,y:2};
  if(id===BEARS)assert(v.pace(e)>1&&e.hunt>0);
  if(id===DROP)assert(e.air>2);
  if(id===POWER)assert(v.pace(e)>1&&v.reload(t)>v.pace(e));
  if(id===DARK)assert(v.range(t,8)<4&&v.reload(sim.home)>1&&v.range(sim.home,8)===8);
  if(id===MAGNET)assert(e.cap.time<=2);
  if(id===SWEEP)assert(v.sweeper()?.r>1);
  if(id===EXPRESS)assert(e.cap.time<2.5);
  if(id===THIEF){s.res=[1,5,2,3];assert(e.job);}
  if(id===PAINT)assert.equal(v.puddles().length,3);
  if(id===BAND)assert(v.pace(e)>1);
  if(id===CHEST)assert(v.pace(e)>1&&v.age()<v.prize);
  if(id===DASH)assert(v.pace(e)>2);
  let sawTell=false,stole=false;
  for(let j=0;j<450&&!s.phase;j++){
    if(j===48&&id===DASH)assert(v.pace(e)<1);
    if(j===60&&id===DROP)assert(!e.air);
    if(e.charge?.wait)sawTell=true;
    if(id===THIEF&&e.sack&&!stole){
      assert.deepEqual(s.res,[0,3,2,3]);
      e.hp=0;stole=true;
    }
    sim.step(.05,ctx);
    if(j%5===0){
      const msg=sim.snap(),raw=JSON.stringify(msg);
      largest=Math.max(largest,raw.length);
      assert(copy.load(JSON.parse(raw)));
      assert.deepEqual(copy.snap().q,msg.q);
      assert(copy.s.enemies.every(o=>o.cap||o.kind===2));
      assert(copy.load(msg));copy.s.ev.length=0;frames++;
    }
    s.ev.length=0;
  }
  if(id===EXPRESS)assert(sawTell);
  if(id===THIEF){assert(stole);assert.deepEqual(s.res,[1,5,2,3]);}
}
{
  // 再送で付与や分解を繰り返さない。不正な位置と他の隊長に付いた荷物を受け付けない。
  const {sim,e,s}=scene(CHEST),copy=createSim(map,T),m=sim.snap();
  assert(copy.load(m));
  const before=copy.snap();
  for(const q of [null,[],[99],[0,0],[1,m.a[0]+1000,0],m.q.slice(0,-1),[...m.q,...m.q.slice(-4)],
    [...m.q.slice(0,-3),99999999,0,0],[...m.q.slice(0,-1),32+CHEST]]){
    assert(!copy.load({...m,q}));assert.deepEqual(copy.snap(),before);
  }
  e.hp=0;sim.step(.05,ctx);
  assert.equal(s.run.earned,T.rewards[1]+12);
  for(let j=0;j<2;j++){
    assert(copy.load(sim.snap()));
    assert.equal(copy.s.run.earned,s.run.earned);
  }
}
{
  const {s,sim,e}=scene(CHEST);
  s.show.start=s.t-T.prizeTime;
  e.hp=0;sim.step(.05,ctx);
  assert.equal(s.run.earned,T.rewards[1]);
}
{
  // 両方の順で、先に開いた弱点を相棒が追撃。巻き込みはボスを削らない。
  for(const first of [1,2]){
    const {s,sim,e}=scene(BEARS);
    const o={kind:0,id:s.id++,r:e.r,p:e.p,x:e.x+4.5,y:e.y,hp:10,max:10,freeze:0};
    sim.roam.child(o,e);o.x+=4.5;s.enemies.push(o);
    const touch=()=>sim.captains.tick(.01,{kx:e.x,ky:e.y,moving:true});
    const tap=()=>assert(sim.captains.tap(e.x,e.y,e.id));
    if(first===1){touch();tap();}else{tap();touch();}
    assert.equal(s.relay.serial,1);assert.equal(o.hp,6);assert(o.freeze>=1.5);
  }
}
{
  // 産地や道から離れた草地にも両役で置ける。海・障害物・重なりは引き続き不可。
  const sim=createSim(map,T),B=sim.arsenal;
  const index=map.tile.findIndex((v,i)=>v===TILE.land&&!B.canTrap(0,i%map.W,i/map.W|0));
  assert(index>0);
  const x=index%map.W,y=index/map.W|0;
  assert.equal(B.trap(0,x,y),'');
  assert.equal(sim.build(x,y,2),'bNear');
  sim.s.traps=[];sim.s.res[1]=2;
  assert.equal(sim.build(x,y,2),'');
  assert.equal(B.canTrap(1,-1,y),'bSea');
}
const drill=createSim(map,T,{drill:3});
assert(drill.waves.every(w=>!w.special));
assert(largest<1900);
console.log('ENCOUNTER OK',rounds,'種類',frames,'回同期、最大',largest,'バイト');
