// 巣を持たない時計ウサギ。足元の風切りと背負った歯車が目印。
// 姿と軌跡は地上専用。報酬だけを通常の納品と強化に流す。
import {RABBIT,RED} from './data/farm.js';
import {gap,face} from './royalPath.js';

export function wanderer(sim,map,T){
  const {s,home}=sim;
  const c={kind:RABBIT,toys:[],prints:[]};
  const W={camp:c,next:T.roverFirst,round:0};
  let legs=[];
  function spawn(){
    const slots=s.trip.route.slice(s.cores);
    if(!slots.length)return;
    const i=slots[(map.seed+W.round)%slots.length],end=map.capes[i];
    const b=map.nodes[i+1],nav=sim.duel.nav();
    const sign=(W.round%2?1:-1)*b.dir[0];
    const from=nav.stand({x:home.x+sign*5,y:home.y+b.dir[1]*10});
    const side=nav.stand({x:b.x-b.dir[0]*6,y:b.y-b.dir[1]*7});
    W.next=s.t+T.roverGap;
    W.round++;
    if(!from||!side||!end)return;
    legs=nav.plan(from,side);
    legs.push(...nav.plan(legs.at(-1)||from,end));
    if(!legs.length||gap(legs.at(-1),end)>1)return;
    W.region=i;
    c.toys=[{...from,wild:RABBIT,rover:true,face:face(from,legs[0]),hp:9,max:9,
      angle:0,hit:0,slot:0,wait:0,freeze:0,slow:0,printed:0}];
    c.prints.length=0;
  }
  W.tick=(dt,p)=>{
    if(!c.toys.length&&s.t>=W.next)spawn();
    const e=c.toys[0];
    while(c.prints.length&&c.prints[0].end<s.t)c.prints.shift();
    if(!e)return;
    for(const k of ['freeze','hit','wait','slow'])e[k]=Math.max(0,e[k]-dt);
    const d=gap(e,p);
    const startled=d<5.4;
    const q=legs[0];
    if(!q){
      e.hide??=s.t+3.8;
      if(s.t>=e.hide){c.toys=[];return;}
    }else if(!e.freeze&&!e.wait){
      const len=gap(e,q);
      const speed=(startled?3.38:1.63)*(e.slow?.42:1);
      const a=Math.min(1,speed*dt/Math.max(.001,len));
      e.face=face(e,q);
      e.x+=(q.x-e.x)*a;e.y+=(q.y-e.y)*a;
      if(a===1)legs.shift();
      if(e.printed<=s.t){
        c.prints.push({x:e.x,y:e.y,face:e.face,end:s.t+2.8});
        e.printed=s.t+.31;
      }
      if(e.pause==null||s.t>e.pause){
        e.wait=startled?.45:1.36;e.pause=s.t+4.52;
      }
    }
    e.weak=!!(e.freeze||e.wait||!q);
    if(d>7)return;
    const j=s.traps.findIndex(t=>!t.pilot&&gap(t,e)<T.trapRadius);
    if(j>=0)sim.arsenal.trigger(s.traps.splice(j,1)[0],e);
    if(e.hp>0)sim.farm.targets.push(e);
  };
  W.finish=()=>{
    const e=c.toys[0];
    if(!e||e.hp>0)return;
    sim.economy.award(T.wildCoins[RABBIT],e);
    sim.economy.deposit(2+(W.region%2),1,e);
    s.farm.until[RABBIT-RED]=s.t+T.buffTime;
    s.ev.push({k:'buff',id:RABBIT,x:e.x,y:e.y},{k:'wild',id:RABBIT,x:e.x,y:e.y});
    c.toys=[];c.prints.length=0;
  };
  return W;
}
