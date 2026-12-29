// 工房の一団。顔とザックが両方読めるように独立した丸いシルエットにする。
import {both,front,side,TAU,red,ink,navy,mint,gold,brass,oak,aqua,lemon,ivory,gear} from './shape.js'
const {sin,cos,abs,max}=Math
const visor=[lemon,aqua,'ff567d',mint,'ff943b','c3a1fe',red,'6a85ad','d0ffa9','ff8547','e03850']
export function eyes(s,x,y,z,r=.087,glint=true){
  for(const d of both){
    s.ball(x*d,y,z,r,r*1.43,r*.67,'121e32',null,6)
    if(glint)s.ball(x*d-r*.105,y+.265*r,z+r*.31,r*.34,r*.34,r*.26,'ffffff',null,5)
  }
}
export function coat(s){
  s.ball(0,.534,0,.983,1.073,.877,ink,null,12)
  s.ball(0,.496,.144,.912,.899,.731,'198786',null,12)
  s.box(0,.389,.495,.365,.219,.068,'ffd799',.033)
  for(const i of both){
    s.ball(i*.339,.539,.267,.081,.583,.096,'26a696',[.233,0,i*.15])
    s.cyl(i*.304,.659,.446,.1,.068,lemon,front,0,8)
  }
  s.cyl(0,.85,0,.918,.126,'13808a',null,.036,15)
  
  s.box(0,.568,-.479,.817,.754,.353,oak,.113)
  s.box(0,.693,-.606,.834,.33,.144,'d0803f',.062)
  for(const i of both)s.box(i*.266,.553,-.666,.091,.618,.085,'713b29',.028)
  s.cyl(0,.935,-.517,.227,.909,'ffe4a3',side,.033,11)
  for(const i of both)s.cyl(.295*i,.933,-.517,.244,.077,brass,side,0)
  gear(s,0,.583,-.706,.147,lemon)
  s.cyl(0,.583,-.765,.13,.082,brass,front,0,7)
}
export function head(s,skin=0){
  const c=[gold,mint,"ff637b"][skin]||gold
  s.ball(0,1.115,0,1.007,.881,1.011,ink,null,14)
  s.ball(0,1.065,.16,.962,.758,.836,'fffcf0',null,14)
  eyes(s,.189,1.134,.544,.092)
  for(const a of both){
    s.ball(a*.334,1.047,.435,.153,.086,.075,'ff9982',[0,a*.673,0])
    s.ball(a*.204,1.258,.495,.193,.062,.07,ink,[0,a*.46,a*.213])
  }
  s.ball(0,.985,.567,.227,.187,.181,'b6521b')
  s.ball(0,1.04,.589,.26,.119,.191,'ffaa22')
  s.ball(0,1.465,-.009,1.148,.758,1.117,c,null,16)
  s.cyl(0,1.402,0,1.174,.117,brass,null,.02,18)
  s.cyl(0,1.35,.054,1.277,.093,skin?c:lemon,null,.036,20)
  for(let i=0;i<5;i++){
    const a=i*TAU/5
    s.box(.081*sin(a),1.564+.081*cos(a),.544-.024*cos(a),.103,.155,.065,navy,.023,[-.32,0,-a])
  }
}
export const foot=s=>s.ball(0,0,0,.39,.221,.543,'ff9622',null,9)
export const flipper=s=>s.ball(0,0,0,.223,.641,.282,ink,null,9)

export function hero(p,k,x,z,time,sky,id,skin=0){
  const w=sin(time*12)*k.moving, scale=sky?1.45:1.02
  p.shade(x,z,.852*scale)
  p.at(x,.094+abs(w)*.091,z,k.face,scale,0,w*.056)
  p.add('coat',coat)
  const rise=.012*sin(3*time)
  p.add('head'+skin,s=>head(s,skin),0,rise,0,0,1,-.042+.029*sin(time*3),-.027*w)
  p.add('visor'+id,s=>s.ball(0,0,0,.138,.176,.758,visor[id]),0,1.781+rise,0)
  if(id===10)p.add('windHat',s=>{
    for(const i of both)s.ring(.126*i,0,0,.114,.033,lemon,front)
    s.cyl(0,-.124,0,.07,.21,gold)
  },0,2.035+rise,0,time*1.7)
  for(const i of both){
    p.add('flipper',flipper,.473*i,.571,0,0,1,.624*i*w,i*(k.wave&&i<0?2.19+.247*sin(time*4):.349))
    p.add('foot',foot,.22*i,.068+max(0,i*w)*.127,.093+i*w*.203,0,1,-.26*w*i)
  }
}

