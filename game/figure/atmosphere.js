// 島の風。地面の色と折り紙だけを動かす。天気の抽選と試合の時計は進めない。
import {T} from '../../engine/core.js'
import {BIOME,hash} from '../mapgen.js'
import {TUNE} from '../data/tune.js'

const {sin,cos,abs,min,max,floor,round}=Math
const ramp=x=>min(1,max(0,x))
// 線形色。戦闘の赤とパイロットの黄は使わない。
const white=[1,.98,.88],blush=[1,.37,.52],sea=[.11,.33,.55],mint=[.43,1,.76]
const copper=[.71,.29,.14],peach=[1,.76,.51],frost=[.98,1,1]

// 4×4区画、各3枚まで。同じ配列と面番号を再戦でも使い、表示する先頭部分だけ送る。
function paper(scene,material){
  const g=new T.BufferGeometry(),n=4*4*3*4,indices=[]
  const pos=new T.Float32BufferAttribute(n*3,3).setUsage(T.DynamicDrawUsage)
  const col=new T.Float32BufferAttribute(n*4,4).setUsage(T.DynamicDrawUsage)
  for(let i=0;i<n;i+=4)indices.push(i,i+1,i+2,i,i+2,i+3)
  g.setAttribute('position',pos);g.setAttribute('color',col);g.setIndex(indices)
  // 接地影と同じ InstancedMesh＋頂点の透明度。別のシェーダーを増やさない。
  const mesh=new T.InstancedMesh(g,material,1)
  mesh.name='islandBreeze'
  mesh.matrixAutoUpdate=mesh.frustumCulled=false
  scene.add(mesh)
  let count=0
  function vertex(x,y,z,c,a){
    pos.setXYZ(count,x,y,z)
    col.setXYZW(count++,c[0],c[1],c[2],a)
  }
  // 短冊をカメラの方へ起こす。u,v は長辺の半分。向きを変えても面が裏返らない。
  function slip(x,y,z,u,v,w,c,a){
    const h=w*v,k=w*u
    vertex(x-u+h,y-v-k,z,c,a);vertex(x+u+h,y+v-k,z,c,a)
    vertex(x+u-h,y+v+k,z,c,a);vertex(x-u-h,y-v+k,z,c,a)
  }
  // 羽の付け根、先端、折り目。左右の面の向きをそろえる。
  function wings(x,y,z,t,bird,a){
    const flap=sin(t*(bird?2.9:9.6)),lift=(bird?.135:.20)*flap
    const span=bird?.47:.24-.058*flap,back=bird?.15:.071
    for(let d=-1;d<=1;d+=2){
      const tip=x+d*span,v=z+back,c=bird?white:blush,tipWidth=bird?.058:.125
      vertex(x,y,z-d*.107,white,a);vertex(x,y,z+d*.107,c,a)
      vertex(tip,y+lift,v+d*tipWidth,c,a);vertex(tip,y+lift,v-d*tipWidth,bird?sea:white,a)
    }
    slip(x,y+.018,z,.029,.08,.63,bird?white:sea,a)
  }
  function send(buf){
    buf.clearUpdateRanges()
    buf.addUpdateRange(0,count*buf.itemSize)
    buf.needsUpdate=true
  }
  function finish(){
    mesh.visible=count>0
    if(count){g.setDrawRange(0,count*1.5);send(pos);send(col)}
    count=0
  }
  return {slip,wings,finish}
}

export function atmosphere(scene,p,visible){
  const light=p.scenery.userData.breeze.value
  let sheets,current,calm=1,offset,begin
  return (sim,m,px,pz,t,dt,off)=>{
    if(off||sim.coop.drill||sim.s.phase){
      light.z=0;sheets?.finish();return
    }
    const {s,life}=sim
    if(current!==s){
      current=s;calm=1;begin=t
      offset=hash(m.seed,53,29)*47
    }
    t-=begin
    const focus=p.scenery.userData.focus.value
    const danger=s.show.id||s.trip.arena>=0||s.trip.warning||life.surge.mode>=2||s.left<=TUNE.raidLead
    const night=ramp((s.t-TUNE.pressureAt[3])/22)
    // 予告の直前と交戦の入りで薄れ、解除後はゆっくり戻る。
    const target=danger?0:min(ramp(1-2*focus),ramp(s.left-TUNE.raidLead))
    calm=dt?min(target,calm+dt*.86):target
    light.z=calm*(1-night)
    if(!calm){sheets?.finish();return}
    const wind=life.mail.law===1?1.32:1
    light.x=offset+t*.86*wind
    light.y=offset*.73+t*.23*wind
    sheets??=paper(scene,p.shadow)
    const {slip,wings}=sheets
    const gx=floor(px/5),gz=floor(pz/6)
    for(let j=gz-2;j<=gz+1;j++)for(let i=gx-2;i<=gx+1;i++){
      // 島に固定した飛び場。窓が入れ替わる前に外周は透明になる。
      const r=hash(m.seed,i,j),q=hash(m.seed+71,i,j)
      const x=5*i+1+r*3,z=6*j+1.5+q*3
      const edge=min(10-abs(px-x),12-abs(pz-z))
      if(edge<=0||!visible(x,z))continue
      // 足元では進路を空ける。蝶は近づくと少し高く飛び、通りすぎると元の場所へ。
      const d2=(px-x)**2+(pz-z)**2
      const a=.92*calm*ramp(edge*.5)*ramp((d2-1.7)*.3)
      if(a<.018)continue
      const X=round(m.cx+x),Y=round(m.cy+z),k=X+Y*m.W
      const water=X<0||Y<0||X>=m.W||Y>=m.H||!m.tile[k]
      const b=m.biome[k],u=t*(.72+.24*r)+q*13
      const dx=x+.84*sin(u),dz=z+.51*sin(1.64*u)
      if(water){
        wings(x+1.61*sin(.62*u),1.6+.21*sin(u),z+cos(.62*u),u,true,a)
      }else if(b===BIOME.grass&&night<.5){
        const lift=ramp(1-d2/14)
        wings(dx+.46*lift*(x-px),.82+.29*cos(1.81*u)+.85*lift,dz,u,false,a*(1-night*2))
      }else if(b===BIOME.jungle||b===BIOME.grass){
        const y=.92+.31*sin(u*1.34),glow=a*(.76+.21*cos(2*u))*(b===BIOME.grass?night*2-1:1)
        slip(dx,y,dz,.217,.153,1,mint,glow*.22)
        slip(dx,y,dz,.112,.087,1,mint,glow*.54)
        slip(dx,y,dz,.058,.043,1,white,glow)
      }else{
        const f=(u*.23)%1,fade=a*min(1,5*f,5*(1-f))
        if(b===BIOME.ice){
          for(let h=0;h<3;h++){
            const turn=u*.56+h*Math.PI/3
            slip(dx,.24+2.61*(1-f),dz,.215*cos(turn),.27*sin(turn),.174,frost,fade*.93)
          }
        }else if(b===BIOME.lava){
          for(let h=0;h<3;h++)slip(x+.32*sin(2*u-h*.43)+.77*f,.23+2.46*f-h*.17,z,
            .065,.094,.85,h===2?copper:peach,fade*(1-.29*h))
        }else{
          // 遺跡の石だたみを回る、ほどけた紙テープ。
          for(let h=0;h<3;h++)slip(dx-h*.146,.62+.29*sin(2*u-h*.69),dz,.083,
            .094*cos(2*u-h*.69),.48,h===1?white:copper,a)
        }
      }
    }
    sheets.finish()
  }
}
