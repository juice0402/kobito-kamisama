// 裏返った面、つぶれた細工、模型の使い回し漏れを調べる。ゲームの状態には触れない。
import assert from 'node:assert/strict'
import {Shape,front} from '../game/figure/shape.js'
import {showroom} from '../game/figure/showcase.js'
import {entries} from '../game/data/collection.js'
import {defaultBuild} from '../game/data/builds.js'
import {grove} from '../game/figure/field.js'
import './depthCheck.mjs'
import {checkSurfaces} from './surfaceCheck.mjs'
import {makeRoyal} from '../game/figure/regents.js'
import {castle,chest,gunBase,turret,facility,trap} from '../game/figure/workshop.js'
import {soldier,runner,leader,tool,wild} from '../game/figure/toys.js'
import {hero,pal} from '../game/figure/cast.js'
import {flipper} from '../game/figure/blocks.js'

// 角が触れるだけの面は許し、回した薄い別色の板が重なる場合は検出する。
const sample=new Shape()
sample.box(0,0,0,1,1,1,'ff0000')
sample.box(1,0,0,1,1,1,'ffff00')
checkSurfaces(sample,'隣接')
sample.box(.64,.0003,0,.7,1,.8,'0000ff',0,[0,.45,0])
assert.throws(()=>checkSurfaces(sample,'交差'),/交差 面/)

// 端末ごとに色の前後が入れ替わらないよう、同じ型の中で近接する面も調べる。
// 実際に使う戦場用と展示用の両方で検査。関節は動くので別々に扱う。
let surfaces=0
for(const close of [false,true]){
  const done=new Set()
  const add=(key,build)=>{
    if(done.has(key))return
    done.add(key)
    const s=close?new Shape(.071,16):new Shape()
    build(s)
    if(!s.triangles)return
    checkSurfaces(s,key)
    surfaces++
  }
  const p={at(){},shade(){},add}
  for(const {group,id} of entries){
    if(group==='hero'){
      // 頭と装備は同じ支点なので、一緒に検査してから個々の型も調べる。
      const pair={pos:[],norm:[],col:[]},poses=[]
      hero({...p,add(key,build,...pose){
        add(key,build)
        if(!key.startsWith('head')&&!key.startsWith('visor'))return
        const s=close?new Shape(.071,16):new Shape()
        build(s)
        for(const k of Object.keys(pair))pair[k].push(...s[k])
        poses.push(pose)
      }},{moving:1,face:0},0,0,.2,false,id,id%3)
      assert.equal(poses.length,2)
      assert.deepEqual(poses[0],poses[1],'帽子の装備が頭と同じ支点で動く')
      checkSurfaces(pair,'頭と装備'+id)
      surfaces++
    }
    if(group==='pet')pal(p,{id,face:0},0,0,.2,1,0,0)
    if(group==='cap'){
      add('隊長'+id,s=>leader(s,id))
      add('道具'+id,s=>tool(s,id))
      add('破損'+id,s=>tool(s,id,true))
    }
    if(group==='wild')add('野生'+id,s=>wild(s,id))
    if(group==='trap')add('罠'+id,s=>trap(s,id))
    if(group==='tower'&&id!==0&&id!==6)add('設備'+id,s=>facility(s,id))
  }
  for(let i=-1;i<=8;i++){
    add('砲身'+i,s=>turret(s,i))
    add('砲座'+i,s=>gunBase(s,i))
  }
  for(const lid of [true,false])add(lid?'ふた':'箱',s=>chest(s,'ee3344',lid))
  for(let i=0;i<4;i++)for(const {shape} of makeRoyal(i,!close).parts){
    checkSurfaces(shape,'ボス'+i)
    surfaces++
  }
}
const base=new Shape(.153,18)
castle(base)
checkSurfaces(base,'トイベース')
console.log('SURFACES OK',surfaces+1)

