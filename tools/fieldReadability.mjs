// 見た目の道を描いた四角形から再計測。巣の中心だけで合格にしない。
import assert from 'node:assert/strict'
import {makeMap,TILE} from '../game/mapgen.js'
import {createSim} from '../game/sim.js'
import {TUNE} from '../game/data/tune.js'
import {crossing} from '../game/figure/scenery.js'
import {plots,campBorders,gardens} from '../game/figure/gardens.js'
import {trailSteps} from '../game/figure/verge.js'
import {health} from '../game/figure/duel.js'

const {abs,cos,sin,round}=Math
const count=Number(process.env.FIELD_SEEDS||24)
let fences=0,nests=0,beds=0
for(let seed=1;seed<=count;seed++){
  const m=makeMap(seed),{cx,cy,W,H,tile}=m
  const sim=createSim(m,TUNE),before=JSON.stringify(sim.snap()),original=tile.slice()
  const pond=crossing(m),{free,clear}=plots(m,pond),painted=new Set()
  const ground={
    pos:[],point(){},at(){},q(){},
    quad(a,b,c){
      if(a[1]!==.008)return
      for(let j=cy+a[2]+.125;j<cy+c[2];j+=.25)
        for(let i=cx+a[0]+.125;i<cx+c[0];i+=.25)painted.add(round(i)+round(j)*W)
    }
  }
  for(const _ of trailSteps(m,()=>ground,pond,free)){}
  assert(painted.size>0)
  const job=gardens(m,()=>ground,pond,clear)
  let step
  do{step=job.next()}while(!step.done)
  // 30度の低いカメラから、支柱の上まで道に重なって見えないこと。
  function verify(x,y,w,d){
    for(let j=round(y-d);j<=round(y+d);j++)for(let i=round(x-w);i<=round(x+w);i++){
      const k=j*W+i
      assert(i>=0&&i<W&&j>=0&&j<H&&tile[k]===TILE.land&&!painted.has(k),
        '道と装飾の重なり '+[seed,i,j,x,y])
    }
  }
  for(const {x,y} of step.value){
    beds++
    verify(x,y-1.85,1.19,1.03)
  }
  const border=campBorders(m,clear)
  for(const c of sim.s.farm.camps){
    nests++
    const layout=border(c),{angle,stones}=layout
    assert.equal(border(c),layout)
    assert.deepEqual(border({...c,angle:c.angle+2.4}),layout)
    if(angle!==null){
      fences++
      const a=sin(angle),b=cos(angle)
      verify(c.x-1.49*a,c.y-1.49*b-.46,.715*abs(b)+.086*abs(a),.715*abs(a)+.086*abs(b)+.46)
    }
    for(const stone of stones)verify(stone.x+cx,stone.z+cy-.08,.21,.24)
  }
  assert.deepEqual(tile,original)
  assert.equal(JSON.stringify(sim.snap()),before)
}
assert(fences&&beds)
const blocked={x:0,y:0}
assert.equal(campBorders({seed:1},()=>false)(blocked).angle,null)
assert.deepEqual(campBorders({seed:1},()=>false)(blocked).stones,[])

// 通常兵・中隊長・ボスの満タンと半分。左端を保って減り、全体図には増やさない。
for(const kind of [0,2,4,5,6,7,8,9,10,11,12,13]){
  const added=[]
  const p={healthPlane(...v){assert(v.every(Number.isFinite))},add(...v){added.push(v)}}
  for(const hp of [1,.5])health(p,0,.07,0,1,hp,false,kind)
  assert.deepEqual(added.map(a=>a[0]),['hostileRail','hostileLife','hostileRail','hostileLife'])
  const left=a=>a[2]-a[9]/2
  assert.equal(left(added[1]),left(added[3]))
  assert.equal(added[1][9],2*added[3][9])
  health(p,0,0,0,1,1,true,kind)
  health(p,0,0,0,1,0,false,kind)
  assert.equal(added.length,4)
}
console.log('READABILITY OK',count,'maps,',fences,'fences /',nests,'camps,',beds,'gardens, full and damaged')
