// オペレーターのしくみ：無料のつみき砲は1基だけ・激弱／ボタンの「次の1件」が写しでも同じ／強くする塔の輪が塔に効く。
import assert from 'node:assert/strict';
import {makeMap} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {TUNE as T} from '../game/data/tune.js';
import {production} from '../game/dispatch.js';
import {practicePilot,trainingKit} from '../game/practicePilot.js';
import {T as Three} from '../engine/core.js';
import {createKobito} from '../game/kobito.js';
import {defaultBuild,shelf,DEFAULT_HAND,deckHand,validHand,attackCards,buffCards,towerCards} from '../game/data/builds.js';
import {stackAt,reachOf,reachNow} from '../game/grab.js';
import {basics,rares} from '../game/materials.js';

const map=makeMap(7),make=()=>createSim(map,T);
const build=(sim,q)=>assert.equal(sim.build(q.x,q.y,q.id),'');
// 棚は1段5枚：つみき砲＋攻撃の塔2＋バフの塔2（スペシャル・ばね罠・強化・移設のカードは ならばない）。
assert.deepEqual(shelf(DEFAULT_HAND),[6,0,28,8,7]);
assert.deepEqual(T.towerKinds.slice(1).map(k=>k.card),towerCards);
for(const h of [DEFAULT_HAND,[0,4,7,8,11,12,3,18],[4,7,8,9,10,11,19,20],[23,31,30,29,28,0,24,25],[9,29,0,21,22,26,3,18],null]){
  const d=deckHand(h),s=shelf(d);
  assert.ok(validHand(d)&&s.length===5&&new Set(s).size===5);
  assert.ok(attackCards.includes(s[1])&&attackCards.includes(s[2])&&buffCards.includes(s[3])&&buffCards.includes(s[4]));
  assert.deepEqual(deckHand(d),d);                       // 2回かけても同じ
}
assert.deepEqual(deckHand([0,4,7,8,11,12,3,18]),DEFAULT_HAND);   // 前の版の はじめの編成は、新しい はじめの編成に
assert.deepEqual(shelf(deckHand([9,29,0,21,22,26,3,18])),[6,29,0,9,21]);   // えらんだ順を まもる
assert.equal(T.blockMax,1);
{
  const host=make(),copy=make(),s=host.s;
  // つみき砲は無料・1基だけ。もう1つ置くと、前の1基が新しい場所へ移る。
  const spots=[10,13,16].map(k=>{const [x,y]=host.at(host.enemyRoad+s.first.lane,k);return {x:Math.round(x*10)/10+1.8,y:Math.round(y*10)/10,id:6};});
  for(const q of spots){
    build(host,q);
    const guns=s.turrets.filter(o=>o.type===-1);
    assert.equal(guns.length,1);
    assert.deepEqual([guns[0].x,guns[0].y],[q.x,q.y]);
  }
  assert.equal(basics(s.res),0);
  const mine=make();
  mine.s.run.stock[0]=0;
  assert.equal(production(mine).node,1);
  const f=production(host);
  assert.ok(host.build(f.x,f.y,f.id));
  assert.equal(s.trip.rigs.length,0);
  // 自動化は貴重資源で払う：基本資源だけでは 工場を建てられない（歯車がいる）・基本資源は へらない
  s.res[0]=s.res[1]=80;
  assert.equal(host.build(f.x,f.y,f.id),'needOre');
  s.res[2]=s.res[3]=20;
  for(const id of [5,5,13,13,...Array(8).fill(1)]){
    const q=production(host),n=basics(s.res),g=rares(s.res);
    assert.equal(q.id,id);
    build(host,q);
    assert.equal(basics(s.res),n-basics(q.price));
    assert.equal(rares(s.res),g-rares(q.price));
    assert.ok(copy.load(host.snap()));
    assert.deepEqual(production(copy),production(host));
  }
  assert.deepEqual(s.trip.rigs.map(o=>o.level),[5,5]);
  assert.equal(production(host),undefined);
  // 貴重資源の使い道（産地2つぶん）：歯車＝工場2・ベルト1・Lv.2 1・Lv.4 1・Lv.5 2／ビー玉＝Lv.3 1・Lv.4 1・Lv.5 2
  assert.deepEqual(s.res,[80,80,20-14,20-8]);
}

