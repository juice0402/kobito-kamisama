// 兵の個性は道でも草原でも共通。決めた標的を相手が離れても変更しない。
// 小型兵・行動の途中計算はパイロットだけ。相棒には拠点側の危険と被害が届く。
import {distance} from './economy.js';

export function platoon(sim,T){
  const {s}=sim;
  const near=(e,r,match)=>s.enemies.find(o=>o!==e&&o.kind!==2&&o.hp>0&&!o.dig&&distance(o,e)<r&&match(o));
  const pulse=(k,p)=>s.ev.push({k,x:p.x,y:p.y});
  function dive(e,p){
    if(e.used||e.p>T.moleStart)return;
    if(e.p<=T.moleEnd||distance(e,p)<T.digReach||
       s.run.stations.some(t=>distance(t,e)<T.digReach)||s.traps.some(t=>distance(t,e)<T.trapRadius)){
      e.dig=false;e.used=true;e.freeze=T.digRest;
      pulse('pulse',e);
    }else e.dig=true;
  }
  function hit(e,w,p){
    if(e.style==='dog'){
      if(distance(w,p)<w.r)sim.trip.hinder(p,1.1);
      else e.freeze=.85;
      // かみつきを誘う。空振りすると背後の兵の足も止まる。
      for(const o of s.enemies)if(o!==e&&o.kind!==2&&distance(w,o)<w.r)o.freeze=Math.max(.7,o.freeze);
    }else{
      sim.life.crash([w],3);
      for(const t of s.turrets)if(distance(w,t)<w.r)sim.farm.stun(t,1.35);
      for(const o of s.enemies)if(o!==e&&o.hp>0&&distance(w,o)<w.r){
        o.hp-=o.kind===2?26:5;
        if(o.kind!==2)o.freeze=Math.max(o.freeze,.65);
      }
      e.hp=0;
    }
    pulse('pulse',w);e.tell=null;e.used=true;
  }
  function behavior(e,dt,p){
    const k=e.style;
    if(!k||e.air>0||sim.coop.drill)return 1;
    if(e.leap>0)e.leap=Math.max(0,e.leap-dt);
    if(k==='mole'){
      dive(e,p);
      if(e.dig)return 1;
    }
    if(k==='soldier'){
      // 最前列の背に追いついたら歩調をそろえる。列を崩すと加速も終わる。
      const pal=near(e,3.6,o=>o.r===e.r&&o.p<e.p&&(o.style==='soldier'||o.style==='guard'||o.kind===4));
      e.march=!!pal;
      return pal&&distance(e,pal)>1.52?1.25:1;
    }
    if(k==='guard'){
      e.brace=!e.used&&s.turrets.some(t=>distance(t,e)<4.25);
      return e.brace?.68:1;
    }
    if(k==='mouse'){
      e.scurry=!e.used&&s.turrets.some(t=>distance(t,e)<4.1);
      if(e.scurry){e.used=true;e.sprint=1.1;}
      if(e.sprint>0){e.sprint-=dt;return 1.74;}
    }
    if(k==='spring'){
      if(!e.used&&s.traps.some(t=>distance(t,e)<2.14)){e.leap=.94;e.used=true;}
      if(e.leap>0)return 1.91;
    }
    if(k==='medic'&&!e.used){
      if(!e.patient){
        e.patient=near(e,3.45,o=>!o.cap&&o.hp<o.max);
        if(e.patient)e.mend=.78;
      }
      if(e.patient){
        const o=e.patient;
        if(o.hp<=0||distance(o,e)>4.1||!s.enemies.includes(o))e.patient=null;
        else if((e.mend-=dt*(e.rewind>s.t?e.clock:1))<=0){
          o.hp=Math.min(o.max,o.hp+2.5);pulse('fix',o);e.used=true;e.patient=null;
        }else return .31;
      }
    }
    if(!e.used&&!e.tell){
      if(k==='dog'&&distance(e,p)<3.05)e.tell={x:p.x,y:p.y,left:.9,r:1.34};
      if(k==='bomb'){
        const t=s.turrets.find(t=>!t.grace&&distance(t,e)<2.7);
        if(t)e.tell={x:t.x,y:t.y,left:.9,r:1.95};
      }
    }
    if(e.tell){
      const w=e.tell;
      if((w.left-=dt*(e.rewind>s.t?e.clock:1))<=0){hit(e,w,p);return 0;}
      if(w.left<=.43&&!e.field){
        // 構えた位置で踏み切り、着地後は野外の経路で拠点へ戻る。
        sim.roam.leave(e);
      }
      if(e.field&&w.left<=.43){
        sim.roam.pounce(e,w,dt*6.8);
        return 0;
      }
      return .24;
    }
    return 1;
  }
  function damage(e,t,n){
    const g=e.guard;
    if(g&&g.hp>0&&!g.freeze&&!g.cap.weak&&!g.cap.broken){
      const a=g.face??0;
      if(Math.sin(a)*(t.x-g.x)+Math.cos(a)*(t.y-g.y)>0)return n*.48;
    }
    if(e.style==='guard'&&!e.used&&!e.freeze){
      const a=e.face??0,d=Math.sin(a)*(t.x-e.x)+Math.cos(a)*(t.y-e.y);
      if(d>.15)return n*.55;
      if(d<-.32){e.used=true;e.brace=false;e.freeze=.72;pulse('pulse',e);return n+2;}
    }
    if(e.style==='bomb'&&e.tell&&n>=e.hp){
      // 導火線を切った爆弾は砲台を止めない。自分の列だけを巻き込む。
      for(const o of s.enemies)if(o!==e&&o.kind!==2&&distance(o,e)<=2.8)o.hp-=4;
      pulse('pulse',e);e.tell=null;
    }
    if(e.style==='medic'&&e.patient){e.used=true;e.patient=null;return n+1;}
    return n;
  }
  return {behavior,damage};
}
