// でたらめな操作で、パイロット（計算）とオペレーター（写し）を長く回す点検。
// 自動プレイ（runBalance・patrol）は「うまい人の道すじ」だけを通るので、ここでは逆に、
// ボスに近づく・逃げる・また挑む・置く・罠・回収・保護・強化を でたらめに くり返す。
// 見ること：落ちない／便りが断られない／便りが 1,900字より小さい／ボス・進みぐあい・強化・砲台と罠の数がそろう。
// 使い方：node tools/chaosCheck.mjs [タネの数=12] [--rich]（--rich はコインを足して強化をたくさん買う）
//         さいごに「でたらめ同期の点検 OK」。通信（game/state.js・stronghold.js・raids.js）をさわったら回す。
import {production} from '../game/dispatch.js';
import {acceptOrder} from '../game/economy.js';
import {makeMap} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {TUNE} from '../game/data/tune.js';

// 写しに見えている道のそばへ、棚の塔（つみき砲 6・攻撃塔 0）を置く発注。乱数は使わない。
function beside(sim,id,k){
  const road=sim.enemyRoad+sim.s.first.lane;
  for(const n of [k,k+3,k-3,k+6]){
    const [x,y]=sim.at(road,n),[u,v]=sim.at(road,n+1),f=1.8/(Math.hypot(v-y,u-x)||1);
    for(const i of [1,-1]){
      const p={x:Math.round((x+(v-y)*f*i)*10)/10,y:Math.round((y-(u-x)*f*i)*10)/10,id};
      if(!sim.canBuild(p.x,p.y,id))return p;
    }
  }
}

const seeds=Number(process.argv[2])||12, rich=process.argv.includes('--rich');
const faults=new Map();
const note=(kind,detail)=>{
  if(!faults.has(kind))console.log('NG',kind,JSON.stringify(detail).slice(0,300));
  faults.set(kind,(faults.get(kind)||0)+1);
};
const tally={loads:0,bytes:0,fights:0,retreats:0,upgrades:0,orders:0};

