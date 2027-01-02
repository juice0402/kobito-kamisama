// 指を離す前に見せる模型。位置は発注と同じ丸め結果で、sim・便りに残さない。
import {T} from '../../engine/core.js'
import {miracles,towerCards} from '../data/builds.js'
import {TUNE} from '../data/tune.js'
import {Shape} from './shape.js'
import {geometry} from './batch.js'
import {facility,trap,gunBase,turret,risers,RISE} from './workshop.js'

export function planAt(sim,card,x,y,from){
  if(card<0||miracles.includes(card))return null
  const I=sim.industry
  let level=1
  if(card===1||card===27){
    const source=card===1?I.target({x,y}):I.near(from||{x,y})
    if(!source)return null
    const spot=source.node!=null?sim.resNodes[source.node]:source
    if(!from){x=spot.x;y=spot.y}
    level=(source.level||1)+(card===1?1:0)
    card=source.node!=null?5:source.id??(source.kind?TUNE.towerKinds[source.kind].card:0)
  }else if(card===5||card===13){
    const node=I.depositAt({x,y})
    if(node<0)return null
    ;({x,y}=sim.resNodes[node])
  }
  return {x,y,card,level}
}

export function blueprint(scene){
  const root=new T.Group()
  root.visible=false
  scene.add(root)
  const fog=new T.MeshLambertMaterial({transparent:true,opacity:.63,depthWrite:false,vertexColors:true})
  const plans=new Map()
  const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  // 置けない所の模型は灰色。色だけ ぬりかえた形を 同じ材料で描く（新しいシェーダーを作らない）
  function dull(g){
    const c=g.attributes.color.array,n=g.attributes.color.itemSize
    for(let i=0;i<c.length;i+=n)c[i]=c[i+1]=c[i+2]=.34+.3*(.3*c[i]+.59*c[i+1]+.11*c[i+2])
    return g
  }
  function part(group,build,y,grey){
    const shape=new Shape()
    build(shape)
    const item=new T.Mesh(grey?dull(geometry(shape)):geometry(shape),fog)
    item.position.y=y||0
    item.renderOrder=2
    group.add(item)
  }
  function mold(id,grey){
    const key=grey?id+'x':id
    if(!plans.has(key)){
      const group=new T.Group()
      if(id===0||id===6){
        const k=id===6?-1:0
        part(group,s=>gunBase(s,k),0,grey)
        part(group,s=>turret(s,k),k===-1?.559:.735,grey)
      }else if(towerCards.includes(id)){
        // 攻撃の塔の種類＝その砲の模型を 台にのせた形（戦場の figure/stage.js と同じ）
        const k=TUNE.towerKinds.find(o=>o?.card===id).gun+1
        part(group,risers[0],0,grey)
        part(group,s=>gunBase(s,k),RISE,grey)
        part(group,s=>turret(s,k),RISE+.735,grey)
      }else if(id===2)part(group,s=>trap(s,0),0,grey)
      else part(group,s=>facility(s,id),0,grey)
      plans.set(key,group)
      root.add(group)
    }
    return plans.get(key)
  }
  let last,warming=false
  const show=spot=>{
    if(!spot){if(!warming)root.visible=false;return}
    warming=false
    if(last)last.visible=false
    last=mold(spot.card,spot.bad)
    root.visible=last.visible=true
    // 重ねるときは 相手の上に浮かせて、トントンと のせる手つきを見せる
    const hop=spot.lift?spot.lift+(still?.matches?0:.16*Math.sin(performance.now()*.011)):0
    root.position.set(spot.x,.105+hop,spot.y)
    const scale=spot.card===2?1:spot.card===6||spot.card===0||towerCards.includes(spot.card)?1.07*1.59:1.532*(1+.049*(spot.level-1))
    root.scale.setScalar(scale)
  }
  // はじめて つまんだ こまで シェーダーを作ると、その こまが 一瞬 止まる。出撃の はじめに、大きさ0の模型を 1こまだけ描いて 先に作らせる。
  show.warm=()=>{
    if(root.visible)return
    const group=last=mold(0),mesh=group.children[0]
    root.scale.setScalar(0);root.visible=group.visible=warming=true;mesh.frustumCulled=false
    mesh.onAfterRender=()=>{
      mesh.onAfterRender=()=>{};mesh.frustumCulled=true
      if(warming){warming=false;root.visible=group.visible=false}
    }
  }
  return show
}
