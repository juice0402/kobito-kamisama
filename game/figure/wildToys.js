// +Z が顔。地上でも見えるよう、色面の境界を上に回し、車体と道具の輪郭を分ける。
import {both,front,ink,navy,oak,brass,ivory,mint,aqua,gold,TAU} from './shape.js'
import {eyes} from './cast.js'
import {WILD} from '../data/farm.js'

const {PI,sin,cos}=Math
const snow='fffcf0',steel='9ebcd1',chrome='dceaf3',glass='73dfea',coral='f15c53'
const turn=(s,x,y,z,w,h,d,c,a)=>s.box(x,y,z,w,h,d,c,0,[0,0,a])
const cheeks=(s,y,z,c)=>{for(const i of both)s.box(i*.317,y,z,.118,.061,.06,c)}

function mouse(s,c){
  s.plate(0,.444,0,[2,3,4,4,4,4,3,2],.431,.102,c)
  s.plate(0,.695,.035,[2,3,3,3,3,2],.16,.108,'d7a673')
  for(const i of both){
    const x=i*.322
    s.box(x,.858,-.087,.394,.258,.191,oak)
    s.box(x,.864,-.08,.274,.402,.18,oak)
    s.box(x,.858,.019,.231,.216,.06,'ffb2a2')
    s.box(i*.212,.182,.075,.174,.147,.375,navy)
    s.box(i*.245,.426,.377,.172,.041,.072,ivory)
  }
  s.box(0,.802,-.195,.136,.063,.129,brass)
  s.box(0,.4,.433,.318,.192,.206,ivory)
  s.box(0,.47,.55,.146,.115,.116,'d35f60')
  s.box(0,.244,-.47,.082,.078,.324,'ea9887')
  s.box(.147,.251,-.606,.336,.078,.082,'ea9887')
  eyes(s,.162,.615,.376,.095)
}

function pig(s,c){
  s.plate(0,.51,0,[2,3,4,4,4,4,4,3,2],.481,.126,c)
  s.plate(0,.768,0,[2,3,4,4,4,3,2],.145,.117,c)
  s.plate(0,.852,0,[2,3,3,3,3,2],.129,.127,'ffadba')
  s.box(0,.925,-.047,.504,.037,.168,'ea7188')
  s.box(0,.951,-.047,.416,.034,.099,ink)
  for(const i of both){
    turn(s,i*.343,.868,.194,.228,.301,.166,c,-i*.34)
    turn(s,i*.344,.874,.277,.129,.163,.04,'e7587e',-i*.34)
    for(const d of both)s.box(i*.321,.202,d*.303,.208,.19,.23,'cb4d78')
    s.box(.085*i,.47,.674,.072,.083,.055,'90324e')
  }
  eyes(s,.219,.656,.525,.092)
  s.box(0,.468,.583,.391,.226,.163,'ed607f')
  s.ring(.05,.618,-.607,.119,.036,'e75d70',front)
  cheeks(s,.512,.466,'ffdbd6')
}

