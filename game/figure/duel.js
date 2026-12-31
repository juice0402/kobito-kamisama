// 予告の座標と残り時間から両端末で組み立てる。模型も影も本体と共用する。
import {royalId} from '../royals.js'
import {flight} from '../royalMoves.js'
import {makeRoyal} from './regents.js'
import {winding} from '../formations.js'
import {TUNE} from '../data/tune.js'
import {mint,red,ink,ivory,aqua,both} from './shape.js'

const {sin,cos,hypot,atan2,min,max,PI}=Math
const beam=(s,c)=>{s.lit=true;s.box(0,0,0,.059,.061,1,c)}
const spark=s=>{s.lit=true;s.box(0,0,0,.173,.173,.173,'ff7957')}
const rail=b=>{
  b.box(0,0,0,1.27,.069,.16,'a24e45')
  for(const i of both)b.box(.396*i,.06,0,.092,.058,.913,'e48e83')
}
const car=b=>{
  b.box(0,.28,0,1.11,.52,1.27,red,.099)
  b.box(0,.58,-.14,.76,.27,.69,ink)
  b.box(0,.32,.645,.94,.182,.05,ivory)
  for(const i of both)b.box(.58*i,.16,0,.14,.31,1.18,ink)
}
const icicle=b=>{
  b.box(0,.27,0,.38,.59,.39,aqua,.037)
  b.cone(0,.77,0,.53,.03,.519,ivory,4)
}
function draw(p,kings,i,sky,t,phase,gait,action,move,f){
  const slot=i*2+Number(sky),model=kings[slot]??=makeRoyal(i,sky)
  model.pose(t,phase,gait,action,0,move,f)
  p.watch(sky?'map':'boss')
  p.rig('royal'+slot,model)
  p.watch()
  return model
}
export function fight(p,kings,sim,e,q,showtime,sky,sz,dt,t,quiet){
  const a=sim.s.trip,w=a.warning,id=royalId(sim.regions[e.r-sim.enemyRoad])
  if(a.impact?.id!==q.impact){q.slam=.645;q.impact=a.impact?.id}
  if(e.freeze)q.slam=0
  const action=w?.644*(1-w.left/w.duration):q.slam
  const model=draw(p,kings,id,sky,t,q.phase,e.freeze?0:1,action||0,w?.move,quiet?0:flight(w))
  if(q.slam>0&&(q.slam+=dt)>1.21)q.slam=0
  showtime.armor(e,q,id*2+Number(sky),model,sz,dt)
}
// 地上の敵だけ、無傷のうちから赤い残量とえんじの枠を見せる。
// 既存の模型と同じ深度で遮られる。枠と中身は全員で2回、合計4三角形/体。
const mapBar=s=>{s.lit=true;s.box(0,0,0,.73,.064,.066,'ff5358',0)}
function strip(height,color){
  const x=.5,y=height/2
  return s=>{
    s.lit=true
    s.quad([-x,-y,0],[x,-y,0],[x,y,0],[-x,y,0],color,[0,0,1])
  }
}
const frame=strip(.15,'370e29'),fill=strip(.086,'ff334a')
// 通常兵は帽子・耳、中隊長は背負った道具や風船の最上部をよける。
const clearance={2:5.51,4:2.31,5:3.16,6:2.53,7:2.29,8:2.25,9:2.11,10:2.38,11:2.12,12:2.28,13:2.15}
const ears={spring:1.97,mouse:1.66,dog:1.57,mole:1.59,bomb:1.7}
export function health(p,x,y,z,size,ratio,sky,kind,style,patrol=false){
  if(!Number.isFinite(ratio)||ratio<=0)return
  const boss=kind===2
  if(sky){
    if(ratio>=1)return
    p.at(x,y+size*(boss?4.442:1.862),z,innerWidth>innerHeight?PI/2:0,boss?(patrol?3.5:2.3):1)
    p.add('hp',mapBar,0,0,0,0,1,0,0,max(.01,ratio),1,1)
    return
  }
  const width=boss?1.89:kind?.98:size<.7?.47:.65
  const h=clearance[kind]||ears[style]||1.93
  const span=width-.068,remaining=span*min(1,ratio)
  p.healthPlane(x,y+size*h,z,width,kind?1:2)
  p.add('hostileRail',frame)
  p.add('hostileLife',fill,(remaining-span)/2/width,0,.015,0,1,0,0,remaining/width,1,1)
}

