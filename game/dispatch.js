// つみき砲の並びは st.tw の設置順。最後の1基だけが指揮砲。
// 予告・進軍区間・見えるボス・共有設備だけから候補を選ぶ。通常兵の位置や数を参照しない。
import {TUNE} from './data/tune.js';
import {priceText} from './materials.js';

export function leadGun(s) {
  for(let i=s.turrets.length-1;i>=0;i--)if(s.turrets[i].type===-1)return s.turrets[i];
}
export function lines(s){
  let n=0;
  for(const f of s.trip.rigs)if(s.run.belts.includes(f.node))n++;
  return n;
}
export function covers(lead,t,radius){
  return !!lead && (lead.x-t.x)**2+(lead.y-t.y)**2<=radius*radius;
}
export const linkReach=(n,T=TUNE)=>T.relayRange+n*T.lineRange;

// 進軍中の最前列、予告、まだ手薄な道の順。両側が同じなら現在の指揮砲と別の側。
export function front(sim){
  const {s,raids}=sim,mask=raids.trails(),gun=leadGun(s);
  let best=-1,top=-Infinity;
  for(let i=0;i<4;i++)if(mask&(1<<i)){
    const [x,y]=sim.at(sim.enemyRoad+i,12),p=raids.sector(i);
    const score=(p?4-p:0)*10-(covers(gun,{x,y},7)?4:0)-
      s.turrets.reduce((n,t)=>n+Number(t.type<=0&&covers(t,{x,y},7)),0)*.25;
    if(score>top){best=i;top=score;}
  }
  return best;
}

const tenth=n=>Math.round(n*10)/10;
const trial=(sim,x,y)=>{
  x=tenth(x);y=tenth(y);
  if(!sim.canBuild(x,y,6))return {x,y,id:6};
};
export function defend(sim,lane=front(sim)){
  if(lane<0||lane>3)return;
  // 基本は街道の脇を使い、道上に攻撃塔と罠を置く余地を残す。
  const road=sim.enemyRoad+lane;
  for(const k of [12,9,15,11,14,8,17,7,19]){
    const [x,y]=sim.at(road,k),[u,v]=sim.at(road,k+1);
    const f=1.8/(Math.hypot(v-y,u-x)||1);
    for(const i of [1,-1,0]){
      const candidate=trial(sim,x+(v-y)*f*i,y-(u-x)*f*i);
      if(candidate)return candidate;
    }
  }
}
export function assist(sim,follow=false){
  const {s}=sim,b=s.enemies.find(e=>e.kind===2&&e.hp>0);
  if(!b&&!follow)return;
  const p=b||{x:s.run.heroX,y:s.run.heroY};
  const a=b?Math.atan2(s.run.heroY-b.y,s.run.heroX-b.x):Math.atan2(p.y-sim.home.y,p.x-sim.home.x);
  for(const radius of [2.6,3.5,1.8,4.4,5.6])for(let j=0;j<12;j++){
    const angle=a+Math.ceil(j/2)*(j%2?1:-1)*Math.PI/6;
    const shot=trial(sim,p.x+Math.cos(angle)*radius,p.y+Math.sin(angle)*radius);
    if(shot)return shot;
  }
}
// 一手ごとに価格と場所を確定。畑の近くの塔が工場の代わりに強化されるのを防ぐ。
export function production(sim){
  const {s,resNodes,industry:I}=sim,r=s.run;
  // 採取が済んでいない産地を優先。枯れた工場はLv.5で端材の再生産に戻せる。
  const first=r.stock[0]>=r.stock[1]?0:1;
  let next,priority=Infinity;
  for(const i of [first,1-first]){
    const p=resNodes[i],f=s.trip.rigs.find(o=>o.node===i);
    const belt=r.belts.includes(i);
    const id=!f?5:!belt?13:1;
    if(id===1&&(f.level===5||I.target(p)!==f))continue;
    const weight=id===5?0:id===13?1:1+f.level;
    if(weight>=priority)continue;
    const price=I.cost(id,p);
    next={x:p.x,y:p.y,id,node:i,name:id===5?'ネジ工場':id===13?'ベルト':'工場 Lv.'+(f.level+1),cost:priceText(price),price};
    priority=weight;
  }
  return next;
}
