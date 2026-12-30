// 同じ地図・訪問順・自動建設で、見えている中隊長に一度だけ介入した時との差。
// 通常兵の居場所は参照しない。4Hzの写し、判断は0.5秒ごと。実機や人の会話は測れない。
import assert from 'node:assert/strict';
import {makeMap} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {TUNE} from '../game/data/tune.js';
import {patrol} from './patrol.mjs';
import {distance} from '../game/economy.js';

const n=Number(process.argv[2])||24;
function run(seed,help){
  const map=makeMap(seed),sim=createSim(map,TUNE),view=createSim(map,TUNE);
  const handled=new Set(),special=new Set(),cross=new Set(),local=new Set(),close=new Set();
  let battles=0,overlap=0,peak=0,offRoad=0;
  const result=patrol(sim,map,[0,1,2,3].map(i=>(i+seed)%4),{sample:({s},frame)=>{
    const enemies=s.enemies;
    const boss=s.trip.arena>=0,active=sim.events.active();
    const hero={x:s.run.heroX,y:s.run.heroY};
    if(active){
      special.add(s.wave);
      if(boss)cross.add(s.wave);
    }
    if(boss){
      battles++;
      if(enemies.some(e=>e.kind!==2))overlap++;
    }
    if(frame%5)return;
    let near=0;
    for(const e of enemies)if(e.kind!==2){
      if(e.field)offRoad++;
      if(distance(hero,e)<=6){
        if(e.cap)close.add(e.id);
        if(active&&e.event===active)local.add(s.wave);
        near++;
      }
    }
    peak=Math.max(peak,near);
    if(!help)return;
    assert(view.load(sim.snap()));
    const pick=view.s.enemies.find(e=>e.cap&&!handled.has(e.id)&&
      (e.cap.who===1||distance(e,hero)<4||e.p<11));
    if(!(frame%10)&&pick&&sim.captains.tap(pick.x,pick.y,pick.id))handled.add(pick.id);
    view.s.ev.length=0;
  }});
  assert(battles>0&&offRoad>0);
  return {won:+result.won,time:result.seconds,hp:result.hp,attacks:result.shots,special:special.size,
    cross:cross.size,local:local.size,close:close.size,peak,overlap:Math.round(100*overlap/battles),
    taps:handled.size,links:sim.s.relay.serial};
}
const sum=(items,k)=>items.reduce((n,r)=>n+r[k],0);
const median=(items,k)=>items.map(o=>o[k]).sort((a,b)=>a-b)[items.length>>1];
const hands=[[],[]];
for(let seed=1;seed<=n;seed++)for(const help of [0,1])hands[help].push(run(seed,help));
for(const [i,arr] of hands.entries()){
  const report={};
  for(const k of Object.keys(arr[0]))report[k]=[sum(arr,k),median(arr,k)];
  console.log(i?'建設と介入':'建設のみ','[計,中央]',JSON.stringify(report));
}
for(const field of ['hp','time']){
  const diff=hands[1].map((row,i)=>row[field]-hands[0][i][field]);
  console.log(field,'介入時の増減　増・同・減',diff.filter(v=>v>0).length,diff.filter(v=>!v).length,diff.filter(v=>v<0).length);
}
