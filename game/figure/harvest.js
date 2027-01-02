// 採取の手ごたえ（絵だけ・しくみ〔sim.mine〕と通信は変えない）。
// しょーくん 12/31「資源を取るところは、ボルトや歯車の山を掘って、手前にポイって資源が出てくる」：
// - 掘る物は、ネジの山・歯車の山（mound）。掘るたびに ぐっとつぶれて、ぷるんともどる
// - 立ちどまって掘る間、主人公は山のほうを向いて、掘るたびに前へかがむ
// - 1こ出たら、山から手前（画面の下）へポイっと放り出されて はずみ、ひと息おいて荷台へとびこむ
// - 山のまわりの白い粒の輪は、あと何回で1こ出るか
// - ネジの山は、のこりが減るほど低くなり、かれたら さびた色になる
import {TUNE} from '../data/tune.js'
import {front,gold,ink,navy,side} from './shape.js'

const {sin,cos,PI,min,max,floor,hypot,atan2}=Math
export const HARVEST_PIPS=4
// かけらの色：ネジ（木・鉄の場所）は銀、歯車は こはく色
export const CHIP=['e0ad6e','cce4ee','e0a63a','7fa8f5']
// 放り出されてから荷台に着くまで（秒）：ポイっ → はずむ → ひと息 → 荷台へ
export const TOSS=.36,BOUNCE=.2,REST=.14,HOP=.34
const pip=c=>s=>{s.lit=true;s.box(0,0,.92,.2,.1,.12,c)}
const pipOn=pip('ffffff'),pipOff=pip('17304f')
const halo=s=>{s.lit=true;s.ring(0,0,0,.5,.045,'ffffff',null,16)}

// ビー玉：太い段と細い段を重ねて 丸く見せる（d＝さしわたし）
const marble=(s,x,y,z,d,c,fine)=>{
  if(fine){s.cyl(x,y,z,d,d*.36,c,null,d*.08,8);s.cyl(x,y,z,d*.84,d*.66,c,null,d*.08,8);s.cyl(x,y,z,d*.54,d*.9,c,null,d*.08,8)}
  else{s.cyl(x,y,z,d,d*.44,c,null,d*.1,8);s.cyl(x,y,z,d*.68,d*.86,c,null,d*.1,8)}
}
// 掘る物：つみきの山・ネジの山（基本）／歯車の山・ビー玉の山（貴重）。当たり（半径 .5）に合わせて、足もとは 1.1 くらい。
export function mound(s,res,dry=false){
  if(res==='wood'){
    // 木のつみき。かれた山は、くすんだ色（のこりが もどれば 木の色にもどる）
    const [low,mid,high,top]=dry?['7d675a','8c7466','a38a78','b8a390']:['a9713f','c98f55','dba66a','efc78d']
    s.box(0,.11,0,1.12,.22,.92,low,.04)
    s.box(-.27,.35,-.06,.48,.26,.46,mid,.04,[0,.3,0]);s.box(.28,.35,.02,.44,.26,.42,high,.04,[0,-.25,0])
    s.box(.02,.61,0,.5,.26,.44,top,.04,[0,.62,0]);s.cyl(.02,.85,0,.32,.22,mid,null,.03,8)
    // 手前に ころがった2こ（四角と丸）
    s.box(.42,.1,.58,.34,.2,.22,high,.04,[0,.4,0]);s.cyl(-.46,.12,.52,.24,.22,top,side,.02,8)
  }else if(res==='crystal'){
    // うけ皿に もった ビー玉（青のガラス。水色や黄色は ほかの役わりの色なので使わない）
    s.cyl(0,.08,0,1.16,.16,navy,null,.035,12)
    marble(s,-.3,.36,.08,.5,'3f74d9');marble(s,.28,.34,-.12,.46,'6c9cf0');marble(s,.04,.32,.36,.42,'cfe0ff')
    marble(s,0,.72,.02,.56,'4f86ee',true);s.box(-.13,.92,.17,.14,.06,.08,'f4f9ff',0)
    marble(s,.52,.16,.5,.26,'6c9cf0')
  }else if(res==='iron'){
    // かれた山は、さびた色（のこりが もどれば銀色にもどる）
    const [low,mid,high,head]=dry?['7d675a','8c7466','a38a78','c4ad98']:['6f8ea9','86a3ba','a3bccd','dce8f1']
    s.cyl(0,.11,0,1.14,.22,low);s.cyl(.05,.31,-.03,.8,.2,mid);s.cyl(-.03,.49,.02,.48,.16,high)
    // ネジの頭（すり割りつき）。かたむきは [手前へ, 0, 横へ]
    const bolt=(x,y,z,rx,rz,k=1,plus=false)=>{
      const rot=[rx,0,rz]
      s.cyl(x,y,z,.4*k,.15*k,head,rot);s.box(x,y,z,.3*k,.165*k,.07*k,ink,0,rot)
      if(plus)s.box(x,y,z,.07*k,.165*k,.3*k,ink,0,rot)
    }
    bolt(-.02,.66,0,.2,-.1,1.1,true)
    bolt(-.38,.42,.2,.6,.55);bolt(.4,.4,.14,.55,-.6,.95);bolt(.04,.34,.44,1,0,.9)
    // 手前に ころがった1本と、ナット
    s.box(.2,.1,.62,.46,.13,.13,mid);s.cyl(.47,.1,.62,.3,.12,head,side)
    s.box(-.5,.07,.46,.2,.13,.2,high)
  }else{
    // 地面に ねた歯車を ずらして重ね、いちばん上に1枚 立てる。下は くすんだ真ちゅう色（黄色は自分の色なので、広くしない）
    const flat=(x,y,z,r,c,turn)=>{
      s.cyl(x,y,z,r*1.72,.16,c)
      for(let i=0;i<6;i++){const a=turn+i*PI/3;s.box(x+sin(a)*r*.93,y,z+cos(a)*r*.93,.36*r,.16,.3*r,c,0,[0,a,0])}
    }
    flat(0,.09,0,.58,'9c6a2c',.2);s.cyl(0,.19,0,.4,.05,ink)
    flat(.14,.27,-.08,.4,'b98034',.75);s.cyl(.14,.37,-.08,.26,.05,navy)
    s.cyl(-.12,.68,.12,.5,.1,'e0a63a',front);s.cyl(-.12,.68,.18,.2,.04,ink,front)
    for(let i=0;i<6;i++){const a=i*PI/3;s.box(-.12+sin(a)*.27,.68+cos(a)*.27,.12,.11,.1,.09,gold,0,[0,0,-a])}
  }
}

