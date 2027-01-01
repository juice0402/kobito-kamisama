import {tracers} from './shots.js'
import {gestures} from './gestures.js'
import {entrances} from './entrances.js'
import {barrel,recoil} from './impacts.js'
import {appliances,companions,status} from './gearView.js'
// 表示専用。戦闘・移動・抽選・便りには書き込まない。
import {thicket} from './gardens.js'
import {tide} from './coast.js'
import {atmosphere} from './atmosphere.js'
import {airmailView} from './airmail.js'
import {runDistricts} from './districts.js'
import {outdoor,crank,clockBunny} from './fieldLife.js'
import {celebration} from './celebration.js'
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
import {actionParts,field,fight,health} from './duel.js'
import {flight} from '../royalMoves.js'
import {buildField,fieldPlan,grove,resource} from './field.js'
import {harvest,mound,CHIP} from './harvest.js'
import {kinds} from './kinds.js'
const MARK=kinds('landmark',landmark),HEAP=kinds('heap',(b,t)=>mound(b,t,false)),DRY=kinds('heapDry',(b,t)=>mound(b,t,true)),BUSH=kinds('propBush',(b,t)=>{grove(b,t);thicket(b,t)}),PROP=kinds('prop',grove)
import {hatches} from './harbor.js'
import {festival,outfit} from './festival.js'
import {baseSigns} from './base.js'
import {hero,footRing} from './cast.js'
import {boot,mitten,key,dress} from './toys.js'
import {poseWild} from './wildToys.js'
import {bodyFor,reserveArmy} from './army.js'
import {castle,hands,flag,gunBase,turret,facility} from './workshop.js'
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
const {min,max,hypot,sin,cos,abs,atan2,PI}=Math
const approach=(a,b,r)=>a+atan2(sin(b-a),cos(b-a))*min(1,r)
const cog=s=>gear(s,0,0,0,.34)
const lit=(s,c)=>{s.lit=true;s.ball(0,0,0,1,1,1,c,null,6)}
const mark=s=>{s.lit=true;for(const i of both)s.box(i*.124,0,0,.128,.038,.404,'ff892f',0,[0,-i*.79,0])}
const halo=s=>{s.lit=true;s.ring(0,0,0,.832,.058,gold,null,20)}
const tick=s=>{s.lit=true;s.box(0,0,0,.233,.093,.127,'ffdd62')}
const last=s=>{s.lit=true;s.box(0,0,0,.246,.102,.14,'ff6738')}
const ridge=s=>{for(const a of both)s.ball(a*.191,.111,0,.487,.334,.453,'9e653a',null,6)}
const pebble=s=>s.ball(0,.051,0,.42,.147,.32,'ecd098',null,5)
const plank=s=>{
  s.box(0,.384,0,1.429,.133,.117,'e6a467',.032)
  for(const a of both)s.box(a*.557,.288,0,.166,.563,.166,'b36c39',.041)
}
export function figureView(stage,S,k){
  const p=paint(stage),kings=[],cache=new Map(),guns=new Map()
  const draft=blueprint(stage.scene),showtime=celebration(p),pieces=breakup(p),digs=harvest()
  const reserve=typeof requestAnimationFrame==='function'?reserveArmy(p):null
  const parts=[],rays=tracers(stage.scene),free=[],moves=gestures(),enter=entrances(p)
  let action
  let world,cx,cy,dt,t,sky,nearX,nearZ,rangeX,rangeZ,lastSky,patrolling=[],seen=0,animals=0,stress=0
  const low=new T.Vector3(),high=new T.Vector3(),ray=new T.Vector3()
  let midX=0,midZ=0,castleScale=1
  const local=(x,z)=>sky||abs(x-midX)<rangeX&&abs(z-midZ)<rangeZ
  // 風に乗る折り紙の最大の横移動は約2マス、画面上への浮き上がりは約4マス。
  const air=atmosphere(stage.scene,p,(x,z)=>abs(x-midX)<rangeX-1.35&&abs(z-midZ)<rangeZ-1.5)
  // 画面の対角を地面に戻す。海岸で追従が止まっても、見える方の木を消さない。
  function windowOnField(cam){
    cam.updateMatrixWorld()
    world.windowOnField(cam,sky)
    if(sky)return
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
  const plan=m=>fieldPlan(stage.scene,m,p)
  const build=(m,job)=>(world=buildField(stage.scene,m,p,job))
  function reset(){
    reserve?.reset()
    cx=S.map.cx;cy=S.map.cy
    cache.clear();guns.clear();parts.length=0;rays.reset();moves.reset()
    seen=animals=0;castleScale=1
    draft(null);S.blueprint=null;showtime.reset();pieces.reset();digs.reset()
  }
  function puff(x,z,c,n=6,kind='spark'){
    if(!local(x,z))return
    for(let i=0;i<n&&parts.length<48;i++){
      const v=i*2.4+t,u=1+i%3*.57
      parts.push(Object.assign(free.pop()||{},{x,z,y:.57,vx:sin(v)*u,vz:cos(v)*u,vy:1.9+i%5*.59,
        color:c,life:kind==='spark'?.24:.71,kind,angle:v}))
    }
  }
  function fx(s,sim){
    const quiet=pieces.crowded()
    for(const e of s.ev){
      const x=e.x-cx,z=e.y-cy
      if(e.k==='build')puff(x,z,mint,9)
      if(e.k==='splinter'&&!sky&&!reduced?.matches)puff(x,z,'cf8b5b',quiet?2:6,'nut')
      if(e.k==='hurt')puff(x,z,red,13)
      if(e.k==='dep'&&(!sky||!e.wild)||!sky&&['pulse','fix'].includes(e.k))puff(x,z,lemon,4)
      // 掘るたびに資源の色のかけら。1こ出たら多めに飛ばし、かけらを荷台へ送る（harvest.js）。
      if(!sky&&e.k==='hit'){puff(x,z,CHIP[e.res],quiet?1:3,'nut');digs.hit()}
      if(!sky&&e.k==='pop'){puff(x,z,CHIP[e.res],quiet?2:6,'nut');digs.hit()}
      if(!sky&&!quiet&&e.k==='wild')puff(x,z,WILD[e.id][1],3,e.id===10?'cotton':'nut')
      if(!sky&&!quiet&&e.k==='die'&&!toyOf[e.kind]&&e.kind!==2)puff(x,z,gold,3)
    }
    if(!sky)rays.draw(s.shots,dt,cx,cy,local,quiet,reduced?.matches,sim.gadgets.contacts)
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
    const s=sim.s,m=S.map,paths=sim.raids.trails()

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
    const vein=sky||s.phase?null:sim.vein(k.x,k.y)
    world.forest(stage.cam,sim.life,sky)
    for(const o of sky?world.heaps:world.props){
      if(!local(o.x,o.z)||sim.life.gone(o.chip))continue
      if(o.kind){
        const size=o.scale*(cover(o.x,o.z,1.31)?.38:1)
        if(!sky)p.shade(o.x,o.z,1.08*size)
        p.at(o.x,.007,o.z,0,size)
        const q=MARK(o.kind);p.add(q[0],q[1])
        continue
      }
      const rare=o.res,type=o.type
      // ネジの山は、のこりが減るほど低くなる。かれたら さびた色（手で端材は拾える）。
      const left=rare?digs.left(sim,o.node??=sim.resNodes.findIndex(n=>n.id===o.site)):1
      const scale=o.scale*(cover(o.x,o.z,1)?.49:1)*(rare?.62+.38*left:1)
      if(!sky||o.res)p.shade(o.x,o.z,.812*scale)
      // いま掘っている山だけが、掘るたびに ぐっとつぶれて、ぷるんともどる（資源は harvest.js が手前へ放り出す）。
      const dig=rare&&vein&&abs(o.x-vein.x+cx)<.01&&abs(o.z-vein.y+cy)<.01
      const beat=dig?max(0,s.mineCd/TUNE.mineCd):0,sway=.14*beat*sin(beat*11)
      p.at(o.x,.014,o.z,rare?o.x*5+o.z*3+sway:o.angle,scale,0,0,1+.2*beat,1-.34*beat,1+.2*beat)
      const q=rare?(left?HEAP:DRY)(type):o.cluster&&!sky?BUSH(type):PROP(type)
      p.add(q[0],q[1])
    }
    for(const c of s.farm.camps){
      if(sky&&c.kind<6)continue
      const x=c.x-cx,z=c.y-cy
      if(!local(x,z))continue
      const {angle,stones}=world.border(c)
      if(angle!==null){p.at(x,.024,z,angle);p.add('fence',plank,0,0,-1.49)}
      if(!sky)for(const stone of stones){
        p.at(stone.x,.024,stone.z,0,stone.size)
        p.add('nest',pebble)
      }
    }
    if(!sky)for(let j=0;j<4;j++)if(paths&(1<<j))for(let i=0;i<10;i++){
      const road=sim.enemyRoad+j,r=6+i*3-(reduced?.matches?0:(t*2)%3)
      if(r>m.roads[road].pts.length-1)break
      const [x,y]=sim.at(road,r),[u,v]=sim.at(road,r-.65)
      if(!local(x-cx,y-cy))continue
      p.at(x-cx,.085,y-cy,atan2(u-x,v-y),sky?1.87:1)
      p.add('route',mark)
    }
    digs.piles(p,sim,cx,cy,local,sky,resource)
  }
  function army(sim,e){
    const x=e.x-cx,z=e.y-cy,cap=e.cap,boss=e.kind===2
    if(sky&&!cap&&!boss)return
    seen++
    // 普通の兵は、画面に近づくまでは関節・歩幅・分解用の姿勢を作らない。
    if(!boss&&!cap&&!local(x,z))return
    const a=sim.s.trip,w=boss&&a.warning
    // 道を離れた兵の向きは既に決まっている。未設定の時にだけ道の接線を求める。
    let angle=e.duel?.face??(w?atan2(w.x-e.x,w.y-e.y):boss?atan2(sim.s.run.heroX-e.x,sim.s.run.heroY-e.y):e.face)
    if(angle==null){
      const [nx,ny]=sim.at(e.r,max(0,e.p-.85))
      angle=atan2(nx-e.x,ny-e.y)
    }
    let q=cache.get(e.id)
    if(!q){
      q={angle,hp:e.hp,hit:0,phase:e.id*1.16,impact:a.impact?.id,slam:0,cap,boss,material:toyOf[e.kind]?.material}
      if(!boss)q.body=bodyFor(e.kind,cap,e.style)
      cache.set(e.id,q)
    }
    q.x=x;q.z=z;q.shown=true
    recoil(q,e,dt,sky||reduced?.matches,sim.s.shots,sim.gadgets.contacts)
    if(w?.move)q.angle=angle
    else if(q.angle!==angle&&(!boss||!q.slam||e.freeze))q.angle=approach(q.angle,angle,dt*11)
    if(!e.freeze)q.phase+=dt*(boss?3.9+2*(e.duel?.pace||0):e.sprint>0?19:e.kind===1?12:e.march?11:8)
    if((boss||cap)&&!local(x,z))return
    const sz=(sky?1.55:1)*(boss?.696:cap?1.285:e.child?.581:e.kind===1?.837:.873)
    const arrival=enter.troop(e,q,x,z)
    p.shade(x,z,(boss?2.014:.724)*sz*(1-.29*arrival.rise))
    if(e.dig){p.at(x,.045,z,q.angle);p.add('dig',ridge);return}
    const swing=sin(q.phase),hop=e.leap>0?.87*sin(e.leap/.94*PI):.073*abs(swing)
    const lift=e.bubble>sim.s.t?.53:e.air>0?2.9*e.air/sim.events.drop:e.kind===5&&!cap?.broken?.62+.122*sin(4*t):0
    const push=Number.isFinite(e.push)?e.push:q.angle+PI
    const f=reduced?.matches?0:flight(w),spin=w?.move===7?TAU*f:0
    const y=.066+(boss?showtime.lift(e)+(w?.move===2?2.36*sin(PI*f):0):hop+lift+arrival.rise),snap=showtime.hit(e)+arrival.squeeze
    p.at(q.hit?x+sin(push)*q.hit:x,y,q.hit?z+cos(push)*q.hit:z,q.angle+spin,sz*arrival.size,(e.tell?-.32:e.sprint>0?.28:0)+arrival.pitch,
      q.hit*1.03+(cap?.weak?.11*sin(t*17):0)+arrival.roll,1+q.hit+snap,1-q.hit-snap,1+q.hit+snap)
    if(boss){
      fight(p,kings,sim,e,q,showtime,sky,sz,dt,t,reduced?.matches)
      if(a.opening)p.add('weakSpot',b=>gear(b,0,0,0,.53,mint),0,3.494,.948,0,1.06+.13*sin(t*9),-.7,t*2)
    }else{
      const body=q.body
      pieces.track(e.id,sky?'map':cap?'captain':'enemy',x,z)
      p.add(body.id,body.build)
      if(cap)dress(p,e,t)
      if(e.event||e.air||e.sack||arrival.fold<1)outfit(p,sim,e,reduced?.matches?0:t,arrival.fold)
      if(e.kind!==8){
        const step=cos(q.phase)
        for(const i of both){
          p.add('boot',boot,i*.145,.135+max(0,i*step)*.081+.125*arrival.reach,.045+i*swing*.117)
          if(cap||body.arms)p.add('mitten',mitten,i*(cap?.388:.33),.509,0,0,1,i*swing*.634,i*arrival.reach*1.15)
        }
      }
      if(body.wind)p.add('key',key,0,.507,-.424,0,cap?1.4:.92,0,q.phase*.48+arrival.spin)
      actionParts(p,e,reduced?.matches?0:t)
      if(cap)crank(p,sim,e,reduced?.matches?0:t)
      p.watch()
    }
    if(!sky)status(p,e,sim.s.t)
    // 凍結・怒りの輪はジャンプ、のけぞり、回転から独立させる。
    const rage=boss&&e.hp<=e.max*TUNE.bossRage
    if(e.freeze||rage)p.at(x,.061,z,0,sz)
    if(rage)p.add('halo',halo,0,0,0,0,2.64+.21*sin(10*t),0,0,1,.08,1)
    if(e.freeze)p.add('frozen',b=>b.ring(0,0,0,.7,.082,aqua),0,0,0,0,boss?2.65:1,0,0,1,.07,1)
    // 歩幅に合わせてバーを上下させない。跳躍や飛行、ボスの登場は本体に追従する。
    health(p,x,boss||e.leap>0?y:.066+lift+arrival.rise,z,sz,e.hp/e.max,sky,boss?2:cap?e.kind:0,e.style)
  }
  function wildlife(c){
    for(const e of c.toys){
      const x=e.x-cx,z=e.y-cy,id=c.kind
      if(!local(x,z)||(!sky&&c.cold&&id<12))continue
      const arrival=enter.wild(c,e,x,z,t)
      if(!arrival)continue
      animals++
      const scale=(id===12?1.68:id>=13?1.3:e.scout&&!e.fleeing?.83:id===0?.68:id>=6?1.08:.9)*(sky?1.62:1)
      const hop=(e.rover||e.flee)&&!e.freeze&&!reduced?.matches?.27*abs(sin(t*10)):0
      const hit=(e.hit||0)+arrival.squeeze,flying=id===4||id===14
      p.shade(x,z,.824*scale*(1-.29*arrival.rise))
      p.at(x,.07+hop+(flying?.82:.08)+sin(8*t+id)*.076+arrival.rise,z,e.face||0,scale*arrival.size,e.tell?-.29:arrival.pitch,
        e.freeze?.24:.061*sin(7*t)+arrival.roll,1+hit,1-hit,1+hit)
      pieces.track(e,'wild',x,z)
      const still=reduced?.matches||e.freeze
      const move=still?0:id===3?min(1,max(0,8-hypot(nearX-x,nearZ-z))):1
      poseWild(p,id,e.slot,still?0:t,move)
      if(e.rover)clockBunny(p,reduced?.matches?0:t)
      if(!id)p.add('key',key,0,.453,-.398,0,1,0,reduced?.matches?0:t*4+arrival.spin)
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
    for(const rig of s.trip.rigs)show(5,sim.resNodes[rig.node],rig.level,!sim.life.surge.jammed(rig.node)&&(s.run.stock[rig.node]>0||rig.level>=5))
    for(const f of s.run.stations)show(f.id,f,f.level)
    appliances(p,sim,cx,cy,local,sky,reduced?.matches,action)
    for(const q of guns.values())q.shown=false
    for(const o of s.turrets){
      const x=o.x-cx,z=o.y-cy,type=o.type
      if(!local(x,z))continue
      const id=turretKey(o)
      const q=guns.get(id)||{size:.43,a:o.a}
      guns.set(id,q);q.shown=true
      q.size=min(1.07,q.size+dt*4.25);q.a=approach(q.a,o.a,dt*19)
      const r=max(0,((o.flash||0)-.08)/.16),kick=barrel(type,r,reduced?.matches)
      const size=q.size*(sky?1.59:1)*(type>0&&sim.gadgets.giant(o)?1.35:type>0&&sim.industry.aura(15,o)?1.4:1)
      p.shade(x,z,.815*size)
      const squash=type>0&&action?action.press(o):0
      p.at(x,.062,z,q.a,size,0,o.broken?1.057:0,1+squash*.33,1-squash,1+squash*.33)
      if(type)pieces.track(id,null,x,z)
      p.add('base'+type,b=>gunBase(b,type))
      p.add('gun'+type,b=>turret(b,type),0,type===-1?.559:.735,-kick*.176,0,1,-kick*.167,o.jam?.67:o.ink?-.3:0)
      p.watch()
      const rank=type>0?gunRank(s,type-1):0
      if(o.up||rank)p.add('halo',halo,0,.331,0,0,.689)
      if(rank>=TUNE.customAt)for(const i of both)
        p.add('gunWing',b=>b.box(0,0,0,.156,.383,.582,lemon,.073),i*.405,.749,-.126,0,1,-.38,-i*.219)
      if(rank===TUNE.rankMax)for(const i of both)
        p.add('wingTip',b=>b.box(0,0,0,.172,.12,.593,ivory,.043),i*.459,.98,-.218,0,1,-.38,-i*.219)
      if(r>.26){
        const heavy=type===2||type===8
        const flare=reduced?.matches?.18:r*(heavy?.478:.339)
        p.add('flash',b=>lit(b,'fff5a3'),0,.882+kick*.101,(type===8?1.131:.864)-kick*.118,0,flare,0,0,1,1,heavy?1.34:1)
      }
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
    if(lastSky!==sky){parts.length=0;rays.reset();cache.clear();lastSky=sky}
    windowOnField(stage.cam)
    p.rimPlane()
    if(!s.phase)reserve?.next(sim.waves[s.wave],sky)
    seen=animals=0
    pieces.start(s,sky)
    enter.begin(sim,sky,reduced?.matches)
    showtime.start(sim,dt,sky,S.map)
    if(!sky)for(const e of s.ev)if(e.k==='pop')digs.pop(sim,e)
    action=moves.step(sim,digs,sky||reduced?.matches)
    grounds(sim);hatches(p,sim,S.map,local)
    air(sim,S.map,nearX,nearZ,t,dt,sky||reduced?.matches)
    tide(p,world.sea,local,sky,t,reduced?.matches)
    runDistricts(p,sim,S.map,local,sky,reduced?.matches)
    airmailView(p,sim,S.map,local,sky,reduced?.matches,midX,midZ)
    outdoor(p,sim,S.map,local,sky,reduced?.matches)
    patrolling=field(p,kings,sim,S.map,sky,local,t,reduced?.matches)
    festival(p,sim,cx,cy,local,reduced?.matches?0:t)
    k.hop=sky?0:digs.hop();k.wide=s.trip.ice>0
    footRing(p,nearX,nearZ,t,sky,s.trip.ice);hero(p,k,nearX,nearZ,t,sky,s.trip.hero,S.skin||0,action)
    companions(p,sim,k,cx,cy,local,sky,reduced?.matches,t,action)
    if(!sky)for(const c of s.farm.camps)wildlife(c)
    if(!sky)wildlife(sim.life.scout.camp)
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
    digs.draw(p,sim,k,cx,cy,dt,t,sky,resource)
    machines(sim);pieces.finish(dt);fx(s,sim);p.flush()
  }
  return {build,plan,reset,draw,warm:rays.warm,loadTest:n=>{stress=min(64,max(0,n|0))},
    count:()=>({patrolling,enemies:seen,wild:animals,parts:parts.length,loose:pieces.count(),rays:rays.count(),turrets:guns.size,stress})}
}
