// node tools/farmBalance.mjs 40。地上を歩く場合の序盤120秒と、混雑時の計算だけを計測。
// 直線で壁を抜けないよう歩けるマスで経路を決め、各ステップは本体の移動速度を使用。
// 指の迷い、描画コスト、通信の遅れは含まない。
import {strict as assert} from 'node:assert';
import {makeMap,walkable} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {TUNE} from '../game/data/tune.js';
import {distance} from '../game/economy.js';

const n=Number(process.argv[2]||40),dt=.05;
const context=p=>({kx:p.x,ky:p.y,bx:p.x,by:p.y});
function walker(map){
  const {W,H}=map, land=new Uint8Array(W*H);
  const key=p=>Math.round(p.x)+Math.round(p.y)*W;
  for(let i=0;i<land.length;i++)land[i]=walkable(map,i%W,i/W|0)?1:0;
  for(const b of map.blocks)for(let j=Math.floor(b.y-3);j<=b.y+3;j++)
    for(let i=Math.floor(b.x-3);i<=b.x+3;i++)if(Math.hypot(b.x-i,b.y-j)<b.r+.53)land[i+j*W]=0;
  return (start,goal)=>{
    const q=[key(start)],back=new Map([[q[0],null]]);
    let dest;
    for(const k of q){
      if(Math.hypot(k%W-goal.x,(k/W|0)-goal.y)<.74){dest=k;break;}
      for(const i of [k+1,k-1,k+W,k-W])if(land[i]&&!back.has(i)){q.push(i);back.set(i,k);}
    }
    if(dest===undefined)return [];
    const path=[];
    for(let k=dest;k!==null;k=back.get(k))path.push({x:k%W,y:k/W|0});
    return path;
  };
}
function play(map,walk,plan){
  const sim=createSim(map,TUNE), {s,arsenal:B}=sim, p={...map.spawn};
  const camps=s.farm.camps.slice(0,6).sort((a,b)=>distance(p,a)-distance(p,b));
  const lane=map.roads[sim.trip.lane()].pts;
  let first=0, wild=0,attempts=0;
  const step=()=>{
    sim.step(dt,context(p));wild+=s.ev.filter(e=>e.k==='wild').length;s.ev.length=0;
    if(sim.trip.grow(4)&&!first)first=s.t;
  };
  function go(goal){
    const path=walk(p,goal);
    if(!path.length)return false;
    while(path.length&&!s.phase&&s.t<120){
      const q=path.at(-1),d=distance(p,q),amount=Math.min(1,dt*sim.trip.speed()/Math.max(d,1e-5));
      p.x+=(q.x-p.x)*amount;p.y+=(q.y-p.y)*amount;
      if(amount===1)path.pop();
      step();
    }
    return s.t<120&&!s.phase;
  }
  function defend(){
    for(const i of [6,9,12]){
      const [x,y]=lane[i];if(go({x,y}))B.drop(p.x,p.y);
    }
    go(map.spawn);
  }
  function hunt(c){
    if(c.back||!go(c))return;
    attempts++;
    B.drop(p.x,p.y);
    for(let j=0;j<180&&!c.back&&s.t<120&&!s.phase;j++)step();
  }
  if(plan===0)defend();
  if(plan===1){hunt(camps[0]);hunt(camps[1]);go(map.spawn);defend();}
  if(plan===2)for(let j=0;j<12&&s.t<120&&!s.phase;j++)hunt(camps[j%6]);
  while(s.t<120&&!s.phase)step();
  return [s.run.earned,s.hp,wild,attempts,first,+(s.phase!==1)];
}
const results=[[],[],[]];
for(let seed=1;seed<=n;seed++){
  const map=makeMap(seed),walk=walker(map);
  results.forEach((a,i)=>a.push(play(map,walk,i)));
}
console.table(results.map((a,i)=>{
  const mean=k=>+(a.reduce((sum,r)=>sum+r[k],0)/a.length).toFixed(2);
  const buys=a.map(r=>r[4]).filter(Boolean).sort((a,b)=>a-b);
  return {方針:['防衛','2か所→防衛','遠征を続行'][i],地図:n,獲得:mean(0),残耐久:mean(1),野良撃破:mean(2),
    巣訪問:mean(3),強化した地図数:buys.length,初強化中央値:buys.length?buys[buys.length>>1].toFixed(1):'—',生存率:mean(5)};
}));

const map=makeMap(7),sim=createSim(map,TUNE,{hero:3}),mirror=createSim(map,TUNE),{s,arsenal:B}=sim;
const c=s.farm.camps.find(c=>c.kind===6);
s.left=900;s.trip.ranks.fill(3);s.farm.next=0;s.farm.until.fill(TUNE.buffTime);
for(let i=0;i<34;i++)B.add({x:12+i%9,y:21+3*(i/9|0)},i<24?0:i<31?5:-1);
s.run.belts=[0,1];s.trip.rigs=[0,1].map(node=>({node,level:5,left:1}));
for(let i=0;i<12;i++){
  s.traps.push({x:14+i,y:23,kind:i%4});
  s.run.stations.push({x:13+i,y:32,id:i%2?11:12,level:3});
}
let peak=0,shots=0,samples=0;
const ms=[],ctx=context(c);
for(let i=0;i<3600;i++){
  while(s.enemies.length<24){
    const r=sim.trip.lane(),p=15+s.enemies.length%8,[x,y]=sim.at(r,p);
    s.enemies.push({id:s.id++,r,p,x,y,kind:0,hp:9,max:9,freeze:0,style:'soldier',file:0,side:0});
  }
  const start=performance.now();
  sim.step(dt,ctx);ms.push(performance.now()-start);s.ev.length=0;
  shots=Math.max(shots,s.shots.length);
  if(i%5===0) {
    const data=JSON.stringify(sim.snap());peak=Math.max(peak,data.length);
    assert(mirror.load(JSON.parse(data)));
    assert.equal(mirror.s.run.coins,s.run.coins);assert.deepEqual(mirror.s.res,s.res);
    assert.equal(mirror.s.hp,s.hp);assert.equal(mirror.s.farm.big?.kind,s.farm.big?.kind);
    samples++;
  }
  assert(!s.phase,'試験中の早期終了');
}
ms.sort((a,b)=>a-b);
console.log('混雑180秒の照合',samples,'回、最大',peak,'バイト、同時弾',shots,'、計算p95',ms[Math.floor(.95*ms.length)].toFixed(3),'ms');
assert(peak<1900&&shots<=TUNE.shotMax);
