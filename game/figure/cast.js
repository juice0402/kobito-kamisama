// 表示の大きさによらず、部位の色・位置・可動域をそろえる。
import {head,coat,foot,flipper,beaver,turtle} from './blocks.js'
import {TAU,both,front,red,ink,navy,mint,gold,brass,oak,aqua,lemon,ivory,gear} from './shape.js'
const {sin,abs,max}=Math
const visor=[lemon,aqua,'ff567d',mint,'ff943b','c3a1fe',red,'6a85ad','d0ffa9','ff8547','e03850']
export function eyes(s,x,y,z,r=.087,glint=true){
  for(const d of both){
    s.box(x*d,y,z+.013,r,r*1.43,r*1.18,'121e32')
    if(glint)s.box(x*d-r*.105,y+.265*r,z+.013+r*.6,r*.37,r*.37,r*.26,'ffffff')
  }
}
// 編成した役を後ろや上からでも判別できるヘルメットの付属品。
function badge(s,id){
  const c=visor[id]||lemon
  s.box(0,0,0,.141,.115,.76,c)
  if(id===1)for(const i of both){
    for(let j=0;j<3;j++)s.box((.504+j*.064)*i,-.201+j*.053,-.048-j*.101,.123,.103,.241,j===0?c:ivory)
  }
  if(id===2){
    s.box(0,-.148,.476,.324,.238,.212,brass)
    s.cyl(0,-.126,.59,.214,.092,'fff8c1',front)
    s.box(0,-.113,.641,.132,.114,.015,'ffffff')
  }
  if(id===3||id===8){
    for(const i of both){
      s.box(i*.198,-.171,.454,.347,.209,.144,id===3?oak:navy)
      s.box(i*.204,-.168,.521,.273,.157,.093,id===3?aqua:mint)
      s.box(i*.201-.044,-.128,.573,.083,.05,.024,ivory)
    }
    if(id===8){
      s.box(-.293,.032,-.131,.044,.373,.044,navy)
      s.box(-.293,.216,-.131,.117,.117,.117,red)
    }
  }
  if(id===4){
    s.box(0,-.239,.529,.314,.315,.104,brass)
    s.box(0,-.226,.572,.263,.26,.072,lemon)
    s.box(0,-.226,.616,.113,.113,.031,brass)
  }
  if(id===5)for(const i of both){
    s.box(i*.31,0,-.151,.218,.344,.171,navy,0,[0,0,-i*.24])
    s.box(i*.307,.031,-.062,.117,.189,.036,c,0,[0,0,-i*.24])
  }
  if(id===6||id===7){
    s.cyl(0,-.332,0,1.167,.144,id===7?ink:red)
    if(id===6)for(const i of both){
      s.box(.58*i,-.449,-.037,.171,.395,.291,navy)
      s.box(.661*i,-.445,-.037,.081,.282,.212,red)
    }
    if(id===7)for(const i of both)s.box(i*.236,-.337,-.706,.614,.112,.139,ink,0,[0,i*.6,.22*i])
  }
  if(id===9)for(const i of both){
    s.cyl(i*.181,-.044,.255,.304,.501,navy,front)
    s.cyl(i*.181,-.044,.504,.245,.048,aqua,front)
    s.box(i*.181-.036,-.008,.536,.095,.086,.032,ivory)
  }
}
// 自分の足元にはいつも白い輪。どのスキンでも、敵にかこまれても、自分の場所が分かる（戦場だけ）。
const selfRing=s=>{s.lit=true;s.ring(0,0,0,.7,.075,'ffffff',null,20);s.ring(0,-.012,0,.79,.03,'17304f',null,20)}
// 足が遅い間（ice＝のこり秒）は字を出さず、輪で知らせる：回るのをやめて少ししずみ、むらさきの粒になる。
// もどるまでの間を、白い粒が手前から時計まわりにうめていく。うまり切ったら、ぽんと白い輪にもどる。
export const RING_PIPS=12
// 体にかくれないように、粒の輪はふだんの輪よりひとまわり外に置く。
const selfRim=s=>{s.lit=true;s.ring(0,-.012,0,.97,.03,'17304f',null,20);s.ring(0,-.012,0,.73,.03,'17304f',null,20)}
const pip=color=>s=>{s.lit=true;s.box(0,0,.85,.31,.15,.18,color)}
const pipOn=pip('ffffff'),pipOff=pip('8d7be0')
const slow={total:0,last:0,hit:-9,back:-9}
const fade=(time,from,span)=>{const d=time-from;return d>=0&&d<span?1-d/span:0}
export function footRing(p,x,z,time,sky,ice=0){
  const size=sky?1.5:1.04
  if(ice>slow.last+.05){slow.total=ice;slow.hit=time}
  if(slow.last>0&&ice<=0)slow.back=time
  slow.last=ice
  if(ice<=0){
    const pop=fade(time,slow.back,.28)
    p.at(x,.064,z,time*.9,size*(1+.04*sin(4*time)+.16*pop*pop))
    p.add('selfRing',selfRing)
    return
  }
  const done=Math.min(1,Math.max(0,1-ice/Math.max(slow.total,ice)))*RING_PIPS
  const full=Math.floor(done+1e-6),part=done-full
  p.at(x,.064,z,0,size*(1+.2*fade(time,slow.hit,.22)))
  p.add('selfRim',selfRim)
  for(let i=0;i<RING_PIPS;i++){
    const a=-i*TAU/RING_PIPS
    if(i<full)p.add('selfPipOn',pipOn,0,0,0,a)
    else if(i===full&&part>.2)p.add('selfPipOn',pipOn,0,0,0,a,.55+.45*part)
    else p.add('selfPipOff',pipOff,0,0,0,a,.84)
  }
}
export function hero(p,k,x,z,time,sky,id,skin=0){
  const w=sin(time*12)*k.moving, scale=sky?1.45:1.02
  p.shade(x,z,.852*scale)
  // k.aim・k.lean：掘る間の向きと前かがみ（harvest.js が入れる・絵だけ）
  p.at(x,.094+abs(w)*.091+(k.hop||0),z,k.aim??k.face,scale,k.lean||0,w*.056)
  p.add('coat',coat)
  const tidy=k.tidy||0,rise=.012*sin(3*time)-.031*tidy
  const tilt=-.042+.029*sin(time*3)+.076*tidy,roll=-.027*w-.123*tidy
  p.add('head'+skin,s=>head(s,skin),0,rise,0,0,1,tilt,roll)
  // 装備の高さは原型に焼き、首と同じ支点で回す。歩くたびに帽子を突き抜けない。
  p.add('visor'+id,s=>{
    badge(s,id)
    for(let j=0;j<s.pos.length;j+=3){
      s.pos[j+1]+=1.795
      s.pos[j+2]+=.075
    }
  },0,rise,0,0,1,tilt,roll)
  if(id===10)p.add('windHat',s=>{
    for(const i of both)s.ring(.126*i,0,0,.114,.033,lemon,front)
    s.cyl(0,-.124,0,.07,.21,gold)
  },0,2.035+rise,0,time*1.7)
  for(const i of both){
    // 肩はつなぎの上、紺色の胴の内側。手を振るときも歩くときも支点は動かさない。
    const wave=i<0?Number(k.wave||0):0
    const lift=.375+(i>0?2.454*tidy+(k.cheer||0)*1.23:wave*(1.93+.198*sin(time*7)))
    p.add('flipper',flipper,i*.384,.745,.031,0,1,.187*wave+.585*i*w-(i>0?.49*tidy:0),i*lift)
    p.add('foot',foot,.22*i,.068+max(0,i*w)*.127,.093+i*w*.203,0,1,-.26*w*i)
  }
}

