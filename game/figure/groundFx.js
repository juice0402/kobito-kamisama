// 戦場の面と時計を1枚にまとめる。芝・道の上、足元の輪と模型の下。
// 深度は読むだけ。模型を切り抜くための再描画も、画面のテクスチャ転送も不要。
import {T} from '../../engine/core.js'

const TAU=2*Math.PI, floor=.06, sides=56
const circle=Array.from({length:sides},(_,i)=>[Math.cos(i*TAU/sides),Math.sin(i*TAU/sides)])
const clamp=t=>Math.max(0,Math.min(1,t))

// 同じ予告の円が重なるときは、両円の交点を通る直線で分けて一度だけ塗る。
// 距離²−半径²が小さい側を残すので、半径違い、包含、同心円にも対応する。
function cells(areas){
  return areas.map(({x,y,r},i)=>{
    let p=circle.map(([u,v])=>[r*u,r*v])
    for(let j=0;j<areas.length&&p.length;j++){
      if(j===i)continue
      const other=areas[j],a=other.x-x,b=other.y-y,d=a*a+b*b
      if(d>=(r+other.r)**2)continue
      if(!d){
        if(r<other.r||r===other.r&&i>j)return []
        continue
      }
      const k=(d+r*r-other.r*other.r)*.5,out=[]
      let [u,v]=p[p.length-1],prev=a*u+b*v-k
      for(const point of p){
        const [m,n]=point,next=a*m+b*n-k
        if((prev>0)!==(next>0)){
          const t=prev/(prev-next)
          out.push([u+(m-u)*t,v+(n-v)*t])
        }
        if(next<=0)out.push(point)
        u=m;v=n;prev=next
      }
      p=out
    }
    return p
  })
}

