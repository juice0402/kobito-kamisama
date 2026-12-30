// 90秒を実際のsim時計で繰り返す。通信には人数、個々の兵や撃破の通知を出さない。
import assert from 'node:assert/strict';
import {makeMap,walkable} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {regroup,drillSeed} from '../game/coop.js';
import {TUNE as T} from '../game/data/tune.js';
import {RED} from '../game/data/farm.js';

const map=makeMap(drillSeed);
const trial=(drill=3)=>createSim(map,T,{drill});
const away={kx:0,ky:0,bx:0,by:0,moving:false};
const touch=e=>({...away,kx:e.x,ky:e.y,moving:true});
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const older=trial(1);
let largest=0;
function scenario(mode,play){
  const sim=trial(mode),copy=trial(mode),{s,coop,captains:C}=sim;
  assert.deepEqual(sim.waves,older.waves);
  assert.deepEqual(s.res,older.s.res);
  assert.equal(s.turrets.length,1);
  assert.equal(s.turrets[0].type,0);
  assert.equal(sim.industry.spot(s.turrets[0],s.turrets[0]),'');
  assert.equal(sim.arsenal.count(),0);
  assert(walkable(map,Math.round(coop.spawn.x),Math.round(coop.spawn.y)));
  const red=s.farm.camps.find(c=>c.kind===RED),times=[];
  assert(!red.toys.length);
  const stats={calls:0,follow:0,blast:0,links:0,duo:false,buff:false};
  let handoff=false,moved=false,placed=false;
  const hero={...coop.spawn};
  for(let i=0;i<1800;i++){
    let ctx=away;
    const b=s.enemies.find(e=>e.kind===5);
    const mark=coop.mark();
    if(play==='farm'){
      // 歩いて巣へ。前を任せられるときにだけ足元へ設置。
      const aim=i<60?b||hero:i<700?coop.spawn:red;
      const d=gap(hero,aim),step=Math.min(d,.05*sim.trip.speed());
      if(d>.01){hero.x+=(aim.x-hero.x)*step/d;hero.y+=(aim.y-hero.y)*step/d;}
      ctx={...touch(hero),moving:d>.01};
      if(i>700&&!placed&&d<1.8)placed=!sim.arsenal.drop(hero.x,hero.y);
      if(s.wave===2&&b&&!b.cap.broken)C.tap(b.x,b.y,b.id);
    }
    if(play!=='idle'&&play!=='farm'&&b&&s.wave===1&&!b.cap.broken)ctx=touch(b);
    if(s.wave===2&&b&&play!=='farm'&&play!=='idle'){
      stats.calls=Math.max(stats.calls,b.cap.calls);
      if(!b.cap.broken && (play==='early'||mark&&gap(mark,b)<.4)){
        const close=s.enemies.filter(e=>e!==b&&gap(e,b)<T.specialRadius);
        stats.follow=close.filter(e=>!e.child).length;
        const hp=close.reduce((n,e)=>n+e.hp,0);
        assert(sim.economy.ask(b.x,b.y));
        assert(C.tap(b.x,b.y,b.id));
        stats.blast=hp-close.reduce((n,e)=>n+e.hp,0);
        handoff=true;
      }else if(handoff&&!moved&&b.cap.weak<2.2){ctx=touch(b);moved=true;}
    }
    const wave=s.wave;
    sim.step(.05,ctx);
    if(s.wave!==wave)times.push(Math.round(s.t));
    if(i<698)assert(!red.toys.length);
    if(sim.farm.active(RED))stats.buff=true;
    if(s.enemies.some(e=>e.kind===6)&&s.enemies.some(e=>e.kind===7))stats.duo=true;
    if(i%5===4){
      const m=sim.snap();
      largest=Math.max(largest,JSON.stringify({...m,skin:1,run:20}).length);
      assert(copy.load(structuredClone(m)));
      assert(copy.s.enemies.every(e=>e.cap||e.kind===2));
      assert.equal(copy.s.hp,s.hp);
      assert.equal(copy.s.run.coins,s.run.coins);
      assert.equal(copy.s.relay.serial,s.relay.serial);
      assert.equal(!!copy.s.run.request,!!s.run.request);assert.equal(copy.s.run.request?.id,undefined);
      stats.links+=copy.s.ev.filter(v=>v.k==='link').length;
      copy.s.ev.length=0;
    }
    copy.mirror(.05);s.ev.length=0;
  }
  assert.deepEqual(times,[0,15,35,55]);
  assert.equal(s.t,90);assert.equal(s.phase,2);assert.equal(copy.s.phase,2);
  assert(!s.farm.big);assert(stats.duo);
  assert.equal(s.relay.serial,stats.links);
  assert.equal(!!sim.waves[1].chase,mode!==1);
  return {...stats,hp:s.hp,coins:s.run.coins};
}
const before=scenario(1,'idle'),abc=scenario(2,'late'),late=scenario(3,'late'),early=scenario(3,'early');
const farming=scenario(3,'farm'),idle=scenario(3,'idle');
assert.equal(early.calls,0);assert.equal(early.follow,0);
assert.equal(late.calls,2);assert.equal(late.follow,3);
assert.equal(late.blast,5*T.burstDamage);
assert.equal(late.links,1);assert.equal(early.links,1);
assert(farming.buff);assert(!idle.buff);assert(largest<2000);
console.log('90s 従来/ABC/ABCD/早め/巣/放置 残り耐久', [before,abc,late,early,farming,idle].map(r=>r.hp),
 '早めと踏切の召喚',early.calls,late.calls,'追いついた兵',late.follow,'最大',largest);

