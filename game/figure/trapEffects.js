// 回転角は traps.js の heading、広がりは trapRange の値。
import {TAU,both,ivory,mint,navy,brass} from './shape.js'
import {colors,mouth} from './gadgets.js'
import * as G from '../data/traps.js'
const {sin,cos,PI,max}=Math
const grey='a7bacf',blue='77bcff',pink='ff9bc6'

// 鋸の歯、風の帯を回転軸に焼き込む。
export function sweeps(s,id,tier,size){
  const n=id===G.FAN?1:1<<tier
  for(let j=0;j<n;j++){
    const a=TAU*j/n,u=sin(a),v=cos(a)
    const box=(x,y,z,w,h,d,c,tilt=0)=>s.box((u*z+v*x)/size,y/size,(v*z-u*x)/size,
      w/size,h/size,d/size,c,0,[tilt,a,0])
    if(id===G.SAW){
      box(0,.509,1.42,.124,.138,1.985,navy)
      for(let i=0;i<3;i++){
        const z=.903+.671*i
        box(0,.518,z,.381,.115,.492,grey)
        box(0,.535,z,.534,.093,.303,ivory)
        box(0,.621,z,.157,.091,.146,brass)
        for(const d of both)box(d*.19,.543,z+.173*d,.16,.083,.15,ivory)
      }
    }else{
      for(let i=0;i<4;i++){
        const z=.971+i*1.04
        for(const d of both){
          box(d*(.163+i*.12),.676+i*.041,z,.083,.071,.733,i%2?ivory:mint,-.132)
          box(d*(.163+i*.12),.776+i*.041,z+.378,.088,.134,.125,'90e8ee')
        }
      }
    }
  }
}
// 同じ罠の小片はすべて同じ型。近距離でも文字や画面いっぱいの光を使わない。
function piece(s,k){
  const c=colors[k]
  s.lit=true
  const b=(x,y,z,w,h,d,col=c,roll=0)=>s.box(x,y,z,w,h,d,col,0,roll?[0,0,roll]:null)
  switch(k){
    case G.SPRING:
      for(const d of both)b(.083*d,0,0,.217,.091,.104,c,-.5*d)
      b(0,-.152,0,.139,.067,.116,ivory);break
    case G.ROCKET:
      b(0,0,0,.084,.33,.092,ivory);b(0,.18,0,.143,.126,.144,pink);break
    case G.ICE:
      for(let j=0;j<3;j++)b(0,0,0,.067,.448,.075+.012*j,j?ivory:blue,j*PI/3)
      b(0,0,.062,.137,.145,.108);break
    case G.BAIT:
      b(0,0,0,.306,.094,.138)
      for(const d of both)b(.206*d,.048,0,.117,.092,.127,ivory,.61*d)
      break
    case G.TOXIN:
      b(0,0,0,.313,.219,.291,'abe451');b(.133,.069,.101,.181,.172,.204,'72c957')
      b(-.062,.148,0,.132,.105,.111,'e8ff94');break
    case G.COIL:
    case G.POWER:
      for(const d of both)b(-.062*d,.088*d,0,.106,.217,.09,d<0?ivory:c,-.62)
      b(0,0,0,.235,.084,.074);break
    case G.VENT:
      b(0,0,0,.173,.223,.174,'fa602f');b(.018,.111,0,.099,.162,.107,'ffe098');break
    case G.VACUUM:
      b(0,0,0,.067,.071,.382,ivory);b(0,.013,.181,.127,.121,.12);break
    case G.SYRUP:
      b(0,0,0,.189,.198,.214);b(0,.143,0,.089,.245,.083,'ffda69');break
    case G.BUBBLE:
      for(const d of both){
        b(d*.132,0,0,.049,.198,.092,d>0?c:ivory)
        b(0,.122*d,0,.211,.041,.087,d>0?ivory:blue)
      }
      b(-.041,.056,.018,.076,.054,.074,ivory);break
    case G.LOOSE:
    case G.DRILL:
      b(0,.091,0,.228,.09,.207)
      b(0,-.045,0,.092,.205,.098,ivory);b(0,.139,.006,.139,.037,.052,navy);break
    case G.MAGNET:
      b(-.054,0,0,.12,.119,.146,'fc6262');b(.065,0,0,.118,.119,.146,blue);break
    case G.PAINT:
      b(0,0,0,.221,.211,.235);b(.113,.094,.072,.131,.102,.127,ivory);break
    case G.REVERSE:
    case G.WINDUP:
      for(const d of both)b(d*.072,.072,0,.098,.146,.087+d*.012,d===1?ivory:c,-.674*d)
      b(0,-.056,0,.07,.23,.075);break
    case G.DASH:
      for(const d of both)s.box(d*.084,0,0,.078,.04,.31,c,0,[0,-d*.62,0])
      break
    case G.RADIO:
      for(const d of both)b(.085*d,0,0,.065,.258,.086,d>0?ivory:c,.23*d)
      break
    case G.HOUSE:
      b(0,0,0,.163,.137,.144)
      for(const d of both)b(.097*d,.117,0,.071,.092,.081,ivory)
      break
    case G.MIRROR:
      for(const d of both)b(.064*d,0,0,.074,.317,.069,d>0?ivory:c,.4)
      break
    case G.BOX:
      for(const d of both)b(.073*d,0,0,.084,.246,.119+d*.012,d>0?pink:mint,.73*d)
      break
    case G.GIANT:
      b(0,0,0,.185,.158,.17);b(0,.112,0,.094,.079,.092,ivory)
      break
  }
}
const shapes=G.gadgets.map((_,id)=>s=>piece(s,id))
// 支援範囲内だけ、装置の印が足元から相手へ届く。支援と敵への命中を区別する。
export function supply(p,s,o,r){
  const id=o.kind,pilot=id===G.DASH||id===G.DRILL||id===G.HOUSE
  let count=0
  for(let i=0;i<(pilot?1:s.turrets.length);i++){
    const obj=pilot?s.run:s.turrets[i]
    if(!pilot&&!(obj.type>0))continue
    const x=(pilot?obj.heroX:obj.x)-o.x,z=(pilot?obj.heroY:obj.y)-o.y
    if(!(x*x+z*z<=r*r))continue
    const f=(s.t*1.09+.37*count)%1,a=Math.atan2(x,z)
    const h=.23+sin(PI*f)*.46+f*(pilot?.079:.48)
    p.add('trapParticle'+id,shapes[id],x*f,h,z*f,a,.48+.52*sin(PI*f),0,id===G.WINDUP?f*TAU:0)
    if(++count>=3)break
  }
}
export function trapEffects(p,id,r,tier,now,cast,quiet){
  const t=quiet?0:now
  const elapsed=cast?now-cast+.33:99
  const burst=elapsed>=0&&elapsed<.33
  const field=G.support(id)||id===G.ICE||id===G.VACUUM||id===G.TOXIN
  const vent=id===G.VENT&&elapsed<.82+(tier===2?.73:0)+.37
  if(!field&&!burst&&!vent)return
  const amt=quiet?3:burst||vent?6+2*tier:4+tier
  const progress=quiet?.53:Math.min(1,elapsed/.33)
  const vacuum=id===G.VACUUM
  const back=vacuum||id===G.MAGNET||id===G.REVERSE
  const rate=back?-1:1
  for(let j=0;j<amt;j++){
    const step=j/amt
    const f=burst?progress:(step+t*.47)%1
    const a=rate*(step*TAU+t*.51+(vacuum?f*1.36:0))
    let d=.61+(r-.72)*(back?1-f:f),y=.123+f*.36
    let scale=(.69+.16*tier)*(burst?1.17-.52*f:.65+sin(PI*f)*.53)
    if(id===G.SPRING||id===G.ROCKET||id===G.COIL){
      d=.41+f*.66;y=.343+f*1.34
    }else if(vent){
      // 噴火のためと飛び散り。超強化は2回目も同じ時計で出す。
      const u=quiet?.19:elapsed<.82?elapsed-.82:elapsed<1.19?elapsed-.82:elapsed-1.55
      if(u<0){d=.27+.247*sin(PI*u);y=1.04+.181*cos(j+t*4)}
      else {d=.23+u*r*2.31;y=.75+sin(u*PI/.37)*1.53;scale*=1.2}
    }else if(id===G.TOXIN||id===G.BUBBLE||id===G.SYRUP||id===G.PAINT){
      y=.16+sin(PI*f)*(id===G.TOXIN?.371:1.1)
    }else if(id===G.DASH)y=.046
    else if(G.support(id))y=.129+.183*f
    p.add('trapParticle'+id,shapes[id],sin(a)*d,y,cos(a)*d,id===G.DASH?a:.207*sin(a),
      max(.112,scale),0,id===G.REVERSE?-t*3:id===G.WINDUP?t*3:0)
  }
}

