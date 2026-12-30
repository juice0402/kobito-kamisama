// トイベースが字のかわりに知らせる（しょーくん 12/30）。広場の4本のランプを使う。
// ・ボスを倒すたびに、倒した順に1本ずつ、その地域の色の旗が立って灯がともる（4本そろうと勝ち）
// ・次の襲撃が来る少し前（raids.warning＝道の予告と同じ時間）は、4本のランプがオレンジに点滅する
import {region} from './field.js'
const posts=[[-2.511,2.321],[2.511,2.321],[-2.511,-2.321],[2.511,-2.321]]
const biomes=['','lava','ice','jungle','ruins']
const {sin,abs}=Math
export function baseSigns(p,sim,m,t,sky){
  const s=sim.s,alarm=!s.phase&&!sim.coop.drill&&sim.raids.warning()
  posts.forEach(([x,z],i)=>{
    const won=!sim.coop.drill&&i<s.cores
    if(!won&&!alarm)return
    p.at(x,0,z,0,sky?1.6:1)
    if(won){
      const color=region[biomes.indexOf(m.nodes[1+s.trip.route[i]].biome)]
      p.add('wonFlag'+color,b=>{
        b.box(0,1.86,0,.07,1.44,.07,'fff2ce')
        b.box(.39,2.3,0,.72,.46,.06,color)
        b.box(.39,2.3,0,.3,.18,.07,'fff2ce')
      },0,0,0,.3*sin(2.6*t+i))
      p.add('wonLamp'+color,b=>{b.lit=true;b.ball(0,.718,0,.39,.48,.39,color)})
    }
    if(alarm){
      const beat=abs(sin(t*6))
      p.add('alarmLamp',b=>{b.lit=true;b.ball(0,0,0,.5,.6,.5,'ff8a2a')},0,.718,0,0,.8+.5*beat)
      p.add('alarmRing',b=>{b.lit=true;b.ring(0,0,0,.62,.06,'ffb04a',null,16)},0,.07,0,0,.7+.9*beat)
    }
  })
}
