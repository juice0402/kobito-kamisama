// 静物は区画単位、可動部は等しい型ごとに1回。毎フレーム書き直すのは行列のみ。
import {T} from '../../engine/core.js'
import {Shape,TAU} from './shape.js'

export function geometry(s){
  // 同梱の縮小版 Three で公開されている PlaneGeometry とその属性型を使う。
  const g=new T.PlaneGeometry(1,1), Attribute=g.attributes.position.constructor
  g.deleteAttribute('uv')
  for(const [name,list,n] of [['position',s.pos,3],['normal',s.norm,3],['color',s.col,s.alpha?4:3]])
    g.setAttribute(name,new Attribute(new Float32Array(list),n))
  g.setIndex(s.ind)
  g.computeBoundingSphere()
  return g
}

function contact(s){
  s.alpha=true
  for(const [r,a] of [[0,.46],[.49,.32],[.78,.11],[1,0]]){
    for(let i=0;i<14;i++){
      const t=i*TAU/14, j=s.pos.length/3, k=i===13?-13:1
      s.pos.push(Math.sin(t)*r,0,Math.cos(t)*r)
      s.col.push(.022,.042,.061,a)
      s.norm.push(0,1,0)
      if(j>=14)s.q(j,j+k,j-14+k,j-14)
    }
  }
}

export function paint(stage,show=false){
  const {scene,renderer,sun}=stage
  if(renderer)renderer.shadowMap.enabled=false
  sun.castShadow=false
  sun.intensity=2.04
  for(const l of scene.children){
    if(l.isHemisphereLight){
      l.intensity=1.86
      l.color.setHex(0xfff9ed)
      l.groundColor.setHex(0xf0d6c0)
    }
    if(l.isAmbientLight)l.intensity=1.28
  }
  const matte=new T.MeshLambertMaterial({vertexColors:true})
  const shadow=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false})
  const glow=new T.MeshBasicMaterial({vertexColors:true})
  const entries=new Map(), root=new T.Group(), base=new T.Group(), part=new T.Group()
  scene.add(root)
  const matrix=new T.Group().matrix
  const cache=(key,build)=>{
    let entry=entries.get(key)
    if(!entry){
      // 共用の試合用原型と、台座で拡大して見るときの分割数。
      const s=key==='castle'?new Shape(.153,18):show?new Shape(.071,16):new Shape()
      build(s)
      entry={geo:geometry(s),mat:s.alpha?shadow:s.lit?glow:matte,count:0}
      entries.set(key,entry)
    }
    return entry
  }
  function place(key,build,m){
    const e=cache(key,build)
    if(!e.mesh||e.count>=e.mesh.instanceMatrix.count){
      const o=e.mesh
      e.mesh=new T.InstancedMesh(e.geo,e.mat,Math.max(4,e.count*2))
      if(o){
        e.mesh.instanceMatrix.array.set(o.instanceMatrix.array)
        root.remove(o);o.dispose()
      }
      e.mesh.frustumCulled=false
      root.add(e.mesh)
    }
    e.mesh.setMatrixAt(e.count++,m)
  }
  function set(o,x,y,z,yaw,size,rx,rz,w,h,d){
    o.position.set(x,y,z)
    o.rotation.set(rx,yaw,rz,'YXZ')
    o.scale.set(size*w,size*h,size*d)
    o.updateMatrix()
  }
  let parent=null
  function at(x,y,z,yaw=0,size=1,rx=0,rz=0,w=1,h=1,d=1){
    set(base,x,y,z,yaw,size,rx,rz,w,h,d)
    if(parent)base.matrix.premultiply(parent)
  }
  function add(key,build,x=0,y=0,z=0,yaw=0,size=1,rx=0,rz=0,w=1,h=1,d=1){
    if(!x&&!y&&!z&&!rx&&!yaw&&!rz&&size===1&&w===1&&h===1&&d===1)place(key,build,base.matrix)
    else{
      set(part,x,y,z,yaw,size,rx,rz,w,h,d)
      place(key,build,matrix.multiplyMatrices(base.matrix,part.matrix))
    }
  }
  function shade(x,z,r,depth=.84){
    at(x+.08*r,.058,z-.07*r,0,r,0,0,1,1,depth)
    add('contact',contact)
  }
  function bone(key,p){
    place(key,()=>p.shape,matrix.multiplyMatrices(base.matrix,p.matrix))
  }
  // 既に焼いた骨格は、2回目以降CPU側の頂点配列を組み立てない。
  function rig(prefix,model){
    model.parts.forEach((p,i)=>{
      const key=prefix+i
      if(!entries.has(key))entries.set(key,{geo:geometry(p.shape),mat:matte,count:0})
      bone(key,p)
    })
  }
  function flush(){
    for(const e of entries.values()){
      e.mesh.visible=e.count>0
      e.mesh.count=e.count
      if(e.count)e.mesh.instanceMatrix.needsUpdate=true
      e.count=0
    }
  }
  return {at,add,shade,rig,flush,matte,offset:m=>{parent=m}}
}
