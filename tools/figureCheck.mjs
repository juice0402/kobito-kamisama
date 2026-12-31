// 同梱の Three.js で型と行列を検査。WebGL コンテキスト不要。
import './toyDetailCheck.mjs'
import './voxelCheck.mjs'
import './polishCheck.mjs'
import './breakupCheck.mjs'
import './focusCheck.mjs'
import './atmosphereCheck.mjs'
import './fieldReadability.mjs'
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
import {timetable} from '../game/itinerary.js'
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
for(let i=-1;i<=8;i++)s.turrets.push({type:i,x:k.x+i*.41,y:k.y,a:.4,up:true,flash:.214,expires:s.t+TUNE.mobileLife})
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
// 本物の箱の開閉、4体の関節、8攻撃の予告から着地まで。視点切替で模型を使い回す。
globalThis.innerWidth=390;globalThis.innerHeight=844
view.loadTest(0)
function frame(run,sky){
  S.time+=.05
  view.draw(run,.05,null,sky)
  scene.traverseVisible(o=>{
    if(o.isInstancedMesh)assert(o.instanceMatrix.array.subarray(0,o.count*16).every(Number.isFinite))
  })
}
// 同じ描画器で全12種の投下、連携、帰り便を見比べる。
{
  const run=createSim(map,TUNE),a=run.s
  view.reset()
  for(let j=0;j<6;j++){
    // 表の実時刻に合わせる。固定秒のスナップで着地後を飛ばさない。
    a.t=timetable(map.seed)[j].at+.75
    run.life.mail.tick(.05,map.spawn)
    const v=run.life.mail.live
    assert(v)
    frame(run,false);frame(run,true)
    a.t+=2;run.arsenal.add(v.spots[0],-1)
    run.life.mail.tick(.05,v.spots[1]);assert(v.duo)
    a.t+=2;frame(run,true);frame(run,false)
    a.t+=2.15;run.life.mail.tick(.05,map.spawn);frame(run,true)
  }
  view.reset()
}
for(const e of s.enemies)if(e.cap)e.cap.time=.4
frame(sim,false)
for(const e of s.enemies)if(e.cap)e.cap.active=.91
frame(sim,false)
for(let i=0;i<4;i++){
  const run=createSim(map,TUNE),p=run.posts.look(i)
  view.reset()
  Object.assign(k,{x:p.x,y:p.y})
  for(let j=0;j<220;j++){
    run.step(.05,{kx:p.x,ky:p.y,bx:p.x,by:p.y})
    if(j%11===0||j%11===1)frame(run,j%11===1)
  }
  assert.equal(run.s.trip.impact.move,5+['ruins','ice','jungle','lava'].indexOf(run.regions[i]))
}
{
  const run=createSim(map,TUNE)
  view.reset()
  run.s.t=TUNE.roverFirst
  run.life.tick(.05,run.home)
  const q=run.life.scout.camp.toys[0]
  Object.assign(k,{x:q.x,y:q.y})
  frame(run,false)
  const n=map.ridges[1]
  Object.assign(k,{x:n.x,y:n.y})
  frame(run,false)
  run.life.crash([{...n,r:1}])
  frame(run,false);frame(run,true)
  run.life.tick(.05,k)
  frame(run,false)
  const site=run.resNodes[0]
  run.s.res.fill(20)
  assert.equal(run.build(site.x,site.y,5),'')
  const p=run.roam.mark({x:site.x+1.6,y:site.y})
  const e={id:run.s.id++,r:run.enemyRoad,kind:13,hp:35,max:35,freeze:0,...p}
  run.captains.attach(e);run.roam.leave(e);run.s.enemies.push(e)
  Object.assign(k,{x:e.x,y:e.y})
  run.s.t=150
  for(let j=1;j<=3;j++){
    run.life.surge.tick()
    assert.equal(run.life.surge.mode,j)
    frame(run,false);frame(run,true)
    run.s.t=run.life.surge.end
  }
}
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

// 背景を読む順序と画面回転の競合。実画像と WebGL は figureCheck.py で確認。
import {roomArt} from '../game/figure/roomArt.js'
{
  const images=[],original=globalThis.Image
  globalThis.Image=class {
    constructor(){ images.push(this) }
    finish(){
      const wide=this.src.endsWith('atelierWide.webp')
      this.width=wide?2016:1296
      this.height=wide?1152:1728
      this.onload()
    }
  }
  try{
    const draw=roomArt(),portrait=()=>draw(390,844,.64,false,60),landscape=()=>draw(1024,768,.63,false,78)
    portrait();landscape();portrait()
    images[2].finish()
    const first=portrait()
    images[1].finish();images[0].finish()
    assert.equal(portrait(),first,'古い読み込みで背景が入れ替わる')
    assert(first.image.src.endsWith('/art/atelier.webp'))
    let released=0
    first.addEventListener('dispose',()=>released++)
    assert.equal(landscape(),first,'横の背景を待つ間に机が消える')
    images.at(-1).finish()
    const next=landscape()
    assert.equal(released,1)
    assert(next.image.src.endsWith('/art/atelierWide.webp'))
    for(const [w,h] of [[320,480],[390,844],[768,1024],[1024,768],[844,390]]){
      for(const short of [true,false]){
        const start=images.length, show=()=>draw(w,h,short ? .32 : .63,short,55)
        show()
        if(images.length>start)images.at(-1).finish()
        const texture=show(), {repeat:r,offset:o,image:im}=texture
        assert.equal(show(),texture,'静止画を描画ごとに作り直す')
        assert(o.x>=0&&o.y>=0&&o.x+r.x<=1.00001&&o.y+r.y<=1.00001)
        assert(Math.abs(r.x*im.width/(r.y*im.height)-w/h)<1e-6,'机が伸びる')
        assert((o.y+r.y-.5)/r.y<texture.userData.foot,'模型が机より上に浮く')
      }
    }
    const fallback=roomArt()
    fallback(390,844,.64,false,60)
    images.at(-1).onerror()
    images.at(-1).finish()
    assert(fallback(390,844,.64,false,60).image.src.endsWith('atelierWide.webp'))
    console.log('ATELIER OK')
  }finally{
    if(original===undefined)delete globalThis.Image
    else globalThis.Image=original
  }
}
