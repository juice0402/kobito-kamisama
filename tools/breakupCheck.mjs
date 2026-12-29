// 実戦の模型で、死亡・圏外・全体図・交換・寿命を区別する。
import assert from 'node:assert/strict'
import {T} from '../engine/core.js'
import {figureView} from '../game/figure/stage.js'
import {makeMap} from '../game/mapgen.js'
import {createSim} from '../game/sim.js'
import {TUNE} from '../game/data/tune.js'
const map=makeMap(7),S={map,time:0},k={...map.spawn,face:0,moving:0,mates:[]}
const stage={scene:new T.Scene(),cam:new T.OrthographicCamera(-8,8,11,-11,.01,160),sun:{}}
stage.cam.position.set(0,45,30)
stage.cam.lookAt(0,0,0)
stage.cam.updateMatrixWorld()
const sim=createSim(map,TUNE),{s,arsenal:B}=sim,view=figureView(stage,S,k)
S.world=view.build(map)
view.reset()
const draw=(sky=false)=>{
  S.time+=.05;view.draw(sim,.05,null,sky)
  return view.count().loose
}
const rims=style=>{
  let n=0
  stage.scene.traverseVisible(o=>{if(o.name==='outline/'+style)n+=o.count})
  return n
}
const ctx={kx:k.x,ky:k.y,bx:k.x,by:k.y}
const soldier=(kind,x=0)=>{
  const e={r:0,id:s.id++,kind,p:8,x:k.x+x,y:k.y+2,hp:5,max:5,freeze:1}
  sim.captains.attach(e);s.enemies.push(e)
  return e
}
const e=soldier(0),captain=soldier(4,2)
const packed=JSON.stringify(sim.snap())
assert.equal(draw(),0)
assert(rims('enemy')>1&&rims('wild')>0&&rims('captain')>0)
assert.equal(S.world.group.children[0].material.userData.focus.value,1)
assert.equal(draw(true),0)
assert.equal(rims('enemy')+rims('captain')+rims('wild'),0)
assert.equal(S.world.group.children[0].material.userData.focus.value,0)
assert(rims('map')>0&&view.count().enemies===1)
assert.equal(draw(),0)
assert.equal(JSON.stringify(sim.snap()),packed)
e.x+=100
assert.equal(draw(),0)
e.x-=100
draw()
e.hp=0;captain.hp=0
sim.step(.05,ctx)
assert.equal(s.ev.filter(o=>o.k==='die').length,2)
assert(draw()>=8&&rims('enemy')===0)
assert.equal(draw(true),0)
draw()
const mouse=s.farm.camps[0].toys[0]
mouse.hp=0;sim.farm.finish()
assert(draw()>=2)
for(let i=0;i<15;i++)draw()
assert.equal(view.count().loose,0)
for(let t=1;t<=3;t++)B.add({x:k.x+2*t,y:k.y},t)
draw()
const replaced=B.next()
B.add({x:k.x-3,y:k.y},4)
assert(!s.turrets.includes(replaced)&&draw()>=4)
assert.equal(draw(true),0)
// 最初の一歩で進んだ分も含め、期限の直前と直後を描く。
s.t=B.units()[0].expires-.05
draw()
sim.step(.05,ctx)
assert(draw()>=12&&B.count()===0)
for(let i=0;i<15;i++)draw()
assert.equal(view.count().loose,0)
for(let i=0;i<24;i++)soldier(i%2,i%5-2)
draw()
for(const e of s.enemies)e.hp=0
sim.step(.05,ctx)
const count=draw()
assert.equal(count,24,'大群では1体につき胴体1個。途中で部品枠を使い切らない')
assert.equal(view.count().parts,0,'同時撃破の金の火花は省く')
for(let i=0;i<17;i++){
  draw()
  stage.scene.traverseVisible(o=>{
    if(o.isInstancedMesh)assert(o.instanceMatrix.array.every(Number.isFinite))
  })
}
assert.equal(view.count().loose,0)
view.reset()
assert.equal(draw(),0)
S.world.dispose()
console.log('BREAKUP OK 20s, swap, bodies, visibility, reset, peak',count)
