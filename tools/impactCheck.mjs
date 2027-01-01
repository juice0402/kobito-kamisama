// 命中・状態変化は計算済みの座標だけを使用。混戦、空振り、静かな表示でも同じ結果。
import './gestureCheck.mjs'
import './groundCheck.mjs'
import assert from 'node:assert/strict'
import {T} from '../engine/core.js'
import {makeMap} from '../game/mapgen.js'
import {createSim} from '../game/sim.js'
import {TUNE} from '../game/data/tune.js'
import * as G from '../game/data/traps.js'
import {tracers} from '../game/figure/shots.js'
import {impact,barrel,recoil} from '../game/figure/impacts.js'
import {supply} from '../game/figure/trapEffects.js'
import {nearestHit} from '../game/battleFx.js'

const map=makeMap(7),scene=new T.Scene(),shots=tracers(scene),mesh=scene.getObjectByName('toyShots')
const frame=(s,c,still=false,dt=.035)=>{
  shots.draw(s.shots,dt,0,0,()=>true,false,still,c)
  assert(mesh.count<=160&&mesh.instanceMatrix.array.every(Number.isFinite))
}
function make(id,gun=1){
  const sim=createSim(map,TUNE,{traps:[id,id?0:1],guns:[gun-1,gun===1?1:0],pets:[0,2]})
  const {s}=sim,r=sim.enemyRoad,p=14,[x,y]=sim.at(r,p)
  s.trip.ranks.fill(4)
  s.run.heroX=x;s.run.heroY=y
  const t={x,y,pilot:true,kind:id}
  s.traps.push(t)
  for(const d of [0,.46])s.enemies.push({id:s.id++,r,p,x:x+d,y,kind:0,hp:1000,max:1000,freeze:0})
  return sim
}
const gears=new Set()
for(let id=0;id<G.gadgets.length;id++){
  const sim=make(id),{s,gadgets:g}=sim,t=s.traps[0],c=g.contacts
  const step=()=>{
    s.t+=.05;s.shots.length=0
    g.tick(.05,t,s.enemies);g.finish()
  }
  step()
  const gun={x:t.x+1,y:t.y,type:1}
  if(G.support(id)&&id!==G.MIRROR){
    s.turrets.push(gun)
    const traces=[],p={add:(key,fn,...args)=>{assert(args.every(Number.isFinite));traces.push(key)}}
    supply(p,s,t,G.trapRange(id,4))
    assert.deepEqual(traces,['trapParticle'+id])
    gun.x=s.run.heroX=t.x+10
    supply(p,s,t,G.trapRange(id,4))
    assert.equal(traces.length,1)
    continue
  }
  if(id===G.MIRROR){s.turrets.push(gun);g.mirror(gun,s.enemies[0],10,0)}
  if(id===G.TOXIN||id===G.VENT){
    assert(!nearestHit(s,c))
    for(let i=0;i<(id===G.VENT?17:1);i++)step()
    assert(nearestHit(s,c)?.hit)
  }
  if(id===G.ICE)for(let i=0;!c.count&&i<16;i++)step()
  const hits=[...s.shots,...c.items.slice(0,c.count)]
  assert(hits.some(h=>h.trap===id),G.gadgets[id][0])
  if([G.SYRUP,G.LOOSE,G.PAINT,G.REVERSE].includes(id))assert(!nearestHit(s,c))
  if(id===G.PAINT){
    s.enemies[0].hp=0;g.finish()
    assert(nearestHit(s,c)?.hit)
  }
  const before=JSON.stringify(sim.snap())
  shots.reset();frame(s,c);const n=shots.count();frame(s,c)
  assert.equal(shots.count(),n)
  for(let i=0;i<4;i++){frame(s,c);if(mesh.count)gears.add(id)}
  assert.equal(JSON.stringify(sim.snap()),before)
  for(let i=0;i<12;i++)frame(s,c)
  assert(!shots.count()&&!mesh.visible,'接触点の二重再生')
}
assert.equal(gears.size,19)
for(let gun=1;gun<=8;gun++){
  const sim=make(G.DRILL,gun),{s,arsenal}=sim,[e]=s.enemies
  const origin={x:e.x,y:e.y+2}
  arsenal.add(origin,gun);s.turrets[0].cd=0
  if(gun===8)e.weak=true
  const tick=dt=>arsenal.tick(dt,{kx:0,ky:0,tx:-99,ty:-99})
  tick(.05)
  assert(s.shots[0]?.hit&&s.shots[0].weak===(gun===8))
  shots.reset()
  let contact=false
  for(let i=0;i<9;i++){
    frame(s,null)
    for(let j=0;j<mesh.count;j++){
      const a=mesh.instanceMatrix.array.subarray(j*16,j*16+16)
      if(a[13]>1&&Math.hypot(a[12]-e.x,a[14]-e.y)<.38)contact=true
    }
  }
  assert(contact,'砲の着弾 '+gun)
  if(gun===7){
    s.shots.length=0;tick(.44)
    assert(s.shots[0]?.back)
    shots.reset();frame(s,null)
    const m=mesh.instanceMatrix.array
    assert(Math.hypot(m[12]-e.x,m[14]-e.y)<.01,'戻り砲の二撃目')
  }
  // 実ダメージが無いときは弾道だけ。音・命中片を重ねない。
  const blocked=make(G.DRILL,gun)
  for(const o of blocked.s.enemies){o.loose=1;o.mult=0}
  blocked.arsenal.add(origin,gun);blocked.s.turrets[0].cd=0
  blocked.arsenal.tick(.05,{kx:0,ky:0,tx:-99,ty:-99})
  assert(blocked.s.shots.length&&blocked.s.shots.every(h=>!h.hit))
  assert(!nearestHit(blocked.s))
  assert(barrel(gun,1,false)>0&&barrel(gun,1,true)===0)
}
const q={hp:10},enemy={hp:6,max:10}
recoil(q,enemy,.016,false);assert(q.hit>0)
recoil(q,enemy,.135,false);assert(q.hit<0)
recoil(q,enemy,.09,false);assert.equal(q.hit,0)
enemy.hp=3;recoil(q,enemy,.016,true);assert.equal(q.hit,0)
const many=make(G.LOOSE),{s,gadgets:g}=many
for(let i=0;i<30;i++)s.enemies.push({...s.enemies[0],id:s.id++,x:s.traps[0].x+.025*i})
g.tick(.05,s.traps[0],s.enemies)
assert.equal(g.contacts.count,12)
assert(!s.shots.length)
s.shots=Array.from({length:TUNE.shotMax},(_,i)=>({x:0,y:0,ex:i,ey:2,gun:1,hit:true}))
shots.reset();frame(s,g.contacts)
assert.equal(shots.count(),TUNE.shotMax+12)
assert.equal(scene.children.length,1)
shots.reset();frame(s,g.contacts,true)
assert(mesh.count<=2*shots.count())
const dots=[]
impact((...args)=>dots.push(args),{k:8,hit:true,weak:true,aim:0,tx:4,tz:0},.3,false,false)
assert(dots.length>5&&dots.every(d=>d.every(Number.isFinite)))

// 大砲・花火の直撃と巻き込みを揃え、煙と子花火が残る間も別の当たりを作らない。
for(const weapon of [{gun:2},{trap:G.ROCKET}]){
  const enemy={x:1,y:0,hp:7,max:10},q={hp:10}
  const h={...weapon,x:-2,y:0,ex:1,ey:0,hit:true,ultra:true}
  recoil(q,enemy,0,false,[h]);assert.equal(q.hit,0)
  recoil(q,enemy,.1,false,[]);assert(q.hit>0)
  const s={shots:[h]}
  shots.reset();frame(s,null,false,.1)
  frame(s,null,false,.24)
  assert(mesh.count>=10)
  s.shots.length=0
  frame(s,null,false,.09)
  assert(mesh.visible&&mesh.count>5,'爆風の余韻')
  frame(s,null,false,.1);frame(s,null)
  assert(!mesh.visible&&!shots.count())
  shots.reset()
  s.shots=[{...h,hit:false}]
  for(let i=0;i<12;i++){frame(s,null);assert(mesh.count<=4,'無効な相手に爆風を描かない')}
}
console.log('IMPACT OK 8 guns / 19 traps / 7 support / 28 + 12 / 1 batch / blast timing')
