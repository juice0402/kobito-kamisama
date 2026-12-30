// 道の中心は進軍と運搬が使う折れ線。絵だけを1/4マスの積み木で縁取る。
// 判定用のマス・通行止め・巣の抽選には一切書き込まない。
import {hash,noise} from '../mapgen.js'
import {ground} from './voxel.js'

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
// 草や石の小さな積み木。見えない底・北・西の面は作らない。
function block(s,x,y,z,w,h,d,c){
  s.at(x,y,z,c)
  ground(s,w,h,d)
}
// 同じ値が続く1/4マスを長方形にまとめる。12マスの区画はまたがない（画面の外の区画を描かないため）。
// wide・deep を false にすると、その向きには伸ばさない（壁の面は1列ずつ）。
function* rects(key,width,height,emit,wide=true,deep=true){
  const done=new Uint8Array(key.length),span=12*grid
  for(let i=0;i<height;i++)for(let k=0;k<width;k++){
    if(!k&&i&&i%64===0)yield
    const at=i*width+k,v=key[at]
    if(!v||done[at])continue
    const right=wide?Math.min(width,k-k%span+span):k+1
    const bottom=deep?Math.min(height,i-i%span+span):i+1
    let w=1,d=1
    while(k+w<right&&key[at+w]===v&&!done[at+w])w++
    rows:while(i+d<bottom){
      for(let j=0;j<w;j++){
        const o=at+d*width+j
        if(key[o]!==v||done[o])break rows
      }
      d++
    }
    for(let j=0;j<d;j++)done.fill(1,at+j*width,at+j*width+w)
    emit(k,i,w,d,v)
  }
}
function sprout(s,x,z,b,v){
  const [,tip,base,heart]=banks[b]
  const scale=.78+.41*v
  for(let j=-1;j<=1;j++){
    const height=(j?.143:.26)*scale
    block(s,x+j*.079,.045+height/2,z+(j===1?.05:0),.075,height,.107,j<0?base:tip)
  }
  if(v>.72&&b!==1&&b!==2){
    const h=.31*scale
    block(s,x,h,z,.278,.065,.103,'fffbe4')
    block(s,x,h,z,.113,.061,.278,'fffbe4')
    block(s,x,h+.053,z,.102,.068,.1,heart)
  }
}

// 先に近い側の線分を決める。角の内側や合流部で重なった面を描かない。
export function trailsOnField(m,chunk,pond){
  for(const _ of trailSteps(m,chunk,pond)){} // 同期で作る点検・見本用
}
export function* trailSteps(m,chunk,pond,free){
  const {W,H,cx,cy,seed}=m
  const width=W*grid,height=H*grid
  const dist=new Float32Array(width*height).fill(8)
  const lane=new Uint8Array(width*height)
  const rise=new Uint8Array(width*height)
  const tone=new Uint8Array(width*height),hue=new Uint8Array(width*height)
  for(const [r,{pts}] of m.roads.entries()){
    yield
    for(let j=1;j<pts.length;j++){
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
  }
  for(let i=0;i<height;i++){
    if(i%24===0)yield
    for(let k=0;k<width;k++){
      const index=i*width+k, x=(k+.5)*step,z=(i+.5)*step
      if(dist[index]<.62){
        if(pond&&Math.abs(x-pond.x)<1.55&&Math.abs(z-pond.y)<1.38)continue
        const a=x-cx,b=z-cy
        const away=a*a+b*b
        const cell=Math.round(x)+Math.round(z)*W
        if(away>3.63**2&&m.tile[cell]){
          const r=hash(seed+79,k,i),q=hash(seed+97,k,i)
          const d=dist[index]+(noise(seed+31,x*1.26,z*1.26)-.5)*.36+(r-.5)*.12
          const s=chunk(x,z)
          if(d<.07){
            // 1/4マスでも道の土を塗った場所は、巣や花壇の柵を置かない。
            if(free)free[cell]=0
            tone[index]=lane[index]+(d>-.12?2:d>-.3||q<.08?1:0)
            // 小石と砂粒を平たい面にまとめ、敵の足跡は見失わないようにする。
            if(r<.038&&away>19){
              patch(s,a-.08,b-.04,.12+.11*q,.111,.015,q<.4?'c78950':'ffe2ab')
              if(q>.68)patch(s,a+.18,b+.062,.09,.073,.023,'ffdda0')
            }
          }else if(away>4.42**2&&d<.44&&q<.87-d){
            const biome=m.biome[cell], [,tip,shadow]=banks[biome]
            rise[index]=r<.46?2:1
            hue[index]=biome
            const h=rise[index]*.043
            if(q<.105)sprout(s,a,b,biome,r)
            else if(r>.62)block(s,a,h+.03,b,.166,.066,.14,q>.31?tip:shadow)
          }
        }
      }
    }
  }
  // 道の土は色ごとに長方形へ。
  yield
  yield* rects(tone,width,height,(k,i,w,d,v)=>
    patch(chunk((k+.5)*step,(i+.5)*step),k*step-cx,i*step-cy,w*step,d*step,.008,dirt[v]))

  // ふちの草地。底と、隣に隠れる面、カメラに映らない北・西の壁は作らない。内陸には段差を出さない。
  // 同じ高さ・同じ色が続く間は1枚にまとめる。
  yield
  const top=new Uint8Array(rise.length),south=new Uint8Array(rise.length),east=new Uint8Array(rise.length)
  for(let i=0;i<rise.length;i++){
    if(!rise[i])continue
    const code=hue[i]*4+rise[i]*2-1
    top[i]=code
    const below=i+width<rise.length?rise[i+width]:0
    const beside=(i+1)%width?rise[i+1]:0
    if(below<rise[i])south[i]=code+below
    if(beside<rise[i])east[i]=code+beside
  }
  // code＝色×4＋高さ×2−1（＋隣の高さ）。高さは1か2、隣はそれより低い0か1。
  const level=v=>((v-1>>1)%2+1)*.043
  const foot=(v,own)=>{
    const other=v-own
    return other?other*.043:-.022
  }
  yield
  yield* rects(top,width,height,(k,i,w,d,v)=>
    patch(chunk((k+.5)*step,(i+.5)*step),k*step-cx,i*step-cy,w*step,d*step,level(v),banks[v>>2][0]))
  yield
  yield* rects(south,width,height,(k,i,w,d,v)=>{
    const own=v-(v+1)%2,h=level(own),l=foot(v,own)
    const x=k*step-cx,u=x+w*step,z=(i+1)*step-cy
    chunk((k+.5)*step,(i+.5)*step).quad([x,l,z],[u,l,z],[u,h,z],[x,h,z],banks[own>>2][0],[0,0,1],.82)
  },true,false)
  yield
  yield* rects(east,width,height,(k,i,w,d,v)=>{
    const own=v-(v+1)%2,h=level(own),l=foot(v,own)
    const x=(k+1)*step-cx,z=i*step-cy,t=z+d*step
    chunk((k+.5)*step,(i+.5)*step).quad([x,l,t],[x,l,z],[x,h,z],[x,h,t],banks[own>>2][0],[1,0,0],.82)
  },false,true)
}
