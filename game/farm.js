import {arrange,scout,escape} from './firstRoute.js';
// フィールド内の中立目標。巣は同じタネから作り、戦闘を確定するのはこびと側だけ。
import {TILE,rnd32} from './mapgen.js';
import {distance,num} from './economy.js';
import {MOUSE,PIG,BLADE,CRAB,HELI,VAN,RED,BLUE,CAT,GREEN,RABBIT,REX,TRAIN,UFO} from './data/farm.js';

const tau=Math.PI*2;
const tenth=n=>Math.round(n*10);
const land=(m,x,y)=>m.tile[Math.round(y)*m.W+Math.round(x)]===TILE.land;
function habitats(m) {
  const random=rnd32(m.seed^0x34cde);
  // 外周の増築で既存の巣や初動の抽選をずらさない。
  const meadow=(x,y)=>land(m,x,y)&&!m.outer?.[y*m.W+x];
  const near=[],far=[],all=[],chosen=[];
  const order=base=>{
    const list=[];
    while(list.length<6) {
      const k=base+Math.floor(random()*6);
      if(!list.includes(k))list.push(k);
    }
    return list;
  };
  // 木や岩を避けた歩ける草地。最初の2か所だけ工房寄りにする。
  const blocked=new Uint8Array(m.W*m.H);
  for(const b of m.habitatBlocks||m.blocks)for(let x=Math.max(0,Math.floor(b.x-4));x<=Math.min(m.W-1,b.x+4);x++)
    for(let y=Math.max(0,Math.floor(b.y-4));y<=Math.min(m.H-1,b.y+4);y++)
      if((x-b.x)**2+(y-b.y)**2<(b.r+1.4)**2)blocked[y*m.W+x]=1;
  for(let y=2;y<m.H-2;y++)for(let x=2;x<m.W-2;x++) {
    if(blocked[y*m.W+x]||!meadow(x,y)||!meadow(x-1,y)||!meadow(x+1,y)||!meadow(x,y-1)||!meadow(x,y+1))continue;
    const p={x,y}, d=distance(p,m.spawn);
    if(m.capes?.some(c=>distance(c,p)<5))continue;
    if(d<6.8||distance(p,m.nodes[0])<6.4)continue;
    all.push(p);
    if(d<=11)near.push(p);
    if(d>11)far.push(p);
  }
  function pick(pool) {
    for(const gap of [9,6.5,5,3.5,2])for(const pts of [pool,all]) {
      const start=Math.floor(random()*pts.length);
      for(let k=0;k<pts.length;k++){
        const p=pts[(start+k)%pts.length];
        if(chosen.every(q=>(p.x-q.x)**2+(p.y-q.y)**2>=gap*gap)){
          chosen.push(p);return p;
        }
      }
    }
  }
  const kinds=order(0).concat(order(6)), camps=[];
  for(const [i,kind] of kinds.entries()){
    const p=pick(i<2?near:far);
    if(p)camps.push({...p,kind,cycle:0,back:0,toys:[],angle:random()*tau});
  }
  const events=[pick(far),pick(far),pick(far)].filter(Boolean);
  return {camps,events,all,first:Math.floor(random()*3)};
}

