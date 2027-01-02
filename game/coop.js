// 隊列と準備の時計。1=従来の隊列・猶予、2=連携、3=連携＋準備（本編）。
import {interval} from './raids.js';
import {walkable} from './mapgen.js';
import {RED} from './data/farm.js';
export const drillSeed=30;
export const drillTitles=['通常の作戦','従来の隊列','連携のみ','連携＋準備'];
const clock=[0,15,35,55,90];

export function regroup(left,cap,bonus){
  return Math.min(left,cap+Math.min(bonus,Math.max(0,left-cap)*.5));
}

export function cooperation(sim,map,T,setup,stops){
  const {s,waves,enemyRoad,captains:C}=sim;
  const drill=!!setup.drill, mode=setup.drill||setup.rules||3;
  const z=s.relay={clear:0,first:0,born:0,serial:0,target:0,x:0,y:0,time:0,track:0,rest:0};
  const co=sim.coop={drill,mode,duration:clock.at(-1)};
  const crossings=map.roads.map(({pts},r)=>{
    if(r<enemyRoad)return;
    const end=pts.length-1,mid=Math.round((end+stops[r])/2);
    for(const shift of [0,-1,1,-2,2]){
      const p=mid+shift;
      if(p-stops[r]<5||end-p<5)continue;
      const [x,y]=pts[p];
      if(!walkable(map,Math.round(x),Math.round(y)) ||
          map.blocks.some(b=>Math.hypot(x-b.x,y-b.y)<b.r+.55))continue;
      const [a,b]=pts[p-1], [u,v]=pts[p+1],len=Math.hypot(u-a,v-b);
      if(len)return {r,x,y,p,dx:(u-a)/len,dy:(v-b)/len};
    }
  });
  co.mark=()=>z.track&&!s.trip.warning?crossings[z.track-1]:null;
  co.interval=w=>drill?Math.max(0,clock[s.wave]-s.t):Math.max(T.waveFloor,interval(T,s.t)*(w.rhythm??1));
  function convoy(w,r){
    const m=crossings[r],u=w.units;
    if(mode<2||w.flank!=null||!m||!u.includes(5)||!u.includes(1)||!C.available(5)||
       u.length+s.enemies.length+T.maxCalls>T.enemyMax)return;
    // p は道の節点単位。進軍式と同じ単位で到着時間の差だけ出現をずらす。
    const length=map.roads[r].pts.length-1-m.p;
    const lead=length/(T.enemySpeed*T.leaders.bear[1]), delay=lead-length/(T.enemySpeed*T.runnerSpeed);
    if(!(delay>w.gap && lead<s.left && delay+(u.length-2)*w.gap<s.left))return;
    w.units=[5,...u.filter(v=>v===1),...u.filter(v=>v!==1&&v!==5)];
    w.split=0; w.chase=delay; z.track=r+1;
  }
  co.begin=w=>{
    z.track=0;z.rest=0;w.chase=0;
    s.left=co.interval(w);
    if(!w.special)convoy(w,sim.raids.road(w));
  };
  co.clear=w=>{
    if(s.queue||s.enemies.some(e=>e.kind!==2)||z.clear===s.wave)return;
    z.clear=s.wave; z.track=0;
    const cap=Math.max(T.raidLead,T.regroup-w.area*T.regroupDrop);
    const pause=regroup(s.left,cap,mode===3?T.restBonus:0);
    // 試遊の5場面は同じ時計で比較する。準備の誘導だけを計算した秒数に限る。
    if(!drill)s.left=pause;
    if(mode===3)z.rest=s.t+pause;
  };
  co.intro=e=>{
    if(e.kind===5&&!z.first){z.first=e.id;z.born=s.t;}
  };
  if(!drill)return co;
  // この道と巣は seed 30 の第2地域。初期装備と強化は普段の編成を利用。
  const r=enemyRoad+1;
  s.trip.route=[0,1,2,3];sim.trip.lane=()=>r;
  waves.splice(0,waves.length,...[[5],[5,1,1,1],[0,1,0,1,0],[7,6,1,0,1]].map((units,i)=>({
    area:1,units,leaders:units.filter(k=>k>3),split:0,boss:false,gap:i===1?.82:1.35,
    team:'practice',firstGap:i===3?4.6:0
  })));
  const [x,y]=sim.at(r,9);
  // 練習場の備え付けは常設の攻撃塔。パイロットの設置枠を使わない。
  sim.arsenal.add({x:x-2.5,y:y-.5},0);
  s.left=0;s.res[0]=3;s.res[1]=4;s.farm.next=91;
  co.start=19;
  const [px,py]=sim.at(r,co.start);
  co.spawn={x:px-3.4,y:py+3.8};
  const den=s.farm.camps.find(c=>c.kind===RED);
  if(den){den.toys=[];den.back=clock[2];}
  co.delayDen=()=>{
    if(den?.back && den.back<=s.t && den.cycle===1 && s.run.alert===2)den.back=s.t+1;
  };
  return co;
}
