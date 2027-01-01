// 命中の結果を短く描く。判定は元の1回だけ。砲・花火・連鎖の全色を1回で送る。
import {T} from '../../engine/core.js'
import {impact,blastTime} from './impacts.js'
import {TUNE} from '../data/tune.js'
import {ROCKET,COIL,MIRROR,FLAME,VENT} from '../data/traps.js'
const {sin,cos,PI,hypot,min,max,atan2}=Math
const ivory=0xfffbe8,orange=0xff792e,ice=0x6fefff,rose=0xff76bd,violet=0xbd89ff
// 1〜8はパイロットのタレット。9以降は花火・写し・飛行船・星くず・雷・おまけ。
const scorch=15,contact=16
const tones=[0xffed98,0xffbd51,orange,0x70cfff,ice,0xff652d,0x80ffd8,rose,0xffc0e6,rose,ice,0xff8b62,violet,0xb492ff,0xffb65e,0xff642d]
const spans=[.114,.184,.319,.209,.248,.204,.249,.262,.226,.339,.225,.29,.173,.223,.219,.237,.287]
// 飛行と着弾後の時間は別。爆風の余韻を伸ばしても、着弾の瞬間は遅らせない。
const tails=[.176,.163,.342,.236,.286,.185,.195,.191,.232,.352,.227,.19,.179,.214,.21,.193,.276]
function style(h){
  if(h.trap===FLAME)return scorch
  if(h.trap!==undefined)return h.trap===ROCKET?9:h.trap===COIL?13:h.trap===MIRROR?10:14
  if(h.cargo!==undefined)return h.cargo===0?11:h.cargo===8?9:12
  return h.gun>0&&h.gun<=8?h.gun:0
}

