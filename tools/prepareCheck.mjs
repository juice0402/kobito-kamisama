// ホーム→下見→出撃。計時の速さではなく、取り消し・同一性と組み立て回数を点検。
import assert from 'node:assert/strict'
import {T} from '../engine/core.js'
import {TUNE} from '../game/data/tune.js'
import {makeMap} from '../game/mapgen.js'
import {islandLoader} from '../game/figure/prepare.js'
import {fieldPlan,buildField} from '../game/figure/field.js'
import {bodyFor,reserveArmy} from '../game/figure/army.js'
import {paint} from '../game/figure/batch.js'

const tune={...TUNE},scene=new T.Scene(),p=paint({scene,sun:new T.DirectionalLight()})
const tasks=new Set()
function later(fn){tasks.add(fn);return ()=>tasks.delete(fn)}
function tick(){
  const fn=tasks.values().next().value
  assert(fn);tasks.delete(fn);fn({timeRemaining:()=>0})
}
function drain(){
  let n=0
  while(tasks.size){assert(++n<1000);tick()}
  return n
}
let enabled=true,current,starts=0
const view={plan(map){starts++;return fieldPlan(scene,map,p)}}
const loader=islandLoader(tune,view,()=>current,()=>enabled,later)
const initial=scene.children.length
assert.equal(starts,0)
const stale=loader.preview(12),old=tasks.values().next().value
tick()
const selected=loader.preview(7)
assert.notEqual(selected,stale)
old({timeRemaining:()=>0})
assert.equal(loader.preview(7),selected)
assert.equal(tasks.size,1)
assert.equal(starts,2)
for(let i=0;i<5;i++)tick()
const a=loader.take(7)
assert.equal(a.map,selected)
assert.equal(a.plan.ready,false)
assert(!tasks.size)
function same(job){
  const ref=buildField(new T.Scene(),makeMap(job.map.seed),p)
  const world=buildField(scene,job.map,p,job.plan)
  assert.equal(world.group.children.length,ref.group.children.length)
  for(const [i,child] of world.group.children.entries()){
    const g=child.geometry,b=ref.group.children[i].geometry
    assert.deepEqual(g.index.array,b.index.array)
    for(const k of ['position','color','normal'])assert.deepEqual(g.attributes[k].array,b.attributes[k].array)
  }
  assert.deepEqual(world.props,ref.props)
  assert.deepEqual(world.sea,ref.sea)
  ref.dispose()
  world.terrainKey=job.key
  return world
}
current=same(a)
assert.equal(scene.children.length,initial+1)
const retry=loader.preview(7)
assert.notEqual(retry,selected)
assert(!tasks.size)
assert.equal(loader.take(7).plan,null)
assert.equal(starts,2)
current.dispose();current=null
loader.preview(37)
const steps=drain()
assert(steps>20)
assert.equal(initial,scene.children.length)
const ready=loader.take(37)
assert(ready.plan.ready)
same(ready).dispose()
const canceled=loader.preview(9)
enabled=false;tick();enabled=true
assert.notEqual(canceled,loader.take(9).map)
loader.preview(3);drain()
const drill=loader.take(30)
assert.equal(drill.map.seed,30)
assert.equal(drill.plan,null)
same(drill).dispose()
const direct=loader.take(7)
assert.equal(direct.plan,null)
same(direct).dispose()
const wrong=loader.preview(7)
tune.roadBend+=.2
assert.notEqual(wrong,loader.take(7).map)
assert.equal(tasks.size,0)
assert.equal(scene.children.length,initial)

// 型を予約しても表示や試合の進行に触れず、準備前に描画しても作り直さない。
const wave={units:[0,1,3,4,4],area:1}
const reserved=[]
const queue=reserveArmy({prepare(...args){reserved.push(args);p.prepare(...args)}},later)
queue.next(wave,false)
const count=drain()
assert(count>=12)
assert.equal(scene.children.length,initial)
assert.equal(reserved.filter(v=>v[0]==='officer4').length,1)
queue.next({...wave},false)
assert.equal(tasks.size,0)
queue.next(wave,true)
assert.equal(drain(),1)
assert.equal(reserved.at(-1)[2],'map')
queue.next({units:[5,6]},true)
queue.reset();assert(!tasks.size)
assert.equal(bodyFor(0,null,'soldier'),bodyFor(0,null))
const cam=new T.OrthographicCamera(-10,10,10,-10,.1,100)
cam.position.set(0,14,15);cam.lookAt(0,0,0);cam.updateMatrixWorld()
const stage={scene:new T.Scene(),cam,sun:new T.DirectionalLight()}
const painter=paint(stage),root=stage.scene.children.at(-1)
let built=0,created=0
root.addEventListener('childadded',()=>created++)
const model=bodyFor(0),build=s=>{built++;model.build(s)}
function many(n){
  painter.rimPlane();painter.watch('enemy')
  for(let i=0;i<n;i++){
    painter.at(i/36,0,0,.1*i)
    painter.add(model.id,build)
  }
  painter.watch();painter.flush()
  const visible=root.children.filter(m=>m.visible)
  assert.equal(visible.length,n?2:0)
  for(const m of visible)assert.equal(m.count,n)
}
painter.prepare(model.id,build,'enemy')
many(72);many(1);many(0);many(72)
assert.equal(built,1)
assert.equal(root.children.length,2)
assert.equal(created,2)
many(144)
assert.equal(created,4)
assert.equal(built,1)
console.log('PREPARE OK',steps,'steps,',count,'models, 72 bodies + rims = 2 batches')
