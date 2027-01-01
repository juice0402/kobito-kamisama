// 静物は区画単位、可動部は等しい型ごとに1回。毎フレーム書き直すのは行列のみ。
import {T} from '../../engine/core.js'
import {Shape,TAU} from './shape.js'
import {faceRanges,projectPart,drawFaces} from './visibility.js'
import {outline,packOutline} from './outline.js'
import {sceneryMaterial} from '../battleFocus.js'

export function geometry(s,normal){
  // Float32BufferAttribute 自身が浮動小数点配列を作る。仮の平面・二重コピーは不要。
  const g=new T.BufferGeometry()
  for(const [name,list,n] of [['position',s.pos,3],['normal',s.norm,3],['color',s.col,s.alpha?4:3]])
    g.setAttribute(name,normal&&name==='normal'?normal:new T.Float32BufferAttribute(list,n))
  g.setIndex(s.ind)
  g.computeBoundingSphere()
  return g
}

function contact(s,show=false){
  s.alpha=true
  // 小さな接地影は中心・中間・外周でぼかす。拡大して見る台座は従来の3段。
  const n=show?14:10
  const rings=show?[[.49,.32],[.78,.11],[1,0]]:[[.48,.30],[1,0]]
  s.pos.push(0,0,0);s.col.push(.022,.042,.061,.46);s.norm.push(0,1,0)
  for(const [r,a] of rings){
    for(let i=0;i<n;i++){
      const t=i*TAU/n, j=s.pos.length/3, k=i===n-1?1-n:1
      s.pos.push(Math.sin(t)*r,0,Math.cos(t)*r)
      s.col.push(.022,.042,.061,a)
      s.norm.push(0,1,0)
      if(j<=n)s.ind.push(j,j+k,0)
      else s.q(j,j+k,j-n+k,j-n)
    }
  }
}

