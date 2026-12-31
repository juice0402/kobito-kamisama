// 火花は攻撃の結果。同期用の座標・体力やカメラを動かさず、弾と同じ描画枠に積む。
import * as G from '../data/traps.js'
const {sin,cos,max,min,PI}=Math
const ivory=0xfffbea,hot=0xff9037,ice=0x6aeaff,cyan=0x47c4ff,lilac=0xc396ff,
  rose=0xff7fab,teal=0x6bffd6,honey=0xffb630
const gunColor=[ivory,honey,hot,cyan,ice,0xff682b,teal,rose,0xffcee9]
const accents=[0xfe9e37,rose,ice,0xffa5c9,hot,0x9ae350,lilac,0xb1efed,0xff632b,cyan,honey,
  ice,lilac,0xff656e,0xfc75d8,teal,null,null,null,null,null,null,ice,0xff9668,null,teal]

// 大砲と花火は弾が着くまで、姿勢の変化だけ待つ。連射で同じ姿勢を引き延ばさない。
export const blastTime=.096
export function recoil(q,e,dt,still,shots,contacts){
  if(still){q.left=0;q.wait=0}
  else if(e.hp<q.hp){
    const loss=(q.hp-e.hp)/max(1,e.max)
    q.force=q.boss?.048:q.cap?.084+min(.045,loss*.52):.125+min(.127,loss*.39)
    const n=shots?.length||0
    let lag=0
    for(let i=0;i<n+(contacts?.count||0);i++){
      const h=i<n?shots[i]:contacts.items[i-n]
      if(!h.hit||h.ex!==e.x||h.ey!==e.y)continue
      if(h.gun!==2&&h.trap!==G.ROCKET){lag=0;break}
      lag=blastTime
    }
    q.wait=q.wait?min(q.wait,lag):lag
    q.left=.222
  }else if(q.wait)q.wait=max(0,q.wait-dt)
  else if(q.left)q.left=max(0,q.left-dt)
  q.hp=e.hp
  // 最初の一瞬は形を保ち、バネのように一度だけ伸ばす。
  const f=max(0,1-(q.left||0)/.185)
  q.hit=q.left&&!q.wait?q.force*(1-f)*(1-2.34*f)*cos(.64*f):0
}
// 連射・電気は小刻み、大砲と狙撃は深く。固定した土台に対する砲身の移動量。
const kick=[1,.89,1.66,.61,.95,.57,1.2,1.04,1.45]
export function barrel(type,r,still){
  // 戻る直前にほんの少し前へ。重い砲の初動は長めに残す。
  return still?0:(r*r-(type===2||type===8?.096:.056)*sin(2*PI*r))*(kick[type]||1)
}

function tint(r){
  if(r.buddy!==undefined)return r.buddy===1?teal:honey
  return r.trap!==undefined?accents[r.trap]:gunColor[r.k]||ivory
}
// 大砲は芯 → 爆風 → 外へ転がる煤。花火は空で2色ずつ割れる。噴火は縦に噴き上げる。
// 巻き込みを全部大爆発にすると兵も次の予告も埋まるので、主弾の周囲にだけ余韻を残す。
const confetti=[rose,ice,ivory,honey,teal,lilac]
function burst(bit,r,x,y,z,a,f,scale){
  const rocket=r.trap===G.ROCKET,vent=r.trap===G.VENT
  const secondary=r.echo||r.spot&&rocket
  const size=scale*(secondary?.66:vent?.84:1)
  const glow=max(0,1-f*2.33)*size,trail=(1-f*f)*size
  const open=1-(1-f)**3,arc=sin(PI*f)
  if(glow){
    const d=(.54+.41*sin(f*6))*glow
    bit(x,y+.065,z,a+.78,d,d*.86,d,rocket?rose:0xff6227)
    bit(x,y+.245,z+.096,a-.59,d*.59,d*.81,d*.56,ivory,.67)
  }
  const n=secondary?4:vent?6:r.max?10:8
  for(let i=0;i<n;i++){
    const b=a+i*2*PI/n+.18*f,dx=sin(b),dz=cos(b)
    const len=vent?.55:secondary?.87:1.04+.139*(i%3)
    const d=(.129+open*len)*size
    const h=vent?1.55+.25*(i%3):rocket?.65+.4*(i%3):.39+.181*(i%3)
    const up=y+(vent?-.43:0)+h*arc-.72*f*f
    const c=rocket?confetti[i%6]:i%3===0?ivory:i%3===1?honey:0xff7332
    const w=(rocket?.115:.159)*trail
    bit(x+dx*d,up,z+dz*d,b,w,w*.86,(vent?.74:.51-.29*f)*trail,c,vent?1.36-.7*f:.99-2.24*f)
    if(rocket&&!secondary&&i%2===0&&f>.19){
      const rise=sin((f-.19)*PI/.81)*size
      bit(x+dx*d+dz*rise*.24,up+.28*rise,z+dz*d-dx*rise*.24,b-.91,.113*rise,.101*rise,.32*rise,confetti[(i+3)%6],f)
    }
    if(!rocket&&!secondary&&!vent&&i%2===0&&f>.103){
      const cloud=sin(PI*(f-.103)/.897)*size
      const q=(.21+.61*open)*size,l=(.26+.154*f)*cloud
      bit(x+dx*q,y-.37+.73*f,z+dz*q,b+f,l,.87*l,l,i%4?0xcdab97:0xf3d6b3,.59*f)
    }
  }
}

