import {T} from '../../engine/core.js'
import {Shape} from './shape.js'
import {landmark} from './scenery.js'

// 全体図だけで省く地面の細部。1マスはおおむね6〜16px。
// 基礎の地面・道・岸・橋・大型の飾りは残す。動く模型や攻撃予告には使わない。
export function mapDetail(p,j){
  const {min,max}=Math
  const low=min(p[j+1],p[j+4],p[j+7],p[j+10])
  const high=max(p[j+1],p[j+4],p[j+7],p[j+10])
  if(low<-.02||high>.17)return false
  const w=max(p[j],p[j+3],p[j+6],p[j+9])-min(p[j],p[j+3],p[j+6],p[j+9])
  const d=max(p[j+2],p[j+5],p[j+8],p[j+11])-min(p[j+2],p[j+5],p[j+8],p[j+11])
  // 芝の小さな色むら、下草や縁のごく低い側面。道の天面は残す。
  if(high===low)return high<0&&w<.3&&d<.15
  return high-low<.065&&min(w,d)<.001&&max(w,d)<1.1
}

// 全体図では手前の木を縮めない。倒せる木・岩の位置と回転を島ごとにまとめ、
// 視点の方位・崩れた場所・試合が変わったときだけ面番号を選び直す。
export function* mapGroves(group,decor,props,grove){
  const types=new Map(),trees=[]
  let size=0
  for(const o of props){
    if(o.res)continue
    const id=o.kind?'landmark'+o.kind:o.type
    let shape=types.get(id)
    if(!shape){
      shape=new Shape()
      if(o.kind)landmark(shape,o.kind)
      else grove(shape,o.type)
      types.set(id,shape)
    }
    trees.push({o,shape})
    size+=shape.pos.length
  }
  if(!trees.length)return ()=>{}
  const g=new T.BufferGeometry(),ranges=[]
  for(const name of ['position','normal','color'])g.setAttribute(name,new T.Float32BufferAttribute(size,3))
  const {position:{array:P},normal:{array:N},color:{array:C}}=g.attributes
  const faces=new Uint8Array(size/12)
  let cursor=0
  for(const {o,shape} of trees){
    const a=o.kind?0:o.angle,c=Math.cos(a),s=Math.sin(a),y=o.kind?.007:.014
    const {pos,norm,col}=shape,start=cursor
    for(let j=0;j<pos.length;j+=12){
      const x=c*norm[j]+s*norm[j+2],z=c*norm[j+2]-s*norm[j]
      // 上向きや傾いた面は必ず残す。真横だけは視点で裏表を確定できる。
      const mask=norm[j+1]===0?(z>0?1:0)|(x>0?2:0):norm[j+1]===-1?0:3
      if(!mask)continue
      faces[cursor/12]=mask
      for(let k=j;k<j+12;k+=3){
        P[cursor]=o.x+o.scale*(c*pos[k]+s*pos[k+2])
        N[cursor]=x;C[cursor++]=col[k]
        P[cursor]=y+o.scale*pos[k+1]
        N[cursor]=norm[k+1];C[cursor++]=col[k+1]
        P[cursor]=o.z+o.scale*(c*pos[k+2]-s*pos[k])
        N[cursor]=z;C[cursor++]=col[k+2]
      }
    }
    ranges.push({chip:o.chip,start:start/12,end:cursor/12})
    if(ranges.length%48===0)yield
  }
  // 両方向から見えない面の分は GPU にも残さない。
  for(const attr of Object.values(g.attributes)){
    attr.array=attr.array.slice(0,cursor)
    attr.count=cursor/3
  }
  g.setIndex([cursor/3])
  const Index=g.index.constructor
  g.setIndex(new Index(cursor/2,1).setUsage(T.DynamicDrawUsage))
  const mesh=new T.Mesh(g,decor)
  mesh.name='mapGroves'
  mesh.frustumCulled=mesh.matrixAutoUpdate=mesh.visible=false
  group.add(mesh)
  let last,revision,axis
  return (cam,life,sky)=>{
    mesh.visible=sky
    if(!sky){last=null;return}
    const facing=Math.abs(cam.matrixWorld.elements[8])>.001?2:1
    if(last!==life||revision!==life.revision||axis!==facing){
      last=life;revision=life.revision;axis=facing
      let n=0
      const buf=g.index,idx=buf.array
      for(const {chip,start,end} of ranges){
        if(life.gone(chip))continue
        for(let j=start;j<end;j++)if(faces[j]&axis){
          const a=j*4
          idx[n++]=a;idx[n++]=a+1;idx[n++]=a+2
          idx[n++]=a;idx[n++]=a+2;idx[n++]=a+3
        }
      }
      g.setDrawRange(0,n)
      if(n){buf.clearUpdateRanges();buf.addUpdateRange(0,n);buf.needsUpdate=true}
    }
    mesh.visible=g.drawRange.count>0
  }
}
