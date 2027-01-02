// 方眼に沿った移動、採取、罠、装備と防衛は本編と同じ時計。端末操作や会話の待ち時間は含まない。
import {walkable} from '../game/mapgen.js';
import {distance} from '../game/economy.js';
import {production} from '../game/dispatch.js';

export function walker(map){
  const {W,H}=map, land=new Uint8Array(W*H);
  const key=p=>Math.round(p.x)+Math.round(p.y)*W;
  for(let i=0;i<land.length;i++)land[i]=walkable(map,i%W,i/W|0)?1:0;
  for(const b of map.blocks)for(let j=Math.floor(b.y-3);j<=b.y+3;j++)
    for(let i=Math.floor(b.x-3);i<=b.x+3;i++)if(Math.hypot(b.x-i,b.y-j)<b.r+.53)land[i+j*W]=0;
  return (start,goal,reach=.74)=>{
    const q=[key(start)],back=new Map([[q[0],null]]);
    let dest;
    for(const k of q){
      if(Math.hypot(k%W-goal.x,(k/W|0)-goal.y)<reach){dest=k;break;}
      for(const i of [k+1,k-1,k+W,k-W])if(land[i]&&!back.has(i)){q.push(i);back.set(i,k);}
    }
    if(dest===undefined)return [];
    const path=[];
    for(let k=dest;k!==null;k=back.get(k))path.push({x:k%W,y:k/W|0});
    return path;
  };
}

