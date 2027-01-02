// マスの輪郭・道・衝突半径は必ず同じ地図から。高さは装飾だけ。
import {T} from '../../engine/core.js'
import {hash,noise} from '../mapgen.js'
import {shore,crossing,details,clump,heather} from './scenery.js'
import {gardens,plots,campBorders} from './gardens.js'
import {shoreline} from './coast.js'
import {districtBases} from './districts.js'
import {bridges} from './harbor.js'
import {trailSteps} from './verge.js'
import {ground} from './voxel.js'
import {wilds,fixture,yard} from './wilds.js'
import {mapGroves} from './overview.js'
import {terrainBands} from './visibility.js'
import {Shape,gear,TAU,front,both,ink,navy,brass,oak,lemon,ivory,mint,aqua,gold,red} from './shape.js'

const turf=[
 ['92c459','8cc15a','8cc25d','94ca5e','9bcc65'],
 ['85605f','8f6964','7b595b'],['abdfe8','b2e3ee','c4ebef'],
 ['4dae85','66bf83','59b688'],['c59996','d6b394','d7af8d']]
const edge=['398353','5f3f47','85bcd0','247d61','9b716f']
// まん中の草の島は、小さなバイオーム（map.zone＝game/biomes.js）で地面の色を変える：草原・森・岩場・花畑・砂浜。
export const zoneTurf=[turf[0],
 ['5d9f52','58994f','62a355','5a9c58','67a85a'],
 ['bdb894','b6b28f','c3bd99','b1ae8c','c7c19c'],
 ['a8d86a','a2d468','aedb70','b3dd6e','9fd066'],
 ['ecdca4','e6d59c','f0e1ad','e9d8a0','f3e5b4'],
 ['d3b98c','cdb285','d9c094','c8ad80','dcc59b'],
 ['c9c27f','c3bc79','cfc886','bdb672','d4cd8c']]
const zoneEdge=['398353','2f6f48','8f8a6c','4f9a4c','cdb981','a98a5c','398353']
export const region=['','ed4934','66ccee','16a987','976ac3']
const {sin,cos,abs,hypot}=Math

// 表面は遊べる高さのまま。外周に芝、土、焦げ茶の木口を出す。
function mat(s,x,z,w,d,b,v,coast,shade,zone=0){
  const colors=b?turf[b]:zoneTurf[zone],c=colors[Math.floor(shade*colors.length)]
  const y=-.022,l=x-w/2,r=x+w/2,t=z-d/2,u=z+d/2
  // 岸の側面は高さを分けた帯だけにする。芝の裏にもう1枚の天面を置かない。
  if(coast){
    const band=(lo,hi,color)=>{
      // 北と西の壁はどのカメラにも映らないので作らない（南の上か東の上から見る＝game/views.js）。
      s.quad([l,lo,u],[r,lo,u],[r,hi,u],[l,hi,u],color,[0,0,1])
      s.quad([r,lo,u],[r,lo,t],[r,hi,t],[r,hi,u],color,[1,0,0])
    }
    band(-.865,-.4125,b===2?'8cbec9':'976348')
    band(-.4125,-.2435,b===2?'aedbe8':'c78951')
    band(-.2435,y,b?edge[b]:zoneEdge[zone])
  }
  s.quad([l,y,t],[l,y,u],[r,y,u],[r,y,t],c,[0,1,0],1.065)
  // 同じ調子で小さな斑をつくる。道より低いので土の上には出ない。
  const spots=Math.ceil(w*d*.83)
  for(let i=0;i<spots;i++){
    const l=x+Math.floor(((i*.27+v)%1-.5)*(w-.47)*6)/6
    const t=z+Math.floor(((i*.63+v*.53)%1-.5)*(d-.39)*6)/6
    const u=l+(i%3?.145:.29),f=t+.145
    s.quad([l,y+.009,t],[l,y+.009,f],[u,y+.009,f],[u,y+.009,t],c,[0,1,0],i%2?.85:1.159)
  }
}

