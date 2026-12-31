// GPU待ちや実機のFPSと分けて、同じ姿勢で送る三角形と描画回数を測る。
// WebGL不要。島の模型・カメラ・敵の姿勢は本番と共用。
import {mapDetail} from '../game/figure/overview.js'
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
function start(seed,w=390,h=844,kit=defaultBuild()){
  globalThis.innerWidth=w;globalThis.innerHeight=h
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,400)
  const stage={scene,cam,sun:new T.DirectionalLight(),shadowBox(){},renderer:{shadowMap:{},setSize(){}}}
  const map=makeMap(seed),sim=createSim(map,TUNE,kit),S={map,time:.2}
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
    if(mesh.name==='mapGroves'){
      assert.equal(mesh.visible,run.v.view==='kami')
      continue
    }
    const g=mesh.geometry,{position,normal}=g.attributes,idx=g.index.array
    const range=g.drawRange
    const painted=new Set()
    for(let i=range.start;i<range.start+range.count;i+=6)painted.add(idx[i])
    assert.equal(painted.size,range.count/6,'同じ面を重複描画')
    for(let j=0;j<position.count;j+=4){
      if(run.v.view==='kami'&&mapDetail(position.array,j*3))continue
      if(normal.array[j*3+flatAxis]===1)continue
      let left=Infinity,right=-Infinity,low=Infinity,high=-Infinity
      for(let i=j;i<j+4;i++){
        pos.fromBufferAttribute(position,i).applyMatrix4(clip)
        left=Math.min(left,pos.x);right=Math.max(right,pos.x)
        low=Math.min(low,pos.y);high=Math.max(high,pos.y)
      }
      if(left>1||right< -1||low>1||high< -1)continue
      assert(mesh.visible&&range.count>0,'カメラ内に非表示の列')
      assert(painted.has(j),'カメラ内の面が欠けた')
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

// 同じ型の兵が反対からも来る場合。片方で裏に隠れる面も、もう片方では正面になる。
// 中隊長2体を含む24体。さらに表示専用の48体を足しても共有状態は変わらない。
function flank({sim,map}){
  const {s}=sim
  sim.arsenal.add({x:map.cx-2.5,y:map.cy+1.5},1)
  sim.arsenal.add({x:map.cx+2.5,y:map.cy-1.5},2)
  s.run.stations.push({x:map.cx-2.3,y:map.cy+2.5,id:7,level:1})
  s.run.belts.push(0)
  for(let i=0;i<24;i++){
    const j=i>>1,side=i&1?3:0,r=sim.enemyRoad+side,p=2.1+j%6*.76
    const kind=j===0?(i===1?5:4):[0,1,3,1,1,0,3,0][j%8]
    const [x,y]=sim.at(r,p)
    const e={id:s.id++,kind,r,p,hp:120,max:120,freeze:0,
      x:x+(j<6?-.54:.54),y:y+(j<6?.54:-.54),face:side?-2.35:.79}
    if(j)e.style=['soldier','spring','guard','mouse','dog','medic','bomb','mole'][j%8]
    sim.captains.attach(e);s.enemies.push(e)
  }
}
for(const [w,h] of [[768,1024],[1024,768]]){
  const run=start(7,w,h)
  flank(run)
  const raid=sample(run,false,run.map.spawn)
  assert.equal(run.view.count().enemies,24)
  const rims=new Set()
  run.scene.traverseVisible(o=>{if(o.name.startsWith('outline/'))rims.add(o.name)})
  assert(rims.has('outline/enemy')&&rims.has('outline/captain'))
  run.view.loadTest(48)
  const stress=sample(run,false)
  console.log('TWO FRONTS',w,h,JSON.stringify({raid,stress}))
  assert(raid.total<52000&&stress.total<100000&&raid.calls<=88&&stress.calls<=88)
  assert.equal(run.view.count().enemies,72)
  assert.equal(run.sim.s.enemies.length,24)
  run.S.world.dispose()
}

// 調教師・3匹・永続罠2台・乗車。既存の挟撃と同じ画角を使う。
for(const [w,h] of [[768,1024],[1024,768]]){
  const run=start(7,w,h,{hero:5,pets:[7,6,5],traps:[4,7]})
  flank(run)
  const {s}=run.sim
  s.trip.ranks.fill(4)
  const pos=run.map.spawn
  s.traps=[{x:pos.x-3,y:pos.y,pilot:true,kind:4},{x:pos.x+3,y:pos.y,pilot:true,kind:7}]
  s.aides.prick={x:pos.x-3,y:pos.y,until:.14,radius:3.2}
  const kit=sample(run,false,pos)
  console.log('BUDDIES + TWO FRONTS',w,h,JSON.stringify(kit))
  assert.equal(run.view.count().enemies,24)
  assert(kit.total<59000&&kit.calls<96)
  run.S.world.dispose()
}

// 広い視野のまま、同じタネ・同じ24体で、地上→全体図→地上を往復する。
// 途中でカメラを寄せて軽く見せたり、兵や縁を消したりしない。
for(const [w,h] of [[768,1024],[1024,768],[1024,1366],[1366,1024]]){
  const r=start(7,w,h)
  flank(r)
  const ground=sample(r,false,r.map.spawn),{cam}=r
  const edges=()=>[cam.left,cam.right,cam.top,cam.bottom]
  const view=edges()
  assert(Math.abs(cam.right-cam.left-w/48)<1e-6)
  assert(Math.abs(cam.top-cam.bottom-h/48)<1e-6)
  assert.equal(r.view.count().enemies,24)
  checkField(r)
  const sky=sample(r,true,r.map.spawn)
  assert.equal(r.view.count().enemies,2)
  checkField(r)
  sample(r,false,r.map.spawn)
  assert.deepEqual(edges(),view)
  assert.equal(r.view.count().enemies,24)
  checkField(r)
  console.log('TABLET',w,h,JSON.stringify({ground,sky}))
  const pro=Math.min(w,h)>=1024
  assert(ground.total<(pro?54000:43000)&&ground.calls<=(pro?94:80))
  assert(sky.total<102000&&sky.calls<=114)
  const forest=r.scene.getObjectByName('mapGroves')
  assert(!forest.visible)
  const version=()=>r.S.world.group.children.map(o=>o.geometry.index.version)
  const versions=version()
  const {x,y}=r.map.spawn
  for(let i=1;i<=4;i++){
    r.set(false,x+i*.09,y+i*.09);r.frame()
    assert.deepEqual(version(),versions,'小さな移動で地形を再送')
  }
  checkField(r)
  r.set(false,x+1.1,y+1.1);r.frame()
  assert.notDeepEqual(version(),versions)
  checkField(r)
  for(const angle of [28,54]){
    r.v.C.setAngles(0,angle)
    r.v.C.follow(r.k.model.position,1)
    r.frame()
    checkField(r)
  }
  r.set(true,x,y);r.frame(true)
  const old=forest.geometry.drawRange.count
  const stable=version()
  r.frame(true)
  assert.deepEqual(version(),stable,'地図を見ている間は再送しない')
  const tree=r.map.natural.find(o=>o.site==null)
  r.sim.life.crash([{x:tree.x,y:tree.y,r:1}])
  r.frame(true)
  assert(forest.geometry.drawRange.count<old&&forest.visible,'崩れた木を消す')
  const next=createSim(makeMap(7),TUNE,defaultBuild())
  r.view.reset();r.view.draw(next,1/60,null,true)
  assert.equal(forest.geometry.drawRange.count,old,'同じタネの再戦で木を戻す')
  r.S.world.dispose()
}
