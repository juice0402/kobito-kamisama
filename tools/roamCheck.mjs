// 外周の四方向から地面を歩き、鉱脈や木で止まらず拠点へ着けるか。
import assert from 'node:assert/strict';
import {makeMap} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {TUNE as T} from '../game/data/tune.js';

let trips=0;
for(let seed=1;seed<=48;seed++){
  const map=makeMap(seed),sim=createSim(map,T);
  sim.s.wave=2;
  for(const [i,o] of sim.posts.posts.entries()){
    const e={...o,id:1,kind:4,hp:8,cap:{}};
    const index=(seed+2)%3?0:1;
    sim.roam.assign(e,{special:0},index);
    assert(e.field);
    for(let tick=0;tick<1300&&e.p>0;tick++){
      if(tick===145)sim.roam.push(e,4);
      const x=e.x,y=e.y;
      sim.roam.step(e,1,.1,sim.home);
      assert(Math.hypot(x-e.x,y-e.y)<.101);
      assert(map.tile[Math.round(e.x)+map.W*Math.round(e.y)]);
    }
    assert.equal(e.p,0,'経路 '+seed+' / '+i+' '+[e.x,e.y]);
    trips++;
  }
}
console.log('ROAM OK',trips,'経路');