// 口元の白い芯、伸びて冷える炎、先に飛ぶ火の粉。口数が増えても型は3つ。
function core(s){
  s.lit=true
  s.box(0,0,.47,.84,.7,1,'ffac32')
  s.box(0,.22,.398,.55,.82,.839,'fff59e')
  s.box(0,.407,.181,.317,.643,.374,'fffdf1')
}
function plume(s){
  s.lit=true
  s.box(0,0,0,.79,.69,.94,'f45b26')
  s.box(0,.151,-.059,.61,.793,.811,'ff9425')
  s.box(.056,.344,-.173,.358,.605,.513,'ffe685')
  s.box(-.237,.283,.091,.298,.401,.428,'ff7920')
}
function cinder(s){
  s.lit=true
  s.box(0,0,0,.97,.82,1,'ff782d')
  s.box(0,.229,-.157,.666,.62,.755,'ffd45c')
}
// 原点は回転軸の噴射口と同じ高さ。模型の拡大で攻撃距離が伸びないようワールド単位で描く。
export function jets(p,r,tier,size,now,cast,still){
  const ports=1<<tier,start=mouth*size,span=r-start
  const push=still?0:Math.min(1,max(0,(cast-now)/.33))
  const t=still?0:now
  for(let j=0;j<ports;j++){
    const a=TAU*j/ports,u=sin(a),v=cos(a),clock=t*1.49+.23*j
    const reach=1.23+.18*push+.064*sin(t*9+j)
    p.add('jetCore',core,u*start,0,v*start,a,1,.032,0,.36,.31,reach)
    // 連続して送り出す塊。先端で縮めてから口元へ戻す。中心から両脇へ扇状に分かれる。
    const n=still?4:6
    for(let i=0;i<n;i++){
      const f=(clock+(i+.16)/n)%1,z=start+span*f
      const swell=sin(PI*f),drift=sin(9*f-4*t+j)
      if(swell<.013)continue
      // 芯は連ね、遠くなるほど短くして、後ろの敵がのぞく隙間を残す。
      const width=(.176+.385*swell+.07*push)*(1-f*f*f)
      const x=drift*.183*swell,y=.238*f*f+.09*drift*f
      const length=(.94+.17*swell-.78*f*f)*6/n
      p.add('jetPlume',plume,u*z+v*x,y,v*z-u*x,a+.31*drift,1,-.51*f,drift*.46,
        1.36*width,width,Math.min(span*2*f,span*2*(1-f),length))
    }
    for(const side of both){
      const count=still?2:4
      for(let i=0;i<count;i++){
        const f=(clock+(i+.5)/count+.104*side)%1,phase=sin(PI*f)
        if(phase<.013)continue
        const edge=.35+.102*sin(4*t+3*j+side+f*7)
        const turn=a+side*edge,d=start+span*f
        const x=side*d*sin(edge*f),z=d*cos(edge*f)
        const w=(.338+.115*push)*phase
        p.add('jetPlume',plume,u*z+v*x,-.112+f*.241,v*z-u*x,turn,1,-.507*f,side*.39,w,w,(.908-.417*f)*phase)
        if(!still){
          const tip=a+side*(edge+.075),h=.135*phase
          p.add('jetCinder',cinder,d*sin(tip),.183+f*f*.52,d*cos(tip),tip,1,-.724*f,side*.54,h,.81*h,1.72*h)
        }
      }
    }
  }
}
