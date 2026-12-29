// 最後に見えた部品を、その姿勢のまま外す。見切れ・場面切替では分解しない。
import {T} from '../../engine/core.js'
const {min,max,abs,sin,cos}=Math
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
const floor=.115
export const turretKey=o=>o.x+','+o.y+','+o.type

export function breakup(p){
  const live=new Map(),pool=[],bits=[],spare=[]
  const pivot=new T.Group(),at=new T.Vector3(),matrix=new T.Matrix4()
  let sky,frame=0,compact=0
  function reset(){
    live.clear();bits.length=0;p.watch()
  }
  function track(id,style,x,z){
    if(reduced?.matches){p.watch(style);return}
    let q=live.get(id)
    if(!q){
      q=pool.pop()||{parts:[]}
      live.set(id,q)
    }
    q.x=x;q.z=z;q.frame=frame;q.style=style
    p.watch(style,q)
  }
  function split(id){
    const q=live.get(id)
    if(!q)return
    live.delete(id);pool.push(q)
    const gun=typeof id==='string'
    // 混戦では大きな胴体・頭だけ残す。砲台と中隊長の分を空けておく。
    const important=gun||q.style==='captain'||q.style==='map'
    const limit=important?40:30
    const light=!important&&(compact||bits.length>=20)
    const take=light?(compact>10?1:2):Infinity
    let j=0
    for(let i=0;i<q.count&&j<take&&bits.length<limit;i++){
      const part=q.parts[i]
      for(const o of p.pieces(part.key)){
        if(j>=take||bits.length>=limit)break
        const d=spare.pop()||{base:new T.Matrix4()}
        at.copy(o.center).applyMatrix4(part.matrix)
        const dx=at.x-q.x,dz=at.z-q.z,ang=2.4*j+q.x*.7+q.z*.33
        const high=at.y>.57,scale=sky?1.55:1
        const speed=scale*(gun?1.12:light?.79:1.57)*(1+.16*(j%4))
        d.x=at.x;d.y=at.y;d.z=at.z
        d.vx=dx*1.8+sin(ang)*speed;d.vz=dz*1.8+cos(ang)*speed
        d.vy=(high?2.9:1.35)+.44*(j%3);d.life=0
        d.end=(gun?.59:light?.34:.49)+.033*(j%4)
        d.spin=(j%2?1:-1)*(5+j%5)
        d.key=o.key
        // 原点を部品の中心へ移し、各パーツを別々に回転。
        d.base.copy(part.matrix)
        const m=d.base.elements
        m[12]-=d.x;m[13]-=d.y;m[14]-=d.z
        bits.push(d);j++
      }
    }
  }
  function start(s,overview){
    if(sky!==overview||reduced?.matches){reset();sky=overview}
    frame++
    let kills=0
    for(const e of s.ev)if(e.k==='die'&&live.has(e.id))kills++
    for(const id of live.keys())if(typeof id==='object'&&id.hp<=0)kills++
    compact=kills>=4||s.trip.warning||bits.length>=16?kills||1:0
    for(const e of s.ev){
      if(e.k==='retire')split(turretKey(e))
      if(e.k==='die')split(e.id)
    }
    // ワイルドトイは同じ巣に複数いるため種類ではなく実際の個体で照合する。
    for(const id of live.keys())if(typeof id==='object'&&id.hp<=0)split(id)
  }
  function finish(dt){
    for(const [id,q] of live)if(q.frame!==frame){live.delete(id);pool.push(q)}
    for(let i=bits.length-1;i>=0;i--){
      const b=bits[i],u=b.life/b.end
      if(u>=1){spare.push(b);bits.splice(i,1);continue}
      const scale=1-max(0,(u-.41)/.59)**2
      pivot.position.set(b.x,b.y,b.z)
      pivot.rotation.set(b.spin*b.life,b.life*3,-b.spin*b.life*.64)
      pivot.scale.setScalar(scale)
      pivot.updateMatrix()
      p.loose(b.key,matrix.multiplyMatrices(pivot.matrix,b.base))
      b.x+=b.vx*dt;b.z+=b.vz*dt
      b.y+=(b.vy-10*dt)*dt;b.vy-=20*dt
      if(b.y<floor){
        b.y=floor;b.vy=abs(b.vy)*.32;b.vx*=.61;b.vz*=.61
      }
      b.life+=dt
    }
  }
  return {track,start,finish,reset,count:()=>bits.length,crowded:()=>!!compact}
}