// 顔を甲羅の斜面にのせる。地上からも、左右のはさみの間に笑顔が見える。
function shell(s,c){
  s.plate(0,.31,0,[3,4,5,5,4,3],.173,.119,'d85435')
  s.plate(0,.528,0,[3,4,5,5,5,4,3],.398,.14,c)
  s.plate(0,.783,-.054,[2,3,4,4,4,3,2],.197,.124,'ff904e')
  s.plate(0,.909,-.067,[2,3,3,3,2],.094,.113,'ffad67')
  // 甲羅に水玉、背中におもちゃのねじ。
  s.box(0,.955,-.147,.129,.028,.128,ivory)
  s.box(0,.546,-.493,.274,.268,.085,'bc4636')
  s.box(0,.552,-.541,.208,.203,.062,chrome)
  turn(s,0,.554,-.575,.148,.042,.022,navy,.59)
  for(const d of both){
    s.box(d*.186,.954,-.011,.096,.029,.099,ivory)
    for(const j of both){
      const toe=[0,d*j*.26,0]
      s.box(d*.545,.176,j*.275,.343,.253,.276,'ef5a3c',0,toe)
      s.box(d*.58,.114,j*.286,.431,.154,.34,'ea5738',0,toe)
      s.box(d*.58,.053,j*.286,.363,.095,.301,'bf4135',0,toe)
    }
    turn(s,d*.741,.604,.194,.485,.205,.26,'de5433',d*.81)
    s.box(d*.714,.563,.343,.139,.143,.085,ivory)
  }
  const tilt=-.47,up=cos(tilt),back=sin(tilt)
  const face=(x,y,z,w,h,depth,color)=>s.box(x,.638+up*y-back*z,.438+back*y+up*z,w,h,depth,color,0,[tilt,0,0])
  face(0,0,0,.872,.524,.216,ivory)
  face(0,0,.009,1.044,.347,.182,ivory)
  for(const d of both){
    face(d*.242,.039,.117,.121,.165,.047,ink)
    face(d*.242-.016,.078,.146,.046,.048,.019,snow)
    face(d*.361,-.065,.116,.133,.069,.031,'ff8890')
    face(d*.083,-.045,.12,.045,.078,.032,ink)
  }
  face(0,-.095,.118,.143,.047,.033,ink)
}
function claw(s,x=0,y=0,z=0){
  s.box(x,y,z,.465,.37,.354,'dc4937')
  s.box(x,y+.062,z,.605,.248,.403,'ff6040')
  s.box(x,y+.028,z+.192,.433,.227,.092,'ff7850')
  s.box(x-.104,y+.078,z+.241,.133,.062,.023,'ffc18e')
}
// 片側ずつ根元から開閉。左右のはさみで同じ2枚の型を使う。
function tip(s,j,x=0,y=0,z=0){
  turn(s,x+.057*j,y+.139,z-.064,.236,.334,.311,'ff6040',-.316*j)
  s.box(x+.068*j,y+.273,z-.148,.231,.17,.265,'ff7951')
  s.box(x-.008*j,y+.337,z-.205,.174,.118,.197,'ff9f69')
}
const inner=s=>tip(s,-1),outer=s=>tip(s,1)
function heli(s,c){
  s.plate(0,.581,0,[2,3,4,4,4,4,3,2],.549,.118,c)
  s.box(0,.752,.29,.776,.359,.382,navy)
  s.box(0,.767,.395,.642,.279,.284,glass)
  s.box(0,.961,.332,.726,.078,.36,ivory)
  s.box(0,.873,-.184,.37,.241,.337,navy)
  s.box(0,.724,-.718,.161,.193,.907,navy)
  for(const j of [0,1])s.box(0,.724,-.665-.182*j,.184,.221,.082,ivory)
  s.box(0,.889,-1.088,.126,.447,.211,c)
  s.box(0,.775,-1.036,.719,.083,.152,coral)
  s.box(0,1,0,.169,.39,.171,ink)
  for(const d of both){
    s.box(.374*d,.29,-.016,.081,.34,.112,steel)
    s.box(.374*d,.134,.025,.105,.093,1.084,ink)
    s.box(.374*d,.17,.541,.111,.13,.101,ivory)
    s.box(.339*d,.9,-.28,.173,.153,.231,ivory)
  }
  eyes(s,.141,.786,.535,.1)
}
function rotor(s){
  for(const a of [0,PI/2])s.box(0,0,0,.112,.061,1.963,ink,0,[0,a,0])
  for(const i of both){
    s.box(.912*i,.004,0,.173,.072,.12,ivory)
    s.box(0,.004,.912*i,.12,.072,.173,ivory)
  }
  s.box(0,.049,0,.248,.142,.242,coral)
}

