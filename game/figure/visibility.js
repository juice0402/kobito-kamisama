// 島の面は一度だけ作り、画面内にある面の番号のみを描く。
// 境界まで動く間は同じ配列を GPU に残し、毎コマの書き込みを避ける。
import {T} from '../../engine/core.js'
import {TUNE} from '../data/tune.js'
import {Shape} from './shape.js'
import {mapDetail} from './overview.js'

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
    // 地上では正射影のため、Y を地面上の奥行きに直せば左右・前後の比較だけで済む。
    const slope=1/Math.tan(TUNE.kobitoEl*Math.PI/180)
    function add(shapes,size){
      if(!size)return
      const g=new T.BufferGeometry(),bounds=[]
      // 16ビットの面番号に収める。特大の区画だけは32ビットに退避。
      g.setIndex([size])
      const Index=g.index.constructor
      g.setIndex(new Index(size*1.5,1).setUsage(T.DynamicDrawUsage))
      for(const name of ['position','normal','color'])g.setAttribute(name,new T.Float32BufferAttribute(size*3,3))
      const {position:{array:pos},normal:{array:nrm},color:{array:col}}=g.attributes
      const flags=new Uint8Array(size/4),box=new Float32Array(size)
      let cursor=0
      for(const part of shapes){
        const {pos:P,norm:N,col:C,ind}=part
        const start=cursor
        let left=Infinity,right=-Infinity,near=Infinity,far=-Infinity,low=Infinity,high=-Infinity
        for(let i=0;i<ind.length;i+=6){
          const j=ind[i]*3,nx=N[j],ny=N[j+1],nz=N[j+2]
          if(nx===-1||ny===-1||nz===-1)continue
          let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
          for(let a=j;a<j+12;a+=3){
            const x=P[a],y=P[a+1],z=P[a+2]
            const depth=z-slope*y
            x0=min(x0,x);x1=max(x1,x);z0=min(z0,depth);z1=max(z1,depth)
            low=min(low,y);high=max(high,y)
            pos[cursor]=x;nrm[cursor]=N[a];col[cursor++]=C[a]
            pos[cursor]=y;nrm[cursor]=N[a+1];col[cursor++]=C[a+1]
            pos[cursor]=z;nrm[cursor]=N[a+2];col[cursor++]=C[a+2]
          }
          const offset=cursor/3-4
          box[offset]=x0;box[offset+1]=x1;box[offset+2]=z0;box[offset+3]=z1
          left=min(left,x0);right=max(right,x1);near=min(near,z0);far=max(far,z1)
          // 南からは東の面が、東からは南の面が線になる。
          flags[cursor/12-1]=(nx===1?0:1)|(nz===1?0:2)|(mapDetail(pos,cursor-12)?4:0)
        }
        if(cursor>start)bounds.push({left,right,near,far,height:max(abs(low),abs(high)),start:start/3,end:cursor/3})
      }
      if(!cursor)return
      const mesh=new T.Mesh(g,material)
      mesh.frustumCulled=mesh.matrixAutoUpdate=false
      group.add(mesh)
      bands.push({mesh,bounds,flags,box})
    }
    let shapes=[],size=0
    function append(part){
      let n=0
      const {ind,norm}=part
      for(let i=0;i<ind.length;i+=6){
        const j=ind[i]*3
        if(norm[j]!==-1&&norm[j+1]!==-1&&norm[j+2]!==-1)n+=4
      }
      if(size+n>=65535){add(shapes,size);shapes=[];size=0}
      shapes.push(part);size+=n
    }
    for(const rows of columns.values()){
      for(const key of [...rows.keys()].sort((a,b)=>a-b))append(rows.get(key))
      rows.clear()
      yield
    }
    columns.clear()
    append(plaza)
    add(shapes,size)
    const clip=new T.Matrix4(),prev=new T.Matrix4()
    let lastMap
    // 地上では半マス弱の余白に達するまで同じ番号を使う。全体図は縦横の切替時だけ。
    function select(cam,sky=false){
      const valid=cam?.isOrthographicCamera
      const m=valid&&clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).elements
      const side=valid&&abs(m[8])>.001
      const ground=valid&&!sky&&!side&&m[0]>0&&m[5]>0&&m[9]<0
      const mx=ground?m[0]*.42:0,my=ground?-m[9]*.42:0
      if(valid){
        const p=prev.elements
        // 移動中、画角が同じでも左右端の引き算で末尾に丸め誤差が出る。
        if(lastMap===sky&&abs(m[0]-p[0])<1e-9&&abs(m[5]-p[5])<1e-9&&
           abs(m[8]-p[8])<1e-9&&abs(m[9]-p[9])<1e-9&&
           abs(m[12]-p[12])<=mx&&abs(m[13]-p[13])<=my)return
        prev.copy(clip)
      }
      lastMap=valid?sky:undefined
      const axis=side?2:1
      const u=1.001+mx,v=1.001+my
      const x0=ground?(-u-m[12])/m[0]:-Infinity,x1=ground?(u-m[12])/m[0]:Infinity
      const z0=ground?(v-m[13])/m[9]:-Infinity,z1=ground?(-v-m[13])/m[9]:Infinity
      // 調整画面で俯角を変えたときも高さに応じて余白を広げ、見切れを防ぐ。
      const tilt=ground?abs(slope+m[5]/m[9]):0
      for(const {mesh,bounds,flags,box} of bands){
        const g=mesh.geometry,buf=g.index,idx=buf.array
        let k=0
        for(const b of bounds){
          const margin=b.height*tilt,near=z0-margin,far=z1+margin
          if(b.right<x0||b.left>x1||b.far<near||b.near>far)continue
          const edge=b.left<x0||b.right>x1||b.near<near||b.far>far
          for(let a=b.start;a<b.end;a+=4){
            const f=flags[a>>2]
            if(!(f&axis)||sky&&(f&4))continue
            if(edge&&(box[a+1]<x0||box[a]>x1||box[a+3]<near||box[a+2]>far))continue
            idx[k++]=a;idx[k++]=a+1;idx[k++]=a+2
            idx[k++]=a;idx[k++]=a+2;idx[k++]=a+3
          }
        }
        mesh.visible=k>0
        g.setDrawRange(0,k)
        if(k){
          buf.clearUpdateRanges();buf.addUpdateRange(0,k);buf.needsUpdate=true
        }
      }
    }
    select(null)
    return select
  }
  return {chunk,build}
}

