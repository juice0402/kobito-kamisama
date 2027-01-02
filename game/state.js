// k30（永続罠とバディ・塔の便りに「攻撃の塔の種類」・資源は4種類で払う）。戦闘はパイロット側で進める。オペレーターは絶対値を受け取り、間の動きだけを補間する。
// 座標を0.1マスに丸め2軸を1整数にする。マップ上限64×110マス。
import {TRAP,validPair,validHand,HERO,GOD,GRACE,PET_SLOT,PERK,equipment} from './data/builds.js';
import {royalState} from './royalState.js';
import {routeAt} from './firstRoute.js';
import {specials,EXPRESS,DROP,THIEF} from './data/surprises.js';
import {num} from './economy.js';

const ten=n=>Math.round(n*10), pos=o=>ten(o.x)*2048+ten(o.y);
// .05秒の累積誤差で現在と期限が逆向きに丸まらないよう、時計だけ同じ許容差を使う。
const clock=n=>Math.round(n*10+1e-7);
const xy=p=>({x:Math.floor(p/2048)/10,y:p%2048/10});
const list=(x,n)=>Array.isArray(x)&&x.every(Number.isSafeInteger)&&(n===undefined||n===x.length);
const event=e=>e?[e.id,pos(e)]:[];
const read=v=>v.length?{id:v[0],...xy(v[1])}:null;
const timers=['lock','shield','wind','miracle','ask','move','gift','ship'];
const keys=['coins','earned','spent','faith','draw','god','bless','active','alert','sector','served','paid','chosen','bonusWood','bonusIron','trapSlot','freight','cargo0','cargo1'];
// 下の4ビット＝種類+1・強化・発射・故障・向き（5ビット）・その上（2^19〜）＝攻撃の塔の種類（tune の towerKinds）
const flags=t=>((t.type||0)+1)+16*(+!!t.up+2*(+!!t.flash+2*ten(t.broken||0)))+8192*Math.round((t.a+Math.PI)*5)+524288*(t.kind||0);

