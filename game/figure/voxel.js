// 1つの可動部が使う「型」。色・大きさ・姿勢が違っても同じ段数の型を再利用する。
// 面を作るのは準備時だけ。隣のセルが空の面を拾い、同一平面の長方形にまとめる。
const molds=new Map()
const {abs,max,min,round}=Math
function mesh(nx,ny,nz,inside){
  const n=[nx,ny,nz],stride=[1,nx,nx*ny],cells=new Uint8Array(nx*ny*nz)
  let i=0
  for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)
    cells[i++]=inside((2*x+1)/nx-1,(2*y+1)/ny-1,(2*z+1)/nz-1,z)
  const verts=[]
  for(let a=0;a<3;a++){
    const b=(a+1)%3,c=(a+2)%3,U=n[b],V=n[c],mask=new Int8Array(U*V)
    for(let k=0;k<=n[a];k++){
      for(let v=0;v<V;v++)for(let u=0;u<U;u++){
        const at=k*stride[a]+u*stride[b]+v*stride[c]
        mask[u+v*U]=(k?cells[at-stride[a]]:0)-(k<n[a]?cells[at]:0)
      }
      for(let v=0;v<V;v++)for(let u=0;u<U;u++){
        const start=v*U+u,d=mask[start]
        if(!d)continue
        let w=1,h=1
        while(u+w<U&&mask[start+w]===d)w++
        rows:while(v+h<V){
          for(let j=0;j<w;j++)if(mask[start+h*U+j]!==d)break rows
          h++
        }
        for(let j=0;j<h;j++)mask.fill(0,start+j*U,start+j*U+w)
        const p=[0,0,0],norm=[0,0,0]
        p[a]=k/n[a]-.5;norm[a]=d
        for(let j=0;j<4;j++){
          p[b]=(u+((j===1||j===2)===(d>0)?w:0))/U-.5
          p[c]=(v+(j>=2?h:0))/V-.5
          verts.push(...p,...norm)
        }
        u+=w-1
      }
    }
  }
  return new Float32Array(verts)
}
function pattern(id,x,y,z,inside){
  if(!molds.has(id))molds.set(id,mesh(x,y,z,inside))
  return molds.get(id)
}
const cube=mesh(1,1,1,()=>true)
const radial=(x,y,z)=>x*x+z*z<=1.001
const oval=(x,y,z)=>x*x+y*y+z*z<=1.001

// 正規化した面を実寸に戻す。足元や下向きの面は少し濃くする。
export function stamp(s,verts,w,h,d){
  for(let j=0;j<verts.length;j+=24){
    const start=s.pos.length/3
    for(let k=j;k<j+24;k+=6){
      const y=verts[k+1],ny=verts[k+4]
      s.point(verts[k]*w,y*h,verts[k+2]*d,verts[k+3],ny,verts[k+5],
        ny===1?1.065:ny===-1?.72:.956+.125*y)
    }
    s.q(start,start+1,start+2,start+3)
  }
}
export function brick(s,w,h,d){stamp(s,cube,w,h,d)}

// 地面に置く積み木。底・北・西の面は作らない。戦場のカメラは南の上（縦）か東の上（横長の全体図）から
// 見るだけで、この3面は映らない（game/views.js）。カメラの向きを足すときは、ここも直す。
const seen=cube.filter((_,i)=>{const j=i-i%24;return cube[j+3]!==-1&&cube[j+4]!==-1&&cube[j+5]!==-1})
export function ground(s,w,h,d){stamp(s,seen,w,h,d)}

// 上から見た各段の半幅を奥から手前へ指定。帽子・顔など色面の端を揃える。
export function cut(s,halfWidths,h,unit){
  const r=max(...halfWidths),depth=halfWidths.length
  const vertices=pattern('p'+halfWidths.join('.'),2*r,1,depth,
    (x,y,z,i)=>abs(x)*r<halfWidths[i])
  stamp(s,vertices,2*r*unit,h,depth*unit)
}

// 球・筒・円錐台・中空の輪を段に変換。細い軸や瞳は潰さず角材1本で残す。
export function stepped(s,w,h,d,form,ratio=0){
  const limit=s.limit,step=s.pitch
  const count=v=>v<step*2.8?1:min(limit,max(4,2*round(v/step/2)))
  const x=count(w),z=count(d)
  let y=form==='ball'?count(h):1
  let inside=form==='ball'?oval:radial
  if(form==='roof'){
    y=max(2,min(8,round(h/step)))
    inside=(a,b,c)=>max(abs(a),abs(c))<=max(1/x+.001,1-(abs(ratio)-b*ratio)*.5)
  }else if(form==='loop'){
    const n=min(limit,max(6,2*round(w/(4*step))*2))
    const hole=min(ratio,1-1.5/n)
    const ring=pattern('loop'+n+'/'+hole,n,1,n,(u,v,w)=>radial(u,v,w)&&u*u+w*w>=hole*hole)
    stamp(s,ring,w,h,d)
    return
  }
  const id=[form,x,y,z,ratio].join('/')
  stamp(s,pattern(id,x,y,z,inside),w,h,d)
}