// 1発を比べる。ほかの砲を装填中にし、バディを射程外に置く。aura＝[設備の番号, はなれ, Lv]。
function shot({t=0,gun=0,kind=0,aura,far=1,drill=false,cd=false,god=1}={}){
  const sim=createSim(map,T,{drill:drill?3:0,god}),{s,arsenal:B}=sim;
  const r=sim.enemyRoad,[x,y]=sim.at(r,14);
  s.t=t;
  if(aura)s.run.stations.push({x:x-aura[1],y,id:aura[0],level:aura[2]||1,cd:0});
  B.add({x,y},gun);
  s.turrets.at(-1).cd=0;
  const e={x:x+far,y,r,p:14,kind,freeze:0,hp:100,max:100,id:1};
  s.enemies.push(e);
  B.tick(.01,{kx:0,ky:0,bx:0,by:0,tx:0,ty:0});
  return cd?Math.round(s.turrets.at(-1).cd*1000):Math.round((100-e.hp)*100);
}
const late={t:375};
assert.equal(shot(),100);
assert.equal(shot(late),100);                                   // 時間で弱くなる装甲は なくした
assert.equal(shot({...late,drill:true}),100);
assert.equal(shot({gun:-1}),Math.round(T.blockDamage*100));     // つみき砲は激弱
assert.ok(T.blockDamage/T.blockInterval<.2*T.turretDmg/T.turretCd);
// トーテム（8）の輪の中＝威力・輪の外は そのまま・Lv で強くなる
const up=lv=>Math.round(100*(1+(1+.25*(lv-1))*T.towerStrong));
assert.equal(shot({aura:[8,2]}),up(1));
assert.equal(shot({aura:[8,2,2]}),up(2));
assert.equal(up(1),160);
assert.equal(shot({aura:[8,T.auraRadius+.5]}),100);
assert.ok(Math.abs(shot({gun:-1,aura:[8,2]})-T.blockDamage*up(1))<=1);
// 時計台（7）＝連射・アンテナ（9）＝射程
assert.equal(shot({cd:true}),Math.round(T.turretCd*1000));
assert.equal(shot({cd:true,aura:[7,2]}),Math.round(T.turretCd*1000/(1+T.towerFast)));
assert.equal(shot({cd:true,god:0}),Math.round(T.turretCd*1000/(1+T.quickTower)));   // 速攻タイプ
assert.equal(shot({far:T.turretRange+.6}),0);
assert.equal(shot({far:T.turretRange+.6,aura:[9,2]}),100);
// ほかの設備（発電所 11 など）は 塔を強くしない・ボスにも同じ強さ
assert.equal(shot({aura:[11,2]}),100);
assert.ok(Math.abs(shot({kind:2,aura:[8,2]})-shot({kind:2})*up(1)/100)<=1);

