// 野良の模型は近くにいる分だけ。巣・バフ・報酬・湯気は判定から独立した端末内の演出。
import {T,bx} from '../engine/core.js';
import {nearestCamp,campSpot} from './fieldMarks.js';
import {coinFx} from './coinFx.js';

import {WILD,MOUSE,PIG,BLADE,CRAB,HELI,VAN,RED,BLUE,CAT,GREEN,BEAR,RABBIT,REX,TRAIN,UFO} from './data/farm.js';

const brass=0xffc14c,ink=0x29304a,cream=0xfff0c2,steel=0xb8c8dc;
function model(k,slot) {
  const g=new T.Group(),body=new T.Group(),detail=new T.Group();
  g.add(body);body.add(detail);
  const box=(...v)=>bx(body,...v), joint=(...v)=>bx(detail,...v);
  const color=WILD[k][1], sides=[-1,1];
  const flying=k===HELI||k===UFO;
  g.userData={body,detail,flying};
  if(k===UFO){
    box(1.44,.21,1.44,0,.5,0,color);box(.85,.37,.85,0,.76,0,0x78efe3);
    box(.68,.22,.68,0,.25,0,ink);
    for(const d of sides)for(const z of sides)joint(.2,.14,.2,d*.56,.63,z*.56,brass);
    return g;
  }
  if([VAN,BLADE,GREEN,TRAIN].includes(k)){
    box(.92,.25,1.26,0,.31,0,ink);
    box(.99,.34,1.24,0,.53,0,color);
    box(.8,.49,.61,0,.85,k===VAN?.26:-.24,0x335775);
    box(.98,.12,.78,0,1.12,k===VAN?.26:-.24,cream);
    for(const d of sides){
      box(.19,.14,.1,d*.32,.56,.64,cream);
      for(const z of sides){
        box(.22,.45,.43,d*.48,.25,z*.38,ink);
        box(.05,.21,.21,d*.6,.25,z*.38,steel);
      }
    }
    if(k===VAN||k===TRAIN&&slot){
      box(.96,.74,.7,0,.86,-.27,k===TRAIN?brass:0xf5c271);box(.13,.8,.78,0,.86,-.27,0xb25424);
    }
    if(k===BLADE) {
      box(1.44,.56,.16,0,.34,.84,brass);box(1.47,.12,.18,0,.1,.85,steel);
      for(let i=-2;i<=2;i++)box(.14,.21,.04,i*.26,.44,.94,ink).rotation.z=.44;
    }
    if(k===TRAIN||k===GREEN){
      box(.2,.55,.2,.29,.87,.36,ink);box(.32,.12,.32,.29,1.16,.36,steel);
      box(.33,.28,.1,0,.54,.67,brass);
    }
    return g;
  }
  if(k===REX){
    box(.98,.94,.93,0,.94,-.16,color);box(.82,.66,1.04,0,1.66,.22,color);
    box(.68,.83,.38,0,.88,.25,cream);box(.84,.18,.8,0,1.32,.38,ink);
    box(.47,.42,.76,0,.62,-.88,color);
    for(let i=0;i<3;i++)box(.18,.38,.33,0,1.95-i*.45,-.26-i*.37,brass).rotation.x=-.63;
    for(const d of sides){
      box(.28,.61,.55,d*.4,.34,0,ink);box(.37,.2,.56,d*.4,.11,.18,steel);
      box(.16,.16,.21,d*.37,1.72,.44,ink);box(.11,.16,.14,d*.27,1.44,.76,cream);
      joint(.25,.23,.53,d*.52,.93,.32,color);
    }
    return g;
  }
  if(k===CRAB){
    box(1,.43,.64,0,.42,0,color);box(1.06,.16,.7,0,.69,0,steel);
    for(const d of sides){
      box(.14,.25,.12,d*.23,.78,.19,ink);
      for(let j=-1;j<=1;j++)box(.22,.28,.13,d*.51,.19,j*.25,ink);
      joint(.39,.33,.42,d*.64,.53,.42,color);
      joint(.12,.24,.18,d*.76,.74,.44,cream);
    }
    return g;
  }
  if(k===HELI){
    box(.77,.59,.91,0,.52,0,color);box(.65,.32,.41,0,.61,.39,ink);
    box(.18,.21,.95,0,.49,-.83,color);box(.14,.42,.18,0,.65,-1.2,brass);
    box(.12,.31,.12,0,.92,0,ink);
    for(const d of sides)box(.1,.09,.94,d*.31,.14,0,steel);
    joint(2.2,.07,.15,0,1.08,0,ink);joint(.15,.07,2.2,0,1.08,0,brass);
    return g;
  }
  if(k===RED||k===BLUE){
    box(.74,.95,.6,0,.73,0,color);box(.81,.19,.67,0,1.14,0,brass);box(.34,.16,.36,0,1.3,0,steel);
    box(.72,.26,.12,0,.94,.29,ink);box(.12,.38,.07,0,.53,.34,cream);
    if(k===RED)box(.35,.11,.08,0,.53,.34,cream);
    else {box(.41,.12,.09,0,.53,.34,cream);box(.2,.43,.08,0,.53,.36,color);}
    for(const d of sides){
      box(.11,.1,.09,d*.16,.95,.36,0x8dfff9);joint(.19,.38,.25,d*.47,.68,0,ink);
      box(.27,.23,.39,d*.22,.14,0,ink);
    }
    return g;
  }
  const pig=k===PIG,mouse=k===MOUSE;
  box(.82,.59,.89,0,.47,-.1,color);
  box(.8,.65,.57,0,.77,.24,color);
  for(const d of sides){
    const pointy=k===RABBIT;
    box(.24,pointy?.64:.28,.2,d*.28,pointy?1.32:1.12,.17,color).rotation.z=-d*.18;
    box(.13,pointy?.43:.15,.09,d*.29,pointy?1.34:1.14,.25,mouse||pig?0xffc7ab:cream);
    box(.1,.13,.07,d*.2,.84,.54,ink);box(.055,.052,.02,d*.2,.87,.58,0xffffff);
    box(.23,.24,.31,d*.22,.16,.16,ink);
  }
  box(pig?.44:.26,.21,.16,0,.63,.57,pig?0xe46371:cream);
  if(pig) {
    for(const d of sides)box(.055,.094,.05,d*.1,.62,.65,ink);
    box(.47,.05,.11,0,.78,-.3,ink);joint(.29,.35,.09,0,.94,-.32,brass);
  } else box(.13,.075,.08,0,.69,.66,ink);
  if(mouse){
    box(.09,.09,.59,0,.43,-.71,0xfca089);
    joint(.08,.49,.08,0,.91,-.32,brass);joint(.66,.11,.12,0,1.18,-.32,brass);
  }
  if(k===BEAR)for(const d of sides)box(.25,.24,.12,d*.12,.52,.48,0xff7589).rotation.z=d*.45;
  if(k===CAT)joint(.25,.52,.25,.47,.82,.45,cream);
  if(k===RABBIT){
    box(.48,.44,.15,0,.48,.44,brass);box(.36,.35,.07,0,.48,.55,cream);
    box(.04,.15,.04,0,.52,.59,ink);box(.11,.04,.04,.05,.49,.59,ink);
  }
  return g;
}