// 草花の小さな積み木は、見えない底・北・西の面を作らない。
function block(s,x,y,z,w,h,d,c){
  s.at(x,y,z,c)
  ground(s,w,h,d)
}
function garden(s,p,x,z){
  const a=p.v*TAU
  if(p.k==='flower'){
    const c=p.zone===3?['ffb3d1','c7b0ff','ffffff','ffd9c2'][Math.floor(p.v*4)]:p.b===3?'ffbd9a':'fff9da'
    block(s,x,.091,z,.341,.079,.119,c)
    block(s,x,.095,z,.117,.077,.333,c)
    block(s,x,.149,z,.131,.084,.13,gold)
    block(s,x-.124,.034,z+.071,.171,.078,.119,'4a973b')
  }else for(let i=-1;i<2;i++){
    const h=.207-.091*abs(i)
    block(s,x+i*.087,h*.5,z+sin(a+i)*.073,.085,h,.094,i?'5b9e39':'7cb937')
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
      s.box(0,1.126,0,1.129,.579,1.084,dark?'167758':'448d39')
      s.box(.025,1.461,0,1.234,.422,1.166,dark?'299761':'6cb135')
      s.box(-.166,1.816,-.079,.794,.419,.843,dark?'39aa71':'94c93a')
      s.box(.349,1.723,.226,.379,.352,.532,dark?'5cc06b':'aeda45')
      s.box(-.073,2.064,.013,.476,.169,.492,dark?'89cd5a':'bbe648')
      for(const a of both){
        s.box(a*.548,1.371,a*.411,.298,.56,.403,dark?'3cb170':'8bc736')
        s.box(a*.28,1.013,.554,.208,.246,.171,dark?'ffbc35':'6bab46')
      }
    }else{
      // ヤシの芯は十字の2段。4方向の根元が同じ高さで重ならないようにする。
      s.box(0,1.364,0,.482,.245,1.489,'239655')
      s.box(0,1.402,0,1.489,.245,.482,'69cb51')
      for(let j=0;j<4;j++){
        const a=j*TAU/4
        s.box(sin(a)*.804,1.161,cos(a)*.804,.381,.288,.42,'3fad62',0,[0,a,0])
      }
    }
  }else if(k==='pillar'||k==='lamp'){
    s.cyl(0,.45,0,.5,.94,'a66f60',null,.06,7)
    s.cyl(0,1,0,.7,.19,'f0dcc0',null,.033,7)
    if(k==='lamp')s.ball(0,1.17,0,.48,.51,.48,ivory)
  }else if(k==='spire'||k==='icicle'){
    for(const i of both)s.cone(i*.16,0,0,.59,.07,i>0?1.4:1,k==='spire'?'6e4a55':aqua,6,[0,0,-i*.17])
  }else{
    // 火の岩は暗い岩に明るい火（敵の赤と同じ色にしない）
    const c=k==='bush'?mint:k==='snowrock'?'edf8ff':k==='ember'?'5f444a':k==='rubble'?'bb8266':'9299a0'
    s.box(-.08,.214,0,.784,.46,.709,c)
    s.box(-.104,.481,-.071,.513,.17,.486,k==='ember'?'7a565a':c)
    s.box(.312,.146,.221,.381,.309,.392,k==='bush'?'6cc84e':c)
    s.box(-.247,.57,.035,.172,.061,.172,k==='bush'?'94d13c':k==='ember'?'ffa94d':'c6d4dc')
    if(k==='ember')s.box(.12,.44,.2,.2,.05,.14,'ff9d3c')
  }
}

