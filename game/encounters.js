// 特殊襲撃。時計・地形の起点・隊長だけ共有し、毎フレームの判定はパイロット側で行う。
import {distance} from './economy.js';
import {BEARS,DROP,POWER,DARK,MAGNET,SWEEP,EXPRESS,THIEF,PAINT,BAND,CHEST,DASH} from './data/surprises.js';

export function encounters(sim,map,T){
  const {s,home,roam}=sim,r=s.run;
  const hero=()=>({x:r.heroX,y:r.heroY});
  const age=()=>s.t-s.show.start;
  const active=()=>s.show.id&&age()>=0&&age()<T.showTime?s.show.id:0;
  const leader=()=>s.enemies.find(e=>e.lead&&e.event===active()&&e.hp>0);
  const live=e=>e&&!e.cap.broken&&!e.cap.weak&&!e.freeze;
  const factory=()=>sim.resNodes[s.trip.rigs[0]?.node??0];
  const pulse=e=>s.ev.push({k:'pulse',x:e.x,y:e.y});
  const clear=()=>{s.show={id:0,start:0,x:0,y:0};};
  clear();
  function start(w,left=0){
    const id=w.special;
    if(!id){clear();return;}
    const gate=roam.gates[sim.raids.road(w)-sim.enemyRoad];
    // 離れている時は現地で追いかけっこ。拠点にいる時は予告方向から来る。
    const target=id===THIEF?factory():hero();
    const radius=distance(target,home);
    const sameSide=(target.x-home.x)*(gate.x-home.x)+(target.y-home.y)*(gate.y-home.y)>0;
    const near=radius<11||!sameSide&&radius<20&&id!==THIEF;
    const from=near?home:target;
    const to=near?gate:distance(target,gate)<7?home:gate;
    const d=distance(to,from)||1,k=(near?20:7)/d;
    const p=roam.mark({x:from.x+(to.x-from.x)*k,y:from.y+(to.y-from.y)*k},id===THIEF?13:17);
    s.show={id,...p,start:s.t+left};
  }
  function prepare(){
    if(sim.coop.drill)return;
    const w=sim.waves[s.wave];
    if(w?.special&&s.left>=0&&s.left<=T.raidLead&&!s.queue){
      if(s.show.id!==w.special||Math.abs(s.show.start-s.t-s.left)>.1)start(w,s.left);
    }else if(s.show.id&&age()>=T.showTime)clear();
  }
  function begin(w){
    if(s.show.id&&w.special===s.show.id&&Math.abs(age())<.12)s.show.start=s.t;
    else start(w);
    // 同時上限で出発が遅れても、この隊の投下地点を使い続ける。
    if(w.special)w.landing=s.show;
  }
  // 迎えに行く、誘い込む、オペレーターが先に止める。近くの兵も追随する。
  function bait(e,p){
    if(e.cap&&!live(e))return;
    if(e.scramble>s.t&&s.trip.arena>=0)return s.trip.warning||p;
    if(e.event===BAND&&!e.lead&&live(leader()))return leader();
    if(e.event===MAGNET&&e.lead&&s.turrets.length){
      const t=s.turrets.reduce((a,b)=>distance(a,e)<distance(b,e)?a:b);
      if(distance(t,e)<10)return t;
    }
    if(distance(e,p)<(e.event?12:6))return p;
  }
  function touch(e,p){
    if(e.job){
      // 1回だけ、実際に貯まったネジを袋に。撃破時の返却には加工ボーナスを付けない。
      e.held=[Math.min(3,s.res[0]),Math.min(3-Math.min(3,s.res[0]),s.res[1])];
      e.sack=e.held[0]+e.held[1];
      e.held.forEach((n,i)=>{s.res[i]-=n;});
      e.job=null;pulse(e);
    }else if(!e.cap&&distance(p,e)<1.25){
      sim.trip.hinder(p,.85);pulse(e);
    }else if(e.event===MAGNET){
      for(const t of s.turrets)if(distance(e,t)<1.3)sim.farm.stun(t,1.3);
    }
    e.hunt=0;
  }
  function pace(e){
    if(e.kind===2)return 1;
    const id=active();
    if(id===POWER)return 1.42;
    if(id===DASH)return age()%4<1.45?2.38:.48;
    if(e.event===BEARS&&e.hunt>0)return 1.55;
    if(e.event===BAND&&id===BAND)return live(leader())?1.5:.62;
    if(e.sack)return 1.5;
    if(e.lead&&e.event===CHEST)return 1.65;
    return 1;
  }
  function reload(t){
    const id=active();
    if(id===POWER)return 1.8;
    if(id===DARK)return lit(t)?1.65:1;
    return 1;
  }
  const lit=t=>distance(home,t)<T.guardRadius||sim.industry.aura(4,t)||distance(t,hero())<4.5;
  const range=(t,n)=>active()===DARK&&!lit(t)?Math.min(n,3.2):n;
  // お掃除ロボは軸の上を往復する。赤いブラシを横切らせて敵も一緒に掃く。
  function sweeper(){
    if(active()!==SWEEP)return;
    const p=s.show,axis=Math.abs(p.x-home.x)<Math.abs(p.y-home.y);
    const offset=8*Math.cos(age()*Math.PI/8);
    return {x:p.x+(axis?offset:0),y:p.y+(axis?0:offset),r:1.9};
  }
  function puddles(){
    if(active()!==PAINT)return [];
    const p=s.show,k=distance(home,p)||1;
    const dx=(home.x-p.x)/k,dy=(home.y-p.y)/k;
    return [0,1,-1].map((v,j)=>({x:p.x+dx*(j*3+1)-v*dy*2,y:p.y+dy*(j*3+1)+v*dx*2,r:2.35}));
  }
  function tick(dt,p){
    const id=active();
    if(!id)return;
    if(id===PAINT)for(const q of puddles()){
      if(distance(p,q)<q.r)sim.trip.hinder(p,1.4);
      for(const t of s.turrets)if(distance(t,q)<q.r)t.ink=true;
      for(const o of s.enemies)if(o.kind!==2&&distance(q,o)<q.r)o.ink=true;
    }
    if(id===SWEEP){
      const q=sweeper();
      if(distance(p,q)<q.r)sim.trip.hinder(p,1.6);
      for(const t of s.turrets)if(distance(t,q)<q.r)sim.farm.stun(t,1.25);
      for(const o of s.enemies)if(o.kind!==2&&o.hp>0&&distance(o,q)<q.r){
        o.hp-=dt*12;
        if(!o.swept){o.freeze=Math.max(.55,o.freeze);o.swept=true;pulse(o);}
      }
    }
    if(id===MAGNET){
      const m=leader();
      if(live(m))for(const e of s.enemies){
        if(e===m||e.kind===2||e.hp<=0||distance(e,m)>6)continue;
        roam.pull(e,m,dt*1.6);
      }
    }
    if(id===EXPRESS){
      const e=leader();
      if(e?.charge&&(!live(e)||e.cap.active<=0&&!e.charge.wait))e.charge=null;
      if(live(e)&&e.cap.time<=T.telegraph&&!e.charge){
        const angle=Math.atan2(p.x-e.x,p.y-e.y);
        e.charge={angle,wait:true};
      }
      if(e?.charge&&e.cap.active)e.charge.wait=false;
    }
  }
  function charge(e,dt,path){
    const c=e.charge;
    if(!live(e)||active()!==EXPRESS){e.charge=null;return;}
    e.face=c.angle;
    if(c.wait)return;
    const moved=path.move(e,Math.sin(c.angle),Math.cos(c.angle),dt*3.25);
    const p=hero();
    if(distance(p,e)<1.4)sim.trip.hinder(p,1.1);
    const victim=s.enemies.find(o=>o!==e&&o.hp>0&&distance(o,e)<1.45);
    if(victim)victim.hp-=victim.kind===2?65:12;
    if(!moved)sim.life.crash([{...e,r:1}]);
    if(!moved||victim){e.charge=null;e.freeze=1.2;e.cap.active=0;e.hp-=3;pulse(e);}
  }
  function finish(e){
    if(e.arrived||e.rewarded)return;
    if(e.sack){
      e.held.forEach((n,i)=>{s.res[i]=Math.min(T.stash,s.res[i]+n);});
      s.ev.push({k:'dep',x:e.x,y:e.y,n:e.sack,res:0});
    }
    if(e.lead&&e.event===CHEST&&active()===CHEST&&age()<T.prizeTime){
      sim.economy.award(12,e);pulse(e);
    }
  }
  function link(e){
    if(!active()||e.event!==active())return;
    for(const o of s.enemies)if(o!==e&&o.kind!==2&&o.hp>0&&distance(o,e)<5.4){
      o.hp-=4;o.freeze=Math.max(o.freeze,1.5);
    }
    pulse(e);
  }
  sim.events={age,active,start,prepare,begin,bait,touch,pace,reload,range,sweeper,puddles,tick,
    factory,finish,link,charge,duration:T.showTime,prize:T.prizeTime,drop:T.dropTime};
}
