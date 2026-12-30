// 素材は島の積み木と同じ。案内の文字や矢印は足さず、動く部品で状態を見せる。
import {TUNE} from '../data/tune.js'
import {both,navy,ink,ivory,red,mint,aqua,front,gear} from './shape.js'

const {sin,cos,PI,max,min}=Math
const colors={
  lava:['773e49','bb5941','ff9572'],ruins:['936354','d19974','ffdec1'],
  ice:['3588c5','74c9e2','d6fbff'],jungle:['734438','ac6a41','78c745']
}
function ridge(s,k){
  const [a,b,c]=colors[k]
  // 横の目地と欠けた角を手がかりに崩せる壁を見分ける。
  s.box(0,.219,0,1.08,.43,.81,a,.069)
  if(k==='jungle'){
    for(const d of both){
      s.box(d*.249,.636,0,.45,.99,.66,b,.04)
      s.box(d*.249,1.137,0,.35,.045,.51,'edd09e')
      s.box(d*.249,1.167,0,.17,.02,.27,'c88951')
      s.box(d*.35,.24,-.374,.43,.18,.37,c)
    }
    s.box(0,.605,0,1.037,.175,.765,'975039')
  }else{
    for(const i of both){
      s.box(i*.266,.567,0,.505,.274,.72,b,.028)
      s.box(i*.233,.832,0,.437,.239,.63,c,.037)
    }
    if(k==='ice')s.cone(-.13,.96,0,.68,.15,.53,c,4)
    if(k==='lava')s.box(.08,.382,-.379,.64,.078,.129,c)
    if(k==='ruins')s.cyl(-.22,1,0,.355,.122,b,null,.01,8)
  }
  s.box(.075,.421,.409,.16,.18,.096,ink,.021)
  s.box(-.034,.286,.42,.12,.133,.078,ink)
}
function scrap(s){
  for(const d of both){
    s.box(.28*d,.075,.15*d,.25,.136,.196,'9b6550',.03,[0,d*.74,0])
    s.box(.13*d,.061,-.26*d,.144,.116,.183,'e5bf92',.021)
  }
}
const paw=s=>{
  s.lit=true
  for(const d of both)s.box(.108*d,0,.078*d,.113,.024,.212,'a2fcf8',.011)
}
export function outdoor(p,sim,m,local,sky,quiet){
  if(sim.coop.drill)return
  const {life,s}=sim
  for(const q of m.ridges){
    const x=q.x-m.cx,z=q.y-m.cy
    if(!local(x,z))continue
    p.at(x,.012,z,q.angle)
    if(life.gone(q.chip)){if(!sky)p.add('crumbled',scrap);continue}
    if(!sky)p.shade(x,z,.97)
    p.add('outcrop'+q.biome,b=>ridge(b,q.biome))
  }
  for(const q of life.fans){
    const x=q.x-m.cx,z=q.y-m.cy
    if(!local(x,z))continue
    p.at(x,.074,z,0,sky?1.22:1)
    p.add('fanStand',b=>{
      b.box(0,.12,0,.849,.227,.58,navy,.066)
      b.box(0,.36,0,.206,.43,.156,mint)
      b.cyl(0,.704,0,.957,.28,ink,front,.03,12)
    })
    p.add('fanBlades',b=>{
      for(let i=0;i<3;i++){
        const a=2*PI*i/3
        b.box(.264*sin(a),.264*cos(a),0,.212,.298,.091,mint,.044,[0,0,-a-.3])
      }
      b.cyl(0,0,.06,.273,.085,ivory,front,0,8)
    },0,.704,.196,0,1,0,quiet?0:s.t*4.9)
  }
  if(!sky)for(const o of life.scout.camp.prints){
    const x=o.x-m.cx,z=o.y-m.cy
    if(!local(x,z))continue
    p.at(x,.073,z,o.face,min(1,(o.end-s.t)*.65))
    p.add('swiftPrint',paw)
  }
  const B=life.surge
  if(B.site){
    const f=sim.resNodes[B.site-1],x=f.x-m.cx,z=f.y-m.cy
    if(!local(x,z))return
    p.at(x,0,z,0,sky?1.61:1)
    const t=quiet?0:s.t
    if(B.mode===3){
      for(const d of both){
        p.add('tangle',b=>b.box(0,0,0,1.31,.177,.18,red,.034),0,.847,.48,0,1,0,d*.79)
        const f=(t*.62+(d===1?.41:0))%1
        p.add('burntSteam',b=>b.box(0,0,0,.352,.346,.315,'596475',.075),
          d*(.314+f*.26),1.5+f*.91,.03,t,1-f*.81)
      }
    }else{
      for(const d of both)p.add('rigBeacon',b=>{
        b.box(0,0,0,.39,.097,.376,ink)
        b.box(0,.177,0,.301,.273,.276,red,.061)
      },d*.444,1.29,.26,t)
    }
  }
}
export function clockBunny(p,t){
  p.add('parcel',s=>{
    s.box(0,0,0,.764,.521,.57,'007e91',.074)
    s.box(0,.075,0,.12,.598,.616,ivory)
    s.box(0,.28,0,.806,.093,.63,mint)
  },0,.627,-.39)
  p.add('parcelCog',s=>gear(s,0,0,0,.35,aqua),0,.965,-.521,PI,1,0,t*2)
  for(const d of both)p.add('scarf',s=>s.box(0,0,-.29,.132,.095,.64,'fa5278',.024),
    d*.236,.52,-.49,.32*d,1,.26+.18*sin(9*t+d))
}
// 中隊長の背負ったゼンマイが巻き上がっていく。突撃中は両脇が開く。
export function crank(p,sim,e,t){
  const B=sim.life.surge
  if(e.id!==B.id||!B.mode)return
  const u=B.mode===2?1-max(0,B.end-sim.s.t)/TUNE.breachWind:0
  const open=B.mode===3
  p.add('powerPack',s=>{
    s.box(0,0,0,1.03,.635,.53,navy,.081)
    s.box(0,.327,0,.36,.225,.39,ink)
    for(const d of both)s.box(.34*d,.04,-.26,.17,.33,.115,red)
  },0,.82,-.538)
  p.add('powerKey',s=>{
    s.box(0,.273,0,.133,.564,.142,ink)
    for(const d of both){
      s.cyl(.228*d,.594,0,.565,.147,red,front,.02,8)
      s.cyl(.228*d,.594,0,.288,.175,'9e2338',front,null,8)
    }
  },0,1.19,-.56,t*(open?9:3),1+.35*u)
  for(const d of both){
    p.add('splitShield',s=>{
      s.box(0,0,0,.27,.847,.87,'9c2531',.052)
      s.box(0,.042,0,.302,.164,.941,ivory)
    },d*(open?.87:.659),.74,open?-.64:.13,d*(open?.75:.11))
    if(open)p.add('booster',s=>s.cone(0,0,0,.349,0,.843,'ffa488',5),
      d*.74,.68,-1.035,0,.89+.075*cos(13*t),-PI/2)
  }
}
