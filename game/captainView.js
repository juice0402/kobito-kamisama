// 外装は各模型の上に取り付ける。発動と損壊の状態だけを判定側から読む。
import { T,bx } from '../engine/core.js';
import {pass} from './coopView.js';
import {TUNE} from './data/tune.js';
import { toyOf } from './data/captains.js';

const gold=0xffb92c,cream=0xffefd5,red=0xf44244,navy=0x243557,steel=0xa2b9ca;
export function dress(body,toy) {
  const part=new T.Group(); body.add(part);
  const b=(...v)=>bx(body,...v),p=(...v)=>bx(part,...v);
  const sides=[-1,1],id=toy.model;
  for(const x of sides) {
    b(.18,.13,.32,x*.19,.09,.04,navy);
    b(.13,.16,.17,x*.34,.28,0,gold);
  }
  b(.54,.05,.56,0,.62,0,cream);
  if(id==='tin') {
    p(.87,.62,.13,0,.32,.45,navy);
    p(.79,.54,.08,0,.32,.54,steel);
    p(.23,.23,.07,0,.32,.61,gold).rotation.z=.78;
    b(.09,.7,.11,0,.77,-.35,gold);
    for (const x of sides) {
      b(.25,.26,.1,x*.13,1.08,-.35,gold);
      b(.1,.11,.12,x*.13,1.08,-.35,navy);
    }
  } else if(id==='bear') {
    for(const x of sides) {
      b(.21,.21,.21,x*.25,.72,.02,0x77422f);
      p(.028,.67,.028,x*.16,1.05,0,cream).rotation.z=-x*.25;
      p(.45,.53,.43,x*.26,1.48,0,x>0?red:0x38d0e8);
      p(.34,.66,.34,x*.26,1.48,0,x>0?red:0x38d0e8);
      p(.1,.13,.05,x*.26-.09,1.58,.22,cream);
    }
    b(.23,.13,.11,0,.35,.3,cream);b(.1,.065,.04,0,.39,.37,navy);
  } else if(id==='magnet') {
    for(const x of sides){
      p(.22,.55,.29,x*.33,1,0,x>0?red:0x3caefa);
      p(.22,.14,.3,x*.33,1.33,0,steel);
    }
    p(.86,.19,.28,0,.79,0,navy); p(.32,.55,.22,0,.5,-.38,0x73ee93);
  } else if(id==='drum') {
    b(.51,.36,.49,0,.87,0,navy); b(.57,.09,.57,0,1.04,0,gold);
    b(.1,.28,.11,0,1.2,0,red);
    p(.7,.35,.42,0,.29,.45,red);p(.76,.08,.5,0,.5,.45,cream);
    for(const x of sides) p(.07,.58,.07,.29*x,.68,.49,gold).rotation.z=x*.4;
  } else if(id==='train') {
    b(.71,.13,1.03,0,.21,0,red);b(.72,.14,.66,0,.87,-.2,navy);
    p(.24,.37,.23,0,.78,.3,navy);p(.33,.1,.35,0,.97,.3,gold);
    for(const x of sides) for(const z of sides) b(.13,.27,.27,.375*x,.17,z*.26,navy);
    b(.29,.24,.1,0,.28,.56,gold);
  } else if(id==='yo') {
    b(.46,.14,.48,0,.84,0,navy);
    p(.06,.6,.06,.36,.74,.26,cream);
    for(const x of sides) p(.5,.5,.12,.36,.46,.31+x*.12,red);
    p(.23,.23,.09,.36,.46,.5,gold);
  } else if(id==='box') {
    b(.81,.39,.8,0,.21,0,0x6a37b3);b(.14,.41,.82,0,.21,0,gold);
    p(.88,.15,.82,0,.83,0,red);p(.15,.17,.83,0,.83,0,gold);
    for(const x of sides) p(.23,.17,.22,x*.14,1.01,0,gold).rotation.z=.4*x;
  } else if(id==='doll') {
    for(const x of sides) b(.18,.48,.19,.18*x,.93,.02,x>0?cream:toy.color).rotation.z=-x*.33;
    b(.14,.14,.08,.12,.46,.31,navy);
    for(let i=0;i<4;i++) p(.12,.04,.04,-.035*i,.15+i*.065,.29,0x84372b).rotation.z=-.4;
  } else if(id==='ink') {
    p(.49,.72,.31,0,.65,-.39,0x37e2f7); p(.29,.14,.26,0,1.08,-.39,navy);
    b(.73,.14,.65,0,.78,0,0xa347e7);
    b(.14,.66,.13,.44,.59,.21,gold);
    p(.26,.32,.21,.44,1.04,.21,0x6627be);
  } else {
    b(.75,.34,.68,0,.21,0,red);b(.78,.065,.7,0,.32,0,gold);
    b(.5,.34,.06,0,.49,.275,cream);
    b(.38,.16,.4,0,.83,0,red);
    for(const x of sides) p(.11,.11,.09,x*.11,.19,.35,gold).rotation.z=.7;
  }
  return (e,t)=>{
    const c=e.cap, on=c.active>0;
    part.visible=!c.broken;
    if(id==='bear' && !c.broken) body.position.y+=.38+Math.sin(t*3)*.09;
    if(id==='tin') part.rotation.x=c.weak || e.freeze?1.2:0;
    if(id==='drum' || id==='magnet') part.position.y=on?.09*Math.sin(t*21):0;
    if(id==='box') part.rotation.z=on?.65:0;
    if(id==='yo') { part.position.z=on?Math.sin(Math.PI*c.active/1.6)*1.7:0; part.rotation.y=on?t*9:0; }
    if(c.weak) body.rotation.z=.12*Math.sin(t*16);else body.rotation.z=0;
  };
}
// 名前の札・矢印・目盛り・細い円は出さない（しょーくん 12/30「雰囲気ぶち壊し・情報もよくわからない」）。
// 敵の力がとどく地面を、赤い面で静かに見せるだけ。ためている間は面が広がり、発動中は濃くなる。
// 返す値は、隊長をタップするときの当たり判定（全体図の連携・合図）。場所は模型の上。
export function captainSignals(g,sim,screen,ring,overview) {
  const marks=[];
  for(const e of sim.s.enemies) {
    if(!e.cap) continue;
    const c=e.cap, toy=toyOf[e.kind], [x,y]=screen(e.x,e.y);
    const spent=['bear','box','doll'].includes(toy.id)&&c.calls>=TUNE.maxCalls, linked=sim.coop.mode>1;
    const active=c.active>0&&!c.broken;
    const warn=!spent&&!e.freeze&&!c.broken&&!c.weak&&c.time<sim.captains.warning&&toy.id!=='nest';
    if(!overview&&(warn||active)) {
      const charge=warn?1-c.time/sim.captains.warning:1;
      g.save();
      g.globalAlpha=active?.5:.16+.2*charge;
      ring(e.x,e.y,sim.captains.radius*(active?1:.35+.65*charge),'#8d1433');
      g.globalAlpha=1;
      g.fillStyle='rgba(214,32,64,'+(active?.2:.06+.1*charge)+')';g.fill();
      g.restore();
    }
    if(!overview&&(y<95||y>innerHeight+80||x<0||x>innerWidth)) continue;
    const top=y-(overview?10:34);
    marks.push({x,y:top,w:overview?44:56,h:overview?20:30,id:e.id});
    if(linked&&c.weak>0&&c.who>0)pass(g,e,x,top-(overview?22:52),overview);
  }
  return marks;
}