function wheels(s,x,z,r,hub){
  for(const i of both){
    s.box(i*x,r,z,.218,1.45*r,2*r,ink)
    s.box(i*x,r,z,.232,2*r,1.42*r,ink)
    s.box(i*(x+.123),r,z,.076,1.13*r,1.13*r,hub)
    s.box(i*(x+.165),r,z,.039,.54*r,.54*r,steel)
  }
}
function cab(s,c,z){
  s.box(0,.712,z,.767,.545,.571,navy)
  s.box(0,.776,z+.029,.794,.29,.589,glass)
  s.box(0,1.022,z,.894,.145,.692,c)
  s.box(0,.716,z+.324,.085,.393,.062,navy)
  for(const i of both)s.box(.409*i,.712,z,.047,.337,.088,navy)
}
function vehicle(s,k,c,slot){
  const train=k===13
  s.box(0,.33,0,.847,.282,1.212,navy)
  s.box(0,.504,0,.955,.118,1.281,c)
  if(k===2){
    cab(s,c,-.215)
    s.box(0,.639,.307,.723,.196,.509,c)
    s.box(0,1.128,-.199,.259,.071,.246,ink)
    s.box(0,1.209,-.199,.169,.125,.161,coral)
    for(let j=-2;j<=2;j++)turn(s,j*.173,.333,.854,.084,.207,.029,navy,-.42)
    for(const i of both){
      s.box(i*.48,.249,0,.259,.369,1.198,ink)
      for(let j=-2;j<=2;j++)s.box(i*.616,.246,j*.217,.064,.251,.127,steel)
      s.box(.346*i,.39,.64,.136,.104,.469,brass)
      s.box(.597*i,.32,.806,.1,.446,.264,navy)
    }
    s.box(0,.325,.782,1.166,.452,.135,steel)
    s.box(0,.154,.893,1.245,.098,.157,chrome)
    for(let j=-2;j<=2;j++)s.box(j*.233,.115,1,.112,.126,.109,navy)
    eyes(s,.192,.665,.561)
    return
  }
  if(k===9){
    wheels(s,.461,-.277,.373,coral);wheels(s,.432,.47,.212,ivory)
    s.box(0,.671,.219,.647,.356,.819,c)
    s.box(0,.626,.636,.587,.219,.071,ink)
    for(let j=-2;j<=2;j++)s.box(j*.095,.612,.676,.048,.172,.03,chrome)
    for(const d of both){
      s.box(.449*d,.769,-.305,.329,.115,.744,c)
      s.box(.288*d,.824,.586,.151,.131,.097,ivory)
    }
    s.box(-.217,1.041,.203,.122,.478,.124,navy)
    s.box(-.217,1.294,.203,.197,.103,.176,steel)
    s.box(0,.816,-.426,.464,.426,.138,oak)
    s.box(.083,.928,-.129,.059,.395,.06,steel)
    s.ring(.083,1.112,-.129,.118,.029,ink,[.38,0,0])
    s.box(0,.634,-.299,.462,.122,.356,brass)
    eyes(s,.157,.809,.623,.084)
    return
  }
  wheels(s,.407,-.383,.224,train?coral:ivory)
  wheels(s,.407,.368,.224,train?coral:ivory)
  if(train&&slot){
    s.box(0,.683,0,.876,.381,1.15,oak)
    for(const j of both){
      s.box(.467*j,.737,0,.093,.352,1.23,c)
      s.box(.193*j,.907,.085*j,.315,.287,.866,gold)
      s.box(0,.749,.391*j,.891,.442,.097,brass)
    }
    s.box(0,1.091,0,.353,.187,.553,'ffe492')
    return
  }
  for(const i of both)s.box(i*.34,.496,.641,.146,.116,.133,ivory)
  if(train){
    cab(s,coral,-.365)
    s.cyl(0,.704,.227,.564,.773,c,front)
    s.box(0,1.029,.375,.257,.541,.274,ink)
    s.box(0,1.319,.375,.367,.132,.376,coral)
    s.box(0,1.39,.375,.219,.04,.247,ink)
    s.box(0,1.14,-.376,.203,.123,.217,gold)
    for(const j of [-.016,.391])s.cyl(0,.704,j,.61,.076,brass,front)
    for(const i of both)s.box(i*.557,.245,0,.087,.092,.781,brass)
    eyes(s,.141,.773,.628)
  }else{
    cab(s,c,.31)
    s.box(0,.782,-.319,.828,.548,.671,'d59150')
    s.box(0,1.078,-.319,.86,.094,.683,'f4bc7c')
    s.box(0,.856,-.319,.129,.59,.711,ivory)
    s.box(0,1.13,-.319,.879,.064,.115,ivory)
    s.box(-.241,1.134,-.483,.226,.043,.13,'fdf0d6',0,[0,.18,0])
    for(const d of both)s.box(.478*d,.648,.352,.136,.153,.177,c)
    s.box(0,.363,.627,.88,.14,.122,steel)
    eyes(s,.168,.759,.636,.095)
  }
}

