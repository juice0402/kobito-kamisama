// マスの輪郭・曲線・衝突半径は必ず同じ地図から。高さは装飾だけ。
import {T} from '../../engine/core.js'
import {hash} from '../mapgen.js'
import {geometry} from './batch.js'
import {Shape,TAU,front,both,ink,navy,brass,oak,lemon,ivory,mint,aqua,gold,red} from './shape.js'

const turf=[
 ['94ca71','85c474','87c871','8cc968','92cd77'],
 ['ba6e64','d78465','c97860'],['abdfe8','b2e3ee','c4ebef'],
 ['4dae85','66bf83','59b688'],['c59996','d6b394','d7af8d']]
const edge=['398353','984753','85bcd0','247d61','9b716f']
export const region=['','ed4934','66ccee','16a987','976ac3']
const {sin,cos,abs,hypot}=Math

// 同じ色の隣接マスを成形マットにまとめ、くぼんだ継ぎ目と木の側面を付ける。
function mat(s,x,z,w,d,b,v){
  const colors=turf[b],c=colors[Math.floor(v*colors.length)]
  const ring=(r,h)=>{
    const l=x-w/2+r,t=z-d/2+r,u=x+w/2-r,f=z+d/2-r,k=.095
    return [[l+k,h,t],[l,h,t+k],[l,h,f-k],[l+k,h,f],[u-k,h,f],[u,h,f-k],[u,h,t+k],[u-k,h,t]]
  }
  const top=ring(.026,-.027),lip=ring(.002,-.082),base=ring(0,-.52),side=ring(.02,-.79)
  s.quad(top[0],top[3],top[4],top[7],c)
  for(const i of [0,4])s.quad(top[i],top[i+1],top[i+2],top[i+3],c)
  for(let i=0;i<8;i++){
    const n=(i+1)%8
    const p=top[i],q=top[n],dx=q[2]-p[2],dz=p[0]-q[0],l=hypot(dx,dz)
    const normal=[-dx/l,0,-dz/l]
    s.quad(p,lip[i],lip[n],q,c,[normal[0]*.6,.8,normal[2]*.6],.91)
    s.quad(lip[i],base[i],base[n],lip[n],edge[b],normal)
    s.quad(base[i],side[i],side[n],base[n],'c08858',normal)
  }
}

// 進軍の4本は象牙の縁と真鍮の留め釘、資源の4本は細い板道。
function way(s,road,m,wide){
  const a=road.pts
  const width=wide?1.17:.72
  const path=a.map(([x,z],i)=>{
    const [u,v]=a[Math.max(0,i-1)],[p,q]=a[Math.min(i+1,a.length-1)]
    const l=hypot(q-v,p-u)||1,dx=(q-v)/l,dz=(u-p)/l
    return (r,h)=>[x-m.cx+r*dx*width,h,z-m.cy+r*dz*width]
  })
  for(let i=1;i<a.length;i++){
    const p=path[i-1],q=path[i]
    const band=(l,r,h,k,c)=>s.quad(p(l,h),q(l,h),q(r,k),p(r,k),c)
    const h=(wide?.013:.004)+i*.00001
    band(-1.03,-.94,-.034,h,'ba703f')
    band(-.94,-.82,h,h,wide?'ffedb7':'e9ad6b')
    band(-.82,.82,h,h,wide?['f3c384','f8cc90','f7c88c'][i%3]:i%2?'df965e':'e6a467')
    band(.82,.94,h,h,wide?'ffedb7':'e9ad6b')
    band(.94,1.03,h,-.034,'ba703f')
    if(i<3)continue
    for(const v of both){
      const [x,y,z]=p(.88*v,h+.005)
      if(wide&&i%2===0)s.cyl(x,y,z,.094,.018,'bf7636',null,0,6)
    }
    if(!wide||!(i%3)){
      const blend=r=>p(r,h+.0015).map((v,j)=>v*.975+q(r,h+.0015)[j]*.025)
      s.quad(p(-.82,h+.0015),blend(-.82),blend(.82),p(.82,h+.0015),'ce8a50')
    }
  }
}

function garden(s,p,x,z){
  const a=p.v*TAU
  if(p.k==='flower'){
    for(let j=0;j<5;j++){
      const u=j*TAU/5+a
      s.ball(x+.108*sin(u),.095,z+.108*cos(u),.16,.078,.17,p.b===3?'ffbd9a':'fff9da',null,5)
    }
    s.cyl(x,.139,z,.119,.074,gold,null,0,6)
  }else for(let i=-1;i<2;i++)s.cone(x+i*.092,.003,z,.133,.027,.23-.06*abs(i),'61a849',4,[0,a,-i*.56])
}

