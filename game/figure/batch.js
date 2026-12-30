// 静物は区画単位、可動部は等しい型ごとに1回。毎フレーム書き直すのは行列のみ。
import {T} from '../../engine/core.js'
import {Shape,TAU} from './shape.js'
import {outline} from './outline.js'
import {sceneryMaterial} from '../battleFocus.js'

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
  const scenery=show?matte:sceneryMaterial(matte)
  // 木・岩・目印の小物は いつも落ちついた色に。資源・巣・ワイルドトイ・敵は あざやかなまま（しょーくん 12/30）。
  const decor=show?matte:sceneryMaterial(matte,.4,scenery.userData.focus)
  const shadow=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false})
  const glow=new T.MeshBasicMaterial({vertexColors:true})
  const entries=new Map(), root=new T.Group(), base=new T.Group(), part=new T.Group()
  scene.add(root)
  const matrix=new T.Group().matrix
  // 正射影なので視線方向へずらしても映る位置は変わらない。縁だけを地面すれすれに
  // 集め、重なったブロック同士の境目や顔に色がにじむのを防ぐ。手前の木にも隠れる。
  const back=new T.Matrix4(),rimMatrix=new T.Matrix4()
  function rimPlane(){
    const r=stage.cam.matrixWorld.elements
    if(Math.abs(r[9])<.01)return back.identity()
    const x=r[8]/r[9],z=r[10]/r[9],h=.071,k=.963
    back.set(1,-x*k,0,x*h, 0,1-k,0,h, 0,-z*k,1,z*h, 0,0,0,1)
  }
  let trace,edge
  function watch(style,pose){
    edge=style;trace=pose
    if(pose)pose.count=0
  }
  const cache=(key,build)=>{
    let entry=entries.get(key)
    if(!entry){
      // 共用の試合用原型と、台座で拡大して見るときの分割数。
      const s=key==='castle'?new Shape(.153,18):show?new Shape(.071,16):new Shape()
      if(!show&&/^(army|officer|wild|gun|base)/.test(key))s.bricks=[]
      build(s)
      const land=/^(fence|nest)/.test(key),calm=/^(prop|landmark)/.test(key)
      entry={geo:geometry(s),mat:s.alpha?shadow:s.lit?glow:calm?decor:land?scenery:matte,count:0,bricks:s.bricks}
      entries.set(key,entry)
    }
    return entry
  }
  function instance(e,m){
    if(!e.mesh||e.count>=e.mesh.instanceMatrix.count){
      const o=e.mesh
      e.mesh=new T.InstancedMesh(e.geo,e.mat,Math.max(4,e.count*2))
      if(e.name)e.mesh.name=e.name
      if(o){
        e.mesh.instanceMatrix.array.set(o.instanceMatrix.array)
        root.remove(o);o.dispose()
      }
      e.mesh.frustumCulled=false
      root.add(e.mesh)
    }
    e.mesh.setMatrixAt(e.count++,m)
  }
  function place(key,build,m){
    const e=cache(key,build)
    instance(e,m)
    if(edge){
      if(!e[edge]) {
        const rim=e[edge]={geo:geometry(outline(e.geo,edge)),mat:glow,count:0,name:'outline/'+edge}
        entries.set('rim/'+edge+'/'+key,rim)
      }
      instance(e[edge],rimMatrix.multiplyMatrices(back,m))
    }
    if(trace){
      const i=trace.count++,part=trace.parts[i]??={matrix:new T.Matrix4()}
      part.key=key;part.matrix.copy(m)
    }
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
      if(!e.mesh)continue // 混戦で省いた部品は、初めて必要になるまで生成しない。
      e.mesh.visible=e.count>0
      e.mesh.count=e.count
      if(e.count)e.mesh.instanceMatrix.needsUpdate=true
      e.count=0
    }
  }
  // 分解は元の頂点・色を共有し、閉じた積み木をまとめた面番号だけ別にする。
  function pieces(key){
    const e=entries.get(key)
    if(e.pieces)return e.pieces
    const groups=[[],[]],{geo:g,bricks}=e
    if(bricks)for(let i=0;i<bricks.length;i++){
      const {start,y,z}=bricks[i],end=bricks[i+1]?.start??g.index.count
      const upper=key.startsWith('gun')?z>.29:y>(key.startsWith('base')?.28:.65)
      for(let k=start;k<end;k++)groups[+upper].push(g.index.array[k])
    }
    if(groups.some(a=>!a.length))return e.pieces=[{key,center:g.boundingSphere.center}]
    return e.pieces=groups.map((indices,i)=>{
      const id='loose/'+key+'/'+i,sub=new T.BufferGeometry()
      for(const name in g.attributes)sub.setAttribute(name,g.attributes[name])
      sub.setIndex(indices)
      const low=new T.Vector3(Infinity,Infinity,Infinity),high=low.clone().negate(),v=new T.Vector3()
      for(const j of indices){
        v.fromBufferAttribute(g.attributes.position,j)
        low.min(v);high.max(v)
      }
      entries.set(id,{geo:sub,mat:e.mat,count:0})
      return {key:id,center:low.lerp(high,.5)}
    })
  }
  return {at,add,shade,rig,flush,matte,scenery,rimPlane,watch,pieces,loose:(id,m)=>instance(entries.get(id),m),offset:m=>{parent=m}}
}
