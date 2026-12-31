// 自然物は地図の並びで番号を付け、倒れた物だけを30個ずつまとめる。
// 同じ地図を使って試合をやり直せるように、当たり判定の変更は試合に閉じる。
import {airmail} from './airmail.js';
import {workshopSites} from './landscape.js';
import {gap} from './royalPath.js';
import {wanderer} from './wanderer.js';
import {breach} from './breach.js';
import {BLADE,CRAB,RED,BLUE} from './data/farm.js';

export function scenery(map){
  const {W,H,blocks,props,nodes}=map;
  const keys=new Map(props.filter(p=>!p.res&&!p.node).map(p=>[p.x+W*p.y,p]));
  const natural=map.natural=[];
  for(const b of blocks){
    const p=keys.get(b.x+b.y*W);
    if(!p||p.x!==b.x||p.y!==b.y||p.k==='home'||p.k==='core'||p.k==='big'||p.k==='find')continue;
    p.chip=b.chip=natural.length;
    natural.push(b);
  }
  // 岬へ登る側に短い倒木・氷壁・石の列。道、木橋、巣、床扉、木の根に重ねない。
  const rows=map.ridges=[];
  if(!map.capes?.length)return;
  for(const c of map.capes){
    const b=nodes[c.i+1];
    for(let j=0;j<32;j++){
      const angle=Math.atan2(c.sx,c.sy)+Math.sin(j*2.4+map.seed+c.i)*1.64;
      const d=4.6+j%5*.69,dx=Math.sin(angle),dy=Math.cos(angle);
      const x=Math.round(b.x+dx*d),y=Math.round(b.y+dy*d);
      const line=[-1,0,1].map(v=>({x:x+v*dy*1.15,y:y-v*dx*1.15,r:.53,angle,biome:c.biome,middle:v===0}));
      if(!line.every(p=>p.x>2&&p.x<W-3&&p.y>2&&p.y<H-3&&
        map.tile[Math.round(p.x)+Math.round(p.y)*W]===1&&gap(c,p)>3.05&&
        blocks.every(t=>gap(p,t)>t.r+.91)&&map.ports.every(t=>gap(p,t)>1.94)))continue;
      // 巣（ワイルドトイ）は、この列の上にも作らない（game/farm.js の habitats が読む）。
      for(const p of line){p.chip=natural.length;natural.push(p);p.site=c.i;rows.push(p);map.habitatBlocks?.push({x:p.x,y:p.y,r:p.r});}
      break;
    }
  }
}
export function fieldLife(sim,map,T){
  const {s,posts,coop}=sim,disabled=coop.drill||!map.natural?.length;
  const initial=disabled?map.blocks:map.blocks.concat(map.ridges);
  const flora=disabled?[]:map.natural;
  const bits=Array(Math.ceil(flora.length/30)).fill(0);
  const gone=i=>i!=null&&!!(bits[Math.floor(i/30)]&(1<<i%30));
  const life=sim.life={initial,blocks:initial,gone,revision:0};
  const update=()=>{
    life.blocks=initial.filter(b=>!gone(b.chip));
    life.revision++;
  };
  // 各地域で最初に崩れた一列に埋もれていた扇風機。帰還に使うか今拾うかを選べる。
  const fans=life.fans=[];
  life.mills=workshopSites(sim,map,T);
  life.mail=airmail(sim,map,T);
  const cleared=(site,has)=>map.ridges.find(q=>q.site===site&&has(q.chip)&&q.middle);
  let spent=0;
  function reveal(){
    fans.length=0;
    for(let i=0;i<4;i++)if(!(spent&(1<<i))){
      const fan=cleared(i,gone);
      if(fan)fans.push(fan);
    }
  }
  const surge=breach(sim,T);
  const scout=wanderer(sim,map,T);
  const sound=(p,k='pulse')=>s.ev.push({k,x:p.x,y:p.y});
  // 反撃中は巻き込みで追撃。遠方で倒された野生から報酬を自動入手させない。
  function crash(parts,force=0){
    if(disabled)return;
    const hit=(p,extra)=>parts.some(z=>(p.x-z.x)**2+(p.y-z.y)**2<=(z.r+extra)**2);
    let changed=false;
    const rows=new Set(map.ridges.filter(b=>!gone(b.chip)&&hit(b,b.r+.13)).map(b=>b.site));
    for(const b of flora)if(!gone(b.chip)&&(b.site==null?hit(b,b.r+.13):rows.has(b.site))){
      bits[Math.floor(b.chip/30)]|=1<<b.chip%30;changed=true;sound(b,'splinter');
    }
    if(changed){update();reveal();life.mail.fallen();}
    if(!force)return;
    for(const c of s.farm.camps)for(const e of c.toys){
      if(e.hp<=0||!hit(e,.3))continue;
      e.freeze=Math.max(e.freeze,1.6);e.tell=null;
      e.hp=Math.max(1,e.hp-force);e.hit=.15;
    }
  }
  life.crash=crash;
  life.surge=surge;
  life.scout=scout;
  const clock=t=>Math.round(t*10);
  life.pack=()=>[...bits,spent,...surge.pack(clock)];
  life.valid=(g,en,now,rigs)=>{
    if(!Array.isArray(g)||g.length!==bits.length+5||!g.every(Number.isSafeInteger))return false;
    for(let i=0;i<bits.length;i++)if(g[i]<0||g[i]>=2**Math.min(30,flora.length-i*30))return false;
    const broken=i=>!!(g[Math.floor(i/30)]&(1<<i%30));
    for(const b of map.ridges)if(broken(b.chip)!==!!cleared(b.site,broken))return false;
    const used=g[bits.length];
    if(used<0||used>=16)return false;
    for(let i=0;i<4;i++)if((used&(1<<i))&&!cleared(i,broken))return false;
    return surge.valid(g.slice(bits.length+1),en,now,rigs);
  };
  life.load=g=>{
    if(bits.some((v,i)=>v!==g[i])){
      for(let i=0;i<bits.length;i++)bits[i]=g[i];
      update();
    }
    spent=g[bits.length];reveal();
    surge.load(g.slice(bits.length+1));
  };
  let next=0;
  // 近づいた相手の足音で巣が動く。画面の外でも同じ時計を使い、全個体の探索は毎秒5回まで。
  function habitat(){
    if(s.t<next)return;
    next=s.t+.19;
    const kings=[];
    for(let i=0;i<4;i++)if(!sim.trip.cleared(i)&&s.trip.arena!==i)kings.push(posts.look(i));
    const boss=s.enemies.find(e=>e.kind===2&&e.hp>0);
    for(const c of s.farm.camps){
      if(!c.toys.length)continue;
      const royal=kings.find(b=>gap(b,c)<4.7);
      const visitor=boss&&gap(boss,c)<4.7?boss:royal;
      const troop=s.t>=T.firstWave&&s.enemies.find(e=>e.kind!==2&&e.hp>0&&!e.dig&&!e.air&&
        Math.abs(c.x-e.x)<4&&Math.abs(c.y-e.y)<4&&gap(c,e)<4);
      if(!visitor&&!troop)continue;
      c.awake=s.t+.65;
      for(const e of c.toys){
        if(e.hp<=0||e.freeze||e.fright>s.t)continue;
        if(visitor&&gap(visitor,e)<2.7){
          e.fright=s.t+2.4;e.flee=visitor;
          const x=e.x-visitor.x,y=e.y-visitor.y;
          // 振り向いたボスの足元で電池が弾ける。追いかける兵も巻き込む。
          if(boss===visitor&&gap(boss,e)<1.95&&(c.kind===RED||c.kind===BLUE||c.kind===BLADE)){
            boss.freeze=Math.max(boss.freeze,.94);
            s.trip.opening=Math.max(s.trip.opening,1.64);
            e.freeze=1.6;
            sound(e);
          }else if(troop&&x*(troop.x-e.x)+y*(troop.y-e.y)>0)troop.slow=Math.max(troop.slow||0,1.6);
        }
        if(troop&&gap(troop,e)<1.65&&!troop.freeze){
          e.fright=s.t+3.4;e.flee=troop;
          if(c.kind===CRAB||c.kind===BLADE||c.kind===RED||c.kind===BLUE){
            troop.freeze=1.12;troop.hp-=c.kind===RED?3:1;
            if(c.kind===BLADE)sim.roam.push(troop,1.8);
            sound(e);
          }
        }
      }
    }
    // ボスの大技に反応した兵が横から乱入。予告地点は取り直さず、誘導して巻き込める。
    if(!boss||!s.trip.warning)return;
    for(const e of s.enemies){
      if(e.kind===2||e.diverted||e.job||e.charge||e.air||e.dig||e.cap||e.hp<=0||e.freeze)continue;
      if(gap(e,boss)>9||gap(sim.home,e)<14)continue;
      if(!e.field)sim.roam.leave(e);
      e.diverted=true;e.scramble=s.t+3.6;e.hunt=3.6;e.next=null;
    }
  }
  life.tick=(dt,p)=>{
    if(disabled)return;
    life.mills.tick(dt,p);
    life.mail.tick(dt,p);
    for(const fan of fans)if(gap(fan,p)<1.12){
      spent|=1<<fan.site;
      s.run.wind=Math.max(s.run.wind,T.miracleTime);
      sound(fan,'fix');reveal();break;
    }
    habitat();
    scout.tick(dt,p);
    surge.tick(dt);
  };
  life.finish=()=>{if(!disabled){scout.finish();surge.finish();}};
}
