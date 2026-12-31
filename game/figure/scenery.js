// 旅の目印は地図を読み取って配置。通行・抽選・資源位置には書き込まない。
import {ground} from './voxel.js'
import {hash,TILE} from '../mapgen.js'
import {navy,ink,red,mint,ivory,lemon,oak,gold,both} from './shape.js'

// 足元の高さで積む。動くカメラは南・東からなので、背面は不要。
function blocks(s,X=0,Z=0){
  return (x,y,z,w,h,d,c)=>{
    s.at(X+x,y+h/2,Z+z,c)
    ground(s,w,h,d)
  }
}
const pine='257774',wood='df9454',pink='ff6866',snow='f9ffff',teal='269ba5'
function brick(b,x,y,z,c,w=.73){
  b(x,y,z,w,.34,.557,c)
  for(const a of both)b(x+a*w*.226,y+.34,z,.177,.082,.21,c)
}
function cutLog(b,x,z,h){
  b(x,0,z,.687,h,.576,oak)
  b(x,h,z,.658,.056,.556,wood)
  b(x,h+.056,z,.44,.019,.399,'ffda89')
  b(x+.041,h+.075,z-.017,.227,.02,.177,'bb723d')
  for(const i of both)b(x+i*.327,0,z+.108,.172,.234,.417,'99472a')
  b(x-.191,.027,z+.306,.103,h*.72,.082,'783924')
  b(x+.07,h,z-.254,.154,.183,.11,pine)
  b(x+.174,h+.118,z-.242,.147,.13,.116,'9aca39')
}