for(const [R,want] of [[18,8],[12,8],[6,5],[2,2],[0,0]]){
  assert.equal(regroup(R,4,4),want);
  const sim=createSim(map,T),{s,waves}=sim;
  s.wave=waves.findIndex(w=>w.area===3)+1;s.left=R+.1;
  s.queue=1; s.gap=2;sim.step(.05,away);
  assert(!s.relay.clear);
  s.queue=0;sim.step(.05,away);
  if(!R){assert(!s.left||s.enemies.length);continue;}
  const actual=regroup(R,T.raidLead,4);
  assert(Math.abs(s.left-actual)<.001);
  if(R>0){
    sim.step(.05,away);
    assert(Math.abs(s.left-actual+.05)<.001,'猶予は一度だけ計算する');
  }
}
const regular=createSim(map,T);
assert.equal(regular.s.left,35);assert(regular.waves.every(w=>!w.units.includes(2)));
for(const settings of [{enemyMax:4},{runnerSpeed:.6},{capLimit:0}]){
  const sim=createSim(map,{...T,...settings},{drill:3});
  sim.s.wave=2;
  sim.coop.begin(sim.waves[1]);assert(!sim.coop.mark()&&!sim.waves[1].chase);
}
for(const who of [1,2]){
  const sim=trial(),guest=trial(),{s,captains:C}=sim;
  sim.step(.05,away);const e=s.enemies[0];
  assert(guest.load(sim.snap()));s.ev.length=0;
  if(who===1)C.tick(.01,touch(e));else assert(C.tap(e.x,e.y));
  assert.equal(e.hp,4);assert(e.cap.broken);
  assert(guest.load(sim.snap()));
  guest.mirror(.3);assert(Math.abs(guest.s.enemies[0].cap.weak-2.3)<.001);
  C.tick(2.59,away);
  if(who===1)assert(C.tap(e.x,e.y));else C.tick(.001,touch(e));
  assert.equal(e.hp,-3);assert.equal(s.relay.serial,1);
  assert(!C.tap(e.x,e.y));C.spring(e);
  sim.step(.05,away);const finish=sim.snap();
  assert.equal(finish.e.length,0);
  assert(guest.load(finish)&&guest.load(finish));
  assert.equal(guest.s.ev.filter(e=>e.k==='link').length,1);
  const reconnect=trial();
  assert(reconnect.load(finish));assert(!reconnect.s.ev.some(e=>e.k==='link'));
  const rejoin=trial();rejoin.load(older.snap());rejoin.resume();rejoin.load(finish);
  assert(!rejoin.s.ev.some(e=>e.k==='link'));
  assert(!guest.load({...finish,z:[-1]}));
  assert.equal(guest.s.run.coins,s.run.coins);
}
for(const type of ['same','after','trap','contact','solo','wave','tap']){
  const sim=trial(),{s,captains:C}=sim;
  sim.step(.05,away);const e=s.enemies[0];
  if(type==='solo')e.hp=3;
  if(type==='wave'||type==='tap'){
    if(type==='wave')C.spring(e);
    else assert(C.tap(e.x,e.y));
    assert(type==='tap'?!C.tap(e.x,e.y):C.tap(e.x,e.y));
  }else{
    C.tick(.01,touch(e));
    if(type==='contact')C.tick(.05,touch(e));
    if(type==='trap')C.spring(e);
    if(type==='after'){C.tick(2.61,away);assert(C.tap(e.x,e.y));}
    if(type==='same'){C.tick(.05,away);C.tick(.05,touch(e));}
    if(type==='solo')assert(!C.tap(e.x,e.y));
  }
  assert.equal(e.hp,type==='solo'?0:type==='contact'||type==='tap'?4:1,type);
  assert(!s.relay.serial);
}
console.log('COOP OK　隊列、準備、両順、期限、ばね、再送、復帰');
