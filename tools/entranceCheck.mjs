// 出現と見切れを区別。先頭のネズミ、草からの2匹、貯金箱、扉の兵と空からの着地。
import assert from 'node:assert/strict'
import {makeMap} from '../game/mapgen.js'
import {createSim} from '../game/sim.js'
import {TUNE} from '../game/data/tune.js'
import {MOUSE,PIG,HELI,TRAIN} from '../game/data/farm.js'
import {entrances} from '../game/figure/entrances.js'
import {outfit} from '../game/figure/festival.js'

const map=makeMap(7),sim=createSim(map,TUNE),{s}=sim
const drawn=[]
const finite=(...args)=>assert(args.every(Number.isFinite))
const fx=entrances({at:finite,add(key,build,...args){finite(...args);drawn.push(key)}})
function frame(t,sky=false,quiet=false){
  s.t=t;drawn.length=0;fx.begin(sim,sky,quiet)
}
const den=s.farm.camps.find(c=>c.kind===MOUSE),[lead,a,b]=den.toys
const mouse=e=>fx.wild(den,e,e.x,e.y,s.t)
frame(.20)
assert(mouse(lead).rise>.3&&drawn.includes('springLeaf'))
assert.equal(mouse(a),null);assert.equal(mouse(b),null)
frame(.25)
a.fleeing=b.fleeing=true
mouse(a);mouse(b)
frame(.36)
const snapshot=JSON.stringify([s.farm,sim.snap()])
const first={...mouse(a)},second={...mouse(b)}
assert(first.rise>second.rise&&second.rise>0&&drawn.includes('leaves'))
assert(drawn.includes('springLeaf'))
frame(.36)
assert.deepEqual(mouse(a),first,'一時停止で動かない')
assert.equal(JSON.stringify([s.farm,sim.snap()]),snapshot)
frame(.68);assert(mouse(a).squeeze>0)
frame(1);assert.equal(mouse(a).rise,0);assert(!drawn.length)
const pig={kind:PIG,born:1.5,cycle:1},toy={slot:0}
const show=()=>fx.wild(pig,toy,3,2,s.t)
frame(1.7);assert(show().rise>.45)
frame(3);assert.equal(show().rise,0)
frame(3.05);toy.fleeing=true;show()
frame(3.16);assert(show().rise>.27)
frame(3.22,true);assert.equal(show().rise,0)
frame(3.23);assert.equal(show().rise,0)
frame(4.1)
assert(fx.wild({kind:HELI,born:4},toy,3,2,s.t).rise>.5)
assert(fx.wild({kind:TRAIN,born:4},toy,3,2,s.t).rise<.15)
frame(5.23,false,true)
assert.equal(fx.wild({kind:PIG,born:5},toy,1,2,s.t).rise,0);assert(!drawn.length)
for(let id=0;id<15;id++)for(let i=0;i<=90;i++){
  const born=10+id
  frame(born+i/100)
  const pose=fx.wild({kind:id,born,cycle:2},{slot:0},2,4,s.t)
  finite(...Object.values(pose))
  assert(pose.rise<1&&Math.abs(pose.squeeze)<.21&&pose.size>=.68&&pose.fold===1)
  if(i===90)assert.equal(pose.rise,0)
}
frame(35)
const e={id:s.id++},q={},troop=()=>fx.troop(e,q,4,3)
frame(35.05);assert(troop().size<.8)
frame(35.18);assert(troop().rise>.4&&drawn.includes('steam'))
assert.equal(fx.troop(e,{},4,3).rise,0,'カメラが近づいても飛び出し直さない')
frame(35.37);assert(troop().squeeze>.14)
frame(36);assert.equal(troop().rise,0)
e.air=1;assert.equal(troop().rise,0)
frame(36.05);e.air=0;assert.equal(troop().fold,0)
frame(36.11)
const drop=troop()
assert(drop.squeeze>.15&&drop.rise===0&&drop.fold>0&&drop.fold<1)
let width=1
for(let i=0;i<20;i++){
  frame(36.12+i*.01)
  let next=0
  outfit({add(key,build,...v){
    finite(...v);assert.equal(key,'jumpSilk');next=v[7]
  }},sim,e,s.t,troop().fold)
  assert(next<=width);width=next
}
assert.equal(width,0)
frame(37);e.dig=true;troop()
frame(37.05);e.dig=false;e.freeze=.7;troop()
frame(37.15);assert(troop().rise>.2)
frame(38);assert.equal(troop().rise,0)
const many=Array.from({length:24},()=>[{id:s.id++},{}])
s.enemies=many.map(([o])=>o)
const all=()=>many.forEach(([o,state])=>fx.troop(o,state,0,0))
frame(38.05);all()
frame(38.15);all();assert.equal(drawn.length,4)
s.trip.warning={};frame(38.17);all();assert(!drawn.length)
frame(38.2,false,true);all();assert(!drawn.length)
frame(.22);assert(mouse(lead).rise>.3,'再戦で開幕を再生')
console.log('ENTRANCES OK / 15 wild, group, pig, troops, chute, burrow, cap, replay, reduced motion')
