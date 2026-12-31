// 出撃のカットイン（game/opening.js）に使うボス4体の絵を、模型から透過 PAM で標準出力へ。Node + ImageMagick（ゲーム本体には不要）。
// node tools/bossSheet.mjs | convert pam:- -resize 1536x1536 -quality 90 game/art/bosses.webp
// 並びは 2列×2行＝royals.js の番号順（0 ブリキ王・1 テディクイーン・2 ブロックザウルス・3 レールタイタン）。opening.css の .k0〜.k3 と合わせる。
// 塗り方は tools/voxelSheet.mjs と同じ（面ごとの陰影＋奥まった所のうすい影）。ちがうのは、見上げる角度と、技をふりかぶった姿。
// ためし：node tools/bossSheet.mjs --try 0 で、1体の時刻ちがい4枚を並べる（姿をえらぶとき）。
import {showroom} from '../game/figure/showcase.js'
import {T} from '../engine/core.js'

// [模型の番号, 時刻（king.pose・regents.pose の姿が決まる）, 体の向き, カメラの高さ]
const POSES=[[0,.62,.42,5.2],[1,.5,-.4,5.2],[2,.5,.5,4.6],[3,.5,-.62,6.4]]
const probe=process.argv.indexOf('--try'),only=probe<0?-1:+process.argv[probe+1]
const list=only<0?POSES:[.34,.5,.66,.9].map(t=>[only,t,POSES[only][2],POSES[only][3]])
const size=only<0?1280:640,cols=only<0?2:4,wide=size*cols,height=only<0?wide:size
const draw=showroom(),image=Buffer.alloc(wide*height*4),depth=new Float32Array(size*size)
const {min,max,ceil,floor,hypot}=Math
const color=v=>min(255,Math.round(255*max(0,v)**.4545))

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
function portrait([id,t,yaw,eye],index){
  const {scene,cam}=draw({w:size,h:size,t,entry:{group:'king',id,key:'king'+id},view:'sheet',yaw,skin:0})
  cam.position.set(0,eye,40);cam.lookAt(0,1.5,0)   // 図録より低い所から見上げる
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
  if(!pieces.length)throw Error('模型がありません king'+id)
  const scale=size*.94/max(right-left,bottom-top)
  const offset=(floor(index/cols)*wide+index%cols)*size
  depth.fill(-Infinity)
  for(const [points,idx] of pieces){
    for(const p of points){
      p[0]=size/2+(p[0]-(left+right)/2)*scale
      p[1]=size/2+(p[1]-(top+bottom)/2)*scale
    }
    for(let i=0;i<idx.length;i+=3)face(points[idx[i]],points[idx[i+1]],points[idx[i+2]],offset)
  }
  shadeJoints(offset,scale*(cam.far-cam.near)/(cam.right-cam.left))
}
list.forEach(portrait)
process.stdout.write('P7\nWIDTH '+wide+'\nHEIGHT '+height+'\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n')
process.stdout.write(image)
