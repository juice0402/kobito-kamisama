// 四つの浜のおもちゃ。下端から積み上げる同じ縮尺で、桟橋・歯車・可動部を分ける。
import {both,ink,ivory,navy,oak,front,TAU} from './shape.js'
import {ground} from './voxel.js'
import {TUNE} from '../data/tune.js'
const {sin,cos,abs,min,max}=Math
const copper='ca7842',cream='ffe5b4',pine='294e50',coal='3c3448',steel='687086',jade='268570'
const hue={ice:'5fccea',lava:'ec793b',ruins:'9b69bb',jungle:'39bd83'}

export function planter(s,X,Z){
  return (x,y,z,w,h,d,c)=>{
    s.at(X+x,y+.5*h,Z+z,c)
    ground(s,w,h,d)
  }
}

// 風車小屋。はぜ板、屋根の下の縞、氷柱は長さと幅を変える。
function windmill(b){
  const teal='296c8b',tile='478daa',blue='86bfd2'
  for(let j=0;j<5;j++){
    const w=2.46-j*.21
    b(0,.12+j*.54,0,w,.54,w*.82,j%2?'beebef':'eafaff')
    b(0,.12+j*.54,0,w+.07,.096,w*.82+.07,j===0?navy:blue)
    if(j===2||j===3)for(const d of both){
      b(.54*d,.263+j*.54,w*.412,.267,.299,.095,teal)
      b(.54*d,.319+j*.54,w*.412+.045,.118,.182,.049,cream)
    }
  }
  b(0,.203,1.058,.716,1.012,.136,oak)
  b(0,.303,1.117,.53,.781,.123,teal)
  b(.13,.62,1.189,.112,.107,.087,cream)
  b(0,1.081,1.056,.943,.125,.615,tile)
  b(0,1.206,1.054,.968,.139,.634,ivory)
  for(let i=0;i<=4;i++){
    const w=2.57-i*.494
    b(0,2.82+i*.238,0,w,.239,w*.84,i===0?teal:i<3?tile:'e4faff')
    for(const d of both)b((w*.5-.14)*d,2.946+i*.238,.012,.323,.139,w*.87,'f3ffff')
  }
  b(0,4.01,0,.139,.51,.144,teal)
  b(.356,4.226,0,.63,.235,.109,'f39060')
  for(let i=-3;i<=3;i++){
    const h=.25+.119*((i+3)%3)
    b(i*.349,2.83-h,1.023,.118,h,.128,'8dddf3')
  }
  for(const d of both){
    b(1.183*d,.108,1.125,.489,.267,.401,'b3ddec')
    b(1.14*d,.369,1.089,.315,.19,.357,'f2fbff')
  }
}