function battery(s,k,c){
  s.plate(0,.714,0,[2,3,4,4,4,4,3,2],1.013,.111,c)
  for(const y of [.192,1.225])s.plate(0,y,0,[2,3,4,4,4,4,3,2],.161,.119,y<1?navy:ivory)
  s.box(0,1.341,0,.435,.129,.435,brass)
  s.box(0,.867,.423,.684,.311,.127,ink)
  for(const i of both){
    s.box(.139*i,.877,.496,.087,.163,.042,snow)
    s.box(.479*i,.591,0,.139,.256,.317,steel)
    s.box(.227*i,.104,.036,.265,.19,.472,ink)
  }
  if(k===6){
    turn(s,.03,.594,.448,.115,.232,.081,ivory,-.57)
    turn(s,-.028,.404,.451,.103,.209,.084,ivory,-.56)
    turn(s,0,.501,.467,.287,.086,.064,ivory,.16)
  }else{
    s.box(0,.464,.452,.363,.121,.089,ivory)
    s.box(0,.464,.459,.122,.344,.088,ivory)
  }
}

function plush(s,k,c){
  const cat=k===8,bunny=k===11,rose='fe9aa9',light=cat?'ffdb84':bunny?'ffe9df':'bc92ff'
  s.plate(0,.476,0,[2,3,4,4,4,3,2],.553,.112,c)
  s.plate(0,.984,.05,[2,3,4,4,4,4,3,2],.547,.129,c)
  s.plate(0,1.297,.05,[2,3,3,3,3,2],.114,.126,light)
  if(cat)for(const d of [-1,0,1])s.box(.142*d,1.348,.227,.07,.058,.24-.066*Math.abs(d),'db742d')
  s.box(0,.719,.014,.878,.11,.829,cat?coral:bunny?aqua:mint)
  for(const d of both){
    const a=-d*(bunny?.219:.11),x=d*(bunny?.238:.354)
    if(cat){
      turn(s,x,1.319,-.035,.314,.312,.225,c,a)
      s.box(x,1.479,-.032,.211,.186,.201,c)
      s.box(x+d*.035,1.604,-.032,.118,.108,.154,c)
      s.box(x,1.391,.095,.134,.157,.067,rose)
      for(const j of both)s.box(.401*d,.947+.091*j,.484,.176,.041,.067,oak)
    }else{
      if(bunny)turn(s,x,1.572,-.074,.276,.809,.232,c,a)
      else s.ball(x,1.313,-.074,.424,.412,.282,c)
      turn(s,x,bunny?1.589:1.318,.054,.139,bunny?.562:.183,.061,bunny?rose:'efb9ff',a)
    }
    s.box(d*.259,.182,.13,.293,.244,.488,light)
    if(!cat||d===1)turn(s,.446*d,.506,.079,.206,.329,.305,c,d*.247)
  }
  if(!cat&&!bunny){
    turn(s,-.244,1.017,.568,.233,.06,.036,ink,-.25)
    turn(s,.244,1.017,.568,.233,.06,.036,ink,.25)
    s.box(0,.491,.36,.43,.323,.176,light)
    for(const j of both)turn(s,0,.481,.467,.239,.05,.053,ivory,j*.78)
  }else eyes(s,.201,1.038,.554,.103)
  s.box(0,.883,.569,.328,.172,.131,bunny?'f6ceb9':ivory)
  s.box(0,.948,.644,.104,.079,.058,bunny?rose:ink)
  if(cat){
    s.box(.148,.504,.485,.374,.351,.136,gold)
    s.box(.146,.509,.556,.095,.243,.035,brass)
    s.box(0,.686,.476,.169,.13,.131,brass)
  }
  if(bunny){
    s.cyl(0,.498,.449,.519,.143,brass,front)
    s.cyl(0,.498,.525,.416,.078,ivory,front)
    turn(s,.046,.554,.578,.045,.212,.034,ink,-.68)
    s.box(-.062,.495,.575,.152,.043,.043,ink)
    s.ball(0,.447,-.442,.267,.264,.271,snow)
  }
}
function paw(s){
  s.box(0,.11,0,.244,.463,.259,'ffba23')
  s.box(0,.353,.078,.31,.249,.32,'ffdb84')
  for(const d of both)s.box(.072*d,.36,.251,.035,.117,.047,oak)
}
function rex(s,c){
  s.plate(0,.686,-.135,[2,3,4,4,4,4,3,2],.779,.134,c)
  s.box(0,.723,.36,.579,.658,.237,'b7e5af')
  s.box(0,1.26,.138,.996,.639,.889,c)
  s.box(0,1.522,.145,.766,.224,.721,'56dbb7')
  s.box(0,1.164,.665,.955,.327,.681,mint)
  s.box(0,.966,.696,.83,.12,.474,'712942')
  for(const d of both){
    turn(s,d*.249,1.495,.567,.367,.103,.107,navy,d*.29)
    s.box(.264*d,1.303,.938,.107,.092,.146,ink)
    s.box(.444*d,.386,-.133,.348,.536,.559,'219b94')
    s.box(.443*d,.16,.062,.399,.212,.578,navy)
    s.box(.551*d,.84,.318,.175,.147,.345,mint)
    s.box(.537*d,1.266,.213,.099,.25,.24,navy)
    s.box(.591*d,1.266,.213,.075,.139,.152,steel)
    for(const j of [1,2]){
      s.box(.131*d*(j*2-1),.951,.956,.113,.174,.117,ivory)
      s.box(d*(.185*j+.164),.162,.381,.138,.122,.156,ivory)
    }
  }
  eyes(s,.256,1.378,.588,.154)
  for(let j=0;j<4;j++){
    const w=.558-.114*j
    s.box(0,.597+j*.056,-.643-j*.231,w,w,.444,c)
    s.box(0,j?1.136-j*.064:1.356,-.467-j*.238,.195,.357,.213,coral)
  }
}
function ufo(s,c){
  s.cyl(0,.481,0,1.746,.217,c)
  s.cyl(0,.327,0,1.314,.154,navy)
  s.cyl(0,.193,0,.684,.132,'87fada')
  s.cyl(0,.638,0,1.229,.161,ivory)
  s.plate(0,.881,0,[2,3,4,4,4,4,3,2],.385,.117,glass)
  s.plate(0,1.126,0,[2,3,3,3,3,2],.138,.118,'acf6f7')
  s.box(0,.951,.442,.563,.231,.119,navy)
  for(const d of both)s.box(d*.135,.942,.516,.083,.129,.064,mint)
  s.box(0,1.301,0,.083,.277,.085,ink)
  s.box(0,1.453,0,.172,.175,.172,coral)
}
function portLights(s){
  for(let i=0;i<8;i++){
    const a=i*TAU/8
    s.box(.845*sin(a),0,.845*cos(a),.18,.144,.152,i%2?mint:ivory,0,[0,a,0])
  }
}

