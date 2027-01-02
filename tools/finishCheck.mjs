import assert from 'node:assert/strict';
import {makeMap} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {TUNE as T} from '../game/data/tune.js';
import {acceptOrder} from '../game/economy.js';
import {royals,zones} from '../game/royals.js';
import {createProfile} from '../game/profile.js';
import {observe,entries,catalogRows} from '../game/data/collection.js';
import {rares} from '../game/materials.js';

const map=makeMap(7),make=setup=>createSim(map,T,setup);
const clone=m=>JSON.parse(JSON.stringify(m));
function mirror(sim){
  const copy=make(),msg=clone(sim.snap());
  assert(copy.load(msg));assert(copy.load(msg));
  assert.deepEqual(copy.snap().v,msg.v);
  assert.deepEqual(copy.snap().u,msg.u);
  assert.deepEqual(copy.snap().a,msg.a);
  return copy;
}
function reject(sim,f){
  const msg=clone(sim.snap()),copy=make();
  const before=JSON.stringify(copy.snap());
  f(msg);assert(!copy.load(msg));assert.equal(JSON.stringify(copy.snap()),before);
}
function boss(sim,id,rage){
  const r=sim.enemyRoad+sim.regions.indexOf(royals[id][0]),p=18,[x,y]=sim.at(r,p);
  const e={id:1,r,p,kind:2,x,y,hp:rage?12:30,max:30,freeze:0};
  sim.s.enemies.push(e);return e;
}
for(let id=0;id<4;id++)for(const rage of [true,false]){
  const sim=make(),s=sim.s,a=s.trip,e=boss(sim,id,rage);
  const at={kx:e.x,ky:e.y};
  sim.trip.tick(.01,at);
  const w=a.warning;
  assert.equal(w.form,id+(rage?4:0));
  const area=zones(w);
  assert.equal(area.length,(rage?[5,3,3,5]:[1,3,2,3])[id]);
  const observer=mirror(sim);
  assert.equal(observer.s.trip.warning.form,w.form);
  reject(sim,m=>m.v[5][4]=8);
  e.hp=1;
  sim.arsenal.add(area.at(-1),1);
  sim.arsenal.add({x:e.x+9,y:e.y},2);
  sim.trip.tick(w.duration+.01,{kx:e.x+9,ky:e.y});
  assert(a.opening>0&&!a.ice&&s.turrets[0].broken&&!s.turrets[1].broken);
  assert.equal(a.impact.form,w.form);
  assert.equal(mirror(sim).s.trip.impact.form,w.form);
  const found=new Set();
  observe(sim,{remember:ids=>ids.forEach(k=>found.add(k))},true,map);
  assert.deepEqual([...found].filter(k=>k.startsWith('king')),['king'+id]);
  const hit=make(),b=boss(hit,id,rage);
  hit.trip.tick(.05,at);
  const last=zones(hit.s.trip.warning).at(-1);
  hit.trip.tick(2,{kx:last.x,ky:last.y});
  assert(hit.s.trip.ice&&!hit.s.trip.opening&&!('hp' in hit.s.trip));
  b.freeze=1;hit.s.trip.warning=w;hit.trip.lightning(b.x,b.y);
  assert(!hit.s.trip.warning&&hit.s.trip.opening);
  hit.trip.clear();assert(!hit.s.trip.opening);
}
// 同じ標的を使い砲種固有の強化だけ比較する。バディは射程外。
function volley(type,rank,opening=0){
  const sim=make({guns:[type,(type+1)%8]}),s=sim.s;
  const add=(x,y,i)=>s.enemies.push({id:i,p:i+1,kind:2,hp:100,max:100,x:20+x,y:40+y,freeze:0});
  add(0,2,0);
  if(type===1)add(3.1,2,1);
  if(type===2)for(let i=1;i<5;i++)add(i*.65,2,i);
  if(type===3)add(1,2,1);
  if(type===4)add(2.4,2,1);
  if(type===5)add(1.25,3,1);
  s.trip.opening=opening;
  s.trip.ranks[0]=rank;
  sim.arsenal.add({x:20,y:40},type+1);
  s.turrets[0].cd=0;
  sim.arsenal.tick(.05,{kx:0,ky:0});
  if(type===6)sim.arsenal.tick(.45,{kx:0,ky:0});
  return s.enemies.reduce((sum,e)=>sum+100-e.hp,0);
}
for(let type=0;type<8;type++)assert(volley(type,3)>volley(type,0),'専用カスタム '+type);
assert(volley(7,3,1)>volley(7,3)*2);
{
  const sim=make({hero:10,god:9}),s=sim.s,r=s.run;
  Object.assign(r,{heroX:sim.home.x,heroY:sim.home.y,earned:100,coins:100});
  for(let i=0;i<T.customAt;i++)assert(sim.trip.grow(0));
  assert.equal(s.trip.ranks[0],T.customAt);
  assert.equal(r.coins+r.spent,100);
  const n=sim.resNodes.findIndex(o=>o.res==='iron'),p=sim.resNodes[n];
  r.stations.push({x:p.x,y:p.y,id:11,level:2},{x:p.x+1,y:p.y,id:12,level:3});
  const op=(seq,...op)=>acceptOrder(sim,{seed:sim.seed,seq,op});
  assert(!op(1,5,0,1));
  r.stations[0].level=3;
  assert(!op(2,5,0,3)&&op(3,5,0,1)&&!op(4,5,0,2)&&!op(5,5,0,1));
  const radius=sim.industry.radius(r.stations[1]);
  assert(op(6,5,1,2)&&sim.industry.radius(r.stations[1])>radius&&sim.industry.cheer(p));
  assert(!op(7,6,0));s.res=[20,20,3,0];   // ベルト（歯車1）と工場（歯車2）で 歯車を使いきる
  assert(!sim.build(p.x,p.y,13)&&!sim.build(p.x,p.y,5));
  assert(!op(8,6,0));s.res[2]=2;
  assert(op(9,6,0)&&!op(9,6,0)&&!op(10,6,0)&&rares(s.res)===1);
  s.piles[n]=8;s.t=1;
  sim.industry.tick(1);
  assert(s.trip.rigs[0].left<T.rigTime-2);
  assert.equal(s.piles[n],0);
  assert.equal(s.deposits[1],14);
  assert(r.cargo0&&r.ship<T.transferTime);
  const copy=mirror(sim);
  assert(copy.industry.cheer(p)&&copy.s.run.freight===1);
  reject(sim,m=>m.u[11][1]+=256);
  reject(sim,m=>m.u[0][16]=2);
  reject(sim,m=>m.u[0][17]=1e6);
  reject(sim,m=>m.v[3][0]=T.rankMax+1);
  for(let i=0;i<300;i++){s.t+=.1;sim.industry.tick(.1);}
  const count=8+T.rigFuel-r.stock[n]-s.piles[n];
  assert.equal(s.deposits[1],Math.floor(count*1.75));
  assert.equal(rares(s.res),1);
  mirror(sim);
  const fresh=make();
  assert(!fresh.s.run.freight&&!fresh.s.trip.ranks.some(Boolean)&&!fresh.s.run.stations.length);
}
{
  let raw;
  const store={getItem:()=>raw,setItem:(_,v)=>{raw=v}};
  const p=createProfile(store);
  assert(!p.unlocked(0,10)&&!p.unlocked(1,9));
  for(let i=0;i<2;i++)p.reward('test'+i,{phase:2,cores:4});
  assert(p.buy('hero10')&&!p.buy('hero10')&&p.buy('god9'));
  const next=createProfile(store);
  assert(next.unlocked(0,10)&&next.unlocked(1,9)&&next.medals===4);
}
assert(entries.length<=10*catalogRows&&entries.length>10*(catalogRows-1),'一覧の全項目を過不足なく焼き込む');
console.log('FINISH OK 地域4×通常・怒り、回避・妨害、砲種8、設備分岐、搬送、メダル、同期と不正値');

