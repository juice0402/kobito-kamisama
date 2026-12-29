// 戦場に使う模型の一覧を透過 PAM で標準出力へ。Node + ImageMagick（ゲーム本体には不要）。
// node tools/voxelSheet.mjs | convert pam:- -resize 1200x1200 -quality 80 game/art/catalog.webp
// node tools/voxelSheet.mjs --shop | convert pam:- -resize 2048x1024 -quality 94 game/art/shop.webp
// node tools/voxelSheet.mjs --menu | convert pam:- -resize 1024x512 -quality 90 game/art/menu.webp（ホームと部屋のメニュー絵・4列×2行）
import {showroom} from '../game/figure/showcase.js'
import {entries} from '../game/data/collection.js'
import {T} from '../engine/core.js'
import {offers} from '../game/profile.js'
import {shopModel} from './shopModels.mjs'

const shop=process.argv.includes('--shop'),menu=process.argv.includes('--menu'),size=shop?1024:menu?512:320
const cols=shop||menu?4:10,wide=size*cols,height=shop||menu?2*size:wide
// メニュー絵の並び（toyRoom.css の .a0〜.a7）：編成・ショップ・コレクション・部屋を作る・コードで参加・パイロット・オペレーター・キングトイ
const MENU=['place1','part3','pet0','place0','place3','hero0','s11','king0']
const draw=showroom(),image=Buffer.alloc(wide*height*4),depth=new Float32Array(size*size)
const {min,max,ceil,floor,hypot}=Math
const color=v=>min(255,Math.round(255*max(0,v)**.4545))
if(entries.length>100)throw Error('一覧を10行から拡張してください')
if(shop&&offers.length!==8)throw Error('ショップの4列×2行と表示位置を確認してください')

function face(a,b,c,offset){
  const x1=b[0]-a[0],x2=c[0]-a[0],y1=b[1]-a[1],y2=c[1]-a[1]
  const det=x1*y2-y1*x2
  if(det>=0)return
  const xl=max(0,ceil(min(a[0],b[0],c[0]))),xr=min(size-1,floor(max(a[0],b[0],c[0])))
  const yl=max(0,ceil(min(a[1],b[1],c[1]))),yr=min(size-1,floor(max(a[1],b[1],c[1])))
  for(let y=yl;y<=yr;y++)for(let x=xl;x<=xr;x++){
    const s=((x-a[0])*y2-(y-a[1])*x2)/det,t=((y-a[1])*x1-(x-a[0])*y1)/det,r=1-s-t
    if(s< -1e-7||t< -1e-7||r< -1e-7)continue
    const z=r*a[2]+s*b[2]+t*c[2],point=y*size+x
    if(depth[point]>z)continue
    depth[point]=z
    const target=(offset+y*wide+x)*4
    for(let j=0;j<3;j++)image[target+j]=r*a[3+j]+s*b[3+j]+t*c[3+j]
    image[target+3]=255
  }
}
// 商品を焼くときだけ、隣り合う積み木の奥まった部分に薄い影を入れる。
// 正反対の2点を組にすることで斜めの平面では明暗を相殺する。
function shadeJoints(offset,pixelsPerDepth){
  const taps=[]
  for(const r of [5,14,33])for(let i=0;i<8;i++){
    const a=Math.PI*i/8
    taps.push([Math.round(r*Math.sin(a))*size+Math.round(r*Math.cos(a)),pixelsPerDepth/r])
  }
  const slope=x=>min(1,max(-1,x))
  for(let y=34;y<size-34;y++)for(let x=34;x<size-34;x++){
    const at=y*size+x,z=depth[at]
    if(!Number.isFinite(z))continue
    let shade=0
    for(const [d,k] of taps){
      const a=(depth[at+d]-z)*k,b=(depth[at-d]-z)*k
      if(a< -12||b< -12||a>12||b>12)continue
      shade+=max(0,slope(a)+slope(b))
    }
    const pix=4*(offset+y*wide+x),light=1-min(.32,shade*.021)
    for(let j=0;j<3;j++)image[pix+j]=Math.round(image[pix+j]*light)
  }
}
function icon(entry,index){
  if(menu&&!entry)throw Error('メニュー絵の模型がありません '+MENU[index])
  const yaw=['gun','tower'].includes(entry.group)?.73:.25
  const {scene,cam}=shop?shopModel(entry[0],draw):entry.shop?shopModel(entry.shop,draw):draw({w:size,h:size,t:2.1,entry,view:'sheet',yaw,skin:0})
  cam.updateMatrixWorld(true)
  scene.updateMatrixWorld(true)
  const projection=cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse)
  const pieces=[],pose=new T.Matrix4(),view=new T.Matrix4()
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
  scene.traverseVisible(o=>{
    if(!o.isMesh||o.material.transparent)return
    const g=o.geometry,{position,normal,color:rgb}=g.attributes
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,pose)
      pose.premultiply(o.matrixWorld)
      view.multiplyMatrices(projection,pose)
      const points=[],v=new T.Vector3(),n=new T.Vector3()
      for(let j=0;j<position.count;j++){
        v.fromBufferAttribute(position,j).applyMatrix4(view)
        n.fromBufferAttribute(normal,j).transformDirection(pose)
        const light=.54+.66*max(0,(-7*n.x+14*n.y+8*n.z)/hypot(7,14,8))
        const x=v.x,y=-v.y
        left=min(left,x);right=max(right,x);top=min(top,y);bottom=max(bottom,y)
        points.push([x,y,-v.z,color(rgb.getX(j)*light),color(rgb.getY(j)*light),color(rgb.getZ(j)*light)])
      }
      pieces.push([points,g.index.array])
    }
  })
  if(!pieces.length)throw Error(entry.key)
  const scale=size*.891/max(right-left,bottom-top)
  const offset=(floor(index/cols)*wide+index%cols)*size
  depth.fill(-Infinity)
  for(const [points,idx] of pieces){
    for(const p of points){
      p[0]=size/2+(p[0]-(left+right)/2)*scale
      p[1]=size/2+(p[1]-(top+bottom)/2)*scale
    }
    for(let i=0;i<idx.length;i+=3)face(points[idx[i]],points[idx[i+1]],points[idx[i+2]],offset)
  }
  if(shop||menu)shadeJoints(offset,scale*(cam.far-cam.near)/(cam.right-cam.left))
}
const items=shop?offers:menu?MENU.map(k=>entries.find(e=>e.key===k)||(offers.some(o=>o[0]===k)?{shop:k,key:k}:null)):entries
items.forEach(icon)
process.stdout.write('P7\nWIDTH '+wide+'\nHEIGHT '+height+'\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n')
process.stdout.write(image)