// 土台と関節を同じ型で展示・地上・携帯用の一覧に使う。貨車は先頭車と別の型。
export function wild(s,k,slot=0,joints=false){
  const c=WILD[k][1]
  if(k===0)mouse(s,c)
  else if(k===1)pig(s,c)
  else if(k===3){
    shell(s,c)
    if(!joints)for(const d of both){
      claw(s,.908*d,.854,.282)
      for(const j of both)tip(s,j,.908*d+.148*j,.957,.282)
    }
  }
  else if(k===4)heli(s,c)
  else if(k===6||k===7)battery(s,k,c)
  else if(k===8||k===10||k===11)plush(s,k,c)
  else if(k===12)rex(s,c)
  else if(k===14)ufo(s,c)
  else vehicle(s,k,c,slot)
}
const lower=s=>{
  s.box(0,0,.259,.825,.144,.582,'75e0b6')
  s.box(0,.061,.308,.673,.071,.497,'fa7e87')
}
export function poseWild(p,id,slot,t,motion=1){
  const car=id===13&&slot?1:0
  if(id===3&&!motion){p.add('wildRest',s=>wild(s,3));return}
  p.add('wild'+id+'-'+car,s=>wild(s,id,car,true))
  if(id===3){
    for(const d of both){
      const wave=sin(t*4+d),x=d*.908,y=.854+.074*wave*motion
      const pinch=motion*(.307*Math.max(0,-wave)**3-.126)
      p.add('wildClaw',claw,x,y,.282)
      p.add('wildTipL',inner,x-.148,y+.103,.282,0,1,0,-pinch)
      p.add('wildTipR',outer,x+.148,y+.103,.282,0,1,0,pinch)
    }
  }else if(id===4)p.add('wildBlade',rotor,0,1.19,0,t*12)
  else if(id===8)p.add('wildPaw',paw,-.563,.661,.243,0,1,.38+.44*sin(t*4),.18)
  else if(id===12)p.add('wildJaw',lower,0,.853,.413,0,1,.143+.16*sin(t*4))
  else if(id===14)p.add('wildPorts',portLights,0,.498,0,t*.98)
}
