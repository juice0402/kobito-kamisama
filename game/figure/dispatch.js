// 全体図の砲身と工場、拠点の紙吹雪。送信済みの発射・進軍・耐久と自軍の模型だけを見る。
import {leadGun,lines,covers,linkReach} from '../dispatch.js';
import {gear,gold,mint,navy,ivory,brass,aqua,ink,both,TAU} from './shape.js';

import {facility,hands,RISE,riseOf,risers} from './workshop.js';
const cog=s=>gear(s,0,0,0,.34);

function motor(b){
  for(const i of both){
    b.box(i*.5,.18,0,.3,.28,.74,navy,.04);
    b.box(i*.5,.32,.05,.23,.12,.53,mint,.02);
    b.box(i*.5,.33,.3,.24,.12,.12,ivory,.02);
  }
}
function fins(b){
  b.box(0,.57,-.46,.63,.36,.27,ink,.04);
  for(const i of both){
    b.box(i*.49,.63,-.44,.47,.27,.25,mint,.04);
    b.box(i*.68,.78,-.44,.19,.28,.24,ivory,.025);
  }
}
function cartridge(b){
  b.box(0,0,0,.45,.34,.42,brass,.045);
  b.box(0,.18,0,.52,.12,.5,mint,.03);
  b.box(0,.27,0,.22,.09,.23,ivory,.02);
}
function spark(b){b.lit=true;b.box(0,0,0,.18,.18,.64,'fff4d5',.025);}
function chip(b){b.box(0,0,0,.35,.13,.22,aqua,.01);}
function foil(b){b.box(0,0,0,.27,.18,.36,ivory,.025);}

export function commandToys(p){
  let sim,lead,reach,quiet,volley=0,started=false,health,celebrate=-1;
  function reset(){sim=lead=null;started=false;celebrate=-1;}
  function begin(next,reduce){
    if(sim!==next){reset();sim=next;}
    const {s}=sim;
    quiet=reduce;lead=leadGun(s);reach=linkReach(lines(s));volley=0;
    // 区間の切替やボス討伐を防衛成功と数えない。攻め込まれずに全部の道が静まったときだけ。
    if(!started&&s.run.alert){started=true;health=s.hp;}
    if(started&&!s.run.alert&&!s.run.gates){
      if(health===s.hp&&!s.phase)celebrate=s.t;
      started=false;
    }
    const u=(s.t-celebrate)/.92;
    if(quiet||u<0||u>=1||s.trip.warning)return;
    for(let i=0;i<14;i++){
      const a=i*TAU/14,r=1.6+u*(2.4+i%3);
      p.at(Math.sin(a)*r,1.9+(4+i%4)*4*u*(1-u),Math.cos(a)*r-1.25,a,(1-u*u)*1.6,a+u*8,u*7);
      if(i%2)p.add('winFoil',foil);else p.add('winChip',chip);
    }
  }
  function gun(o,r){
    // 親子の相対位置は発射元のまま。着弾点へは伸ばさない。
    if(o===lead)p.add('relayFins',fins,0,0,0,0,1.18);
    if(o.type<=0&&covers(lead,o,reach))p.add('relayMotor',motor);
    if(quiet||o.type>0||r<=.02||volley>=6||sim.s.trip.warning)return;
    volley++;
    const travel=1-r;
    p.add('relayFlash',spark,0,o.type===-1?.63:.89,.82+travel*1.24,0,Math.min(1,r*2));
    if(o===lead||o.up){
      for(const i of both)p.add('winChip',chip,i*(.17+travel*.62),.8+travel*.64,.75+travel*.5,i*travel*3,r,travel*4);
    }
  }
  function factory(working,time){
    const u=working&&!quiet?(Math.sin(time*5)+1)*.5:0;
    p.add('relayCargo',cartridge,.55,1.16+.5*u,-.25,0,1.05);
  }
  function stations(sim,cx,cy,local,cover,sky,dashboard,reduce,t){
    const s=sim.s
    const show=(id,o,level,working=true,connected=false)=>{
      const x=o.x-cx,z=o.y-cy
      if(!local(x,z))return
      p.shade(x,z,.978)
      const size=(sky?1.532:1)*(1+.049*(level-1))*(cover(x,z,1)?.51:1),rise=riseOf(sky)
      p.at(x,.067,z,0,size)
      // 強化のたびに 台が1段 重なって、背がのびる
      for(let i=1;i<level;i++)p.add('riser'+(i&1),risers[i&1],0,(i-1)*rise,0,0,1,0,0,1,rise/RISE)
      if(level>1)p.at(x,.067+(level-1)*rise*size,z,0,size)
      p.add('station'+id,b=>facility(b,id))
      if(dashboard&&connected)factory(working,t)
      if(o.mod)p.add('mod'+o.mod,b=>b.ring(0,0,0,.766,.063,o.mod===1?gold:mint),0,.172,0)
      if(id===7)p.add('clock',hands,0,1.468,.393,0,.853,0,-t*1.3)
      else if([5,11,12,17,23,26].includes(id)){
        const run=working&&!reduce
        p.add('cog',cog,0,.85,id===5?.304:.572,0,.715,0,run?t*1.58:0)
        if(run&&(id===5||id===12)){
          for(let j=0;j<2;j++){
            const u=(t*.84+j*.5+x*.37+z*.17+100)%1
            p.add('steam',b=>b.ball(0,0,0,.45,.38,.45,ivory),.26+.36*u,1.74+u,-.18,0,Math.sin(Math.PI*u)*.83)
          }
        }
      }
    }
    for(const rig of s.trip.rigs)show(5,sim.resNodes[rig.node],rig.level,!sim.life.surge.jammed(rig.node)&&(s.run.stock[rig.node]>0||rig.level>=5),s.run.belts.includes(rig.node))
    for(const f of s.run.stations)show(f.id,f,f.level)
  }
  return {begin,gun,stations,reset};
}