export function makeWildView(root,at) {
  const live=new Map(),pool=new Map();
  function reset(){
    for(const g of live.values())root.remove(g);
    live.clear();pool.clear();
  }
  function draw(sim,sky){
    const {farm:f,run:r,t}=sim.s,shown=new Set();
    function show(c){
      for(const e of c.toys){
        const k=c.kind,id=k*4+e.slot;
        if(!sky&&Math.hypot(e.x-r.heroX,e.y-r.heroY)>16)continue;
        if(!pool.has(id))pool.set(id,model(k,e.slot));
        const g=pool.get(id), {body,detail,flying}=g.userData;
        if(!live.has(id)){root.add(g);live.set(id,g);}
        shown.add(id);
        const scale=k===REX?1.8:k>=TRAIN?1.3:k===MOUSE?.69:k>=RED?1.12:.94;
        at(g,e.x,e.y);g.scale.setScalar(scale*(sky?1.55:1));
        g.rotation.y=e.face;
        const wobble=Math.sin(t*8+k), hit=(e.hit||0)*1.65;
        body.position.y=flying?.82+.11*wobble:Math.abs(wobble)*.08;
        body.rotation.z=e.freeze?.32:wobble*.07;
        body.rotation.x=e.tell?-.32:0;
        body.scale.set(1+hit,1-hit+(e.tell?.14:0),1+hit);
        if(k===HELI||k===MOUSE||k===UFO)detail.rotation.y=t*(k===HELI?16:4);
        else detail.position.y=wobble*.12;
      }
    }
    if(!sky)for(const c of f.camps)if(!c.cold)show(c);
    if(f.big)show(f.big);
    for(const [id,g] of live)if(!shown.has(id)){root.remove(g);live.delete(id);}
  }
  return {reset,draw,count:()=>live.size};
}

