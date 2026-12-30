// 海から切れ込む水路、寄り道できる木橋、四隅の箱につながった床扉。
import {both,navy,ink,ivory} from './shape.js'
import {ground} from './voxel.js'

export function bridges(m,chunk){
  for(const p of m.coves||[]){
    const s=chunk(p.x,p.y),x=p.x-m.cx,z=p.y-m.cy
    const put=(a,b,c,w,h,d,tint)=>{s.at(x+a,b,z+c,tint);ground(s,w,h,d)}
    for(let i=-5;i<=5;i++){
      put(0,.037,i*.404,2.95,.109,.382,i%2?'c58348':'d99753')
      for(const side of both)put(side*1.161,.106,i*.404,.102,.035,.09,'754e35')
    }
    for(const a of both){
      put(a*1.37,.169,0,.19,.158,4.58,'804437')
      for(const b of both){
        put(a*1.36,.424,b*1.974,.321,.768,.358,'713d36')
        put(a*1.36,.84,b*1.974,.417,.166,.445,'b84438')
        put(a*1.36,.971,b*1.974,.238,.099,.223,ivory)
      }
      for(const j of [-1,1]){
        // 水面の途中まで横木が突き出す。
        put(a*1.647,-.168,j*.986,.34,.283,.28,'84583e')
      }
    }
  }
}
function frame(s){
  s.box(0,.012,0,2.64,.091,2.131,'6c5144')
  s.box(0,.069,0,2.37,.048,1.894,ink)
  for(const a of both){
    s.box(0,.1,a*.994,2.614,.148,.187,'9c6551')
    for(const b of both)s.box(a*1.188,.227,b*.975,.241,.129,.252,navy)
  }
}
function flap(s){
  s.box(0,0,0,1.107,.071,1.7,'965141')
  for(let i=-2;i<=2;i++)s.box(0,.048,i*.328,1.056,.06,.288,i%2?'be7252':'a06142')
  s.box(.304,.095,0,.23,.065,1.68,'664037')
  for(const j of both)s.box(.304,.141,j*.724,.105,.035,.105,'bac9d7')
}
export function hatches(p,sim,m,local){
  if(sim.coop.drill)return
  for(const door of sim.raids.doors){
    const x=door.x-m.cx,z=door.y-m.cy
    if(!local(x,z))continue
    const amount=sim.raids.opening(door)
    p.at(x,.018,z,Math.atan2(-x,-z))
    p.add('hatchFrame',frame)
    for(const j of both){
      // 外側を軸に左右へ開く。出現前の6秒で中の赤い床が見える。
      const turn=amount*1.42
      p.add('hatchLeaf',flap,j*(1.119-.555*Math.cos(turn)),.136+.555*Math.sin(turn),0,
        j===1?0:Math.PI,1,0,-turn)
    }
    if(amount>0){
      p.add('hatchLamp',b=>{
        b.lit=true
        b.box(0,.118,0,1.97,.026,1.59,'a81439')
        for(const a of both)b.box(0,.184,a*.982,1.94,.053,.162,'ff6254')
      })
    }
  }
}
