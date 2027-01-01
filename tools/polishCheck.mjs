// 目印・操作・連携を変えても元の地図や共有する値に触れない。
import assert from 'node:assert/strict'
import {T} from '../engine/core.js'
import {makeMap} from '../game/mapgen.js'
import {createSim} from '../game/sim.js'
import {TUNE} from '../game/data/tune.js'
import {defaultBuild} from '../game/data/builds.js'
import {Shape} from '../game/figure/shape.js'
import {details,landmark,clump,shore,crossing,heather,toys} from '../game/figure/scenery.js'
import {planAt,blueprint} from '../game/figure/blueprint.js'
import {entrance,celebration} from '../game/figure/celebration.js'
import {makeRoyal} from '../game/figure/regents.js'
import {deskPose,showroom} from '../game/figure/showcase.js'
import {hero} from '../game/figure/cast.js'
import {coat,head} from '../game/figure/blocks.js'
import {checkSurfaces} from './surfaceCheck.mjs'

for(const name of [...Object.keys(toys),'pond','flowers']){
  const a=new Shape()
  if(name==='pond')shore(a)
  else if(name==='flowers')clump(a,0,0,.2)
  else landmark(a,name)
  assert(a.pos.every(Number.isFinite)&&a.triangles>0&&a.triangles<=540,name)
  checkSurfaces(a,name,.002)
}
for(let seed=1;seed<=24;seed++){
  const m=makeMap(seed),untouched=JSON.stringify(m),accents=details(m)
  const types=new Set([...accents.values()].map(v=>v.kind))
  assert(['ice','lava','jungle','ruins','pencils'].every(k=>types.has(k)),'目印 '+seed)
  for(const o of accents.keys()){
    assert(!o.res&&m.blocks.some(b=>b.x===o.x&&b.y===o.y))
  }
  const pond=crossing(m),grass=new Shape()
  heather(m,()=>grass,pond)
  assert(grass.triangles<4600,'草地の面を作りすぎている')
  if(seed===7){
    assert(pond&&pond.y>m.cy)
    checkSurfaces(grass,'草地',.002)
  }
  if(pond)assert(m.blocks.every(o=>Math.abs(o.x-pond.x)>=3.14||Math.abs(o.y-pond.y)>=1.78))
  assert.deepEqual(details(m),accents)
  assert.equal(JSON.stringify(m),untouched)
}
const m=makeMap(7),sim=createSim(m,TUNE,defaultBuild()),s=sim.s
const scene=new T.Group(),preview=blueprint(scene),root=scene.children[0]
const node=sim.resNodes.find(n=>n.res==='wood'||n.res==='iron')
const before=JSON.stringify(sim.snap())
assert(!planAt(sim,3,m.cx,m.cy))
for(const card of [0,6,2,5,13,7]){
  const plan=planAt(sim,card,node.x+.1,node.y)
  if(card===5||card===13)assert.equal(plan.x,node.x)
  preview(plan)
  assert(root.visible&&root.children.filter(c=>c.visible).length===1)
  let seen=0
  scene.traverseVisible(o=>{
    if(!o.isMesh)return
    assert(o.material.transparent&&o.material.opacity>0&&o.material.opacity<1&&!o.material.depthWrite)
    assert(o.geometry.attributes.position.array.every(Number.isFinite))
    seen++
  })
  assert(seen)
  preview(null)
  assert(!root.visible)
}
assert.equal(JSON.stringify(sim.snap()),before)
s.run.stations.push({x:5,y:7,id:4,level:2})
assert.deepEqual(planAt(sim,1,5.1,7),{card:4,x:5,y:7,level:3})
assert.deepEqual(planAt(sim,27,12,7,{x:5,y:7}),{card:4,x:12,y:7,level:2})
s.trip.hero=7;s.trip.ranks[2]=1
assert.equal(sim.arsenal.trapDelay(),TUNE.trapWait*.55/1.2)

s.trip.arena=0;s.trip.arrival=s.t+.52
assert(entrance(sim,0))
const e={id:9,r:0,p:m.roads[0].pts.length-1,kind:2,x:m.cx,y:m.cy,max:100,hp:30}
s.enemies=[e];s.trip.arrival=s.t
assert(!entrance(sim,0))
let dust=0,vents=0,scatter=0
const fx=celebration({
  add(id){if(id==='earth')dust++;if(id==='royalVent')vents++},
  at(...a){assert(a.every(Number.isFinite))},
  rig(key,q){
    for(const p of q.parts)assert(p.matrix.elements.every(Number.isFinite))
    scatter++
  }
})
const step=()=>fx.start(sim,.05,false,m)
step();assert(fx.lift(e)>0)
for(let i=0;i<7;i++)step()
assert(fx.hit(e)>0)
const model=makeRoyal(0,false),q={x:0,z:0,angle:1}
model.pose(1,.5,1,0,0)
const pose=()=>model.parts.map(o=>o.matrix.toArray()),saved=pose()
fx.armor(e,q,0,model,1,.05)
fx.finish(.05,false)
assert.equal(vents,2);assert(dust)
fx.dismantle(q)
s.enemies=[]
for(let i=0;i<25;i++){step();fx.finish(.05,false)}
assert(scatter>1&&scatter<16)
assert.deepEqual(pose(),saved)
sim.coop.mode=3
s.relay.target=17;s.ev.push({k:'link'})
step();s.ev.length=0;step()
assert(fx.hit({id:17})>0&&fx.hit({id:18})===0)
fx.reset()
assert.equal(fx.hit({id:17}),0)