// 攻撃の塔の種類：手札にある種類だけ置ける・写しにも種類が届く・種類ごとの効き・重ねるのは同じ種類だけ
{
  const hand=deckHand([29,31,8,7,0,28,3,18]);   // 電撃塔・貫通塔（攻撃塔・砲撃塔は うめ草＝しくみの上では置ける）
  const sim=createSim(map,T,{hand}),{s}=sim,[x,y]=sim.at(sim.enemyRoad,14).map(v=>Math.round(v*10)/10);
  s.res=[40,40,0,0];
  assert.equal(sim.build(x+2,y,30),'unavailable');
  assert.equal(sim.build(x+2,y,29),'');assert.equal(sim.build(x+4,y,31),'');
  assert.deepEqual(s.turrets.map(o=>[o.type,o.kind]),[[0,2],[0,4]]);
  assert.deepEqual(s.res,[38,34,0,0]);   // 電撃塔＝ネジ4・貫通塔＝つみき2＋ネジ2（置くのは基本資源だけ）
  const copy=createSim(map,T,{hand});
  assert.ok(copy.load(sim.snap()));
  assert.deepEqual(copy.s.turrets.map(o=>[o.type,o.kind,o.x,o.y]),s.turrets.map(o=>[o.type,o.kind,o.x,o.y]));
  assert.equal(stackAt(copy,29,x+2,y),copy.s.turrets[0]);assert.equal(stackAt(copy,31,x+2,y),null);assert.equal(stackAt(copy,0,x+2,y),null);
  assert.equal(reachOf(sim,29),T.towerKinds[2].range);assert.equal(reachNow(sim,s.turrets[1]),T.towerKinds[4].range);
  // 強化には貴重資源がいる（電撃塔＝ネジ3＋ビー玉1。歯車では払えない）
  s.res[2]=4;assert.equal(sim.build(x+2,y,1),'needCrystal');
  s.res[3]=4;assert.equal(sim.build(x+2,y,1),'');assert.ok(s.turrets[0].up);assert.deepEqual(s.res,[38,31,4,3]);
  assert.equal(reachNow(sim,s.turrets[0]),T.towerKinds[2].range+T.upgradeRange);
}
// foes＝[横のはなれ, 縦のはなれ]。はじめの1体を ねらう。返すのは それぞれの へった体力（×100）と、はじめの1体の「遅い」の秒
function volley(kind,foes,{up=false,aura}={}){
  const sim=createSim(map,T),{s,arsenal:B}=sim,r=sim.enemyRoad,[x,y]=sim.at(r,14);
  if(aura)s.run.stations.push({x:x-2,y,id:aura,level:1,cd:0});
  B.add({x,y},0,kind);
  Object.assign(s.turrets.at(-1),{cd:0,up});
  const list=foes.map(([dx,dy],i)=>({x:x+dx,y:y+dy,r,p:14+i,kind:0,freeze:0,hp:100,max:100,id:i+1}));
  s.enemies.push(...list);
  B.tick(.01,{kx:0,ky:0,bx:0,by:0,tx:0,ty:0});
  return [...list.map(e=>Math.round((100-e.hp)*100)),list[0].slow||0];
}
const K=T.towerKinds,near=(a,b)=>Math.abs(a-b)<=1;
{
  const [a,b,c]=volley(1,[[1,0],[2.5,0],[1,4]]);          // 砲撃塔：まわり 2.5マスにも 85%
  assert.ok(near(a,K[1].dmg*100)&&near(b,K[1].dmg*85)&&c===0);
  const [d,e,f,g]=volley(2,[[1,0],[3,0],[3,2.5],[-3.5,-3]]);   // 電撃塔：近くの2体へ 80% ずつ
  assert.ok(near(d,K[2].dmg*100)&&near(e,K[2].dmg*80)&&near(f,K[2].dmg*80)&&g===0);
  const [h,,slow]=volley(3,[[1,0],[1.5,0]]);                 // 冷凍塔：遅くする
  assert.ok(near(h,K[3].dmg*100)&&slow===1.3);
  const [i,j,k]=volley(4,[[2,0],[5,0],[3,2]]);               // 貫通塔：一直線に 80%・線の外は当たらない
  assert.ok(near(i,K[4].dmg*100)&&near(j,K[4].dmg*80)&&k===0);
  assert.ok(near(volley(1,[[1,0]],{up:true})[0],K[1].dmg*T.towerUp*100));           // 重ねて強化
  assert.ok(near(volley(2,[[1,0]],{aura:8})[0],K[2].dmg*(1+T.towerStrong)*100));   // トーテムの輪
}

// 地上の相棒は実際に歩いて採取し、ビーバーに運ばせ、コインで強化する。
{
  const kit=trainingKit({...defaultBuild(),hero:5,god:3,bless:2,pets:[2,6,7]});
  assert.deepEqual([kit.hero,kit.god,kit.bless,kit.pets],[0,3,2,[0,1]]);
  const sim=createSim(map,T,kit),{s}=sim;
  const k=createKobito(new Three.Scene(),()=>map,()=>({toWorld:(x,y)=>[x,y]}),true);
  k.reset();k.equip(s.run.pets);
  const step=practicePilot(sim,map,k);
  let first=0;
  for(let i=0;i<1500&&!s.phase;i++){
    const [v,m]=k.mates,b=s.bv;
    sim.mine(k.x,k.y,k.walking);
    sim.step(.05,{kx:k.x,ky:k.y,bx:v.x,by:v.y,tx:m.x,ty:m.y,moving:k.moving>.02,mates:k.mates});
    v.busy=b.st>0;if(v.busy){v.x=b.x;v.y=b.y;v.face=b.f;}
    step(.05);s.ev.length=0;
    if(!first&&basics(s.res))first=s.t;
  }
  assert.ok(first>0&&first<T.firstWave);
  assert.ok(s.trip.ranks[0]>0&&s.run.earned>0);
}
console.log('つみき砲1基・棚5枚（攻撃2・バフ2）・塔の種類4つ・自動採掘の次の1件・強くする塔の輪・等速の相棒 OK');