// あらかじめ決めたテスト用の訪問順。ゲームに予約やコイン、特別な装備は渡さない。
// early＝はじめの基本資源のあと、すぐ歯車を取りに行く（人の遊び方に近い。強さをはかる operatorBalance 用）。
// 点検では使わない：歯車の産地のそばで 別のボスに見つかると、「着いた順にボス戦」の前提がくずれるため。
export function patrol(sim,map,order,{plan='farm',sample=()=>{},limit=1050,operator,early=false}={}){
  const {s,arsenal:B,trip:A,posts,economy:E}=sim,r=s.run,a=s.trip;
  const p={...map.spawn},dt=.05;
  let revision=-1,walk,manual=-1;
  const path=(...args)=>{
    if(revision!==sim.life.revision){
      revision=sim.life.revision;walk=walker({...map,blocks:sim.life.blocks});
    }
    return walk(...args);
  };
  const fights=[],towers=[],nodes=[0,1].map(i=>sim.resNodes[i]);
  const visits=[],bosses=[],atHome=[0,5,3,2,1,4];
  const over=()=>s.phase||s.t>=limit;
  let turn=0,frame=0,wild=0,maxAt=0;
  const open=()=>a.route.slice(s.cores);
  function engineer(){
    // 見えている予告と進軍を見て守る。採取しない作戦はつみき砲だけ。
    const signal=sim.raids.trails(),lanes=open().filter(i=>signal&(1<<i));
    if(plan==='rush')return;
    if(lanes.length&&s.t<3)sim.build(...sim.at(sim.enemyRoad+lanes[0],8+3*Math.floor(s.t)),6);
    if(lanes.length===1&&sim.raids.warning()){
      const n=8+3*(Math.floor(s.t)%3);
      sim.build(...sim.at(sim.enemyRoad+lanes[0],n),6);
    }
    if(plan==='hold')return;
    // 自動運搬がない編成は、荷物を2回持ち帰ってから掘った側を優先してつなぐ。
    if(manual>=0){
      const n=nodes[manual];
      if(!r.belts.includes(manual)){sim.build(n.x,n.y,13);return;}
      if(!a.rigs.some(f=>f.node===manual)){sim.build(n.x,n.y,5);return;}
    }
    for(const [i,n] of nodes.entries()){
      if(manual>=0&&!r.belts.includes(i)){sim.build(n.x,n.y,13);return;}
      const rig=a.rigs.find(v=>v.node===i);
      if(!rig&&!sim.build(n.x,n.y,5))return;
      if(rig&&rig.level<4&&towers.length>=4&&!sim.build(n.x,n.y,1))return;
    }
    // 塔が4基そろったら、次の自動化の1件（工場 → ベルト → 強化）の分は 使わずに取っておく（歯車が届いたら すぐ建てられる）。
    const next=towers.length>=4?production(sim):null,keep=next?next.price:[0,0,0,0];
    const spare=price=>!!price&&price.every((n,i)=>!n||s.res[i]-n>=keep[i]);
    const live=open(),ranked=[...live].sort((i,j)=>{
      const score=k=>towers.filter(t=>t.i===k).length-(lanes.includes(k)?1:0);
      return score(i)-score(j);
    });
    for(const i of ranked){
      const num=towers.filter(t=>t.i===i).length;
      if(num>=5)continue;
      for(const k of [14,17,11,20,8,6,22]){
        const [x,y]=sim.at(sim.enemyRoad+i,k);
        // ネジなら攻撃塔・つみきなら砲撃塔（はじめの編成の2種類）。払えるほうを置く。
        for(const card of [0,28])if(spare(sim.industry.cost(card))&&!sim.build(x,y,card)){towers.push({i,x,y});return;}
      }
    }
    for(const t of towers)if(live.includes(t.i)&&spare(sim.industry.cost(1,t))&&!sim.build(t.x,t.y,1))return;
  }
  function tick(moving=false){
    if(over())return;
    if(frame%20===0){if(operator)operator(sim,engineer);else engineer();}
    if(plan!=='rush'&&plan!=='hold')sim.mine(p.x,p.y,moving);
    sim.step(dt,{kx:p.x,ky:p.y,bx:p.x,by:p.y});
    wild+=s.ev.filter(e=>e.k==='wild').length;
    if(s.cores>fights.length)fights.push(Math.round(s.t));
    sample(sim,frame++);
    s.ev.length=0;
  }
  function rest(d){
    for(let i=0;i<Math.round(d/dt)&&!over();i++)tick();
  }
  function go(q,reach){
    if(over())return;
    const steps=path(p,q,reach);
    if(!steps.length)return false;
    for(const pt of steps.reverse()){
      while(!over()){
        const d=distance(pt,p),ratio=Math.min(1,A.speed()*dt/Math.max(.0001,d));
        p.x+=(pt.x-p.x)*ratio;p.y+=(pt.y-p.y)*ratio;
        tick(true);
        if(ratio===1)break;
      }
    }
    return !over();
  }
  function shop(){
    go(map.spawn);
    for(const index of atHome){
      const cap=plan==='split'?3:4;
      while(a.ranks[index]<cap&&A.grow(index)){
        if(a.ranks[index]===4&&!maxAt)maxAt=Math.round(s.t);
        rest(.5);
      }
      if(a.ranks[index]<cap)break;
    }
  }
  if(plan!=='rush'&&plan!=='hold'){
    const camps=s.farm.camps;
    for(const c of camps.slice(0,2)){
      if(!go(c))continue;
      B.drop(p.x,p.y,0);
      B.trap(1,p.x,p.y);
      rest(7);
    }
    // 基本資源は2種類（つみき・ネジ）：近い産地 → もう片方 の順に掘る。自動化に使う歯車は、上下の産地まで取りに行く。
    const near=(a,b)=>distance(p,a)-distance(p,b);
    const veins=sim.veins.filter(v=>v.res<2).sort(near);
    let first=true;
    for(const node of [...new Set(veins.map(v=>v.node))]){
      const v=veins.find(o=>o.node===node);
      if(!go(v,1.52)||!sim.vein(p.x,p.y))continue;
      if(r.pets.includes(0))rest(first?22:14);
      else{
        if(first)manual=v.node;
        rest(first?13:9);
        go(map.spawn);
        if(first){go(v,1.52);rest(7);}
      }
      first=false;
    }
    shop();
    if(early){
      const v=sim.veins.filter(o=>o.res===2).sort(near)[0];
      if(v&&go(v,1.52)&&sim.vein(p.x,p.y)){rest(r.pets.includes(0)?9:5);shop();}
    }
    // 一次帰還時に防衛し、さらにネズミを狩ってから出発。
    const lane=sim.enemyRoad+s.first.lane;
    for(const n of [9,13]){
      const [x,y]=sim.at(lane,n);
      if(go({x,y}))B.drop(p.x,p.y,0);
    }
    if(go(camps[0])){B.drop(p.x,p.y,0);rest(7);}
    shop();
  }
  if(plan==='stall')while(!over())tick();
  for(const id of order){
    if(over())break;
    const target=posts.posts[id],pads=[];
    // 貴重資源（歯車・ビー玉）は手で掘るだけ：ボスへ向かう とちゅうで、そのボスと同じがわ（上か下）の産地へ より道する。
    if(plan!=='rush'&&plan!=='hold'){
      const v=sim.veins.filter(o=>o.res>1).sort((a,b)=>distance(target,a)-distance(target,b))[0];
      if(v&&go(v,1.52)&&sim.vein(p.x,p.y)){rest(r.pets.includes(0)?8:5);if(!r.pets.includes(0))go(map.spawn);}
    }
    for(const radius of [3,2.25,3.8,4.5]){
      for(let j=0;j<12;j++){
        const q={x:Math.round(target.x+Math.sin(j*Math.PI/6)*radius),y:Math.round(target.y+Math.cos(j*Math.PI/6)*radius)};
        if(!B.canDrop(q.x,q.y)&&pads.every(k=>distance(q,k)>=2)&&path(target,q).length)pads.push(q);
      }
    }
    go(target);
    if(over())break;
    visits.push([Math.round(s.t),r.earned,a.ranks[0]+1,s.hp,towers.length]);
    const before=s.cores;
    while(!over()&&s.cores===before){
      // 戦闘ごとに足元へ投下し直す。予告中は陣地を横切って回避する。
      const next=pads[turn++%Math.max(1,Math.min(3,pads.length))]||target;
      if(go(next)&&!over()&&s.cores===before){
        if(B.units().filter(t=>distance(t,target)<5).length<B.limit())B.drop(p.x,p.y,0);
        if(!r.trapCd[1]&&distance(p,target)>1.5&&go(target))B.trap(1,p.x,p.y);
      }
      rest(.65);
    }
    if(s.cores>before)bosses.push(sim.regions[id]);
    if(!over()&&plan!=='rush'&&plan!=='hold')shop();
  }
  return {visits,bosses,fights,hp:s.hp,won:s.phase===2,seconds:Math.round(s.t),maxAt,wild,earned:r.earned,shots:s.wave};
}
