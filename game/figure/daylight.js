// 時間で襲撃が強くなるのに合わせて、空と海と光が 昼 → 夕方 → 夜 に変わる（しょーくん 12/30：
// 「もうこれ以上文字情報は増やしたくない・直感でわかるように」）。段階は raids.js の pressure と同じ。
// 光る物（敵のふち・自分の輪・弾）は暗くならないので、夜ほど敵が浮いて見える。通信には何も足さない。
import {T} from '../../engine/core.js'
import {pressure} from '../raids.js'
import {specials,DARK} from '../data/surprises.js'
import {TUNE} from '../data/tune.js'

// [海, 空からの光, 地面の照り返し, 太陽の色, 太陽の強さ, 空の光の強さ]（強さは昼を 1 として）
const hours=[
  null,                                                   // 0 昼＝いまの見た目のまま
  [0x62b9c4,0xfff1d8,0xf0cfae,0xfff0d2,.98,.97],      // 1 昼すぎ
  [0x79b0b0,0xffe2b4,0xeebb92,0xffd596,.95,.92],      // 2 夕方のはじめ
  [0x8f8fa6,0xffc79c,0xe8a288,0xffa868,.9,.85],       // 3 夕やけ
  [0x55699c,0xe6cfe0,0xb89cb0,0xffa08a,.86,.9],       // 4 たそがれ
  [0x2c4679,0xc4d4ff,0x8a96c0,0xc0ccff,.78,.92]       // 5 夜
]
export function daylight(stage){
  const {scene,sun,hemi,seaMesh}=stage
  const parts=[scene.background,hemi.color,hemi.groundColor,sun.color,seaMesh.material.color]
  let noon,level=0,current,shown=-1,blend=0,tint=0,alarm=0
  const a=new T.Color(),b=new T.Color()
  const at=i=>hours[i]||noon
  return (sim,dt)=>{
    // 昼の色と強さは、戦場の準備（batch.js の paint）が終わったあとの値をそのまま使う。
    noon??=[scene.background.getHex(),hemi.color.getHex(),hemi.groundColor.getHex(),sun.color.getHex(),sun.intensity,hemi.intensity]
    const goal=!sim||sim.coop.drill?0:Math.min(5,pressure(TUNE,sim.s.t))
    // 新しい出撃は昼から。段階が上がるときは 12秒かけて移る。
    level=current!==sim?goal:level+Math.max(-dt/12,Math.min(dt/12,goal-level))
    if(current!==sim){alarm=0;blend=0;tint=0;shown=-1}
    current=sim
    // 空の色は予告から2秒かけて変わり、次の隊に引き継がない。
    const event=sim?.s.show?.id||0
    const danger=sim?.life?.surge.mode>=2
    if(level===shown&&!event&&!blend&&!alarm&&!danger)return
    alarm=Math.max(0,Math.min(1,alarm+(danger?1:-1)*dt*.7))
    if(event)tint=event
    blend=Math.max(0,Math.min(1,blend+(event?1:-1)*dt*.5))
    shown=level
    const dark=tint===DARK
    const i=Math.min(4,Math.floor(level)),f=level-i,from=at(i),to=at(i+1)
    for(const [k,color] of parts.entries()){
      const j=k===4?0:k
      color.copy(a.setHex(from[j])).lerp(b.setHex(to[j]),f)
      if(alarm)color.lerp(b.setHex(0xff674f),alarm*(k===0||k===4?.59:.23))
      if(blend)color.lerp(b.setHex(parseInt(specials[tint][2],16)),blend*(k===0||k===4?.58:dark?.46:.22))
    }
    const scale=k=>(hours[i]?from[k]:1)+((to[k])-(hours[i]?from[k]:1))*f
    sun.intensity=noon[4]*scale(4)*(dark?1-.54*blend:1);hemi.intensity=noon[5]*scale(5)*(dark?1-.38*blend:1)
  }
}
