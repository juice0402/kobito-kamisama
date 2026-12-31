// 道の兵、隊長の装備、道を外れた巣の住民。性能と出現順はsim側に任せる。
import {both,front,side,ink,navy,lemon,gold,brass,aqua,red,ivory,oak,gear,mint} from './shape.js'
import {eyes} from './cast.js'
import {toyOf} from '../data/captains.js'
export {wild} from './wildToys.js'
import {TUNE} from '../data/tune.js'
const {sin,cos,PI}=Math
const peach='ffbe84'
export function key(s){
  for(const a of both)s.ring(a*.126,0,0,.113,.039,brass,front,8)
  s.cyl(0,0,0,.11,.193,ivory,front,0,6)
}
export function boot(s){s.ball(0,0,0,.254,.202,.363,ink,null,6)}
export function mitten(s){
  s.cyl(0,-.05,0,.162,.292,red,null,0,7)
  s.ball(0,-.186,0,.19,.207,.198,ink,null,6)
}
export function soldier(s,style){
  const medic=style==='medic',heavy=style==='guard'
  // 兵隊は赤とえんじの仲間。帽子はどの兵も赤系＝ひと目で敵と分かる。
  const c=medic?ivory:heavy?'8f1f3c':red, hat=heavy?'8f1f3c':red
  s.cyl(0,.404,0,.537,.488,c,null,.059,9)
  s.cyl(0,.273,0,.558,.112,ink,null,0,9)
  s.cyl(0,.793,0,.611,.444,peach,null,.089,10)
  eyes(s,.126,.807,.277,.074,false)
  s.cyl(0,1.11,0,.673,.373,hat,null,.048,10)
  s.cyl(0,.952,0,.702,.083,ink,null,0,10)
  s.cyl(0,1.051,.325,.14,.066,ivory,front,0,6)
  s.cyl(0,1.287,0,.696,.06,ink,null,0,10)
  if(medic){
    s.box(0,1.162,.337,.068,.24,.064,ivory,0)
    s.box(0,1.162,.339,.237,.067,.063,ivory,0)
  }else if(heavy)s.cyl(0,.511,.366,.695,.147,'899ab1',front,.03,8)
  else for(const i of both)s.cyl(i*.091,.481,.249,.067,.052,brass,front,0,5)
  s.cyl(0,.496,-.292,.133,.228,oak,front,0,6)
}
export function runner(s,k,hostile=true){
  const c={mouse:'b19274',mole:'754c42',spring:ivory,bomb:ink,dog:'cf743c'}[k]||red
  s.ball(0,.54,0,.752,.711,.79,c)
  // 横・背中から見ても同じ隊と分かる赤い鉢巻き。野生のネズミには巻かない。
  if(hostile&&k!=='bomb'&&k!=='mole')s.plate(0,.736,0,[2,3,3,3,3,2],.082,.124,red)
  if(k==='mouse'){
    for(const a of both){
      s.box(a*.292,.807,.059,.211,.216,.148,'f68d8d')
      s.box(a*.296,.793,.087,.127,.126,.159,'ffbcaa')
      s.box(a*.207,.277,.053,.142,.141,.314,'794145')
    }
    s.box(0,.291,-.35,.078,.074,.319,'ff9680')
    s.box(.086,.295,-.502,.243,.071,.077,'ff9680')
  }
  if(k==='bomb'){
    s.cyl(0,.936,0,.247,.27,navy,null,0,7)
    s.ball(.051,1.116,0,.231,.248,.201,red,null,6)
    s.box(0,.53,.327,.546,.166,.132,red,.036)
  }else{
    for(const a of both){
      if(k!=='mole')s.ball(.266*a,k==='spring'?1.038:k==='dog'?.522:.791,0,.27,
        k==='spring'?.717:k==='dog'?.573:.326,.202,k==='dog'?oak:c,[0,0,-a*.33],7)
    }
    s.ball(0,.451,.35,.363,.244,.232,ivory,null,6)
    s.ball(0,.473,.452,.161,.115,.104,red,null,6)
    if(k==='mole'){
      s.cyl(0,.776,0,.767,.142,red,null,.055,9)
      s.cyl(0,.832,.361,.191,.104,ivory,front,0,7)
    }
  }
  eyes(s,.152,.619,.351,.084,false)
  if(k==='spring')for(let i=0;i<2;i++)s.ring(0,.134+i*.115,0,.191,.047,navy,null,7)
}
export function leader(s,k){
  const c=toyOf[k].color
  if(k===4||k===7){
    soldier(s,'soldier')
    s.ball(0,1.422,0,.212,.451,.231,k===4?aqua:ivory,[.42,0,0])
    for(const a of both){
      s.ball(a*.295,.623,.04,.218,.175,.324,ivory)
      s.ball(a*.096,.702,.291,.249,.115,.096,ivory,[0,0,a*.17])
    }
    return
  }
  if(k===8){
    car(s,c,ivory)
    s.box(0,.832,-.188,.707,.631,.553,navy,.063)
    s.box(0,1.118,-.188,.837,.128,.648,brass,.056)
    s.cyl(0,.578,.398,.566,.439,c,front)
    return
  }
  const animal=k===5||k===11
  s.ball(0,.459,0,.772,.861,.73,c,null,10)
  s.ball(0,.935,0,.84,.704,.781,c,null,10)
  if(animal)for(const a of both)s.ball(.353*a,1.184,0,.337,.387,.211,a===1?ivory:c)
  else s.cyl(0,1.18,0,.818,.195,navy)
  s.ball(0,.907,.217,.705,.439,.416,ivory)
  eyes(s,.166,.961,.398)
  s.ball(0,.836,.433,.128,.084,.08,ink)
  if(k===11)for(let i=0;i<4;i++)s.box(-.073+.052*i,.362+.08*i,.366,.12,.034,.027,oak,0,[0,0,-.34])
  if(k===13){
    s.cyl(0,.429,0,.811,.121,ivory)
    s.ball(0,1.244,0,.692,.423,.671,c)
  }
}
export function tool(s,k,broken=false){
  if(k===4){
    s.cyl(0,0,0,1.142,.203,ink,front,.067,14)
    s.cyl(0,0,.092,1.031,.139,'7eacc8',front,.03,14)
    s.ring(0,0,.155,.45,.043,brass,front,14)
    gear(s,0,0,.182,.317)
  }else if(k===5){
    for(const i of both){
      s.cyl(.106*i,.369,0,.033,.834,ivory,[0,0,-.273*i],0,5)
      s.ball(.303*i,.986+.026*i,.032*i,.619,.853,.604,i<0?red:aqua)
    }
  }else if(k===6){
    s.box(0,.326,0,1.084,.284,.253,red,.083)
    for(const i of both){
      s.box(i*.405,.09,0,.273,.632,.261,red,.052)
      s.box(i*.405,-.279,0,.296,.216,.279,'c6d9e7',.037)
    }
    s.box(0,-.264,-.326,.471,.717,.171,ink,.045)
    if(!broken)s.box(0,-.264,-.377,.412,.674,.316,mint,.054)
    else for(const i of both)s.cyl(0,i*.218-.264,-.416,.146,.079,brass,front,0,7)
  }else if(k===7){
    s.cyl(0,0,0,.804,.36,navy)
    for(const i of both){
      s.cyl(0,.173*i,0,.873,.1,brass,null,0,10)
      s.cyl(i*.197,.359,-.101,.065,.594,oak,[.614,0,.318*i],0,5)
      s.ball(i*.096,.581,.031,.116,.117,.12,ivory)
    }
  }else if(k===8){
    s.cyl(0,0,0,.271,.58,ink)
    s.cyl(0,.261,0,.383,.145,brass)
  }else if(k===9){
    for(const i of both)s.cyl(0,0,.11*i,.584,.154,red,front)
    s.cyl(0,0,0,.211,.471,ivory,front)
  }else if(k===10){
    s.box(0,-.729,0,.858,.493,.808,'853b9a',.078)
    s.box(0,0,0,.966,.132,.885,red,.053)
    s.box(0,0,0,.163,.142,.903,brass,0)
  }else if(k===12){
    s.cyl(0,0,0,.494,.737,aqua)
    s.cyl(0,.417,0,.298,.17,navy)
    s.cyl(.47,0,.46,.158,.982,oak,[0,0,-.176])
    s.ball(.565,.545,.46,.249,.375,.237,'a746e2')
  }
}
export function dress(p,e,t){
  const c=e.cap,k=e.kind
  if(c.broken){
    if(k===5)p.add('ropeEnds',s=>{
      for(const i of both)s.cyl(i*.116,.035,0,.047,.215,ivory,[0,0,-.72*i],0,5)
    },0,1.207,0)
    if(k===6)p.add('emptySlot',s=>tool(s,k,true),0,1.361,0,0,1,.38)
    if(k===7)p.add('brokenDrum',s=>{
      s.cyl(0,0,0,.804,.36,navy)
      s.ring(0,.19,0,.386,.058,brass,null,12)
      s.cyl(0,.18,0,.671,.02,ink)
      for(const i of both)s.cyl(i*.206,.21,0,.077,.22,ivory,[.4,0,.8*i],0,5)
    },0,.429,.468,0,1,.24)
    return
  }
  if(k===11||k===13){
    if(k===11&&c.active)p.add('stitch',s=>{
      s.box(0,0,0,.324,.097,.081,mint)
      s.box(0,0,0,.097,.324,.081,mint)
    },.033,.613+.082*sin(t*8),.433)
    if(k===13&&!c.weak)p.add('seam',s=>s.ring(0,0,0,.431,.027,brass),0,.393,0,0,1+.047*sin(t*5))
    return
  }
  const taut=k===5&&c.calls<TUNE.maxCalls&&!c.weak&&!e.freeze&&c.time<TUNE.telegraph
  const wave=taut?.116*(1-c.time/TUNE.telegraph):c.active?sin(t*17)*.112:0
  const z=k===4?.536:k===7?.46:k===8?.294:k===12?-.442:k===9?.46+1.63*sin(PI*c.active/TUNE.effectTime):0
  const h=[.602,1.23,1.526,.457,1.018,.73,1.197,0,.871][k-4]
  p.add('tool'+k,s=>tool(s,k),k===9?.419:0,h+wave,z,k===9?t*9:0,taut?1+wave:1,k===4&&(c.weak||e.freeze)?1.37:0,k===10&&c.active?.92:0)
}
function car(s,c,hub=lemon){
  s.box(0,.338,0,.811,.416,1.192,c,.089)
  for(const a of both)for(const b of both){
    s.cyl(.416*a,.277,b*.343,.391,.172,ink,side,0,8)
    s.cyl(.503*a,.277,b*.343,.206,.039,hub,side,0,6)
  }
  eyes(s,.156,.382,.592,.094,false)
}
