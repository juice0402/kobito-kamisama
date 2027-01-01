// 予告はすべて地面。重なる円の濃さ・抜け道・時計の向き・画面を切り替えた時の片付け。
import assert from 'node:assert/strict'
import {T} from '../engine/core.js'
import {TUNE} from '../game/data/tune.js'
import {groundFx} from '../game/figure/groundFx.js'
import {targetRings,counter} from '../game/finishView.js'
import {zones} from '../game/royals.js'
import {battleFx} from '../game/battleFx.js'
import {makeMap} from '../game/mapgen.js'
import {createSim} from '../game/sim.js'

const scene=new T.Scene(),C={s:40,yaw:0},ground=groundFx(scene,C),world={toWorld:(x,y)=>[x-20,y-30]}
const mesh=scene.getObjectByName('groundFx')
assert(!mesh.visible&&mesh.material.depthTest&&!mesh.material.depthWrite&&mesh.material.transparent)
function draw(fn){
  ground.begin(world)
  fn()
  ground.end()
  const {index,attributes:{position:p,color:c},drawRange:{count}}=mesh.geometry
  assert.equal(mesh.visible,count>0)
  for(let j=0;j<count;j++){
    const k=index.getX(j)
    assert(Number.isFinite(p.getX(k)+p.getZ(k)+c.getW(k)))
    assert(Math.abs(p.getY(k)-.06)<1e-6,'床の高さだけを使う')
  }
  return {index,p,c,count}
}
// 三角形の表を通った回数。小さい円の重なりを2回描くと色が沈む。
function layers({index,p,c,count},x,z){
  let n=0
  function side(i,j){
    return (p.getZ(j)-p.getZ(i))*(x-p.getX(i))-(p.getX(j)-p.getX(i))*(z-p.getZ(i))
  }
  for(let j=0;j<count;j+=3){
    const a=index.getX(j),b=index.getX(j+1),d=index.getX(j+2)
    if(c.getW(a)<.5&&side(a,b)>0&&side(b,d)>0&&side(d,a)>0)n++
  }
  return n
}
const at={x:20,y:30}
for(const rage of [0,4])for(let move=1;move<=8;move++){
  const w={...at,from:{x:18.5,y:26},to:at,ang:.41,move,form:(move-1)%4+rage,r:move===8?.88:1.4,duration:2,left:.8}
  const areas=zones(w)
  const data=draw(()=>targetRings(null,w,{ground},ground.ring))
  assert(data.count>0)
  for(let u=-5.103;u<5.2;u+=.37)for(let v=-5.19;v<5.2;v+=.37){
    const gap=Math.min(...areas.map(o=>Math.hypot(u+20-o.x,v+30-o.y)-o.r))
    if(Math.abs(gap)>.01)assert.equal(layers(data,u,v),+(gap<0),'判定と違う予告 技'+move)
  }
  if(move===8)assert.equal(layers(data,.1,.2),0,'複線の間は安全')
}
const concentric=draw(()=>ground.area([{...at,r:2},{...at,r:1},{...at,r:2}],.4))
assert.equal(layers(concentric,.2,.1),1)
for(const yaw of [0,Math.PI/2]){
  C.yaw=yaw
  const {p,c,count}=draw(()=>counter(null,at,1,null,ground.ring,true))
  assert(count>0&&c.getZ(0)>0)
  assert(Math.abs(p.getX(0)+Math.sin(yaw)*2.53)<.06&&Math.abs(p.getZ(0)+Math.cos(yaw)*2.53)<.06)
}
const many=()=>{for(let i=0;i<40;i++)ground.area([{x:i,y:30,r:1.35}],.7)}
const stress=draw(many)
assert(stress.count>6000&&stress.p===draw(many).p&&scene.children.length===1)
draw(()=>{})

// 既存の戦闘表示を通して点検。2D側には危険色と時計を出さない。
const map=makeMap(7),sim=createSim(map,TUNE),{s}=sim,live=new T.Scene(),{x,y}=map.spawn
const S={playing:true,view:'kobito',role:'kobito',time:0,world,map,solo:true}
Object.assign(s.run,{heroX:x,heroY:y})
const original={}
for(const [key,value] of Object.entries({innerWidth:390,innerHeight:844,document:{querySelector:()=>null},window:{}})){
  original[key]=globalThis[key]
  globalThis[key]=value
}
try{
  const off=()=>{},ctx=new Proxy({globalAlpha:1,getLineDash:()=>[],measureText:()=>({width:40})},{
    get:(t,k)=>t[k]??off,
    set(t,k,v){
      if(k==='fillStyle'||k==='strokeStyle')assert(!/218,12,48|#da0c30|#fff4e7|#942039|#8ffadd/i.test(v),'2Dに予告が残った')
      t[k]=v;return true
    }
  })
  const canvas=ctx.canvas={width:390,height:844,getContext:()=>ctx}
  const views={C:{s:36,yaw:0,project:p=>[195+(p.x+20-x)*36,330+(p.z+30-y)*25-p.y*27]}}
  const drawFx=battleFx(canvas,S,views,live),fx=live.getObjectByName('groundFx')
  function red(){
    const snap=JSON.stringify(sim.snap())
    drawFx(sim,.02)
    assert.equal(JSON.stringify(sim.snap()),snap)
    if(!fx.visible)return false
    const g=fx.geometry,c=g.attributes.color
    for(let i=0;i<g.drawRange.count;i+=3){
      const k=g.index.getX(i)
      if(c.getX(k)>.66&&c.getY(k)<.01&&c.getW(k)<.5)return true
    }
    return false
  }
  const e={x,y,r:sim.enemyRoad,p:9,id:100,hp:4,max:4,kind:0,style:'dog',tell:{x,y,r:1.33,left:.3}}
  s.enemies.push(e)
  assert(red(),'通常兵')
  S.view='kami';assert(!red(),'全体図に通常兵の位置を漏らさない')
  S.view='kobito';s.enemies.length=0
  const c=s.farm.camps.find(q=>q.toys.length>0&&q.kind<6)
  Object.assign(c,{x,y})
  Object.assign(c.toys[0],{x,y,tell:e.tell,scout:true})
  assert(red(),'ワイルドトイ')
  c.toys[0].tell=null
  Object.assign(e,{kind:4,tell:null});sim.captains.attach(e);e.cap.time=.5
  s.enemies.push(e)
  assert(red(),'中隊長')
  e.cap.active=1;assert(red())
  s.enemies.length=0
  s.trip.warning={x,y,r:2,form:0,left:.6,duration:2}
  for(S.view of ['kobito','kami'])assert(red(),'ボス')
  s.trip.warning=null
  assert(!red(),'終了した予告は残さない')
  drawFx.clear();assert(!fx.visible)
}finally{
  for(const [key,value] of Object.entries(original)){
    if(value===undefined)delete globalThis[key]
    else globalThis[key]=value
  }
}
console.log('GROUND OK：8技×通常・怒り、範囲の重なり、反撃、通常兵、中隊長、ワイルドトイ、2視点・再使用')