function clock(b){
  const stone='be8c6b',sand='edc48d',glaze='406e89',plum='724668'
  for(let i=0;i<=2;i++)b(0,.123+i*.19,0,3.21-i*.351,.19,2.82-i*.359,i===1?stone:sand)
  b(0,.691,-.09,2.14,2.531,1.82,plum)
  b(0,.764,.852,1,.893,.096,glaze)
  for(let j=-2;j<=2;j++)b(j*.195,.849,.931,.073,.784,.105,cream)
  for(const d of both){
    const x=1.042*d
    for(let i=0;i<6;i++){
      b(x,.69+i*.411,.666,.45,.405,.608,i%2?sand:stone)
      b(x,.721+i*.411,.974,.102,.315,.07,'ffdea6')
    }
    for(const y of [.692,2.985])b(x,y,.659,.681,.182,.746,cream)
    b(.945*d,3.386,-.12,.46,.494,.906,stone)
    b(.945*d,3.88,-.12,.57,.122,1.065,glaze)
  }
  for(let i=0;i<4;i++)b(0,3.157+i*.225,0,3.03-.66*i,.225,2.29-.421*i,[glaze,cream,stone,plum][i])
  b(0,4.035,0,.296,.325,.298,'81dec7')
  // 文字のない文字盤。長針と短針は別々に回す。
  for(const [size,d,c] of [[1.96,.93,glaze],[1.68,1.01,cream],[1.409,1.09,'553b60']]){
    b(0,2.36-size/2,d,size,size,.119,c)
    for(const a of both)b(a*size*.5,2.36-size*.335,d,size*.148,size*.67,.113,c)
  }
  for(let j=0;j<12;j++){
    const a=TAU*j/12
    b(.615*sin(a),2.323+.615*cos(a),1.168,j%3?.069:.122,.089,.08,j%3?cream:'89ebcd')
  }
  for(const d of both)for(let i=0;i<4;i++)
    b(1.24*d+.124*sin(i),3.26-i*.239,1.13,.248,.219,.183,i%2?'6d924e':'92bb5b')
}
function mill(b){
  const wood='995436',bark='6e4232'
  for(const d of both){
    b(1.057*d,.096,.07,.457,2.59,1.37,bark)
    b(1.057*d,.284,.139,.551,.294,1.511,wood)
    b(1.057*d,2.234,.112,.632,.254,1.523,wood)
    b(1.057*d,1.387,.792,.612,.271,.261,'d9be7d')
    for(let j=0;j<3;j++)b(1.057*d,.617+j*.492,.761,.279,.446,.045,wood)
  }
  b(0,.162,-.175,2.031,2.164,1.48,wood)
  for(let j=-3;j<=3;j++)b(j*.27,1.71,.615,.184,.58,.153,j%2?pine:cream)
  for(let j=0;j<4;j++){
    const w=3.56-j*.717
    b(0,2.495+j*.284,.01,w,.298,2.27-j*.409,['195b48','238356','4fad4d','91ca52'][j])
    for(const d of both)b((w-.32)*.5*d,2.314+j*.284,.37,.371,.251,1.532-j*.26,j%2?'72bd4a':'329151')
  }
  for(let i=0;i<7;i++){
    const l=i%3+1
    b(i*.437-1.32,2.67-.257*l,1.18,.117,l*.257,.136,'206452')
    b(i*.437-1.39,2.798-.257*l,1.221,.245,.169,.149,'9cd257')
    if(i%2)b(i*.437-1.29,2.542-.257*l,1.256,.227,.244,.185,'fc9164')
  }
  for(let j=-1;j<=1;j++){
    b(j*.241,.21,1.01,.217,1.702,.249,j?'6de4cf':'c1faf2')
    b(j*.339,.209,1.528,.36,.084,.51,'a2fbea')
  }
  b(0,1.846,1.02,1.011,.199,.498,pine)
}
function kiln(b){
  b(0,.141,0,2.827,.304,2.354,coal)
  b(0,.445,0,2.384,1.38,1.948,'8e4842')
  for(let j=0;j<5;j++){
    const w=1.671-j*.149
    b(0,.461+j*.21,1.032,w,.201,.192,'423446')
    for(const d of both)b((w*.5+.108)*d,.461+j*.21,1.024,.205,.201,.219,'ddb38f')
  }
  for(let i=-2;i<=2;i++)b(i*.246,.454,1.19,.089,.854-.054*abs(i),.126,coal)
  for(const y of [.311,1.613])b(0,y,.027,2.702,.199,2.109,steel)
  for(const d of both){
    const h=d===1?1.227:1.776
    const x=.675*d
    b(x,1.811,0,.766,h,.826,coal)
    for(let j=0;j<3;j++)b(x,1.941+j*.246,0,.804,.146,.879,j===1?steel:copper)
    b(x,1.798+h,0,.936,.223,.973,steel)
    b(x,2.021+h,0,.712,.09,.712,coal)
    b(x,2.111+h,0,.52,.036,.52,'ff743c')
    b(1.368*d,.406,.452,.289,1.59,.348,copper)
    b(1.079*d,1.994,.199,.906,.254,.782,'db8e46')
    for(let j=0;j<3;j++)b(1.369*d,.603+j*.513,.441,.353,.094,.472,steel)
    for(let j=0;j<4;j++)b(d*(.21+j*.257),1.687,1.086,.083,.076,.052,'ffe3be')
  }
  b(0,1.521,1.19,.506,.49,.218,coal)
  b(0,1.61,1.31,.346,.29,.039,'ffab55')
}
const build={jungle:mill,ice:windmill,ruins:clock,lava:kiln}
export function districtBases(m,chunk){
  for(const q of m.mills||[]){
    const s=chunk(q.mx,q.y),x=q.mx-m.cx,z=q.y-m.cy,b=planter(s,x,z),a=q.side
    const len=abs(q.mx-q.x)
    // 潮の当たる防舷材、深い支柱、梁、天板。
    for(const d of both){
      for(const u of both){
        b(u*1.363,-.675,d*1.261,.421,.757,.458,'674135')
        b(u*1.363,-.31,d*1.261,.466,.104,.506,'b27748')
      }
      b(0,-.134,1.37*d,3.479,.281,.184,'9b5f43')
      b((len-1)*.5*a,.048,d*.737,len+1,.104,.141,navy)
    }
    for(let i=-4;i<=4;i++)b(i*.384,-.173,0,.374,.288,3.056,i%2?'af734a':'c38755')
    for(let j=0;j<2;j++){
      const y=.058+j*.048
      b(len*a,y,0,2.126-j*.243,.048,2.113-j*.247,j?copper:ink)
    }
    for(const d of both)for(const u of both)b(len*a+u*.825,.154,d*.827,.107,.067,.103,ivory)
    for(let i=0;i<len-2;i++){
      b(a*(1.74+i),.018,0,.975,.049,1.387,'8c6044')
      for(const d of both)b(a*(1.738+i),.069,d*.24,.988,.045,.195,hue[q.biome])
    }
    build[q.biome](b)
  }
}

