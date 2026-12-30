// GPU待ちや実機のFPSと分けて、同じ姿勢で送る三角形と描画回数を測る。
// WebGL不要。島の模型・カメラ・敵の姿勢は本番と共用。
import {T} from '../engine/core.js'
import {makeMap} from '../game/mapgen.js'
import {figureView} from '../game/figure/stage.js'
import {createSim} from '../game/sim.js'
import {TUNE} from '../game/data/tune.js'
import {createViews} from '../game/views.js'
import {createKobito} from '../game/kobito.js'
import {defaultBuild} from '../game/data/builds.js'
import assert from 'node:assert/strict'

globalThis.document={documentElement:{}}
globalThis.getComputedStyle=()=>({getPropertyValue:n=>({'--top-h':innerHeight<=660?56:62,'--bot-h':innerHeight<540?141:innerHeight<=660?150:innerWidth>=680?186:172}[n]||0)})
function start(seed,w=390,h=844){
  globalThis.innerWidth=w;globalThis.innerHeight=h
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,400)
  const stage={scene,cam,sun:new T.DirectionalLight(),shadowBox(){},renderer:{shadowMap:{},setSize(){}}}
  const map=makeMap(seed),sim=createSim(map,TUNE,defaultBuild()),S={map,time:.2}
  const k=createKobito(scene,()=>map,()=>S.world,true),view=figureView(stage,S,k)
  const v=createViews(stage,{clientWidth:w,clientHeight:h,parentElement:{classList:{toggle(){}},style:{setProperty(){}}}},TUNE)
  S.world=view.build(map);view.reset();k.reset();k.equip(sim.s.run.pets);v.setMap(map)
  const set=(sky,x=k.x,y=k.y)=>{
    k.x=x;k.y=y;k.draw(0);v.set(sky?'kami':'kobito',k.model.position)
    cam.updateMatrixWorld()
  }
  const frame=(sky=false)=>{S.time+=1/60;view.draw(sim,1/60,null,sky)}
  return {S,k,frame,v,view,sim,map,scene,cam,set}
}

function cost({scene}){
  let ground=0,actors=0,calls=0
  scene.traverseVisible(o=>{
    if(!o.isMesh)return
    const g=o.geometry,r=g.drawRange
    const count=Math.min(r.count,g.index.count-r.start)
    assert(count>=0&&count%3===0)
    if(!count)return
    if(o.isInstancedMesh)actors+=count/3*o.count
    else ground+=count/3
    calls++
  })
  return {ground,actors,calls,total:ground+actors}
}

function crowd({sim,k,set}){
 const {s}=sim,[x,y]=sim.at(0,9)
 set(false,x,y)
 for(let i=0;i<24;i++){
   const kind=i===0?2:i===1?4:i%3===0?3:i%2,p=9.3+(i%8)*.57,[ex,ey]=sim.at(0,p)
   const e={id:s.id++,kind,r:0,p,hp:120,max:120,x:ex,y:ey,freeze:0}
   sim.captains.attach(e);s.enemies.push(e)
 }
 sim.arsenal.add({x:x+1,y},1);sim.arsenal.add({x:x-1,y},2)
 s.run.stations.push({x:x-2.3,y,id:7,level:1});s.run.belts.push(0)
}

// 視点を変えて同じ地形に戻した時、隠れた区画が残らないこと。
function sample(run,sky,position){
  const {sim,set,frame}=run,before=JSON.stringify(sim.snap())
  if(position)set(sky,position.x,position.y)
  for(let n=0;n<8;n++)frame(sky)
  assert.equal(JSON.stringify(sim.snap()),before)
  return cost(run)
}
const a=start(7)
const home=sample(a,false,a.map.spawn)
const breeze=a.scene.getObjectByName('islandBreeze')
assert(breeze.visible&&breeze.geometry.drawRange.count<=96*3)
const paper=breeze.geometry.drawRange.count/3
crowd(a)
const battle=sample(a,false)
assert(!breeze.visible)
a.view.loadTest(48)
const stress=sample(a,false)
assert(!breeze.visible)
const map=sample(a,true,a.map.spawn)
assert(!breeze.visible)
assert.equal(a.view.count().enemies,2)
a.view.loadTest(0)
console.log('DRAW BUDGET',JSON.stringify({home,battle,stress,map,paper}))
assert(home.total<30000&&battle.total<59000&&stress.total<120000&&map.total<120000)
assert(home.calls<55&&battle.calls<93&&stress.calls<96&&map.calls<112)
assert(stress.actors>battle.actors&&battle.actors>home.actors)
a.S.world.dispose()

// 地形の索引は南から見える面、東から見える面の順。
// 省いた区画や面が正面を向き、かつ画面に入っていないかを検査。
function checkField(run){
  const {cam,S}=run
  const clip=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  const pos=new T.Vector3(),m=clip.elements
  const side=Math.abs(m[8])>.001
  const flatAxis=side?2:0
  for(const mesh of S.world.group.children){
    const g=mesh.geometry,{position,normal}=g.attributes,idx=g.index.array
    const range=g.drawRange
    for(let j=0;j<position.count;j+=4){
      if(normal.array[j*3+flatAxis]===1)continue
      let left=Infinity,right=-Infinity,low=Infinity,high=-Infinity
      for(let i=j;i<j+4;i++){
        pos.fromBufferAttribute(position,i).applyMatrix4(clip)
        left=Math.min(left,pos.x);right=Math.max(right,pos.x)
        low=Math.min(low,pos.y);high=Math.max(high,pos.y)
      }
      if(left>1||right< -1||low>1||high< -1)continue
      assert(mesh.visible&&range.count>0,'カメラ内に非表示の列')
      assert(idx[range.start]<=j&&idx[range.start+range.count-1]>=j,'カメラ内に列の切れ目')
    }
    if(mesh.visible)for(let i=range.start;i<range.start+range.count;i+=6){
      assert.notEqual(normal.array[idx[i]*3+flatAxis],1,'横を向いた面が残っている')
    }
  }
}
for(const [w,h] of [[390,844],[844,390],[768,1024]]){
  const t=start(37,w,h)
  const {map:m}=t
  for(const p of [m.spawn,...m.capes,...m.mills.map(q=>({x:q.mx,y:q.y})),...m.coves]){
    sample(t,false,p);checkField(t)
  }
  sample(t,true,m.spawn);checkField(t)
  sample(t,false,m.spawn);checkField(t)
  t.S.world.dispose()
}
console.log('FIELD CLIP OK')