// 画面に枠を増やさず、手掛かりは地面に付ける。上端には取得済みの効果だけ。
export function fieldHints(g,screen,ring,S) {
  const tau=2*Math.PI;
  let current,chosen,rewards,bosses=[];
  const text=(x,y,msg,ink,size=12)=>{
    g.font='900 '+size+'px sans-serif';g.textAlign='center';g.textBaseline='middle';
    g.lineWidth=3.5;g.lineJoin='round';g.strokeStyle='#202534';g.fillStyle=ink;
    g.strokeText(msg,x,y);g.fillText(msg,x,y);
  };
  const dot=(x,y,w,h,color)=>{
    g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fill();
  };
  const star=(x,y,k,color)=>{
    g.fillStyle=color;g.beginPath();g.moveTo(x,y-k);
    for(const [a,b] of [[.24,-.2],[.8,0],[.24,.2],[0,1],[-.24,.2],[-.8,0],[-.24,-.2]])g.lineTo(x+k*a,y+k*b);
    g.fill();
  };
  return (sim,dt)=>{
    const {s,home}=sim,{farm:f,run:r,t}=s,sky=S.view==='kami', W=g.canvas.width,H=g.canvas.height;
    if(current!==sim){current=sim;chosen=rewards=null;bosses=S.map.nodes.filter(n=>n.kind==='boss');}
    const boxes=S.markBoxes.slice();
    const quiet=S.battleFocus||0;
    const warning=!!s.trip.warning;
    g.save();
    const close=(p,radius)=>Math.abs(p.x-r.heroX)<radius&&Math.abs(p.y-r.heroY)<radius;
    const onScreen=(x,y)=>x>-25&&x<W+25&&y>42&&y<H;
    const [cx,cy]=screen(home.x,home.y);
    if(!sky&&onScreen(cx,cy)){
      for(let i=0;i<2;i++){
        const [,y]=screen(home.x,home.y+1), k=y-cy;
        const p=(t*.55+i*.5)%1;
        const x=cx+(i?.6:-.8)*k*1.3;
        dot(x+Math.sin(p*5)*5,cy-4.42*k-p*25,4+7*p,4+6*p,'rgba(255,249,219,'+(.64-.64*p)+')');
      }
      if(s.trip.ranks.some((_,i)=>sim.economy.price(i)<=r.coins)){
        const [x,y]=screen(home.x,home.y+.53);
        dot(x,y,29,11,'#ffe04d42');star(x+12,y-5,5+Math.sin(t*5)*2,'#fff99c');
      }
    }
    if(!sky&&quiet<1)for(const [i,b] of bosses.entries()){
      if(!close(b,12)||sim.trip.cleared(i))continue;
      for(let j=0;j<7;j++){
        const p=(t*.45+j*.38)%1, a=j*2.4;
        const [x,y]=screen(b.x+Math.cos(a)*b.rad*.84,b.y+Math.sin(a)*b.rad*.84);
        const v=y+(b.biome==='ice'?p-1:-p)*27;
        g.globalAlpha=Math.sin(p*Math.PI)*.9*(1-quiet);
        if(b.biome==='ruins'||b.biome==='lava')star(x,v,5,b.biome==='ruins'?'#fbceff':'#ffb92e');
        else dot(x+Math.sin(t+a)*4,v,b.biome==='ice'?2:4,2,b.biome==='ice'?'#ffffff':'#c7ff74');
      }
      g.globalAlpha=1;
    }
    if(!sky&&quiet<1)for(const v of sim.veins){
      if(!close(v,10)||(v.res<2&&!r.stock[v.node]))continue;
      const k=Math.sin(t*3+v.x*2+v.y);
      if(k<.67)continue;
      const [x,y]=screen(v.x,v.y);
      g.globalAlpha=1-quiet;
      star(x+4,y-(v.res===0?38:21),k*(v.res>=2?9:4),v.res===3?'#93ffff':v.res===2?'#ffe137':'#fffbe2');
    }
    g.globalAlpha=1;
    let nearest,shortest=14;
    const hero={x:r.heroX,y:r.heroY};
    chosen=sky||warning||quiet>0?null:nearestCamp(f.camps,hero,chosen,t);
    if(sky&&f.engaged){
      const [x,y]=screen(r.heroX,r.heroY);
      for(const side of [-1,1])star(x+side*12,y-5,5,'#ffbc31');
    }
    const tell=e=>{
      if(!e.tell)return;
      const w=e.tell;
      ring(w.x,w.y,w.r,'#b12132');g.fillStyle='#ff443d36';g.fill();
      ring(w.x,w.y,w.r*.88,'#ffcb69',1-w.left/(e.style?.9:sim.farm.tellTime));
    };
    const camp=c=>{
      const k=c.kind,big=k>=REX,spec=k>=RED,rest=c.back>t, def=WILD[k];
      if(sky&&!spec)return;
      const d=Math.hypot(c.x-hero.x,c.y-hero.y);
      if(!sky&&!rest&&d<shortest){nearest=c;shortest=d;}
      if(!sky&&d>15)return;
      let [x,y]=screen(c.x,c.y);
      const color=def[4]||'#ffde85';
      if(sky){
        if(!big){
          const spot=campSpot(x,y,11,boxes,W,H,true);
          if(!spot)return;
          if(x!==spot[0]||y!==spot[1]){
            g.beginPath();g.moveTo(x,y);g.lineTo(...spot);g.strokeStyle='#292639a0';g.lineWidth=1.5;g.stroke();
            [x,y]=spot;
          }
          if(!rest&&c.cycle>1&&t-c.born<1.4)star(x,y,17,'#fffac9');
          dot(x,y,11,11,'#252334da');dot(x,y,9,9,rest?'#5e6678':color);
          if(rest)text(x,y+1,String(Math.ceil(c.back-t)),'#fff',11);
          else {
            g.font='900 14px sans-serif';g.fillStyle='#262033';g.textAlign='center';g.textBaseline='middle';g.fillText(def[3],x,y+.5);
          }
          return;
        }
      } else if(onScreen(x,y)){
        g.globalAlpha=1-.79*quiet;
        for(let i=0;i<7;i++){
          const a=i*tau/7;
          const [u,v]=screen(c.x+1.25*Math.sin(a),c.y+1.25*Math.cos(a));
          dot(u,v,5,2.5,'#6345225c');dot(u,v-1,4,2,rest?'#ab8553':color);
        }
        if(t-c.born<1&&c.cycle>1)ring(c.x,c.y,(t-c.born)*2,color);
        g.globalAlpha=1;
        if(spec&&!rest){
          g.globalAlpha=(.46+.14*Math.sin(t*4))*(1-.78*quiet);
          ring(c.x,c.y,1.34,color);g.globalAlpha=1;
          if(!big&&!warning){
            // 巣を囲う七つの石に印を添える。近づいた1か所だけ意味を開く。
            const full=chosen===c, w=full?13+6*def[2].length:10;
            const spot=campSpot(x,y,w,boxes,W,H);
            if(spot){
              const [u,v]=spot;
              g.save();g.globalAlpha=1-.43*quiet;
              g.beginPath();g.roundRect(u-w,v-10,w*2,20,10);g.fillStyle='#172338e8';g.fill();
              g.lineWidth=1.3;g.strokeStyle=color;g.stroke();
              text(u,v+.5,full?def[3]+' '+def[2]:def[3],color,full?12:13);
              g.restore();
            }
          }
        }
      }
      if(rest)return;
      if(big){
        const e=c.toys[0], [u,v]=screen(e.x,e.y);
        const ratio=c.cars?e.hp/(e.max/c.cars*(k===TRAIN?3:1)):c.toys.reduce((sum,q)=>sum+q.hp,0)/(e.max*(k===TRAIN?3:1));
        const ax=Math.max(52,Math.min(W-52,u)),ay=v-(sky?28:88);
        dot(ax,ay,46,11,'#252130c9');
        text(ax,ay,def[3]+' '+['ダイナソー','貨物列車','UFO'][k-REX]+' '+Math.max(0,Math.ceil(c.end-t)),color,11);
        g.fillStyle='#352424';g.fillRect(ax-30,ay+10,60,5);
        g.fillStyle=color;g.fillRect(ax-29,ay+11,58*Math.min(1,ratio),3);
      }
      for(const e of c.toys){
        if(e.scout===false&&!e.fleeing&&e.hp===e.max)continue;
        const [u,v]=screen(e.x,e.y);
        if(!onScreen(u,v))continue;
        tell(e);
        if(sky)continue;
        dot(u,v+2,k===REX?28:13,k===REX?9:4,'#36263536');
        if(e.cross>t)text(u,v-52,'✦','#ffdc48',18);
        if(k===CRAB||e.weak||e.freeze){
          const [a,b]=k===CRAB?screen(e.x-Math.sin(e.face)*.75,e.y-Math.cos(e.face)*.75):[u+12,v-24];
          star(a,b,7,'#fff291');
        }
        if(e.hp<e.max&&(!big||k===TRAIN)){
          const y=v-(k===HELI?62:43);
          g.fillStyle='#342835';g.fillRect(u-14,y,28,5);g.fillStyle='#ffdd5c';g.fillRect(u-13,y+1,26*e.hp/e.max,3);
        }
      }
    };
    for(const c of f.camps)camp(c);
    if(f.big)camp(f.big);
    if(!sky){
      for(const e of s.enemies)if(!e.cap&&e.kind!==2&&close(e,10)){
        const [u,v]=screen(e.x,e.y);dot(u+2,v+1,10,3,'#42231238');
      }
      for(const e of s.enemies)if(e.tell)tell(e);
      // 巣が見えない間は一番近い場所へ短い足跡。危険な時は帰路を優先。
      const danger=r.alert===2&&r.sector===1;
      const incoming=sim.raids.warning();
      if(incoming&&s.wave&&!danger&&!warning&&!r.request){
        // 画面外の進路へだけ、従来の足跡の代わりに道と同じ色の山形を置く。
        const [a,b]=screen(r.heroX,r.heroY,.55);
        let prev=null;
        for(let i=0;i<4;i++)if(incoming&(1<<i)){
          const [x,y]=screen(...sim.at(sim.enemyRoad+i,12));
          if(x>18&&x<W-18&&y>90&&y<H-210)continue;
          const angle=Math.atan2(y-b,x-a);
          const distance=prev!==null&&Math.cos(prev-angle)>.91?85:58;
          prev=angle;
          g.save();g.translate(a,b);g.rotate(angle);g.translate(distance,0);
          g.lineCap='round';g.lineJoin='round';g.beginPath();
          g.moveTo(-3,-7);g.lineTo(4,0);g.lineTo(-3,7);
          g.lineWidth=7;g.strokeStyle='#432b24da';g.stroke();
          g.lineWidth=3.5;g.strokeStyle='#ffb348';g.stroke();g.restore();
        }
      }
      if((!incoming&&!quiet&&nearest&&shortest>3.8&&(!sim.first||s.wave)||danger)&&!s.trip.warning){
        const goal=danger?home:nearest;
        const d=Math.hypot(goal.x-r.heroX,goal.y-r.heroY)||1;
        for(let i=0;i<4;i++){
          const q=1.2+i*.58;
          const [x,y]=screen(r.heroX+(goal.x-r.heroX)*q/d,r.heroY+(goal.y-r.heroY)*q/d);
          const ink=danger?'#ff8750':'#ffe28a';
          dot(x,y,5,4,'#5035157a');dot(x,y-1,4,3,ink);
          if(i===3)text(x,y-2,danger?'!':WILD[goal.kind][3]||'◆',ink,14);
        }
      }
      for(const t of s.turrets)if(t.keep){
        const [x,y]=screen(t.x,t.y);text(x+12,y-22,'♦','#a3faff',11);
      }
      rewards??=coinFx(g,screen,dot,text);
      rewards(s,dt,onScreen,boxes);
    }else rewards=null;
    g.restore();
  };
}
