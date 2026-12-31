// 試合の処理を動かさず、風の再現・視界の切替・表示枠の再利用を調べる。
import assert from 'node:assert/strict'
import {T} from '../engine/core.js'
import {BIOME} from '../game/mapgen.js'
import {TUNE} from '../game/data/tune.js'
import {paint} from '../game/figure/batch.js'
import {atmosphere} from '../game/figure/atmosphere.js'

const scene=new T.Scene(),p=paint({scene,sun:{}})
const air=atmosphere(scene,p,()=>true)
const {breeze:{value:light},focus}=p.scenery.userData
const s={t:0,left:35,show:{id:0},trip:{arena:-1,warning:null},phase:0}
const sim={s,coop:{drill:0},life:{mail:{law:0},surge:{mode:0}}}
const m={seed:7,cx:19,cy:19,W:40,H:40,tile:new Uint8Array(1600).fill(1),biome:new Uint8Array(1600)}
const draw=(t,off=false,dt=0)=>air(sim,m,0,0,t,dt,off)
draw(0,true)
assert.equal(scene.getObjectByName('islandBreeze'),undefined)
draw(0)
const mesh=scene.getObjectByName('islandBreeze'),g=mesh.geometry
const {position,color}=g.attributes
const pose=()=>position.array.slice(0,g.drawRange.count*2)
assert.equal(mesh.material,p.shadow)
assert(mesh.visible&&light.z===1)
const first=pose(),sun=light.x
draw(1)
assert.notDeepEqual(pose(),first)
assert(light.x>sun)
draw(0)
assert.deepEqual(pose(),first)
m.seed=73;sim.s={...s};draw(0)
assert.notDeepEqual(pose(),first)
m.seed=7;sim.s=s;draw(0)
assert.deepEqual(pose(),first)
const hidden=()=>assert(!mesh.visible&&!light.z)
for(const [o,k,v] of [[focus,'value',1],[s,'phase',2],[s,'left',TUNE.raidLead],[s.show,'id',1],
  [sim.life.surge,'mode',2],[s.trip,'arena',0],[s.trip,'warning',{x:2,y:3}],[sim.coop,'drill',1]]){
  const old=o[k],version=position.version
  o[k]=v;draw(2);hidden()
  assert.equal(position.version,version)
  o[k]=old;draw(3,false,.1)
  assert(mesh.visible&&light.z>0)
}
draw(4,true);hidden()
draw(5)
assert(mesh.visible)
s.t=TUNE.pressureAt[3]+23
draw(0)
assert(mesh.visible&&light.z===0)
assert.notDeepEqual(pose(),first)
s.t=0
const shapes=new Set()
let peak=0
for(const b of [...Object.values(BIOME),-1]){
  m.biome.fill(Math.max(0,b))
  m.tile.fill(b===-1?0:1)
  draw(2)
  shapes.add(pose().join())
  for(let i=0;i<40;i++){
    air(sim,m,i*.38-9,i*.65-15,i*.57,.05,false)
    assert(mesh.visible)
    assert(g.drawRange.count>0&&g.drawRange.count<=96*3)
    assert(position.array.every(Number.isFinite))
    assert(color.array.every(v=>v>=0&&v<=1))
    peak=Math.max(peak,g.drawRange.count/3)
  }
}
assert.equal(shapes.size,6)
assert.equal(scene.children.filter(o=>o.name===mesh.name).length,1)
assert.equal(mesh.geometry,g)
assert.equal(g.attributes.position,position)
assert.equal(g.attributes.color,color)
console.log('ATMOSPHERE OK',shapes.size,'areas, night, seed, warnings, reuse, max triangles',peak)
