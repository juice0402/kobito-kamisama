// 端末のFPSは計らない。描画時刻・画面寸法を与え、倍率を変える条件と復帰を検査。
import assert from 'node:assert/strict'
import {battleResolution} from '../game/figure/pressure.js'
import {outline,packOutline} from '../game/figure/outline.js'
import {T} from '../engine/core.js'
import {meter} from '../game/figure/meter.js'
import {geometry,paint} from '../game/figure/batch.js'
import {faceRanges,drawFaces} from '../game/figure/visibility.js'
import {bodyFor} from '../game/figure/army.js'
import {Shape} from '../game/figure/shape.js'

function screen(w,h,dpr){
  const handlers={},on=(k,f)=>{handlers[k]=f}
  globalThis.window={devicePixelRatio:dpr,addEventListener:on}
  globalThis.document={addEventListener:on,hidden:false}
  globalThis.innerWidth=w
  globalThis.innerHeight=h
  let now=1,mask=1,ratio=Math.min(dpr,2)
  const log=[],sim={raids:{trails:()=>mask}}
  const step=battleResolution({
    getPixelRatio:()=>ratio,
    setPixelRatio:n=>{assert.notEqual(n,ratio);ratio=n;log.push([Math.round(now),ratio])}
  })
  // fps に関数を渡すと、いまの倍率から毎秒のコマ数を決める（下げると速くなる端末）。
  function run(fps,seconds,paths=1,active=true){
    mask=paths
    if(typeof fps==='function')for(const end=now+seconds*1000;now<end;)step(now+=1000/fps(ratio),active?sim:null)
    else for(let i=0;i<Math.round(fps*seconds);i++)step(now+=1000/fps,active?sim:null)
    return ratio
  }
  const resize=(w,h)=>{
    globalThis.innerWidth=w;globalThis.innerHeight=h
    handlers.resize()
  }
  return {run,log,resize,hide:hidden=>{document.hidden=hidden;handlers.visibilitychange()}}
}
for(const [w,h] of [[768,1024],[1024,768]]){
  const {run,log,hide,resize}=screen(w,h,2)
  assert.equal(run(15,5,0,false),2,'ホームは計測外')
  assert.equal(run(60,2,9),1.44,'挟撃だけでは下げない')
  run(5,.2,9)
  assert.equal(run(60,2,9),1.44,'単発の遅延は無視')
  assert.equal(run(50,3),1.44,'片側だけなら維持')
  hide(true);run(15,5,12);hide(false)
  run(.2,5,12)
  assert.equal(run(50,.3,12),1.44,'復帰直後は待つ')
  assert.equal(run(50,1.5,12),1.24,'挟撃中に持続する遅れ')
  assert.equal(run(60,16,12),1.24,'挟撃中は戻さない')
  resize(h,w)
  assert.equal(run(60,1),1.24)
  assert.equal(log.length,2,'回転だけで同じ倍率を設定しない')
  assert.equal(run(60,11),1.44)
  assert.equal(run(30,1.2),1.24)
  assert.equal(run(60,16),1.24,'すぐ再低下したら復帰を急がない')
  // 下げるほど速くなる重い端末は、下限まで下げて、そこにとどまる（効き目がない端末は tools/pressureCheck.mjs）。
  assert.equal(run(r=>r>1?24:40,8,6),.94)
  assert.equal(log.length,6,'下限で繰り返し設定しない')
  assert.equal(run(30,1,0,false),2,'帰還後の拡大模型')
  console.log('BATTLE DPR',w,h,JSON.stringify(log))
}
const dip=screen(768,1024,2)
dip.run(60,2)
assert.equal(dip.run(30,.7,3),1.24)
assert(dip.log[1][0]-2001<=650)
assert.equal(screen(390,844,3).run(r=>r>1.3?20:44,12,5),1.2)
assert.equal(screen(768,1024,1).run(20,12,5),1)

