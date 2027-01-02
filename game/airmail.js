// ふたりで1便。地上で片方を起動すると、もう片方はトイベースへ飛ぶ。
// 試合中の操作だけで行き先が変わる。計算と報酬の確定はパイロットに限る。
import {island,timetable,cycle,delivery,landing,pickup,flight,action} from './itinerary.js';
import {gap} from './royalPath.js';

const {round,min,max,sin,cos,PI}=Math;
const end=landing+pickup;
const hold=id=>id===1?36:16;
const freeze=(e,n)=>e.freeze=max(e.freeze||0,n);
const pulse=(s,p,k='pulse')=>s.ev.push({k,x:p.x,y:p.y});
const tenth=n=>round(n*10)/10;
const active=e=>e.hp>0&&!e.air&&!e.dig;
const wing=t=>t.type<=0;

// 見てから選べる距離に着地。海ぎわは扇形に向きを変え、岩の裏を使うときは道も確認。
export function grounds(sim,place,angle){
  const nav=sim.duel.nav(),start=nav.stand(place);
  if(!start)return;
  const {s,home}=sim;
  const clear=p=>gap(p,home)>2.45&&!s.turrets.some(t=>gap(p,t)<1.12)&&
    !s.run.stations.some(t=>gap(p,t)<1.3)&&!sim.life.mills.sites.some(q=>gap(p,q)<1.42);
  const choices=[];
  for(const radius of [3.45,4.65,2.68,5.7]){
    for(let j=0;j<16;j++){
      const a=angle+PI/2+(j%2?PI:0)+Math.floor(j/2)*PI/8;
      const p={x:tenth(start.x+sin(a)*radius),y:tenth(start.y+cos(a)*radius)};
      if(!nav.free(p)||!clear(p)||gap(place,p)<2.15)continue;
      const other=choices.find(q=>gap(q,p)>=3.62);
      if(nav.clear(start,p)){
        if(other)return [other,p];
        choices.push(p);
      }
    }
  }
  for(const radius of [3.9,5.2,6.1]){
    for(let i=0;i<16;i++){
      const a=angle+PI*i/8,p={x:tenth(start.x+sin(a)*radius),y:tenth(start.y+cos(a)*radius)};
      if(!nav.free(p)||!clear(p)||gap(place,p)<2.15||choices.some(q=>gap(q,p)<3.2))continue;
      const path=nav.plan(start,p);
      if(!path.length||gap(path.at(-1),p)>.01)continue;
      if(choices.length)return [choices[0],p];
      choices.push(p);
    }
  }
}

