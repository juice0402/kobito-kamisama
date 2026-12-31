// 色のつながる草地と四地方の遊び場。地面は低い積み木で揃え、足元の道や罠を隠さない。
import {hash,TILE} from '../mapgen.js'
import {planter} from './districts.js'
import {both,ivory,oak} from './shape.js'

const {abs,sin,cos,hypot,floor}=Math
function top(s,x,z,w,d,h,c){
  s.quad([x,h,z],[x,h,z+d],[x+w,h,z+d],[x+w,h,z],c)
}
const strips={
  ice:['e3f6fb','93cced','72bddc','9cdff1','e4faff'],
  jungle:['2e805e','6ab976','4bada3','45c6b2','b8edd7'],
  lava:['ac5c53','8b4646','67414c','72444a','ff8f52'],
  ruins:['af8565','d7b173','edca91','d9aa79','ffdfab']
}
// 対岸の床へつながる浅い流れ、氷河、敷石、溶鉱炉のレール。海や重要な足場で止める。
function ribbon(m,q,chunk){
  const {tile,W,H,cx,cy,seed}=m
  const {x,y,side,biome:k}=q
  const palette=strips[k],phase=hash(seed+983,x,y)*6.28
  const branch=q.i<2?1:-1
  let bend=0
  for(let j=0;j<44;j++){
    const d=1+j/3,X=x+d*side
    bend+=Math.sign(branch*(.27*d+1.62*sin(.53*d+phase)-1.62*sin(phase))-bend)*.246
    const span=1.58+.52*cos(d*.629+phase)
    const a=X-cx-1/6.0
    const s=chunk(X,y+bend)
    const valid=t=>{
      const Y=y+bend+t,r=tile[Math.round(X)+W*Math.round(Y)]
      return Y>1&&Y<H-2&&(r===1||r===4)&&!m.ports.some(o=>abs(X-o.x)<1.55&&abs(Y-o.y)<1.55)
    }
    const z=y+bend-cy
    for(let h=-6;h<6;h++){
      const mid=(h+.5)/6*span
      if(!valid(mid))continue
      const v=hash(seed+486,j,h)
      const idx=abs(h+.5)>5?0:abs(h+.5)>3.3?1:v>.774?3:2
      const t=z+h*span/6,unit=span/6
      top(s,a,t,1/3,unit,.002,palette[idx])
      if(k==='ruins'&&v>.26)top(s,a+.015,t+.015,.293,unit-.03,.023,v<.713?palette[3]:palette[4])
      if(idx===2&&v<.095&&k!=='lava')top(s,a+.03,t+.043,.202,.069,.032,palette[4])
    }
    if(!valid(0)||!valid(.68)||!valid(-.68))continue
    const b=planter(s,X-cx,z)
    if(k==='lava'){
      if(j%2===0)b(0,.007,0,.218,.037,1.627,'854035')
      for(const u of both){
        b(0,.049,.426*u,.339,.055,.377,'464453')
        b(0,.104,.421*u,.337,.021,.166,'a7988c')
        if(j%3===0)b(0,.044,.669*u,.106,.043,.089,'dfb97f')
      }
      if(j%5!==3)b(0,.058,.034,.311,.019,.285,palette[4])
    }else if(k==='jungle'){
      if(j%4===0){
        b(0,.018,.196*sin(d*3),.754,.079,.681,'bcb793')
        b(.046,.097,.196*sin(d*3),.536,.05,.581,'ddcfac')
      }else if(j%6===3){
        b(0,.022,.703,.427,.031,.301,'75b742')
        b(.054,.053,.719,.187,.126,.184,'f6b3a4')
      }
    }else if(k==='ice'&&j%6<2){
      for(let t=0;t<3;t++)top(s,a+t*.111,z+.28*cos(d*2)+.086*t,.128,.083,.029,'e6ffff')
    }
    if(j%6===3&&valid(span)){
      const u=hash(seed+786,j,y)
      b(0,.013,span,.537,.17,.42,palette[1])
      b(.079,.183,span,.341,.106+.236*u,.329,k==='ice'?'e8fdff':k==='lava'?'633747':'76a255')
    }
  }
}

