// 道と鉱点を決めたあと、木・岩より先に東西の通り道を確保する。
// 生成は地図だけで確定。編成や途中の行き先変更で地形を作り直さない。
const len=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const point=(x,y)=>({x,y});
const round=v=>Math.round(v*10)/10;
function gap(p,a,b){
  const x=b.x-a.x,y=b.y-a.y;
  const t=Math.min(1,Math.max(0,((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1)));
  return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y);
}
function best(list,score){
  let win,low=Infinity;
  for(const p of list){
    const n=score(p);
    if(n<low){win=p;low=n;}
  }
  return win;
}
const road=(m,i)=>m.roads[i].pts.map(([x,y])=>point(x,y));

// 北から来る隊も入口は城の南。広場を出る最短位置と曲がり角での迎撃を両立する。
function exitOf(m,lane,mouse,lead,ok){
  const side=lane%2?1:-1, aim=point(m.cx+4.4*side,lane<2?40.4:round(m.spawn.y+.3));
  const incoming=road(m,lane).filter(p=>len(p,m.nodes[0])>4).slice(0,6);
  const options=[aim];
  for(const x of [4.4,4.8,4.1,5.1,3.6,5.5])for(let y=lane<2?37.5:41;y<=44.5;y+=.5)
    options.push(point(round(m.cx+x*side),y));
  return best(options,p=>{
    if(!ok(p)||len(p,mouse)>3.14||len(p,lead)>3.28||gap(m.blocks[0],m.spawn,p)<2.83)return Infinity;
    const d=Math.min(...incoming.map(q=>len(p,q)));
    return len(aim,p)+Math.max(0,d-3.28)*3+Math.max(0,len(p,mouse)-2.36)*3;
  });
}

export function firstPaths(m,tile){
  if(m.W!==48||m.H!==80)return [];
  const cell=p=>m.tile[Math.round(p.y)*m.W+Math.round(p.x)];
  const ok=p=>cell(p)===tile.land||cell(p)===tile.road;
  function sidePath(lane){
    const index=lane%2,south=lane>=2;
    const side=index?1:-1,X=x=>m.cx+x*side;
    const node=m.nodes[5+index],mines=m.props.filter(p=>p.node===node.id);
    const green=[];
    for(let x=4.5;x<16;x++)for(let y=31;y<=49;y++){
      const p=point(X(x),y);
      if(cell(p)===tile.land)green.push(p);
    }
    const start=point(X(6.5),south?42:40);
    const mouse=best(green,p=>Math.abs(start.x-p.x)>.5||p.y<(south?40:39)||p.y>44?Infinity:
      len(p,start)+Math.abs(p.y-42)*.1);
    if(!mouse)return;
    const lead=point(X(4.65),Math.max(40.8,Math.min(43.6,mouse.y-.13)));
    if(!ok(lead))lead.y=42;
    if(len(mouse,lead)>2.39){
      lead.x=X(4.8);
      lead.y=Math.max(40.55,mouse.y);
    }
    const pig=best(green,p=>len(p,mouse)<5||len(p,mouse)>6.52||(p.x-m.cx)*side<9.5||
      len(node,p)<4.3?Infinity:len(p,point(X(11.5),south?42:40))+.28*len(p,node)+.18*Math.abs(mouse.y-p.y));
    if(!pig)return;
    const piglet=point(pig.x-side*1.4,pig.y);
    const second=point(round(pig.x-side*1.6),pig.y+.2);
    const vein=best(mines,v=>len(v,pig)+.18*(v.x-m.cx)*side);
    // 手前の鉱点へ。荷物を拾える産地の半径にも入る場所を選ぶ。
    const trap=point(round(pig.x+.8*side),round(pig.y+(vein.y<pig.y?-.6:.6)));
    if(!ok(trap)){trap.x=pig.x;trap.y=pig.y;}
    const d=len(trap,vein);
    const entry=point(vein.x+1.14*(trap.x-vein.x)/d,vein.y+1.14*(trap.y-vein.y)/d);
    const path={index,side,mouse,lead,pig,piglet,second,trap,entry,vein};
    const gate=exitOf(m,lane,mouse,lead,ok);
    if(!gate)return;
    const intercept=road(m,lane)[11];
    const aim=point(X(9.5),south?46:34);
    const crab=best(green,p=>len(p,pig)<5||len(p,mouse)<5||len(p,node)<4.2?Infinity:
      len(p,aim)+.35*len(p,intercept)+.25*len(p,entry));
    if(!crab)return;
    const back=point(X(1.6),44);
    const pathHome=south?[intercept,back]:[intercept,point(X(5.5),39),back];
    const walk=[m.spawn,gate,mouse,second,trap,entry,trap,crab,...pathHome];
    return {...path,gate,crab,intercept,back,walk,lane};
  }
  return [0,1,2,3].map(sidePath);
}

export function reserved(paths,x,y,r){
  if(!paths.length||y<21||y>58)return false;
  const p=point(x,y);
  for(const path of paths){
    if(!path||(path.mouse.x-x)*path.side>7)continue;
    const {walk,mouse,pig,crab}=path;
    if(len(p,mouse)<r+2.7||len(p,pig)<r+2.7||len(p,crab)<r+2.25)return true;
    for(let i=1;i<walk.length;i++)if(gap(p,walk[i-1],walk[i])<r+.96)return true;
    if(gap(p,path.trap,path.gate)<r+.93)return true;
  }
  return false;
}
