// 地上・俯瞰の目印、近くの巣、連続撃破と表示の復帰。入力や共有状態は変えない。
import assert from 'node:assert/strict'
import {combatFocus,inCombat} from '../game/battleFocus.js'
import {campSpot,nearestCamp,signalAt,silhouettes} from '../game/fieldMarks.js'
import {receipts} from '../game/coinFx.js'
import {outline} from '../game/figure/outline.js'
import {geometry} from '../game/figure/batch.js'
import {Shape} from '../game/figure/shape.js'
import {makeMap} from '../game/mapgen.js'
import {createSim} from '../game/sim.js'
import {TUNE} from '../game/data/tune.js'
const sim=createSim(makeMap(7),TUNE),{s}=sim
const {heroX:x,heroY:y}=s.run
const focus=combatFocus()
assert.equal(focus(s,.05,false),0)
const boss={x,y:y-4,kind:2}
s.enemies.push(boss)
const trace=Array.from({length:10},()=>focus(s,.05,false))
assert.equal(trace[9],1)
assert(trace.every((v,i)=>v>0&&v<=(trace[i+1]??1)))
assert.equal(focus(s,.02,true),0)
s.enemies.length=0
for(let i=0;i<20;i++)assert.equal(focus(s,.05,false),1)
assert.equal(focus(s,.05,false),1)
assert(focus(s,.5,false)<1)
assert.equal(focus(s,1.5,false),0)
s.farm.engaged=true
assert(!inCombat(s),'巣への接近だけでは隠さない')
s.shots.push({x,y})
assert(inCombat(s))
s.shots.length=0
s.farm.engaged=false
s.enemies.push({...boss,x:x+30})
assert(!inCombat(s))
s.enemies.length=0

const hero={x,y},short={kind:6,x:x+3,y},long={kind:7,x:x+3.2,y}
const camps=[short,long,{kind:8,x,y,back:6},{kind:0,x,y},{kind:13,x,y}]
assert.equal(nearestCamp(camps,hero,null,0),short)
assert.equal(nearestCamp(camps,hero,long,0),long)
assert.equal(nearestCamp(camps,{x:x-3,y},short,0),undefined)
assert.equal(nearestCamp(camps,hero,long,7),camps[2])
const bundle=receipts()
const coins=(n,dt=0)=>bundle(Array.from({length:n},()=>({k:'coin',n:2,x,y})),dt,()=>true)
assert.equal(coins(15).n,30)
assert.equal(coins(4,.19).n,38)
assert.equal(bundle([{k:'coin',n:8,x,y}],.05,()=>false).n,38)
assert.equal(coins(1,.31).n,2)
assert.equal(coins(0,.75),null)

// 画面の上下と左右、回した全体図、画面端のボス、予告、隣り合う札。
let tests=0
for(const [w,h] of [[320,568],[390,844],[768,1024],[1024,768],[844,390]]){
  for(const sky of [false,true]){
    const side=sky&&w>h,unit=sky?Math.min(w,h)/56:Math.min(w/11.5,45)
    const frame={left:25,right:w-25,top:131,bottom:sky?h-178:h-(h<540?158:292)}
    for(const fx of [.08,.38,.82])for(const fy of [.21,.4,.69]){
      const project=(a,b,c=.06)=>[fx*w+(side?b-boss.y:a-x)*unit,
        fy*h+(side?x-a:b-boss.y)*unit*(sky?.9:.62)-c*unit*(sky?.2:.78)]
      s.enemies=[boss]
      const [u,v]=project(x,boss.y)
      const boxes=silhouettes(s,project,sky)
      const [mx,my]=signalAt(u,v,boxes,[{x:u,y:v-38,w:52}],frame)
      assert(mx>=frame.left&&mx<=frame.right&&my>=frame.top&&my<=frame.bottom)
      const apart=(q,u,v,w,h)=>u+w<=q.l||u-w>=q.r||v+h<=q.t||v-h>=q.b
      assert(boxes.every(q=>apart(q,mx,my,16,18)),'印を模型から外す '+[w,h,fx,fy,sky,mx,my])
      const badge=campSpot(u,v,11,boxes.slice(),w,h,sky)
      if(badge)assert(boxes.every(q=>apart(q,...badge,11,11)))
      tests++
    }
  }
}
s.trip.warning={x,y,r:2,form:7}
assert.equal(silhouettes(s,(a,b)=>[a*24,b*19],false).filter(b=>b.warning).length,5)
const toy=new Shape()
toy.box(0,0,0,1,1,1,'aaaacc')
const mesh=geometry(toy)
const sizes=['wild','enemy','captain','boss'].map(style=>Math.max(...outline(mesh,style).pos))
assert(sizes.every((n,i)=>i===0||n>sizes[i-1]))
console.log('FOCUS OK',tests,'body clearances, 4 outlines, combat fade, wild, coins')