export function state(sim,map,T){
  const {s,waves,resNodes,captains:C}=sim,a=s.trip,r=s.run;
  const royals=royalState(sim,map,pos,xy,T);
  let synced=false, lastTime=-1;
  sim.resume=()=>{synced=false;};
  // q は出来事の起点と、道を離れた隊長だけ。[見える列の添字,座標,向き,状態]。
  function show(visible){
    const p=s.show;
    const q=p.id?[p.id,clock(p.start),pos(p)]:[0];
    visible.forEach((e,i)=>{
      if(!e.cap||!e.field)return;
      const angle=Math.round((Math.PI+(e.charge?.angle??e.face))*100);
      const flags=(e.event||0)+16*+!!e.lead+32*(e.sack||0)+128*(e.charge?e.charge.wait?1:2:0);
      q.push(i,pos(e),angle,flags+512*ten(e.air||0));
    });
    return q;
  }
  function validShow(q,en,time){
    if(!list(q)||!num(q[0],specials.length)||q.length>3+4*T.capLimit)return false;
    const n=q[0]?3:1;
    if(n===3&&(!point(q[2])||q[1]<0||q[1]>time+ten(T.raidLead)+1||q[1]<time-ten(T.showTime)-1))return false;
    if(q.length<n||(q.length-n)%4)return false;
    let prev=-1;
    for(let i=n;i<q.length;i+=4){
      const j=q[i],flags=q[i+3],id=flags%16,kind=en[j*7+5];
      if(!num(j,en.length/7)||j<=prev||kind<4||!point(q[i+1])||!num(q[i+2],630)||
          !num(flags,512*(ten(T.dropTime)+1))||!num(id,specials.length)||
          flags&16&&specials[id]?.[1][0]!==kind||
          flags&96&&(id!==THIEF||kind!==12)||flags&384&&(id!==EXPRESS||kind!==8||(flags&384)===384)||
          flags>=512&&id!==DROP)return false;
      prev=j;
    }
    return true;
  }
  function readShow(q){
    s.show=q[0]?{id:q[0],start:q[1]/10,...xy(q[2])}:{id:0,start:0,x:0,y:0};
    for(let i=q[0]?3:1;i<q.length;i+=4){
      const e=s.enemies[q[i]],f=q[i+3],angle=q[i+2]/100-Math.PI;
      Object.assign(e,xy(q[i+1]),{field:true,event:f%16,lead:!!(f&16),face:angle,
        sack:(f>>5)&3,air:(f>>9)/10,charge:f&384?{angle,wait:!!(f&128)}:null});
      e.predict=.13;
      e.v=e.freeze||e.air||e.charge?.wait?0:e.charge?3.25:T.enemySpeed*C.scale(e)*sim.events.pace(e);
    }
  }
  // 一般兵、野生、イヌの索敵対象は送らない。蜜は公開済みの敵の添字だけ。
  function kit(visible){
    const g=s.aides,b=s.tidy,h=g.honey,j=h?visible.indexOf(h.e):-1;
    const gt=[clock(g.runEnd),clock(g.dashEnd),Math.round(g.dash*100),...sim.gadgets.casts.map(clock),
      j<0?0:1+3*j+h.count];
    if(b)gt.push(3*b.slot+b.phase,pos(b),Math.max(1,ten(b.hp)),clock(b.grab),Math.round((b.face+Math.PI)*100));
    return gt;
  }
  function validKit(gt,now,tr,traps,pets,en){
    if(!list(gt)||gt.length!==6&&gt.length!==11||gt.some(n=>n<0))return false;
    if(gt[0]>now+51||gt[1]>now+51||gt[2]>74||gt[3]>now+4||gt[4]>now+4||
       gt[5]>en.length/7*3||gt[5]&&!pets.includes(4)||gt[0]&&!pets.includes(3))return false;
    const owners=new Set();
    for(const v of tr){
      if(!point(Math.floor(v/64)))return false;
      if(v%64===0)continue;
      const id=v%64-32;
      if(!traps.includes(id)||owners.has(id))return false;
      owners.add(id);
    }
    if(tr.length-owners.size>T.trapMax)return false;
    if(gt.length===6)return true;
    const [, , , , , ,code,p,hp,grab,f]=gt,id=traps[Math.floor(code/3)];
    return code<6&&owners.has(id)&&point(p)&&hp>0&&hp<=ten(T.tidyHp)&&grab<=ten(T.tidyGrab)&&
      (code%3===1||grab===0)&&f<=629&&(!code || code%3===0||tr.includes(p*64+32+id));
  }
  function readKit(gt){
    const [run,dash,boost,a,b,h,code,p,hp,grab,f]=gt;
    sim.gadgets.casts[0]=a/10;sim.gadgets.casts[1]=b/10;
    Object.assign(s.aides,{runEnd:run/10,dashEnd:dash/10,dash:boost/100,
      honey:h?{e:s.enemies[Math.floor((h-1)/3)],count:(h-1)%3}:null,
      guard:code!=null&&r.pets.includes(6)&&s.trip.ranks[PET_SLOT+r.pets.indexOf(6)]>=3});
    s.tidy=code==null?null:{...xy(p),slot:Math.floor(code/3),phase:code%3,hp:hp/10,max:T.tidyHp,
      grab:grab/10,face:f/100-Math.PI,robot:true};
  }
  sim.snap=()=>{
    // 兵と分裂した子の位置・数・個別効果は出さない。隊長の添字も送信用の列で引き直す。
    const visible=s.enemies.filter(e=>e.kind===2||e.cap);
    const w=a.warning,p=r.request,b=s.bv,z=s.relay;
    return {
      k:'st',seed:map.seed,am:sim.life.mail.pack(pos,clock),lf:sim.life.pack(),ml:sim.life.mills.pack(),bz:royals.info(visible),ro:sim.posts.roam.pack(pos),o:sim.posts.snap(),d:r.fronts|(r.gates<<8),j:s.first.lane+4*s.first.found,f:sim.farm.snap(),a:[clock(s.t),s.phase,s.hp,s.wave,ten(s.left),...s.res,s.cores,...s.deposits],
      z:[z.clear,z.first,ten(z.born),z.serial,z.target,pos(z),ten(z.time),z.track,ten(z.rest)],
      v:[[a.hero,ten(a.grace),ten(a.ice),ten(a.cooldown),a.serial,ten(a.opening)],
        [...a.hand],[...a.route],[...a.ranks],a.rigs.flatMap(f=>[f.node,f.level,ten(f.left)]),
        royals.warning(w),event(a.bolt),royals.impact(a.impact)],
      u:[keys.map(k=>r[k]),timers.map(k=>ten(r[k])),[...r.pets],[...r.guns],[...r.traps],
        [...r.perks],[...(r.choice||[])],[...r.pouch],r.trapCd.map(ten),[...r.stock],[...r.belts],
        r.stations.flatMap(f=>[pos(f),f.id*4+f.level+128*(f.mod||0)]),p?[pos(p),ten(p.left),+p.done]:[],
        r.bag.map(ten),r.blocks.map(ten),[ten(r.heroX),ten(r.heroY)]],
      q:show(visible),c:C.snap(visible), e:visible.flatMap(e=>[e.id,e.r,ten(e.p),Math.max(1,Math.round(e.hp*100)),e.max,e.kind,ten(e.freeze)]),
      tw:s.turrets.flatMap(t=>[pos(t),flags(t)]),
      // tw のうちプレイヤーが置いたタレットだけ。残り時間にすると待機時も毎回差分になる。
      life:s.turrets.filter(t=>t.type>0).map(t=>clock(t.expires)),
      gt:kit(visible),tr:s.traps.map(t=>pos(t)*64+(t.pilot?32+t.kind:0)),p:[...s.piles],b:[b.st,ten(b.x),ten(b.y),b.carry,b.res,Math.round(b.f*100)]
    };
  };
  const point=p=>p>=0&&p%2048<map.H*10&&Math.floor(p/2048)<map.W*10;
  const basic=i=>['wood','iron'].includes(resNodes[i]?.res);
  function unpack(m){
    if(m?.k!=='st'||!num(m.j,16)||m.seed!==map.seed||!list(m.a,12)||!list(m.e)||!list(m.tw)||!list(m.tr)||
       !list(m.b,6)||!list(m.p,resNodes.length)||!Array.isArray(m.v)||m.v.length!==8||
       !Array.isArray(m.u)||m.u.length!==16||![...m.v,...m.u].every(v=>list(v)))return;
    const {a:A,e:en,tw:tw,tr,b}=m;
    if(!list(m.z,9)||m.z.some(v=>v<0)||m.z[0]>A[3]||m.z[2]>A[0]||!point(m.z[5])||
        m.z[6]>A[0]||m.z[7]>map.roads.length||A[0]<lastTime||m.z[3]<s.relay.serial)return;
    const [stats,hand,route,ranks,rigs,hit,bolt,impact]=m.v;
    const [values,time,pets,guns,traps,perks,choice,pouch,cd,stock,belts,stations,ask,bag,blocks,where]=m.u;
    if(!num(A[1],3)||!num(A[3],waves.length+1)||!num(A[9],5)||!num(b[0],4)||!num(b[4],4)||
        A.slice(5).some(v=>v<0)||!num(A[2],T.homeHp+1)||m.p.some(v=>!num(v,T.pileMax+1))||
        !sim.farm.valid(m.f,A[0])||stats.length!==6||!num(stats[0],HERO.length)||!validHand(hand)||!validPair(route,4,4)||
        ranks.length!==PET_SLOT+pets.length||ranks.some(v=>!num(v,T.rankMax+1))||stats.slice(1).some(n=>n<0)||
        rigs.length%3||rigs.length>6||!rigs.every((v,i)=>i%3===0?basic(v):i%3===1?v>0&&v<=5:v>=0)||
        (hit.length&&(![5,10].includes(hit.length)||!num(hit[4],8)||hit[2]>hit[3]||!point(hit[0])||hit[1]<=0||hit[3]<=0||hit[2]<0))||
        (bolt.length&&(bolt.length!==2||!point(bolt[1])))||
        (impact.length&&(![4,8].includes(impact.length)||!point(impact[1])||!num(impact[2],8)||impact[3]<=0)))return;
    // 下8ビットは4方向の進軍区間、上4ビットは出撃中の箱。兵の頭数・座標は送らない。
    if(!num(m.d,4096))return;
    const fronts=m.d&255,gates=m.d>>8;
    if(!sim.raids.validGates(gates,waves[A[3]-1],route,A[9]))return;
    let nearest=0;
    for(let i=0;i<4;i++){
      const part=(fronts>>(i*2))&3;
      if(part&&(!nearest||part<nearest))nearest=part;
    }
    const get=k=>values[keys.indexOf(k)];
    if(nearest!==get('sector')||!!nearest!==!!get('alert'))return;
    if(values.length!==keys.length||values.some(x=>x<0)||time.length!==timers.length||
       !num(get('bonusWood'),1000)||!num(get('bonusIron'),1000)||!num(get('god'),GOD.length)||!num(get('bless'),GRACE.length)||!num(get('active'),2)||!num(get('trapSlot'),2)||
       !num(get('alert'),3)||!num(get('sector'),4)||!num(get('draw'),7)||
       !validPair(pets,8,stats[0]===5?3:2)||!validPair(guns,8)||!validPair(traps,TRAP.length)||
       perks.length!==PERK.length||perks.some(v=>!num(v,4))||choice.length&&!validPair(choice,PERK.length,3)||
       pouch.length!==4||cd.length!==2||stock.length!==resNodes.length||!belts.every(basic)||belts.length>2||
       new Set(belts).size!==belts.length||!num(get('freight'),1<<belts.length)||
       ['cargo0','cargo1'].some((k,i)=>get(k)>(i<belts.length?A[0]+1:0))||
       stations.length%2||stations.length>2*T.workshopMax||!stations.every((n,i)=>i%2?n%4&&equipment.includes((n%128)>>2)&&n%128>=16&&n<384&&(n<128||n%4===3):point(n))||
       ask.length&&(ask.length!==3||!point(ask[0])||!num(ask[1],1e4))||
       bag.length>T.mobileMax+4||blocks.length>T.blockMax||where.length!==2)return;
    if(en.length%7||en.length>7*(1+T.capLimit)||tw.length%2||tw.length>2*(T.turretMax+T.mobileMax+4+T.blockMax)||
       tr.length>T.trapMax+2||!validKit(m.gt,A[0],tr,traps,pets,en)||cd.some(v=>v<0||v>ten(T.trapWait))||
       !tw.every((n,i)=>i%2?n>=0&&n%16<=9&&(n<524288||n%16===1&&n>>19<T.towerKinds.length):point(n))||!C.valid(m.c,en,tw.length/2))return;
    if(!sim.life.mail.valid(m.am,A[0],point,xy)||!sim.life.mills.valid(m.ml,A[0]))return;
    if(!sim.life.valid(m.lf,en,A[0],rigs)||!validShow(m.q,en,A[0])||!sim.posts.valid(m.o,route,A[9],A[0],en)||!royals.valid(m,en,point))return;
    const mobileCount=tw.reduce((n,v,i)=>n+Number(i%2===1&&v%16>1),0);
    if(mobileCount>T.mobileMax+4||!list(m.life,mobileCount)||
       m.life.some(end=>end<A[0]||end>A[0]+ten(T.mobileLife)))return;
    for(let i=0;i<en.length;i+=7)if(!map.roads[en[i+1]]||en[i+5]<2||en[i+5]===3||en[i+4]<=0)return;
    // すべての検証を終えてから書き込む。再送時にも購入・納品や報酬を再実行しない。
    const was=s.phase,z=s.relay;
    const [clear,first,born,serial,target,whereHit,when,track,rest]=m.z;
    const recent=synced && A[0]-lastTime<=8;
    const link=recent && serial>z.serial && A[0]-when<=6;
    Object.assign(z,{clear,first,born:born/10,serial,target,...xy(whereHit),time:when/10,track,rest:rest/10});
    if(link)s.ev.push({k:'link',x:z.x,y:z.y});
    synced=true;lastTime=A[0];
    s.t=A[0]/10;s.phase=A[1];s.hp=A[2];s.wave=A[3];s.left=A[4]/10;s.res=A.slice(5,9);s.cores=A[9];s.deposits=A.slice(10);
    if(s.first.lane!==m.j%4 && sim.first)sim.first=routeAt(map,m.j%4);
    s.first={lane:m.j%4,found:m.j>>2};
    sim.farm.load(m.f);sim.posts.load(m.o);
    a.hero=stats[0];[a.grace,a.ice,a.cooldown]=stats.slice(1,4).map(n=>n/10);
    a.serial=stats[4];a.opening=stats[5]/10;a.hand=[...hand];a.route=[...route];a.ranks=[...ranks];
    a.rigs=Array.from({length:rigs.length/3},(_,i)=>({node:rigs[i*3],level:rigs[i*3+1],left:rigs[i*3+2]/10}));
    a.warning=hit.length?{...xy(hit[0]),r:hit[1]/10,left:hit[2]/10,duration:hit[3]/10,form:hit[4]}:null;
    a.bolt=read(bolt);a.impact=impact.length?{...read(impact),form:impact[2],r:impact[3]/10}:null;
    r.fronts=fronts;r.gates=gates;
    keys.forEach((k,i)=>r[k]=values[i]);timers.forEach((k,i)=>r[k]=time[i]/10);
    Object.assign(r,{pets:[...pets],guns:[...guns],traps:[...traps],perks:[...perks],choice:choice.length?[...choice]:null,
      pouch:[...pouch],trapCd:cd.map(n=>n/10),stock:[...stock],belts:[...belts],
      bag:bag.map(n=>n/10),blocks:blocks.map(n=>n/10),heroX:where[0]/10,heroY:where[1]/10});
    r.stations=Array.from({length:stations.length/2},(_,i)=>({...xy(stations[i*2]),id:(stations[i*2+1]%128)>>2,mod:stations[i*2+1]>>7,level:stations[i*2+1]%4}));
    r.request=ask.length?{...xy(ask[0]),left:ask[1]/10,done:!!ask[2]}:null;
    s.traps=tr.map(v=>({...xy(Math.floor(v/64)),kind:v%32,pilot:!!(v&32)}));
    const old=new Map(s.enemies.map(e=>[e.id,e]));
    s.enemies=[];
    for(let i=0;i<en.length;i+=7){
      const [id,road,p,hp,max,kind,freeze]=en.slice(i,i+7),tp=p/10;
      const prev=old.get(id);
      const e={id,r:road,p:prev&&Math.abs(prev.p-tp)<=.65?prev.p:tp,tp,hp:hp/100,max,kind,freeze:freeze/10};
      [e.x,e.y]=sim.at(road,e.p); s.enemies.push(e);
    }
    readKit(m.gt);
    const previous=s.turrets;
    let cursor=0;
    s.turrets=Array.from({length:tw.length/2},(_,i)=>{
      const info=tw[2*i+1];
      const t={...xy(tw[i*2]),type:info%16-1,up:!!(info&16),flash:info&32?.24:0,broken:((info>>6)&127)/10,a:((info>>13)&63)/5-Math.PI};
      if(info>>19)t.kind=info>>19;
      if(t.type>0)t.expires=m.life[cursor++]/10;
      return t;
    });
    if(previous.length<s.turrets.length)s.ev.push({k:'build',...s.turrets.at(-1)});
    // 初回・復帰の写しでは過去の分解を再生しない。攻撃塔の移設は除外。
    if(recent){
      for(const prev of previous)if(prev.type&&!s.turrets.some(t=>t.type===prev.type&&
         t.x===prev.x&&t.y===prev.y))
        s.ev.push({k:'retire',type:prev.type,x:prev.x,y:prev.y});
      for(const e of old.values())if(e.cap&&!s.enemies.some(v=>v.id===e.id))
        s.ev.push({k:'die',id:e.id,x:e.x,y:e.y,kind:e.kind});
    }
    sim.life.mail.load(m.am,xy);sim.life.mills.load(m.ml);sim.life.load(m.lf);royals.load(m);C.load(m.c);readShow(m.q);s.piles=[...m.p];
    if(recent)for(const e of s.enemies)if(e.cap?.who && e.cap.weak>T.comboTime-.55 &&
       !old.get(e.id)?.cap?.who)s.ev.push({k:'open',x:e.x,y:e.y});
    const o=s.bv, far=Math.hypot(b[1]/10-o.x,b[2]/10-o.y)>5||!o.st;
    [o.st,o.tx,o.ty,o.carry,o.res,o.f]=[b[0],b[1]/10,b[2]/10,b[3],b[4],b[5]/100];
    if(far){o.x=o.tx;o.y=o.ty;}
    if(s.phase&&!was)s.ev.push({k:s.phase===1?'lose':'win'});
    return true;
  }
  sim.load=m=>!!unpack(m);
}