// 見えている各部品が必要とする向きをビットで足し合わせる。反対向きの兵が
// 混ざっても描画は型ごとに1回。裏左の面が両端に分かれないよう、番号だけ末尾に重ねる。
// 0=-X、1=+Z、2=上と斜面、3=+X、4=-Z、5=底。どの区間も同じ面を2回含めない。
const order=[5,0,1,2,3,4,2,0,1]
const spans=Array.from({length:64},(_,need)=>{
  let start=0,end=6
  for(let i=0;i<order.length;i++){
    let mask=0
    for(let j=i;j<order.length&&j-i<end-start;j++){
      const bit=1<<order[j]
      if(mask&bit)break
      mask|=bit
      if((mask&need)===need){if(j+1-i<end-start){start=i;end=j+1}break}
    }
  }
  return [start,end]
})

// 分解には積み木順の面番号を残す。輪郭は裏面を使うので向きを反転。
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
  for(const i of order)ends.push(count+=buckets[i].length)
  const packed=new g.index.constructor(count,1)
  for(let i=0;i<order.length;i++)packed.array.set(buckets[order[i]],ends[i])
  g.setIndex(packed)
  return ends
}
export function drawFaces(e,projection){
  const [i,j]=spans[projection?e.mask:63],r=e.ranges
  e.geo.setDrawRange(r[i],r[j]-r[i])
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
    const mask=4|(x<0?1:x>0?8:0)|(z>0?2:z<0?16:0)|(y<0?32:0)
    if(visible&1)entry.mask|=mask
    if(visible&2)rim.mask|=mask
  }
  return visible
}
