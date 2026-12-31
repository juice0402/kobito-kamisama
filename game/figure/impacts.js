// 火花は攻撃の結果。同期用の座標・体力やカメラを動かさず、弾と同じ描画枠に積む。
import * as G from '../data/traps.js'
const {sin,cos,max,min,PI}=Math
const ivory=0xfffbea,hot=0xff9037,ice=0x6aeaff,cyan=0x47c4ff,lilac=0xc396ff,
  rose=0xff7fab,teal=0x6bffd6,honey=0xffb630
const gunColor=[ivory,honey,hot,cyan,ice,0xff682b,teal,rose,0xffcee9]
const accents=[0xfe9e37,rose,ice,0xffa5c9,hot,0x9ae350,lilac,0xb1efed,0xff632b,cyan,honey,
  ice,lilac,0xff656e,0xfc75d8,teal,null,null,null,null,null,null,ice,0xff9668,null,teal]

// 同じ方向に押され続けないよう、最初の沈みから一度だけ小さく伸びて戻る。
export function recoil(q,e,dt,still){
  if(still)q.left=0
  else if(e.hp<q.hp){
    const loss=(q.hp-e.hp)/max(1,e.max)
    q.force=q.boss?.047:q.cap?.079+min(.045,loss*.52):.11+min(.122,loss*.33)
    q.left=.211
  }else if(q.left)q.left=max(0,q.left-dt)
  q.hp=e.hp
  const f=1-(q.left||0)/.211
  q.hit=q.left?q.force*(1-f)*(1-1.91*f)*cos(.81*f):0
}
// 連射・電気は小刻み、大砲と狙撃は深く。固定した土台に対する砲身の移動量。
const kick=[1,.72,1.49,.46,.84,.49,1.04,.92,1.33]
export function barrel(type,r,still){
  return (still?0:r*r)*(kick[type]||1)
}

function tint(r){
  return r.trap!==undefined?accents[r.trap]:gunColor[r.k]||ivory
}
// ひとつの型を角度・長さ・色で使い分ける。直撃、巻き込み、弱点で破片の量を変える。
export function impact(bit,r,f,compact,still){
  if(f<0||f>=1)return
  const k=r.k,id=r.trap,x=r.tx,z=r.tz+(r.high?.31:0),a=r.aim
  const y=(r.high?2.07:1.181)+.134*f,c=tint(r)
  const scale=(r.weak?1.57:r.max?1.22:1)*(r.finish?1.17:1)*(r.echo?.79:1)
  const h=(1-f)*scale,arc=sin(PI*f)
  if(compact||still){
    // 拡散も激しい明滅も省き、敵の上の一点に残す。減速などに白い直撃光は出さない。
    const d=still?.275:.334*h
    bit(x,y+.112,z,a+.65,d,d*.74,d,c)
    if(r.hit&&r.spot)bit(x,y+.216,z,a-.46,d*.63,d*.61,d*.64,ivory)
    return
  }
  if(r.hit){
    bit(x,y,z,a+.91,.41*h,.31*h,.353*h,c)
    bit(x,y+.138,z,a-.71,.23*h,.245*h,.256*h,ivory)
  }
  if(id===G.ICE||k===4){
    // 短い結晶が裾から割れ、左右に散る。
    for(let i=0;i<5;i++){
      const b=a+i*1.257,d=.18+.493*f
      bit(x+sin(b)*d,y-.424+arc*(i%2?.75:.42),z+cos(b)*d,b,.151*h,.143*h,
        (i%2?.64:.45)*h,i===2?ivory:i%2?ice:0x6ca0ff,1.41-1.36*f)
    }
    return
  }
  if(id===G.TOXIN||id===G.SYRUP||id===G.PAINT||id===G.BUBBLE){
    const rise=id===G.TOXIN||id===G.BUBBLE
    for(let i=0;i<5;i++){
      const b=i*2.4+a,d=(rise?.27+.12*f:.29+.65*f)*scale
      const w=(.148+.062*(i%3))*h
      const up=rise?.92*f+.063*i:arc*(.48+.21*(i%3))-.54*f
      bit(x+sin(b)*d,y-.29+up,z+cos(b)*d,b+f,w,w*(rise?1:1.29),w,i===1?ivory:c)
    }
    return
  }
  if(id===G.BAIT||id===G.VACUUM||id===G.MAGNET||id===G.REVERSE||id===G.LOOSE){
    const wind=id===G.REVERSE||id===G.LOOSE
    for(let i=0;i<5;i++){
      const b=a+i*1.2566+(id===G.REVERSE?-4.6:wind?3.9:1.32)*f
      const d=wind?.43+.15*f:.86-.73*f
      bit(x+sin(b)*d,y-.493+(wind?.87*f:.33*arc),z+cos(b)*d,b+(wind?PI/2:0),
        .11*h,.127*h,(wind?.36:.485)*h,i%2?ivory:c,wind?.22:-.4)
    }
    return
  }
  if(id===G.SAW||id===G.FAN||id===G.SPRING||k===6||k===7||k===8){
    // 針路に沿って抜ける矢、横に払う鋸、戻り刃、狙撃の鋭い光。
    const b=a+(id===G.SAW?PI/2:k===7?(r.back?-1.09:1.09):0)
    for(let i=-1;i<=1;i++){
      const d=.08+f*(i===0?.91:.52),off=i*(.116+f*.235)
      bit(x+d*sin(b)+off*cos(b),y+arc*.22,z+d*cos(b)-off*sin(b),b+i*.413,
        .095*h,.119*h,(i?.38:.88)*h,i?c:ivory,id===G.SPRING?1.1:.28)
    }
    if(r.weak||k===8&&r.finish)for(let i=0;i<4;i++){
      const turn=PI*.5*i+.785,d=.264+f*.62
      bit(x+d*sin(turn),y+.24,z+d*cos(turn),turn,.125*h,.117*h,.527*h,i%2?rose:ivory)
    }
    return
  }
  const blast=k===2||id===G.ROCKET||id===G.VENT
  const bolt=k===3||id===G.COIL||id===G.MIRROR
  const fire=k===5||id===G.FLAME
  const n=blast&&!r.echo?8:bolt||fire||r.finish?5:3
  for(let i=0;i<n;i++){
    const b=blast?a+i*2*PI/n:bolt?i*2.4+a:a+(i-(n-1)*.5)*(fire?.81:.67)
    const d=(.165+f*(blast?1.08:bolt?.59:.516))*scale
    const up=arc*(blast?.66:bolt?.29:.377)+.112*(i%3)
    const l=blast?.46:bolt?.38:.31
    const col=i%2?c:blast&&i%4?honey:ivory
    const w=(blast?.152:.103)*h
    bit(x+d*sin(b),y+up,z+d*cos(b),b,w,w,l*h,col,bolt?.74*(i%2?1:-1):.94-1.77*f)
  }
}