for(let seed=1;seed<=seeds;seed++){
  let state=(seed*2654435761)>>>0;
  const random=()=>(state=(state*1664525+1013904223)>>>0)/2**32;
  const map=makeMap(seed),loadout={traps:[(seed-1)%26,seed%26],pets:[(seed-1)%8,seed%8]},
    host=createSim(map,TUNE,loadout),guest=createSim(makeMap(seed),TUNE);
  const posts=host.posts.posts,home=map.spawn;
  let x=home.x,y=home.y,goal={x,y},since=0,stay=0,fighting=false;
  for(let i=0;i<20*60*9&&!host.s.phase;i++){
    const dt=[.016,.033,.05,.0167,.1][Math.floor(random()*5)];
    const far=Math.hypot(goal.x-x,goal.y-y);
    if(far<.3){
      if((stay-=dt)<=0){
        const pick=random();
        stay=random()*6;
        const mail=host.life.mail.live;
        if(pick<.54&&mail&&!mail.chosen)goal={...mail.spots[i%2]};
        else if(pick<.105&&map.mills.length)goal=map.mills[Math.floor(random()*map.mills.length)];
        else if(pick<.4){
          const post=posts[Math.floor(random()*4)];
          goal={x:post.x+(random()-.5)*14,y:post.y+(random()-.5)*14};
        }else if(pick<.7)goal={x:home.x+(random()-.5)*8,y:home.y+(random()-.5)*8};
        else{
          const road=map.roads[Math.floor(random()*8)].pts,p=road[Math.floor(random()*road.length)];
          goal={x:p[0],y:p[1]};
        }
        goal.x=Math.max(2,Math.min(map.W-3,goal.x));
        goal.y=Math.max(2,Math.min(map.H-3,goal.y));
      }
    }else{
      const move=Math.min(far,TUNE.speed*dt*2.2);
      x+=(goal.x-x)/far*move;y+=(goal.y-y)/far*move;
    }
    try{
      host.mine(x,y);
      host.step(dt,{kx:x,ky:y,bx:x,by:y,moving:far>=.3,tx:x,ty:y});
      const act=random();
      if(host.s.tidy&&act<.3){
        const b=host.s.tidy;
        host.arsenal.drop(b.x+1.8,b.y,0);
        if(act<.1)host.build(b.x,b.y,3);
      }else if(act<.04)host.arsenal.drop(x+random()-.5,y+random()-.5,random()<.5?0:1);
      else if(act<.06&&(!host.s.traps.length||i%900<90))host.arsenal.trap(random()<.5?0:1,x,y);
      else if(act<.065)host.arsenal.recall(random()<.3);
      else if(act<.07)host.arsenal.protect(Math.floor(random()*3));
      else if(act<.10){
        if(rich&&random()<.2){host.s.run.coins+=30;host.s.run.earned+=30;}
        if(host.trip.grow(Math.floor(random()*8)))tally.upgrades++;
      }else if(act<.105)host.economy.ask(x,y);
      // オペレーターに実際に届いた位置でタップ。追跡・突進中や遅れて届いた時も試す。
      else if(act<.117){
        const captain=guest.s.enemies.find(e=>e.id===guest.life.surge.id)||guest.s.enemies.find(e=>e.cap);
        if(captain)host.captains.tap(captain.x,captain.y,captain.id);
      }
      // 近道の取り替えと、ひとつ前の写しからの発注。新しい乱数は消費しない。
      if(act>=.117&&act<.128){
        const action=act<.121?beside(guest,6,12):act<.125?beside(guest,0,9):production(guest);
        if(action){
          if(rich&&act>=.125)host.s.res[0]=Math.min(TUNE.stash,host.s.res[0]+3);
          const {id,x,y}=action;
          const m={seed,seq:host.s.run.served+1,op:[0,id,x,y]};
          if(acceptOrder(host,m))tally.orders++;
          if(acceptOrder(host,m))note('操作の重複',[seed,i]);
        }
      }
      const boss=host.s.enemies.some(e=>e.kind===2);
      if(boss&&!fighting)tally.fights++;
      if(!boss&&fighting&&host.s.trip.wounds.some(Boolean))tally.retreats++;
      fighting=boss;
      host.s.ev.length=0;
    }catch(error){note('パイロット側で落ちた',[seed,i,String(error.stack).slice(0,300)]);break;}
    since+=dt;
    if(since<.25&&!host.s.phase)continue;
    since=0;
    const text=JSON.stringify(host.snap());
    tally.loads++;tally.bytes=Math.max(tally.bytes,text.length);
    if(text.length>1900)note('便りが 1,900字をこえた',[seed,i,text.length]);
    let taken;
    try{taken=guest.load(JSON.parse(text));}
    catch(error){note('オペレーター側で落ちた',[seed,i,String(error.stack).slice(0,300)]);break;}
    if(!taken){note('便りが断られた',[seed,i,text.slice(0,220)]);continue;}
    const a=host.s.enemies.find(e=>e.kind===2),b=guest.s.enemies.find(e=>e.kind===2);
    if(!a!==!b)note('ボスがいる・いないがちがう',[seed,i]);
    else if(a&&Math.abs(a.hp-b.hp)>.011)note('ボスの体力がちがう',[seed,i,a.hp,b.hp]);
    // 傷の回復は時計を 0.1秒に丸めて送るので、その間に回復する分（1秒に最大 27）はずれてよい。
    for(let j=0;j<4;j++)if(Math.abs(host.posts.damage(j)-guest.posts.damage(j))>3)
      note('地域の傷がちがう',[seed,i,j,host.posts.damage(j),guest.posts.damage(j)]);
    if(String(guest.snap().am)!==String(host.snap().am))note('差し入れがちがう',[seed,i]);
    if(String(guest.life.mills.pack())!==String(host.life.mills.pack()))note('浜の仕掛けの期限がちがう',[seed,i]);
    if(String(guest.life.pack())!==String(host.life.pack()))note('破壊状態・突撃がちがう',[seed,i,host.life.pack(),guest.life.pack()]);
    if(String(guest.snap().ro)!==String(host.snap().ro))note('帰還地点と時刻がちがう',[seed,i]);
    for(let j=0;j<4;j++)if(!host.trip.cleared(j)){
      const a=host.posts.look(j),b=guest.posts.look(j);
      if(Math.hypot(a.x-b.x,a.y-b.y)>.25)note('巡回中の位置がちがう',[seed,i,j,a,b]);
    }
    if(String(guest.snap().bz)!==String(host.snap().bz)||String(guest.snap().v[5])!==String(host.snap().v[5]))
      note('ボスの動きと予告がちがう',[seed,i]);
    if(String(guest.snap().q)!==String(host.snap().q))note('特殊襲撃と隊長の位置がちがう',[seed,i]);
    if(host.s.cores!==guest.s.cores||host.s.phase!==guest.s.phase||host.s.hp!==guest.s.hp)note('進みぐあいがちがう',[seed,i]);
    if(String(host.s.trip.ranks)!==String(guest.s.trip.ranks))note('強化がちがう',[seed,i,host.s.trip.ranks,guest.s.trip.ranks]);
    if(host.s.turrets.length!==guest.s.turrets.length||host.s.traps.length!==guest.s.traps.length)note('砲台か罠の数がちがう',[seed,i]);
    const block=s=>{const t=s.turrets.find(o=>o.type===-1);return t?[t.x,t.y].join():'';};
    if(block(host.s)!==block(guest.s))note('つみき砲の位置がちがう',[seed,i]);
    const packed=guest.snap(),source=host.snap();
    if(String(packed.tr)!==String(source.tr)||String(packed.gt)!==String(source.gt))note('罠・バディ・回収のずれ',[seed,i,packed.gt,source.gt]);
    try{guest.mirror(.25);guest.s.ev.length=0;}
    catch(error){note('写しの間の動きで落ちた',[seed,i,String(error.stack).slice(0,300)]);}
  }
}
console.log(`便り ${tally.loads}通・最大 ${tally.bytes}字・ボス戦 ${tally.fights}回・離脱 ${tally.retreats}回・強化 ${tally.upgrades}回・操作盤 ${tally.orders}回`);
if(faults.size){
  console.log('でたらめ同期の点検 NG',Object.fromEntries(faults));
  process.exit(1);
}
if(!tally.orders)throw new Error("操作盤の試験が実行されていない");
if(!tally.fights||!tally.retreats)throw new Error('ボス戦か離脱が1回も起きていない（点検が空回り）');
console.log('でたらめ同期の点検 OK');
