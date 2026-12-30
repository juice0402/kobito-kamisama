// node tools/levelBalance.mjs。実際の出現・報酬と装備で2体目までを比較。
// 操作の代わりに位置を直接指定。初期編成でオペレーター建築なし。移動時間や回避の腕は含まない。
import assert from 'node:assert/strict';
import {makeMap} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {TUNE} from '../game/data/tune.js';

function play(map,focus){
  const sim=createSim(map,TUNE),{s,arsenal:B}=sim,r=s.run,a=s.trip;
  const cap=j=>focus&&j===0?TUNE.rankMax:TUNE.customAt;
  const plan=[0,5,3,2,1,4]; // 連射砲、カメ、花火、ばね、大砲、ビーバー
  let pilot=map.spawn,first=0,maxAt=0,second=0,atFirst=0,atSecond=0;
  for(let i=0;i<13000&&!s.phase&&s.cores<2;i++){
    if(i%20===0){
      const lead=s.enemies.filter(e=>e.p<=23).sort((a,b)=>a.p-b.p)[0];
      if(i<200){
        pilot=sim.first.gate;
        if(!B.count())B.drop(pilot.x,pilot.y,0);
      }else if(!lead){
        pilot=map.spawn;
        const slot=plan.find(j=>a.ranks[j]<cap(j));
        if(slot!=null&&sim.trip.grow(slot)&&!maxAt&&a.ranks[slot]===TUNE.rankMax)maxAt=s.t;
      }else{
        // 毎秒1操作。主力を3基並べてから花火とばねを置き、寿命で空いた分を補う。
        const {r:lane}=lead;
        let p=11;
        if(B.count()<B.limit()){
          for(const pos of [9,12,15,7,17])if(!B.drop(...sim.at(lane,pos),0)){p=pos;break;}
        }else{
          for(const [slot,pos] of [[1,13.5],[0,10.5]])if(!B.trap(slot,...sim.at(lane,pos))){p=pos;break;}
        }
        const [x,y]=sim.at(lane,p);
        pilot={x,y};
      }
    }
    sim.step(.05,{kx:pilot.x,ky:pilot.y,bx:pilot.x,by:pilot.y});
    if(s.cores===1&&!first){first=s.t;atFirst=r.earned;}
    if(s.cores===1&&!second&&s.enemies.some(e=>e.kind===2)){second=s.t;atSecond=r.earned;}
    s.ev.length=0;
  }
  assert.equal(r.earned,r.coins+r.spent);
  assert(a.ranks.filter(n=>n===TUNE.rankMax).length<=(focus?1:0));
  return {first,maxAt,second,atFirst,atSecond,won:s.cores===2};
}

const seen=new Set(),maps=[];
for(let seed=1;seen.size<24;seed++){
  assert(seed<=1000);
  const map=makeMap(seed),sim=createSim(map,TUNE);
  const order=sim.s.trip.route.map(i=>sim.regions[i]).join('/');
  if(!seen.has(order)){maps.push(map);seen.add(order);}
}
for(const focus of [true,false]){
  const runs=maps.map(m=>play(m,focus)),count=f=>runs.filter(f).length;
  const range=key=>{
    const a=runs.map(x=>x[key]).filter(Boolean).sort((a,b)=>a-b);
    return a.length?[a[0],a[a.length>>1],a.at(-1)].map(Math.round):'-';
  };
  console.log(focus?'集中':'Lv.4で分散',runs.length,'通り、1体目撃破',count(x=>x.first),'2体目撃破',count(x=>x.won),
    '2体目出現までに最大',count(x=>x.maxAt&&x.maxAt<=x.second));
  console.log('最小・中央値・最大　1体撃破秒',range('first'),'累計コイン',range('atFirst'),
    '初Lv.5秒',range('maxAt'),'2体目出現秒',range('second'),'累計コイン',range('atSecond'));
}
