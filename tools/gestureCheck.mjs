// 成功した操作と実際の特技だけでポーズを変える。写しと操作の座標は表示前後で一致。
import './entranceCheck.mjs'
import assert from 'node:assert/strict'
import {makeMap} from '../game/mapgen.js'
import {createSim} from '../game/sim.js'
import {TUNE} from '../game/data/tune.js'
import {gestures} from '../game/figure/gestures.js'
import {hero} from '../game/figure/cast.js'
import {companions} from '../game/figure/gearView.js'
import {harvest} from '../game/figure/harvest.js'
import {toyClicks} from '../game/battleFx.js'
import {blastTime} from '../game/figure/impacts.js'

const map=makeMap(7),[x,y]=map.roads[3].pts[8],digs=harvest(),moves=gestures()
const finite=(...args)=>assert(args.every(Number.isFinite),'姿勢 '+args.join())
let pose
const scene={at(...args){finite(...args);pose=args},shade:finite,add(key,build,...args){
  finite(...args);drawn.push({key,pose,args})
}}
const drawn=[],first=key=>drawn.find(item=>item.key===key)
function frame(sim,dt=0,still=false){
  const {s}=sim
  s.t+=dt
  const k={x,y,face:0,moving:.27,mates:s.run.pets.map((id,j)=>({id,x:x+j,y:y+1,face:0}))}
  const snapshot=JSON.stringify(sim.snap()),raw=JSON.stringify(k)
  const active=moves.step(sim,digs,still)
  drawn.length=0
  hero(scene,k,0,0,1,false,0,0,active)
  companions(scene,sim,k,x,y,()=>true,false,still,1,active)
  assert.equal(JSON.stringify(k),raw)
  assert.equal(JSON.stringify(sim.snap()),snapshot)
  s.ev.length=0
  return active
}
{
  const sim=createSim(map,TUNE,{guns:[1,0],traps:[1,4],pets:[0,1]}),{s,arsenal:b}=sim
  frame(sim)
  const idle=first('coat').pose
  assert(b.drop(map.cx,map.cy,0));s.ev.push({k:'build',x,y}) // 相方の建築
  assert(!frame(sim).kind)
  assert.equal(b.drop(x,y,0),'')
  assert(frame(sim).press(s.turrets[0])>.2)
  assert.equal(frame(sim,.16).kind,'gun')
  assert(first('coat').pose[1]>idle[1]+.45)
  assert.deepEqual(first('head0').args,first('visor0').args)
  frame(sim,.5)
  assert.deepEqual(first('coat').pose,idle)
  assert.equal(b.trap(0,x+2,y),'')
  const action=frame(sim)
  assert.equal(action.kind,'trap')
  assert(!action.press(s.turrets[0]))
  frame(sim,.12)
  assert(first('coat').pose[5]>.22&&first('coat').pose[8]<.86)
  assert(b.trap(0,x,y));assert(!s.ev.length)
  s.run.trapCd[0]=0
  assert.equal(b.trap(0,x+4,y),'')
  assert.equal(frame(sim).kind,'move')
  assert.equal(frame(sim,.1,true),undefined)
  frame(sim,.1)
  assert.deepEqual(first('coat').pose,idle)
  s.ev.push({k:'pop',x,y})
  frame(sim);assert(frame(sim,.14).dig>.9)
}
for(const node of [0,2]){
  const sim=createSim(map,TUNE,{pets:[0,1]}),{s}=sim,n=sim.resNodes[node],b=s.bv
  const key=node?'parcelGear':'parcelBolt'
  digs.reset();frame(sim)
  Object.assign(b,{node,x:n.x-.2,y:n.y,st:1,res:node})
  s.piles[node]=1
  digs.pop(sim,{x:n.x+.4,y:n.y+.2,res:node})
  assert(frame(sim,.04).pets[0].reach>.8)
  Object.assign(b,{st:3,carry:0})
  frame(sim,.03)
  assert(!first(key),'取れなかった荷を運ばない')
  Object.assign(b,{st:2,carry:1,x:n.x})
  s.piles[node]=0
  const active=frame(sim,.05)
  assert.equal(digs.flying(node),0,'飛行中の資源を二重に出さない')
  assert(first(key)&&first('paddle'))
  frame(sim,.21)
  assert(active.pets[0].lift>.95&&first(key).args[1]>1.52)
  frame(sim,.28)
  assert.equal(first(key).args[1]>1,true)
  Object.assign(b,{st:3,carry:0,x:map.cx-4,y:map.cy})
  frame(sim,.02);frame(sim,.2)
  assert(first(key).args[1]>2,'荷を渡す')
  frame(sim,.24)
  assert(!first(key))
  b.st=2;b.carry=8
  frame(sim,0,true)
  assert.equal(frame(sim).pets[0].pick,1,'全体図から戻っても積み直さない')
  assert.equal(drawn.filter(o=>o.key===key).length,8)
}
for(let id=1;id<8;id++){
  const sim=createSim(map,TUNE,{pets:[0,id]}),{s}=sim,a=s.aides
  const e={id:99,x:x+1,y:y+1,hp:120,max:120,kind:0,r:sim.enemyRoad,p:10}
  const mate={id,x,y,face:0}
  s.enemies.push(e)
  frame(sim)
  sim.buddies.fight({mates:[mate]},()=>e)
  assert(s.shots.some(h=>h.buddy===id))
  assert(frame(sim).pets[id].kick>.9)
  assert(frame(sim,.11).pets[id].kick<.32)
  if(id===1)assert(first('shellGun').args[2]<-.118)
  if(id===2)a.scout={e,time:s.t,angle:.1,d:1,urgent:true,leap:s.t+.31}
  if(id===3)sim.buddies.place(0)
  if(id===4)a.honey={e,count:1}
  if(id===5)a.trunk={angle:1,until:s.t+.35}
  if(id===6)a.prick={x,y,until:s.t+.28}
  if(id===7){sim.arsenal.add({x,y},1);s.turrets[0].flash=.24}
  const fx=frame(sim,.14).pets[id]
  if(id===2)assert(fx.jump>.8&&fx.watch>0)
  if(id===3)assert(fx.sprint&&first('bunnyEar').args[5]<-.24)
  if(id===4)assert(fx.mark&&first('wing'))
  if(id===5)assert(fx.pull>.8&&first('trunk').args[5]<-.85)
  if(id===6)assert(fx.flare>.8&&first('needles').args[4]>1.15)
  if(id===7)assert(fx.kick===1&&first('buddy7').pose[1]>1)
  frame(sim,0,true)
}
{
  const out=[]
  let start,ctx
  class Sound{
    constructor(){ctx=this;this.sampleRate=44100;this.currentTime=1;this.state='running'}
    resume(){return Promise.resolve()}
    createBuffer(ch,n){const data=new Float32Array(n);return {getChannelData:()=>data}}
    createBufferSource(){return {playbackRate:{},connect(){},start(t){out.push([this.buffer,t])}}}
  }
  const w=globalThis.window,d=globalThis.document
  try{
    globalThis.window={AudioContext:Sound,addEventListener:(key,fn)=>{start=fn}}
    globalThis.document={hidden:false}
    const click=toyClicks(),sim=createSim(map,TUNE),{s}=sim
    start();s.wave=1;s.run.heroX=s.run.heroY=2
    function play(ground=true){
      s.t+=.24;ctx.currentTime+=.24
      click(s,ground);click(s,ground)
      s.ev.length=0
    }
    for(const place of ['gun','trap']){s.ev.push({k:'build',place});play()}
    Object.assign(s.bv,{x:2,y:2,carry:3});play()
    s.bv.carry=0;play()
    s.bv.x=52;s.bv.carry=2;play()
    s.shots=[{gun:2,ex:2,ey:2,hit:true}]
    play(false);play()
    assert.equal(out.length,5)
    assert.equal(out.at(-1)[1],ctx.currentTime+blastTime)
    assert.equal(new Set(out.map(o=>o[0])).size,4)
    for(const [buf] of out)assert(buf.getChannelData().every(v=>Number.isFinite(v)&&Math.abs(v)<.34))
  }finally{
    if(w===undefined)delete globalThis.window;else globalThis.window=w
    if(d===undefined)delete globalThis.document;else globalThis.document=d
  }
}
console.log('GESTURE OK pilot / 8 buddies / pickup / carry / delivery / sound / reduced motion')
