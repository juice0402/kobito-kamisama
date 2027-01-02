// 等速のひとり練習専用。相棒は初期の連射砲・大砲とビーバー・カメ。
// 通常の移動・衝突・装備・買い物を使い、資源、コイン、ダメージを直接書き換えない。
import {walkable} from './mapgen.js';
import {defaultBuild} from './data/builds.js';
import {distance} from './economy.js';

export const trainingKit=build=>({...defaultBuild(),hand:build.hand,god:build.god,bless:build.bless});

function navigation(map,life){
  const {W,H}=map,n=W*H,free=new Uint8Array(n),q=new Int32Array(n),back=new Int32Array(n);
  let revision;
  function refresh(){
    revision=life.revision;
    for(let i=0;i<n;i++)free[i]=+walkable(map,i%W,i/W|0);
    for(const b of life.blocks){
      const r=b.r+.52;
      for(let y=Math.max(0,Math.floor(b.y-r));y<=Math.min(H-1,b.y+r);y++)
        for(let x=Math.max(0,Math.floor(b.x-r));x<=Math.min(W-1,b.x+r);x++)
          if((x-b.x)**2+(y-b.y)**2<r*r)free[y*W+x]=0;
    }
  }
  refresh();
  return (p,target,reach)=>{
    if(revision!==life.revision)refresh();
    const start=Math.round(p.x)+Math.round(p.y)*W;
    back.fill(-1);back[start]=start;q[0]=start;
    let end=1;
    const visit=(k,i)=>{if(free[k]&&back[k]===-1){back[k]=i;q[end++]=k;}};
    for(let j=0;j<end;j++){
      let i=q[j];
      const x=i%W,y=i/W|0;
      if((x-target.x)**2+(y-target.y)**2<reach*reach){
        const path=[];
        while(i!==start){path.push({x:i%W,y:i/W|0});i=back[i];}
        return path;
      }
      if(x)visit(i-1,i);
      if(x+1<W)visit(i+1,i);
      visit(i-W,i);visit(i+W,i);
    }
  };
}

export function practicePilot(sim,map,k){
  const {s,arsenal:B,trip:A}=sim,plan=navigation(map,sim.life);
  const still={x:0,y:0},dir={x:0,y:0};
  function* wait(n){
    const until=s.t+n;
    do{yield still;}while(s.t<until);
  }
  function* walk(target,reach=.84){
    const steps=plan(k,target,reach);
    if(!steps){yield still;return false;}
    while(steps.length){
      const p=steps.pop(),limit=s.t+2;
      while(distance(k,p)>.19){
        if(s.t>limit)return false;
        dir.x=p.x-k.x;dir.y=p.y-k.y;
        yield dir;
      }
    }
    yield still;
    return true;
  }
  function* equip(){
    yield* walk(map.spawn,1.2);
    for(const slot of [0,5,3,2,1,4]){
      while(A.grow(slot))yield* wait(.38);
      if(s.trip.ranks[slot]<4)break;
    }
  }
  function* farm(c){
    if(!(yield* walk(c,1)))return;
    B.drop(k.x,k.y,0);
    if(!s.run.trapCd[1])B.trap(1,k.x,k.y);
    yield* wait(6);
  }
  function* work(){
    const camps=s.farm.camps;
    yield* farm(camps[0]);
    yield* farm(camps[1]);
    // 基本資源は2種類（つみき・ネジ）：近い産地 → もう片方 の順に掘る。
    const near=(a,b)=>distance(k,a)-distance(k,b);
    const basic=sim.veins.filter(v=>v.res<2).sort(near);
    let first=true;
    for(const node of [...new Set(basic.map(v=>v.node))]){
      const v=basic.find(o=>o.node===node);
      if(!(yield* walk(v,1.34))||!sim.vein(k.x,k.y))continue;
      B.drop(k.x,k.y,0);
      yield* wait(first?22:14);first=false;
    }
    yield* equip();
    for(const n of [9,13]){
      const [x,y]=sim.at(sim.enemyRoad+s.first.lane,n);
      if(yield* walk({x,y}))B.drop(k.x,k.y,0);
    }
    yield* farm(camps[0]);yield* equip();
    // 貴重資源（歯車・ビー玉）は手で掘るだけ：ボスへ向かう とちゅうで、そのボスと同じがわ（上か下）の産地へ より道する。
    function* dig(post){
      const v=sim.veins.filter(o=>o.res>1).sort((a,b)=>distance(post,a)-distance(post,b))[0];
      if(v&&(yield* walk(v,1.34))&&sim.vein(k.x,k.y))yield* wait(8);
    }
    let turn=0;
    while(s.cores<4){
      const i=s.trip.route[s.cores],post=sim.posts.posts[i];
      yield* dig(post);
      yield* walk(post,1.4);
      while(!A.cleared(i)){
        const boss=s.enemies.find(e=>e.kind===2);
        const target=boss||sim.posts.look(i);
        if(!boss){
          yield* walk(target,2.6);
          yield* wait(.3);continue;
        }
        // 照準が出たら回り込み、空いた足元へ砲を補充。罠は敵の近くに戻す。
        const angle=++turn*2.4,radius=s.trip.warning?3.5:2.4;
        const p={x:target.x+Math.cos(angle)*radius,y:target.y+Math.sin(angle)*radius};
        yield* walk(p,1.1);
        if(A.cleared(i))break;
        if(B.units().filter(t=>distance(t,boss)<5).length<B.limit())B.drop(k.x,k.y,0);
        if(!s.run.trapCd[1]){
          yield* walk({x:boss.x,y:boss.y},1.35);
          B.trap(1,k.x,k.y);
        }
        yield* wait(.45);
      }
      if(s.cores<4)yield* equip();
    }
  }
  const actions=work();
  return dt=>{
    const {x,y}=actions.next().value||still;
    k.step(dt,x,y,Math.min(A.speed(),Math.hypot(x,y)/Math.max(dt,.001)),sim.life.blocks);
  };
}