const fur=['b96532','9aca53','d8954e','fcf8ee',lemon,'97bdcd','ac6c4c','ba6c2f']
export function companion(s,id){
  const c=fur[id]
  if(!id)return beaver(s)
  if(id===1)return turtle(s)
  s.ball(0,.456,-.037,.827,.773,.887,c,null,9)
  s.ball(0,.422,.115,.678,.67,.788,'ffe0a4')
  s.ball(0,.753,.192,.859,.72,.737,c,null,10)
  s.ball(0,.651,.443,.58,.352,.334,ivory)
  eyes(s,.184,.792,.511,.076)
  for(const i of both){
    const h=[.22,.25,.481,.559,.219,.694,.194,.376][id]
    s.ball(.339*i,id===3?1.233:id===2?.72:.945,.098,id===5?.504:.235,h,.221,id===2?oak:c,[0,0,i*.391])
    if(id===4)s.ball(i*.339,.732,-.326,.462,.115,.692,'cef9ff',[.1,0,i*.39])
    if(id===6)for(let j=0;j<4;j++)s.cone(i*.231,.56,-j*.166,.312,.025,.505,oak,6,[-.65,0,-i*.39])
  }
  if(id===2){
    s.box(0,.432,0,.787,.126,.727,red)
    s.box(0,.403,.521,.122,.129,.085,lemon)
    s.box(0,.491,-.47,.138,.498,.15,c,0,[-.64,0,0])
  }
  if(id===3||id===7)for(const i of both){
    s.box(.343*i,id===3?1.252:.958,.216,.119,id===3?.361:.195,.067,'ffb39a',0,[0,0,i*.391])
  }
  if(id===4)for(const i of both){
    s.box(i*.136,1.119,.221,.043,.231,.041,ink)
    s.box(i*.136,1.231,.221,.099,.099,.101,navy)
    s.box(i*.349,.545,0,.134,.141,.56,navy)
  }
  if(id===5)s.ball(0,.52,.623,.163,.49,.184,c,[-.364,0,0])
  else s.ball(0,.697,.601,.188,.121,.108,ink)
  if(id===6)for(let i=-1;i<=1;i++)s.box(i*.173,1.066,-.123,.146,.366,.161,'6b3c28',0,[-.611,0,-i*.407])
  if(id===7)s.ring(0,.505,-.458,.276,.056,oak,front)
  if(id===4)s.cyl(0,.471,-.141,.764,.191,ink)
}
export function pal(p,m,x,z,t,walking,cargo,res){
  const id=m.id,w=sin(t*11+id)*walking
  p.shade(x,z,.747)
  p.at(x,.073+(m.hop||0)+abs(w)*.076+(id===4?.66+.117*sin(t*7):0),z,m.face,1,0,w*.069)
  p.add('buddy'+id,s=>companion(s,id))
  for(const i of both){
    for(const j of both)p.add('paw'+id,s=>s.ball(0,0,0,.205,.195,.273,fur[id],null,6),
      .321*i,.106+max(0,w*i*j)*.132,.231*j+w*i*j*.144,i*.078,1,j*.043)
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
  },0,.818,-.118,.43*sin(t*1.7))
  if(!id)for(let j=0;j<cargo;j++)p.add('load'+res,s=>s.box(0,0,0,.534,.201,.338,
    res<2?'c7ddec':gold,.063),0,1.075+j*.201,-.311)
}
