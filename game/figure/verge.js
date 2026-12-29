// 道の中心は進軍と運搬が使う折れ線。絵だけを1/4マスの積み木で縁取る。
// 判定用のマス・通行止め・巣の抽選には一切書き込まない。
import {hash,noise} from '../mapgen.js'

const grid=4, step=1/grid
// 踏み固めた中央、砂、土。産地へは細めで赤みのある道。
const dirt=['','f4c888','ebba77','d59a5f','e8ad6e','dc995b','c88650']
// 肩の段、若芽、陰、花芯。氷雪は雪の吹き溜まり、溶岩は焼けた石。
const banks=[
  ['80b94f','bfdc55','529637','ffd34e'],
  ['ba6147','ffbe5e','8b4741','ff7641'],
  ['d9f4fc','faffff','75bfd4','4cdbe8'],
  ['399772','9fdb5a','1b7855','ff946e'],
  ['b99078','c2c867','83814c','f6c34e']
]

function patch(s,x,z,w,d,h,c){
  s.quad([x,h,z],[x,h,z+d],[x+w,h,z+d],[x+w,h,z],c)
}
function sprout(s,x,z,b,v){
  const [,tip,base,heart]=banks[b]
  const scale=.78+.41*v
  for(let j=-1;j<=1;j++){
    const height=(j?.143:.26)*scale
    s.box(x+j*.079,.045+height/2,z+(j===1?.05:0),.075,height,.107,j<0?base:tip)
  }
  if(v>.72&&b!==1&&b!==2){
    const h=.31*scale
    s.box(x,h,z,.278,.065,.103,'fffbe4')
    s.box(x,h,z,.113,.061,.278,'fffbe4')
    s.box(x,h+.053,z,.102,.068,.1,heart)
  }
}

// 先に近い側の線分を決める。角の内側や合流部で重なった面を描かない。
export function trailsOnField(m,chunk){
  const {W,H,cx,cy,seed}=m
  const width=W*grid,height=H*grid
  const dist=new Float32Array(width*height).fill(8)
  const lane=new Uint8Array(width*height)
  const rise=new Uint8Array(width*height)
  for(const [r,{pts}] of m.roads.entries())for(let j=1;j<pts.length;j++){
    const [a,b]=pts[j-1],[u,v]=pts[j],dx=u-a,dz=v-b
    const x0=Math.max(0,Math.floor((Math.min(a,u)-2)*grid))
    const z0=Math.max(0,Math.floor((Math.min(b,v)-2)*grid))
    const x1=Math.min(width,(Math.max(a,u)+2)*grid)
    const z1=Math.min(height,(Math.max(b,v)+2)*grid)
    for(let i=z0;i<z1;i++)for(let k=x0;k<x1;k++){
      const x=(k+.5)*step-a,z=(i+.5)*step-b
      const t=Math.min(1,Math.max(0,(x*dx+z*dz)/(dx*dx+dz*dz)))
      const d=Math.hypot(x-t*dx,z-t*dz)-(r<4?1.19:.76)
      const index=i*width+k
      if(d<dist[index]){dist[index]=d;lane[index]=r<4?1:4}
    }
  }
  for(let i=0;i<height;i++){
    let run=0,from=0
    for(let k=0;k<=width;k++){
      const index=i*width+k, x=(k+.5)*step,z=(i+.5)*step
      let color=0
      if(k<width&&dist[index]<.62){
        const a=x-cx,b=z-cy
        const away=a*a+b*b
        const cell=Math.round(x)+Math.round(z)*W
        if(away>3.63**2&&m.tile[cell]){
          const r=hash(seed+79,k,i),q=hash(seed+97,k,i)
          const d=dist[index]+(noise(seed+31,x*1.26,z*1.26)-.5)*.36+(r-.5)*.12
          const s=chunk(x,z)
          if(d<.07){
            color=lane[index]+(d>-.12?2:d>-.3||q<.08?1:0)
            // 小石と砂粒を平たい面にまとめ、敵の足跡は見失わないようにする。
            if(r<.038&&away>19){
              patch(s,a-.08,b-.04,.12+.11*q,.111,.015,q<.4?'c78950':'ffe2ab')
              if(q>.68)patch(s,a+.18,b+.062,.09,.073,.023,'ffdda0')
            }
          }else if(away>4.42**2&&d<.44&&q<.87-d){
            const biome=m.biome[cell], [,tip,shadow]=banks[biome]
            rise[index]=r<.46?2:1
            const h=rise[index]*.043
            if(q<.105)sprout(s,a,b,biome,r)
            else if(r>.62)s.box(a,h+.03,b,.166,.066,.14,q>.31?tip:shadow)
          }
        }
      }
      if(run!==color){
        if(run)patch(chunk(from*step,z),from*step-cx,i*step-cy,(k-from)*step,step,.008,dirt[run])
        run=color;from=k
      }
    }
  }

  // ふちの草地は底面と隣に隠れている面を作らない。内陸には段差を出さない。
  const sides=[[1,0],[-1,0],[0,1],[0,-1]]
  for(let i=0;i<rise.length;i++){
    if(!rise[i])continue
    const x=(i%width+.5)*step,z=(Math.floor(i/width)+.5)*step
    const a=x-cx,b=z-cy,h=rise[i]*.043,s=chunk(x,z)
    const color=banks[m.biome[Math.round(z)*W+Math.round(x)]][0]
    patch(s,a-step/2,b-step/2,step,step,h,color)
    for(const [u,v] of sides){
      const other=rise[i+u+v*width]||0
      if(other>=rise[i])continue
      const l=other?other*.043:-.022
      const p=a+(u-v)*step/2,q=b+(v+u)*step/2
      const r=a+(u+v)*step/2,t=b+(v-u)*step/2
      s.quad([p,l,q],[r,l,t],[r,h,t],[p,h,q],color,[u,0,v],.82)
    }
  }
}
