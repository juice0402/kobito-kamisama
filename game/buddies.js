// バディの決定は地上だけ。索敵用の通常兵・野生の参照は写しに渡さない。
import {petRank} from './growth.js';
import {gap,face} from './royalPath.js';
import {BEAR} from './data/farm.js';
import {support,offensive} from './data/traps.js';

export const grounded=e=>e.hp>0&&!e.dig&&!(e.air>0||e.leap>0);
const soldier=e=>grounded(e)&&!e.charge&&!e.cap&&!e.robot&&e.kind!==2&&e.wild===undefined;
export function mount(s){
  if(!s.run.pets.includes(7))return null;
  for(let i=s.turrets.length-1;i>=0;i--)if(s.turrets[i].type>0)return s.turrets[i];
}
export function buddies(sim,T,hit){
  const {s,home,industry:I,economy:E}=sim,r=s.run;
  const a=s.aides={runEnd:0,dashEnd:0,dash:0,scout:null,honey:null,guard:false};
  const rank=id=>petRank(s,id),cd=Array(8).fill(0);
  let rider,round=0,hero,targets=[],streak=-1,combo=0,scan=0,lock=0;
  const sprint=[0,0],needles=[],supportCd=Array(8).fill(0);
  let nextPull=0;
  const boost=t=>1+I.aura(10,t)*.4+E.bonus(4)*.33+(r.god===6?.2:0);
  const damage=(t,n)=>n*boost(t)*(sim.farm.active(BEAR)?2:1)*sim.gadgets.petPower(t);
  const strike=(t,e,n,id,chain=false)=>{
    const before=e.hp,index=s.shots.length;
    hit(t,e,damage(t,n)*(e.kind===2?T.bossHit[rank(id)]:1));
    // 描画で発射した本人を向かせる。追加弾・蜜・追い針では振り直さない。
    if(chain&&s.shots.length>index)s.shots[index].buddy=id;
    if(chain&&e.hp<before)touch(e,4);
  };
  // 1=砲 2=罠 4=バディ 8=オペレーター。追加弾と蜜そのものは数えない。
  function touch(e,source){
    const h=a.honey;
    if(!h||h.e!==e||h.until<s.t)return;
    h.mask|=source;
    const level=rank(4);
    if(++h.count<3&&(level<3||!(h.mask&(h.mask-1))))return;
    a.honey=null;cd[4]=2;
    s.ev.push({k:'pulse',x:e.x,y:e.y});
    const list=targets.filter(o=>grounded(o)&&!o.robot&&gap(e,o)<=(level===4?3.2:2.4));
    for(const o of list.sort((u,v)=>gap(u,e)-gap(v,e)).slice(0,4))
      strike(e,o,[3,4,5,6,12][level],4);
  }
  function mark(){
    if(a.honey){
      if(targets.includes(a.honey.e)&&a.honey.e.hp>0&&s.t<a.honey.until)return;
      a.honey=null;cd[4]=2;
    }
    if(cd[4]>0)return;
    let best,score=Infinity;
    for(const e of targets){
      if(e.robot||e.hp<=0||e.dig||e.air>0)continue;
      const d=gap(hero,e);if(d>6)continue;
      const n=(e.kind===2?0:e.cap?.weak?1:e.cap?2:e.wild===undefined?3:4)*10+d;
      if(n<score){score=n;best=e;}
    }
    if(best)a.honey={e:best,count:0,mask:0,until:s.t+4};
  }
  function place(kind){
    const n=rank(3);
    if(n<0||sprint[kind]>0)return;
    sprint[kind]=n===4?5:6;
    const pair=n>=3&&streak===1-kind&&s.t<=combo;
    a.runEnd=s.t+(pair?(n===4?5:4.5):2.5);
    combo=s.t+4;streak=pair?-1:kind;
  }
  function scout(n){
    if(s.t>=scan||a.scout&&!grounded(a.scout.e)){
      scan=s.t+.2;
      const threats=s.enemies.filter(e=>e.kind!==2&&grounded(e)&&gap(e,home)<=[12,15,18,20,24][n]);
      threats.sort((x,y)=>gap(x,home)-gap(y,home)||Number(!!y.cap)-Number(!!x.cap)||x.id-y.id);
      const old=a.scout?.e,first=threats[0];
      let e=first;
      if(e&&s.t<lock&&threats.includes(old)&&gap(old,home)<gap(e,home)+1)e=old;
      if(first&&n>=3&&s.t%1.6>=1.1)e=threats.find(o=>(o.front??o.r)!==(first.front??first.r))||e;
      if(e!==old){a.scout=e?{e,time:s.t}:null;lock=s.t+1;}
      if(e){
        const angle=face(hero,e);
        let d=1.6;
        const nav=sim.duel.nav();
        while(d>.1&&!nav.free({x:hero.x+d*Math.sin(angle),y:hero.y+d*Math.cos(angle)}))d-=.24;
        Object.assign(a.scout,{angle,d,urgent:gap(e,home)<8});
      }
    }
    const e=a.scout?.e;
    if(!e||!grounded(e)||cd[2]>0||gap(hero,e)>5)return;
    cd[2]=4;e.slow=Math.max(e.slow||0,1.8);a.scout.leap=s.t+.36;
    if(n===4)for(const o of s.enemies.filter(o=>o!==e&&o.kind!==2&&grounded(o)&&gap(e,o)<2.5).slice(0,3))
      o.slow=Math.max(o.slow||0,1.8);
  }
  function elephant(n){
    if(cd[5]>0||s.t<nextPull||!s.enemies.length)return;
    nextPull=s.t+.2;
    const troops=s.enemies.filter(soldier);
    let best=[],trap;
    for(const t of s.traps){
      if(!t.pilot||gap(t,hero)>5||support(t.kind)||!sim.gadgets.ready(t))continue;
      const group=troops.filter(e=>gap(e,t)<3.5&&gap(t,home)>=gap(e,home));
      if(group.length>best.length||group.length&&group.length===best.length&&gap(t,hero)<gap(trap,hero)){
        best=group;trap=t;
      }
    }
    if(!trap)best=troops.filter(e=>gap(hero,e)<4);
    if(!best.length)return;
    const to=trap||hero;
    for(const e of best.sort((x,y)=>gap(to,x)-gap(to,y)).slice(0,[2,3,3,4,5][n])){
      if(trap){
        const before={...e};
        sim.roam.pull(e,trap,[1.3,1.5,1.8,2,2.4][n]);
        if(gap(e,home)<gap(before,home)){for(const k in e)if(!(k in before))delete e[k];Object.assign(e,before);continue;}
        if(s.shots.length<T.shotMax)s.shots.push({x:before.x,y:before.y,ex:e.x,ey:e.y});
      }else sim.roam.push(e,1.2);
      if(n>=3)e.slow=Math.max(e.slow||0,2);
    }
    cd[5]=n===4?4:6;a.trunk={angle:face(hero,trap||best[0]),until:s.t+.35};
  }
  function prick(p,n,second,list,selected=false){
    const radius=second&&n===4?3.2:2.6;
    const near=list.filter(e=>grounded(e)&&!e.robot&&(selected||gap(p,e)<=radius)).sort((x,y)=>gap(x,p)-gap(y,p));
    if(near.length)a.prick={...p,until:s.t+.28,radius};
    for(const e of near.slice(0,5))strike(p,e,[1.5,2,2.5,3,6][n]*(second&&n<4?.7:1),6);
  }
  function trigger(t,list,selected){
    const n=rank(6);
    if(n<0)return;
    const slot=r.traps.indexOf(t.kind);
    if(slot>=0)r.trapCd[slot]*=1-[.2,.25,.3,.35,.5][n];
    if(!offensive(t.kind)&&t.kind>3)return;
    const p={x:t.x,y:t.y};
    prick(p,n,false,list,selected);
    if(n>=3)needles.push({p,n,time:s.t+.7});
  }
  function start(dt,ctx,all){
    targets=all;hero={x:ctx.kx,y:ctx.ky};rider=mount(s);
    const delta=dt*sim.gadgets.house(hero);
    for(let i=0;i<cd.length;i++){cd[i]-=delta;supportCd[i]-=delta;}
    sprint[0]-=delta;sprint[1]-=delta;
    if(rank(2)>=0)scout(rank(2));
    if(rank(4)>=0)mark();
    if(rank(5)>=0)elephant(rank(5));
    a.guard=rank(6)>=3&&!!s.tidy;
    for(let i=needles.length-1;i>=0;i--)if(needles[i].time<=s.t){
      const {p,n}=needles.splice(i,1)[0];prick(p,n,true,targets);
    }
  }
  function fight(ctx,select){
    for(const id of r.pets){
      if(!id||supportCd[id]>0||id===7&&rider||id===4&&a.honey||
        id===2&&a.scout?.leap>s.t||id===5&&a.trunk?.until>s.t)continue;
      const t=ctx.mates?.find(m=>m.id===id)||{x:ctx.tx??ctx.kx,y:ctx.ty??ctx.ky};
      const n=rank(id),max=n===4;
      if(id===6&&a.guard){
        const b=s.tidy;
        strike({x:b.x,y:b.y+.6},b,max?2:1.3,6);
        supportCd[id]=1.3;continue;
      }
      const e=select(t,T.petRange);
      if(!e)continue;
      if(id!==1){strike(t,e,[.45,.55,.65,.8,1.2][n],id,true);supportCd[id]=1.55;continue;}
      supportCd[id]=T.turtleCd/(boost(t)*(max?1.35:1));
      const power=T.petAtk*(max?4:1+n*.3);
      strike(t,e,power,1,true);
      if(n>=3)strike(t,e,power,1);
      if(max){
        strike(t,e,power,1);
        const dx=e.x-t.x,dy=e.y-t.y,len=gap(t,e);
        for(const o of targets)if(o!==e&&grounded(o)&&gap(t,o)<T.petRange+2&&
          (o.x-e.x)*dx+(o.y-e.y)*dy>0&&Math.abs(dx*(o.y-t.y)-dy*(o.x-t.x))<.8*len)
          strike(t,o,power*.6,1);
      }
    }
  }
  function assist(t,e,amount){
    if(t!==rider||rank(7)<3||++round%3)return;
    hit(t,e,amount*(rank(7)===4?1:.5));
  }
  const rate=t=>t===rider?[.55,.65,.75,.85,1.15][rank(7)]*sim.gadgets.house(t):0;
  const speed=()=>a.runEnd>s.t?[.25,.30,.35,.40,.5][rank(3)]||0:0;
  return sim.buddies={start,fight,place,trigger,rate,assist,touch,speed};
}
