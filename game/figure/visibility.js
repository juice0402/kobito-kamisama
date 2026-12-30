// 地形の頂点は島を作るときに一度だけ並べる。列ごとに1回の描画で、
// カメラを動かしたときは最初と最後の区画だけを選び直す。
import {T} from '../../engine/core.js'
import {Shape} from './shape.js'

const {min,max,abs,floor}=Math
export function terrainBands(){
  const columns=new Map()
  function chunk(x,z){
    const col=floor(x/5),row=floor(z/4)
    if(!columns.has(col))columns.set(col,new Map())
    const rows=columns.get(col)
    if(!rows.has(row))rows.set(row,new Shape())
    return rows.get(row)
  }
  function* build(group,material,plaza){
    const bands=[]
    function add(shapes){
      // 先に必要な長さだけ数え、元の区画から転送用の配列に直接書き込む。
      let size=0,south=0,east=0
      for(const {norm,ind} of shapes)for(let i=0;i<ind.length;i+=6){
        const j=ind[i]*3
        if(norm[j]===-1||norm[j+1]===-1||norm[j+2]===-1)continue
        size+=12
        if(norm[j]!==1)south+=6
        if(norm[j+2]!==1)east+=6
      }
      if(!size)return
      const g=new T.BufferGeometry(),bounds=[]
      for(const name of ['position','normal','color'])g.setAttribute(name,new T.Float32BufferAttribute(size,3))
      const {position:{array:P},normal:{array:N},color:{array:C}}=g.attributes
      const index=new Array(south+east)
      let cursor=0,front=0,side=south
      function quad(i,v){
        index[i]=v;index[i+1]=v+1;index[i+2]=v+2
        index[i+3]=v;index[i+4]=v+2;index[i+5]=v+3
      }
      for(const part of shapes){
        const {pos,norm,col,ind}=part
        const start=front
        let left=Infinity,right=-Infinity,near=Infinity,far=-Infinity,low=Infinity,high=-Infinity
        // Shape の地形は独立した四角形。両方の視点で裏を向く面は頂点も保持しない。
        for(let i=0;i<ind.length;i+=6){
          const j=ind[i]*3,nx=norm[j],ny=norm[j+1],nz=norm[j+2]
          if(nx===-1||ny===-1||nz===-1)continue
          const v=cursor/3
          for(let a=j;a<j+12;a+=3){
            const x=pos[a],y=pos[a+1],z=pos[a+2]
            left=min(left,x);right=max(right,x);near=min(near,z);far=max(far,z)
            low=min(low,y);high=max(high,y)
            P[cursor]=x;P[cursor+1]=y;P[cursor+2]=z
            N[cursor]=norm[a];N[cursor+1]=norm[a+1];N[cursor+2]=norm[a+2]
            C[cursor]=col[a];C[cursor+1]=col[a+1];C[cursor+2]=col[a+2]
            cursor+=3
          }
          // 南から見ると真東、東から見ると真南の面は幅がゼロ。
          if(nx!==1){quad(front,v);front+=6}
          if(nz!==1){quad(side,v);side+=6}
        }
        if(start!==front)bounds.push({left,right,near,far,low,high,start,end:front})
      }
      g.setIndex(index)
      const mesh=new T.Mesh(g,material)
      g.setDrawRange(0,south)
      // 区画の実際の端（枝先や橋の張り出しを含む）で判定する。
      mesh.frustumCulled=false
      mesh.matrixAutoUpdate=false
      group.add(mesh)
      bands.push({mesh,south,bounds})
    }
    for(const rows of columns.values()){
      add([...rows.keys()].sort((a,b)=>a-b).map(key=>rows.get(key)))
      rows.clear()
      yield
    }
    columns.clear()
    add([plaza])
    const clip=new T.Matrix4()
    return cam=>{
      const valid=cam.isOrthographicCamera
      const sideways=valid&&abs(cam.matrixWorld.elements[8])>.001
      const m=valid&&clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).elements
      for(const {mesh,south,bounds} of bands){
        const g=mesh.geometry
        if(!valid||sideways){
          mesh.visible=true
          g.setDrawRange(sideways?south:0,sideways?g.index.count-south:south)
          continue
        }
        // 南向きの投影では画面の横軸は X、縦軸は Y と -Z。境界に丸めの余白を持たせる。
        let start=south,end=0
        for(const b of bounds){
          if(m[0]*b.right+m[12]<-1.001||m[0]*b.left+m[12]>1.001||
             m[5]*b.high+m[9]*b.near+m[13]<-1.001||m[5]*b.low+m[9]*b.far+m[13]>1.001)continue
          start=min(start,b.start);end=b.end
        }
        mesh.visible=end>start
        g.setDrawRange(start,max(0,end-start))
      }
    }
  }
  return {chunk,build}
}