// 経路だけの検査に加え、任意で実際の移動、接触、納品と初隊への発砲を調べる。
if(process.argv.includes('--walk')){
  const {createKobito}=await import('../game/kobito.js');
  const {basics}=await import('../game/materials.js');
  const world={toWorld:(x,y)=>[x,y]}
  let m
  const k=createKobito(null,()=>m,()=>world,true)
  const stats=[0,4].map(gun=>({gun,count:0,hits:[0,0,0,0],reached:0,visible:0,deliver:0,hi:0,spent:0,hs:0,alone:0,health:0}))
  const err=(reason,x)=>assert.fail(reason+JSON.stringify(x))
  for(let i=1;i<=1000;i++){
   m=makeMap(i)
   for(const p of m.tracks){
    for(const s of stats){
      k.reset()
      const order=m.nodes.slice(1,5).map(n=>n.biome)
      order.unshift(...order.splice(p.lane,1))
      const beaver=i%2===0
      const a=createSim(m,T,{order,guns:[s.gun,1],pets:beaver?[0,1]:[1,3]}),b=a.s,r=b.run,den=b.farm.camps[0],pig=b.farm.camps[1]
      let pad,hit=0
      if(!a.first)err("missing",i)
      const step=(dt=.05)=>{
        a.mine(k.x,k.y)
        a.step(dt,{kx:k.x,ky:k.y,bx:k.x,by:k.y,tx:-100,ty:-100})
        if(b.wave===1&&!hit&&b.shots.some(v=>v.x===pad.x&&v.y===pad.y&&
          b.enemies.some(e=>Math.hypot(v.ex-e.x,v.ey-e.y)<.1)))hit=b.t
        b.ev.length=0
      }
      const go=to=>{
        const speed=a.trip.speed();
        let n=Math.ceil(Math.hypot(k.x-to.x,k.y-to.y)/(.05*speed))+1
        while(n-->0){
          const dx=to.x-k.x,dy=to.y-k.y,d=Math.hypot(dx,dy)
          if(d<.005)return
          k.step(Math.min(.05,d/speed),dx/d,dy/d,speed)
          step()
        }
        err("wall",[i,p.lane,k.x,k.y,to])
      }
      for(let j=0;j<25;j++)step()
      go(p.gate)
      if(a.arsenal.drop(+k.x.toFixed(1),+k.y.toFixed(1)))err('drop',[i,p.lane])
      pad=b.turrets[0]
      while(!den.back&&b.t<12)step()
      if(den.back&&r.coins===9)s.alone++
      go(p.mouse)
      if(pig.toys.length&&Math.abs(pig.toys[0].x-k.x)<5.25)s.visible++
      go(p.second)
      if(a.arsenal.drop(p.second.x,p.second.y))err('2nd',[i,p.lane])
      go(p.trap)
      if(!pig.back)a.arsenal.trap(1,p.trap.x,p.trap.y)
      while(!pig.back&&b.t<16)step()
      if(pig.back)s.hs++
      go(p.entry)
      const ore=()=>basics(r.pouch)+b.piles[p.index]+basics(b.res)+(b.bv.carry||0)
      while(ore()<2&&b.t<34)step()
      if(ore()>=2)s.reached++
      s.hi=Math.max(s.hi,b.t)
      for(const q of p.walk.slice(6))go(q)
      while(basics(b.res)<2&&b.t<35)step()
      if(basics(b.res)>=2&&b.t<T.firstWave)s.deliver++
      if(a.trip.grow(0))s.spent++
      // ファームで使った砲は20秒で分解。初隊の出現後、同じ場所に強化済みの砲を再投下。
      while(!b.wave&&b.t<69&&!b.phase)step()
      assert(!a.arsenal.count()&&b.trip.ranks[0]===1)
      go(p.gate)
      while(b.t<69&&b.wave<=1&&!b.phase){
        if(!a.arsenal.count()){
          if(a.arsenal.drop(+k.x.toFixed(1),+k.y.toFixed(1)))err('redeploy',[i,p.lane])
          pad=b.turrets[0]
        }
        step()
      }
      if(hit>0)s.hits[p.lane]++
      s.health+=b.hp;s.count++
    }
   }
   if(i%200===0)console.log(i,JSON.stringify(stats))
  }
  for(const s of stats){
    assert.equal(s.alone,4000);
    assert.equal(s.deliver,4000);
    assert.equal(s.spent,4000);
    assert(s.hits.every(n=>n>=950));
  }
}