function pencil(b,x,y,z,c,h){
  b(x,y,z,.489,h,.485,c)
  b(x-.129,y+.035,z+.26,.071,h-.055,.038,ivory)
  b(x,y+.133,z,.507,.088,.506,'364968')
  b(x,y+.221,z,.509,.119,.512,'b7e2e6')
  b(x,y+.292,z,.534,.035,.548,ivory)
  const cap=y+h
  b(x,cap,z,.469,.18,.467,'eda455')
  b(x,cap+.18,z,.339,.171,.344,'ffd893')
  b(x,cap+.351,z,.211,.124,.215,c)
  b(x,cap+.475,z,.119,.128,.121,ink)
}
function locomotive(b){
  // 短い線路、真鍮の車軸、蒸気機関車。
  for(let i=-5;i<=5;i++)b(i*.334,0,0,.205,.068,1.153,'a35d32')
  for(const a of both)b(0,.068,.344*a,3.66,.073,.101,'526381')
  b(.024,.39,0,2.183,.184,.877,navy)
  b(0,.574,0,1.96,.066,.812,'d9a05f')
  b(-.517,.64,0,.803,.887,.804,teal)
  b(-.516,.978,.423,.489,.392,.072,ivory)
  b(-.517,1.039,.464,.366,.274,.049,ink)
  b(-.465,1.215,.495,.166,.079,.031,aquaGlass)
  b(-.52,1.527,0,1.018,.178,.972,'3f6f8f')
  b(-.52,1.705,0,.87,.095,.902,'c9dbe6')
  b(.469,.64,.006,1.162,.516,.714,navy)
  b(.482,1.156,0,1.075,.125,.52,'467394')
  for(const i of [0,.69])b(i,.659,0,.089,.647,.743,'d9a05f')
  b(.69,1.306,0,.239,.329,.282,ink)
  b(.69,1.635,0,.412,.165,.403,'b75f22')
  b(.69,1.8,0,.34,.047,.322,'422c48')
  b(1.097,.807,0,.135,.25,.292,lemon)
  for(const x of [-.703,-.08,.644]){
    b(x,.141,.401,.462,.406,.166,ink)
    b(x,.204,.497,.315,.297,.073,'d9a05f')
    b(x,.28,.543,.159,.133,.048,ivory)
  }
  b(-.027,.282,.574,1.495,.072,.051,'ffa32a')
}
const aquaGlass='90e1f8'
function snowman(b){
  b(0,0,0,1.406,.16,1.29,aquaGlass)
  b(0,.16,0,1.139,.65,.996,snow)
  b(0,.81,0,.964,.181,.901,teal)
  b(.238,.50,.516,.207,.468,.128,teal)
  b(.238,.543,.592,.192,.087,.047,'f3ead6')
  b(0,.991,0,.919,.66,.86,'fffbed')
  for(const i of both){
    b(.191*i,1.33,.43,.108,.142,.064,ink)
    b(i*.303,1.178,.432,.147,.071,.048,'ffc2b0')
    b(.596*i,.483,.02,.315,.127,.152,oak)
    b(.764*i,.523,.024,.158,.351,.171,oak)
    b(.78*i,.874,.027,.295,.21,.25,teal)
  }
  b(0,1.221,.557,.164,.13,.337,'ff8026')
  b(0,1.651,0,1.143,.117,1.05,navy)
  b(0,1.768,0,.782,.352,.693,teal)
  b(0,1.78,0,.828,.099,.73,'f3ead6')
  b(.04,2.12,-.024,.713,.114,.645,snow)
  for(const y of [.278,.559])b(-.077,y,.498,.117,.112,.049,navy)
}
function parrot(b){
  cutLog(b,0,0,.522)
  b(0,.622,-.01,.775,.687,.656,'c98a4b')
  b(0,.667,.302,.551,.597,.131,'f3ead6')
  for(const a of both){
    b(a*.347,.631,.03,.322,.501,.749,pine)
    b(a*.411,.851,.047,.32,.403,.79,teal)
    b(a*.426,.55,-.25,.154,.391,.31,'347eb4')
    b(a*.174,.582,.265,.167,.152,.297,'d9a05f')
  }
  b(0,1.309,0,1.003,.716,.857,'e0b47a')
  b(-.105,2.025,-.029,.616,.17,.677,teal)
  b(-.201,2.195,-.122,.237,.128,.383,pine)
  for(const a of both){
    b(a*.244,1.489,.413,.317,.387,.126,ivory)
    b(a*.211,1.595,.484,.128,.17,.061,ink)
  }
  b(0,1.419,.559,.335,.198,.353,'d9a05f')
  b(0,1.281,.677,.201,.138,.18,ink)
  b(0,1.034,-.508,.333,.20,.638,teal)
}
function arch(b){
  for(const a of both){
    const x=a*.63
    b(x,0,0,.721,.219,.817,'a36b61')
    b(x,.219,0,.586,.127,.646,'f3b168')
    b(x,.346,0,.441,1.008,.482,ivory)
    b(x,.439,.244,.184,.766,.055,'d19a68')
    b(x,1.354,0,.604,.144,.613,'d88453')
    b(x,1.498,0,.608,.086,.618,'f3e2bd')
  }
  b(0,1.584,0,2.101,.294,.782,'e9a360')
  b(0,1.878,0,1.799,.162,.682,ivory)
  b(0,1.419,.342,.61,.628,.202,navy)
  b(0,1.496,.455,.463,.482,.122,'d9a05f')
  b(0,1.596,.531,.258,.253,.084,'26c8c4')
  b(.23,2.04,-.112,.926,.156,.532,'799943')
  for(const a of [-.674,-.391,.778])b(a,1.756,.389,.143,.11,.064,'bb6152')
}

export const toys={
  lava:locomotive,ice:snowman,jungle:parrot,ruins:arch,
  pencils:b=>{pencil(b,-.24,0,-.14,'8f84d8',1.873);pencil(b,.319,0,.121,'259fc4',1.346);brick(b,-.333,0,.562,'e0b47a')},
  blocks:b=>{brick(b,-.245,0,-.215,'5aa9a3');brick(b,.242,0,.362,'d9a05f');brick(b,-.24,.422,-.216,'f0d9a8')},
  stump:b=>cutLog(b,0,0,.548)
}
export function landmark(s,key){toys[key](blocks(s))}


