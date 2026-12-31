// 採取の手ごたえ（絵だけ・しくみ〔sim.mine〕と通信は変えない）。
// しょーくん 12/31「資源がある場所もイマイチ取ってる感じがしない」：
// - 掘っている物のまわりに、白い粒の輪（あと何回で1こ出るか）
// - 1こ出たら、かけらが弧をえがいて荷台へ飛び、着いた所で山がはずむ
// - 掘るたびに資源の色のかけら・主人公が小さくはねる
// - ネジの場所は、のこりが減るほど低くなり、かれたら さびた切り株になる
import {TUNE} from '../data/tune.js'

const {sin,cos,PI,min,max,floor,hypot}=Math
export const HARVEST_PIPS=4
// かけらの色：ネジ（木・鉄の場所）は銀、歯車は こはく色
export const CHIP=['cce4ee','cce4ee','e0a63a','e0a63a']
const pip=c=>s=>{s.lit=true;s.box(0,0,.62,.2,.1,.12,c)}
const pipOn=pip('ffffff'),pipOff=pip('17304f')
const halo=s=>{s.lit=true;s.ring(0,0,0,.5,.045,'ffffff',null,16)}

export function harvest(){
  const flights=[],rings=[]
  let hop=0,bump=-1,bumpT=0
  const H={
    reset(){flights.length=rings.length=0;hop=0;bump=-1},
    // sim の「出た」を受けて、かけらを荷台へ飛ばす（地上の画面だけ）
    pop(sim,e){
      let node=-1,best=4.2
      sim.resNodes.forEach((n,i)=>{const d=hypot(n.x-e.x,n.y-e.y);if(d<best){best=d;node=i}})
      if(node<0||flights.length>5)return
      flights.push({node,fx:e.x,fy:e.y,t:0,res:e.res})
    },
    hit(){hop=1},
    // まだ飛んでいる数（山には、着いてから足す）
    flying:node=>flights.reduce((n,f)=>n+(f.node===node),0),
    bump:node=>node===bump?.34*max(0,1-bumpT/.3):0,
    hop:()=>.12*sin(PI*hop),
    // いまの1こまで、あとどれくらいで出るか（0〜1）。山がいっぱいのときは進まない
    progress(sim,v){
      const s=sim.s,dry=v.res<2&&!s.run.stock[v.node],need=TUNE.mineHits*(dry?TUNE.scrapHits:1)
      return s.piles[v.node]<TUNE.pileMax?(v.hits%need)/need:0
    },
    // のこりの割合（1＝まんたん・0＝かれた）。歯車の場所は かれない
    left:(sim,node)=>node<0||sim.resNodes[node].kind!=='common'?1:min(1,sim.s.run.stock[node]/TUNE.rigFuel),
    // 荷台の山。飛んでいるかけらは着いてから足し、着いた瞬間に いちばん上がはずむ。
    piles(p,sim,cx,cy,local,sky,resource){
      sim.resNodes.forEach((n,i)=>{
        const x=n.x-cx,z=n.y-cy
        if(!local(x,z))return
        p.at(x,.057,z)
        const count=sim.s.piles[i]-(sky?0:H.flying(i))
        for(let j=0;j<count;j++)p.add('res'+n.res,b=>resource(b,n.res),j%3*.503-.503,.245*floor(j/3)+(j===count-1?H.bump(i):0),0,0,.487)
      })
    },
    draw(p,sim,k,cx,cy,dt,t,sky,resource){
      hop=max(0,hop-dt*5);bumpT+=dt
      if(sky){flights.length=rings.length=0;return}
      const s=sim.s
      // ① 粒の輪：掘っている物の足もと
      const v=s.phase?null:sim.vein(k.x,k.y)
      if(v&&s.piles[v.node]<TUNE.pileMax){
        const done=H.progress(sim,v)*HARVEST_PIPS,full=floor(done+1e-6),beat=max(0,s.mineCd/TUNE.mineCd)
        p.at(v.x-cx,.07,v.y-cy,0,1+.1*beat)
        for(let i=0;i<HARVEST_PIPS;i++)p.add(i<full?'digOn':'digOff',i<full?pipOn:pipOff,0,0,0,-(i+.5)*2*PI/HARVEST_PIPS,i<full?1:.8)
      }
      // ② 飛ぶかけら → 荷台。着いたら山がはずみ、白い輪がひろがる
      for(let i=flights.length-1;i>=0;i--){
        const f=flights[i],n=sim.resNodes[f.node],u=min(1,(f.t+=dt)/.42)
        const x=f.fx+(n.x-f.fx)*u-cx,z=f.fy+(n.y-f.fy)*u-cy
        p.at(x,.3+1.5*sin(PI*u),z,t*9,.5+.2*sin(PI*u),t*6)
        p.add('res'+n.res,b=>resource(b,n.res))
        if(u>=1){flights.splice(i,1);bump=f.node;bumpT=0;rings.push({x:n.x-cx,z:n.y-cy,t:0})}
      }
      for(let i=rings.length-1;i>=0;i--){
        const r=rings[i],u=(r.t+=dt)/.3
        if(u>=1){rings.splice(i,1);continue}
        p.at(r.x,.09,r.z,0,1+2.2*u,0,0,1,max(.05,1-u),1)
        p.add('digHalo',halo)
      }
    }
  }
  return H
}
