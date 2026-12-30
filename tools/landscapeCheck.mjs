import assert from 'node:assert/strict';
import {makeMap,walkable} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {TUNE as T} from '../game/data/tune.js';
import {gap} from '../game/royalPath.js';

// 四地域のボタンへ陸続きで行ける。カメラの移動や装飾に頼らず、実際の地面を調べる。
let tried=0;
for(let seed=1;seed<=100;seed++){
  const m=makeMap(seed),a=createSim(m,T),nav=a.duel.nav();
  assert.equal(m.mills.length,4);
  assert.equal(new Set(m.mills.map(q=>q.biome)).size,4);
  for(const q of m.mills){
    assert.equal(m.nodes[q.i+1].biome,q.biome);
    assert(walkable(m,q.x,q.y)&&nav.free(q));
    assert(m.ports.every(p=>gap(q,p)>=3.8)&&m.ridges.every(p=>gap(q,p)>1.78));
    assert(a.s.farm.camps.every(p=>gap(q,p)>2.35));
    const end=nav.plan(m.capes[q.i],q).at(-1);
    assert(end&&gap(end,q)<.1);
    tried++;
  }
}
const m=makeMap(7);
assert.deepEqual(m.mills,makeMap(7).mills);
const newGame=()=>createSim(m,T);
for(const q of m.mills){
  const a=newGame(),b=newGame(),{s}=a,{mills:M}=a.life;
  const step=p=>M.tick(.1,p);
  const enemy={x:q.x,y:q.y,kind:0,freeze:0,hp:30};
  const boss={...enemy,kind:2,hp:700},far={...enemy,...m.spawn},air={...enemy,air:1};
  s.enemies=[enemy,far,boss,air];
  const t={x:q.x,y:q.y,cd:1,broken:.1},other={...t,...m.spawn};
  s.turrets=[t,other];
  s.t=42;
  step(m.spawn);assert(M.pack().every(v=>!v));
  step(q);
  assert.equal(M.locks[q.i],42+T.millRest);
  const hp=boss.hp;
  step(q);
  assert.equal(boss.hp,hp);
  assert.equal(far.hp,30);assert(!far.freeze&&!air.freeze);
  assert.equal(other.cd,1);
  if(q.biome==='lava')assert(hp===644&&enemy.hp===22&&air.hp===30);
  if(q.biome==='jungle')assert(!t.broken&&t.cd<1);
  if(q.biome==='ice')assert.equal(s.run.wind,T.millTime);
  if(q.biome==='ruins')assert(boss.freeze>0&&enemy.freeze>boss.freeze&&s.trip.opening>0);
  s.enemies=[];s.turrets=[];
  assert(b.load(a.snap()));assert.deepEqual(b.life.mills.pack(),M.pack());
  const saved=b.snap();
  for(const bad of [null,[],[1,2,3,4],[0,-1,0,0],[0,0,0,1e8],[0,0,0,555.1]]){
    assert(!b.load({...a.snap(),ml:bad}));
    assert.deepEqual(b.snap(),saved);
  }
  // 闘っている間に同じ場所を踏みっぱなしでも、連続して起動しない。
  const first=M.locks[q.i];
  s.t+=T.millRest+.2;step(q);assert.equal(M.locks[q.i],first);
  step(m.spawn);step(q);assert(M.locks[q.i]>first);
  const drill=createSim(m,T,{drill:3});
  drill.life.mills.tick(.1,q);assert(!drill.life.mills.pack().some(Boolean));
  assert(newGame().life.mills.pack().every(v=>!v));
}
console.log('LANDSCAPE OK',tried,'coastal routes, 4 mechanisms, sync, rearm, replay');
