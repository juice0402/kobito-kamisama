// 指を離す前に見せる模型。位置は発注と同じ丸め結果で、sim・便りに残さない。
import {T} from '../../engine/core.js'
import {miracles} from '../data/builds.js'
import {Shape} from './shape.js'
import {geometry} from './batch.js'
import {facility,trap,gunBase,turret} from './workshop.js'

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
    card=source.node!=null?5:source.id??0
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
  function part(group,build,y=0){
    const shape=new Shape()
    build(shape)
    const item=new T.Mesh(geometry(shape),fog)
    item.position.y=y
    item.renderOrder=2
    group.add(item)
  }
  function mold(id){
    if(!plans.has(id)){
      const group=new T.Group()
      if(id===0||id===6){
        const k=id===6?-1:0
        part(group,s=>gunBase(s,k))
        part(group,s=>turret(s,k),k===-1?.559:.735)
      }else if(id===2)part(group,s=>trap(s,0))
      else part(group,s=>facility(s,id))
      plans.set(id,group)
      root.add(group)
    }
    return plans.get(id)
  }
  let last
  return spot=>{
    if(!spot){root.visible=false;return}
    if(last)last.visible=false
    last=mold(spot.card)
    root.visible=last.visible=true
    root.position.set(spot.x,.105,spot.y)
    const scale=spot.card===2?1:spot.card===6||spot.card===0?1.07*1.59:1.532*(1+.049*(spot.level-1))
    root.scale.setScalar(scale)
  }
}
