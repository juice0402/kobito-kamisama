// 中隊長の判定。物理演出は各端末で再生。こびと側だけがこの時計を進める。
import {formations,winding} from './formations.js';
import {toyOf} from './data/captains.js';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const tenth=x=>Math.round(10*x);
export function captains(sim,map,T) {
  const {s}=sim,C=sim.captains={};
  const spec=e=>toyOf[e.kind];
  const stats=e=>T.leaders[spec(e).stats];
  const attached=e=>e.hp>0 && e.cap;
  const radius=T.specialRadius;
  C.radius=radius; C.warning=T.telegraph;
  const close=(e,r=radius)=>s.enemies.filter(o=>o!==e && o.hp>0 && o.kind!==2 && distance(o,e)<=r);
  const squad=formations(sim,T,close);
  C.available=kind=>!toyOf[kind] || (!s.enemies.some(e=>e.kind===kind) && s.enemies.filter(attached).length<T.capLimit);
  C.attach=e=>{
    if (!spec(e)) return;
    e.cap={time:T.windup,active:0,weak:0,who:0,tap:0,contact:false,calls:0,broken:false,spent:false};
  };
  C.scale=e=>e.cap?stats(e)[1]:1;
  const expose=(e,who=0)=>{
    const c=e.cap;
    if (!c) return;
    c.weak=T.comboTime; c.who=who; c.active=0; c.time=stats(e)[2];
    if (['bear','drum','doll','magnet','ink','yo'].includes(spec(e).id)) c.broken=true;
  };
  // 波及は一段のみ。ボスを巻き込まず、他の中隊長の効果は止められる。
  const burst=(e,dmg)=>{
    for (const o of close(e)) {
      o.hp-=dmg;
      if (o.cap) expose(o);
    }
  };
  function release(e,who) {
    if(!attached(e))return;
    const c=e.cap,first=!c.weak,combo=!first && who>0 && c.who>0 && c.who!==who;
    if(first){squad.breakPart(e,winding(e)||!!c.active);burst(e,T.burstDamage);}
    e.hp-=combo?7:3;
    // 同じ役の再接触で2.6秒を延ばさない。第三者のばねや波及には追撃を付けない。
    if(first||!who)expose(e,who);
    if(combo){
      c.who=0;
      const z=s.relay;
      sim.events.link(e);squad.linked(e);
      z.serial++;z.target=e.id;z.x=e.x;z.y=e.y;z.time=s.t;
      s.ev.push({k:'link',x:e.x,y:e.y});
    }else if(first&&who)s.ev.push({k:'open',x:e.x,y:e.y});
  }
  C.near=(x,y)=>{
    if (!Number.isFinite(x)||!Number.isFinite(y)) return null;
    let d=T.pinRadius, best=null;
    for(const e of s.enemies) if (attached(e)) {
      const gap=distance(e,{x,y});
      if(gap<d) {best=e;d=gap;}
    }
    return best;
  };
  C.tap=(x,y,id)=>{
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    const e=id===undefined?C.near(x,y):s.enemies.find(o=>attached(o)&&o.id===id&&distance(o,{x,y})<=T.pinRadius);
    if(s.phase || !e || e.cap.tap>0) return false;
    e.cap.tap=T.disarmTime;release(e,2);
    return true;
  };
  C.spring=e=>{ if (attached(e)) { release(e,0); e.cap.broken=true; } };
  C.damage=(e,t,dmg)=>{
    if (!e.cap) return sim.platoon.damage(e,t,dmg);
    const c=e.cap,id=spec(e).id;
    if (c.weak || e.freeze || (c.active && ['box','yo'].includes(id))) return dmg+2;
    if(id==='tin') {
      const [x,y]=e.field?[e.x+Math.sin(e.face),e.y+Math.cos(e.face)]:sim.at(e.r,e.p-1);
      const facing=(x-e.x)*(t.x-e.x)+(y-e.y)*(t.y-e.y);
      return facing>0 && !c.broken ? dmg*.5 : dmg+2;
    }
    return dmg;
  };
  // 呼び出しと分裂は親の近くで。子どもは能力のない通常兵で再帰を止める。
  function spawn(e,kind,offset) {
    if(s.enemies.length>=T.enemyMax) return;
    const p=Math.min(map.roads[e.r].pts.length-1,e.p+offset), [x,y]=sim.at(e.r,p);
    const o={kind,x,y,id:s.id++,r:e.r,p,hp:2,max:2,freeze:0,child:true};
    sim.roam.child(o,e);squad.child(o,e);s.enemies.push(o);
  }
  function jam(t,e,time) {
    if (t.grace>0) return;
    t.jam=time; t.source=e.id; t.grace=time+T.towerGrace;
  }
  const act={
    tin(e){ if(close(e,1.3).some(o=>o.kind===3)) { burst(e,2);expose(e); } },
    bear(e){ if(e.cap.calls<T.maxCalls){e.cap.calls++;spawn(e,0,1);} },
    magnet(e){
      for(const t of s.turrets) if(distance(t,e)<radius) jam(t,e,T.effectTime);
      for(const o of close(e)) if(o.kind===3 || spec(o)?.material==='tin') {
        // ほかの道の点番号は使えない。画面を共有する中隊長は一瞬の吸引を0.7マス以内に収める。
        // 磁気嵐では連続吸引も重なる。隊長は一瞬で引かず、次の数フレームに分ける。
        if(e.field||o.field){
          if(o.cap)o.tug={from:e,left:.65};
          else sim.roam.pull(o,e,.65);
        }
        else if(o.r===e.r){
          const pull=(e.p-o.p)*.45;
          let p=o.p+pull,[x,y]=sim.at(o.r,p);
          if(o.cap){
            const gap=Math.hypot(x-o.x,y-o.y);
            if(gap>.7){p=o.p+pull*.7/gap;[x,y]=sim.at(o.r,p);}
          }
          o.p=p;o.x=x;o.y=y;
        }
        o.hp-=2;expose(o);
      }
    },
    drum(e){for (const o of close(e)) o.haste=true;},
    train(e){ e.cap.spent=false; },
    yo(e){ e.cap.spent=false; },
    box(e){ if(e.cap.calls++<T.maxCalls) spawn(e,1,1); },
    doll(e){ if(e.cap.calls++<T.maxCalls)squad.stitch(e); },
    ink(e){for(const o of close(e)) o.ink=true;},
    nest(){}, // 分裂は撃破時
  };
  function collision(e) {
    const c=e.cap;
    if(c.spent) return;
    const other=close(e,1.1)[0]||s.enemies.find(o=>o.kind===2&&distance(e,o)<1.6);
    const t=s.turrets.find(t=>distance(e,t)<1.1);
    if(!other && !t && !map.blocks.some(b=>distance(e,b)<b.r+.55)) return;
    if(other){other.hp-=other.kind===2?45:spec(other)?.id==='box'?other.hp:5;expose(other);}
    if(t) jam(t,e,T.effectTime);
    c.spent=true;expose(e);e.freeze=Math.max(e.freeze,1);e.hp-=2;
  }
  C.tick=(dt,ctx)=>{
    const hero={x:ctx.kx,y:ctx.ky};
    for (const t of s.turrets) {
      t.jam=Math.max(0,(t.jam||0)-dt);
      t.grace=Math.max(0,(t.grace||0)-dt);
      t.ink=false;
    }
    for(const e of s.enemies) {e.haste=false;e.ink=false;if(e.guard)e.guard=null;}
    for(const e of s.enemies) {
      if(!attached(e)) continue;
      const c=e.cap,id=spec(e).ability;
      c.tap=Math.max(0,c.tap-dt); c.weak=Math.max(0,c.weak-dt);
      squad.prepare(e);
      const gap=distance(hero,e);
      if(gap>T.capReach+.25) c.contact=false;
      if(ctx.moving!==false && gap<=T.capReach && !c.contact) {
        c.contact=true; release(e,1); continue;
      }
      if(e.air>0 || e.freeze || c.broken || c.weak || id==='nest') {c.active=0;continue;}
      c.active=Math.max(0,c.active-dt);
      if((id==='box'||id==='bear'||id==='doll')&&c.calls>=T.maxCalls&&!c.active)continue;
      if ((c.time-=dt*(e.rewind>s.t?e.clock:1))<=0) {
        c.time=stats(e)[2]; c.active=T.effectTime; act[id](e);
      }
      if (!c.active) continue;
      if(id==='train'&&!e.charge) collision(e);
      if(id==='yo'){
        // 回転の輪が往復する時だけ砲台に触れる。糸を先に切れば巻き戻しも消える。
        const wave=radius*Math.sin(Math.PI*c.active/T.effectTime);
        for(const t of s.turrets)if(Math.abs(distance(e,t)-wave)<.6)jam(t,e,T.effectTime);
        if(c.active<=T.effectTime*.5&&!c.spent){
          c.spent=true;
          if(!sim.coop.drill)for(const o of close(e))if(!o.cap&&!o.dig)sim.roam.pull(o,e,1.44);
          burst(e,2);
        }
      }
      if(id==='drum') act.drum(e);
      if(id==='ink') {
        act.ink(e);
        for(const t of s.turrets) if(distance(e,t)<radius) t.ink=true;
      }
    }
  };
  C.speed=e=>(e.haste?T.boostSpeed:1)*(e.ink?T.inkSpeed:1)*
    (e.cap?.active && spec(e).id==='train'?T.trainSpeed:1);
  C.finish=()=>{
    for(const e of s.enemies) if(e.cap && e.hp<=0 && !e.arrived) {
      const id=spec(e).id;
      if(id==='nest') {
        spawn(e,0,1);
        if(!e.cap.weak && !e.cap.broken) spawn(e,1,2);
      }
      if(id==='bear' && !e.cap.broken) burst(e,T.burstDamage);
    }
    const plays=id=>s.enemies.some(e=>attached(e) && spec(e).id===id && e.cap.active && !e.cap.broken);
    const haste=plays('drum'), ink=plays('ink');
    for(const e of s.enemies) {
      if (!haste) e.haste=false;
      if (!ink) e.ink=false;
    }
    for(const t of s.turrets) {
      if(!ink) t.ink=false;
      if(t.jam && t.source!==-1 && !s.enemies.some(e=>e.id===t.source && e.hp>0 && !e.cap?.broken && !e.cap?.weak)) t.jam=0;
    }
  };
  // 配列の添字で参照し、能力のある個体と影響中の設備だけ追加で送る。
  C.snap=(visible=s.enemies)=>{
    const leaders=[], effects=[], buildings=[];
    visible.forEach((e,i)=>{
      const c=e.cap;
      if(c) leaders.push(i,tenth(c.time),tenth(c.active),tenth(c.weak),c.who,tenth(c.tap),+c.broken+2*(c.calls||0));
      const flags=(e.haste?1:0)+(e.ink?2:0)+(e.child?4:0);
      if(flags) effects.push(i,flags);
    });
    s.turrets.forEach((t,i)=>{if(t.jam||t.ink) buildings.push(i,tenth(t.jam||0),+t.ink);});
    return [leaders,effects,buildings];
  };
  C.valid=(data,E,n)=>{
    if(!Array.isArray(data)||data.length!==3) return false;
    const expected=[];
    for(let j=0;j<E.length;j+=7) {
      const kind=E[j+5];
      if(toyOf[kind]) expected.push(j/7);
      else if(![0,1,2,3].includes(kind)) return false;
    }
    if (expected.length>T.capLimit) return false;
    return data.every((a,k)=>{
      const step=[7,2,3][k],max=k===2?n:E.length/7;
      return Array.isArray(a) && !(a.length%step) && a.length<=max*step &&
        (k || a.length===expected.length*step) &&
        a.every((v,i)=>Number.isSafeInteger(v) && v>=0 && (i%step || (v<max && (k || v===expected[i/step]))));
    });
  };
  C.load=([leaders,effects,buildings])=>{
    const list=s.turrets;
    for(const t of list) {t.jam=0;t.ink=false;}
    for(const e of s.enemies) {e.haste=false;e.ink=false;e.child=false;e.cap=null;}
    for(let i=0;i<leaders.length;i+=7) {
      const [n,time,active,weak,who,tap,broken]=leaders.slice(i,i+7);
      s.enemies[n].cap={time:time/10,active:active/10,weak:weak/10,who,tap:tap/10,broken:!!(broken&1),calls:broken>>1};
    }
    for(let i=0;i<effects.length;i+=2) {
      const e=s.enemies[effects[i]], f=effects[i+1];
      e.haste=!!(f&1);e.ink=!!(f&2);e.child=!!(f&4);
    }
    for(let i=0;i<buildings.length;i+=3) {
      const t=list[buildings[i]];
      t.jam=buildings[i+1]/10;t.ink=!!buildings[i+2];
    }
  };
}
