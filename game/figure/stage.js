// 表示専用。戦闘・移動・抽選・便りには書き込まない。
import {celebration,entrance} from './celebration.js'
import {blueprint} from './blueprint.js'
import {breakup,turretKey} from './breakup.js'
import {landmark} from './scenery.js'
import {T} from '../../engine/core.js'
import {gunRank} from '../data/builds.js'
import {TUNE} from '../data/tune.js'
import {inCombat} from '../battleFocus.js'
import {WILD} from '../data/farm.js'
import {toyOf} from '../data/captains.js'
import {paint} from './batch.js'
import {TAU,both,gear,ink,red,gold,ivory,aqua,mint,lemon} from './shape.js'
import {makeRoyal} from './regents.js'
import {royalId} from '../royals.js'
import {buildField,grove,resource,region} from './field.js'
import {hatches} from './harbor.js'
import {festival,outfit} from './festival.js'
import {baseSigns} from './base.js'
import {hero,pal,footRing} from './cast.js'
import {boot,mitten,soldier,runner,key,leader,dress,wild} from './toys.js'
import {castle,hands,flag,chest,gunBase,turret,trap,facility} from './workshop.js'
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
const {min,max,hypot,sin,cos,abs,atan2,PI}=Math
const approach=(a,b,r)=>a+atan2(sin(b-a),cos(b-a))*min(1,r)
const cog=s=>gear(s,0,0,0,.34)
const lit=(s,c)=>{s.lit=true;s.ball(0,0,0,1,1,1,c,null,6)}
const bolt=s=>{s.lit=true;s.box(0,0,0,.058,.058,1,'fff3aa',0)}
const mark=s=>{s.lit=true;for(const i of both)s.box(i*.124,0,0,.128,.038,.404,'ff892f',0,[0,-i*.79,0])}
const bar=s=>{s.lit=true;s.box(0,0,0,.73,.064,.066,'ff5358',0)}
const halo=s=>{s.lit=true;s.ring(0,0,0,.832,.058,gold,null,20)}
const tick=s=>{s.lit=true;s.box(0,0,0,.233,.093,.127,'ffdd62')}
const last=s=>{s.lit=true;s.box(0,0,0,.246,.102,.14,'ff6738')}
const rotor=s=>{for(const a of [0,PI/2])s.box(0,0,0,.143,.061,1.593,ink,.018,[0,a,0])}
const ridge=s=>{for(const a of both)s.ball(a*.191,.111,0,.487,.334,.453,'9e653a',null,6)}
const plank=s=>{
  s.box(0,.384,0,1.429,.133,.117,'e6a467',.032)
  for(const a of both)s.box(a*.557,.288,0,.166,.563,.166,'b36c39',.041)
}
export function figureView(stage,S,k){
  const p=paint(stage),kings=[],cache=new Map(),guns=new Map()
  const draft=blueprint(stage.scene),showtime=celebration(p),pieces=breakup(p)
  const parts=[],rays=[],free=[],lids=[0,0,0,0]
  let world,cx,cy,dt,t,sky,nearX,nearZ,rangeX,rangeZ,lastSky,seen=0,animals=0,stress=0
  const low=new T.Vector3(),high=new T.Vector3(),ray=new T.Vector3()
  let midX=0,midZ=0,castleScale=1
  const local=(x,z)=>sky||abs(x-midX)<rangeX&&abs(z-midZ)<rangeZ
  // 画面の対角を地面に戻す。海岸で追従が止まっても、見える方の木を消さない。
  function windowOnField(cam){
    if(sky)return
    cam.updateMatrixWorld()
    ray.set(0,0,-1).transformDirection(cam.matrixWorld)
    if(Math.abs(ray.y)<.001){midX=nearX;midZ=nearZ;rangeX=rangeZ=Infinity;return}
    low.set(-1,-1,0).unproject(cam)
    high.set(1,1,0).unproject(cam)
    for(const point of [low,high])point.addScaledVector(ray,-point.y/ray.y)
    rangeX=abs(high.x-low.x)*.5+3.5
    rangeZ=abs(high.z-low.z)*.5+6
    midX=(high.x+low.x)*.5
    midZ=(high.z+low.z)*.5
  }
  const cover=(x,z,r)=>!sky&&abs(nearX-x)<r&&z>nearZ&&z-nearZ<r*2.28
  const build=m=>(world=buildField(stage.scene,m,p))
  function reset(){
    cx=S.map.cx;cy=S.map.cy
    cache.clear();guns.clear();lids.fill(0);parts.length=rays.length=0
    seen=animals=0;castleScale=1
    draft(null);S.blueprint=null;showtime.reset();pieces.reset()
  }
  function puff(x,z,c,n=6,kind='spark'){
    if(!local(x,z))return
    for(let i=0;i<n&&parts.length<48;i++){
      const v=i*2.4+t,u=1+i%3*.57
      parts.push(Object.assign(free.pop()||{},{x,z,y:.57,vx:sin(v)*u,vz:cos(v)*u,vy:1.9+i%5*.59,
        color:c,life:kind==='spark'?.24:.71,kind,angle:v}))
    }
  }
  function fx(s){
    const quiet=pieces.crowded()
    for(const e of s.ev){
      const x=e.x-cx,z=e.y-cy
      if(e.k==='build')puff(x,z,mint,9)
      if(e.k==='hurt')puff(x,z,red,13)
      if(e.k==='dep'&&(!sky||!e.wild)||!sky&&['pop','hit','pulse','fix'].includes(e.k))puff(x,z,lemon,4)
      if(!sky&&!quiet&&e.k==='wild')puff(x,z,WILD[e.id][1],3,e.id===10?'cotton':'nut')
      if(!sky&&!quiet&&e.k==='die'&&!toyOf[e.kind]&&e.kind!==2)puff(x,z,gold,3)
    }
    if(!sky)for(const h of s.shots){
      const x=h.x-cx,z=h.y-cy,u=h.ex-cx,v=h.ey-cy
      if(rays.length>=TUNE.shotMax)break
      if(!local(x,z)&&!local(u,v))continue
      if(!quiet&&parts.length<20)puff(u,v,lemon,2)
      rays.push({x:(x+u)/2,z:(z+v)/2,yaw:atan2(u-x,v-z),len:hypot(x-u,v-z),life:.102})
    }
    for(let i=rays.length-1;i>=0;i--){
      const r=rays[i]
      p.at(r.x,.833,r.z,r.yaw,1,0,0,1,1,r.len)
      p.add('ray',bolt)
      if((r.life-=dt)<=0)rays.splice(i,1)
    }
    for(let i=parts.length-1;i>=0;i--){
      const b=parts[i],sz=min(1,b.life*6)
      b.x+=dt*b.vx;b.z+=dt*b.vz;b.y+=dt*b.vy;b.vy-=dt*11;b.angle+=dt*8
      p.at(b.x,max(.095,b.y),b.z,b.angle,sz,b.angle,b.angle*.4)
      if(b.kind==='nut')p.add('nut'+b.color,s=>{
        s.cyl(0,0,0,.207,.08,b.color,null,0,6);s.cyl(0,.07,0,.075,.086,ink,null,0,6)
      })
      else if(b.kind==='gear')p.add('cog',cog,0,0,0,0,.55)
      else p.add('spark'+b.color,s=>lit(s,b.color),0,0,0,0,b.kind==='cotton'?.26:.137)
      if((b.life-=dt)<=0){free.push(b);parts.splice(i,1)}
    }
    s.ev.length=0
  }
  function grounds(sim){
    const s=sim.s,m=S.map,lane=sim.trip.lane()
    const paths=sim.raids.trails(),warn=sim.raids.warning()
    const wind=entrance(sim)
    const nest=m.nodes[lane+1],rattle=wind&&!reduced?.matches ? .086*sin(t*35) : 0
    if(local(0,-1.3)){
      const tucked=cover(0,-1.3,2.58)
      castleScale+=(1-castleScale-(tucked?.62:0))*min(1,dt*14)
      const scale=sky?1:castleScale
      p.shade(0,-1.3,3.38*scale)
      for(const i of both){
        p.shade(i*2.69,-.23,.893)
        p.shade(i*2.51,2.31,.37)
        p.shade(i*2.51,-2.31,.37)
      }
      p.at(0,.048,-1.3,0,scale)
      p.add('castle',castle);baseSigns(p,sim,m,t,sky)
      p.add('clock',hands,0,2.535,1.201,0,1,0,-t*.47)
      p.add('flag',flag,0,5.09,-.25,.201*sin(3*t))
      p.add('cog',cog,0,1.425,1.565,0,.757,0,t)
      if(!sky)for(const i of both){
        const u=(t*.68+(i>0?.47:0))%1
        p.add('steam',b=>b.ball(0,0,0,.45,.38,.45,ivory),i*.64+.41*u,3.27+1.32*u,-1.26,.1,sin(PI*u))
      }
    }
    for(const o of world.props){
      if(!local(o.x,o.z))continue
      if(o.kind){
        const size=o.scale*(cover(o.x,o.z,1.31)?.38:1)
        if(!sky)p.shade(o.x,o.z,1.08*size)
        p.at(o.x,.007,o.z,0,size)
        p.add("landmark"+o.kind,b=>landmark(b,o.kind))
        continue
      }
      const rare=o.res,type=o.type
      const scale=o.scale*(cover(o.x,o.z,1)?.49:1)
      if(!sky||o.res)p.shade(o.x,o.z,.812*scale)
      const dig=rare&&!sky&&hypot(o.x-nearX,o.z-nearZ)<TUNE.mineReach
      const twist=dig?max(0,s.mineCd/TUNE.mineCd):0
      const tremble=rattle&&hypot(o.x+cx-nest.x,o.z+cy-nest.y)<6?rattle:0
      p.at(o.x,.014+twist*.23+abs(tremble),o.z,rare?.29+twist*1.38:o.angle,scale,0,tremble)
      if(rare)p.add('res'+type,b=>resource(b,type))
      else p.add('prop'+type,b=>grove(b,type))
    }
    for(let i=0;i<4;i++){
      const n=m.nodes[i+1],x=n.x-cx,z=n.y-cy
      const launch=s.trip.arena===i&&s.t>=s.trip.arrival&&s.t-s.trip.arrival<.86
      const open=launch||!!(s.run.gates&(1<<i))
      const winding=warn&(1<<i)
      const spring=wind&&lane===i
      const target=spring?.224+rattle:open?1:winding?.22:0
      lids[i]+=(target-lids[i])*min(1,dt*(launch?22:8))
      if(!local(x,z))continue
      const done=sim.trip.cleared(i),color=done?mint:region[['','lava','ice','jungle','ruins'].indexOf(n.biome)]
      p.shade(x,z,1.97)
      p.at(x,.018,z,atan2(-x,-z),cover(x,z,1.4)?.55:sky?1.29:1,0,spring?rattle*.61:0)
      p.add('box'+color,b=>chest(b,color,false))
      p.add('lid'+color,b=>chest(b,color,true),0,1.128,-.878,0,1,-lids[i]*1.823)
      if(launch||spring)p.add('halo',halo,0,1.317,0,0,1.93+.17*sin(9*t))
      if(!done&&(!sky||open))for(let j=0;j<4;j++){
        const a=PI*j*.5+t*.57,u=(j*.238+t*.35)%1
        p.add('mote'+color,b=>b.cone(0,-.143,0,.227,.042,.286,color,5),
          2.45*sin(a),.293+u*1.71,2.45*cos(a),a,1.15*sin(PI*u),j+t*2,t)
      }
      if(done)p.add('flag',flag,0,2.027,0)
      else if(s.trip.wounds[i]&&sim.posts.damage(i)>0){
        p.at(x,sky?4.15:3.11,z,sky&&innerWidth>innerHeight?PI/2:0,sky?3.5:2.2)
        p.add('hp',bar,0,0,0,0,1,0,0,max(.01,1-sim.posts.damage(i)/TUNE.bossHp[s.cores]),1,1)
      }
    }
    for(const c of s.farm.camps){
      if(sky&&c.kind<6)continue
      const x=c.x-cx,z=c.y-cy
      if(!local(x,z))continue
      p.at(x,.024,z,c.angle||0)
      p.add('fence',plank,0,0,-1.49)
      if(!sky)p.add('nest',b=>{
        for(let i=0;i<8;i++)b.ball(1.526*sin(i*PI/4),.051,1.51*cos(i*PI/4),.42,.147,.32,i%2?'ddd093':'eebb77',null,5)
      })
    }
    if(!sky)for(let j=0;j<4;j++)if(paths&(1<<j))for(let i=0;i<10;i++){
      const road=sim.enemyRoad+j,r=6+i*3-(reduced?.matches?0:(t*2)%3)
      if(r>m.roads[road].pts.length-1)break
      const [x,y]=sim.at(road,r),[u,v]=sim.at(road,r-.65)
      if(!local(x-cx,y-cy))continue
      p.at(x-cx,.085,y-cy,atan2(u-x,v-y),sky?1.87:1)
      p.add('route',mark)
    }
    sim.resNodes.forEach((n,i)=>{
      const x=n.x-cx,z=n.y-cy
      if(!local(x,z))return
      p.at(x,.057,z)
      for(let j=0;j<s.piles[i];j++)p.add('res'+n.res,b=>resource(b,n.res),j%3*.503-.503,.245*Math.floor(j/3),0,0,.487)
    })
  }
  function army(sim,e){
    const x=e.x-cx,z=e.y-cy,cap=e.cap,boss=e.kind===2
    if(sky&&!cap&&!boss)return
    seen++
    const [nx,ny]=sim.at(e.r,max(0,e.p-.85))
    const a=sim.s.trip,w=boss&&a.warning
    const angle=w?atan2(w.x-e.x,w.y-e.y):boss?atan2(sim.s.run.heroX-e.x,sim.s.run.heroY-e.y):e.face??atan2(nx-e.x,ny-e.y)
    let q=cache.get(e.id)
    if(!q){
      q={angle,hp:e.hp,hit:0,phase:e.id*1.16,impact:a.impact?.id,slam:0,cap,boss,material:toyOf[e.kind]?.material}
      cache.set(e.id,q)
    }
    q.x=x;q.z=z;q.shown=true
    if(e.hp<q.hp)q.hit=.154
    q.hp=e.hp;q.hit=max(0,q.hit-dt)
    if(!boss||!q.slam||e.freeze)q.angle=approach(q.angle,angle,dt*11)
    if(!e.freeze)q.phase+=dt*(boss?4.7:e.kind===1?12:8)
    if(!local(x,z))return
    const sz=(sky?1.55:1)*(boss?.696:cap?1.285:e.child?.581:e.kind===1?.837:.873)
    p.shade(x,z,(boss?2.014:.724)*sz)
    if(e.dig){p.at(x,.045,z,q.angle);p.add('dig',ridge);return}
    const swing=sin(q.phase),hop=e.leap>0?.87*sin(e.leap/.94*PI):.073*abs(swing)
    const lift=e.air>0?2.9*e.air/sim.events.drop:e.kind===5&&!cap?.broken?.62+.122*sin(4*t):0
    const push=Number.isFinite(e.push)?e.push:q.angle+PI
    const y=.066+(boss?showtime.lift(e):hop+lift),snap=showtime.hit(e)
    p.at(x+sin(push)*q.hit,y,z+cos(push)*q.hit,q.angle,sz,e.tell?-.32:0,
      q.hit*1.03+(cap?.weak?.11*sin(t*17):0),1+q.hit+snap,1-q.hit-snap,1+q.hit+snap)
    if(boss){
      const id=royalId(sim.regions[e.r-sim.enemyRoad]),slot=id*2+Number(sky)
      const model=kings[slot]??=makeRoyal(id,sky)
      if(a.impact?.id!==q.impact){q.slam=.645;q.impact=a.impact?.id}
      // 振りかぶりは予告の間だけ。雷で中断されたら着弾モーションも止める。
      if(e.freeze)q.slam=0
      const action=w?.644*(1-w.left/w.duration):q.slam
      model.pose(t,q.phase,e.freeze?0:1,action||0,0)
      if(q.slam>0&&(q.slam+=dt)>1.21)q.slam=0
      p.watch(sky?'map':'boss')
      p.rig('royal'+slot,model)
      p.watch()
      showtime.armor(e,q,slot,model,sz,dt)
      if(a.opening)p.add('weakSpot',b=>gear(b,0,0,0,.53,mint),0,3.494,.948,0,1.06+.13*sin(t*9),-.7,t*2)
      if(e.hp<=e.max*TUNE.bossRage)p.add('halo',halo,0,.073,0,0,2.64+.21*sin(10*t))
    }else{
      const style=e.style||(e.kind===3?'guard':e.kind===1?'spring':'soldier')
      const soldierLike=['soldier','medic','guard'].includes(style)
      pieces.track(e.id,sky?'map':cap?'captain':'enemy',x,z)
      if(cap){
        p.add('officer'+e.kind,b=>leader(b,e.kind))
        dress(p,e,t)
      }else p.add('army'+style,b=>soldierLike?soldier(b,style):runner(b,style))
      if(e.event||e.air||e.sack)outfit(p,sim,e,reduced?.matches?0:t)
      if(e.kind!==8)for(const i of both){
        p.add('boot',boot,i*.145,.135+max(0,i*cos(q.phase))*.081,.045+i*swing*.117)
        if(cap||soldierLike)p.add('mitten',mitten,i*(cap?.388:.33),.509,0,0,1,i*swing*.634)
      }
      if(e.kind===4||style==='mouse'||(!cap&&soldierLike))p.add('key',key,0,.507,-.424,0,cap?1.4:.92,0,q.phase*.48)
      p.watch()
    }
    if(e.freeze)p.add('frozen',b=>b.ring(0,0,0,.7,.082,aqua),0,.245,0,0,boss?2.65:1)
    if(e.hp<e.max){
      p.at(x,y+sz*(boss?4.442:cap?1.862:1.54),z,sky&&innerWidth>innerHeight?PI/2:0,boss?2.3:1)
      p.add('hp',bar,0,0,0,0,1,0,0,max(.01,e.hp/e.max),1,1)
    }
  }
  function wildlife(c){
    for(const e of c.toys){
      const x=e.x-cx,z=e.y-cy,id=c.kind
      if(!local(x,z)||(!sky&&c.cold&&id<12))continue
      if(e.scout===false&&!e.fleeing&&e.hp===e.max){
        p.at(x,.035,z,0,1,0,.15*sin(3*t))
        p.add('leaves',b=>{
          for(let i=-1;i<=1;i++)b.ball(i*.16,.19,i*.024,.21,.57,.22,i?'65a944':'b7d954',[0,0,-i*.53],5)
        })
        continue
      }
      animals++
      const scale=(id===12?1.68:id>=13?1.3:e.scout&&!e.fleeing?.83:id===0?.68:id>=6?1.08:.9)*(sky?1.62:1)
      const hit=e.hit||0,flying=id===4||id===14
      p.shade(x,z,.824*scale)
      p.at(x,.07+(flying?.82:.08)+sin(8*t+id)*.076,z,e.face||0,scale,e.tell?-.29:0,
        e.freeze?.24:.061*sin(7*t),1+hit,1-hit,1+hit)
      pieces.track(e,'wild',x,z)
      p.add('wild'+id+'-'+(id===13&&e.slot?1:0),b=>wild(b,id,e.slot))
      if(id===4)p.add('rotor',rotor,0,1.19,0,t*19)
      if(!id)p.add('key',key,0,.453,-.398,0,1,0,t*4)
      p.watch()
      if(!id&&e.scout&&!e.fleeing){
        p.add('resiron',b=>resource(b,'iron'),-.09,.05,.64+.07*sin(t*3),t,.47,t*3)
      }
    }
  }
  function machines(sim){
    const s=sim.s
    const show=(id,o,level,working=true)=>{
      const x=o.x-cx,z=o.y-cy
      if(!local(x,z))return
      p.shade(x,z,.978)
      p.at(x,.067,z,0,(sky?1.532:1)*(1+.049*(level-1))*(cover(x,z,1)?.51:1))
      p.add('station'+id,b=>facility(b,id))
      if(o.mod)p.add('mod'+o.mod,b=>b.ring(0,0,0,.766,.063,o.mod===1?gold:mint),0,.172,0)
      if(id===7)p.add('clock',hands,0,1.468,.393,0,.853,0,-t*1.3)
      else if([5,11,12,17,23,26].includes(id)){
        const run=working&&!reduced?.matches
        p.add('cog',cog,0,.85,id===5?.304:.572,0,.715,0,run?t*1.58:0)
        if(run&&(id===5||id===12)){
          for(let j=0;j<2;j++){
            const u=(t*.84+j*.5+x*.37+z*.17+100)%1
            p.add('steam',b=>b.ball(0,0,0,.45,.38,.45,ivory),.26+.36*u,1.74+u,-.18,0,Math.sin(Math.PI*u)*.83)
          }
        }
      }
    }
    for(const rig of s.trip.rigs)show(5,sim.resNodes[rig.node],rig.level,s.run.stock[rig.node]>0||rig.level>=5)
    for(const f of s.run.stations)show(f.id,f,f.level)
    for(const o of s.traps){
      p.at(o.x-cx,.053,o.y-cy);p.add('trap'+o.kind,b=>trap(b,o.kind||0))
    }
    for(const q of guns.values())q.shown=false
    for(const o of s.turrets){
      const x=o.x-cx,z=o.y-cy,type=o.type
      if(!local(x,z))continue
      const id=turretKey(o)
      const q=guns.get(id)||{size:.43,a:o.a}
      guns.set(id,q);q.shown=true
      q.size=min(1.07,q.size+dt*4.25);q.a=approach(q.a,o.a,dt*19)
      const r=max(0,((o.flash||0)-.08)/.16)
      const size=q.size*(sky?1.59:1)*(type>0&&sim.industry.aura(15,o)?1.4:1)
      p.shade(x,z,.815*size)
      p.at(x,.062,z,q.a,size,0,o.broken?1.057:0)
      if(type)pieces.track(id,null,x,z)
      p.add('base'+type,b=>gunBase(b,type))
      p.add('gun'+type,b=>turret(b,type),0,type===-1?.559:.735,-r*.176,0,1,-r*.167,o.jam?.67:o.ink?-.3:0)
      p.watch()
      const rank=type>0?gunRank(s,type-1):0
      if(o.up||rank)p.add('halo',halo,0,.331,0,0,.689)
      if(rank>=TUNE.customAt)for(const i of both)
        p.add('wing',b=>b.box(0,0,0,.156,.383,.582,lemon,.073),i*.405,.749,-.126,0,1,-.38,-i*.219)
      if(rank===TUNE.rankMax)for(const i of both)
        p.add('wingTip',b=>b.box(0,0,0,.172,.12,.593,ivory,.043),i*.459,.98,-.218,0,1,-.38,-i*.219)
      if(r>.26)p.add('flash',b=>lit(b,'fff5a3'),0,.882,type===8?1.131:.864,0,r*.429)
      // 残り5秒で台座の目盛りが一つずつ外れる。照準につられて回さない。
      const left=o.expires-s.t
      if(type>0&&left<=5&&left>0){
        p.at(x,.126,z,0,size)
        for(let i=0;i<Math.ceil(left);i++){
          const a=(i-2)*.55
          p.add(left<=2?'lastTick':'fuseTick',left<=2?last:tick,.685*sin(a),0,.685*cos(a),a)
        }
      }
    }
    for(const [id,q] of guns)if(!q.shown)guns.delete(id)
  }

  function draw(sim,delta,beaver,overview){
    const s=sim.s
    dt=delta;t=S.time;sky=overview
    p.scenery.userData.focus.value=sky?0:S.battleFocus??Number(inCombat(s,k.x,k.y))
    nearX=k.x-cx;nearZ=k.y-cy
    if(lastSky!==sky){parts.length=rays.length=0;cache.clear();lastSky=sky}
    windowOnField(stage.cam)
    p.rimPlane()
    seen=animals=0
    pieces.start(s,sky)
    showtime.start(sim,dt,sky,S.map)
    grounds(sim);hatches(p,sim,S.map,local)
    festival(p,sim,cx,cy,local,reduced?.matches?0:t)
    footRing(p,nearX,nearZ,t,sky);hero(p,k,nearX,nearZ,t,sky,s.trip.hero,S.skin||0)
    for(const m of k.mates)if(local(m.x-cx,m.y-cy))pal(p,m,m.x-cx,m.y-cy,t,m.busy?1:k.moving,s.bv.carry,s.bv.res)
    if(!sky)for(const c of s.farm.camps)wildlife(c)
    if(s.farm.big)wildlife(s.farm.big)
    for(const q of cache.values())q.shown=false
    for(const e of s.enemies)army(sim,e)
    for(let i=0;i<stress&&!sky;i++){
      const z=nearZ-5+Math.floor(i/8)*1.33
      army(sim,{id:100000+i,r:0,p:5,face:sin(i+t),kind:i%4===1?1:0,style:['soldier','spring','guard','mouse'][i%4],
        x:cx+nearX+(i%8-3.5)*1.06,y:cy+z,hp:1,max:1})
    }
    for(const [id,q] of cache)if(!q.shown){
      if(q.boss&&sim.trip.cleared(q.road-sim.enemyRoad)&&local(q.x,q.z)){
        showtime.dismantle(q);puff(q.x,q.z,gold,8,'gear')
      }else if(q.cap&&s.ev.some(e=>e.k==='die'&&e.id===id))puff(q.x,q.z,gold,4,q.material==='cloth'?'cotton':'gear')
      cache.delete(id)
    }
    draft(sky&&!s.phase&&S.blueprint?.selection===S.card?S.blueprint:null)
    showtime.finish(dt,sky)
    machines(sim);pieces.finish(dt);fx(s);p.flush()
  }
  return {build,reset,draw,loadTest:n=>{stress=min(64,max(0,n|0))},
    count:()=>({enemies:seen,wild:animals,parts:parts.length,loose:pieces.count(),rays:rays.length,turrets:guns.size,stress})}
}
