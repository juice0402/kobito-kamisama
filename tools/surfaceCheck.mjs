// 向きが同じ長方形の面を比較。中心や辺が一致しなくても、面積を持つ重なりを拾う。
// 頂点の色が同じ面・隣り合うだけの面・背中合わせの面は点滅の原因にならない。
import assert from 'node:assert/strict'
const dot=(p,n)=>p[0]*n[0]+p[1]*n[1]+p[2]*n[2]
const axis=(p,q)=>{
  const d=p.map((v,i)=>v-q[i]),len=Math.hypot(...d)
  return d.map(v=>v/len)
}
function separated(a,b,n){
  const u=a.map(p=>dot(p,n)),v=b.map(p=>dot(p,n))
  return Math.min(Math.max(...u),Math.max(...v))-Math.max(Math.min(...u),Math.min(...v))<1e-6
}

export function checkSurfaces({pos,norm,col},name,gap=.00005){
  const groups=new Map()
  for(let i=0;i<pos.length;i+=12){
    const n=Array.from(norm.slice(i,i+3)),key=n.map(v=>Math.round(v*1e5)).join()
    const points=[0,3,6,9].map(j=>Array.from(pos.slice(i+j,i+j+3)))
    const tone=[0,1,2].map(j=>(col[i+j]+col[i+j+3]+col[i+j+6]+col[i+j+9])/4)
    const dirs=[axis(points[1],points[0]),axis(points[3],points[0])]
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push({points,dirs,tone,d:dot(points[0],n),id:i/12})
  }
  for(const group of groups.values()){
    group.sort((a,b)=>a.d-b.d)
    for(let i=0;i<group.length;i++){
      const a=group[i]
      for(let j=i+1;j<group.length;j++){
        const b=group[j]
        if(b.d-a.d>gap)break
        if(a.tone.every((v,k)=>Math.abs(v-b.tone[k])<.00001))continue
        if([...a.dirs,...b.dirs].some(n=>separated(a.points,b.points,n)))continue
        assert.fail(name+' 面 '+a.id+' と '+b.id+' が重なる（差 '+(b.d-a.d)+'）')
      }
    }
  }
}
