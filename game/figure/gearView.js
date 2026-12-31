// 罠は近くにある2台だけ動かす。色別の角材をインスタンスで共有。
import {TAU,both,mint,ivory} from './shape.js';
import {pal} from './cast.js';
import {health} from './duel.js';
import {colors,gadget,collector,burner,burnerHeight} from './gadgets.js';
import * as G from '../data/traps.js';
import {trapRank,petRank} from '../growth.js';
import {mount} from '../buddies.js';
import {sweeps,trapEffects,jets,supply} from './trapEffects.js';
import {heading} from '../traps.js';
const {sin,cos,abs,max,min}=Math;
const lights=new Map();
function light(c){
  if(!lights.has(c))lights.set(c,s=>{s.lit=true;s.box(0,0,0,1,1,1,c);});
  return lights.get(c);
}
const pad=s=>{
  for(let i=0;i<12;i++){
    const a=TAU*i/12;
    s.box(sin(a),0,cos(a),.091,.009,.029,mint,0,[0,a,0]);
  }
};
function dust(p,c,x,y,z,angle,w,h,d){
  p.add('clutch'+c,light(c),x,y,z,angle,1,0,0,w,h,d);
}
// 回転軸が同じ羽根と飾りは本体と一緒に焼く。判定の角度は静かな演出でも変えない。
function body(s,id,tier,rotor,size){
  gadget(s,id,id===G.FLAME);
  if(tier)for(const i of both){
    s.box(.469*i,.253,0,.115,.194,.21,ivory,0);
    if(tier===2)s.box(.469*i,.43,0,.096,.16,.129,'91f4ca',0);
  }
  if(rotor)sweeps(s,id,tier,size);
}
export function appliances(p,sim,cx,cy,local,sky,quiet,action){
  const {s,home}=sim,b=s.tidy,time=quiet?0:s.t;
  if(b&&local(b.x-cx,b.y-cy)){
    const x=b.x-cx,z=b.y-cy,size=sky?1.6:1;
    p.shade(x,z,.74*size);
    p.at(x,.044+abs(sin(time*9))*.05,z,b.face,size,b.phase===1?.19:0);
    p.watch(sky?'map':'enemy');p.add('collector',collector);p.watch();
    health(p,x,b.phase===2?.79:.06,z,size,b.hp/b.max,sky,0);
  }
  for(const o of s.traps){
    const x=o.x-cx,z=o.y-cy;
    if(!local(x,z))continue;
    const id=o.kind||0,slot=o.pilot?s.run.traps.indexOf(id):-1;
    const held=b&&slot===b.slot&&b.phase>0;
    const lift=held?(b.phase===2?1:max(0,1-b.grab/3)):0;
    const n=o.pilot?trapRank(s,o):0;
    const fire=id===G.FLAME,moving=id===G.SAW||id===G.FAN;
    const a=moving?heading(o,home,s.t):0;
    const cast=sim.gadgets.casts[slot]||0;
    const flash=quiet||fire?0:max(0,cast-s.t);
    const size=(sky?1.52:1)*(n===4?1.17:1);
    if(!held)p.shade(x,z,.82*size);
    const baseY=.061+lift*(sky?1.7:1.05)+flash*.39;
    const press=slot>=0&&action&&!held?action.press(o):0;
    p.at(x,baseY,z,a,size,0,0,1+press*.39,1-press,1+press*.39);
    const tier=n===4?2:n>=3?1:0,rotor=moving&&!sky&&!held;
    p.add('gadget'+id+'-'+tier+(rotor?'turn':''),s=>body(s,id,tier,rotor,size));
    if(fire)p.add('burner'+tier,s=>burner(s,tier),0,0,0,heading(o,home,s.t));
    if(slot<0||sky)continue;
    const r=G.trapRange(id,n,petRank(s,6));
    p.at(x,.075,z,a);
    if(!held&&(G.support(id)||G.offensive(id)||id===G.ICE||id===G.VACUUM))
      p.add('gadgetZone',pad,0,.006,0,0,r);
    if(fire){
      // 持ち去られている間も罠は作動する。噴射口もロボの上まで持ち上げる。
      p.at(x,baseY+burnerHeight*size*(1-press),z,heading(o,home,s.t));
      jets(p,r,tier,size,s.t,cast,quiet);
    }else if(!held&&!moving){
      trapEffects(p,id,r,tier,s.t,cast,quiet);
      if(!quiet&&G.support(id)&&id!==G.MIRROR)supply(p,s,o,r);
    }
  }
  if(!sky)for(const o of sim.gadgets.fog)if(local(o.x-cx,o.y-cy)){
    p.at(o.x-cx,.22,o.y-cy,time*.52);
    for(const i of both)dust(p,colors[G.TOXIN],i*.86,.06,.24,i,.265,.125,.18);
  }
  const spike=s.aides.prick;
  if(!sky&&!quiet&&spike?.until>s.t&&local(spike.x-cx,spike.y-cy)){
    const f=(spike.until-s.t)/.28,r=spike.radius*(1-.89*f);
    p.at(spike.x-cx,.34+sin(f*Math.PI)*.51,spike.y-cy,0);
    for(let j=0;j<8;j++){
      const a=j*TAU/8;
      dust(p,ivory,r*sin(a),0,r*cos(a),a,.09,.09,.34*f+.14);
    }
  }
  const h=s.aides.honey;
  if(h&&(!sky||h.e.kind===2||h.e.cap)&&local(h.e.x-cx,h.e.y-cy)){
    p.at(h.e.x-cx,h.e.kind===2?1.85:1.12,h.e.y-cy+.36);
    const m=.21+h.count*.081;
    dust(p,'e8abff',.39,0,0,.53,m,m,m);
  }
}

