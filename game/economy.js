// こびと端末が報酬・納品・買物を確定する。鏡側は常に絶対値を上書きする。
import {CAT} from './data/farm.js';
import {rnd32,walkable} from './mapgen.js';
import {TRAP,validPair,PERK,TRAP_SLOT,PET_SLOT,GRACE,GOD} from './data/builds.js';
export const num=(v,n)=>Number.isInteger(v)&&v>=0&&v<n;
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

export function economy(sim,map,T,setup) {
  const {s,home}=sim, a=s.trip, E=sim.economy={};
  E.threshold=()=>T.faithStep+T.faithAdd*s.run.draw;
  const r=s.run={
    bonusWood:0,bonusIron:0,coins:0,earned:0,spent:0,faith:0,draw:0,perks:PERK.map(()=>0),gift:T.giftTime,
    god:num(setup.god,GOD.length)?setup.god:0,bless:num(setup.bless,GRACE.length)?setup.bless:0,lock:0,shield:0,wind:0,miracle:0,
    pets:validPair(setup.pets,8,a.hero===5?3:2)?[...setup.pets]:a.hero===5?[0,1,3]:[0,1],
    guns:validPair(setup.guns,8)?[...setup.guns]:[0,1],traps:validPair(setup.traps,TRAP.length)?[...setup.traps]:[0,1],
    active:0,trapSlot:0,pouch:[0,0,0,0],trapCd:[0,0],bag:[],blocks:[],stations:[],belts:[],freight:0,cargo0:0,cargo1:0,
    stock:sim.resNodes.map(()=>T.rigFuel),ship:0,move:0,request:null,ask:0,alert:0,sector:0,fronts:0,gates:0,
    heroX:map.spawn.x,heroY:map.spawn.y,served:0,paid:0,chosen:0,choice:null
  };
  a.ranks=Array(PET_SLOT+r.pets.length).fill(0);
  E.home=()=>Math.hypot(r.heroX-home.x,r.heroY-home.y)<=T.homeShop;
  E.bonus=i=>r.bless===i?1+r.perks[3]*.25:0;
  E.beaverRank=()=>r.pets.includes(0)?a.ranks[PET_SLOT+r.pets.indexOf(0)]:0;
  E.capacity=()=>T.carry+(a.hero===1?1:0)+(r.pets.includes(0)?T.buddyCarry+E.beaverRank():0);
  E.speed=()=>1+(r.god===7?.2:0)+(r.wind>0?.5:0);
  E.guard=(p)=>{
    if(r.shield || !(r.bless===2||sim.industry.aura(14,p))) return false;
    r.shield=T.barrierWait/(1+(r.god===3?.5:0)+r.perks[3]*.2); return true;
  };
  const earn=n=>{r.earned+=n;r.coins+=n;};
  E.award=(amount,e)=>{
    const n=sim.farm.active(CAT)?Math.floor(amount*1.5):amount;
    earn(n);
    s.ev.push({k:'coin',x:e.x,y:e.y,n});
  };
  // ひらめき（たまると特典をえらぶ）は外した（1/2 オペレーターをシンプルに）＝ T.faith が false の間は たまらない。
  E.progress=n=>{
    if(!T.faith||r.draw>=6) return;
    r.faith=Math.min(E.threshold()*2,r.faith+n);
    if(r.faith>=E.threshold()&&!r.choice) {
      const rnd=rnd32(map.seed^((1+r.draw)*43277)), pool=PERK.map((_,i)=>i).filter(i=>r.perks[i]<3);
      r.choice=[];
      while(r.choice.length<3) r.choice.push(pool.splice(Math.floor(pool.length*rnd()),1)[0]);
    }
  };
  E.pick=(i,draw)=>{
    if(s.phase||draw!==r.draw||!r.choice?.includes(i)) return false;
    r.faith-=E.threshold();r.perks[i]++;r.draw++;r.choice=null;
    if(r.draw===6) r.faith=0;
    E.progress(0);return true;
  };
  E.bless=i=>{
    if(s.phase||r.lock>0||i===r.bless||!num(i,GRACE.length)) return false;
    r.lock=T.blessingWait;r.bless=i;
    return true;
  };
  E.fulfil=()=>{
    if(!r.request || r.request.done) return;
    E.progress(2);r.request.done=true;
  };
  // 合図は字のない印1種。届くのは場所の数字だけ（連絡 B7）。
  E.ask=(x,y)=>{
    if(s.phase||r.ask||![x,y].every(Number.isFinite)||!walkable(map,Math.round(x),Math.round(y))) return false;
    r.request={x,y,left:T.signalTime,done:false};r.ask=T.signalWait;return true;
  };
  E.price=i=>num(i,a.ranks.length)&&a.ranks[i]<T.rankMax?T.rankPrices[a.ranks[i]]:undefined;
  E.affordable=()=>a.ranks.some((_,i)=>E.price(i)<=r.coins);
  sim.trip.grow=i=>{
    const cost=E.price(i);
    if(s.phase||!E.home()||cost===undefined||r.coins<cost)return false;
    const slot=i-TRAP_SLOT, cooling=num(slot,r.traps.length)&&r.trapCd[slot]>0;
    const fraction=cooling?r.trapCd[slot]/sim.arsenal.trapDelay(slot):0;
    r.coins-=cost;r.spent+=cost;
    a.ranks[i]++;
    // 設置済みの罠も同じ割合まで巻けた状態にする。もう片方の時計は変えない。
    if(cooling)r.trapCd[slot]=fraction*sim.arsenal.trapDelay(slot);
    return true;
  };
  E.loot=e=>{
    if(e.arrived||e.hp>0||e.rewarded)return;
    e.rewarded=true;
    const n=T.rewards[e.kind===2?2:e.cap?1:0]+(a.hero===4?1:0);
    E.award(n,e);
    if(e.kind===2||e.cap)E.progress(e.kind===2?9:4);
  };
  // 資源は山から取り出す時点で減らす。加工は同じ束に一度だけ。
  E.deposit=(i,n,p=home)=>{
    if(!n)return;
    if(i<2) {
      // 1個ずつ転送しても加工分が消えないよう、千分の一単位で端数を残す。
      const key=i===0?'bonusWood':'bonusIron';
      r[key]+=n*((r.god===1?300:0)+Math.round(sim.industry.aura(12,p)*500));
      n+=Math.floor(r[key]/1000);r[key]%=1000;
      s.deposits[i]+=n;
    }
    s.res[i]=Math.min(T.stash,s.res[i]+n);
    E.progress(Math.min(3,n));
    s.ev.push({k:'dep',wild:p.wild!==undefined,x:p.x,y:p.y,res:i,n});
  };
  // ビーバーの手持ち分だけ。工場・ベルト、ワイルドトイの報酬や歯車は増やさない。
  E.unload=(res,n,p)=>{
    const rank=E.beaverRank();
    const bonus=res<2&&n>0?(rank===T.rankMax?n:rank>=T.customAt?1:0):0;
    E.deposit(res,n+bonus,p);
  };
  E.tick=(dt,ctx)=>{
    r.heroX=ctx.kx;r.heroY=ctx.ky;
    for(const key of ['lock','shield','wind','miracle','ask','move'])r[key]=Math.max(0,r[key]-dt);
    for(let i=0;i<2;i++) r.trapCd[i]=Math.max(0,r.trapCd[i]-dt);
    if(r.request && (r.request.left-=dt)<=0) r.request=null;
    if(r.perks[5] && (r.gift-=dt)<=0) {r.gift=T.giftTime;earn(2*r.perks[5]);}
    if(!r.pets.includes(0)){
      if(E.home()) {
        r.pouch.forEach((n,i)=>{E.deposit(i,n);r.pouch[i]=0;});
      } else {
        const node=sim.resNodes.findIndex(o=>Math.hypot(o.x-ctx.kx,o.y-ctx.ky)<T.rigRange);
        if(node>=0 && s.piles[node]) {
          const count=Math.min(s.piles[node],E.capacity()-r.pouch.reduce((sum,n)=>sum+n,0));
          s.piles[node]-=count;
          r.pouch[['wood','iron','gold','crystal'].indexOf(sim.resNodes[node].res)]+=count;
        }
      }
    }
  };
  E.danger=()=>{
    // 交戦の三段階と、道のどの区間かだけ伝える。
    let near=0,front=Infinity;
    r.fronts=0;
    const departure=r.gates;
    if(!s.queue)r.gates=0;
    for(const e of s.enemies){
      if(e.kind===2)continue;
      if(Math.hypot(e.x-r.heroX,e.y-r.heroY)<5)near++;
      // 潜った時点で内側の土煙と帰還の合図を出す。神さまに個体情報は渡さない。
      const p=e.dig?7:e.p, part=p<10?1:p<20?2:3;
      // 出発時は予告した箱、離れた後は最寄りの防衛線を区間で伝える。
      const lane=e.field&&(!departure||e.wave!==s.wave)?e.front:e.r-sim.enemyRoad, shift=lane*2, prev=sim.raids.sector(lane);
      if(!prev||part<prev)r.fronts=(r.fronts&~(3<<shift))|(part<<shift);
      front=Math.min(front,p);
    }
    r.alert=front<8||near>=4?2:front<Infinity?1:0;
    r.sector=!r.alert?0:front<10?1:front<20?2:3;
  };
}

// ふたりのときだけ。番号の小さい再送や前の地図への操作は受け付けない。
// 神さま端末での仮表示は資源や敵に触れない。
export function acceptOrder(sim,m) {
  const {run:r,phase}=sim.s;
  if(phase||m.seed!==sim.seed||!Number.isSafeInteger(m.seq)||m.seq<=r.served)return false;
  r.served=m.seq;
  const op=m.op;
  if(!Array.isArray(op)||!op.every(Number.isFinite))return false;
  const [code,id,x,y,fx,fy]=op;
  if(code===0 && (op.length===4||op.length===6) && Number.isInteger(id)) {
    return sim.build(x,y,id,op.length===6?{x:fx,y:fy}:null)==='';
  }
  if(code===1)return sim.economy.bless(id);
  if(code===2)return sim.economy.pick(id,x);
  if(code===3)return sim.arsenal.recall(true);
  if(code===5&&op.length===3)return sim.industry.specialize(id,x);
  if(code===6&&op.length===2)return sim.industry.express(id);
  if(code===4)return sim.captains.tap(x,y,id);
  return false;
}