const fur=['b96532','9aca53','d8954e','fcf8ee',lemon,'97bdcd','ac6c4c','ba6c2f']
export function companion(s,id){
  const c=fur[id]
  if(id===1){
    s.ball(0,.385,-.064,.956,.702,1.034,'296854',null,10)
    s.ball(0,.31,-.065,1.012,.214,1.103,'ffd068',null,10)
    s.ball(0,.321,.486,.528,.446,.521,c)
    eyes(s,.132,.35,.703,.064)
    for(const i of both){
      s.cyl(.432*i,.441,-.066,.356,.13,gold,side,0,8)
      s.cyl(.506*i,.444,-.067,.205,.04,ink,side,0,6)
    }
    return
  }
  s.ball(0,.456,-.037,.827,.773,.887,c,null,9)
  s.ball(0,.417,.107,.696,.67,.788,'ffe0a4')
  s.ball(0,.753,.184,.859,.72,.737,c,null,10)
  s.ball(0,.651,.443,.57,.352,.334,ivory)
  eyes(s,.184,.792,.511,.076)
  for(const i of both){
    const h=[.22,.25,.481,.559,.219,.694,.194,.376][id]
    s.ball(.339*i,id===3?1.233:id===2?.72:.945,.098,id===5?.504:.235,h,.221,id===2?oak:c,[0,0,i*.391])
    if(id===4)s.ball(i*.339,.732,-.326,.462,.115,.692,'cef9ff',[.1,0,i*.39])
    if(id===6)for(let j=0;j<4;j++)s.cone(i*.231,.56,-j*.166,.312,.025,.505,oak,6,[-.65,0,-i*.39])
  }
  if(id===5)s.ball(0,.52,.623,.163,.49,.184,c,[-.364,0,0])
  else s.ball(0,.697,.601,.188,.121,.108,ink)
  if(!id){
    s.ball(0,.233,-.575,.398,.171,.907,'6d3927',[-.149,0,0])
    s.box(0,.58,.613,.139,.135,.041,'fffdf0',.018)
    s.box(0,.722,-.321,.739,.458,.533,oak,.08)
    s.box(0,.944,-.322,.817,.121,.593,'f6bd64',.042)
    for(const i of both)s.box(i*.209,.71,-.573,.089,.452,.083,gold,0)
  }
  if(id===7)s.ring(0,.505,-.458,.276,.056,oak,front)
  if(id===4)s.cyl(0,.471,-.141,.764,.191,ink)
}
export function pal(p,m,x,z,t,walking,cargo,res){
  const id=m.id,w=sin(t*11+id)*walking
  p.shade(x,z,.747)
  p.at(x,.073+abs(w)*.076+(id===4?.66+.117*sin(t*7):0),z,m.face,1,0,w*.069)
  p.add('buddy'+id,s=>companion(s,id))
  for(const i of both){
    for(const j of both)p.add('paw'+id,s=>s.ball(0,0,0,.205,.195,.273,fur[id],null,6),
      .321*i,.106+max(0,w*i*j)*.132,.231*j+w*i*j*.144)
  }
  if(id===1)p.add('shellGun',s=>{
    s.box(0,0,0,.532,.369,.537,gold,.101)
    s.cyl(0,0,.259,.216,.601,navy,front)
    s.cyl(0,0,.548,.267,.171,'9abbd1',front,.025)
    s.cyl(0,0,.643,.16,.024,ink,front,0,8)
  },0,.818,-.118,.43*sin(t*1.7))
  if(!id)for(let j=0;j<cargo;j++)p.add('load'+res,s=>s.box(0,0,0,.534,.201,.338,
    res<2?'c7ddec':gold,.063),0,1.075+j*.191,-.311)
}