export function companions(p,sim,k,cx,cy,local,sky,quiet,now,action){
  const s=sim.s,a=s.aides,ride=mount(s),time=quiet?0:now;
  if(!sky&&!s.trip.ice&&max(a.runEnd,a.dashEnd)>s.t){
    p.at(k.x-cx,.122,k.y-cy,k.face);
    for(const i of both)dust(p,'ffd5ef',i*.45,.03,-.59,.18*i,.13,.068,.42);
  }
  for(const m of k.mates){
    const act=action?.pets[m.id];
    let pose=m,x=m.x,z=m.y,step=m.busy?1:k.moving;
    if(m.id===7&&ride){
      const scale=sim.gadgets.giant(ride)?1.35:1;
      x=ride.x-.31*sin(ride.a);z=ride.y-.31*cos(ride.a);
      step=ride.jam||ride.broken?0:.78;
      if(act){act.kick=(ride.flash||0)/.24;act.lock=0;}
      pose={id:7,face:ride.a,hop:scale*(sky?1.73:1.02)+(quiet?0:ride.flash||0)};
    }else if(m.id===2&&!sky&&a.scout){
      const {angle,d,time:start,urgent,leap,e}=a.scout;
      const u=max(0,1-(s.t-start)*(urgent?1.35:2.7));
      const jump=leap>s.t?sin((leap-s.t)/.36*Math.PI):0;
      x=k.x+d*sin(angle);z=k.y+d*cos(angle);
      if(jump>0){x+=(e.x-x)*jump;z+=(e.y-z)*jump;}
      pose={id:2,face:angle,hop:quiet?0:abs(sin(u*Math.PI*(urgent?2:1)))*.42+jump*.44};
      if(act){act.jump=jump;act.lock=0;}
    }else if(act?.mark){
      pose={id:4,face:Math.atan2(act.target.x-x,act.target.y-z),hop:.11*sin(11*time)};
      const dive=.27+.23*sin(time*9);
      x+=sin(pose.face)*dive;z+=cos(pose.face)*dive;
    }else if(m.id===6&&a.guard&&s.tidy){
      x=s.tidy.x+.84;z=s.tidy.y+.43;pose={id:6,face:-2.04};step=1;
    }else if(m.id===5&&a.trunk?.until>s.t)pose={id:5,face:a.trunk.angle,hop:quiet?0:.17};
    else if(m.id===3&&a.runEnd>s.t&&!quiet)pose={id:3,face:m.face,hop:abs(sin(time*12))*.26};
    if(local(x-cx,z-cy))pal(p,pose,x-cx,z-cy,time,step,s.bv.carry,s.bv.res,act);
  }
}
export function status(p,e,now){
  if(e.bubble>now)for(const i of both){
    dust(p,'92ecff',i*.48,.78,.31,.18*i,.168,.436,.21);
    dust(p,ivory,i*.28,1.13,.31,.18*i,.245,.149,.14);
  }
  const color=e.toxic?.end>now?'a0ee43':e.paint?.end>now?'ee81bc':e.loose>now?'d5acff':null;
  if(color)dust(p,color,.273,.657,.342,.4,.211,.245,.19);
}
