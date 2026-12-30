// 戦場専用。各ボクセルの面を法線と2辺の方向に広げ、裏向きの面だけを描く。
// 元の凹凸・関節をたどり、顔や模様、手前の地形は通常の深度テストで残す。
const styles={
  enemy:[.045,0xff4350,0xb41133],
  captain:[.066,0xf21e42,0x930729],
  boss:[.115,0xe60e40,0x810427],
  wild:[.033,0xf5ac42,0xbc7629],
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
