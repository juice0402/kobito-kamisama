// 地上の登場だけ。時計・番号・逃走の切り替わりを読み、当たり判定は動かさない。
import {MOUSE,PIG,BLADE,HELI,VAN,REX,TRAIN,UFO} from '../data/farm.js'
import {TUNE} from '../data/tune.js'
import {ivory} from './shape.js'
const {min,max,PI,sin,cos}=Math
const unit=t=>min(1,max(0,t))
const bump=t=>t>0&&t<1?sin(PI*t):0
const rest={rise:0,squeeze:0,pitch:0,roll:0,reach:0,spin:0,size:1,fold:1}
const steam=b=>b.ball(0,0,0,.45,.38,.45,ivory)
function grass(b){
  for(let i=-1;i<=1;i++)b.ball(i*.16,.19,i*.024,.21,.57,.22,i?'65a944':'b7d954',[0,0,-i*.53],5)
}
function leaf(b){
  b.box(0,0,0,.17,.29,.075,'74b841',.018)
  b.box(0,.16,0,.096,.111,.072,'b9de73')
  b.box(0,-.037,.042,.042,.247,.024,'c9e98d')
}
// 一度だけ沈み、放物線で跳んでから着地。姿勢は描画直後に次の個体へ使い回す。
export function entrances(p){
  let owner,now,previous,next,from,off,muteUntil,remaining,rover
  let hiding
  const pose={...rest}
  function begin(sim,sky,reduced){
    const {s}=sim
    if(s!==owner||s.t<now){
      owner=s;hiding=new WeakMap();next=s.t<.1?1:s.id;muteUntil=-1;now=s.t
    }
    previous=now;now=s.t
    from=next;next=s.id
    off=sky||reduced
    if(off)muteUntil=now
    remaining=off||s.trip.warning?0:s.enemies.length>=12?4:14
    rover=sim.life.scout.next-TUNE.roverGap
  }
  function burst(x,z,age,seed,leaves,count){
    const u=age/(leaves?.43:.23)
    if(!remaining||u<=0||u>=1)return
    const size=(1-u*u)*(leaves?.84:.68)
    p.at(x,.09,z)
    for(let i=0;i<count&&remaining;i++,remaining--){
      const a=seed+i*2.4,d=.22+u*(i%2?.66:.93)
      const y=leaves?.11+4*u*(1-u)*(i%2?.52:.83):.2*u
      p.add(leaves?'springLeaf':'steam',leaves?leaf:steam,d*sin(a),y,d*cos(a),
        a+u*3,size,leaves?u*5:0,a-u*4,1,leaves?1:.7,1)
    }
  }
  function spring(age,duration,height,side,emerge=0){
    const u=duration?unit(age/duration):1,land=age-duration
    const arc=4*u*(1-u),press=bump(land/.128)
    // 最初の一瞬も姿を残す。出たあとまで小さくしたり、地面の下に隠したりしない。
    pose.size=1-emerge*(1-unit(age/.12))**2
    pose.fold=1
    pose.rise=height*arc
    pose.squeeze=.17*press-.088*arc+.19*bump(1+age/.083)-.04*bump((land-.128)/.10)
    pose.pitch=(u-.5)*arc*.82+.12*press
    pose.roll=side*(.15*arc-.075*press)
    pose.reach=arc
    pose.spin=2*PI*u
    return pose
  }
  function troop(e,q,x,z){
    if(q.boss)return rest
    if(off){q.landing=q.arrived=null;return rest}
    // パラシュートは着地だけ。地中の敵には土山を抜ける瞬間がある。
    if(e.air>0||e.dig){
      q.landing=e.dig?'burrow':'parachute'
      return rest
    }
    // 視界に入っただけの兵を新しく出た兵と取り違えない。
    if(q.landing||e.id>=from&&e.id<next){
      q.arrived=now;q.entry=q.landing;q.landing=null
      q.startX=x;q.startZ=z
    }
    if(q.arrived==null||q.arrived<=muteUntil)return rest
    const age=now-q.arrived
    const drop=q.entry==='parachute',mole=q.entry==='burrow'
    const duration=drop?0:mole?.2:q.cap?.34:.265
    if(age>duration+.23||e.tell||e.leap>0||e.freeze&&!mole){
      q.arrived=null
      return rest
    }
    const lift=drop?0:mole?.29:q.cap?.83:e.child?.73:.66
    const landed=age-duration
    if(landed<0)burst(q.startX,q.startZ,age,e.id,false,3)
    else burst(x,z,landed,e.id+1,false,q.cap||drop?5:3)
    const a=spring(age,duration,lift,e.id%2?1:-1,drop?0:.32)
    if(drop)a.fold=unit(age/.23)
    return a
  }
  function wild(c,e,x,z,t){
    const id=c.kind,hidden=e.scout===false&&!e.fleeing&&e.hp===e.max
    let born=e.rover?rover:c.born,scatter=false
    // 初回の草むらは生成時刻より後で開く。ブタは逃げ始めにも小さく跳ねる。
    if(e.scout===false||id===PIG&&c.cycle===1){
      let q=hiding.get(e)
      if(!q){q={};hiding.set(e,q)}
      if(!off&&(hidden||id===PIG&&!e.fleeing)){
        q.wait=now;q.x=x;q.z=z
      }else if(q.wait!=null){
        if(!off&&q.wait===previous&&now-previous<.3)q.go=now
        q.wait=null
      }
      if(hidden){
        p.at(x,.035,z,0,1,0,off?0:.15*sin(3*t))
        p.add('leaves',grass)
        return null
      }
      if(q.go!=null){
        born=q.go;scatter=true
        if(!off&&born>muteUntil&&e.scout===false){
          const age=now-born
          if(age<.22){
            p.at(q.x,.035,q.z,0,1,0,0,1+age*4,1-age/.22,1)
            p.add('leaves',grass)
          }
          burst(q.x,q.z,age,e.slot*2,true,5)
        }
      }else if(e.scout===false)return rest
    }
    if(off||born==null||born<=muteUntil||e.freeze||e.tell)return rest
    const age=now-born
    if(age<0||age>.84)return rest
    const side=e.slot%2?1:-1
    if(id===HELI||id===UFO){
      // 螺旋翼と円盤は上から降り、地面の手前で浮き直す。
      const u=unit(age/.55),fall=(1-u)**2
      pose.size=1-.22*fall;pose.fold=1
      pose.rise=.96*fall-.12*bump((u-.58)/.42)
      pose.pitch=-.19*fall;pose.roll=.18*sin(2*PI*u)*(1-u)
      pose.squeeze=pose.spin=pose.reach=0
      return pose
    }
    const wheels=id===BLADE||id===VAN||id===TRAIN
    const delay=scatter?.045*(e.slot||0):.08
    const duration=wheels?.22:scatter&&id===PIG?.235:id===REX?.42:.315
    const height=wheels?.115:id===PIG?(scatter?.32:.54):id===REX?.59:.46
    const jump=age-delay
    if(jump>=duration+.23)return rest
    if(!scatter&&id===MOUSE&&e.scout)burst(x,z,jump,1,true,4)
    burst(x,z,jump-duration,id,false,id===REX?6:3)
    const alreadyVisible=scatter?id===PIG:born===0
    const a=spring(jump,duration,height,side,alreadyVisible?0:.29)
    if(wheels){a.pitch-=.135*a.reach;a.roll*=.28}
    return a
  }
  return {begin,troop,wild}
}