export function paint(stage,show=false){
  const {scene,renderer,sun}=stage
  if(renderer)renderer.shadowMap.enabled=false
  // 海は島の裏にも広がる。不透明な地面の後に描き、奥の海を深度テストで落とす。
  if(stage.seaMesh)stage.seaMesh.renderOrder=1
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
  // まとめ描き（柵と巣の石・木と岩と目印）は、1つ描き（地形＝scenery・全体図の林＝decor）と材料を分ける。
  // 同じ材料を両方で使うと、切りかわるたびに three.js が シェーダーの鍵を作りなおす（地上でも全体図でも 毎こま2回）。
  // 同じシェーダーなので、見た目も作られる数も同じ（tools/perfProbe.py shader で見る）。
  // 落ちつかせる量：木・岩・目印（propped）と全体図の林（decor）は .4・地形（scenery）と柵・巣の石（fenced）は 0。
  // 量ごとに別のシェーダーになる（battleFocus.js の customProgramCacheKey）＝下の warm で、出撃のはじめに先に作らせる。
  const fenced=show?matte:sceneryMaterial(matte,0,scenery.userData.focus)
  const propped=show?matte:sceneryMaterial(matte,.4,scenery.userData.focus)
  const shadow=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false})
  const glow=new T.MeshBasicMaterial({vertexColors:true})
  const entries=new Map(), root=new T.Group(), base=new T.Group(), part=new T.Group()
  scene.add(root)
  const matrix=new T.Matrix4()
  // 正射影なので視線方向へずらしても映る位置は変わらない。縁だけを地面すれすれに
  // 集め、重なったブロック同士の境目や顔に色がにじむのを防ぐ。手前の木にも隠れる。
  const back=new T.Matrix4(),rimMatrix=new T.Matrix4(),clip=new T.Matrix4()
  let projection
  function rimPlane(){
    const {cam}=stage,r=cam.matrixWorld.elements
    projection=cam.isOrthographicCamera&&!show?clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).elements:null
    if(Math.abs(r[9])<.01)return back.identity()
    const x=r[8]/r[9],z=r[10]/r[9],h=.071,k=.963
    back.set(1,-x*k,0,x*h, 0,1-k,0,h, 0,-z*k,1,z*h, 0,0,0,1)
  }
  let trace,edge
  function watch(style,pose){
    edge=style;trace=pose
    if(pose)pose.count=0
  }
  // 初回にだけ面のまとまりを登録。輪郭も含め、同じ並びの記録を使い回す。
  function record(geo,mat,bricks,name,loose=false){
    const e={geo,mat,bricks,name,count:0,dirty:Infinity,mask:0,mesh:null,growing:null,original:null,ranges:null,rims:null,pieces:null}
    if(!show&&!loose&&mat!==shadow&&geo.index.count>=36)e.ranges=faceRanges(e,!!name)
    return e
  }
  const cache=(key,build)=>{
    let entry=entries.get(key)
    if(!entry){
      // 試合の兵と中隊長だけ丸い部材を最大6段にする。関節・目・装飾を残し、台座は従来通り。
      const soldier=key.startsWith('army')||key.startsWith('officer')
      const s=key==='castle'?new Shape(.153,18):show?new Shape(.071,16):soldier?new Shape(.114,6):new Shape()
      if(!show&&/^(army|officer|wild|gun|base)/.test(key))s.bricks=[]
      build(s)
      const land=/^(fence|nest)/.test(key),calm=/^(prop|landmark)/.test(key)
      entry=record(geometry(s),s.alpha?shadow:s.lit?glow:calm?propped:land?fenced:matte,s.bricks)
      entries.set(key,entry)
    }
    return entry
  }
  // 同じ型が一斉に来ても、描画用メッシュを作り直すのは型ごとに1フレーム1回。
  // 既存の枠に入る間は GPU に渡す行列へ直接書く。
  function instance(e,m){
    if(!e.count)active.push(e)
    const slot=e.count++
    if(e.mesh&&slot<e.mesh.instanceMatrix.count){
      // 同じ姿勢の木・設備や止まった模型は、前のコマの行列をそのまま使う。
      // Float32 にした値で比較する。動き出した型の残りは比較せず、続けて書く。
      const a=e.mesh.instanceMatrix.array,k=slot*16
      if(e.dirty===Infinity){
        const b=m.elements
        let j=0
        if(slot<e.mesh.count)while(j<16&&a[k+j]===Math.fround(b[j]))j++
        if(j===16)return
        e.dirty=k
      }
      m.toArray(a,k)
      return
    }
    if(!e.growing||slot*16===e.growing.length){
      const buf=new Float32Array(Math.max(4,slot*2)*16)
      if(slot)buf.set(e.growing||e.mesh.instanceMatrix.array)
      e.growing=buf
    }
    m.toArray(e.growing,slot*16)
  }
  function grow(e){
    if(e.mesh){root.remove(e.mesh);e.mesh.dispose()}
    const mesh=e.mesh=new T.InstancedMesh(e.geo,e.mat,e.growing.length/16)
    if(e.name)mesh.name=e.name
    mesh.matrixAutoUpdate=false
    e.dirty=0
    mesh.instanceMatrix.array=e.growing
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false
    root.add(mesh)
    e.growing=null
  }
  function outlineFor(e,style){
    const rims=e.rims??={}
    if(!rims[style]){
      const g=geometry(outline(e.geo,style),e.geo.attributes.normal)
      rims[style]=record(g,glow,null,'outline/'+style)
      // 法線による面の並べ替えを終えてから頂点を共用する。
      packOutline(g)
    }
    return rims[style]
  }
  function prepare(key,build,style){
    const e=cache(key,build)
    if(style)outlineFor(e,style)
    if(e.bricks)pieces(key)
  }
  function place(key,build,m){
    const e=cache(key,build),rim=edge&&outlineFor(e,edge)
    const visible=projection?projectPart(e,m,projection,rim):rim?3:1
    if(visible&1)instance(e,m)
    if(visible&2)instance(rim,rimMatrix.multiplyMatrices(back,m))
    if(trace){
      const i=trace.count++,part=trace.parts[i]??={matrix:new T.Matrix4()}
      part.key=key;part.matrix.copy(m)
    }
  }
  function set(o,x,y,z,yaw,size,rx,rz,w,h,d){
    // 親のない静物や、まっすぐ立つ足・木は Y 軸だけ。Euler と四元数の再計算を省く。
    if(!rx&&!rz){
      const a=Math.cos(yaw/2),b=Math.sin(yaw/2),c=1-2*b*b,s=2*a*b
      const X=size*w,Z=size*d
      o.matrix.set(c*X,0,s*Z,x, 0,size*h,0,y, -s*X,0,c*Z,z, 0,0,0,1)
      return
    }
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
  // 画面と平行な残量表示を視線に沿って奥に置く。敵の頭より上で、手前の模型に隠れる。
  function healthPlane(x,y,z,width,depth){
    const r=stage.cam.matrixWorld.elements
    const back=r[9]>.01?Math.min(depth,Math.max(0,y-.44)/r[9]):0
    base.matrix.set(
      width*r[0],r[4],r[8],x-back*r[8],
      width*r[1],r[5],r[9],y-back*r[9],
      width*r[2],r[6],r[10],z-back*r[10],
      0,0,0,1)
  }
  function add(key,build,x=0,y=0,z=0,yaw=0,size=1,rx=0,rz=0,w=1,h=1,d=1){
    if(!x&&!y&&!z&&!rx&&!yaw&&!rz&&size===1&&w===1&&h===1&&d===1)place(key,build,base.matrix)
    else{
      set(part,x,y,z,yaw,size,rx,rz,w,h,d)
      place(key,build,matrix.multiplyMatrices(base.matrix,part.matrix))
    }
  }
  const footShadow=s=>contact(s,show)
  function shade(x,z,r,depth=.84){
    at(x+.08*r,.058,z-.07*r,0,r,0,0,1,1,depth)
    add('contact',footShadow)
  }
  const rigs=new WeakMap()
  // 既に焼いた骨格は、2回目以降CPU側の頂点配列を組み立てない。
  function rig(prefix,model){
    // 同じ型の左右の手足、4つの車輪を1回にまとめる。関節の姿勢は個別。
    const source=model.model||model // 撃破演出は姿勢だけを控え、元の型を使う
    let keys=rigs.get(source)
    if(!keys){
      const made=new Map()
      keys=source.parts.map(({shape},i)=>{
        if(made.has(shape))return made.get(shape)
        const key=prefix+i
        made.set(shape,key)
        if(!entries.has(key))entries.set(key,record(geometry(shape),matte))
        return key
      })
      rigs.set(source,keys)
    }
    for(let i=0;i<keys.length;i++)place(keys[i],null,matrix.multiplyMatrices(base.matrix,model.parts[i].matrix))
  }
  let active=[],last=[]
  function flush(){
    // 一度出会ったすべての模型を毎フレーム走査しない。
    for(const e of last)if(!e.count)e.mesh.visible=false
    for(const e of active){
      if(e.growing)grow(e)
      e.mesh.visible=true
      e.mesh.count=e.count
      const buf=e.mesh.instanceMatrix
      if(e.dirty!==Infinity){
        // 描く前に続けて flush された古い範囲があれば、未転送の先頭も含める。
        const start=buf.updateRanges.length?Math.min(e.dirty,buf.updateRanges[0].start):e.dirty
        buf.clearUpdateRanges()
        buf.addUpdateRange(start,e.count*16-start)
        buf.needsUpdate=true
        e.dirty=Infinity
      }
      if(e.ranges){drawFaces(e,projection);e.mask=0}
      e.count=0
    }
    const tmp=last;last=active;active=tmp;active.length=0
  }
  // 分解は元の頂点・色を共有し、閉じた積み木をまとめた面番号だけ別にする。
  function pieces(key){
    const e=entries.get(key)
    if(e.pieces)return e.pieces
    const groups=[[],[]],{geo:g,bricks}=e
    if(bricks)for(let i=0;i<bricks.length;i++){
      const {start,y,z}=bricks[i],end=bricks[i+1]?.start??e.original?.length??g.index.count
      const upper=key.startsWith('gun')?z>.29:y>(key.startsWith('base')?.28:.65)
      for(let k=start;k<end;k++)groups[+upper].push((e.original||g.index.array)[k])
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
      entries.set(id,record(sub,e.mat,null,null,true))
      return {key:id,center:low.lerp(high,.5)}
    })
  }
  function loose(id,m){
    const e=entries.get(id)
    if(!projection||projectPart(e,m,projection))instance(e,m)
  }
  // 出撃のはじめに1回：まだ描いていない材料のシェーダーを先に作らせる（あとで木・柵・全体図の林が はじめて映る こまが止まらない）。
  // 大きさ0の物を1回だけ描いて、描けたら外す。木と岩（propped）・柵と巣の石（fenced）・全体図の林（decor の1つ描き）。
  function warm(){
    if(show)return
    const zero=new T.Matrix4().makeScale(0,0,0)
    const once=mesh=>{
      mesh.frustumCulled=false
      mesh.onAfterRender=()=>{mesh.removeFromParent();mesh.dispose?.()}
      root.add(mesh)
    }
    let geo
    for(const e of entries.values())if(e.mat===matte){geo=e.geo;break}
    if(geo)for(const mat of [propped,fenced]){
      const mesh=new T.InstancedMesh(geo,mat,1)
      mesh.setMatrixAt(0,zero);once(mesh)
    }
    const groves=scene.getObjectByName('mapGroves')
    if(groves){const mesh=new T.Mesh(groves.geometry,decor);mesh.scale.setScalar(0);once(mesh)}
  }
  return {at,add,healthPlane,shade,rig,flush,matte,scenery,shadow,decor,rimPlane,watch,pieces,loose,prepare,warm,offset:m=>{parent=m}}
}