// 木橋は南北の直線にある浅い遊び池。足の高さを越えない薄い板を置く。
export function crossing(m){
  const {cx,cy,roads}=m
  if(!roads[7])return null
  for(const sign of [1,-1]){
    const road=roads[sign>0?7:6].pts
    for(const at of [7.75,8.75,9.75,11.25,12.25]){
      const y=cy+sign*at
      if(!road.some(([x,v])=>Math.abs(v-y)<.86&&Math.abs(x-cx)<.001))continue
      if(road.some(([x,v])=>Math.abs(v-y)<2.7&&Math.abs(x-cx)>.01))continue
      if(m.blocks.some(o=>Math.abs(o.x-cx)<3.14&&Math.abs(o.y-y)<1.78))continue
      return {x:cx,y}
    }
  }
  return null
}
export function shore(s,X=0,Z=0){
  const b=blocks(s,X,Z)
  // 木枠の縁、浅瀬の色、深い水、反射。各段の高さを離す。
  for(const [i,w] of [1.91,2.342,2.666,2.85,2.627,2.247,1.62].entries()){
    const z=(i-3)*.384
    b(0,-.018,z,w*2,.022,.384,'508d63')
    b(0,.004,z,w*2-.253,.008,.384,'77dece')
    if(i>0&&i<6)b(-.112,.012,z,w*2-.86,.009,.384,i===2||i===3?'279fc5':'38b7cb')
  }
  for(const a of both){
    for(const k of [0,1,2]){
      const x=a*(1.26+k*.303),z=(k-.9)*.395*a
      b(x,.022,z,.228+.183*(k%2),.008,.069,'bcfff0')
    }
    b(a*2.038,.021,-.431*a,.426,.056,.336,'448645')
    b(a*2.071,.077,-.431*a,.337,.036,.258,'9ed348')
    b(a*2.037,.113,-.45*a,.167,.123,.147,'fff0e9')
    for(let j=0;j<3;j++){
      const x=a*(2.243+.127*j),h=[.254,.435,.312][j]
      b(x,.01,.497*a,.106,h,.126,j===1?pine:'72bb48')
      if(j)b(x,.01+h,.497*a,.098,.146,.11,j===1?oak:lemon)
    }
    b(a*.732,.01,0,.104,.094,3.259,oak)
    for(const i of [-1,0,1]){
      b(.856*a,.011,1.311*i,.197,.286,.201,'a45430')
      b(.856*a,.297,1.311*i,.216,.07,.227,'ffcb79')
    }
    b(.856*a,.195,0,.113,.069,2.711,'db833a')
  }
  // 浅瀬のおもちゃのアヒル。くちばしの下に短い水の輪。
  b(-1.58,.022,-.144,.69,.016,.439,'e5ffff')
  b(-1.58,.038,-.146,.512,.238,.327,lemon)
  b(-1.422,.272,-.141,.261,.232,.251,gold)
  b(-1.578,.093,.016,.222,.127,.079,ivory)
  b(-1.226,.319,-.119,.163,.074,.16,'f16c36')
  b(-1.389,.391,-.004,.048,.061,.041,ink)
  for(let i=-5;i<=5;i++){
    b(0,.03,i*.311,1.4,.019,.3,i%3?'eca25b':'ffbf70')
    b(.304*(i%2),.049,i*.311+.064,.41,.006,.032,'cb713d')
  }
}

// 各試合の配置はタネで固定。背の高い目印は元から木や岩のある所に置く。
export function details(m){
  const selected=new Map(),special=[],{cx,cy}=m
  const candidates=m.props.filter(o=>!o.res&&!['home','core','tuft','flower','bush','big','find'].includes(o.k))
  function replace(x,y,kind,range,scale){
    let pick,d=range
    // まず、まわりがあいている物から。足場が入江で流されて見つからない島では、林や岩場のはしの1つを使う。
    for(const tight of [true,false]){
      for(const o of candidates){
        const r=Math.hypot(o.x-x,o.y-y)
        if(r>=d||selected.has(o)||o.k==='big'||o.k==='find'||special.some(p=>Math.hypot(p.x-o.x,p.y-o.y)<4))continue
        if(tight&&m.blocks.some(p=>(p.x!==o.x||p.y!==o.y)&&Math.hypot(o.x-p.x,o.y-p.y)<(kind==='lava'?1.99:1.42)))continue
        pick=o;d=r
      }
      if(pick)break
    }
    if(pick){selected.set(pick,{kind,scale});special.push(pick)}
  }
  for(let i=0;i<4&&m.roads[i];i++){
    const n=m.nodes[i+1],pts=m.roads[i].pts,[x,y]=pts[Math.max(0,pts.length-11)]
    replace(x,y,n.biome,11,n.biome==='lava'?.89:1.04)
  }
  for(const a of both){
    replace(cx+6.1*a,cy+3.1*a,'pencils',10.7,.92)
    replace(cx+8.2*a,cy-4.4*a,'blocks',9.5,1.14)
  }
  for(const o of candidates){
    if(o.k!=='tree'||selected.has(o))continue
    const v=hash(m.seed+57,Math.round(o.x),Math.round(o.y))
    // 林の中は切り株だけ（積み木は、ぽつんと立つ木の代わりにだけ置く）
    if(v<(o.clump?.07:.16))selected.set(o,{kind:v<.115?'stump':'blocks',scale:.84+.25*o.v})
  }
  return selected
}