// 可動部は試合時刻から復元し、大きな変形・明滅で攻撃予告を隠さない。
function wheel(s){
  for(let i=0;i<10;i++){
    const a=i*TAU/10,r=[0,0,-a]
    s.box(.51*sin(a),.51*cos(a),0,.128,1.02,.238,'734734',0,r)
    s.box(.94*sin(a),.94*cos(a),0,.527,.179,.56,'cc864e',0,r)
    s.box(.836*sin(a),.836*cos(a),.16,.55,.14,.178,'9a522e',0,r)
    s.box(.84*sin(a),.84*cos(a),.253,.084,.084,.066,cream)
  }
  s.cyl(0,0,.152,.512,.412,oak,front)
  s.cyl(0,0,.369,.311,.119,cream,front)
}
function sails(s){
  for(let i=0;i<4;i++){
    const a=i*TAU/4,r=[0,0,-a]
    const part=(x,y,z,w,h,d,c)=>s.box(x*cos(a)+y*sin(a),y*cos(a)-x*sin(a),z,w,h,d,c,0,r)
    part(0,.867,0,.111,1.791,.117,navy)
    part(.208,1.199,0,.398,1.078,.089,ivory)
    for(let j=0;j<4;j++)part(.214,.733+j*.267,.035,.489,.062,.072,'cc8453')
    part(.335,1.327,.058,.091,.837,.06,'4bc3ca')
    part(.234,1.688,.067,.494,.166,.069,'df7144')
  }
  s.cyl(0,0,.04,.501,.32,navy,front)
  s.cyl(0,0,.211,.29,.138,'e48957',front)
}
function pointer(s){
  s.box(0,.239,0,.087,.556,.065,cream)
  s.box(0,.47,0,.154,.142,.085,'9eeecf')
}
function moving(p,q,t,age,quiet,sky){
  const on=age>=0&&age<TUNE.millTime
  const u=quiet?0:t+(on?age:age<0?0:TUNE.millTime)
  if(q.biome==='ruins'){
    const time=quiet?0:on?t-age:t
    p.add('clockHand',pointer,0,2.353,1.251,0,1,0,-time*.41)
    p.add('clockHand',pointer,0,2.353,1.329,0,.76,0,-1.9-time*.066)
    p.add('clockPin',s=>s.cyl(0,0,0,.229,.188,copper,front),0,2.354,1.346)
  }else if(q.biome==='ice'){
    p.add('sails',sails,0,2.518,1.404,0,1,0,.45-u*.71)
  }else if(q.biome==='jungle'){
    p.add('waterWheel',wheel,0,1.23,1.356,0,1,0,u*.86)
    if(!sky&&!quiet)for(let j=0;j<5;j++){
      const v=(u*.81+j*.2)%1
      p.add('millWater',s=>s.box(0,0,0,.139,.257,.132,'b8ffff'),.61+v*.48,1.93-v*v*1.68,1.63,.17,1-v*.57)
    }
  }else{
    for(const d of both){
      const v=(u*.61+.27*d+1)%1
      p.add('millFire',s=>{s.lit=true;s.box(0,.234,0,.656,.465,.072,'ff8a37')},d*.352,.496,1.136,0,1,0,0,1,(on?1.5:1)+.195*sin(u*3+d))
      if(!sky&&!quiet)for(let j=0;j<2;j++){
        const a=(v+j*.5)%1
        p.add('kilnPuff',s=>s.box(0,0,0,.435,.422,.426,'e3d7bc'),d*.679+a*.54,(d===1?3.455:4.01)+a*1.347,0,a,1.14-a)
      }
    }
  }
}

