// 実際の型を組み立てる。動く部品、展示の細かい段、遠景で焼き込んだ型をすべて調べる。
import './impactCheck.mjs'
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
import {pal} from '../game/figure/cast.js'
import {appliances} from '../game/figure/gearView.js'
import {heading} from '../game/traps.js'
import {mouth,burnerHeight} from '../game/figure/gadgets.js'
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
  if(id===G.FLAME)continue // 下で台座・回転部・炎を通して確認
  if([G.SAW,G.FAN].includes(id)){
    probe.add('rotor'+id+'-'+tier,s=>sweeps(s,id,tier,tier===2?1.17:1))
  }else{
    keys.clear()
    for(const quiet of [false,true])trapEffects(probe,id,3,tier,7,7.15,quiet)
    assert(keys.has('trapParticle'+id),G.gadgets[id][0])
  }
}

// 全8匹の可動部。耳は根元を頭に固定したまま傾ける。
function buddy(id,time,cargo=0){
  const parts=[]
  pal({...probe,shade:finite,add(key,fn,...args){
    probe.add(key,fn,...args);parts.push({key,args})
  }},{id,face:0},0,0,time,1,cargo,0)
  return key=>parts.filter(v=>v.key===key).map(v=>v.args)
}
for(const [i,key] of ['paw0','shellGun','wag','bunnyEar','wing','trunk','needles','curl'].entries()){
  const a=buddy(i,.17),b=buddy(i,.43)
  assert.equal(a('buddy'+i).length,1)
  if(i===0)assert.equal(buddy(i,.17,2)('load0').length,2)
  assert.equal(a(key).length,i===0?4:i===3||i===4?2:1,key)
  assert.notDeepEqual(a(key),b(key),key+' が動かない')
  if(i===3)assert.deepEqual(a(key).map(o=>o.slice(0,3)),b(key).map(o=>o.slice(0,3)))
  if(i===6||i===7)assert.equal(a(i===6?'curl':'needles').length,0)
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
// 同じ攻撃角での描画と当たりを確認。台座は動かず、炎だけが噴射口から流れ出る。
function burnerFrame(sim,sky=false,still=false){
  const parts=[],root=[]
  const rig={shade:finite,at(...args){finite(...args);root.splice(0,root.length,...args)},add(key,fn,...args){
    probe.add(key,fn,...args)
    parts.push({key,root:root.slice(),args})
  }}
  appliances(rig,sim,0,0,()=>true,sky,still)
  return key=>parts.filter(v=>v.key===key)
}
for(let rank=0;rank<5;rank++){
  const sim=createSim(map,TUNE,{traps:[G.FLAME,0],pets:[0,2]}),{s}=sim
  const t={pilot:true,kind:G.FLAME,x:10,y:10}
  s.traps.push(t);s.trip.ranks[2]=rank;s.t=.47
  const tier=rank===4?2:rank===3?1:0,ports=1<<tier,base='gadget4-'+tier
  const a=heading(t,sim.home,s.t),size=tier===2?1.17:1
  const first=burnerFrame(sim)
  assert.equal(first(base)[0].root[3],0)
  assert.equal(first('burner'+tier)[0].args[3],a)
  const cores=first('jetCore')
  assert.equal(cores.length,ports)
  cores.forEach(({root,args},j)=>{
    assert.equal(root[3],a)
    assert.equal(root[1],.061+size*burnerHeight)
    assert.equal(args[3],j*Math.PI*2/ports)
    assert(Math.abs(Math.hypot(args[0],args[2])-mouth*size)<1e-6)
  })
  assert(!burnerFrame(sim,true)('jetCore').length)
  const quiet=burnerFrame(sim,false,true)
  assert(!quiet('jetCinder').length)
  assert.deepEqual(quiet('jetCore').map(o=>o.root),cores.map(o=>o.root))
  const r=G.trapRange(G.FLAME,rank)
  for(const {args} of [...first('jetPlume'),...first('jetCinder')]){
    const d=Math.hypot(args[0],args[2])
    assert(d>=mouth*size&&d<=r)
  }
  const enemy=(angle,d=3)=>({x:t.x+d*Math.sin(angle),y:t.y+d*Math.cos(angle),hp:1000,kind:0})
  const hits=cores.map((_,i)=>enemy(a+2*Math.PI*i/ports))
  const misses=[enemy(a+.54),enemy(a,r+.01),{...enemy(a),air:1},{...enemy(a),robot:true},
    {...enemy(a),loose:s.t+1,mult:0}]
  sim.gadgets.tick(.05,t,[...hits,...misses])
  assert(hits.every(e=>e.hp<1000)&&misses.every(e=>e.hp===1000))
  assert.equal(s.shots.length,hits.length)
  for(const e of hits)assert(s.shots.some(h=>h.trap===G.FLAME&&h.ex===e.x&&h.ey===e.y))
  const snap=JSON.stringify(sim.snap())
  draw.reset();frame(s.shots);frame(s.shots)
  assert.equal(draw.count(),ports)
  const m=new T.Matrix4()
  for(let j=0;j<mesh.count;j++){
    mesh.getMatrixAt(j,m)
    const v=m.elements
    assert(hits.some(e=>Math.hypot(e.x-v[12],e.y-v[14])<1),'命中位置から離れた火花')
  }
  s.shots.length=0
  assert.equal(JSON.stringify(sim.snap()),snap)
  s.t+=.1
  const later=burnerFrame(sim)
  assert.deepEqual(later(base),first(base))
  assert.notDeepEqual(later('burner'+tier),first('burner'+tier))
  assert.notDeepEqual(later('jetPlume')[0].args,first('jetPlume')[0].args)
  draw.reset()
}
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
