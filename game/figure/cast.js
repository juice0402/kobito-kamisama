// 表示の大きさによらず、部位の色・位置・可動域をそろえる。
import {head,coat,foot,flipper} from './blocks.js'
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
export function hero(p,k,x,z,time,sky,id,skin=0,hand){
  const w=sin(time*12)*k.moving, scale=sky?1.45:1.02
  p.shade(x,z,.852*scale)
  // 砲は両翼を開いて跳ねる。罠は腰を落として手を払う。歩行入力は受けたまま。
  const up=hand?.raise||0,down=hand?.land||0,dig=hand?.dig||0
  const jump=hand?.kind==='gun'?up:0,lay=up-jump,move=hand?.kind==='move'?lay:0
  const scoop=dig*(hand?.side||1),got=hand?.pop?dig:0
  const squat=.15*down+.21*lay-.083*jump+.05*dig
  const pitch=(k.lean||0)+.26*lay-.137*jump+.16*down-.09*got
  // k.aim・k.lean：掘る間の向きと前かがみ（harvest.js が入れる・絵だけ）
  p.at(x,.094+abs(w)*.091+(k.hop||0)+jump*.51+.092*lay,z,(k.aim??k.face)+.38*move+.13*scoop,
    scale,pitch,w*.056-.12*lay-.088*scoop,1+squat*.35,1-squat,1+squat*.35)
  p.add('coat',coat)
  // 机では手を振っても首を引き込まない。足元原点の頭を首の高さ .85 で回し、
  // あごの下端を肩ひもの上に保つ。戦場とコレクションは従来の姿勢。
  const breath=sin(3*time)
  const tilt=k.desk?-.034+.012*breath:-.042+.029*breath+.041*lay-.056*got
  const roll=-.027*w+.046*scoop
  const neck=.85,ct=k.desk?Math.cos(tilt):1,st=k.desk?sin(tilt):0
  const rise=k.desk?.084+.005*breath+neck*(1-ct):.012*breath-.028*down
  const fore=k.desk?-neck*st:0
  p.add('head'+skin,s=>head(s,skin),0,rise,fore,0,1,tilt,roll)
  // 装備の高さは原型に焼き、首と同じ支点で回す。歩くたびに帽子を突き抜けない。
  p.add('visor'+id,s=>{
    badge(s,id)
    for(let j=0;j<s.pos.length;j+=3){
      s.pos[j+1]+=1.795
      s.pos[j+2]+=.075
    }
  },0,rise,fore,0,1,tilt,roll)
  if(id===10)p.add('windHat',s=>{
    for(const i of both)s.ring(.126*i,0,0,.114,.033,lemon,front)
    s.cyl(0,-.124,0,.07,.21,gold)
  },0,2.035*ct+rise,2.035*st+fore,time*1.7)
  for(const i of both){
    // 肩はつなぎの上、紺色の胴の内側。手を振るときも歩くときも支点は動かさない。
    const wave=i<0?Number(k.wave||0):k.salute||0
    const lift=.375+1.85*wave+(i>0?(k.cheer||0)*1.23:0)
    const swing=.187*wave+.585*i*w*(1-up)
    const reach=(dig+i*scoop)*.5
    p.add('flipper',flipper,i*.384,.745,.031,0,1,
      swing-.46*jump-(i>0?1.16:.27)*lay-1.23*reach,
      i*(lift+1.64*jump+(i<0?1.09:.133)*lay+.42*down+.38*dig+.75*got))
    p.add('foot',foot,.22*i,.068+max(0,i*w)*.127+.16*jump,.093+i*w*.203+.14*i*jump,0,1,-.26*w*i+.57*i*jump)
  }
}

export {pal,companion} from './buddyToys.js'