export function runDistricts(p,sim,m,local,sky,quiet){
  const {s,life:{mills}}=sim
  for(const q of m.mills||[]){
    const x=q.x-m.cx,z=q.y-m.cy,mx=q.mx-m.cx
    if(!local(x,z)&&!local(mx,z))continue
    const end=mills.locks[q.i],ready=end<=s.t&&!sim.coop.drill
    const age=end?s.t-end+TUNE.millRest:-1
    const on=age>=0&&age<TUNE.millTime
    p.at(mx,0,z)
    moving(p,q,s.t,age,quiet,sky)
    const name=ready?'start':on?'run':'stop'
    p.at(x,.142,z,0)
    p.add('pedal'+name,b=>{
      b.box(0,0,0,1.529,.106,1.53,ready?'187963':on?'db8b48':steel)
      b.box(0,.075,0,1.462,.046,1.464,ready?'6cf4c7':on?cream:navy)
      for(const d of both)b.box(d*.375,.118,0,.251,.052,.268,ready?'aaffea':on?'fff1b6':steel)
    },0,ready?.014:-.041,0)
    if(sky||quiet)continue
    if(ready||on){
      const v=(s.t*(on?1.36:.48))%1
      for(const d of both)p.add('millLight',b=>{
        b.lit=true;b.box(0,0,0,.284,.091,.096,'dcfff1')
      },-q.side*(1.075+(abs(mx-x)-2.52)*(1-v)),.134,.243*d)
    }
    if(!on)continue
    // 短い歯車の火花、氷の風、しぶき、火の粉。届く範囲を示す輪は作らない。
    for(let j=0;j<12;j++){
      const z=(age*.79+j*.381)%1,a=j*2.396+q.i,stretch=q.biome==='ice'
      const r=1.14+z*(stretch?3.04:1.594)
      p.add('millSpray'+q.biome,b=>{
        b.lit=true;b.box(0,0,0,stretch?.633:.162,.148,.132,hue[q.biome])
      },sin(a)*r,.29+z*1.63,cos(a)*r,a,1.09-z*.913,0,a+z)
    }
  }
}
