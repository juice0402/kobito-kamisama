// 砂浜から浅瀬へ。水のある側だけに濡れた段と泡を置き、入江の奥は穏やかにする。
import {hash,noise} from '../mapgen.js'
import {both,ink,navy,ivory} from './shape.js'
import {planter} from './districts.js'
const {abs,sin,cos,min,max}=Math
const beach=[
 ['b97d4b','e1ae62','f6d793','9da891'],
 ['533d51','735457','a4796b','6c5561'],
 ['6596ab','a6dbe8','effaff','8cbbdf'],
 ['56735d','a6aa5d','e2ca7a','447f69'],
 ['ad6d5a','d19869','efc183','b5725d']
]
const shoal=['69d6c9','4fbbbc','83daed','5ed8c0','66cdbf']
function flat(s,x,z,y,w,d,c){
  s.quad([x,y,z],[x,y,z+d],[x+w,y,z+d],[x+w,y,z],c)
}
function stack(b,v,k){
  const [a,l,c,stone]=beach[k]
  const h=.182+v*.49
  b(0,-.513,0,1.76,.049,1.27,'3597a7')
  b(0,-.646,0,1.04+v*.398,h,1.042,a)
  b(0,h-.646,0,.941+v*.17,.195,.89,stone)
  b(-.14,h-.451,-.1,.691,.237,.594,l)
  if(k===2||k===4)b(-.14,h-.214,-.09,.616,.084,.535,c)
  if(k===1)b(.204,h-.423,.16,.051,.137,.093,'f0854e')
  if(k===3||k===0){
    for(const u of both)b(u*.144,h-.277,-.06,.218,.59+u*.126,.174,u===1?'418749':'86be50')
  }
  b(.48,-.52,.387,.385,.326,.441,stone)
  b(.553,-.193,.416,.231,.105,.243,c)
}

export function* shoreline(m,chunk){
  // 波と船は岬を生成する通常の島だけ。単体の地形部品や小さな調整用マップには海を増設しない。
  if(!m.capes?.length)return null
  const {W,H,cx,cy,tile,biome,seed}=m
  const land=(x,y)=>x>=0&&x<W&&y>=0&&y<H&&tile[x+y*W]
  // 端の区画と同じメッシュを使う。遠い沖の大きな色面から描く。
  const pick=(x,y)=>chunk(max(0,min(x,W-1)),max(0,min(y,H-1)))
  const swell=[],boats=[],out=[],directions=[[0,-1],[0,1],[1,0],[-1,0]]
  for(let y=-6;y<H+6;y++)for(let x=-6;x<W+6;x++){
    if(x===-6&&y%6===0)yield
    if(land(x,y))continue
    const u=x-cx,v=y-cy,s=pick(x,y),h=hash(seed+721,x,y)
    let count=0,k=0,ax=0,ay=0
    for(const [dx,dy] of directions){
      if(!land(x+dx,y+dy))continue
      count++;k=biome[x+dx+(y+dy)*W];ax=dx;ay=dy
    }
    const byPier=m.mills?.some(q=>abs(q.mx-x)<2.6&&abs(q.y-y)<2.65)
    const byBridge=m.coves?.some(q=>abs(q.x-x)<2.8&&abs(q.y-y)<3.24)
    const t=noise(seed+422,x*.29,y*.29)
    if(!count){
      if(t>.55)flat(s,u-.5,v-.5,-.507,1,1,t>.74?'439db5':'49acbb')
      if(h<.27)flat(s,u-.37,v-.129,-.468,.274+h*1.94,.096,'80d8db')
      if(h<.099)swell.push({x:u,z:v,h:h*102})
      if(byPier||byBridge||x< -3||x>W+2||y< -3||y>H+2)continue
      if(h>.944&&!land(x-1,y-1)&&!land(x+1,y+1)){
        let site=0,dist=Infinity
        for(const c of m.capes||[]){
          const r=(x-c.x)**2+(y-c.y)**2
          if(r<dist){dist=r;site=biome[c.x+c.y*W]}
        }
        if(!out.some(p=>abs(p.x-u)<2.35&&abs(p.z-v)<2.13)&&
          !m.mills.some(q=>abs(q.mx-x-2.19*q.side)<2&&abs(q.y-y+4.255*(q.i<2?-1:1))<1.4)){
          out.push({x:u,z:v})
          stack(planter(s,u,v),hash(seed^488,x,y),dist<380?site:0)
        }
      }
      continue
    }
    flat(s,u-.5,v-.5,-.491,1,1,shoal[k])
    if(byPier||byBridge)continue
    const b=planter(s,u,v),[a,l,c,stone]=beach[k]
    const span=(count>1?.83:.52)+.054*(1+Math.floor(4*t))
    const step=(d,z,bottom,rise,color,w=1)=>{
      const shift=.5-d*.5
      b(ax*shift+(ay?z:0),bottom,ay*shift+(ax?z:0),ax?d:w,rise,ay?d:w,color)
    }
    step(span,0,-.572,.189,a)
    step(span-.087,0,-.383,.152,l)
    step(span-.267,0,-.231,.116,c)
    if(h<.53)step(span-.187,h-.292,-.115,.088,h<.226?stone:c,.338)
    if(h>.794)step(.403,.203,-.115,.151,stone,.328)
    const tx=u+ax*(.449-span),tz=v+ay*(.449-span)
    flat(s,tx-(ax?.071:.447),tz-(ay?.071:.447),-.399,ax?.142:.894,ay?.142:.894,'b6f3e9')
    if(h<.31)swell.push({x:tx-ax*.12,z:tz-ay*.12,h:h*9,vertical:ax!==0})
  }
  // 木のヨットを沖に係留。島の中心から遠いので建築や移動の妨げにならない。
  for(const q of m.mills||[]){
    boats.push({x:q.mx-cx-2.19*q.side,z:q.y-cy+4.255*(q.i<2?-1:1),h:q.i*1.74,color:q.i%2})
  }
  return {swell,boats}
}
function yacht(s,blue){
  s.box(0,0,0,1.43,.255,.659,navy)
  s.box(0,.124,0,1.528,.147,.727,ivory)
  for(const d of both)s.box(.826*d,.108,0,.184,.189,.375,'de8446')
  s.box(-.17,.754,0,.084,1.168,.082,ink)
  for(let i=0;i<5;i++){
    const w=.79-i*.148
    s.box(-.114+w*.5,.364+i*.182,.03,w,.187,.103,i===1?(blue?'259aa8':'ed7148'):ivory)
    if(i<4)s.box(-.272-w*.224,.362+i*.179,0,w*.438,.183,.079,blue?'259aa8':'ed7148')
  }
}
export function tide(p,sea,local,sky,time,quiet){
  if(!sea)return
  const t=quiet?0:time
  if(!sky)for(const w of sea.swell){
    if(!local(w.x,w.z))continue
    const a=w.h+t*1.18
    p.at(w.x+.12*sin(a),-.364+.009*cos(a),w.z+.034*sin(a),w.vertical?Math.PI/2:0,.716+.258*sin(a))
    p.add('sprayEdge',s=>{
      s.box(0,0,0,.638,.018,.093,'d9f7e9')
      s.box(.338,0,.118,.19,.016,.058,'96eeea')
    })
  }
  for(const b of sea.boats){
    if(!local(b.x,b.z))continue
    p.at(b.x,-.311+.057*sin(1.56*t+b.h),b.z+.121*cos(.89*t+b.h),b.h*.27+.132*sin(t*.62),.86,0,.069*sin(t*1.94+b.h))
    p.add('landmarkShip'+b.color,s=>yacht(s,b.color))
  }
}
