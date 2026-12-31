// node tools/runBalance.mjs 24 3 orders で地域の全順を1回ずつ訪問する。難度や報酬は本体のまま。
import assert from 'node:assert/strict';
import {makeMap} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {TUNE} from '../game/data/tune.js';
import {patrol} from './patrol.mjs';
function permutations(a){
  return a.length?a.flatMap(x=>permutations(a.filter(y=>y!==x)).map(t=>[x,...t])):[[]];
}
const rules=Number(process.argv[3]||3),orders=permutations(['ice','lava','jungle','ruins']);
const n=Number(process.argv[2]||24),all=process.argv[4]==='orders';
// 第4引数に 7,4 などを指定して、同じタネで編成を比較する。
const pets=process.argv[5]?.split(',').map(Number);
const runs=[];
let checks=0,big=0;
for(let seed=1;seed<=n;seed++){
  const map=makeMap(seed),sim=createSim(map,TUNE,{rules,pets}),guest=createSim(map,TUNE,{rules});
  if(pets)assert.deepEqual(sim.s.run.pets,pets);
  const order=orders[(seed-1)%24],corners=order.map(v=>sim.regions.indexOf(v));
  function sample({s,arsenal:B},frame){
    if(frame%80&&!s.phase)return;
    const m=sim.snap();
    assert(guest.load(m),'復元失敗 '+seed+' '+s.t+' '+JSON.stringify([m.a,m.d,m.o,m.v[2]]));
    assert.equal(guest.s.run.coins,s.run.coins);
    assert.deepEqual(guest.s.trip.ranks,s.trip.ranks);
    assert.deepEqual(guest.s.trip.route,s.trip.route);
    assert.equal(guest.s.trip.arena,s.trip.arena);
    assert.deepEqual(guest.s.res,s.res);
    assert.equal(guest.s.phase,s.phase);
    assert.equal(s.run.earned,s.run.coins+s.run.spent);
    assert(s.res.every(n=>n>=0&&n<=TUNE.stash));
    assert(B.count()<=B.limit());
    big=Math.max(big,Buffer.byteLength(JSON.stringify(m)));checks++;guest.s.ev.length=0;
  }
  const v=patrol(sim,map,corners,{sample});
  assert.deepEqual(v.bosses,order.slice(0,sim.s.cores));
  assert(sim.s.phase,'時間超過 '+seed);
  if(all)console.log(seed,order.join('/'),v.visits[0]?.slice(0,3),v.fights,v.hp,v.seconds);
  runs.push(v);
}
const span=arr=>{
  arr.sort((a,b)=>a-b);
  return [arr[0],arr[arr.length>>1],arr.at(-1)];
};
const wins=runs.filter(v=>v.won);
console.log('勝利',wins.length,'/',n,' 15分超',wins.filter(v=>v.seconds>900).length,'クリア秒',span(wins.map(v=>v.seconds)));
console.log('初戦開始秒',span(runs.map(v=>v.visits[0]?.[0])),'主力Lv',span(runs.map(v=>v.visits[0]?.[2])),
  '初Lv.5秒',span(wins.map(v=>v.maxAt)),'同期照合',checks,'回、最大',big,'バイト');
assert(big<1900);
