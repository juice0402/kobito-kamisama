// 特殊襲撃の模型。画面の文字やマップの記号を増やさず、実際に動く物と危険な床を描く。
import {specials,BEARS,DROP,POWER,DARK,MAGNET,SWEEP,EXPRESS,THIEF,PAINT,BAND,CHEST,DASH} from '../data/surprises.js'
import {both,ink,ivory,red,navy,front} from './shape.js'

const {sin,cos,PI}=Math
const wine='87233f',silver='ced9e4',coral='ff6158'
function canopy(b){
  for(let i=-2;i<=2;i++){
    const h=2.26-.105*i*i,d=1.8-.21*i*i
    b.box(i*.38,h,0,.385,.185,d,i%2?ivory:red)
    for(const a of both)b.box(i*.38,h-.105,a*(d/2-.06),.37,.21,.115,i%2?ivory:wine)
  }
  b.box(0,2.415,0,.24,.135,.24,wine)
  for(const a of both)for(const j of both)
    b.box(a*.534,1.264,j*.276,.042,1.31,.042,ivory,0,[j*.33,0,-a*.41])
}
function cleaner(b){
  // 回転ブラシを交換できる、ブリキの掃除機。
  b.cyl(0,.36,0,2.72,.42,ink)
  b.cyl(0,.675,0,2.58,.38,wine)
  b.cyl(0,.9,0,2.36,.2,red)
  b.cyl(0,1.012,0,1.64,.11,ivory)
  b.cyl(0,1.162,-.29,.98,.26,navy)
  b.cyl(0,1.34,-.29,.74,.14,coral)
  b.box(0,.62,1.216,1.36,.347,.237,ink)
  for(const a of both){
    b.box(a*.34,.663,1.354,.27,.12,.06,ivory,0,[0,0,a*.29])
    b.box(a*1.19,.5,0,.24,.54,1.09,silver)
    for(let j=0;j<3;j++)b.box(a*1.327,.58,(j-1)*.246,.07,.167,.124,navy)
  }
}
function brush(b){
  for(let j=0;j<4;j++)b.box(0,0,0,1.23,.14,.171,j%2?red:ivory,0,[0,j*PI/4,0])
  b.cyl(0,.104,0,.41,.179,wine)
}
function cell(b){
  b.cyl(0,0,0,.325,.66,ink)
  b.cyl(0,.254,0,.335,.186,coral)
  b.cyl(0,.383,0,.169,.08,silver)
  b.box(0,-.063,.167,.201,.054,.05,ivory)
  b.box(0,-.066,.168,.05,.198,.051,ivory)
}
function parcel(b){
  b.box(0,0,0,.72,.53,.48,'29765c')
  b.box(0,.187,0,.79,.189,.53,'5bd8aa')
  b.box(0,0,0,.158,.59,.55,ivory)
  for(const a of both)b.box(a*.13,.34,0,.274,.116,.223,ivory,0,[0,0,a*.56])
}
function sack(b){
  b.ball(0,0,0,.76,.74,.65,'ab5a42')
  b.box(0,.29,0,.49,.154,.52,ink)
  b.box(0,.466,0,.56,.2,.42,'cc7759')
  for(const i of both){
    b.box(i*.135,.55,0,.115,.33,.128,silver)
    b.box(i*.135,.74,0,.19,.11,.195,navy)
  }
}
// 危険域は塗りつぶした面。頂点色に透明度を持たせて地形が読めるようにする。
function patch(b,rect){
  b.alpha=true
  const n=rect?4:20
  for(let j=0;j<n;j++){
    const a=j*2*PI/n+(rect?PI/4:0),r=rect?Math.SQRT2:1
    b.pos.push(sin(a)*r,0,cos(a)*r)
    b.col.push(.86,.02,.064,rect?.46:.36)
    b.norm.push(0,1,0)
    if(j>=2)b.ind.push(0,j-1,j)
  }
}
const disc=b=>patch(b,false),rug=b=>patch(b,true)
export function festival(p,sim,cx,cy,local,t){
  const v=sim.events,id=v.active(),show=sim.s.show
  if(!show.id)return
  const x=show.x-cx,z=show.y-cy
  if(!id){
    if(v.age()>=0||!local(x,z))return
    // 一つの投下地点にまとまった荷物。予告中から地面に影が落ちる。
    p.shade(x,z,1.46)
    p.at(x,Math.min(4.2,-v.age()*.68)+.15,z,t*.52,1.3)
    p.add('dropCrate'+show.id,b=>{
      b.box(0,.5,0,.96,.93,.93,wine)
      b.box(0,.92,0,1.07,.246,1.02,red)
      b.box(0,.53,0,.197,1.04,1.04,ivory)
      b.box(0,.57,0,1.08,.169,1.06,specials[show.id][2])
    })
    if(show.id===DROP)p.add('jumpSilk',canopy)
    return
  }
  if(id===SWEEP){
    const q=v.sweeper(),a=q.x-cx,b=q.y-cy
    if(local(a,b)){
      p.at(a,.067,b,0,q.r);p.add('riskPool',disc)
      p.at(a,.072,b,t*.84);p.add('cleaner',cleaner)
      for(const j of both)p.add('bristles',brush,j*1.08,.14,.91,t*5*j)
    }
  }
  if(id===PAINT)for(const [i,q] of v.puddles().entries()){
    const a=q.x-cx,b=q.y-cy
    if(!local(a,b))continue
    p.at(a,.071+i*.004,b,i*2.4,q.r)
    p.add('riskPool',disc)
    p.add('wetPaint',s=>{
      for(let j=0;j<7;j++){
        const r=.67+.13*sin(j*3)
        s.cyl(sin(j*2.4)*r,.007,cos(j*2.4)*r,.29,.012,j%2?wine:'da4260')
      }
    })
  }
  if(id===EXPRESS)for(const e of sim.s.enemies)if(e.charge?.wait){
    p.at(e.x-cx,.073,e.y-cy,e.charge.angle)
    p.add('riskTrack',rug,0,0,2.65,0,1,0,0,1.42,1,2.65)
  }
}
export function outfit(p,sim,e,t,fold=1){
  if(e.air>0)p.add('jumpSilk',canopy,0,0,0,0,1,0,.082*sin(3*t))
  else if(fold<1){
    // 接地でひもが緩み、傘は背中のほうへ畳む。すでにある型を1つだけ使う。
    const u=fold*fold*(3-2*fold),width=1-u,height=width*width
    p.add('jumpSilk',canopy,0,2.26*(1-height)-1.18*u,-.47*u,
      .32*u,1,0,.082*sin(3*t)*width,width,height,width*(1-.36*u))
  }
  if(e.sack)p.add('swag',sack,0,.81,-.61,.24,1,.13)
  if(!e.event||sim.events.active()!==e.event)return
  const age=sim.events.age()
  if(e.event===POWER)p.add('dryCell',cell,.36,.81,-.48,0,1.1,0,.35)
  if(e.event===DASH)p.add('windKey',b=>{
    b.box(0,0,0,.14,.54,.129,silver)
    for(const i of both)b.cyl(i*.18,.28,0,.326,.123,coral,front)
  },0,1.18,-.26,t*(age%4<1.45?6:1.4))
  if(e.event===BEARS&&!e.cap)p.add('bearHood',b=>{
    for(const i of both)b.ball(i*.25,1.24,.02,.3,.285,.25,wine)
  })
  if(e.event===BAND&&!e.cap)p.add('marchHat',b=>{
    b.cyl(0,1.2,0,.61,.41,wine)
    b.cyl(0,1.334,0,.64,.083,ivory)
    b.box(0,1.554,0,.16,.28,.15,red)
  },0,0,0,0,1,0,.08*sin(7*t))
  if(!e.lead)return
  if(e.event===CHEST&&age<sim.events.prize)p.add('lockBox',parcel,0,1.67,-.25,0,1,0,.1*sin(t*3))
  if(e.event===THIEF&&!e.sack)p.add('emptyBag',sack,0,.7,-.56,.2,.52)
  if(e.event===DARK)p.add('headlights',b=>{
    b.lit=true
    for(const i of both)b.box(i*.2,.8,.373,.134,.114,.14,'ffafa6')
  })
  if(e.event===MAGNET&&!e.cap.broken)for(const j of both)
    p.add('scrapMetal',b=>b.box(0,0,0,.153,.252,.158,silver),j*1.29*sin(t*3),.68,j*1.29*cos(t*3),t*3)
}
