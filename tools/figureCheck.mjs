// 同梱の Three.js で型と行列を検査。WebGL コンテキスト不要。
import './voxelCheck.mjs'
import assert from 'node:assert/strict'
import {T} from '../engine/core.js'
import {Shape} from '../game/figure/shape.js'
import {makeKing} from '../game/figure/king.js'
import {makeRoyal} from '../game/figure/regents.js'
import {grove} from '../game/figure/field.js'
import {hero} from '../game/figure/cast.js'
import {soldier,mitten,boot,key,leader,dress} from '../game/figure/toys.js'
import {turret,gunBase} from '../game/figure/workshop.js'
import {figureView} from '../game/figure/stage.js'
import {createSim} from '../game/sim.js'
import {makeMap} from '../game/mapgen.js'
import {TUNE} from '../game/data/tune.js'
import {defaultBuild} from '../game/data/builds.js'

function size(draw){
  let total=0
  const add=(name,build)=>{
    const s=new Shape()
    build(s)
    assert(s.pos.every(Number.isFinite)&&s.norm.every(Number.isFinite)&&s.col.every(Number.isFinite),name)
    assert(s.ind.every(i=>i>=0&&i<s.pos.length/3),name)
    total+=s.triangles
  }
  draw({at(){},shade(){},add})
  return total
}
const king=makeKing(false),geometry=king.parts.map(p=>p.shape)
const tris=model=>model.parts.reduce((n,p)=>n+p.shape.triangles,0)
for(let id=1;id<=3;id++){
  const close=makeRoyal(id),far=makeRoyal(id,true)
  console.log('ROYAL',id,tris(close),tris(far))
  assert(tris(close)<=10000&&tris(far)<tris(close))
  for(const rig of [close,far]){
    const pose=action=>{
      rig.pose(1,2,.85,action,.15)
      return rig.parts.flatMap(p=>p.matrix.elements)
    }
    const a=pose(0),b=pose(.71)
    assert(a.every(Number.isFinite)&&b.every(Number.isFinite))
    assert.notDeepEqual(a,b)
  }
}
const pose=t=>{king.pose(1,.4,1,t,0);return king.parts.map(p=>p.matrix.toArray())}
assert.notDeepEqual(pose(0),pose(.65))
assert(geometry.every((s,i)=>king.parts[i].shape===s))
const costs={
  king:tris(king),overview:tris(makeKing(true)),
  kobito:size(p=>hero(p,{moving:1,face:0},0,0,0,false,0)),
  guard:size(p=>{p.add('body',s=>soldier(s,'soldier'));p.add('key',key)
    for(let i=0;i<2;i++){p.add('foot',boot);p.add('arm',mitten)}}),
  tin:size(p=>{p.add('tin',s=>leader(s,4));dress(p,{kind:4,cap:{}},1);p.add('key',key)
    for(let i=0;i<2;i++){p.add('foot',boot);p.add('arm',mitten)}}),
  gun:size(p=>{p.add('gun',s=>turret(s,1));p.add('base',s=>gunBase(s,1))}),
  tree:size(p=>p.add('tree',s=>grove(s,'tree')))
}
console.log('FIGURE triangles',JSON.stringify(costs))
assert(costs.king<10000&&costs.overview<costs.king&&costs.tin<3000)
assert(costs.kobito<=4000&&costs.guard<=800&&costs.gun<=1500&&costs.tree<=200)

const scene=new T.Group(),stage={renderer:{shadowMap:{}},scene,sun:{},cam:new T.Group()}
// 合成カメラは視線を水平にし、全モデルを検査する。
const map=makeMap(7),sim=createSim(map,TUNE,defaultBuild()),s=sim.s,S={map,time:.3}
const k={...map.spawn,moving:.63,face:0,mates:[]},view=figureView(stage,S,k)
S.world=view.build(map);view.reset()
for(let i=0;i<14;i++){
  const e={x:k.x,y:k.y-2,kind:i,id:s.id++,r:0,p:9,face:.2,hp:12,max:12,freeze:0}
  sim.captains.attach(e);s.enemies.push(e)
}
for(let i=-1;i<=8;i++)s.turrets.push({type:i,x:k.x+i*.41,y:k.y,a:.4,up:true,flash:.214})
for(let i=0;i<28;i++)s.run.stations.push({x:k.x+i*.19,y:k.y+1,id:i,level:1})
view.loadTest(48)
const before=JSON.stringify(sim.snap())
for(const sky of [false,true,false]){
  for(let j=0;j<4;j++){S.time+=.05;view.draw(sim,.05,null,sky)}
  const n=view.count()
  assert.equal(n.enemies,sky?11:62)
  assert.equal(n.stress,48)
  if(sky)assert(!n.wild)
  scene.traverseVisible(o=>{
    if(!o.isMesh)return
    const g=o.geometry
    assert(g.attributes.position.array.every(Number.isFinite))
    if(o.isInstancedMesh)assert(o.instanceMatrix.array.every(Number.isFinite))
    assert(g.index.array.every(i=>i<g.attributes.position.count))
  })
}
assert.equal(JSON.stringify(sim.snap()),before)
s.farm.big={kind:12,cold:true,toys:[{x:4,y:4,slot:0,hp:1,max:1}]}
view.draw(sim,.05,null,true)
assert.equal(view.count().wild,1)
S.world.dispose()
console.log('FIGURE OK')

import {showroom} from '../game/figure/showcase.js'
import {entries} from '../game/data/collection.js'
{
  const draw=showroom()
  for(const entry of [null,...entries]){
    const {scene,cam}=draw({w:390,h:844,t:2.1,entry,view:entry?'album':'home',yaw:.26,zoom:1,skin:1,setup:defaultBuild()})
    assert(cam.projectionMatrix.elements.every(Number.isFinite))
    let total=0
    scene.traverseVisible(m=>{
      if(!m.isMesh)return
      total+=m.count
      assert(m.instanceMatrix.array.every(Number.isFinite),entry?.name)
    })
    assert(total>1,entry?.name)
    if(entry?.group==='hero'){
      const at=new T.Matrix4()
      scene.traverseVisible(m=>{
        if(m.isMesh)for(let n=0;n<m.count;n++){
          m.getMatrixAt(n,at)
          assert(Math.abs(at.elements[12])<1,'展示の模型を台座の中央へ')
        }
      })
    }
  }
  console.log('ROOM OK',entries.length)
}
