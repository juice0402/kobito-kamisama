// 画面だけの短い動き。補間中の通信相手でも、連携は既存の link、撃破は攻略済み地域で判定。
import {T} from '../../engine/core.js'
import {TUNE} from '../data/tune.js'
import {gold,navy,red,lemon,both} from './shape.js'
const {min,max,sin,cos,PI}=Math
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
const clamp=x=>min(1,max(0,x))
const tile=(s,c)=>s.box(0,0,0,.262,.169,.21,c)
const dust=s=>s.box(0,0,0,.264,.171,.21,'ffe1a5')
function vent(s){
  s.box(0,0,0,.353,.531,.547,navy)
  s.box(0,.225,0,.412,.156,.598,red)
  for(const d of both)s.box(0,.317,d*.128,.302,.079,.094,lemon)
  s.box(0,-.033,.279,.212,.132,.071,gold)
}

// 目の前で開く箱の近くから出た個体だけ。視点の切替では出現を繰り返さない。
export function entrance(sim,elapsed){
  const s=sim.s,w=sim.waves[s.wave-1]
  if(!w?.boss||w.area!==s.cores||s.left>=0||s.phase||s.enemies.some(e=>e.kind===2))return false
  // 操作側は実際の残り、俯瞰の受信側では既知の隊の間隔から直前の短い揺れを描く。
  if(s.queue)return s.queue<=2&&s.gap+(s.queue-1)*w.gap<=1.22
  const delay=(w.units.length-1)*w.gap+(w.split?TUNE.reserveGap-w.gap:0)
  return elapsed>=delay-1.22&&elapsed<=delay+.8
}

export function celebration(p){
  let saved=null,lastId=-1,age=2,linked=-1,linkTime=2,landing=null,frame=-1
  const joint=new T.Group()
  function reset(){
    saved=null;landing=null;lastId=linked=frame=-1;age=linkTime=2
  }
  function start(sim,dt,sky,map){
    const {s}=sim, boss=s.enemies.find(e=>e.kind===2)
    if(frame!==sky){saved=landing=null;frame=sky}
    if(!reduced?.matches){
      for(const o of s.ev)if(o.k==='link'&&sim.coop.mode>1){linked=s.relay.target;linkTime=0}
      if(boss&&lastId!==boss.id){
        const start=map.roads[boss.r].pts.length-1
        age=boss.p>start-.65?0:2
        lastId=boss.id
      }
      if(boss&&age<.36&&age+dt>=.36)landing={x:boss.x-map.cx,z:boss.y-map.cy}
    }else{linkTime=age=2;landing=saved=null}
    linkTime+=dt;age+=dt
  }
  function lift(e){
    if(e.kind===2&&age<.36)return 1.36*sin(PI*age/.36)
    return 0
  }
  function hit(e){
    if(e.kind===2&&age>=.36&&age<.535)return .19*sin(PI*(age-.36)/.175)
    if(e.id===linked&&linkTime>.08&&linkTime<.27)return .193*sin(PI*(linkTime-.08)/.19)
    return 0
  }
  function armor(e,q,slot,model,size,dt){
    q.model=model;q.slot=slot;q.size=size;q.road=e.r
    const hot=e.hp<=e.max*TUNE.bossRage
    q.rage=reduced?.matches?Number(hot):hot?min(1,(q.rage||0)+dt*6):0
    if(!hot)return
    const k=max(.001,q.rage)
    for(const i of both){
      p.add('royalVent',vent,i*(1.02+.327*k),2.29+.286*k,-.332,0,k,0,-i*.395*k)
      if(!reduced?.matches){
        const u=(age*2+.25*i+1)%1
        p.add('hotPuff',s=>tile(s,'ff963b'),i*(1.43+.431*u),2.93+u*.77,-.332,0,.86*sin(PI*u),u*2,i*u)
      }
    }
  }
  // 最後の姿勢を1回だけ控える。既存の部品の型を使い、次のボスの骨格を書き換えない。
  function dismantle(q){
    if(!q.model||reduced?.matches)return
    const parts=q.model.parts.map(part=>({origin:part.matrix.clone(),matrix:part.matrix.clone()}))
    saved={...q,parts,time:0}
  }
  function finish(dt,sky){
    if(landing&&age<.88){
      const k=clamp((age-.36)/.52)
      for(let j=0;j<14;j++){
        const a=j*2.4,r=(.79+1.377*k)*(sky?1.52:1)
        p.at(landing.x+r*sin(a),.125+sin(PI*k)*(.29+.068*(j%4)),landing.z+r*cos(a),a,(1-k)*(sky?2.24:1.62))
        p.add('earth',dust)
      }
    }
    if(!saved)return
    const q=saved,u=clamp(q.time/.67)
    q.time+=dt
    if(u>=1){saved=null;return}
    for(const [i,o] of q.parts.entries()){
      const m=o.origin.elements,a=i*2.4,step=u*(1.14+.27*(i%5))
      joint.position.set(m[12]+step*cos(a),max(.21,m[13]+(2.79+i%4)*u-10.3*u*u),m[14]+step*sin(a))
      joint.rotation.set(a*u*.34,0,(i%2?1:-1)*u*4.2)
      joint.scale.setScalar(1-u*u*.97)
      joint.updateMatrix()
      o.matrix.copy(o.origin).setPosition(0,0,0).premultiply(joint.matrix)
    }
    p.at(q.x,.087,q.z,q.angle,q.size)
    p.rig('royal'+q.slot,q)
  }
  return {start,lift,hit,armor,dismantle,finish,reset}
}