export function groundFx(scene,C){
  const material=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthTest:true,depthWrite:false,toneMapped:false})
  const mesh=new T.Mesh(new T.BufferGeometry(),material)
  mesh.name='groundFx'
  mesh.frustumCulled=false
  mesh.visible=false
  mesh.renderOrder=1
  scene.add(mesh)
  let pos,color,index,vertices=0,indices=0,capacity=0,ox=0,oz=0
  const ink=new T.Color(),inks=new Map()
  let opacity=1,previous=[],parts,warming=false
  // 最初の予告で シェーダーを作ると、その こまが 一瞬 止まる。出撃の はじめ（カットインの うしろ）に、
  // 面積0・透明の 三角を 1回だけ 描いて 先に作らせる。描けたら すぐ しまう。
  mesh.onAfterRender=()=>{if(warming){warming=false;mesh.visible=false}}
  function warm(){
    if(mesh.visible)return
    begin();reserve(3);paint('#000000',0)
    for(let i=0;i<3;i++)point(0,0)
    triangle(0,1,2);end();warming=true
  }
  // 平常時は確保しない。混戦で足りないときだけ倍にする。
  function reserve(extra){
    if(vertices+extra<=capacity)return
    capacity=Math.max(512,2*capacity,vertices+extra)
    const geo=new T.BufferGeometry()
    function grow(old,size){
      const attr=new T.Float32BufferAttribute(capacity*size,size)
      if(old)attr.array.set(old.array)
      return attr.setUsage(T.DynamicDrawUsage)
    }
    pos=grow(pos,3);color=grow(color,4)
    // 同梱の Three.js で必要な幅の索引を選ぶ（visibility.js と同じ）。
    geo.setIndex([capacity])
    const Index=geo.index.constructor,ids=new Index(capacity*6,1)
    if(index)ids.array.set(index.array)
    index=ids.setUsage(T.DynamicDrawUsage)
    geo.setAttribute('position',pos);geo.setAttribute('color',color);geo.setIndex(index)
    mesh.geometry.dispose()
    mesh.geometry=geo
  }
  function begin(world){
    vertices=indices=0
    mesh.visible=warming=false
    if(world)[ox,oz]=world.toWorld(0,0)
  }
  function end(){
    mesh.visible=indices>0
    mesh.geometry.setDrawRange(0,indices)
    if(!indices)return
    for(const attr of [pos,color,index]){
      attr.clearUpdateRanges()
      attr.addUpdateRange(0,attr===index?indices:vertices*attr.itemSize)
      attr.needsUpdate=true
    }
  }
  // 色の字（#rrggbb か #rrggbbaa）を読むのは 色ごとに1回だけ。毎こま 字を切って読み直さない（ゴミを出さない）。
  function paint(hex,alpha){
    let c=inks.get(hex)
    if(!c){
      ink.setStyle(hex.slice(0,7))
      inks.set(hex,c=[ink.r,ink.g,ink.b,hex.length===9?parseInt(hex.slice(7),16)/255:1])
    }
    ink.r=c[0];ink.g=c[1];ink.b=c[2]
    opacity=clamp(alpha)*c[3]
  }
  // 配列へ じかに書く（小数を1つずつ関数へ渡すと、Chrome ではその数だけ小さなゴミが出る）。入る値は前と同じ。
  function point(x,z){
    const a=pos.array,c=color.array,i=vertices*3,j=vertices*4
    a[i]=x+ox;a[i+1]=floor;a[i+2]=z+oz
    c[j]=ink.r;c[j+1]=ink.g;c[j+2]=ink.b;c[j+3]=opacity
    vertices++
  }
  function triangle(i,j,k){
    const a=index.array
    a[indices++]=i;a[indices++]=j;a[indices++]=k
  }
  function band(i){
    triangle(i,i+1,i+2);triangle(i+2,i+1,i+3)
  }
  function area(areas,progress,soft){
    const many=areas.length>1
    // ボスの構え中は形が不変。読み込みで座標が入れ替わったら作り直す。
    if(many&&(previous.length!==areas.length||areas.some(({x,y,r},i)=>{
      const p=previous[i]
      return p.x!==x||p.y!==y||p.r!==r
    }))){
      previous=areas.map(({x,y,r})=>({x,y,r}))
      parts=cells(previous)
    }
    paint('#da0c30',(soft?.085:.226)+clamp(progress)*(soft?.095:.187))
    for(let i=0;i<areas.length;i++){
      const {x,y,r}=areas[i],poly=many?parts[i]:circle,scale=many?1:r,base=vertices
      reserve(poly.length)
      for(const [u,v] of poly)point(x+u*scale,y+v*scale)
      for(let j=2;j<poly.length;j++)triangle(base,base+j,base+j-1)
      if(!many)ring(x,y,r,'#b5243f',1,1,null,2)
    }
  }
  // 横向きの全体図でも時計は画面の12時から。線の太さはCSSピクセル基準。
  function ring(x,y,r,hex,amount=1,alpha=1,dash=null,width=2.5){
    if(!(r>0&&amount>0&&alpha>0))return
    const px=r*C.s,half=Math.min(r*.42,width*.5/C.s)
    const start=-C.yaw-Math.PI/2,span=TAU*clamp(amount)
    const count=dash?.length?Math.max(1,Math.round(px*span/(dash[0]+dash[1]))):1
    const length=span/count*(dash?.length?dash[0]/(dash[0]+dash[1]):1)
    const n=Math.max(2,Math.ceil(length*Math.min(12,Math.max(4,Math.sqrt(px)))))
    paint(hex,alpha)
    reserve(2*(n+1)*count)
    for(let j=0;j<count;j++)for(let i=0;i<=n;i++){
      const angle=start+j*span/count+length*i/n,u=Math.cos(angle),v=Math.sin(angle)
      point(x+u*(r+half),y+v*(r+half))
      point(x+u*(r-half),y+v*(r-half))
      if(i)band(vertices-4)
    }
  }
  // オペレーターが つまんでいる間の「置ける地面」。ます目をつないだ面で、中心から はしへ うすくなる（list＝[x,y,x,y…]）。
  function tiles(list,hex,alpha,cx,cy,span,half){
    reserve(2*list.length)
    const fade=span*.38
    for(let i=0;i<list.length;i+=2){
      const base=vertices
      for(let k=0;k<4;k++){
        const u=list[i]+(k&1?half:-half),v=list[i+1]+(k&2?half:-half)
        paint(hex,alpha*clamp((span-Math.hypot(u-cx,v-cy))/fade))
        point(u,v)
      }
      triangle(base,base+2,base+1);triangle(base+1,base+2,base+3)
    }
  }
  // 予告中の二方向とも、道そのものに細長い面を沿わせる。
  function road(pts){
    const first=4
    if(pts.length<=first+1)return
    reserve(4*(pts.length-first))
    for(const [width,hex] of [[7,'#9a401757'],[3,'#ffce61da']]){
      paint(hex,1)
      let start=vertices
      for(let i=first;i<pts.length;i++){
        const [x,y]=pts[i],a=pts[Math.max(first,i-1)],b=pts[Math.min(pts.length-1,i+1)]
        const dx=b[0]-a[0],dy=b[1]-a[1],m=width*.5/(C.s*(Math.hypot(dx,dy)||1))
        point(x+dy*m,y-dx*m);point(x-dy*m,y+dx*m)
        if(vertices>start+2)band(vertices-4)
      }
    }
  }
  return {begin,end,ring,area,road,tiles,warm}
}