export function field(p,kings,sim,m,sky,local,t,quiet){
  const {s}=sim,a=s.trip,w=a.warning,{cx,cy}=m
  const seen=[]
  const boss=s.enemies.find(e=>e.kind===2)
  if(!sim.coop.drill)for(let i=0;i<4;i++){
    if(sim.trip.cleared(i)||boss&&(!boss.duel||boss.r-sim.enemyRoad===i))continue
    const v=sim.posts.look(i),x=v.x-cx,z=v.y-cy,notice=a.arena===i
    if(!local(x,z))continue
    const scale=(sky?1.55:1)*.696
    p.shade(x,z,2*scale)
    p.at(x,.066,z,v.face,scale,notice&&!quiet?-.12:0)
    draw(p,kings,royalId(sim.regions[i]),sky,t,s.t*(3+v.pace)+i,notice?0:1,notice?.25:0,0,0)
    seen.push(i)
    const lost=sim.posts.damage(i)
    health(p,x,.066,z,scale,1-lost/TUNE.bossHp[s.cores],sky,2,null,true)
  }
  if(w?.move&&local(w.x-cx,w.y-cy)){
    const f=flight(w),stretch=1-w.left/w.duration
    if(w.move===4||w.move===8){
      const pair=w.move===8
      const d=pair?7.36:hypot(w.to.x-w.from.x,w.to.y-w.from.y)
      p.at((pair?w.x:(w.x+w.from.x)/2)-cx,.072,(pair?w.y:(w.y+w.from.y)/2)-cy,w.ang)
      for(const side of pair?both:[0]){
        for(let j=0;j<=Math.floor(d/.92);j++)p.add('rails',rail,side*1.85,0,j*.92-d/2)
        if(pair&&f>0)p.add('tender',car,side*1.85,.071,d*(f-.5))
      }
    }
    if(w.move===6){
      p.at(w.x-cx,.057,w.y-cy,w.ang)
      for(let i=-3;i<=3;i++)p.add('icicle',icicle,i*1.39,0,0,i,.85,0,0,1,.16+stretch*.28+f*1.64,1)
    }
  }
  if(sky)return seen
  for(const e of s.enemies){
    const o=e.patient
    if(!o||o.hp<=0||!local(e.x-cx,e.y-cy))continue
    const dx=o.x-e.x,dy=o.y-e.y,d=hypot(dx,dy)
    p.at(e.x-cx,.91,e.y-cy,atan2(dx,dy))
    p.add('sewingThread',b=>beam(b,mint),0,0,d/2,0,1,0,0,1,1,d)
    p.add('stitchBead',b=>b.box(0,0,0,.19,.19,.19,ivory),0,0,d*(quiet?.5:t*2%1))
  }
  return seen
}
// 装置の動く部分。地上端末だけが知る随伴兵は上空では呼び出さない。
export function actionParts(p,e,t){
  const c=e.cap
  if(!c){
    if(e.brace||e.guard)p.add('braced',b=>{
      b.box(0,0,0,.798,.683,.119,'6e82a9',.071)
      b.box(0,.207,.074,.739,.052,.092,ivory)
      b.box(0,.024,.079,.18,.18,.093,ink)
    },0,.547,.405,0,e.guard?.63:1,-.13)
    if(e.style==='bomb'&&e.tell)p.add('litWick',spark,0,1.22+.29*e.tell.left,-.092,t,1.55-e.tell.left*.69)
    return
  }
  if(c.broken||c.weak||e.freeze)return
  const k=e.kind,f=c.active/TUNE.effectTime,u=winding(e)?1-c.time/TUNE.telegraph:0
  if(!f&&!u)return
  const beat=sin(16*t),rise=max(0,sin(PI*f))
  if(k===4||k===6)for(const i of both)p.add('magnetBit',b=>b.box(0,0,0,.135,.115,.23,red),
    i*(.36+.26*u),k===4?.85:1.68,k===4?.65:.4+rise*.49,0,1,.38)
  if(k===5)p.add('payload',b=>{
    b.ball(0,0,0,.43,.43,.43,ink,null,7)
    b.box(0,.22,0,.097,.18,.091,red)
  },.58,.419-u*.28,.36,0,1+u*.24)
  if(k===7)for(const i of both)p.add('mallet',b=>{
    b.box(0,0,0,.053,.52,.053,ivory)
    b.box(0,.24,0,.136,.143,.14,red)
  },i*.265,.914,.407,0,1,(f?beat*i*.76:u)-.38,-i*.35)
  if(k===8)for(let j=0;j<3;j++){
    const v=(t*1.56+j/3)%1
    p.add('puff',b=>b.box(0,0,0,.31,.31,.31,ivory,.051),0,1.47+v*.94,.21-v*.67,v,.9-v*.71)
  }
  if(k===9)p.add('cord',b=>beam(b,ivory),.419,.724,.266+.815*rise,0,1,0,0,1,1,.4+1.63*rise)
  if(k===10||k===11)p.add('needle',b=>b.box(0,0,0,.075,.74,.071,mint),.37,1.034+.39*u,.26,0,1,-.27,.33+.41*beat)
  if(k===12)for(const i of both)p.add('inkDrop',b=>b.ball(0,0,0,.31,.341,.31,'6743c1',null,6),
    i*(.45+rise*.78),.69+.33*u,-.51)
}
