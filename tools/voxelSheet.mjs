// 戦場に使う模型の一覧を透過 PAM で標準出力へ。Node + ImageMagick（ゲーム本体には不要）。
// node tools/voxelSheet.mjs | convert pam:- -resize 1200x1200 -quality 80 game/art/catalog.webp
import {showroom} from '../game/figure/showcase.js'
import {entries} from '../game/data/collection.js'
import {T} from '../engine/core.js'

const size=320,wide=size*10
const draw=showroom(),image=Buffer.alloc(wide*wide*4),depth=new Float32Array(size*size)
const {min,max,ceil,floor,hypot}=Math
const color=v=>min(255,Math.round(255*max(0,v)**.4545))
if(entries.length>100)throw Error('一覧を10行から拡張してください')

function face(a,b,c,offset){
  const x1=b[0]-a[0],x2=c[0]-a[0],y1=b[1]-a[1],y2=c[1]-a[1]
  const det=x1*y2-y1*x2
  if(det>=0)return
  const xl=max(0,ceil(min(a[0],b[0],c[0]))),xr=min(size-1,floor(max(a[0],b[0],c[0])))
  const yl=max(0,ceil(min(a[1],b[1],c[1]))),yr=min(size-1,floor(max(a[1],b[1],c[1])))
  for(let y=yl;y<=yr;y++)for(let x=xl;x<=xr;x++){
    const s=((x-a[0])*y2-(y-a[1])*x2)/det,t=((y-a[1])*x1-(x-a[0])*y1)/det,r=1-s-t
    if(s<0||t<0||r<0)continue
    const z=r*a[2]+s*b[2]+t*c[2],point=y*size+x
    if(depth[point]>z)continue
    depth[point]=z
    const target=(offset+y*wide+x)*4
    for(let j=0;j<3;j++)image[target+j]=r*a[3+j]+s*b[3+j]+t*c[3+j]
    image[target+3]=255
  }
}
function icon(entry,index){
  const yaw=['gun','tower'].includes(entry.group)?.73:.25
  const {scene,cam}=draw({w:size,h:size,t:2.1,entry,view:'sheet',yaw,skin:0})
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
  const offset=(floor(index/10)*wide+index%10)*size
  depth.fill(-Infinity)
  for(const [points,idx] of pieces){
    for(const p of points){
      p[0]=size/2+(p[0]-(left+right)/2)*scale
      p[1]=size/2+(p[1]-(top+bottom)/2)*scale
    }
    for(let i=0;i<idx.length;i+=3)face(points[idx[i]],points[idx[i+1]],points[idx[i+2]],offset)
  }
}
entries.forEach(icon)
process.stdout.write('P7\nWIDTH '+wide+'\nHEIGHT '+wide+'\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n')
process.stdout.write(image)