export function airmail(sim,map,T){
  const {s,home}=sim,r=s.run;
  const climate=island(map.seed);
  const law=sim.coop.drill?-1:climate.kind;
  const mail={climate,law,live:null,saved:0};
  const target=mail.base={x:home.x,y:home.y+2.9};
  const ray=(from,e,amount,cargo=-1)=>{
    e.hp-=amount;
    if(s.shots.length<T.shotMax)s.shots.push({x:from.x,y:from.y,ex:e.x,ey:e.y,cargo});
    pulse(s,e);
  };
  const cool=()=>{r.trapCd=r.trapCd.map(n=>max(0,n-2.5));};
  mail.fallen=()=>{if(law===5)cool();};
  mail.trap=p=>{
    if(law!==0)return;
    for(const e of s.enemies)if(e.kind!==2&&active(e)&&gap(e,p)<4.5){
      e.slow=max(e.slow||0,2.8);
      pulse(s,e);
    }
  };
  mail.mined=p=>{
    if(law!==3)return;
    for(const e of s.enemies)if(active(e)&&gap(e,p)<6){
      freeze(e,e.kind===2?.48:1.65);
      pulse(s,e);
    }
  };
  mail.stars=()=>{
    if(law!==2)return;
    for(const c of s.enemies)if(c.cap&&c.hp<=0&&!c.arrived){
      for(const e of s.enemies)if(!e.cap&&active(e)&&gap(c,e)<5.2)ray(c,e,e.kind===2?12:4);
    }
  };

  function cast(kind,p,back,beat){
    const source=back?home:p;
    const span=back?12:8;
    const troops=s.enemies.filter(e=>active(e)&&gap(source,e)<=span);
    const shove=(e,n)=>{
      if(e.kind!==2)sim.roam.push(e,n);
      else if(kind===5){s.trip.warning=null;s.trip.opening=max(s.trip.opening,2.4);freeze(e,.92);}
      pulse(s,e);
    };
    pulse(s,p,'fix');
    switch(kind){
      case 0:{
        const priority=e=>(e.kind===2?80:e.cap?40:0)-gap(e,source);
        const top=troops.sort((a,b)=>priority(b)-priority(a))[0];
        if(top)ray(p,top,top.kind===2?15:7,kind);
        break;
      }
      case 1:
        for(const e of troops){freeze(e,e.kind===2?.72:1.65);pulse(s,e);}
        break;
      case 3:
        if(!back)r.wind=max(r.wind,4);
        else for(const e of troops)shove(e,1.7);
        break;
      case 4:
        for(const e of troops)if(e.kind!==2){
          if(!back&&gap(e,p)>.3&&gap(home,p)>6&&!e.charge)sim.roam.pull(e,p,2.4);
          freeze(e,1.15);pulse(s,e);
        }
        break;
      case 5:
        for(const e of troops)shove(e,3.7);
        break;
      case 6:
        if(!beat){if(back){s.res[0]+=2;s.res[1]++;}else sim.economy.award(6,p);}
        break;
      case 7:
        if(!beat){if(back)r.miracle=0;else r.trapCd.fill(0);}
        break;
      case 8:
        if(!beat){
          sim.life.crash([{...source,r:back?5:4}],2);
          for(const e of troops)ray(p,e,e.kind===2?36:8,kind);
        }
        break;
      case 9:
        if(!beat){
          if(!back)s.res[2]++;
          else{
            s.res[1]++;
            for(let i=0;i<2;i++)r.stock[i]=min(T.rigFuel,r.stock[i]+5);
          }
        }
        break;
      case 10:
        for(const t of s.turrets)if(gap(t,source)<=span){
          t.jam=0;t.broken=0;t.ink=false;pulse(s,t,'fix');
        }
        break;
      case 11:
        for(const e of troops)if(e.cap||e.kind===2){
          if(e.kind===2)s.trip.opening=max(s.trip.opening,2.7);
          else freeze(e,2.1);
          pulse(s,e);
        }
        break;
    }
  }

  function deliver(v,back,dt){
    const age=s.t-(back?v.guard:v.chosen);
    if(age<0||age>=action)return;
    const p=back?target:v.spots[v.side];
    const beat=Math.floor(age/3);
    for(let i=0;i<2;i++){
      if(!v.duo&&i!==(v.side^Number(back)))continue;
      const kind=v.pair[i];
      if(kind===2){
        for(const t of s.turrets)if(!t.broken&&!t.jam&&gap(t,back?home:p)<=(back?12:8)){
          t.cd=max(0,t.cd-dt*.55);
        }
      }
      if(beat!==v.beat[+back])cast(kind,p,back,beat);
    }
    v.beat[+back]=beat;
  }
  let lap=-1,slots,cursor;
  function tick(dt,p){
    if(mail.off||sim.coop.drill)return;
    if(law===1&&map.coves.some(q=>Math.abs(q.x-p.x)<=1.53&&Math.abs(q.y-p.y)<2.25))r.wind=max(r.wind,3);
    const n=Math.floor(s.t/cycle);
    if(lap!==n){lap=n;slots=timetable(sim.seed,n);cursor=0;}
    while(cursor<slots.length&&slots[cursor].at<=s.t){
      const slot=slots[cursor++];
      if(s.t>=slot.at+end)continue;
      const spots=grounds(sim,p,slot.angle);
      if(!spots)continue;
      mail.live={...slot,spots,chosen:0,guard:0,side:0,duo:false,rescue:!mail.saved&&s.hp>0&&s.hp<=3,beat:[-1,-1]};
    }
    const v=mail.live;
    if(!v)return;
    if(!v.chosen){
      const t=s.t-v.at;
      if(t>=end){mail.live=null;return;}
      if(t<landing)return;
      const i=v.spots.findIndex(a=>gap(a,p)<=1.16);
      if(i<0)return;
      v.chosen=s.t;v.side=i;
      // つみき砲または攻撃塔がどちらかの荷物に寄り添っていれば、両地点に両方の効果。
      v.duo=s.turrets.some(t=>wing(t)&&v.spots.some(a=>gap(a,t)<=3));
    }
    deliver(v,false,dt);
    if(s.t-v.chosen<flight)return;
    // 赤い浮き輪の救援は一試合一度。荷物の迎撃待ちより先に修理する。
    if(v.rescue&&!mail.saved&&s.hp>0){
      s.hp=min(T.homeHp,s.hp+1);mail.saved=v.id;pulse(s,target,'fix');
    }
    if(!v.guard){
      const supplies=id=>[6,7,9,10].includes(id);
      const instant=v.duo?v.pair.every(supplies):supplies(v.pair[1-v.side]);
      if(!instant&&s.t<v.chosen+flight+hold(v.id)&&
        !s.enemies.some(e=>active(e)&&gap(e,home)<=12))return;
      v.guard=s.t;
    }
    if(s.t-v.guard>=action){mail.live=null;return;}
    deliver(v,true,dt);
  }
  mail.tick=tick;
  // 空の色・中身・時計はタネから再現。未配達／選んだ側、連携、救援だけをまとめる。
  mail.pack=(pos,clock)=>{
    const v=mail.live;
    return v?[mail.saved,v.id,...v.spots.map(pos),(v.chosen?v.side+1:0)+4*Number(v.duo)+8*Number(v.rescue),
      clock(v.chosen),clock(v.guard)]:[mail.saved];
  };
  mail.valid=(a,now,point,xy)=>{
    if(!Array.isArray(a)||![1,7].includes(a.length)||!a.every(v=>Number.isSafeInteger(v)&&v>=0))return false;
    const [saved,id,x,y,flags,when,guard]=a;
    const possible=k=>k>0&&k<=6*(1+Math.floor(now/(10*cycle)));
    if(sim.coop.drill)return !saved&&a.length===1;
    if(saved&&(!possible(saved)||(delivery(sim.seed,saved).at+landing+flight)*10>now+1))return false;
    if(a.length===1)return true;
    if(!possible(id)||saved>id||!point(x)||!point(y)||gap(xy(x),xy(y))<3.18||gap(xy(x),xy(y))>12.4)return false;
    if(flags>=16||flags%4===3||!when&&(flags&7)||when&&!(flags%4))return false;
    const at=delivery(sim.seed,id).at*10;
    if(guard&&(!when||guard>now||guard<when+flight*10-1||guard>when+(flight+hold(id))*10+2||now>guard+10*action+1))return false;
    if(saved===id&&(!(flags&8)||!when||now<when+flight*10-1))return false;
    if(saved&&saved!==id&&(flags&8))return false;
    if(at>now||when>now||!when&&now>at+10*end+1)return false;
    return !when||when>=at+10*landing-1&&when<=at+10*end+1&&now<=when+10*(action+flight+hold(id))+3;
  };
  mail.load=(a,xy)=>{
    const [saved,id,x,y,flags,when,guard]=a;
    mail.saved=saved;
    mail.live=id?{...delivery(sim.seed,id),spots:[xy(x),xy(y)],chosen:when/10,guard:guard/10,side:max(0,(flags&3)-1),
      duo:!!(flags&4),rescue:!!(flags&8),beat:[2,2]}:null;
  };
  return mail;
}
