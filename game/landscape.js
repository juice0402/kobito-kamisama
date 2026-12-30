// 東西の小さな造船台。海側に本体、砂浜側に踏めるスイッチ。
// 出口、初動、産地、倒木の順を変えず、それぞれの地方の地形から位置を探す。
const {abs,hypot,round}=Math;
export function districts(m,TILE,BIOME,random){
  const {W,H,nodes,tile,biome,capes,ridges,ports,blocks}=m;
  const sites=m.mills=[],reserved=blocks.concat(ridges);
  for(const c of capes){
    const {i,sx,sy}=c,b=nodes[i+1],side=sx<0?1:-1;
    const mx=sx<0?0:W-1;
    const u=d=>mx+d*side;
    const aim=round(b.y-sy*(random()*7-2));
    let best,score=Infinity;
    for(let v=6;v<=Math.min(20,H*.235);v++){
      const y=sy<0?v:H-1-v;
      if(m.coves.some(p=>abs(p.y-y)<5&&abs(p.x-mx)<8))continue;
      for(const d of [4,3,5]){
        const x=u(d);
        if(tile[x+y*W]>TILE.land||hypot(x-b.x,y-b.y)<4)continue;
        if(ports.some(o=>hypot(o.x-x,o.y-y)<3.8||hypot(o.x-mx,o.y-y)<4.25))continue;
        const cost=abs(aim-y)+abs(4-d)+(v<7?15:0)+reserved.reduce((sum,o)=>{
          const gap=hypot(x-o.x,y-o.y)-o.r;
          return sum+(gap<1.43||hypot(mx-o.x,y-o.y)<o.r+2?1000:gap<2.6?3:0);
        },0);
        if(cost<score){best={x,y,i,side,mx,biome:b.biome};score=cost;}
      }
    }
    if(!best||score>=1000)continue;
    const {x,y}=best;
    for(let d=1;d<=6;d++)for(let j=-2;j<=2;j++){
      if(d===1&&abs(j)===2)continue;
      const k=u(d)+(y+j)*W;
      if(!tile[k]){tile[k]=TILE.land;biome[k]=BIOME[b.biome];m.outer[k]=1;}
    }
    // 本体は沖にせり出す。ペダルと橋板の上には障害物を作らない。
    blocks.push({x:mx,y,r:1.22});
    m.props=m.props.filter(o=>o.node||o.chip!=null||hypot(o.x-x,o.y-y)>2.2);
    sites.push(best);
  }
}

// 仕掛けごとに独立した再使用時刻。操作の追加はなく地上で踏んだ瞬間にだけ作動。
// 実際に効果を確定するのはパイロット。全体図は同じ地形、時計、機械の動きを再現。
export function workshopSites(sim,m,T){
  const {s}=sim;
  const sites=sim.coop.drill?[]:m.mills||[];
  const locks=[0,0,0,0],down=[false,false,false,false];
  const hit=new WeakMap();
  function tick(dt,p){
    for(const q of sites){
      const {i,x,y,biome}=q;
      const d=(p.x-x)**2+(p.y-y)**2;
      if(d>1.32**2)down[i]=false;
      if(!down[i]&&d<=1.04**2){
        down[i]=true;
        if(locks[i]<=s.t){
          locks[i]=s.t+T.millRest;
          if(biome==='ice'){
            s.run.wind=Math.max(s.run.wind,T.millTime);
            s.trip.ice=0;
          }
          s.ev.push({k:'fix',x,y});
        }
      }
      if(locks[i]-s.t<=T.millRest-T.millTime)continue;
      const near=o=>(o.x-x)**2+(o.y-y)**2<=T.millReach**2;
      if(biome==='jungle'){
        for(const t of s.turrets)if(near(t)){
          t.broken=Math.max(0,(t.broken||0)-dt*2);
          if(!t.jam&&!t.broken)t.cd=Math.max(0,(t.cd||0)-dt*.55);
        }
        continue;
      }
      if(biome==='ice')continue;
      for(const e of s.enemies){
        if(e.hp<=0||e.air||e.dig||!near(e)||hit.get(e)===locks[i])continue;
        hit.set(e,locks[i]);
        if(biome==='ruins'){
          e.freeze=Math.max(e.freeze,e.kind===2?1.9:3);
          if(e.kind===2){
            s.trip.opening=Math.max(s.trip.opening,3);
            s.trip.warning=null;
          }
        }else if(biome==='lava')e.hp-=e.kind===2?56:8;
        s.ev.push({k:'pulse',x:e.x,y:e.y});
      }
    }
  }
  return {tick,sites,locks,
    pack:()=>locks.map(t=>Math.round(10*t)),
    valid:(a,t)=>Array.isArray(a)&&a.length===4&&a.every((v,i)=>Number.isSafeInteger(v)&&
      (v===0||v>=T.millRest*10&&v<=t+10*T.millRest+1&&sites.some(q=>q.i===i))),
    load:a=>a.forEach((v,i)=>{locks[i]=v/10;})
  };
}
