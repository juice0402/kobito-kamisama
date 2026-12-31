import {T} from '../../engine/core.js'

// 戦場専用。各ボクセルの面を法線と2辺の方向に広げ、裏向きの面だけを描く。
// 元の凹凸・関節をたどり、顔や模様、手前の地形は通常の深度テストで残す。
const styles={
  enemy:[.078,0xf5163a,0x600522],
  captain:[.094,0xe20d35,0x50051c],
  boss:[.136,0xec1143,0x720322],
  wild:[.068,0x61e1ff,0x1861ae],
  map:[.116,0xff2949,0xd30d3d]
}
const linear=c=>[16,8,0].map(i=>(((c>>i&255)/255+.055)/1.055)**2.4)
export function outline(g,kind){
  const [r,hi,lo]=styles[kind],light=linear(hi),dark=linear(lo)
  const {position,normal}=g.attributes,a=position.array,n=normal.array
  const pos=new Float32Array(a.length),col=new Float32Array(a.length),ind=[]
  // Shape の各面は四隅を反時計回りで保持。型ごとに一度だけ計算する。
  for(let i=0;i<a.length;i+=12){
    const len=j=>Math.hypot(a[i]-a[i+j],a[i+1]-a[i+j+1],a[i+2]-a[i+j+2])
    const u=r/(len(3)||1),v=r/(len(9)||1)
    for(let h=0;h<3;h++){
      const k=i+h,du=(a[k+3]-a[k])*u,dv=(a[k+9]-a[k])*v,offset=n[k]*r
      pos[k]=a[k]+offset-du-dv
      pos[k+3]=a[k+3]+offset+du-dv
      pos[k+6]=a[k+6]+offset+du+dv
      pos[k+9]=a[k+9]+offset-du+dv
    }
    const j=i/3
    ind.push(j,j+2,j+1,j,j+3,j+2)
  }
  // 上半分は明るい色、足元では地面との境界を濃く。
  const {center,radius}=g.boundingSphere
  for(let i=0;i<a.length;i+=3){
    const t=Math.max(0,Math.min(1,.62+(a[i+1]-center.y)/Math.max(.01,radius)))
    for(let k=0;k<3;k++)col[i+k]=dark[k]+(light[k]-dark[k])*t
  }
  return {pos,norm:n,col,ind}
}

// 縁は光源を使わない。面ごとに異なる法線を外し、位置と色が一致する角だけを共用。
// 初回の型作りで一度だけ。面の順番、表裏、描画区間は変えない。
export function packOutline(g){
  const {position,color}=g.attributes,p=position.array,c=color.array
  const size=position.count,remap=new Uint32Array(size)
  const bits=new Uint32Array(p.buffer,p.byteOffset,p.length),lookup=new Map()
  let end=0
  for(let i=0;i<p.length;i+=3){
    const x=bits[i],y=bits[i+1],z=bits[i+2]
    const hash=x^(y<<11|y>>>21)^(z<<23|z>>>9)
    const j=lookup.get(hash)
    if(j!==undefined&&p[i]===p[j]&&p[i+1]===p[j+1]&&p[i+2]===p[j+2]&&
       c[i]===c[j]&&c[i+1]===c[j+1]&&c[i+2]===c[j+2]){
      remap[i/3]=j/3
      continue
    }
    lookup.set(hash,end)
    remap[i/3]=end/3
    for(let k=0;k<3;k++){p[end]=p[i+k];c[end++]=c[i+k]}
  }
  const index=g.index.array
  for(let i=0;i<index.length;i++)index[i]=remap[index[i]]
  g.deleteAttribute('normal')
  g.setAttribute('position',new T.Float32BufferAttribute(p.subarray(0,end),3))
  g.setAttribute('color',new T.Float32BufferAttribute(c.subarray(0,end),3))
}
