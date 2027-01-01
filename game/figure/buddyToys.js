// バディは +Z が顔。両耳、しっぽなどは根元を原点にして、左右で同じ型を使う。
import {both,front,ivory,ink,navy,brass,gold,lemon,mint} from './shape.js'
import {beaver,beaverTail,turtle} from './blocks.js'
import {poseAngle,freight} from './gestures.js'
import {kinds} from './kinds.js'
const {sin,cos,abs,max}=Math
const snow='fff9ed',peach='ff9793',choco='723826',honey='e19548',caramel='ba5d28'
const cream='ffdfa4',lavender='a091d2',blue='79bcdf',denim='465988',teal='13a492'
const coat=['be823e','91c44d',honey,snow,choco,blue,'eed2a2',caramel]
const arc=[4,6,7,8,8,8,8,8,7,6,4],round=[4,5,6,7,7,7,7,6,5,4]

// ドットの目は角材の平らな面に置く。ハイライトと頬を別の段にする。
function face(s,x,y,z,blush=peach,r=.096){
  for(const d of both){
    s.box(d*x,y,z,r,1.42*r,.048,'12233d')
    s.box(d*x-r*.105,y+.264*r,z+.026,.37*r,.43*r,.015,snow)
    s.box(d*(x+.077),y-.091,z-.012,.096,.047,.041,blush)
  }
}
function snout(s,y,z,c=ivory){
  s.box(0,y,z,.41,.205,.164,c)
  s.box(0,y+.047,z+.094,.149,.092,.061,ink)
}
function dog(s){
  // 垂れ耳、片目のぶち、赤い首輪と鈴。尾は背中の上で左右に振る。
  s.plate(0,.396,-.138,[4,5,6,6,6,6,6,6,6,6,6,5,4],.445,.06,honey)
  s.box(0,.397,.186,.484,.377,.257,snow)
  s.plate(0,.542,.024,arc,.133,.052,'e44b43')
  s.cyl(0,.438,.335,.168,.064,lemon,front)
  s.box(0,.426,.369,.063,.037,.012,brass)
  s.plate(0,.873,.185,arc,.555,.056,honey)
  s.plate(0,1.18,.176,round,.083,.054,'f5b964')
  s.box(-.212,.922,.49,.273,.34,.048,'93502c')
  s.box(0,1.055,.494,.113,.2,.039,ivory)
  s.box(.207,.926,.478,.228,.221,.06,honey)
  face(s,.192,.936,.523,'ffab79')
  snout(s,.771,.543,snow)
  s.box(0,.67,.614,.144,.07,.059,choco)
  s.box(.027,.645,.652,.109,.088,.048,peach)
  for(const d of both){
    s.box(d*.449,.893,.159,.212,.518,.339,choco,0,[-.16,0,d*.163])
    s.box(d*.488,.687,.195,.169,.188,.244,'90492b')
  }
}
function tail(s){
  s.box(0,.122,-.089,.154,.324,.158,honey,0,[-.51,0,0])
  s.box(0,.353,-.164,.18,.219,.172,ivory)
}
function bunny(s){
  // 後ろ足を大きく、前足を胸に。ほっぺと綿のしっぽは丸みを残す。
  s.plate(0,.411,-.063,round,.496,.052,snow)
  s.box(0,.402,.216,.406,.328,.104,'ffdfdd')
  s.ball(0,.338,-.396,.305,.327,.307,'fce2e6')
  s.plate(0,.895,.091,arc,.491,.057,snow)
  s.plate(0,1.168,.089,round,.102,.055,snow)
  s.plate(0,.632,.098,round,.107,.053,'fff3e3')
  s.box(0,.852,.384,.617,.225,.051,snow)
  face(s,.192,.888,.417)
  s.box(0,.789,.468,.103,.066,.057,'ed7f8a')
  s.box(0,.737,.463,.026,.056,.032,choco)
  for(const d of both){
    s.box(d*.071,.75,.418,.124,.105,.069,'fff0e6')
    s.box(d*.252,.445,.226,.139,.202,.158,snow,0,[-.57,0,d*.28])
  }
  s.plate(0,.574,.006,round,.094,.055,'55d7b3')
  s.box(-.089,.465,.31,.118,.203,.082,'ff9035',0,[0,0,-.33])
  s.box(-.064,.56,.316,.128,.064,.092,'258f6b')
}
function ear(s){
  // 下端は頭頂より低い。傾けても色板まで一緒に動く。
  s.box(0,.051,0,.163,.228,.154,snow)
  s.box(0,.349,0,.255,.518,.171,snow)
  s.box(0,.645,0,.159,.135,.145,snow)
  s.box(0,.363,.089,.129,.446,.042,'fa8da2')
  s.box(0,.59,.099,.076,.115,.035,'ffc2c3')
}
function bee(s){
  // 飴色の縞と短い触角。羽は胸の両脇から生える。
  for(let j=0;j<4;j++){
    const w=j===3?.395:j===1?.58:.548
    s.cyl(0,.486,-.154*j-.097,w,.154,j%2?lemon:'403043',front)
  }
  s.box(0,.48,-.693,.153,.164,.195,choco)
  s.plate(0,.253,-.064,round,.096,.046,'403043')
  s.plate(0,.174,-.058,round,.093,.04,'ffb12b')
  s.plate(0,.116,-.067,round,.057,.031,'403043')
  s.plate(0,.604,.159,arc,.461,.048,'ffbe29')
  s.plate(0,.872,.144,round,.102,.046,lemon)
  s.plate(0,.337,.123,round,.107,.047,'ef9526')
  s.box(0,.567,.422,.573,.315,.074,'ffdf83')
  face(s,.172,.602,.463,'ff8860')
  s.box(0,.506,.473,.127,.048,.028,choco)
  for(const d of both){
    s.box(.182*d,.991,.184,.05,.272,.047,ink,0,[0,0,-d*.38])
    s.box(.229*d,1.132,.19,.129,.119,.131,navy)
    s.box(.246*d,.308,.389,.117,.159,.144,choco)
  }
}
function wing(s){
  s.box(0,.121,0,.155,.266,.11,'7dcddb')
  s.box(0,.379,0,.285,.369,.091,'b5f2ff')
  s.box(0,.588,0,.186,.096,.087,'e7fcff')
  s.box(0,.396,.052,.051,.284,.023,snow)
}
function elephant(s){
  s.plate(0,.439,-.142,arc,.503,.055,'669cc4')
  s.plate(0,.82,.153,arc,.621,.056,blue)
  s.plate(0,1.155,.141,round,.123,.054,'99d7ee')
  for(const d of both){
    s.cyl(d*.492,.843,.056,.734,.224,blue,front)
    s.cyl(d*.524,.82,.192,.531,.055,'df96bd',front)
    s.cyl(d*.534,.812,.217,.352,.048,'ffbbcc',front)
    s.box(d*.191,.598,.499,.092,.191,.127,ivory,0,[.285,0,-.15*d])
    s.box(d*.196,.561,.581,.093,.091,.103,snow)
  }
  s.box(0,.791,.438,.652,.25,.078,blue)
  face(s,.205,.85,.48,'f394ab')
  s.box(0,.378,-.507,.069,.352,.109,denim,0,[.25,0,0])
  s.box(0,.222,-.569,.127,.125,.13,'354759')
  s.plate(0,.502,-.061,round,.109,.061,'ff9c47')
}
function trunk(s){
  s.box(0,-.131,.069,.207,.366,.21,'72b7e1')
  s.box(0,-.289,.14,.192,.133,.216,'4e91bf')
  s.box(0,-.404,.224,.194,.168,.274,blue)
  s.box(0,-.363,.385,.188,.243,.182,'8acdef')
  s.box(0,-.242,.394,.131,.041,.116,denim)
}
function hedgehog(s){
  // 低く丸い藍色の背。頭上の一列と左右の段で真上からも針の並びを残す。
  s.plate(0,.347,-.018,arc,.386,.058,cream)
  s.plate(0,.542,-.114,arc,.452,.064,'394472')
  s.plate(0,.789,-.121,round,.21,.057,denim)
  s.plate(0,.527,.302,round,.416,.051,ivory)
  s.box(0,.583,.553,.536,.246,.062,ivory)
  s.box(0,.445,.625,.286,.157,.21,cream)
  s.box(0,.474,.728,.165,.132,.126,ink)
  s.box(-.027,.505,.791,.045,.03,.013,snow)
  face(s,.173,.597,.586,'f99681',.086)
  for(const d of both){
    s.cyl(.311*d,.74,.368,.228,.097,cream,front)
    s.box(.311*d,.754,.42,.119,.098,.04,peach)
  }
}
function needles(s){
  for(let i=-2;i<=2;i++){
    const edge=abs(i)
    for(let j=0;j<3;j++){
      const x=i*.186+(j===1?.014:0),y=.208-.057*edge-.078*j,z=.298-.285*j
      const a=-.38-j*.264,b=-.278*i
      const h=.403-(j===2?.064:0)
      s.cone(x,y,z,.323,.02,h,j===1?'6876b9':edge===1?lavender:'59639e',4,[a,0,b])
      // 浅い段数でも正面と上面の両方に先端の色を残す。
      const r=h+.013,v=r*Math.cos(b)
      s.box(x-r*sin(b),y+v*Math.cos(a),z+v*sin(a),.094,.109,.098,j===1?'a7b5ec':'c5c6fd',0,[a,0,b])
    }
  }
  for(const d of both)for(let j=0;j<3;j++)
    s.cone(.391*d,-.07,.195-.275*j,.28,.053,.331,j===1?lavender:denim,4,[-.43,0,-1.13*d])
}
function monkey(s){
  // 大きい丸耳・左右のクリーム色の眉・ねじ付きのスカーフ。
  s.plate(0,.448,-.052,round,.502,.047,caramel)
  s.box(0,.414,.182,.387,.331,.139,cream)
  s.plate(0,.606,.012,round,.128,.052,teal)
  s.box(-.157,.533,.299,.193,.17,.081,mint,0,[0,0,-.57])
  s.box(.123,.553,.29,.124,.1,.064,gold)
  s.plate(0,.975,.112,arc,.592,.057,'9a4927')
  s.plate(0,1.289,.102,round,.105,.056,caramel)
  s.box(-.034,1.358,.101,.191,.167,.157,caramel,0,[0,0,-.47])
  s.box(.091,1.347,.095,.132,.124,.122,'9a4927',0,[0,0,-.883])
  for(const d of both){
    s.cyl(d*.486,1.014,.066,.486,.236,caramel,front)
    s.cyl(d*.505,1.008,.192,.326,.066,'ffac8d',front)
    s.box(d*.536,1.005,.232,.117,.123,.034,'d16a54')
    s.box(d*.163,1.019,.415,.35,.288,.134,cream)
    s.box(d*.165,1.182,.409,.231,.091,.109,cream)
    s.box(d*.337,.487,.023,.161,.358,.198,caramel,0,[-.309,0,d*.295])
    s.box(d*.39,.319,.116,.181,.178,.193,cream)
  }
  s.box(0,.877,.426,.631,.2,.127,cream)
  s.box(0,.83,.48,.436,.18,.124,'ffeac1')
  face(s,.175,1.018,.491,'ff8b71')
  for(const d of both){
    s.box(.047*d,.906,.545,.046,.046,.024,choco)
    s.box(.085*d,.832,.542,.034,.049,.026,choco)
  }
  s.box(0,.804,.546,.154,.034,.029,choco)
}
function curl(s){
  // 1本の尾を巻き上げ、乗っているときにも砲の外にのぞかせる。
  const c='a54c28'
  s.box(.265,0,-.104,.608,.148,.177,c)
  s.box(.628,.069,-.144,.284,.185,.162,caramel)
  s.box(.817,.264,-.161,.152,.415,.158,c)
  s.box(.673,.493,-.149,.41,.144,.171,caramel)
  s.box(.502,.394,-.135,.132,.239,.14,c)
  s.box(.589,.303,-.122,.161,.122,.135,cream)
}
const bodies=[beaver,turtle,dog,bunny,bee,elephant,hedgehog,monkey]
export function companion(s,id){bodies[id](s)}

