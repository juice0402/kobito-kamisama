// オペレーターの「つまむ」手つき（画面の中だけ）：
//   棚から ひっぱって置く・設備を ひっぱって引っこし・同じ おもちゃに重ねて強化。
// 送る発注は 今までと同じ [0,カード,x,y(,元x,元y)]。置けるかは sim.canBuild に聞くだけ＝強さと通信は変えない。
import {distance} from './economy.js';
import {equipment,miracles,towerCards} from './data/builds.js';
import {TUNE} from './data/tune.js';

export const START=12;              // これより動いたら「ひっぱった」（px）
const LIFT=54, HOLD=24, mint='#86f2ce', glow='#c4ffe6';
const at={x:0,y:0,z:0};
const still=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;

// ねらうのは 指の少し上（指で かくれない）。棚を出たばかり・つまんだ直後は ずらさない（とびはねない）。
// far＝つまんでから いちばん遠くまで動いた長さ。いちど はなれたら、元の近くへ もどっても ずれは ちぢまない。
export const lifted=(y,shelfTop,far)=>y-Math.max(0,Math.min(LIFT,shelfTop-y,far-START));

// 指の下の ひっぱれる物＝移設できる物（有料の攻撃塔と設備）。根元か 胴に さわっていれば つまめる
export function toyAt(sim,S,views,x,y){
  let best=null,near=HOLD;
  const test=o=>{
    const [X,Z]=S.world.toWorld(o.x,o.y);
    at.x=X;at.z=Z;
    for(at.y=0;at.y<1.5;at.y+=.7){
      const [u,v]=views.C.project(at),d=Math.hypot(u-x,v-y);
      if(d<near){near=d;best=o;}
    }
  };
  for(const o of sim.s.turrets)if(!o.type)test(o);
  for(const o of sim.s.run.stations)test(o);
  return best;
}

// どの塔にも「とどく輪」がある：撃つ塔＝弾がとどく遠さ・強くする塔と設備＝効く広さ（マス）。輪のない物は 0
const kindOf=card=>TUNE.towerKinds.find(k=>k?.card===card);
// 置いてある攻撃の塔が どのカードの塔か（ふつうの攻撃塔は 0）
export const towerCard=o=>o.kind?TUNE.towerKinds[o.kind].card:0;
export function reachOf(sim,card){
  if(card===6)return TUNE.blockRange;
  if(card===0)return TUNE.turretRange;
  if(kindOf(card))return kindOf(card).range;
  return equipment.includes(card)?sim.industry.radius({id:card,level:1}):0;
}
// もう置いてある塔の輪（強化・支援の輪の中では のびる）
export const reachNow=(sim,o)=>o.id!==undefined?sim.industry.radius(o):
  (o.type===-1?TUNE.blockRange:(o.kind?TUNE.towerKinds[o.kind].range:TUNE.turretRange)+(o.up?TUNE.upgradeRange:0))+sim.industry.aura(9,o)*TUNE.towerReach;

// 重ねられる種類：攻撃塔・ネジ工場・持ちこんだ設備（罠・つみき砲・ベルト・ミラクルは重ねない）
const stacks=card=>card===5||equipment.includes(card)||towerCards.includes(card);

// 重ねる相手：ねらいの いちばん近くが 同じ種類の おもちゃなら、その場所（＝「強化」の発注になる）
export function stackAt(sim,card,x,y){
  if(!stacks(card))return null;
  const I=sim.industry,here={x,y};
  if(card===5){
    const node=I.depositAt(here);
    return node>=0&&sim.s.trip.rigs.some(o=>o.node===node)?sim.resNodes[node]:null;
  }
  const u=I.near(here);
  return u&&(u.id===undefined?towerCard(u)===card:u.id===card)&&distance(u,here)<TUNE.turretGap?u:null;
}

// その場所で 変わる わけ。ほかの わけ（ネジ不足・上限・待ち時間）は どこへ動かしても置けない
const LOCAL=new Set(['bSea','bSite','bNear','pickMine','rigExists','beltExists']);

// つまんでいる間の 地面の案内。ねらいが ます目をまたいだ時と、半秒ごとにだけ 聞きなおす
export function reachGuide(){
  const G={cells:[],stacks:[],x:0,y:0,span:4,step:.5,from:null,key:''};
  return (sim,card,from,x,y,scale)=>{
    // 全体図は 1マスが数ピクセル。画面で 同じくらいの広さ（半径 約44px）を 光らせる
    const step=scale<10?1:.5,span=Math.max(3,Math.min(7,Math.round(44/scale)));
    const cx=Math.round(x/step)*step,cy=Math.round(y/step)*step;
    const key=[card,cx,cy,span,from?.x,from?.y,Math.floor(sim.s.t*2)].join();
    G.from=from||null;
    if(key===G.key)return G;
    G.key=key;G.x=cx;G.y=cy;G.span=span;G.step=step;
    G.cells.length=G.stacks.length=0;
    if(card<0||card===1||miracles.includes(card)||card===27&&!from)return G;
    const why=sim.canBuild(x,y,card,from);
    if(!why||LOCAL.has(why))
      for(let dy=-span;dy<=span;dy+=step)for(let dx=-span;dx<=span;dx+=step)
        if(dx*dx+dy*dy<=span*span&&!sim.canBuild(cx+dx,cy+dy,card,from))G.cells.push(cx+dx,cy+dy);
    if(!stacks(card))return G;
    // 重ねられる相手（同じ種類・まだ強くできる・ネジが足りる）
    const offer=p=>{if(!sim.canBuild(p.x,p.y,1))G.stacks.push(p.x,p.y);};
    if(card===5)for(const o of sim.s.trip.rigs)offer(sim.resNodes[o.node]);
    else if(card===0||towerCards.includes(card)){for(const o of sim.s.turrets)if(!o.type&&towerCard(o)===card)offer(o);}
    else for(const o of sim.s.run.stations)if(o.id===card)offer(o);
    return G;
  };
}

// 置ける地面は ミントの面・重ねられる相手は ミントの輪・引っこしの元は うすい点線の輪（字は出さない）
export function reachFx(G,ground,time){
  if(!ground)return;
  ground.tiles(G.cells,glow,.56,G.x,G.y,G.span,G.step*.5);
  const beat=still?.matches?0:.14*Math.sin(time*6.5);
  for(let i=0;i<G.stacks.length;i+=2)ground.ring(G.stacks[i],G.stacks[i+1],1.45+beat,mint,1,1,null,3);
  if(G.from)ground.ring(G.from.x,G.from.y,1.2,'#fffbe0',1,.8,[4,4]);
}
