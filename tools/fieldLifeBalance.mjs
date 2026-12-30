// パイロットの経路・装備・建築を揃え、画面に見える突撃の準備だけを止める場合と比較。
import assert from 'node:assert/strict';
import {makeMap} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {TUNE} from '../game/data/tune.js';
import {patrol} from './patrol.mjs';
import {gap} from '../game/royalPath.js';

function permutations(a){
  return a.length?a.flatMap(x=>permutations(a.filter(y=>y!==x)).map(t=>[x,...t])):[[]];
}
const orders=permutations(['ice','lava','jungle','ruins']);
const n=Number(process.argv[2])||24;
const median=xs=>xs.slice().sort((a,b)=>a-b)[Math.floor(xs.length/2)];
for(const help of [false,true]){
  const results=[];
  for(let seed=1;seed<=n;seed++){
    const map=makeMap(seed),sim=createSim(map,TUNE,{rules:3}),peer=createSim(makeMap(seed),TUNE,{rules:3});
    const attack=new Set(),factory=new Set(),charge=new Set(),bystander=new Set(),incoming=new Set();
    let tap=0,far=0,range=0,peak=0,skips=0;
    const plan=process.argv.includes('--orders')?orders[(seed-1)%24].map(x=>sim.regions.indexOf(x)):[0,1,2,3].map(j=>(j+seed)%4);
    const run=patrol(sim,map,plan,{sample:({s,life},frame)=>{
      if(frame%5)return;
      const a=life.surge;
      if(a.id){
        if(!attack.has(a.id)&&gap(sim.home,{x:s.run.heroX,y:s.run.heroY})>17)far++;
        attack.add(a.id);
        if(a.site)factory.add(a.id);
        if(a.mode===3)charge.add(a.id);
      }
      for(const e of s.enemies)if(e.diverted)incoming.add(e.id);
      for(const c of s.farm.camps)if(c.toys.some(e=>e.fright>s.t))bystander.add(c);
      if(!a.id&&frame%100)return;
      const msg=sim.snap();
      peak=Math.max(peak,JSON.stringify(msg).length);
      assert(peer.load(msg),'同期 '+seed+' '+s.t+' '+msg.lf);
      assert.deepEqual(peer.snap().lf,msg.lf);
      const b=peer.life.surge;
      if(!help||b.mode!==2||frame%10)return;
      const seen=peer.s.enemies.find(e=>e.id===b.id);
      if(seen&&sim.captains.tap(seen.x,seen.y,b.id))tap++;
      else skips++;
    }});
    range=sim.life.initial.length-sim.life.blocks.length;
    const v={win:+run.won,time:run.seconds,hp:run.hp,attack:attack.size,far,factory:factory.size,
      charge:charge.size,tap,skips,range,wild:bystander.size,incoming:incoming.size,peak};
    results.push(v);
    if(process.argv.includes('--detail'))console.log(seed,+help,...Object.values(v));
  }
  console.log(help?'建設と迎撃':'建設のみ',Object.fromEntries(Object.keys(results[0]).map(k=>{
    const a=results.map(v=>v[k]);return [k,[a.reduce((u,v)=>u+v),median(a),Math.max(...a)]];
  })));
}