export function farm(sim,map,T,setup){
  const {s,economy:E}=sim,r=s.run,F=sim.farm={};
  const pool=habitats(map),{camps,events,first}=pool;
  if(!setup.drill&&map.mills?.length)pool.all=pool.all.filter(p=>map.mills.every(q=>(p.x-q.x)**2+(p.y-q.y)**2>=8));
  const lane=s.trip.route[0];
  sim.first=setup.drill?null:arrange(map,pool,lane);
  s.first={lane,found:0};
  // 岬の4匹も同じ仕組みで狩る。強化の残り時間は同種の巣と共通、再出現は巣ごと。
  if(!setup.drill)for(const p of map.capes||[]){
    camps.push({x:p.x,y:p.y,kind:p.kind,cape:true,cycle:0,back:0,toys:[],angle:p.i*1.43});
  }
  const f=s.farm={camps,until:Array(6).fill(0),big:null,next:T.eventFirst,round:0,power:0,engaged:false};
  const special=camps.filter(c=>c.kind>=RED);
  F.active=kind=>f.until[kind-RED]>s.t;
  F.targets=[];F.tellTime=T.wildTell;
  F.near=p=>camps.some(c=>c.toys.length&&distance(c,p)<T.wildLeash+1.4)||
    !!f.big&&distance(f.big,p)<T.wildLeash+1.4;
  const hero=()=>({x:r.heroX,y:r.heroY});
  // 移動・投下・罠で交戦。放置した設備だけでは、復活した相手を攻撃し続けられない。
  let last=hero();
  const engage=(c,p)=>{
    // 群れの末尾に着いたとき、バディだけで次の貯金箱まで追い立てない。
    const reach=sim.first&&c.kind===PIG&&c.cycle===1?Math.min(4.35,T.wildReach):T.wildReach;
    if(c.toys.length&&distance(p,c)<reach)c.engaged=s.t+8;
  };
  F.action=p=>{
    for(const c of camps)engage(c,p);
    if(f.big)engage(f.big,p);
  };
  const landscape=setup.drill?map.blocks:map.blocks.concat(map.ridges||[]);
  const free=(c,x,y,cross=false)=>{
    const cell=map.tile[Math.round(y)*map.W+Math.round(x)];
    return (cell===TILE.land||cross&&cell===TILE.road)&&
      !c.blocks.some(b=>!sim.life?.gone(b.chip)&&(x-b.x)**2+(y-b.y)**2<(b.r+.29)**2);
  };
  function spawn(c) {
    c.cycle++;c.back=0;c.engaged=0;c.born=s.t;c.angle+=2.4;
    c.blocks=landscape.filter(b=>distance(b,c)<5);
    const n=c.kind===MOUSE||c.kind===TRAIN?3:1;
    c.toys=Array.from({length:n},(_,i)=>{
      const a=c.angle+i*tau/n,hp=T.wildHp[c.kind];
      const e={x:c.x+.8*Math.sin(a),y:c.y+.8*Math.cos(a),wild:c.kind,slot:i,
        face:a,freeze:0,slow:0,wait:2,hit:0,hp,max:hp,leaked:0,angle:a,weak:false};
      scout(sim.first,c,e);
      if(!free(c,e.x,e.y,true)){e.x=c.x;e.y=c.y;}
      return e;
    });
  }
  // arrange 済みの島では先頭がネズミ、次が貯金箱。初回だけ地上の時刻で
  // 順に開く。共有する復活時刻 back には入れず、待つ間は当たり判定も作らない。
  for(const [i,c] of camps.entries()){
    if(!sim.first||setup.farmPreview||c.kind===MOUSE)spawn(c);
    else c.born=c.kind===PIG?1.5:5+(i-2)*.12;
  }
  function start() {
    if(!events.length||s.t<f.next||f.big||s.enemies.some(e=>e.p<11||e.kind===2))return;
    const p=events[f.round%events.length];
    f.big={...p,kind:REX+(first+f.round)%3,angle:f.round,cycle:0,end:s.t+T.eventLife,load:[0,0]};
    spawn(f.big);f.round++;f.next=f.big.end+T.eventGap;
  }
  const stun=(t,n)=>{
    if(t.grace>0||t.broken)return;
    t.jam=n;t.source=-1;t.grace=n+T.jamGrace;
  };
  F.stun=stun;
  function impact(e,w,p){
    if(distance(w,p)<w.r)sim.trip.hinder(p,T.wildLock);
    for(const t of s.turrets)if(distance(w,t)<w.r)stun(t,T.wildLock);
    if(!sim.coop.drill)for(const o of s.enemies){
      if(o.hp<=0||o.dig||o.air||distance(o,w)>w.r)continue;
      o.freeze=Math.max(o.freeze,o.kind===2?.75:1.5);
      o.hp-=o.kind===2?9:4;
    }
    if(e.wild===BLADE||e.wild===GREEN) {
      e.rush=.7;e.face=Math.atan2(w.x-e.x,w.y-e.y);
    }
    if(e.wild===UFO){
      const c=f.big;
      // UFOは地中の基本素材だけを吸い出す。既に採取・運搬中の束は奪わない。
      for(let i=0;i<2;i++){
        const node=sim.resNodes[i],j=node.res==='wood'?0:1;
        if(c.load[j]<4&&r.stock[i]>0){c.load[j]++;r.stock[i]--;}
      }
    }
    s.ev.push({k:'pulse',x:w.x,y:w.y});
  }
  function move(c,e,dt,p,near) {
    const k=e.wild, t=s.t-c.born, d=distance(p,e), a=e.angle;
    e.hit=Math.max(0,e.hit-dt);e.slow=Math.max(0,e.slow-dt);
    if(e.freeze>0){e.freeze=Math.max(0,e.freeze-dt);e.tell=null;return;}
    if(e.tell){
      if((e.tell.left-=dt)<=0){impact(e,e.tell,p);e.tell=null;e.wait=5;}
      return;
    }
    if(near&&(k===BLADE||k>=RED&&k!==CAT&&k!==RABBIT&&k!==TRAIN)&&(e.wait-=dt)<=0){
      const aim=(k===REX||k===BLUE?s.turrets.find(t=>distance(t,e)<4):null);
      const {x,y}=aim||p;
      e.tell={x,y,r:k===REX?2.15:1.35,left:T.wildTell};return;
    }
    // 周回、横歩き、逃走、溜めと突進。追い詰めると一瞬止まり弱点が開く。
    let phase=a+t*(near?1.52:.76), span=near?2.13:1.22;
    if(k===TRAIN)phase=c.angle+t*.95-e.slot*.66;
    if(k===HELI||k===RABBIT)phase=a+Math.floor(t/3)*3+Math.min(3,(t%3)*1.7);
    let dx=c.x+Math.sin(phase)*span-e.x,dy=c.y+Math.cos(phase)*span-e.y;
    let speed=near?2.55:1.2;
    if(k===CRAB){dy=c.y-e.y;e.face=Math.cos(a)>0?0:Math.PI;}
    if(k===VAN) {dx=c.x+Math.min(1,Math.max(-1,Math.sin(phase)*2))*1.8-e.x;speed=3.3;}
    if(near&&d<3.5&&(k===MOUSE||k===PIG||k===CAT)){
      dx=e.x-p.x;dy=e.y-p.y;speed=k===MOUSE?3.7:3;
    }
    if(e.flee&&e.fright>s.t){
      dx=e.x-e.flee.x;dy=e.y-e.flee.y;speed=3.87;
    }else e.flee=null;
    const route=escape(sim.first,c,e,near,d,s.t);
    if(route)({dx,dy,speed}=route);
    if(e.rush>0){e.rush-=dt;dx=Math.sin(e.face);dy=Math.cos(e.face);speed=6;}
    const len=Math.hypot(dx,dy);
    if(k!==CRAB&&len>.04)e.face=Math.atan2(dx,dy);
    const step=Math.min(1,dt*speed*(e.slow?.42:1)/Math.max(.001,len));
    const x=e.x+dx*step,y=e.y+dy*step;
    if((x-c.x)**2+(y-c.y)**2<T.wildLeash**2&&free(c,x,y,route)){e.x=x;e.y=y;}
    else if(e.rush>0||k===MOUSE||k===PIG||k===CAT){
      e.freeze=e.rush>0?1.9:.7;e.rush=0;e.angle+=1.4;
    } else e.angle+=.7;
    e.weak=!!e.freeze||(!!route&&!route.speed&&e.fleeing)||((k===HELI||k===RABBIT)&&t%3>1.8);
  }
  function run(c,p,dt,moved){
    if(c.back){
      if(c.back>s.t)return;
      spawn(c);
    }else if(!c.cycle){
      if(s.t+1e-8<c.born&&(c.kind!==PIG||distance(p,sim.first.mouse)>=3.3))return;
      spawn(c);
      // 先回りして巣で待っている人も、一歩動き直さずに交戦できる。
      engage(c,p);
    }
    const d=distance(c,p);
    if(d>13&&!(c.awake>s.t)){
      if(!c.cold)for(const e of c.toys){e.tell=null;e.rush=0;e.freeze=e.slow=e.hit=0;}
      c.cold=true;c.idle=0;return;
    } // 遠方は時刻のみ。近づいたときに巡回を再開。
    c.cold=false;
    if(moved)engage(c,p);
    const active=d<T.wildReach+1&&c.engaged>s.t;
    // 初回の観察距離の外では個体を低頻度で巡回させる。
    if(!active&&d>8&&c!==f.big){
      c.idle=(c.idle||0)+dt;
      if(c.idle<.25)return;
      dt=c.idle;
    }
    c.idle=0;
    for(const e of c.toys) {
      if(e.hp<=0)continue;
      if(!active)e.tell=null;
      move(c,e,dt,p,active);
      if(!active)continue;
      f.engaged=true;
      const j=s.traps.findIndex(t=>!t.pilot&&distance(t,e)<T.trapRadius);
      if(j>=0)sim.arsenal.trigger(s.traps.splice(j,1)[0],e);
      if(e.hp>0)F.targets.push(e);
    }
  }
  F.tick=dt=>{
    F.targets.length=0;f.engaged=false;start();
    if(f.big && s.t>=f.big.end) {
      if(f.big.kind===UFO)for(let i=0;i<2;i++){
        r.stock[i]+=f.big.load[sim.resNodes[i].res==='wood'?0:1];
      }
      for(const e of f.big.toys)e.hp=0;
      f.big=null;
    }
    const p=hero(),moved=distance(p,last)>.28;
    if(moved)last=p;
    for(const c of camps)run(c,p,dt,moved);
    if(f.big)run(f.big,p,dt,moved);
  };
  // 砲台と反対側へ回り込むと挟撃。通常攻撃やタップによる追加のダメージはない。
  F.flank=(e,t)=>{
    if(!(t.type>0))return false;
    const x=t.x-e.x,y=t.y-e.y,u=r.heroX-e.x,v=r.heroY-e.y;
    const dist=u*u+v*v;
    return dist>.36&&dist<25&&x*u+y*v<-.55*Math.sqrt((x*x+y*y)*dist);
  };
  F.strike=(e,t,n)=>{
    const k=e.wild;
    if(e.hp<=0)return;
    const side=(t.x-e.x)*Math.sin(e.face)+(t.y-e.y)*Math.cos(e.face);
    const mul=e.weak||e.freeze?1.55:k===CRAB?(side>0?.32:1.6):k===HELI?.64:1;
    if(F.flank(e,t)){n*=1+T.flankBonus;e.cross=s.t+.38;}
    e.hp=Math.round((e.hp-n*mul)*100)/100;e.hit=.14;
    if(k===PIG&&e.leaked<2&&e.hp<=e.max*(2-e.leaked)/3){
      e.leaked++;E.award(1,e);
    }
  };
  F.trap=(t,e,{scale,radius,damage,special})=>{
    const apply=o=>{
      if(t.kind===1){F.strike(o,t,damage);return;}
      o.tell=null;o.wait=3;
      if(t.kind===3)o.slow=Math.max(o.slow||0,5*scale);
      else o.freeze=Math.max(o.freeze||0,t.kind===2?T.stun*scale:1.35);
      F.strike(o,t,damage*(special?.75:.55));
    };
    apply(e);
    if(t.kind===1||special){
      for(const c of [...camps,f.big])if(c&&c.engaged>s.t)
        for(const o of c.toys)if(o!==e&&distance(o,t)<radius)apply(o);
    }
  };
  F.bolt=(p,n)=>{
    for(const c of [...camps,f.big])if(c&&c.engaged>s.t&&distance(c,hero())<T.wildReach+1)for(const e of c.toys)
      if(distance(e,p)<T.boltRadius){e.freeze=T.stun;e.tell=null;F.strike(e,p,n*(e.loose>s.t?e.mult:1));sim.buddies.touch(e,8);}
  };
  function settle(c){
    if(!c.toys.some(e=>e.hp<=0))return;
    c.toys=c.toys.filter(e=>{
      if(e.hp>0)return true;
      const k=e.wild, i=(map.seed+c.cycle+e.slot)%2;
      E.award(T.wildCoins[k],e);
      if(k===BLADE||k===CRAB||k===HELI||k===VAN||k===TRAIN)
        E.deposit(k===BLADE?0:k===CRAB?1:i,k===HELI?1:k===VAN?1+i:3,e);
      if(k>=RED&&k<REX){
        f.until[k-RED]=s.t+T.buffTime;
        s.ev.push({k:'buff',x:e.x,y:e.y,id:k});
      }
      s.ev.push({k:'wild',x:e.x,y:e.y,id:k});
      return false;
    });
    if(c.toys.length)return;
    if(c===f.big) {
      if(c.kind===REX){f.power=1;s.ev.push({k:'buff',id:REX});}
      if(c.kind===TRAIN)E.deposit(2+(f.round%2),1,c);
      if(c.kind===UFO){
        c.load.forEach((n,i)=>E.deposit(i,2+n,c));
        f.until[BLUE-RED]=s.t+T.buffTime;
      }
      E.progress(6);f.big=null;
    }else c.back=s.t+(c.kind>=RED?T.buffReturn:T.wildReturn);
  }
  F.finish=()=>{
    for(const c of camps)if(!c.cold&&c.toys.length)settle(c);
    if(f.big)settle(f.big);
    F.targets.length=0;
  };
  // 通信は絶対時刻、強化の巣、任意の大型1か所だけ。通常個体もバフ個体も座標は送らない。
  F.snap=()=>{
    const b=f.big,e=b?.toys[0],w=e?.tell;
    return [f.power,+f.engaged,...f.until.map(tenth),...special.map(c=>tenth(c.back)),
      ...(b?[f.round,tenth(b.end),tenth(e.x),tenth(e.y),
        Math.max(1,tenth(b.toys.reduce((n,o)=>n+o.hp,0))),b.cars||b.toys.length,
        ...(w?[Math.round(w.x*10),Math.round(w.y*10),Math.round(w.left*10)]:[])]:[])];
  };
  F.valid=(v,now)=>{
    const j=8+special.length;
    if(!Array.isArray(v)||!v.every(n=>num(n,1e6))||!num(v[0],2)||!num(v[1],2)||
       v.slice(2,8).some(n=>n>now+tenth(T.buffTime)+1)||
       v.slice(8,j).some(n=>n>now+tenth(T.buffReturn)+1))return false;
    if(v.length===j)return true;
    if(!events.length||![j+6,j+9].includes(v.length)||v[j]===0)return false;
    const k=REX+(first+v[j]-1)%3, n=v[j+5];
    return v[j+1]<=now+tenth(T.eventLife)+1&&v[j+2]<map.W*10&&v[j+3]<map.H*10&&
      n>0&&n<=(k===TRAIN?3:1)&&v[j+4]>0&&v[j+4]<=tenth(T.wildHp[k]*n)&&
      (v.length===j+6||(k!==TRAIN&&v[j+6]<map.W*10&&v[j+7]<map.H*10&&v[j+8]<=tenth(T.wildTell)+1));
  };
  F.load=v=>{
    const j=8+special.length;
    f.power=v[0];f.engaged=!!v[1];f.until=v.slice(2,8).map(n=>n/10);
    special.forEach((c,i)=>{
      if(c.back&&!v[8+i]){c.cycle++;c.born=s.t;}
      c.back=v[8+i]/10;
    });
    f.big=null;
    if(v.length===j)return;
    f.round=v[j];
    const k=REX+(first+f.round-1)%3,n=v[j+5],max=T.wildHp[k];
    const e={wild:k,x:v[j+2]/10,y:v[j+3]/10,hp:v[j+4]/10,max:max*n,slot:0,face:0};
    if(v.length===j+9)e.tell={x:v[j+6]/10,y:v[j+7]/10,left:v[j+8]/10,r:k===REX?2.15:1.35};
    f.big={...events[(f.round-1)%events.length],kind:k,end:v[j+1]/10,toys:[e],cars:n,load:[0,0]};
  };
}