// 縁の同じ角をまとめても、すべての面の位置・色が完全一致すること。
let before=0,after=0
for(const name of ['soldier','guard','medic','spring','bomb','dog','mouse','mole',4,5,6,7,8,9,10,11,12,13]){
  const cap=typeof name==='number',s=new Shape(.114,6)
  bodyFor(cap?name:0,cap,name).build(s)
  const mesh=geometry(s),g=geometry(outline(mesh,cap?'captain':'enemy'),mesh.attributes.normal)
  faceRanges({geo:g},true)
  const pos=g.attributes.position.array.slice(),colors=g.attributes.color.array.slice(),index=g.index.array.slice()
  packOutline(g)
  before+=pos.length/3;after+=g.attributes.position.count
  assert.equal(g.index.count,index.length)
  for(let i=0;i<index.length;i++)for(let k=0;k<3;k++){
    const a=index[i]*3+k,b=g.index.array[i]*3+k
    assert.equal(g.attributes.position.array[b],pos[a])
    assert.equal(g.attributes.color.array[b],colors[a])
  }
}
assert(after<before*.65)
console.log('OUTLINE VERTICES',before,after)

// 同じ型が左右から歩いてくるときの全組合せ。必要な向きが抜けず、同じ面を二重に含めない。
{
  const cube=new Shape()
  cube.box(0,0,0,1,1,1,'ffffff')
  for(const reverse of [false,true]){
    const geo=geometry(cube),e={geo},normal=geo.attributes.normal
    e.ranges=faceRanges(e,reverse)
    for(e.mask=1;e.mask<64;e.mask++){
      drawFaces(e,true)
      const {start,count}=geo.drawRange
      let found=0
      for(let j=start;j<start+count;j+=6){
        const v=geo.index.array[j],d=reverse?-1:1
        const x=d*normal.getX(v),y=d*normal.getY(v),z=d*normal.getZ(v)
        const bit=x<0?1:z>0?2:y>0?4:x>0?8:z<0?16:32
        assert(!(found&bit),'同じ面を再び選んだ')
        found|=bit
      }
      assert.equal(found&e.mask,e.mask)
    }
    drawFaces(e,null)
    assert.equal(geo.drawRange.count,36)
  }
}

// 変わらない模型の再送、途中の1つだけの移動、消えて再登場する場合を検査。
{
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-12,12,12,-12,.1,100)
  cam.position.set(0,14,15);cam.lookAt(0,0,0);cam.updateMatrixWorld()
  const p=paint({scene,cam,sun:new T.DirectionalLight()})
  const box=s=>s.box(0,0,0,1,1,1,'ffffff')
  function draw(xs){
    p.rimPlane()
    for(const x of xs){p.at(x,0,0);p.add('block',box)}
    p.flush()
  }
  draw([1,2,3])
  const mesh=scene.children.at(-1).children[0],buf=mesh.instanceMatrix
  const initial=buf.version
  buf.clearUpdateRanges()
  draw([1,2,3])
  assert.equal(buf.version,initial)
  draw([1,2,4])
  assert.equal(buf.version,initial+1)
  assert.equal(buf.updateRanges[0].start,32)
  assert.equal(buf.array[44],4)
  draw([1]);draw([]);assert(!mesh.visible)
  draw([1,2,4]);assert(mesh.visible&&mesh.count===3)
  assert(buf.updateRanges[0].start<=16)
}

// 実際のこま間隔だけを使う。休止時間を一秒間の集計に入れない。
{
  const el={style:{}}
  globalThis.document={createElement:()=>el,body:{append(){}}}
  const record=meter({info:{render:{calls:80,triangles:40000}},getPixelRatio:()=>1.44})
  for(let i=0;i<=50;i++)record(20*i)
  assert.match(el.textContent,/50 fps .*p95 20ms/)
  for(let i=0;i<=25;i++)record(4000+i*40)
  assert.match(el.textContent,/25 fps .*p95 40ms/)
}
console.log('TABLET FACES, MATRIX REUSE AND METER OK')
