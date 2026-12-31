// 実際の型を組み立てる。動く部品、展示の細かい段、遠景で焼き込んだ型をすべて調べる。
import assert from 'node:assert/strict'
import {T} from '../engine/core.js'
import {TUNE} from '../game/data/tune.js'
import {WILD} from '../game/data/farm.js'
import {GUN} from '../game/data/builds.js'
import * as G from '../game/data/traps.js'
import {cargo} from '../game/itinerary.js'
import {Shape} from '../game/figure/shape.js'
import {poseWild} from '../game/figure/wildToys.js'
import {stand} from '../game/figure/parcels.js'
import {trapEffects,sweeps} from '../game/figure/trapEffects.js'
import {tracers} from '../game/figure/shots.js'
import {makeMap} from '../game/mapgen.js'
import {createSim} from '../game/sim.js'
import {checkSurfaces} from './surfaceCheck.mjs'

const checked=new Set(),keys=new Map()
function finite(...args){assert(args.every(Number.isFinite))}
const probe={at:finite,add(key,fn,...args){
  finite(...args)
  keys.set(key,args)
  if(checked.has(key))return
  checked.add(key)
  for(const s of [new Shape(),new Shape(.071,16)]){
    fn(s)
    assert(s.triangles>0&&s.triangles<1500,key+' の面数 '+s.triangles)
    assert(s.pos.every(Number.isFinite)&&s.col.every(Number.isFinite),key)
    checkSurfaces(s,key)
  }
}}
for(let i=0;i<WILD.length;i++)poseWild(probe,i,0,.3)
poseWild(probe,13,1,0)
assert(keys.has('wild13-0')&&keys.has('wild13-1'))
const open=keys.get('wildTipL')
poseWild(probe,3,0,.86)
assert.notDeepEqual(keys.get('wildTipL'),open)
keys.clear()
poseWild(probe,3,0,0,0)
assert.deepEqual([...keys.keys()],['wildRest'])
for(let i=0;i<cargo.length;i++){
  keys.clear()
  stand(probe,i,0,0,0,1,false,1,.85)
  assert(keys.has('mailChute')&&keys.has('mailToy'+i))
  stand(probe,i,0,0,0,1,true,1)
  assert(keys.has('mailGlint'))
  keys.clear()
  stand(probe,i,0,0,0,1,true,0,1,true)
  assert(!keys.has('mailChute')&&!keys.has('mailGlint'))
}
for(let id=0;id<G.gadgets.length;id++)for(let tier=0;tier<3;tier++){
  if([G.FLAME,G.SAW,G.FAN].includes(id)){
    probe.add('rotor'+id+'-'+tier,s=>sweeps(s,id,tier,tier===2?1.17:1))
  }else{
    keys.clear()
    for(const quiet of [false,true])trapEffects(probe,id,3,tier,7,7.15,quiet)
    assert(keys.has('trapParticle'+id),G.gadgets[id][0])
  }
}

// 実際の砲撃、連鎖、戻りの二撃目。短命な弾だけで見た目を決め、同期には入れない。
const map=makeMap(7),ctx={kx:1,ky:1,tx:-99,ty:-99}
function target(sim,d=0){
  const r=sim.enemyRoad,[x,y]=sim.at(r,14)
  sim.s.enemies.push({id:sim.s.id++,r,p:14,x:x+d,y,kind:0,hp:2000,max:2000,freeze:0})
  return {x,y:y+1.5}
}
const scene=new T.Scene(),draw=tracers(scene),mesh=scene.getObjectByName('toyShots')
const frame=(shots,dt=.016,still=false)=>draw.draw(shots,dt,0,0,()=>true,false,still)
const colors=new Set()
for(let gun=1;gun<=GUN.length;gun++){
  const sim=createSim(map,TUNE,{guns:[gun-1,gun===1?1:0],pets:[0,2]}),{s,arsenal}=sim
  s.trip.ranks[0]=4
  arsenal.add(target(sim),gun)
  if(gun===3)target(sim,.4)
  s.turrets[0].cd=0
  arsenal.tick(.05,ctx)
  const h=s.shots[0]
  assert(h?.gun===gun&&h.ultra,GUN[gun-1][0])
  if(gun===3)assert(s.shots.some(b=>b.echo&&b.x===h.ex&&b.y===h.ey))
  const snap=JSON.stringify(sim.snap())
  draw.reset();frame(s.shots);frame(s.shots)
  assert.equal(draw.count(),s.shots.length)
  const color=new T.Color()
  for(let j=0;j<mesh.count;j++){mesh.getColorAt(j,color);colors.add(color.getHex())}
  assert(mesh.visible&&mesh.count>0&&mesh.instanceMatrix.array.every(Number.isFinite))
  s.shots.length=0
  assert.equal(JSON.stringify(sim.snap()),snap)
  if(gun===7){
    s.turrets[0].cd=9
    arsenal.tick(.44,ctx)
    assert(s.shots.some(b=>b.back&&b.gun===7))
  }
}
assert(colors.size>=8)
for(const trap of [G.ROCKET,G.COIL]){
  const sim=createSim(map,TUNE,{traps:[trap,0],pets:[0,2]}),{s}=sim
  s.trip.ranks[2]=4
  target(sim);target(sim,.42)
  assert.equal(sim.arsenal.trap(0,...sim.at(sim.enemyRoad,14)),'')
  sim.arsenal.tick(.05,ctx)
  assert(s.shots.length>=2&&s.shots.every(h=>h.trap===trap&&h.ultra))
}
const full=Array.from({length:TUNE.shotMax},(_,i)=>({x:i,y:i,ex:i+.4,ey:i+1.4,cargo:8,ultra:true}))
draw.reset()
frame(full);frame(full)
assert.equal(draw.count(),TUNE.shotMax)
assert.equal(mesh.count,2*TUNE.shotMax)
assert.equal(scene.children.length,1)
const matrices=mesh.instanceMatrix
for(let j=0;j<4;j++)frame([],.13)
assert(!mesh.visible&&!draw.count())
frame(full.slice(0,1),.016,true)
assert.equal(mesh.count,2)
draw.reset()
assert(!mesh.visible&&matrices===mesh.instanceMatrix)
console.log('TOY DETAIL OK',checked.size,'models / 15 wild / 8 guns / 26 traps / 12 parcels / 1 shot batch')