// 花の咲く場所をまとまりに。色の濃い芯と葉を手前に出す。
export function clump(s,x,z,v){
  const b=blocks(s,x,z)
  for(const [a,d,h] of [[-.29,.18,.112],[.277,-.16,.174],[.35,.178,.086]]){
    b(a,.002,d,.162,h,.121,h===.086?pine:'639933')
    b(a,h,d,.224,.073,.212,h===.086?ivory:v<.4?'ffb3d1':'fff2c9')
    b(a,h+.073,d,.109,.051,.103,h===.086?gold:ivory)
  }
}

// 道から外れた草地の色を数マスずつ繋げる。地面の薄い面は2三角形。
// 空き地にだけ描き、道端は土の色を残す。
const meadow=[
 ['7eb547','a9d04c','77ab52','ffe888'],['6b474c','a8705f','5e3f45','ffb35c'],
 ['92cddf','daf9ff','85b8d7','ffffff'],['319467','7bc447','2a755c','ff9e68'],
 ['b99270','ebc087','976d55','ffe588']
]
// 草の島の小さなバイオーム（森・岩場・花畑・砂浜）は、葉の色と小花の色を変える。
const wild=[meadow[0],['4f8f49','6fae52','477f45','f3e9d2'],['a7a586','d2cca8','9d9a7c','f4f1e2'],
 ['8fca55','c4e670','86c14f','ffb3d1'],['e0cf96','f6ebc2','d8c589','ffffff']]
export function heather(m,chunk,pond){
  const {W,H,cx,cy,tile,biome,seed}=m,zone=m.zone||[]
  for(let z=2;z<H-2;z+=3)for(let x=2;x<W-2;x+=3){
    const v=hash(seed+197,x,z),i=x+z*W
    if(v>.67||tile[i]!==TILE.land)continue
    if([1,-1,W,-W].some(j=>tile[i+j]!==TILE.land))continue
    if(pond&&Math.abs(x-cx)<4&&Math.abs(z-pond.y)<2.55)continue
    const s=chunk(x,z),a=x-cx,d=z-cy,area=biome[i]?0:zone[i]|0,palette=biome[i]?meadow[biome[i]]:wild[area]||wild[0]
    // 先の細い葉をずらし、ひとまとまりごとに花を添える。
    const fleck=(x,z,w,l,y,c)=>s.quad([x,y,z],[x,y,z+l],[x+w,y,z+l],[x+w,y,z],c)
    for(let k=0;k<4;k++){
      const u=a-1.13+v*.48+k*.442,t=d+Math.sin(v*11+k*1.33)*.57
      fleck(u,t,.353,.212,-.005,palette[k%2])
      if(k%2)fleck(u+.073,t-.122,.148,.122,-.005,palette[2])
      // 広い草地の小花は天面だけ。道沿いの花には field.js で茎と芯を付ける。
      if((area===3?v<.6:area===1||area===2||area===4?v<.12:v<.33)&&k!==2){
        fleck(u+.08,t+.031,.218,.173,.017,k?palette[3]:ivory)
        fleck(u+.159,t+.064,.095,.094,.027,k?ivory:gold)
      }
    }
  }
}