// 耳の下端や尾の先を体の中心で回さず、各パーツの支点で動かす。
function joints(p,id,t,w,walking,act){
  const wave=sin(t*4.8)
  if(id===0&&act){
    const take=act.reach+.69*act.lift
    p.add('paddle',s=>beaverTail(s,-.27,.272),0,.27,-.272,.21*w,1,
      .14+.103*sin(t*8)+.48*act.lift+.65*act.toss,.14*w)
    for(const i of both)p.add('paw0',s=>paw(s,0),i*(.318-.142*take),
      .431-.074*act.reach+.251*act.lift+.154*act.toss,.273+.242*take,0,.88,-.72*take)
  }
  if(id===2)p.add('wag',tail,0,.42,-.422,.84*sin(t*9),1,.048+.63*(act?.watch||0),w*.34-.69*wave)
  if(id===3)for(const d of both){
    const bend=.269+d*.145+(.057+.054*walking)*sin(5*t+d)
    const flick=(act?.sprint||0)*(.41+.26*sin(t*12+d*.56))
    p.add('bunnyEar',ear,d*.18,1.131,.047,0,1,-.038-.248*walking-.164*w-flick,-d*bend)
  }
  if(id===4)for(const d of both)
    p.add('wing',wing,d*.214,.657,-.067,d*.08,1,-.45,-d*(.999+.345*sin(t*17)+.31*(act?.mark||0)))
  if(id===5)p.add('trunk',trunk,0,.775,.47,.193*wave,1,-.215+.184*wave-1.18*(act?.pull||0),.088*w)
  if(id===6){
    const spread=act?.flare||0
    p.add('needles',needles,0,.593+.017*wave+.14*spread,-.079,0,1+.24*spread,.033*wave+.093*w-.17*spread)
  }
  if(id===7)p.add('curl',curl,.112,.318,-.187,-.12+.102*wave,1,.19*wave+.63*(act?.kick||0),.106*wave+.065*w)
}
function paw(s,id){
  const c=coat[id]
  if(id===5){
    s.box(0,.046,0,.264,.302,.29,'6ba9cc')
    for(const i of both)s.box(.058*i,-.035,.138,.085,.065,.057,ivory)
  }else if(id===3){
    s.box(0,.009,0,.234,.184,.352,snow)
    s.box(0,.015,.174,.159,.089,.037,'ffb9bc')
  }else if(id===2||id===7){
    s.box(0,.036,0,.185,.217,.224,c)
    s.box(0,-.047,.041,.203,.107,.245,id===2?ivory:cream)
  }else if(id===0)s.box(0,.005,0,.192,.183,.243,c)
  else if(id===6)s.box(0,0,0,.171,.155,.201,'d88864')
  else if(id===4)s.box(0,0,0,.095,.158,.104,'47304a')
  else s.ball(0,0,0,.205,.195,.273,c)
}
// 体と足の 鍵・組み立て方は 型ごとに1回だけ作る（毎こま 字と関数を作らない＝kinds.js）
const BODY=kinds('buddy',companion),PAW=kinds('paw',paw),porterBody=s=>beaver(s,true)
export function pal(p,m,x,z,t,walking,cargo,res,act){
  const id=m.id,w=t?sin(t*11+id)*walking:0,fly=id===4
  const rise=fly?.647+.093*sin(t*7):abs(w)*(id===3?.147:.076)
  p.shade(x,z,fly?.508:.747)
  const porter=id===0&&act,kick=act?.kick||0,leap=act?.jump||0
  const lean=porter?.35*act.reach-.19*act.lift-.24*act.toss+(cargo?.093:0):
    id===5?-.23*(act?.pull||0):fly?.27*(act?.mark||0):id===2?.28*leap:0
  const dip=porter?.18*act.reach:id===6?.21*(act?.flare||0):.095*kick
  const bounce=porter?.127*act.lift+.233*act.toss:.08*kick
  const facing=poseAngle(act,m.face)
  p.at(x,.073+(m.hop||0)+rise+bounce,z,facing,1,lean-.21*kick,w*.066,
    1+dip*.34,1-dip,1+dip*.34+.19*leap)
  const body=BODY(id),foot=PAW(id)
  if(porter)p.add('porter',porterBody)
  else p.add(body[0],body[1])
  joints(p,id,t,w,walking,act)
  const pair=id===3||id===7||fly
  for(const i of both)for(const j of both){
    if(pair&&j<0)continue
    const u=id===3?abs(w):w*i*j
    const px=id===7?.212:fly?.17:id===3?.281:.318
    const pz=pair?(fly?-.137:.081):.231*j
    p.add(foot[0],foot[1],px*i,(fly?.285:.115)+max(0,u)*.105+.09*leap,pz+u*.105+.14*j*leap,
      i*.078,1,.034*j-u*.26-j*.61*leap)
  }
  if(id===1)p.add('shellGun',s=>{
    s.box(0,0,0,.532,.369,.537,gold)
    for(const i of both){
      s.box(i*.267,0,0,.055,.231,.243,brass)
      s.box(i*.296,0,0,.051,.122,.128,lemon)
    }
    s.box(0,.193,-.019,.283,.048,.214,lemon)
    s.cyl(0,0,.259,.216,.601,navy,front)
    s.cyl(0,0,.548,.267,.171,'9abbd1',front,.025)
    s.cyl(0,0,.643,.16,.024,ink,front,0,8)
  },0,.818,-.118-.193*kick,.43*sin(t*1.7)*(1-(act?.lock||0)),1,-.22*kick)
  if(porter)freight(p,act,m,cargo,res,x,z,w)
  else if(!id)for(let j=0;j<cargo;j++)p.add('load'+res,s=>s.box(0,0,0,.534,.201,.338,
    res<2?'c7ddec':gold,.063),0,1.075+j*.201,-.311)
}