const room=showroom(),setup=defaultBuild()
function desk(t,react,quiet=false){
  const {scene}=room({w:390,h:844,view:'home',t,react,setup,skin:0,quiet,yaw:0})
  const seen=[]
  scene.traverseVisible(o=>{
    if(!o.isInstancedMesh)return
    const a=o.instanceMatrix.array.slice(0,o.count*16)
    assert(a.every(Number.isFinite))
    if(a.length)seen.push(...a)
  })
  assert(seen.length>32)
  return seen
}
assert.notDeepEqual(desk(3),desk(3,.27))
assert.deepEqual(desk(2,9,true),desk(8,9,true))
assert.deepEqual(desk(2,.33,true),desk(8,.33,true))
desk(7.5)
// あごと肩ひもを胴の座標で比較する。顔を横へ逃がして交差を隠す動きも検出。
{
  function vertices(build){
    const s=new Shape(.071,16),points=[]
    build(s)
    for(let i=0;i<s.pos.length;i+=3)points.push(new T.Vector3().fromArray(s.pos,i))
    return points
  }
  const straps=vertices(coat).filter(v=>v.z>.39&&v.y>.8)
  const chin=vertices(head).filter(v=>v.y<.81&&v.z>.38)
  assert(straps.length&&chin.length)
  const top=Math.max(...straps.map(v=>v.y))
  const point=new T.Vector3(),angle=new T.Euler()
  let raised=0
  const pen={shade(){},at(){},add(key,build,x,y,z,yaw,size,rx,rz){
    if(key==='head0'){
      angle.set(rx,yaw,rz,'YXZ')
      assert(Math.abs(rz)<.02,'手につられて首を傾けない')
      for(const v of chin)assert(point.copy(v).applyEuler(angle).y+y>top,'あごが肩ひもに沈む')
      point.set(0,.85,0).applyEuler(angle)
      assert(Math.abs(point.x+x)<.005&&Math.abs(point.z+z)<.005,'首の支点がずれる')
    }
    if(key==='flipper'){
      point.set(0,-.54,0).applyEuler(angle.set(rx,yaw,rz,'YXZ'))
      if(point.y+y>1){
        assert(Math.abs(point.x+x)>.71,'手先が顔の裏に隠れる')
        raised|=x>0?1:2
      }
    }
  }}
  // 13秒の繰り返しと境目、手を上げる途中と左右を見ている途中の連打。
  for(const taps of [false,true]){
    const k={moving:0}
    for(let j=0;j<420;j++){
      const t=j/30,previous=k.face
      deskPose(k,t,taps?(j%11)/30:9,Math.floor(j/11)%3-1,false,false)
      if(j)assert(Math.abs(k.face-previous)<.055,'タップで急に振り向く')
      hero(pen,k,0,0,t,false,0)
    }
    if(!taps)assert.equal(raised,3,'左右とも手先をほっぺの横まで上げる')
  }
}
console.log('POLISH OK 24 maps, controls, construction, boss, link, desk')

import {skillArc} from '../game/skillArc.js'
{
  for(const width of [320,344,360,375,390,430,568,768,1024,1366]){
    for(const height of [320,375,390,480,539,540,568,640,844,1024,1366]){
      const {points,diameter,radius}=skillArc(width,height)
      const r=height<540?Math.round(height*.15):88,base=height<540?18:88
      assert(diameter>=44&&radius>r+diameter/2+4)
      for(const [i,[x,y]] of points.entries()){
        assert.equal(x<0,i<2)
        assert(Math.abs(x)+diameter/2<=width/2-8)
        assert(y+diameter/2<=base+r-4)
        assert(Math.abs(Math.hypot(x,y)-radius)<.00001)
        for(const [u,v] of points.slice(i+1))assert(Math.hypot(u-x,v-y)>diameter+3)
      }
    }
  }
  const spec={...defaultBuild(),guns:[0,3],traps:[2,1]},a=createSim(m,TUNE,spec),b=createSim(m,TUNE,spec)
  const B=a.arsenal,r=a.s.run,base=JSON.stringify(spec)
  assert(!('equip' in B))
  assert(!B.drop(...a.at(a.enemyRoad,11),1))
  assert(!B.drop(...a.at(a.enemyRoad,17),0))
  assert(!B.trap(0,...a.at(a.enemyRoad,14)))
  assert(!B.trap(1,...a.at(a.enemyRoad,20)))
  assert(r.trapCd[0]>0&&r.trapCd[1]>0)
  assert.deepEqual(a.s.turrets.map(t=>t.type),[4,1])
  assert.deepEqual(a.s.traps.map(t=>t.kind),[2,1])
  assert.equal(JSON.stringify(spec),base)
  assert(b.load(a.snap()))
  assert.deepEqual(b.s.run.guns,r.guns)
  assert.deepEqual(b.s.run.traps,r.traps)
  assert.deepEqual(b.s.run.trapCd,r.trapCd)
  assert.deepEqual(r.guns,spec.guns)
  assert.deepEqual(r.traps,spec.traps)
  console.log('ARC OK 110 sizes, four skills, workshop, sync')
}
