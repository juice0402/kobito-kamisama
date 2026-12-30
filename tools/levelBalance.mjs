// node tools/levelBalance.mjs [地図数]。初期装備で同じ道を歩く。時間切れ、資金・強化の事前配布はない。
import assert from 'node:assert/strict';
import {makeMap} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {TUNE} from '../game/data/tune.js';
import {patrol} from './patrol.mjs';
const n=Number(process.argv[2]||12),results=[];
for(const [plan,label] of [['rush','直行'],['farm','ファームと防衛'],['split','同・Lv.4止め'],['stall','防衛だけ続行']]){
  const runs=[];
  for(let seed=1;seed<=n;seed++){
    const map=makeMap(seed),sim=createSim(map,TUNE);
    const order=[0,1,2,3].map(i=>(i+seed)%4);
    const v=patrol(sim,map,order,{plan,limit:1800});
    assert(sim.s.phase);
    assert.equal(sim.s.run.earned,sim.s.run.coins+sim.s.run.spent);
    if(plan==='rush')assert(!sim.s.run.spent);
    if(plan==='stall')assert.equal(v.fights.length,0);
    if(plan==='split')assert(!v.maxAt);
    runs.push(v);
  }
  const median=arr=>arr.sort((a,b)=>a-b)[arr.length>>1]??'-';
  results.push({方針:label,地図:n,初戦秒:median(runs.flatMap(v=>v.visits.length?[v.visits[0][0]]:[])),
    主力Lv:median(runs.flatMap(v=>v.visits.length?[v.visits[0][2]]:[])),
    初戦突破:runs.filter(v=>v.fights.length).length,二体目突破:runs.filter(v=>v.fights.length>=2).length,
    勝利:runs.filter(v=>v.won).length,終了秒:median(runs.map(v=>v.seconds))});
}
console.table(results);