// 枕木の低い垣、球根と植え込み。草地のまとまりを軸に通路の外を選ぶ。
function fieldGarden(s,x,z,v){
  const b=planter(s,x,z),a=v*11
  const tint=['ed8755','f5e8cf','ef9ea2','81bfdb'][floor(v*4)]
  for(let j=-2;j<=2;j++){
    const d=1.24-abs(j)*.236
    b(j*.61,-.014,.034,.609,.049,d*2,'6ea346')
    b(j*.61,.035,.039,.524,.028,1.87*d,'8fb335')
    for(let i=-1;i<=1;i++){
      const u=.623*j+.09*sin(i+a),t=d*.689*i,h=.17+.09*cos(j+i+a)
      b(u,.058,t,.142,h,.141,'498538')
      b(u,h+.058,t,.249,.137,.245,tint)
      if((j+i)%2===0)b(u,h+.195,t,.115,.056,.128,ivory)
    }
  }
  for(const i of [-1,0,1]){
    b(i*.981,.016,-1.33,.183,.562,.212,oak)
    b(i*.981,.578,-1.33,.207,.082,.22,'e7bd85')
  }
  b(0,.249,-1.215,2.371,.174,.117,'cb8d54')
}
function terrace(s,x,z,v,k){
  const a=['709d44','884345','88c4d6','277353','996e58'][k]
  const c=['9ac851','b65647','def5fb','49a666','d4a26e'][k]
  const b=planter(s,x,z)
  for(let i=-2;i<=2;i++){
    const w=1.437+cos(i*1.29+v*2)*.669,h=.045+.026*((i+2)%4)
    b(.225*i,-.018,i*.344,w,h,.342,a)
    b(.225*i,h-.018,i*.344,w,.063,.342,c)
    if(i%2===0){
      b(.14*i,h+.045,i*.344,.254,.106,.253,k===2?'f1ffff':k===1?'90494a':'669841')
      b(.14*i+.185,h+.045,i*.344+.078,.161,.234,.117,k===3?'f69569':c)
    }
  }
}
// 通行や巣の抽選に使う tile には書き込まない。道の縁・池と木橋・床扉も空けておく。
export function plots(m,pond){
  const {W,H}=m,free=m.tile.slice()
  function keep(x,y,w,d){
    for(let j=Math.max(0,Math.round(y-d));j<=Math.min(H-1,Math.round(y+d));j++)
      free.fill(0,j*W+Math.max(0,Math.round(x-w)),j*W+Math.min(W,Math.round(x+w)+1))
  }
  if(pond)keep(pond.x,pond.y,2.86,1.75)
  for(const p of m.coves||[])keep(p.x,p.y,1.74,2.49)
  for(const p of m.ports||[])keep(p.x,p.y,1.55,1.55)
  function clear(x,y,w,d){
    const l=Math.round(x-w),r=Math.round(x+w),t=Math.round(y-d),b=Math.round(y+d)
    if(l<0||t<0||r>=W||b>=H)return false
    for(let j=t;j<=b;j++)for(let i=l;i<=r;i++)if(free[j*W+i]!==TILE.land)return false
    return true
  }
  return {free,clear}
}

