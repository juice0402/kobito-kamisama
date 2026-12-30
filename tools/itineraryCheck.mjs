import assert from 'node:assert/strict';
import {makeMap} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {TUNE as T} from '../game/data/tune.js';
import {island,timetable,seedValue,todaySeed,flight,landing,action,pickup} from '../game/itinerary.js';
import {seedChoice} from '../game/seedMenu.js';

for(const n of [0,'','1000000000','5.5','12x','1e3','-20','?room=abc',undefined])assert(!seedValue(n));
assert.equal(seedValue('０００４０２'),402);
assert.equal(todaySeed(Date.UTC(2026,11,30,14,59)),20261230);
assert.equal(todaySeed(Date.UTC(2026,11,30,15)),20261231);
const choice=seedChoice('7',()=>.4);
assert.equal(choice.launch(),7);assert.equal(choice.launch(),7);
const n=choice.roll();
assert.equal(n,choice.preview());assert.equal(n,choice.launch());
assert.notEqual(n,choice.launch());assert(!choice.select('1x'));assert(choice.select(999999999));
assert.equal(choice.launch(),999999999);
const kinds=new Set(),first=new Set(),sets=new Set();
const specialSeeds=[];
for(let seed=1;seed<=4096;seed++){
  const a=timetable(seed);
  assert.deepEqual(a,timetable(seed));
  assert.equal(new Set(a.flatMap(v=>v.pair)).size,12);
  assert(a[0].pair.some(x=>[3,6,9].includes(x)));
  assert(a.every((v,i)=>!i||v.at-a[i-1].at>=53));
  specialSeeds[island(seed).kind]??=seed;
  kinds.add(island(seed).kind);first.add(a[0].pair.join());sets.add(a.map(v=>v.pair.join()).join('/'));
}
assert.equal(kinds.size,6);assert(first.size>=55);assert(sets.size>4050);
const m=makeMap(37),one=()=>createSim(m,T),schedule=timetable(37);
function sync(a,b){
  const msg=a.snap();
  assert(b.load(msg));assert(b.load(msg));
  assert.deepEqual(b.snap().am,msg.am);
  assert.deepEqual(b.s.res,a.s.res);assert.equal(b.s.hp,a.s.hp);assert.equal(b.s.run.coins,a.s.run.coins);
  return msg;
}
let tested=0;
for(const side of [0,1])for(const slot of schedule){
  const a=one(),b=one(),mails=a.life.mail,{s}=a;
  const at=(t,p=m.spawn)=>{s.t=t;mails.tick(.05,p);};
  at(slot.at);
  const v=mails.live;
  assert(v);assert.deepEqual(v.pair,slot.pair);
  assert(v.spots.every(q=>a.duel.nav().free(q)));
  const q=v.spots[side];
  at(slot.at+landing-.01,q);assert(!v.chosen);
  sync(a,b);
  s.run.trapCd=[4,3];s.run.miracle=8;
  const start=slot.at+landing+.1;
  at(start,q);assert.equal(v.side,side);assert(!v.duo);
  const msg=sync(a,b),saved=b.snap();
  const [used,id,x,y,flags,chosen]=msg.am;
  for(const am of [null,{},[1.2],[0,1],[0,-1],[8000000],[0,1,x,y,9.1,chosen,0],
    [used,id,x,y,flags,chosen+16,0],[used,id,x,x,flags,chosen,0],[0,id,x,y,3,chosen,0],
    [0,id,x,y,flags,chosen,chosen],[id,id,x,y,flags,chosen,0],[used,id,999999999,y,flags,chosen,0]]){
    assert(!b.load({...msg,am}),JSON.stringify(am));assert.deepEqual(b.snap(),saved);
  }
  const r=JSON.stringify([s.res,s.run.coins]);
  at(start+1,v.spots[1-side]);assert.equal(v.side,side);assert.equal(r,JSON.stringify([s.res,s.run.coins]));
  at(start+flight+.2);
  if(!v.guard){
    s.enemies.push({...a.home,kind:0,r:0,hp:12,max:12,freeze:0,p:6});
    at(start+flight+.5);assert(v.guard);s.enemies=[];
  }
  sync(a,b);
  at(v.guard+action+.1);assert(!mails.live);sync(a,b);tested++;
}
{
  const a=one(),b=one(),M=a.life.mail,{s}=a;
  const at=t=>{s.t=t;M.tick(.04,M.live?.spots[1]||m.spawn);};
  s.hp=3;at(schedule[0].at);
  assert(M.live.rescue);
  a.arsenal.add(M.live.spots[0],-1);
  at(s.t+2);
  assert(M.live.duo);
  assert.equal(s.run.coins,6);
  at(s.t+flight+.05);assert.equal(s.hp,4);sync(a,b);
  at(s.t+1);assert.equal(s.hp,4);
  s.hp=2;at(schedule[1].at);assert(!M.live.rescue);
  at(s.t+pickup+landing+.1);assert(!M.live);
  assert.equal(one().life.mail.saved,0);
  const drill=createSim(m,T,{drill:3});
  drill.s.t=17;drill.life.mail.tick(.03,m.spawn);assert(!drill.life.mail.live);
  assert.equal(drill.life.mail.law,-1);
}
{
  const a=one(),b=one(),s=a.s,M=a.life.mail;
  const at=t=>{s.t=t;M.tick(.05,M.live?.spots[1]||m.spawn);};
  at(schedule[0].at);at(s.t+2);at(s.t+flight+10);
  assert(!M.live.guard);sync(a,b);
  s.enemies.push({...a.home,hp:25,kind:0});
  at(s.t+.25);
  assert.equal(s.enemies[0].hp,17);s.enemies=[];sync(a,b);
  at(s.t+10);assert(!M.live);
  at(timetable(37,4)[2].at);assert.equal(M.live.id,27);sync(a,b);
}
// 島の効果を、採掘・修理・破壊の実処理と合わせて点検。
for(const [law,seed] of specialSeeds.entries()){
  const map=makeMap(seed),a=createSim(map,T),s=a.s,mail=a.life.mail;
  const p=map.spawn,e={...p,kind:0,hp:12,max:12,freeze:0};
  s.enemies=[e];
  const near=pt=>({kx:pt.x,ky:pt.y,bx:pt.x,by:pt.y});
  if(law===0){mail.trap(p);assert(e.slow>0);}
  if(law===1){mail.tick(.05,map.coves[0]);assert(s.run.wind>=3);}
  if(law===2){s.enemies.push({...e,cap:{},hp:0});mail.stars();assert.equal(e.hp,8);}
  if(law===3){
    const v=a.veins[0];e.x=v.x;e.y=v.y;
    for(let j=0;j<T.mineHits;j++){s.mineCd=0;a.mine(v.x,v.y);}
    assert(e.freeze>0);
  }
  if(law===4){
    s.enemies=[];a.arsenal.add(p,1);const t=s.turrets[0];
    t.broken=4;a.step(.05,near(p));assert(t.broken<3.93);
  }
  if(law===5){
    s.run.trapCd=[6,6];const rock=map.natural[0];
    a.life.crash([{...rock,r:1}]);assert(s.run.trapCd.every(v=>v===3.5));
    a.life.crash([{...rock,r:1}]);assert(s.run.trapCd.every(v=>v===3.5));
  }
}
console.log('ITINERARY OK',kinds.size,'climates',sets.size,'orders',first.size,'first pairs',tested,'choices, return, rescue, sync');
