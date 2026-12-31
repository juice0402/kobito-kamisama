// 端末のFPSは計らない。描画時刻・画面寸法を与え、倍率を変える条件と復帰を検査。
import assert from 'node:assert/strict'
import {battleResolution} from '../game/figure/pressure.js'
import {outline,packOutline} from '../game/figure/outline.js'
import {geometry} from '../game/figure/batch.js'
import {faceRanges} from '../game/figure/visibility.js'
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