// 柵の端と支柱の奥行きに、南から見たときのせり出しも含める。
// ワイルドトイが復活して向きが変わっても、柵と石は同じ場所に残す。
export function campBorders(m,clear){
  const layouts=new WeakMap()
  return c=>{
    let layout=layouts.get(c)
    if(layout&&layout.x===c.x&&layout.y===c.y)return layout
    const {x,y}=c,stones=[]
    layout={x,y,stones,angle:null}
    const start=floor(hash(m.seed+153,x,y)*8)
    for(let j=0;j<8;j++){
      const angle=((j+start)%8)*Math.PI/4,a=sin(angle),b=cos(angle)
      const u=x-1.49*a,v=y-1.49*b
      if(layout.angle===null&&clear(u,v-.49,.76*abs(b)+.12*abs(a),.76*abs(a)+.12*abs(b)+.49))
        layout.angle=angle
      if(clear(u,v-.08,.25,.33))stones.push({x:u-m.cx,z:v-m.cy,size:j%2?.84:1})
    }
    layouts.set(c,layout)
    return layout
  }
}

export function* gardens(m,chunk,pond,clear){
  const {W,H,cx,cy,tile,biome,seed}=m
  if(!m.mills?.length)return []
  for(const q of m.mills){ribbon(m,q,chunk);yield}
  const farms=[],obstacles=m.coves.concat(m.ports)
  for(let x=3;x<W-3;x+=2)for(let y=3;y<H-3;y+=2){
    if(y===3&&x%4===3)yield
    const k=x+y*W,b=biome[k],v=hash(seed+573,x,y)
    if(tile[k]!==1||v>.39||[1,-1,W,-W].some(i=>tile[k+i]!==1))continue
    // 畑と段々の植えこみは、草原と花畑にだけ（森・岩場・砂浜には置かない）
    if(!b&&m.zone&&m.zone[k]!==0&&m.zone[k]!==3)continue
    if(m.mills.some(q=>hypot(x-q.x,y-q.y)<5)||obstacles.some(p=>abs(x-p.x)<3.3&&abs(y-p.y)<3.3&&hypot(x-p.x,y-p.y)<3.3))continue
    if(pond&&abs(x-pond.x)<4&&abs(y-pond.y)<2.9)continue
    if(!b&&v<.236&&farms.length<12&&farms.every(p=>hypot(p.x-x,p.y-y)>8)&&
      !m.blocks.some(p=>abs(x-p.x)<2+p.r&&abs(y-p.y)<2+p.r&&hypot(p.x-x,p.y-y)<2+p.r)&&[2,-2,2*W,-2*W].every(i=>tile[k+i]===1)&&
      clear(x,y-.62,1.63,2.04)){
      fieldGarden(chunk(x,y),x-cx,y-cy,v/.236)
      farms.push({x,y})
    }else if(v<.24&&clear(x,y,1.47,.96))terrace(chunk(x,y),x-cx,y-cy,v*4,b)
  }
  return farms
}
// 樹冠や小岩を同じ根元に寄せ、壊れたら茂みごと消す。幹の当たり判定は共通。
export function thicket(s,k){
  const b=planter(s,0,0)
  const snowy=k==='pine'||k==='snowrock'||k==='icicle',palm=k==='palm',ruin=k==='pillar'||k==='lamp'||k==='rubble'
  for(const u of both){
    const z=u===1?.4:-.39
    if(k==='tree'||palm||snowy){
      const h=u===1?.52:.76
      b(.62*u,0,z,.241,h,.229,'83512f')
      b(.656*u,h-.1,z,.827,.458,.811,palm?'198060':snowy?'418785':'499c42')
      b(.695*u,h+.358,z,.613,.298,.646,snowy?'ddf7fc':palm?'6eb938':'81bc42')
      b(.595*u,h+.656,z,.35,.149,.328,snowy?'f5ffff':'a5d254')
      b(.728*u,h+.162,z+.399,.136,.135,.154,snowy?'a9dbe7':palm?'e98c55':'f3b5a4')
    }else{
      b(.59*u,.015,z,.593,.289,.574,ruin?'b77856':k==='rock'?'7d847c':'793642')
      b(.59*u,.304,z,.417,.135,.434,ruin?'e4bd7e':k==='rock'?'b7baad':'c04e45')
      b(.53*u,.439,z,.248,.137,.241,ruin?'7cb453':k==='rock'?'cbd9b4':'ee7a4a')
    }
  }
}