export function tracers(scene){
  const cap=160,live=[],spare=[],matrix=new T.Matrix4(),tone=new T.Color()
  const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial(),cap)
  mesh.name='toyShots'
  mesh.frustumCulled=mesh.matrixAutoUpdate=mesh.visible=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.setColorAt(0,tone);mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  let count=0,last,lastContact,contactTick=-1,warming=false
  // 最初の1発で シェーダーを作ると、襲撃が始まった こまが 一瞬 止まる。出撃の はじめ（カットインの うしろ）に、
  // 大きさ0の 1つを 1回だけ 描いて 先に作らせる。描けたら すぐ しまう（本物の弾が出ていたら さわらない）。
  mesh.onAfterRender=()=>{if(warming){warming=false;mesh.visible=false;mesh.count=0}}
  function warm(){
    if(mesh.visible)return
    count=0;bit(0,0,0,0,0,0,0,0)
    send(mesh.instanceMatrix);send(mesh.instanceColor)
    mesh.count=1;mesh.visible=warming=true
  }
  function reset(){
    while(live.length)spare.push(live.pop())
    last=lastContact=null;contactTick=-1;mesh.visible=false;mesh.count=0
  }
  // Y軸回転と傾き。角材の長辺をZ軸に合わせる。
  function bit(x,y,z,a,w,h,d,c,tilt=0){
    if(count>=cap)return
    const s=sin(a),u=cos(a),v=cos(tilt),f=sin(tilt)
    matrix.set(u*w,-s*f*h,s*v*d,x, 0,v*h,f*d,y, -s*w,-u*f*h,u*v*d,z, 0,0,0,1)
    mesh.setMatrixAt(count,matrix)
    mesh.setColorAt(count++,tone.setHex(c))
  }
  const send=attr=>{
    attr.clearUpdateRanges()
    attr.addUpdateRange(0,count*attr.itemSize)
    attr.needsUpdate=true
  }
  function show(r,packed,still){
    const {x,z,a,d,k,echo}=r,c=r.buddy===1?0x64ffde:tones[k],v=sin(a),u=cos(a)
    const q=still?.53:r.age/spans[k],X=x+d*v,Z=z+d*u
    const localOnly=r.spot
    // 戻り砲の二撃目は敵から砲へ戻る。命中点はどちらも敵の座標。
    // 大砲と花火の巻き込みは、主弾と同じ時刻に着弾。
    const delay=r.delay/spans[k]
    if(r.hit||k===contact)impact(bit,r,still?.49:(r.age-r.delay)/r.tail,packed,still)
    if(localOnly||q>=1)return
    const y=.838,b=.055*(1-q*.46)*(r.max?1.38:1)
    if(still||packed||d<.12){
      if(!r.hit||q<.54)bit(x+v*d*.5,y,z+u*d*.5,a,b,b,max(.12,d),c)
      if(r.legacy)bit(X,y,Z,a+.64,b*2.2,b*2,b*2.2,ivory)
      return
    }
    // 先端が届いた後は破片だけを残す。電撃・狙撃は細く引く。
    if(!r.legacy&&!r.back&&q>(k===5?.76:delay||.49))return
    const t=r.legacy||r.back?min(1,.15+q*1.16):delay?min(1,.15+.85*q/delay):1
    const s=sin(q*PI),w=b*(1+s*.45)
    if(k===3||k===13){
      // 毎コマ同じ折れ方にして、放電中のちらつきを防ぐ。
      let px=x,pz=z
      for(let j=1;j<=5;j++){
        const bend=j===5?0:(j%2?1:-1)*min(.169,d*.063)*(j===2?.66:1)
        const nx=x+d*v*j/5+u*bend,nz=z+d*u*j/5-v*bend
        bit((nx+px)/2,y,(nz+pz)/2,atan2(nx-px,nz-pz),w,w,hypot(nx-px,nz-pz)+.031,j%2?c:ivory)
        px=nx;pz=nz
      }
    }else if(k===2||k===9||k===11){
      const flight=r.legacy?min(1,q*1.76+.12):t,arc=echo?.39:k===2?.67:1.33
      if(flight<1){
        for(let j=0;j<4;j++){
          const l=max(0,flight-j*.073),m=1-j*.23
          bit(x+l*d*v,y+4*l*(1-l)*arc,z+l*d*u,a,.189*m,.189*m,(k===11?.39:.21)*m,
            j?j===1?ivory:c:k===2?0x374665:c,atan2(4*arc*(1-2*l),d))
        }
      }else if(r.legacy){
        const f=(q-.5)*2,h=1-f*.87,n=echo?4:r.max?10:7
        const rad=(.18+f*.86)*(echo?.57:r.max?1.21:1)
        for(let j=0;j<n;j++){
          const angle=a+j*2*PI/n
          bit(X+rad*sin(angle),y+sin(PI*f)*(.37+j%2*.25),Z+rad*cos(angle),angle,.106*h,.135*h,.367*h,
            j%3===0?ivory:k===9&&j%3===1?ice:c,.41-f*.82)
        }
      }
      return
    }else if(k===5){
      for(let j=0;j<6;j++){
        const l=(j+.25+q*.89)/6,m=(1.12-q)*(.126+l*.317)
        bit(x+d*l*v,y+sin(l*PI)*.157,z+d*l*u,a+(j%2?-.24:.24),m,m,m+.17*d,j%2?c:0xffc44c,.18)
      }
      return
    }else if(k===6){
      const l=d*t
      bit(x+v*l*.5,y,z+u*l*.5,a,b,b,l,c)
      for(const i of [-1,1])bit(x+v*l-.11*v+i*.079*u,y,z+u*l-.11*u-i*.079*v,a-.7*i,w,.083,.304,ivory)
    }else if(k===7){
      for(let i=-1;i<=1;i++){
        const l=d*max(0,t-.063*(i+1)),off=i*.13
        bit(x+v*l+u*off,y+.195*s,z+u*l-v*off,a+.87*i+q*PI,.105,.103,.327,i?c:ivory)
      }
    }else if(k===8){
      bit(x+d*v*.5,y,z+d*u*.5,a,w,w,d,ivory)
      for(const i of [-1,1]){
        const off=i*(.053+q*.067)
        bit(x+v*d*.5+off*u,y,z+u*d*.5-off*v,a,.029,.034,d*.88,c)
      }
    }else{
      const l=k===1?.34:.47
      const head=min(d,d*t),len=min(head,l+.15*d)
      bit(x+v*(head-len*.5),y,z+u*(head-len*.5),a,b,b,len,c)
      bit(x+v*head,y,z+u*head,a,.144,.148,.247,ivory)
      if(k===1&&r.max){
        const edge=.103
        bit(x+v*head+u*edge,y+.046,z+u*head-v*edge,a,.066,.067,.414,orange)
      }
      if(k===10)bit(x+v*head+.138*u,y,z+u*head-.138*v,a,.086,.09,.348,ice)
      if(k===4||k===12)for(const i of [-1,1])
        bit(x+v*head,y,z+u*head,a+i*.785,.064,.067,.388,c,.63*i)
    }
    if(r.legacy&&(t>.68||k===3||k===13||k===8)){
      for(let j=0;j<3;j++){
        const angle=a+j*2.094
        bit(X+.162*sin(angle),y+.098,Z+.162*cos(angle),angle,w,w,.266*(1-q*.7),j?c:ivory,.54)
      }
    }
  }
  function add(h,at,cx,cy,local){
    const x=h.x-cx,z=h.y-cy,X=h.ex-cx,Z=h.ey-cy
    if(!local(x,z)&&!local(X,Z))return
    const r=spare.pop()||{}
    r.x=h.back?X:x;r.z=h.back?Z:z
    r.aim=atan2(X-x,Z-z);r.a=h.back?r.aim+PI:r.aim
    r.tx=X;r.tz=Z;r.d=hypot(X-x,Z-z);r.age=0;r.k=at?contact:style(h)
    r.trap=h.trap;r.echo=h.echo;r.max=h.ultra;r.back=h.back;r.high=h.high
    r.spot=at||r.k===scorch||r.k===2&&h.echo
    r.buddy=h.buddy;r.hit=h.hit;r.weak=h.weak;r.finish=h.finish;r.legacy=h.hit===undefined
    const k=r.k,instant=r.back||k===scorch||k===3||k===8||k===13
    r.delay=instant?0:k===2||h.trap===ROCKET?blastTime:k===contact||r.d<.12?0:spans[k]*.263
    r.tail=r.trap===VENT?.361:tails[k]+(r.finish?.041:0)
    r.end=r.hit||k===contact?r.delay+r.tail:spans[k]
    r.small=false
    live.push(r)
  }
  function draw(shots,dt,cx,cy,local,quiet,still,contacts){
    // 罠の接触点は砲弾を押し出さない。同じ計算コマが再描画されても再発しない。
    const fresh=shots.length&&last!==shots[0]
    if(fresh||contacts?.count){
      let n=0
      for(const r of live)if(r.k===contact)n++
      if(fresh)for(const h of shots){
        if(live.length-n>=TUNE.shotMax)break
        add(h,false,cx,cy,local)
      }
      if(contacts&&(lastContact!==contacts||contactTick!==contacts.tick)){
        const limit=live.length+12-n
        for(let i=0;i<contacts.count&&live.length<limit;i++)add(contacts.items[i],true,cx,cy,local)
        lastContact=contacts;contactTick=contacts.tick
      }
    }
    last=shots[0]
    count=0;warming=false
    const packed=live.length>10
    let keep=0,featured=0
    for(const r of live){
      // 一斉発射では主砲・花火・連鎖の起点を2つまで残す。省略した余韻は復活させない。
      const large=r.hit&&!r.echo&&(r.k===2||r.k===9||r.k===13||r.trap===VENT)
      if(quiet||packed&&(!large||featured++>=2)){
        r.small=true
        if(!r.age&&r.delay!==blastTime)r.delay=0
        r.end=min(r.end,spans[r.k])
      }
      show(r,r.small,still)
      r.age+=dt
      if(r.age>=r.end)spare.push(r)
      else live[keep++]=r
    }
    live.length=keep
    mesh.visible=count>0;mesh.count=count
    if(count){send(mesh.instanceMatrix);send(mesh.instanceColor)}
  }
  return {draw,reset,warm,count:()=>live.length}
}