export function grove(s,k){
  const tree=k==='tree'||k==='restree',pine=k==='pine'
  if(tree||pine||k==='palm'){
    s.cone(0,0,0,.36,.29,1.12,oak,7)
    if(pine){
      for(let i=0;i<2;i++){
        s.cone(0,.58+i*.51,0,1.34-i*.27,.1,.94,'3b989a',8)
        s.cone(0,.75+i*.51,0,1.19-i*.23,.04,.87,'edfafa',8)
      }
    }else if(tree){
      s.ball(0,1.25,0,1.21,1.27,1.23,k==='restree'?'238657':'45a956',null,9)
      s.ball(-.17,1.64,-.03,1.04,1.02,.99,'80c748',null,8)
      s.ball(.38,1.29,.25,.71,.8,.72,'a2d445',null,6)
    }else for(let j=0;j<5;j++){
      const a=j*TAU/5
      s.ball(sin(a)*.46,1.06,cos(a)*.46,.56,.36,1.15,j%2?'77cf76':'379f58',[.46,a,0],6)
    }
  }else if(k==='pillar'||k==='lamp'){
    s.cyl(0,.45,0,.5,.94,'a66f60',null,.06,7)
    s.cyl(0,1,0,.7,.19,lemon,null,.033,7)
    if(k==='lamp')s.ball(0,1.17,0,.48,.51,.48,ivory)
  }else if(k==='spire'||k==='icicle'){
    for(const i of both)s.cone(i*.16,0,0,.59,.07,i>0?1.4:1,k==='spire'?'95424e':aqua,6,[0,0,-i*.17])
  }else{
    const c=k==='bush'?mint:k==='snowrock'?'edf8ff':k==='ember'?'ec6044':k==='rubble'?'bb8266':'9299a0'
    s.ball(-.08,.29,0,.92,.8,.85,c,null,7)
    s.ball(.31,.13,.15,.45,.46,.51,c,null,6)
  }
}

export function resource(s,res){
  if(res==='wood'){
    for(const a of both){
      s.cyl(a*.135,.19,0,.33,.85,oak,front,0,9)
      s.cyl(a*.135,.19,.43,.246,.027,'ffd184',front,0,9)
    }
    s.cyl(0,.42,0,.33,.89,'c17130',front,.02,9)
    s.cyl(0,.42,.45,.23,.022,'ffdf9a',front,0,9)
    s.ring(0,.25,0,.33,.04,lemon,front)
  }else if(res==='iron'){
    s.box(0,.136,0,.92,.3,.52,navy,.067)
    s.box(-.076,.33,0,.72,.19,.48,'b0c9dc',.055)
    s.cyl(.21,.55,.06,.41,.29,'66859b',null,0,6)
    s.cyl(.21,.71,.06,.51,.17,'dce8f1',null,.025,6)
    s.box(.21,.801,.06,.33,.01,.059,ink,0)
  }else{
    const c=res==='gold'?gold:'8f56ec'
    s.cone(0,0,0,.33,.82,.56,c,6)
    s.cone(0,.56,0,.82,.44,.28,res==='gold'?lemon:'ea8aff',6)
    s.cone(0,.84,0,.44,0,.13,ivory,6)
  }
}

export function buildField(scene,m,paint){
  const group=new T.Group(),chunks=new Map(),props=[],{W,H,cx,cy,tile,biome}=m
  const chunk=(x,z)=>{
    const i=Math.floor(x/12)+16*Math.floor(z/12)
    if(!chunks.has(i))chunks.set(i,new Shape())
    return chunks.get(i)
  }
  const done=new Uint8Array(tile.length)
  for(let z=0;z<H;z++)for(let x=0;x<W;x++){
    const i=x+z*W
    if(done[i]||!tile[i])continue
    const ok=j=>!done[j]&&tile[j]&&biome[j]===biome[i]
    let w=1,d=1
    while(w<3&&x+w<W&&ok(i+w))w++
    outer:while(d<3&&z+d<H){
      for(let j=0;j<w;j++)if(!ok(i+d*W+j))break outer
      d++
    }
    for(let j=0;j<d;j++)done.fill(1,i+j*W,i+j*W+w)
    mat(chunk(x,z),x-cx+(w-1)/2,z-cy+(d-1)/2,w,d,biome[i],hash(m.seed,x,z))
  }
  const roads=new Shape()
  m.roads.forEach((road,i)=>way(roads,road,m,i<4))
  // 中央は手入れした芝生と、玄関を囲む回転盤。
  roads.cyl(0,-.045,0,8.48,.142,'d6984a',null,.06,48)
  roads.cyl(0,.029,0,8.26,.021,'a5d777',null,0,48)
  roads.cyl(0,.037,-1.21,4.97,.021,'f6d496',null,0,40)
  for(let i=0;i<48;i++){
    const a=TAU*(i+.5)/48
    roads.box(sin(a)*3.95,.042,cos(a)*3.95,.32,.012,.058,'ecf6ac',0,[0,a,0])
  }
  for(const p of m.props){
    if(p.k==='home'||p.k==='core')continue
    const x=p.x-cx,z=p.y-cy
    if(p.k==='flower'||p.k==='tuft'){garden(chunk(p.x,p.y),p,x,z);continue}
    const type=p.res&&p.res!=='wood'?p.res:p.k
    props.push({x,z,type,scale:.78+p.v*.43,angle:p.v*TAU,res:p.res})
  }
  for(const s of [...chunks.values(),roads])group.add(new T.Mesh(geometry(s),paint.matte))
  scene.add(group)
  return {
    group,props,toWorld:(x,y)=>[x-cx,y-cy],toTile:(x,z)=>[x+cx,z+cy],
    dispose(){scene.remove(group);for(const child of group.children)child.geometry.dispose()}
  }
}
