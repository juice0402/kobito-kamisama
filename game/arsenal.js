// type 0=資源で建てた攻撃塔、-1=つみき砲、1〜8=こびとの装備。
// 手動回収と上限時の入替で、装填・故障・妨害の残り時間は同じ枠に引き継ぐ。
import {traps,boostHit} from './traps.js';
import {buddies} from './buddies.js';
import {tidy} from './tidy.js';
import {RED,BLUE} from './data/farm.js';
import {distance,num} from './economy.js';
import {TRAP_SLOT,gunRank} from './data/builds.js';
const mobile=t=>t.type>0;
const basic=t=>t.type===-1;
const ready=t=>Math.max(t.cd||0,t.broken||0,t.jam||0);

export function arsenal(sim,map,T) {
  const {s,industry:I,captains:C,economy:E}=sim,a=s.trip,r=s.run,B=sim.arsenal={};
  const extras=[];
  traps(sim,T);tidy(sim,map,T);buddies(sim,T,hit);
  const counts=pred=>s.turrets.filter(pred).length;
  B.limit=()=>T.mobileMax+(a.hero===3?1:0);
  B.count=()=>counts(mobile);
  B.units=()=>s.turrets.filter(mobile);
  B.next=()=>B.units().find(t=>!t.keep);
  function retire(index){
    const old=s.turrets.splice(index,1)[0];
    s.ev.push({k:'retire',x:old.x,y:old.y,type:old.type});
    return old;
  }
  // 保護は上限での自動入替だけに作用。故障・妨害中もゼンマイは進む。
  B.expire=(dt=0)=>{
    for(let i=s.turrets.length-1;i>=0;i--){
      const t=s.turrets[i];
      if(!mobile(t))continue;
      const v=sim.gadgets.battery(t);
      if(v)t.expires+=dt*(v===5?.66:.17+.07*v);
      if(t.expires<=s.t+1e-8)retire(i);
    }
  };
  B.protect=i=>{
    const t=B.units()[i];
    if(!t||s.phase)return;
    t.keep=!t.keep;
  };
  B.add=(p,type,kind=0)=>{   // kind＝攻撃の塔の種類（tune の towerKinds・type 0 のときだけ）
    const pred=type>0?mobile:basic, reserve=type>0?r.bag:r.blocks;
    const max=type>0?B.limit():T.blockMax;
    const n=type===0?0:counts(pred);
    let delay=T.dropDelay/(type>0&&sim.farm.active(BLUE)?2:1);
    if(type>0){
      const a=s.aides;
      if(a.quick&&a.dashEnd>s.t)delay*=a.quick===2?.12:.5;
      if(sim.gadgets.gun(p).quick)delay*=.55;
    }
    if(n>=max) {
      const target=type>0?B.next():s.turrets.find(basic);
      if(!target)return;
      const old=retire(s.turrets.indexOf(target));
      delay=Math.max(delay,ready(old));
    } else if(n+reserve.length>=max)delay=Math.max(delay,reserve.shift());
    const t={...p,type,keep:type>0&&distance(p,sim.home)<=T.guardRadius&&counts(t=>mobile(t)&&t.keep)<max-1,cd:delay,a:0,broken:0,jam:0,grace:0};
    if(mobile(t))t.expires=s.t+T.mobileLife;
    if(kind&&!type)t.kind=kind;
    s.turrets.push(t);
  };
  B.recall=block=>{
    if(s.phase)return false;
    const index=block?s.turrets.findIndex(basic):s.turrets.indexOf(B.next());
    if(index<0)return false;
    (block?r.blocks:r.bag).push(ready(retire(index)));
    return true;
  };
  const canDrop=(x,y,spot)=>s.phase?'bEnd':B.count()>=B.limit()&&!B.next()?'locked':spot??I.spot({x,y});
  B.canDrop=(x,y)=>canDrop(x,y);
  B.drop=(x,y,slot=r.active)=>{
    if(!num(slot,2))return 'bEnd';
    const why=B.canDrop(x,y);
    if(why)return why;
    sim.farm.action({x,y});
    r.active=slot;
    B.add({x,y},r.guns[slot]+1);sim.buddies.place(0);
    s.ev.push({k:'build',x,y,place:'gun'}); return '';
  };
  const canTrap=(slot,x,y,spot)=>{
    if(!num(slot,2)||s.phase)return 'bEnd';
    if(r.trapCd[slot]>0)return 'wait';
    if(sim.tidy.locked(slot))return 'grabbed';
    return spot??I.spot({x,y});
  };
  B.canTrap=(slot,x,y)=>canTrap(slot,x,y);
  // 4ボタンは同じ足場を共有。実際に押したときは改めて現在の位置を判定する。
  B.atFeet=(x,y)=>{
    const spot=I.spot({x,y});
    return {blocked:canDrop(x,y,spot),trapBlocked:[canTrap(0,x,y,spot),canTrap(1,x,y,spot)]};
  };
  B.trapDelay=(slot=0)=>T.trapWait*(a.hero===7?.55:1)/(1+.2*a.ranks[TRAP_SLOT+slot]);
  B.trap=(slot,x,y)=>{
    const why=B.canTrap(slot,x,y);
    if(why)return why;
    sim.farm.action({x,y});
    r.trapSlot=slot;
    const t={x,y,kind:r.traps[slot],pilot:true};
    const prev=s.traps.findIndex(o=>o.pilot&&o.kind===t.kind);
    if(prev<0)s.traps.push(t);else s.traps[prev]=t;
    sim.tidy.place(t,slot);sim.buddies.place(1);
    s.ev.push({k:'build',x,y,place:prev<0?'trap':'move'});
    r.trapCd[slot]=B.trapDelay(slot);return '';
  };
  const freeze=(e,n)=>{e.slow=Math.max(e.slow||0,n);};
  B.trigger=sim.gadgets.fire;
  let targets=[];
  const target=(t,range,prefer)=>{
    let best=null,score=Infinity;
    for(const e of targets) {
      if(e.dig||e.hp<=0||Math.abs(e.x-t.x)>range||Math.abs(e.y-t.y)>range)continue;
      const d=distance(e,t);
      if(d>range)continue;
      // 道で拠点を守る塔は進軍を優先。道外で投下した砲台と仲間は狩りを優先。
      const exposed=e.style==='mole'&&e.used&&e.freeze>0;
      const rank=e.robot?-125:exposed?-110:(e.wild!==undefined?((t.type<=0||t.keep)?60:3)+d:e.p)-(prefer?.(e)?100:0);
      if(rank<score){best=e;score=rank;}
    }
    return best;
  };
  function hit(t,e,dmg,from=t,source=0,back=false) {
    if(e.dig||e.hp<=0)return;
    const before=e.hp;
    dmg*=boostHit(s,e);
    const weak=t.type===8&&!!(e.cap?.weak||e.weak||e.kind===2&&a.opening);
    if(e.kind===2){
      if(a.opening>0)dmg*=T.openingBonus;
      if(e.duel&&!a.opening&&!e.freeze){
        const dot=Math.sin(e.duel.face)*(t.x-e.x)+Math.cos(e.duel.face)*(t.y-e.y);
        // 盾は正面だけ。囲んで反対側のゼンマイを狙える。
        if(a.warning?.move===1&&dot>0)dmg*=.54;
        if(dot<-.38&&a.warning)dmg*=1.32;
      }
      if(mobile(t))dmg*=T.bossHit[gunRank(s,t.type-1)];
    }
    if(e.robot)e.hp-=dmg;
    else if(e.wild!==undefined)sim.farm.strike(e,t,dmg);
    else e.hp=Math.round((e.hp-C.damage(e,t,dmg)*sim.life.surge.cover(e,t))*100)/100;
    if(source&&e.hp<before)sim.buddies.touch(e,source);
    e.push=Math.atan2(e.x-from.x,e.y-from.y);
    // このコマの描画専用。追撃・連鎖の始点は実際に当たった相手から取る。
    // t は 塔とは かぎらない（バディの蜜の破裂では 敵が始点＝kind は敵の種類）。塔の種類の表は、オペレーターの塔（type 0）のときだけ引く。
    if(s.shots.length<T.shotMax)s.shots.push({x:from.x,y:from.y,ex:e.x,ey:e.y,
      gun:t.type===0&&T.towerKinds[t.kind]?T.towerKinds[t.kind].gun+1:t.type,echo:from!==t,back,ultra:mobile(t)&&gunRank(s,t.type-1)===T.rankMax,
      hit:e.hp<before,finish:e.hp<=0,weak,high:e.kind===2||!!e.cap});
  }
  // 攻撃の塔の種類ごとの効き（パイロットの砲の「強化なし」と同じ形）：1 まわりも爆発・2 連鎖・3 遅くする・5 貫く
  function towerEffect(t,e,amount,gun,range){
    if(gun===3)freeze(e,1.3);
    else if(gun===2){
      let prev=e;
      const seen=[e];
      for(let i=0;i<2;i++){
        const o=targets.find(v=>!v.dig&&v.hp>0&&!seen.includes(v)&&distance(v,prev)<3.2);
        if(!o)break;
        hit(t,o,amount*.8,prev,8);seen.push(o);prev=o;
      }
    }else if(gun===1){
      for(const o of targets)if(o!==e&&o.hp>0&&distance(o,e)<=2.5)hit(t,o,amount*.85,e,8);
    }else if(gun===5){
      const dx=Math.sin(t.a),dy=Math.cos(t.a);
      for(const o of targets){
        if(o===e||o.hp<=0)continue;
        const x=o.x-t.x,y=o.y-t.y,along=x*dx+y*dy;
        if(along>0&&along<=range&&Math.abs(x*dy-y*dx)<.85)hit(t,o,amount*.8,t,8);
      }
    }
  }
  const attack=(t,dt)=>{
    if(t.broken>0){
      const speed=1+(mobile(t)&&sim.gadgets.battery(t)>=4?1:0)+(sim.life.mail.law===4?.7:0)+(sim.farm.active(BLUE)?1:0)+.7*I.aura(16,t)+I.aura(26,t)+.4*r.perks[4];
      t.broken=Math.max(0,t.broken-dt*speed);return;
    }
    if(t.jam>0)return;
    t.cd=Math.max(0,t.cd-dt*(t.ink?.5:1)*sim.events.reload(t));
    if(!targets.length)return;
    const personal=mobile(t),index=t.type-1;
    const spec=!t.type&&T.towerKinds[t.kind]||null;   // 攻撃の塔の種類（ふつうの攻撃塔・つみき砲・パイロットの砲は null）
    let dmg,cd,reach;
    if(personal)[dmg,cd,reach]=T.gunStats[index];
    else if(basic(t)){dmg=T.blockDamage;cd=T.blockInterval;reach=T.blockRange;}
    else if(spec){dmg=spec.dmg*(t.up?T.towerUp:1);cd=spec.cd;reach=spec.range+(t.up?T.upgradeRange:0);}
    else{
      dmg=T.turretDmg+(t.up?T.upgradeDamage:0);cd=T.turretCd;
      reach=T.turretRange+(t.up?T.upgradeRange:0);
    }
    const rank=personal?gunRank(s,index):0,custom=rank>=T.customAt;
    const field=personal?sim.gadgets.gun(t):null;
    const range=sim.events.range(t,reach+(field?.range||0)+(custom?(index===5?2:index===4?.8:0):0)+(personal?I.aura(9,t)*2+(a.hero===9&&distance(t,sim.home)<=T.guardRadius?2:0):I.aura(9,t)*T.towerReach));
    const e=target(t,range,index===7?o=>o.cap?.weak:null);
    if(!e)return;
    t.a=Math.atan2(e.x-t.x,e.y-t.y);
    if(t.cd>0)return;
    let amount=dmg;
    t.cd=cd;t.flash=.24;
    if(!personal){
      // 強くする塔の輪の中では、オペレーターの塔も強くなる（時計台＝連射・トーテム＝威力・アンテナ＝射程）。
      t.cd/=1+I.aura(7,t)*T.towerFast+(r.god===0?T.quickTower:0);   // 速攻タイプ＝塔の連射が少し速い
      amount=dmg*(1+I.aura(8,t)*T.towerStrong);
      hit(t,e,amount,t,8);
      if(spec)towerEffect(t,e,amount,spec.gun,range);
      return;
    }
    const big=I.aura(15,t),fast=I.aura(7,t),strong=I.aura(8,t);
    t.cd/=Math.min(3,1+field.fast+sim.buddies.rate(t)+(sim.farm.active(RED)?T.farmRate:0)+fast*.45+.09*rank+.28*E.bonus(1)+(I.cheer(t)?.26:0));
    amount*=(rank===T.rankMax?2.84:1+.14*rank)*Math.min(3,1+s.farm.power*T.farmPower+strong*.38+big*.22+(r.god===6?.2:0));
    // 連鎖・扇形の砲も、専用強化後は単体のボスに火力を集中できる。
    if(custom&&e.kind===2&&(index===2||index===4))amount*=1.65;
    if(index===7 && (e.cap?.weak||e.weak||(e.kind===2&&a.opening)))amount*=custom?3:2;
    if(custom&&index===7)amount*=1.15;
    if(field.big)amount*=1+(field.big===5?.83:.12*field.big);
    if(field.far&&distance(t,e)>reach)amount*=1+field.far;
    hit(t,e,amount,t,1);
    sim.buddies.assist(t,e,amount);
    sim.gadgets.mirror(t,e,amount,index);
    if(field.big===5)for(const o of targets)if(o!==e&&distance(e,o)<1.55)hit(t,o,amount*.28,e);
    if(custom&&index===0)hit(t,e,amount*.5);
    if(index===3)freeze(e,custom?2:1.3);
    if(index===6 && extras.length<12) extras.push({t,e,amount:amount*(custom?2:1),left:.43});
    if((a.hero===8 && ++r.chosen%4===0)||I.aura(17,t))hit(t,e,amount*.7);
    if(index===2){
      let prev=e;
      const seen=[e];
      for(let i=0;i<(custom?4:2);i++){
        const o=targets.find(v=>!v.dig && v.hp>0 && !seen.includes(v) && distance(v,prev)<3.2);
        if(!o)break;
        hit(t,o,amount*.8,prev);seen.push(o);prev=o;
      }
    }
    // 追加の判定があるのは範囲・氷の特殊強化・扇形・貫通だけ。
    if(index!==1&&!(index===3&&custom)&&index!==4&&index!==5)return;
    const spread=1+big*.34+(field.big>=4?.35:0)+(a.hero===6?.4:0);
    const dx=Math.sin(t.a),dy=Math.cos(t.a);
    for(const o of targets) {
      if(o===e||o.hp<=0)continue;
      const x=o.x-t.x,y=o.y-t.y,along=x*dx+y*dy;
      if(custom&&index===3&&distance(o,e)<2.4){hit(t,o,amount*.45,e);freeze(o,1.8);}
      else if(index===1 && distance(o,e)<=(custom?3.65:2.5)*spread)hit(t,o,amount*.85,e);
      else if(index===4&&along>0){
        const d=distance(o,t);
        if(along>d*(custom?.4:.7)&&d<=range*spread)hit(t,o,amount);
      }
      else if(index===5&&along>0&&along<=range&&Math.abs(x*dy-y*dx)<(custom?1.5:.85))hit(t,o,amount*.8);
    }
  };
  B.tick=(dt,ctx)=>{
    const pilot={x:ctx.kx,y:ctx.ky};
    sim.tidy.tick(dt,pilot);
    targets=sim.farm.targets.length?s.enemies.concat(sim.farm.targets):s.enemies;
    if(s.tidy)targets=targets.concat(s.tidy);
    sim.buddies.start(dt,ctx,targets);
    sim.gadgets.tick(dt,pilot,targets);
    for(const reserve of [r.bag,r.blocks]) for(let i=0;i<reserve.length;i++)reserve[i]=Math.max(0,reserve[i]-dt);
    for(let i=extras.length-1;i>=0;i--){
      const shot=extras[i];
      if((shot.left-=dt)>0)continue;
      extras.splice(i,1);
      if(shot.e.hp>0&&s.turrets.includes(shot.t)&&targets.includes(shot.e))hit(shot.t,shot.e,shot.amount,shot.t,0,true);
    }
    for(const t of s.turrets){t.flash=Math.max(0,(t.flash||0)-dt);attack(t,dt);}
    sim.buddies.fight(ctx,target);
    for(const station of r.stations) if(station.id===23 && (station.cd-=dt)<=0){
      const e=target(station,I.radius(station));
      if(e){
        station.cd=2.2/(1+.5*I.aura(11,station));hit(station,e,1+station.level,station,8);
      }
    }
    sim.tidy.finish();
  };
}