// 模型の面番号を [-X, +Z, 上と斜面, +X, -Z, 下] の順に一度だけまとめる。
// この順なら、南・東のどちらの視点も上と手前を連続した範囲で描ける。
// 分解用には積み木順の面番号を残す。輪郭は裏面を使うので向きを反転。
export function faceRanges(e,reverse=false){
  const g=e.geo,{array:idx}=g.index,n=g.attributes.normal.array
  const buckets=[[],[],[],[],[],[]],ends=[0],sign=reverse?-1:1
  if(e.bricks)e.original=idx.slice()
  for(let i=0;i<idx.length;i+=3){
    const j=idx[i]*3,x=n[j]*sign,y=n[j+1]*sign,z=n[j+2]*sign
    const slot=!y&&!z?(x<0?0:3):!x&&!y?(z>0?1:4):!x&&!z&&y<0?5:2
    buckets[slot].push(idx[i],idx[i+1],idx[i+2])
  }
  let count=0
  for(const bucket of buckets){
    idx.set(bucket,count);count+=bucket.length;ends.push(count)
  }
  return ends
}

// 輪郭は視線に沿って移動するので、画面上の軸と面の向きは本体と共通。
// 輪郭だけ画面端に残る場合があるため、外接球は別に判定する。
function overlaps(s,u0,v0,ux,uy,uz,vx,vy,vz){
  if(!s)return true
  const {x,y,z}=s.center,r2=s.radius*s.radius
  const u=abs(u0+ux*x+uy*y+uz*z)-1.002
  if(u>0&&u*u>r2*(ux*ux+uy*uy+uz*uz))return false
  const v=abs(v0+vx*x+vy*y+vz*z)-1.002
  return v<=0||v*v<=r2*(vx*vx+vy*vy+vz*vz)
}
function include(entry,first,last){
  entry.start=entry.count?min(entry.start,first):first
  entry.end=entry.count?max(entry.end,last):last
}
// 戻り値の下位ビットは本体、次のビットは縁。
export function projectPart(entry,pose,m,rim){
  const a=pose.elements
  const u0=m[0]*a[12]+m[8]*a[14]+m[12],v0=m[1]*a[12]+m[5]*a[13]+m[9]*a[14]+m[13]
  let visible=rim?3:1
  const inside=abs(u0)<1&&abs(v0)<1
  if(inside&&!entry.ranges)return visible
  const ux=m[0]*a[0]+m[8]*a[2],uy=m[0]*a[4]+m[8]*a[6],uz=m[0]*a[8]+m[8]*a[10]
  const vx=m[1]*a[0]+m[5]*a[1]+m[9]*a[2],vy=m[1]*a[4]+m[5]*a[5]+m[9]*a[6],vz=m[1]*a[8]+m[5]*a[9]+m[9]*a[10]
  if(!inside){
    if(!overlaps(entry.geo.boundingSphere,u0,v0,ux,uy,uz,vx,vy,vz))visible&=2
    if(rim&&!overlaps(rim.geo.boundingSphere,u0,v0,ux,uy,uz,vx,vy,vz))visible&=1
  }
  if(visible&&entry.ranges){
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
    const first=x<0?0:z>0?1:2,last=y<0?6:z<0?5:x>0?4:3
    if(visible&1)include(entry,first,last)
    if(visible&2)include(rim,first,last)
  }
  return visible
}
