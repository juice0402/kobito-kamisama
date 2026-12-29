// マスの輪郭・曲線・衝突半径は必ず同じ地図から。高さは装飾だけ。
import {T} from '../../engine/core.js'
import {hash} from '../mapgen.js'
import {geometry} from './batch.js'
import {Shape,gear,TAU,front,both,ink,navy,brass,oak,lemon,ivory,mint,aqua,gold,red} from './shape.js'

const turf=[
 ['92c459','8cc15a','8cc25d','94ca5e','9bcc65'],
 ['ba6e64','d78465','c97860'],['abdfe8','b2e3ee','c4ebef'],
 ['4dae85','66bf83','59b688'],['c59996','d6b394','d7af8d']]
const edge=['398353','984753','85bcd0','247d61','9b716f']
export const region=['','ed4934','66ccee','16a987','976ac3']
const {sin,cos,abs,hypot}=Math

// 表面は遊べる高さのまま。外周に芝、土、焦げ茶の木口を出す。
function mat(s,x,z,w,d,b,v){
  const colors=turf[b],c=colors[Math.floor(v*colors.length)]
  const y=-.033+v*.013
  s.box(x,-.545,z,w,.64,d,b===2?'8cbec9':'976348')
  s.box(x,-.315,z,w+.001,.195,d+.001,b===2?'aedbe8':'c78951')
  s.box(x,-.182,z,w-.009,.135,d-.009,edge[b])
  s.box(x,y-.06,z,w-.019,.12,d-.019,c)
  // 同じ調子で小さな斑をつくる。道より低いので踏み板の上には出ない。
  const spots=Math.ceil(w*d*.83)
  for(let i=0;i<spots;i++){
    const l=x+Math.floor(((i*.27+v)%1-.5)*(w-.47)*6)/6
    const t=z+Math.floor(((i*.63+v*.53)%1-.5)*(d-.39)*6)/6
    const u=l+(i%3?.145:.29),f=t+.145
    s.quad([l,y+.002,t],[l,y+.002,f],[u,y+.002,f],[u,y+.002,t],c,[0,1,0],i%2?.85:1.159)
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
    // 線路の脇のタンポポと、たまに埋め込まれた真鍮の道標。
    if(wide&&i>4&&i<a.length-3){
      const sign=i%2?1:-1, [x,y,z]=p(sign*(1.24+.08*cos(i)),.008)
      if(i%4===2)garden(s,{k:'flower',v:i},x,z)
      if(i%3===1)garden(s,{k:'tuft',v:i*.22},x,z)
      if(i%6===0){
        const [l,h,b]=p(.69,.023)
        s.cyl(l,h,b,.178,.015,'c07839',null,0,8)
        s.cyl(l,h+.009,b,.113,.019,'ffde82',null,0,6)
      }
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
    const c=p.b===3?'ffbd9a':'fff9da'
    s.box(x,.091,z,.341,.079,.119,c)
    s.box(x,.095,z,.117,.077,.333,c)
    s.box(x,.149,z,.131,.084,.13,gold)
    s.box(x-.124,.034,z+.071,.171,.078,.119,'4a973b')
  }else for(let i=-1;i<2;i++){
    const h=.207-.091*abs(i)
    s.box(x+i*.087,h*.5,z+sin(a+i)*.073,.085,h,.094,i?'5b9e39':'7cb937')
  }
}

export function grove(s,k){
  const tree=k==='tree'||k==='restree',pine=k==='pine'
  if(tree||pine||k==='palm'){
    s.box(0,.542,0,.342,1.129,.339,oak)
    s.box(0,.182,0,.465,.371,.441,'864321')
    if(pine){
      for(let i=0;i<3;i++){
        const side=1.36-.34*i,y=.76+i*.442
        s.box(0,y,0,side,.292,side,'2d8984')
        s.box(0,y+.207,0,side-.1,.195,side-.1,'d7f6ff')
        s.box(-.07,y+.311,.16,side*.47,.091,side*.45,'f4ffff')
      }
      s.box(0,2.004,0,.288,.274,.294,'ffffff')
    }else if(tree){
      const dark=k==='restree'
      s.box(0,1.126,0,1.129,.579,1.16,dark?'167758':'448d39')
      s.box(.025,1.461,0,1.234,.422,1.167,dark?'299761':'6cb135')
      s.box(-.166,1.816,-.079,.794,.419,.843,dark?'39aa71':'94c93a')
      s.box(.349,1.723,.226,.379,.352,.532,dark?'5cc06b':'aeda45')
      s.box(-.073,2.064,.013,.476,.169,.492,dark?'89cd5a':'bbe648')
      for(const a of both){
        s.box(a*.548,1.371,a*.411,.298,.56,.403,dark?'3cb170':'8bc736')
        s.box(a*.28,1.013,.554,.208,.246,.171,dark?'ffbc35':'6bab46')
      }
    }else for(let j=0;j<4;j++){
      const a=j*TAU/4
      s.box(sin(a)*.335,1.383,cos(a)*.335,.482,.245,.819,j%2?'69cb51':'239655',0,[0,a,0])
      s.box(sin(a)*.804,1.161,cos(a)*.804,.381,.288,.42,'3fad62',0,[0,a,0])
    }
  }else if(k==='pillar'||k==='lamp'){
    s.cyl(0,.45,0,.5,.94,'a66f60',null,.06,7)
    s.cyl(0,1,0,.7,.19,lemon,null,.033,7)
    if(k==='lamp')s.ball(0,1.17,0,.48,.51,.48,ivory)
  }else if(k==='spire'||k==='icicle'){
    for(const i of both)s.cone(i*.16,0,0,.59,.07,i>0?1.4:1,k==='spire'?'95424e':aqua,6,[0,0,-i*.17])
  }else{
    const c=k==='bush'?mint:k==='snowrock'?'edf8ff':k==='ember'?'ec6044':k==='rubble'?'bb8266':'9299a0'
    s.box(-.08,.214,0,.784,.46,.709,c)
    s.box(-.104,.481,-.071,.513,.17,.486,c)
    s.box(.312,.146,.221,.381,.309,.392,k==='bush'?'6cc84e':c)
    s.box(-.247,.57,.035,.172,.061,.172,k==='bush'?'94d13c':'c6d4dc')
  }
}

export function resource(s,res){
  if(res==='wood'||res==='iron'){
    s.cyl(0,.35,0,.32,.59,'7a99b4',null,0,8)
    for(let i=0;i<3;i++)s.cyl(0,.158+.152*i,0,.407,.077,'cce4ee',[.11,0,.09],0,8)
    s.cyl(0,.698,0,.703,.248,'dce8f1',null,.039,6)
    s.box(0,.826,0,.437,.017,.079,ink,0)
    s.box(0,.826,0,.079,.017,.437,ink,0)
  }else{
    s.cyl(0,.083,0,1.055,.16,navy,null,.035,12)
    gear(s,0,.592,0,.529,gold,10)
    s.cyl(0,.595,-.14,.308,.14,lemon,front,0,8)
  }
}

// 時計広場。花壇、塗装した杭、ミニ工具箱を通行できる低さでまとめる。
function plaza(s){
  for(const side of both){
    for(const end of both){
      for(let j=0;j<6;j++){
        const a=side*(1.024+j*.082)
        const x=3.36*sin(a),z=3.36*cos(a)*end
        s.cyl(x,.154,z,.341,.238,j%2?'db8353':'f8b46e',null,.027,7)
        s.ball(x,.297,z,.422,.311,.425,j%2?'52a758':'7bbe3c',null,6)
        if(j%2){
          const c=j===3?red:ivory
          for(let i=0;i<5;i++)s.ball(x+.102*sin(i*TAU/5),.442,z+.101*cos(i*TAU/5),.163,.149,.177,c,null,5)
          s.cyl(x,.501,z,.113,.062,lemon,null,0,6)
        }
      }
      const x=2.511*side,z=2.321*end
      s.cyl(x,.304,z,.185,.55,navy,null,.024,8)
      s.cyl(x,.534,z,.253,.093,gold,null,0,8)
      s.ball(x,.713,z,.334,.416,.329,'fff4b2')
      s.cone(x,.825,z,.47,.072,.193,red,8)
      s.ball(x,1.047,z,.111,.128,.11,gold,null,5)
    }
    for(let i=0;i<3;i++){
      const a=side*(.191+i*.103)
      s.cyl(3.621*sin(a),.067,3.612*cos(a),.256,.039,'daf49b',null,0,8)
    }
    const x=2.696*side
    s.box(x,.324,-.231,1.03,.487,.733,'c2703b',.06)
    s.box(x,.568,-.231,1.092,.114,.796,'ffcb78',.035)
    for(const i of both){
      s.box(x+i*.318,.362,-.231,.106,.555,.799,navy,.027)
      s.cyl(x+i*.318,.382,.178,.076,.051,gold,front,0,7)
    }
    s.cyl(x,.655,-.21,.435,.082,'415466',null,.015,8)
    s.ring(x,.712,-.21,.156,.065,lemon,null,9)
    for(const i of [-1,0,1])garden(s,{k:'tuft',v:i/4},side*(1.671+i*.284),2.841)
  }
}

// 出入口は空け、箱の奥だけを小さな舞台にする。地面と同時にまとめて描く。
function backdrop(s,x,z,b,angle){
  const put=(a,d)=>[x+sin(angle+a)*d,z+cos(angle+a)*d]
  for(const i of both){
    const [u,v]=put(.817*i,3.462)
    if(b===1){
      s.cyl(u,.687,v,.667,1.355,navy,null,.059,9)
      s.cyl(u,1.284,v,.781,.241,red)
      s.cyl(u,1.451,v,.592,.122,ink)
      for(let j=0;j<3;j++)s.cyl(u,.27+j*.286,v,.682,.091,j===1?gold:brass,null,0,8)
    }else if(b===2){
      for(let j=-1;j<=1;j++){
        const k=j*.39
        s.cone(u+k,.048,v,.657,.202,j===0?1.938:1.229,j===0?ivory:'9ce3ff',6,[0,0,-k*.512])
      }
    }else if(b===3){
      s.box(u,.624,v,1.165,1.209,.992,navy,.162,[0,angle,0])
      s.box(u,1.299,v,1.307,.302,1.186,mint,.088,[0,angle,0])
      for(const j of both)s.cyl(u+cos(angle)*j*.288,1.504,v-sin(angle)*j*.288,.403,.223,lemon)
    }else{
      s.cyl(u,.643,v,.731,1.212,'ca9a85',null,.032,8)
      for(const j of both)s.cyl(u,.703+j*.573,v,.891,.214,'ffe8af',null,.048,8)
      s.cone(u,1.397,v,.709,.186,.498,gold,6)
    }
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
  const roads=new Shape(.144,24)
  m.roads.forEach((road,i)=>way(roads,road,m,i<4))
  // 中央は手入れした芝生と、玄関を囲む回転盤。
  roads.cyl(0,-.045,0,8.48,.142,'bd7738')
  roads.cyl(0,.029,0,8.26,.021,'b0d969')
  roads.cyl(0,.037,-1.21,4.97,.021,'f6d496')
  for(let i=0;i<48;i++){
    const a=TAU*(i+.5)/48
    roads.box(sin(a)*3.95,.042,cos(a)*3.95,.32,.012,.058,'ecf6ac',0,[0,a,0])
  }
  plaza(roads)
  // 地域ごとに異なる周縁。着地面は段差を作らず、アーチのように入口を開ける。
  for(const n of m.nodes.slice(1,5)){
    const angle=Math.atan2(n.x-cx,n.y-cy),b=['','lava','ice','jungle','ruins'].indexOf(n.biome)
    const patch=chunk(n.x,n.y)
    backdrop(patch,n.x-cx,n.y-cy,b,angle)
    for(let i=-6;i<=6;i++){
      const a=angle+i*.341,x=n.x-cx+sin(a)*4.184,z=n.y-cy+cos(a)*4.184
      patch.box(x,.08,z,1.258,.167,.452,region[b],.062,[0,a,0])
      if(i%3===0){
        patch.cyl(x,.249,z,.461,.31,navy,null,.04,8)
        patch.cyl(x,.437,z,.494,.126,gold,null,0,8)
        patch.cone(x,.512,z,.512,0,.68,b===2?ivory:region[b],6)
      }
    }
  }
  for(const p of m.props){
    if(p.k==='home'||p.k==='core')continue
    const x=p.x-cx,z=p.y-cy
    if(p.k==='flower'||p.k==='tuft'){garden(chunk(p.x,p.y),p,x,z);continue}
    const type=p.res||p.k
    props.push({x,z,type,scale:.78+p.v*.43,angle:p.v*TAU,res:p.res})
  }
  for(const s of [...chunks.values(),roads])group.add(new T.Mesh(geometry(s),paint.matte))
  scene.add(group)
  return {
    group,props,toWorld:(x,y)=>[x-cx,y-cy],toTile:(x,z)=>[x+cx,z+cy],
    dispose(){scene.remove(group);for(const child of group.children)child.geometry.dispose()}
  }
}
