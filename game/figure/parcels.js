// 飛行船のおまけ。台座の縁と模型の主色は同じ。蓋や道具の形を上から見せる。
import {both,ivory,ink,navy,brass,gold,red,mint,aqua,front,TAU} from './shape.js'
import {cargo} from '../itinerary.js'
import {eyes} from './cast.js'
const {max,min,sin,cos,PI}=Math
const white='fffdf1',teal='177685',coral='fc6a50',steel='8da6bd',chrome='cbe4ef'
const tip=(s,x,y,z,w,h,d,c,a)=>s.box(x,y,z,w,h,d,c,0,[0,0,a])
const block=(s,y,h,c,w=.105)=>s.plate(0,y,0,[2,3,4,4,4,4,3,2],h,w,c)

export function parcel(s,id){
  const c=cargo[id][2]
  switch(id){
    case 0: // 二段のノズルと舷窓
      s.cyl(0,.151,0,.469,.242,navy)
      s.cyl(0,.23,0,.564,.101,brass)
      s.cyl(0,.701,0,.578,.847,white)
      s.cyl(0,1.062,0,.627,.128,c)
      s.cone(0,1.108,0,.567,.105,.477,c)
      s.cyl(0,.726,.293,.373,.085,navy,front)
      s.cyl(0,.726,.349,.238,.063,aqua,front)
      s.box(-.04,.778,.389,.073,.07,.02,white)
      for(const d of both){
        tip(s,.352*d,.386,0,.183,.45,.317,c,.36*d)
        s.box(.426*d,.142,0,.155,.188,.258,navy)
      }
      break
    case 1:
      block(s,.373,.544,white,.121);block(s,.678,.153,red)
      block(s,.979,.477,ivory,.094)
      eyes(s,.153,1.017,.374,.095)
      s.cone(0,.934,.374,.172,.048,.286,coral,6,front)
      s.box(.241,.498,.482,.151,.414,.089,red)
      for(const y of [.224,.436])s.box(0,y,.493,.098,.106,.071,navy)
      for(const d of both)tip(s,.491*d,.676,0,.115,.543,.109,brass,-d*.842)
      s.box(0,1.253,0,.884,.11,.826,navy)
      s.box(0,1.437,0,.565,.309,.55,c)
      s.box(0,1.377,0,.591,.062,.583,navy)
      s.box(0,1.651,0,.168,.136,.191,white)
      break
    case 2:
      block(s,.678,1.092,teal)
      block(s,.165,.135,navy,.114)
      block(s,1.135,.348,c,.113)
      block(s,1.326,.074,ivory)
      s.box(0,1.431,0,.361,.159,.351,steel)
      s.box(0,.686,.446,.394,.117,.082,white)
      s.box(0,.682,.454,.119,.415,.078,white)
      for(let j=-1;j<=1;j++)s.box(.147*j,.353,.429,.104,.081,.056,mint)
      for(const d of both)s.box(d*.431,.69,0,.052,.648,.106,mint)
      break
    case 3: // 扇風機の羽根は別の軸
      s.box(0,.092,0,.793,.184,.659,navy)
      s.box(0,.214,0,.68,.079,.515,c)
      s.box(0,.607,-.161,.173,.861,.162,brass)
      s.cyl(0,1.024,-.113,.481,.388,navy,front)
      s.ring(0,1.024,.005,.654,.057,teal,front)
      s.box(0,1.029,.329,.264,.265,.166,ivory)
      break
    case 4:
      s.box(0,.278,0,.973,.318,.458,navy)
      s.box(0,.107,0,.638,.176,.449,navy)
      for(const d of both){
        const x=.376*d
        s.box(x,.708,0,.317,.893,.469,d===1?c:'4086cf')
        s.box(x,1.232,0,.337,.269,.49,chrome)
        s.box(x,1.06,0,.346,.07,.513,ivory)
        s.box(x,.777,.252,.21,.059,.053,white)
        if(d>0)s.box(x,.777,.26,.058,.205,.058,white)
      }
      break
    case 5:
      s.box(0,.163,0,.646,.326,.543,navy)
      s.box(0,.357,0,.683,.177,.571,white)
      s.box(0,.37,.302,.305,.1,.072,brass)
      s.plate(0,.816,0,[3,4,4,4,4,3],.789,.119,c)
      s.box(0,1.203,0,.786,.223,.583,coral)
      tip(s,-.486,.777,.188,.323,.551,.436,red,.43)
      s.box(.127,.815,.367,.591,.135,.076,'9d2f34')
      for(let j=-1;j<=1;j++)s.box(.233*j,1.145,.333,.206,.236,.116,c)
      for(const d of both)tip(s,d*.175,1.314,0,.168,.034,.085,'ffab87',0)
      break
    case 6:
      block(s,.566,.586,c,.139)
      block(s,.874,.155,'ffa8bd',.113)
      s.box(0,.959,.011,.466,.059,.122,ink)
      eyes(s,.24,.719,.532,.092)
      s.box(0,.519,.609,.436,.241,.193,'d7517b')
      for(const d of both){
        s.box(d*.097,.527,.716,.067,.097,.053,ink)
        tip(s,d*.345,.932,.191,.231,.308,.192,'eb739b',-d*.32)
        for(const z of both)s.box(.306*d,.171,.292*z,.187,.236,.21,'bc4873')
      }
      s.ring(.096,.693,-.622,.124,.036,'d24879',front)
      break
    case 7:
      block(s,.123,.225,teal,.091)
      s.box(0,.271,0,.513,.119,.493,c)
      s.box(0,.56,0,.179,.55,.183,brass)
      for(let j=0;j<3;j++)s.box(0,.399+.133*j,0,.283,.067,.282,gold)
      break
    case 8:
      block(s,.491,.668,c,.111)
      block(s,.16,.143,navy,.12)
      block(s,.823,.127,brass,.118)
      tip(s,0,.497,.457,.294,.294,.082,ivory,.785)
      tip(s,0,.497,.51,.145,.145,.059,coral,.785)
      for(let i=-1;i<=1;i++){
        const a=-.295*i,x=.28*i,y=1.17-.119*Math.abs(i)
        tip(s,x,y,0,.184,.744,.179,navy,a)
        tip(s,x+.064*i,y+.098,0,.2,.258,.209,i?coral:mint,a)
        tip(s,x+.087*i,y+.256,0,.211,.079,.213,white,a)
        tip(s,x+.119*i,y+.361,0,.151,.141,.162,gold,a)
      }
      break
    case 9:
      s.box(0,.159,0,.393,.286,.413,ink)
      s.box(0,.41,0,.788,.384,.643,c)
      s.box(0,.634,0,.847,.153,.726,navy)
      for(const d of both){
        s.box(.466*d,.426,0,.182,.128,.173,steel)
        s.box(.578*d,.428,0,.119,.143,.528,teal)
        s.box(.143*d,.397,.323,.143,.151,.067,ivory)
      }
      break
    case 10:
      s.box(0,.412,0,1.329,.414,.715,white)
      s.box(0,.756,0,.852,.454,.729,ivory)
      s.box(.089,.739,0,1.025,.286,.686,aqua)
      s.box(0,.427,0,1.367,.107,.752,c)
      s.box(0,.995,0,.802,.068,.673,white)
      for(const d of both){
        s.box(.42*d,.206,0,.334,.35,.814,ink)
        s.box(.42*d,.206,0,.181,.182,.871,chrome)
        s.box(-.147,.731,.379,d>0?.38:.117,d>0?.119:.377,.053,red)
        s.box(.594,.492,.242*d,.184,.123,.148,gold)
        s.box(.054,.719,.351*d,.109,.338,.064,ivory)
      }
      s.box(.208,1.089,0,.158,.183,.487,red)
      s.box(.208,1.119,0,.166,.07,.489,'ffd3b8')
      break
    case 11:
      s.box(0,.138,0,.756,.194,.538,navy)
      s.box(0,.512,0,.176,.631,.196,brass)
      for(let i=0;i<6;i++){
        const w=.211+.023*i*i
        s.box(-.494+i*.179,.928,0,.207,w,w*.893,i===4?brass:c)
      }
      s.box(.566,.928,0,.135,.935,.85,'ffcf71')
      s.box(.645,.928,0,.034,.741,.659,'8e4222')
      s.box(-.644,.928,0,.167,.264,.241,red)
      for(const d of both){
        s.box(d*.116-.194,1.134,0,.081,.262,.102,chrome)
        s.box(d*.116-.194,1.28,0,.151,.07,.154,red)
      }
      break
  }
}
function blades(s){
  for(let j=0;j<4;j++){
    const a=j*PI/2
    tip(s,.35*sin(a),.35*cos(a),0,.266,.473,.111,j%2?aqua:mint,-a-.331)
  }
}
function winder(s){
  for(const d of both)s.ring(.306*d,0,0,.264,.084,cargo[7][2],front)
  s.box(0,-.171,0,.161,.291,.181,brass)
}
function auger(s){
  for(let j=0;j<5;j++){
    const w=.69-.131*j
    s.box(0,.08+.144*j,0,w,.156,w,j%2?steel:chrome,0,[0,.61*j,0])
  }
}
function glint(s){
  s.lit=true
  s.box(0,0,0,.078,.251,.071,ivory)
  s.box(0,0,0,.173,.065,.083,ivory)
}
function landingPad(s,id){
  const c=cargo[id][2]
  s.plate(0,.131,0,[4,5,6,6,6,6,6,6,5,4],.201,.122,navy)
  s.plate(0,.246,0,[4,5,6,6,6,6,6,6,5,4],.098,.129,c)
  s.plate(0,.309,0,[4,5,5,5,5,5,5,4],.083,.135,ivory)
  for(const d of both){
    s.box(.483*d,.128,.624,.213,.077,.049,aqua)
    s.box(.693*d,.211,0,.174,.143,.159,brass)
  }
}
// 2色の布と吊りひもを一組の型に。着地直前にたたむ。全体図では省略する。
function chute(s){
  for(let j=-3;j<=3;j++){
    const k=Math.abs(j),y=.27-.039*j*j,w=1.226-.062*j*j
    s.box(j*.231,y,0,.232,.193,w,k%2?ivory:teal)
    s.box(j*.231,y-.11,w*.51,.226,.101,.067,coral)
  }
  for(const d of both)tip(s,d*.648,-.959,0,.036,1.738,.044,ivory,-d*.075)
  s.box(0,.411,0,.146,.127,.162,brass)
}
const shelf=cargo.map((_,i)=>s=>landingPad(s,i)),toys=cargo.map((_,i)=>s=>parcel(s,i))
export function stand(p,id,x,y,z,size,active,t,open=0,low=false){
  p.at(x,y,z,0,size)
  p.add('mailStand'+id,shelf[id])
  const turn=low?0:.27*sin(t*1.4),bob=low?0:sin(2.8*t)*.057
  const h=.399+bob
  p.at(x,y+h*size,z,turn,size)
  p.add('mailToy'+id,toys[id])
  if(id===3)p.add('mailFan',blades,0,1.029,.176,0,1,0,low?.14:t*(active?6:2))
  if(id===6)p.add('mailCoin',s=>s.cyl(0,0,0,.36,.099,gold,front),0,1.121+(low?0:.103*sin(t*3)),0,low?0:t*1.77)
  if(id===7)p.add('mailKey',winder,0,1.091,0,low?0:.56*sin(t*1.65))
  if(id===9)p.add('mailDrill',auger,0,.697,0,low?0:t*3)
  if(low)return
  if(open>0)p.add('mailChute',chute,0,2.21,0,0,open,0,sin(t*2)*.042)
  if(active)for(let j=0;j<5;j++){
    const a=t*1.4+TAU*j/5
    p.add('mailGlint',glint,.946*cos(a),.396+.31*sin(a*2),.884*sin(a),0,.78+.21*cos(a*2))
  }
}