// ひとつの型を角度・長さ・色で使い分ける。直撃、巻き込み、弱点で破片の量を変える。
export function impact(bit,r,f,compact,still){
  if(f<0||f>=1)return
  const k=r.k,id=r.trap,x=r.tx,z=r.tz+(r.high?.31:0),a=r.aim
  const y=(r.high?2.07:1.181)+.134*f,c=tint(r)
  const scale=(r.weak?1.57:r.max?1.22:1)*(r.finish?1.17:1)*(r.echo?.79:1)
  const h=(1-f*f)*scale,arc=sin(PI*f)
  if(compact||still){
    // 拡散も激しい明滅も省き、敵の上の一点に残す。減速などに白い直撃光は出さない。
    const d=still?.275:.334*h
    bit(x,y+.112,z,a+.65,d,d*.74,d,c)
    if(r.hit&&r.spot)bit(x,y+.216,z,a-.46,d*.63,d*.61,d*.64,ivory)
    return
  }
  if(r.hit&&(k===2||id===G.ROCKET||id===G.VENT)){
    burst(bit,r,x,y,z,a,f,scale)
    return
  }
  if(r.hit){
    const core=h*(1-f)
    bit(x,y,z,a+.91,.455*core,.354*core,.421*core,c)
    bit(x,y+.138,z,a-.71,.254*core,.269*core,.28*core,ivory)
  }
  if(id===G.ICE||k===4){
    // 短い結晶が裾から割れ、左右に散る。
    for(let i=0;i<5;i++){
      const b=a+i*1.257,d=.18+.659*f
      bit(x+sin(b)*d,y-.424+arc*(i%2?.75:.42),z+cos(b)*d,b,.151*h,.143*h,
        (i%2?.64:.45)*h,i===2?ivory:i%2?ice:0x6ca0ff,1.41-1.36*f)
    }
    return
  }
  if(id===G.TOXIN||id===G.SYRUP||id===G.PAINT||id===G.BUBBLE){
    const rise=id===G.TOXIN||id===G.BUBBLE
    for(let i=0;i<5;i++){
      const b=i*2.4+a,d=(rise?.27+.12*f:.29+.65*f)*scale
      const w=(.167+.073*(i%3))*h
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
      const d=.08+f*(i===0?1.07:.62),off=i*(.116+f*.235)
      bit(x+d*sin(b)+off*cos(b),y+arc*.22,z+d*cos(b)-off*sin(b),b+i*.413,
        .098*h,.123*h,(i?.45:1.11)*h,i?c:ivory,id===G.SPRING?1.1:.28)
    }
    if(r.weak||k===8&&r.finish)for(let i=0;i<4;i++){
      const turn=PI*.5*i+.785,d=.264+f*.62
      bit(x+d*sin(turn),y+.24,z+d*cos(turn),turn,.125*h,.117*h,.527*h,i%2?rose:ivory)
    }
    return
  }
  const bolt=k===3||id===G.COIL||id===G.MIRROR
  const fire=k===5||id===G.FLAME
  const n=bolt||fire||r.finish?5:3
  // 連射は弾の延長へ、炎は上へ、電撃は二つ折りにして外へ逃がす。
  for(let i=0;i<n;i++){
    const b=bolt||fire?a+i*2*PI/n:a+(i-(n-1)*.5)*.76
    const d=(.134+(2-f)*f*(fire?.39:bolt?.58:.66))*scale
    const up=fire?(.86+.213*(i%3))*f-.17:arc*(bolt?.31:.42)+.099*(i%3)
    const px=x+d*sin(b),pz=z+d*cos(b)
    const w=(fire?.138:.106)*h,l=(fire?.41:bolt?.38:.376)*h
    bit(px,y+up,pz,b,w,w,l,i%2?c:fire?honey:ivory,fire?1.15:bolt?.71*(i%2?1:-1):.94-1.77*f)
    if(bolt&&i%2===0)bit(px+sin(b)*l*.58,y+up,pz+cos(b)*l*.58,b+.52,w*.68,w*.66,l*.71,c,-.74)
    if(fire&&i%2&&f>.22)bit(px,y+up+.31,pz,b,w*.77,w,w*.78,ivory,f)
  }
}