export function resource(s,res,dry=false){
  if(res==='wood'){
    // つみき：木のブロック2つと 丸い1つ（かれた場所は くすんだ色）
    const [a,b,c]=dry?['8c7466','a38a78','b8a390']:['c98f55','dba66a','efc78d']
    s.box(0,.2,0,.78,.4,.52,a,.05)
    s.box(-.13,.58,0,.42,.36,.42,b,.05,[0,.5,0])
    s.cyl(.25,.51,.12,.32,.22,c,null,.03,8)
  }else if(res==='crystal'){
    // ビー玉：青いガラス玉と 白い つや
    s.cyl(0,.43,0,.84,.3,'4f86ee',null,.06,10);s.cyl(0,.43,0,.7,.56,'4f86ee',null,.06,10);s.cyl(0,.43,0,.45,.76,'4f86ee',null,.06,10)
    s.cyl(0,.43,0,.86,.09,'8fb6ff',null,.03,10)
    s.box(-.15,.72,.17,.16,.07,.1,'f4f9ff',0)
  }else if(res==='iron'){
    // かれた場所は、さびた色（のこりが もどれば銀色にもどる）
    s.cyl(0,.35,0,.32,.59,dry?'8c7466':'7a99b4',null,0,8)
    for(let i=0;i<3;i++)s.cyl(0,.158+.152*i,0,.407,.077,dry?'b39a86':'cce4ee',[.11,0,.09],0,8)
    s.cyl(0,.698,0,.703,.248,dry?'c4ad98':'dce8f1',null,.039,6)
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
        const x=3.36*sin(a),z=3.36*cos(a)*end,rise=j%2*.032
        s.cyl(x,.154+rise,z,.341,.238,j%2?'db8353':'f8b46e',null,.027,7)
        s.ball(x,.297+rise,z,.422,.311,.425,j%2?'52a758':'7bbe3c',null,6)
        if(j%2){
          const c=j===3?red:ivory
          for(let i=0;i<5;i++)s.ball(x+.102*sin(i*TAU/5),.442+rise,z+.101*cos(i*TAU/5),.163,.149,.177,c,null,5)
          s.cyl(x,.501+rise,z,.101,.062,lemon,null,0,6)
        }
      }
      const x=2.511*side,z=2.321*end
      s.cyl(x,.304,z,.185,.50,navy,null,.024,8)
      s.cyl(x,.534,z,.253,.093,gold,null,0,8)
      s.ball(x,.718,z,.334,.429,.329,'fff4b2')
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
      s.box(x+i*.318,.362,-.231,.106,.555,.834,navy,.027)
      s.cyl(x+i*.318,.382,.197,.076,.051,gold,front,0,7)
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
    const [u,v]=put(.817*i,2.5)
    if(b===1){
      s.cyl(u,.687,v,.667,1.355,navy,null,.059,9)
      s.cyl(u,1.284,v,.781,.241,red)
      s.cyl(u,1.451,v,.592,.122,ink)
      for(let j=0;j<3;j++)s.cyl(u,.27+j*.286,v,.682,.091,j===1?gold:brass,null,0,8)
    }else if(b===2){
      for(let j=-1;j<=1;j++){
        const k=j*.39
        s.cone(u+k,.048,v+j*.068,.657,.202,j===0?1.938:1.229,j===0?ivory:'9ce3ff',6,[0,0,-k*.512])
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
export function buildField(scene,m,paint,plan){
  // 直リンク・別シードの練習・部屋への参加は下見がない。
  plan??=fieldPlan(scene,m,paint)
  while(!plan.ready)plan.step()
  return plan.attach()
}

// 途中の地形はシーンに追加しない。シード変更時には途中の配列も完成後の模型も破棄できる。
export function fieldPlan(scene,m,paint){
  const steps=assemble(scene,m,paint)
  let world
  return {
    get ready(){return !!world},
    step(){
      if(!world)world=steps.next().value
      return !!world
    },
    attach(){scene.add(world.group);return world},
    discard(){steps.return();world?.dispose()}
  }
}
function* assemble(scene,m,paint){
  const group=new T.Group(),props=[],{W,H,cx,cy,tile,biome}=m,zone=m.zone||new Uint8Array(tile.length)
  const {chunk,build}=terrainBands()
  const done=new Uint8Array(tile.length)
  for(let z=0;z<H;z++)for(let x=0;x<W;x++){
    if(!x&&z%8===0)yield
    const i=x+z*W
    if(done[i]||!tile[i])continue
    const ok=j=>!done[j]&&tile[j]&&biome[j]===biome[i]&&zone[j]===zone[i]
    let w=1,d=1
    while(w<3&&x+w<W&&ok(i+w))w++
    outer:while(d<3&&z+d<H){
      for(let j=0;j<w;j++)if(!ok(i+d*W+j))break outer
      d++
    }
    for(let j=0;j<d;j++)done.fill(1,i+j*W,i+j*W+w)
    let coast=x===0||z===0||x+w===W||z+d===H
    for(let j=0;!coast&&j<d;j++)coast=!tile[i+j*W-1]||!tile[i+j*W+w]
    for(let j=0;!coast&&j<w;j++)coast=!tile[i-W+j]||!tile[i+d*W+j]
    const v=hash(m.seed,x,z)
    mat(chunk(x,z),x-cx+(w-1)/2,z-cy+(d-1)/2,w,d,biome[i],v,coast,
      .74*noise(m.seed+17,x*.14,z*.14)+.26*v,zone[i])
  }
  const roads=new Shape(.144,24)
  const pond=crossing(m), accents=details(m)
  if(pond)shore(chunk(pond.x,pond.y),pond.x-cx,pond.y-cy)
  const {free,clear}=plots(m,pond)
  yield* trailSteps(m,chunk,pond,free)
  yield
  heather(m,chunk,pond)
  yield
  const farms=yield* gardens(m,chunk,pond,clear)
  yield* wilds(m,chunk,pond,clear,farms)
  for(const n of m.nodes)if(n.kind==='common'||n.kind==='rare')yard(chunk(n.x,n.y),n,n.x-cx,n.y-cy)
  bridges(m,chunk)
  yield
  const sea=yield* shoreline(m,chunk)
  yield
  districtBases(m,chunk)
  yield
  // 中央は手入れした芝生と、玄関を囲む回転盤。
  roads.cyl(0,-.045,0,8.48,.142,'bd7738')
  roads.cyl(0,.029,0,8.26,.021,'b0d969')
  roads.cyl(0,.037,-1.21,4.97,.021,'f6d496')
  for(let i=0;i<48;i++){
    const a=TAU*(i+.5)/48
    roads.box(sin(a)*3.95,.042,cos(a)*3.95,.32,.012,.058,'ecf6ac',0,[0,a,0])
  }
  plaza(roads)
  // 岬の海側に地域の目印。中央には囲いを置かず、どこからでも横切れる。
  for(const c of m.capes??[]){
    yield
    const b=['','lava','ice','jungle','ruins'].indexOf(c.biome)
    backdrop(chunk(c.x,c.y),c.x-cx,c.y-cy,b,Math.atan2(c.sx,c.sy))
  }
  let n=0
  for(const p of m.props){
    if(n++%128===0)yield
    if(p.k==='home'||p.k==='core')continue
    const x=p.x-cx,z=p.y-cy
    if(p.k==='big'||p.k==='find'){fixture(chunk(p.x,p.y),p,x,z);continue}
    if(p.k==='flower'||p.k==='tuft'){
      if(pond&&abs(x)<3.23&&abs(p.y-pond.y)<1.82)continue
      if(farms.some(q=>abs(p.x-q.x)<1.58&&abs(p.y-q.y)<1.49))continue
      const s=chunk(p.x,p.y);garden(s,p,x,z)
      if(p.k==='flower'&&p.v<(p.zone===3?.16:.47))clump(s,x,z,p.v)
      continue
    }
    const toy=accents.get(p)
    if(toy){props.push({x,z,chip:p.chip,...toy});continue}
    const type=p.res||p.k
    // かたまり（林・岩場）の中の1本ずつには茂みを足さない。ぽつんと立つ物だけ、根元に茂みを寄せる。
    const cluster=p.chip!=null&&!p.clump&&noise(m.seed+381,p.x*.107,p.y*.107)>.466
    props.push({x,z,type,cluster,chip:p.chip,scale:.78+p.v*.43,angle:cluster?0:p.v*TAU,res:p.res,site:p.node})
  }
  yield
  const windowOnField=yield* build(group,paint.scenery,roads)
  const forest=yield* mapGroves(group,paint.decor,props,grove)
  const heaps=props.filter(o=>o.res)
  return {
    group,props,heaps,forest,sea,border:campBorders(m,clear),windowOnField,toWorld:(x,y)=>[x-cx,y-cy],toTile:(x,z)=>[x+cx,z+cy],
    dispose(){scene.remove(group);for(const child of group.children)child.geometry.dispose()}
  }
}