// 肩は胴の内側に固定。左右の手先だけが動くことを、歩行と挨拶の両端で確認する。
const wing=new Shape()
flipper(wing)
const ys=wing.pos.filter((_,i)=>i%3===1)
assert(Math.max(...ys)<.11&&Math.min(...ys)<-.5,'手の中心ではなく付け根が原点')
const shoulders=[],poses=[]
for(const [moving,wave] of [[0,false],[1,false],[0,true]]){
  for(let i=0;i<48;i++){
    const arms=[]
    hero({at(){},shade(){},add(key,build,x,y,z,yaw,size,rx,rz){
      if(key==='flipper')arms.push({x,y,z,rx,rz})
    }},{face:0,moving,wave},0,0,i*Math.PI/96,false,0)
    assert.equal(arms.length,2)
    arms.forEach(({x,y,z,rx,rz},j)=>{
      const side=j===0?-1:1
      assert(x*side>.34&&x*side<.4&&y>.68&&y<.81&&Math.abs(z)<.1)
      shoulders[j]??=[x,y,z]
      assert.deepEqual([x,y,z],shoulders[j])
      if(wave&&j===0)assert(y-.51*Math.cos(rz)*Math.cos(rx)>.97,'挨拶の手が下がりすぎる')
    })
    if(moving)poses.push(arms[0].rx-arms[1].rx)
  }
}
assert(Math.min(...poses)<-1&&Math.max(...poses)>1,'歩行で左右交互に振る')

function checkFaces(pos,norm,ind,name){
  assert(ind.length>0,name)
  // すべての面は平面。計算した外積と面法線が同じ側を向いている。
  for(let i=0;i<ind.length;i+=3){
    const a=3*ind[i],b=3*ind[i+1],c=3*ind[i+2]
    const x=pos[b]-pos[a],y=pos[b+1]-pos[a+1],z=pos[b+2]-pos[a+2]
    const u=pos[c]-pos[a],v=pos[c+1]-pos[a+1],w=pos[c+2]-pos[a+2]
    const dot=(w*y-z*v)*norm[a]+(z*u-w*x)*norm[a+1]+(x*v-y*u)*norm[a+2]
    assert(dot>0,name+' #'+i)
    for(let k=0;k<3;k++)assert(norm[a+k]===norm[b+k]&&norm[a+k]===norm[c+k],name)
  }
}
const square=new Shape()
square.plate(0,0,0,[4,4,4,4,4,4],.85,.1,'ffffff')
assert.equal(square.triangles,12,'48個のセルを直方体1個の面にまとめる')
const shape=new Shape(.1,16)
shape.ball(0,.8,0,1.2,1.4,1,'ffc400')
assert(shape.triangles>12)
assert(shape.norm.every(n=>[-1,0,1].includes(n)))
shape.cyl(0,0,.5,.6,.29,'ee3344',front)
shape.ring(0,0,0,.3,.057,'3344ee')
shape.cone(0,1,0,.1,.5,.55,'ffee33')
shape.cone(0,2,0,.6,0,.55,'ffee33')
assert(Math.max(...shape.pos)>2.54,'屋根の先が欠けない')
checkFaces(shape.pos,shape.norm,shape.ind,'基本形')

for(const k of ['tree','restree','pine','palm','bush','snowrock','rock']){
  const s=new Shape()
  grove(s,k)
  assert(s.triangles<=200,k+' '+s.triangles)
}
for(const k of ['soldier','guard','medic','mouse','dog','mole','bomb','spring']){
  const s=new Shape()
  if(['soldier','guard','medic'].includes(k))soldier(s,k)
  else runner(s,k)
  checkSurfaces(s,k)
  assert(s.triangles<800,k+' '+s.triangles)
}
const draw=showroom(),checked=new Set()
const setup=defaultBuild(),looks=new Set()
for(const entry of [null,...entries]){
  const ids=new Set(),name=entry?.key||'home'
  for(const t of [.11,.67]){
    const {scene}=draw({w:320,h:568,view:entry?'album':'home',t,setup,entry,skin:0,yaw:.5+t})
    scene.traverseVisible(o=>{
      if(!o.isMesh||o.material.transparent)return
      const g=o.geometry
      if(t===.11)ids.add(g)
      else assert(ids.has(g),'同じ型を再利用 '+name)
      if(checked.has(g))return
      checked.add(g)
      const {position,normal,color}=g.attributes
      assert(color.array.every(Number.isFinite),name)
      checkFaces(position.array,normal.array,g.index.array,name)
    })
  }
  if(entry?.group==='hero')looks.add([...ids].map(g=>g.attributes.position.array.join(",")).join('/'))
}
assert.equal(looks.size,entries.filter(e=>e.group==='hero').length)
console.log('VOXEL OK',checked.size,'meshes',looks.size,'pilots')
