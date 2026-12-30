// node tools/runBalance.mjs [地図数] [ルール] [orders]。orders は自動抽選の24順を1回ずつ。資源・戦闘・時間は本体と共通。
// 位置は採掘・投下のたびに直接指定する。移動、指操作、全体図の減速を含まない。
import assert from 'node:assert/strict';
import {makeMap} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {TUNE} from '../game/data/tune.js';

const rules=Number(process.argv[3]||3);
assert([1,2,3].includes(rules));
const orders=process.argv[4]==='orders',seen=new Set();
const times=[],n=orders?24:Number(process.argv[2]||50);
const stages=Array.from({length:4},()=>({count:0,peak:0,earned:0,spent:0,output:0,rigs:0,draw:0}));
let records=0,big=0;
for(let seed=1,runs=0;runs<n;seed++){
  assert(seed<=Math.max(1000,n),'24順が揃わない');
  const map=makeMap(seed),sim=createSim(map,TUNE,{rules}),guest=createSim(map,TUNE,{rules});
  const {s,arsenal:B,economy:E}=sim,a=s.trip,r=s.run;
  const order=a.route.map(i=>sim.regions[i]).join('/');
  if(orders&&seen.has(order))continue;
  seen.add(order);runs++;
  const veins=[1,0,2,3].map(id=>sim.veins.find(o=>o.res===id));
  const buy=[0,5,0,0,3,0,1,5,2,5,4,5];
  let area=-1,peak=0,next=0,paths=0;
  // 画面の道しるべを見てつみき砲を移し、挟撃時には交互にタレットを置く。
  let lanes=[sim.trip.lane()],turn=0;
  function record(){
    const t=stages[area];t.count++;t.peak+=peak;t.spent+=r.spent;t.earned+=r.earned;
    t.output+=s.deposits[0]+s.deposits[1];t.draw+=r.draw;t.rigs+=a.rigs.filter(f=>f.level===5).length;
  }
  const place=(n,id)=>sim.build(n.x,n.y,id);
  function invest(pt){
    for(const n of [1,0]){
      const node=sim.resNodes[n],rig=a.rigs.find(f=>f.node===n);
      if(!rig)place(node,5);
      else if(!r.belts.includes(n)&&rig.level<4)place(node,13);
      else if(rig.level<5)place(node,1);
    }
    if(a.rigs.length<2||!a.rigs.every(f=>f.level>=3))return;
    const node=sim.resNodes[1];
    for(const id of [11,12])if(!r.stations.some(t=>t.id===id)){
      for(let i=0;i<12;i++)if(!sim.build(node.x+4.2*Math.sin(i*.53),node.y+4.2*Math.cos(i*.53),id))break;
    }
    for(const [index,id] of [[14,7],[18,8],[10,0],[19,0]]){
      const [x,y]=pt[index];
      if(!sim.build(x+2,y,id))break;
    }
  }
  for(let i=0;i<24000&&!s.phase;i++){
    if(area!==s.cores && s.cores<4){
      if(area>=0)record();
      area=s.cores;peak=next=0;
    }
    const sec=i/20;
    const p=sec<8?map.spawn:sec<25?veins[0]:sec<44?veins[1]:sec<60?veins[2]:sec<72?veins[3]:map.spawn;
    sim.mine(p.x,p.y);
    if(i%20===0){
      const signal=sim.raids.trails();
      if(signal&&paths!==signal){
        paths=signal;next=turn=0;
        lanes=[0,1,2,3].filter(i=>paths&(1<<i)).map(i=>i+sim.enemyRoad);
      }
      const pts=map.roads[lanes[turn%lanes.length]].pts;
      if(next<3){
        const road=map.roads[lanes[next%lanes.length]];
        sim.build(...road.pts[11+3*next++],6);
      }
      // 常設のつみき砲と分け、交戦中は毎秒1か所までパイロットが空き枠を補う。
      if(s.enemies.length&&B.count()<B.limit()){
        for(const index of [13,16,19,10,22,7,25])if(!B.drop(...pts[index])){turn++;break;}
      }
      invest(pts);
      while(buy.length&&a.ranks[buy[0]]===TUNE.rankMax)buy.shift();
      if(buy.length&&sim.trip.grow(buy[0]))buy.push(buy.shift());
      if(r.choice)E.pick(r.choice[0],r.draw);
      if(r.bless!==1)E.bless(1);
    }
    sim.step(.05,{kx:p.x,ky:p.y,bx:p.x,by:p.y});
    peak=Math.max(peak,s.enemies.length);
    if(i%80===0||s.phase){
      const m=sim.snap();
      assert(guest.load(m),'復元失敗 '+seed+' '+s.t);
      assert.equal(guest.s.run.coins,r.coins);
      assert.deepEqual(guest.s.trip.ranks,a.ranks);
      assert.equal(guest.s.phase,s.phase);
      assert.deepEqual(guest.s.res,s.res);
      assert.equal(r.earned,r.coins+r.spent);
      assert(s.res.every(n=>n>=0&&n<=TUNE.stash));
      assert(B.count()<=B.limit());
      big=Math.max(big,Buffer.byteLength(JSON.stringify(m)));records++;
    }
    s.ev.length=0;guest.s.ev.length=0;
  }
  assert(s.phase,'時間超過 '+seed);
  if(area<4)record();
  if(s.phase===2)times.push(s.t);
  if(orders)console.log(seed,order,s.cores,s.hp,Math.round(s.t));
}
times.sort((a,b)=>a-b);
console.log('ルール',rules,'15分超',times.filter(t=>t>900).length,'工業化戦略 勝利',times.length,'/',n,' 最短・中央値・最長（ゲーム内秒）',
  [times[0],times[Math.floor(times.length/2)],times.at(-1)].map(Math.round));
console.table(stages.map(({count,...v},i)=>({地域:i+1,地図数:count,
  ...Object.fromEntries(Object.entries(v).map(([k,x])=>[k,+(x/count).toFixed(1)]))})));
console.log('同期照合',records,'回、最大',big,'バイト');
