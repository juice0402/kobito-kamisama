// 中隊長を中心にした攻防。小型兵の隊形と従属関係は地上端末だけで計算する。
import {distance} from './economy.js';
import {TUNE} from './data/tune.js';

export function winding(e){
  const c=e.cap;
  return !!c&&!c.weak&&!e.air&&!e.freeze&&!c.broken&&c.time<=TUNE.telegraph&&
    !([5,10,11].includes(e.kind)&&c.calls>=TUNE.maxCalls)&&e.kind!==13;
}
export function formations(sim,T,close){
  const {s}=sim;
  const pulse=(e,k='pulse')=>s.ev.push({k,x:e.x,y:e.y});
  const stop=(o,n)=>o.freeze=Math.max(o.freeze||0,n);
  // 同じ相手に縫い針を向け続ける。標的が離れたら回復を自分へ切り替える。
  function stitch(e){
    const ally=e.patient;
    if(ally&&s.enemies.includes(ally)&&ally.hp>0&&distance(ally,e)<=4){
      ally.hp=Math.min(ally.max,ally.hp+3);pulse(ally,'fix');
    }else e.hp=Math.min(e.max,e.hp+2);
    e.patient=null;
  }
  function prepare(e){
    if(sim.coop.drill)return;
    const c=e.cap;
    if(c.broken||c.weak||e.air||e.freeze){e.patient=null;return;}
    if(e.kind===4){
      const a=e.face??Math.atan2(sim.home.x-e.x,sim.home.y-e.y);
      for(const o of close(e,2.9)){
        const dx=o.x-e.x,dy=o.y-e.y;
        if(o.cap||o.dig||dx*Math.sin(a)+dy*Math.cos(a)>0)continue;
        if(Math.abs(dx*Math.cos(a)-dy*Math.sin(a))<1.42)o.guard=e;
      }
    }
    if(e.kind===11&&winding(e)&&!e.patient){
      e.patient=close(e,3.7).filter(o=>!o.dig&&o.hp<o.max).sort((a,b)=>a.hp/a.max-b.hp/b.max)[0];
    }
    if(e.kind===12&&c.active&&distance(e,{x:s.run.heroX,y:s.run.heroY})<1.84)
      sim.trip.hinder(e,1.15);
  }
  function child(o,parent){
    if(sim.coop.drill)return;
    // 母体ごとの中身。最終的な子の個体数は従来の上限を共有。
    const style=parent.kind===5?'bomb':parent.kind===10?'spring':o.kind?'dog':'medic';
    Object.assign(o,{style,side:0,file:o.kind?-1:1});
  }
  function breakPart(e,timed){
    if(sim.coop.drill)return;
    const allies=close(e,3.8);
    // 相手の予備動作を見て止めると、仕掛けが逆に働く。
    for(const o of allies){
      if(e.kind===5&&!o.cap)stop(o,.91);
      if(e.kind===7&&(o.haste||e.cap.active))stop(o,1.55);
      if(e.kind===6&&!o.cap&&o.kind===3){sim.roam.push(o,2);stop(o,.62);}
      if(e.kind===11&&o===e.patient)stop(o,1.45);
      if(e.kind===12)o.slow=Math.max(o.slow||0,2.45);
      if(e.kind===4&&o.guard===e){o.guard=null;stop(o,.91);}
      if(e.kind===10&&timed&&!o.cap)sim.roam.push(o,1.95);
      if(e.kind===9&&timed&&!o.cap)sim.roam.pull(o,e,1.3);
    }
    if(e.kind===8&&timed)stop(e,1.24);
    if(e.kind===13)e.cap.broken=true;
    e.patient=null;
    if(timed){pulse(e);stop(e,.58);}
  }
  function linked(e){
    if(sim.coop.drill)return;
    const b=s.enemies.find(o=>o.kind===2&&o.duel&&o.hp>0&&distance(e,o)<5.25);
    if(!b)return;
    // 仕掛けをボスの横で割ると、発動寸前の大技を止められる。
    const a=s.trip;
    b.hp-=32;
    if(a.warning){
      a.warning=null;a.cooldown=T.strikeGap;a.opening=T.openingTime;
      stop(b,.9);pulse(b);
    }
  }
  return {stitch,prepare,child,breakPart,linked};
}