export function harvest(){
  const flights=[],rings=[]
  let hop=0,bump=-1,bumpT=0,serial=0,turn=0,aim=0
  const H={
    reset(){flights.length=rings.length=0;hop=0;bump=-1;turn=0},
    // sim の「出た」を受けて、資源を山から手前へ放り出す（地上の画面だけ）
    pop(sim,e){
      let node=-1,best=4.2
      sim.resNodes.forEach((n,i)=>{const d=hypot(n.x-e.x,n.y-e.y);if(d<best){best=d;node=i}})
      if(node<0||flights.length>5)return
      // 落ちる所：山の手前（画面の下）。続けて出ても重ならないように左右にちらす
      flights.push({node,fx:e.x,fy:e.y,lx:e.x+[-.34,.3,0,-.14,.4][serial++%5],ly:e.y+1.2,t:0,res:e.res,landed:false})
    },
    hit(){hop=1},
    // まだ飛んでいる数（山には、着いてから足す）
    flying:node=>flights.reduce((n,f)=>n+(f.node===node),0),
    // 荷台より先にビーバーが受け取った分だけ飛行を引き継ぐ。運搬の判定は終わっている。
    collect(sim,b){
      let take=min(b.carry,H.flying(b.node)-sim.s.piles[b.node]),from
      for(let i=0;take>0&&i<flights.length;){
        const f=flights[i]
        if(f.node!==b.node){i++;continue}
        from??=H.path(f,sim.resNodes[b.node])
        flights.splice(i,1);take--
      }
      return from
    },
    bump:node=>node===bump?.34*max(0,1-bumpT/.3):0,
    hop:()=>.12*sin(PI*hop),
    // いまの1こまで、あとどれくらいで出るか（0〜1）。山がいっぱいのときは進まない
    progress(sim,v){
      const s=sim.s,dry=v.res<2&&!s.run.stock[v.node],need=TUNE.mineHits*(dry?TUNE.scrapHits:1)
      return s.piles[v.node]<TUNE.pileMax?(v.hits%need)/need:0
    },
    // のこりの割合（1＝まんたん・0＝かれた）。歯車の場所は かれない
    left:(sim,node)=>node<0||sim.resNodes[node].kind!=='common'?1:min(1,sim.s.run.stock[node]/TUNE.rigFuel),
    // 放り出された資源の いまの場所 [x, 高さ, y, 着いたか]（点検 tools/harvestCheck.mjs も使う）
    path(f,n){
      let t=f.t
      if(t<TOSS){const u=t/TOSS;return [f.fx+(f.lx-f.fx)*u,.2+.5*(1-u)+6*u*(1-u),f.fy+(f.ly-f.fy)*u,false]}
      if((t-=TOSS)<BOUNCE){const u=t/BOUNCE;return [f.lx,.2+.42*sin(PI*u),f.ly+.24*u,false]}
      if((t-=BOUNCE)<REST)return [f.lx,.2,f.ly+.24,false]
      const u=min(1,(t-REST)/HOP)
      return [f.lx+(n.x-f.lx)*u,.2+1.3*sin(PI*u),f.ly+.24+(n.y-f.ly-.24)*u,u>=1]
    },
    // 荷台の山。飛んでいる資源は着いてから足し、着いた瞬間に いちばん上がはずむ。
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
      if(sky){flights.length=rings.length=0;turn=0;k.aim=undefined;k.lean=0;return}
      const s=sim.s
      // ① 粒の輪：掘っている山の足もと
      const v=s.phase?null:sim.vein(k.x,k.y)
      if(v&&s.piles[v.node]<TUNE.pileMax){
        const done=H.progress(sim,v)*HARVEST_PIPS,full=floor(done+1e-6),beat=max(0,s.mineCd/TUNE.mineCd)
        p.at(v.x-cx,.07,v.y-cy,0,1+.1*beat)
        for(let i=0;i<HARVEST_PIPS;i++)p.add(i<full?'digOn':'digOff',i<full?pipOn:pipOff,0,0,0,-(i+.5)*2*PI/HARVEST_PIPS,i<full?1:.8)
      }
      // ② 主人公：立ちどまって掘る間は山のほうを向き、掘るたびに前へかがむ（向きは絵だけ・k.face は変えない）
      if(v)aim=atan2(v.x-k.x,v.y-k.y)
      turn+=((v&&k.moving<.2?1:0)-turn)*min(1,dt*9)
      const gap=atan2(sin(aim-k.face),cos(aim-k.face))
      k.aim=turn>.02?k.face+gap*turn:undefined
      k.lean=.24*turn*sin(PI*hop)
      // ③ 放り出された資源：手前へポイっ → はずむ → 荷台へ。着いたら山がはずみ、白い輪がひろがる
      for(let i=flights.length-1;i>=0;i--){
        const f=flights[i],n=sim.resNodes[f.node]
        f.t+=dt
        const [x,y,z,done]=H.path(f,n),air=f.t<TOSS||f.t>TOSS+BOUNCE+REST
        if(!f.landed&&f.t>=TOSS){f.landed=true;rings.push({x:f.lx-cx,z:f.ly-cy,t:0,size:.6})}
        p.shade(x-cx,z-cy,.3)
        p.at(x-cx,y,z-cy,f.t*9,.56,0,air?.4*sin(f.t*17):0)
        p.add('res'+n.res,b=>resource(b,n.res))
        if(done){flights.splice(i,1);bump=f.node;bumpT=0;rings.push({x:n.x-cx,z:n.y-cy,t:0,size:1})}
      }
      for(let i=rings.length-1;i>=0;i--){
        const r=rings[i],u=(r.t+=dt)/.3
        if(u>=1){rings.splice(i,1);continue}
        p.at(r.x,.09,r.z,0,r.size*(1+2.2*u),0,0,1,max(.05,1-u),1)
        p.add('digHalo',halo)
      }
    }
  }
  return H
}
