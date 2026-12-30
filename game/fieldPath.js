// 島の歩ける場所だけを結ぶ。経路の逆引き表は防衛線ごとに一度作って共有する。
// 動く目標には見通せる間だけ寄り道し、見失うと必ず帰路に戻る。
export function fieldPath(map,home){
  const {W,H}=map,land=Uint8Array.from(map.tile,Boolean);
  const key=(x,y)=>Math.round(y)*W+Math.round(x);
  const cell=k=>({x:k%W,y:Math.floor(k/W)});
  for(const b of map.blocks){
    const r=b.r+.4;
    for(let y=Math.max(0,Math.ceil(b.y-r));y<=Math.min(H-1,b.y+r);y++)
      for(let x=Math.max(0,Math.ceil(b.x-r));x<=Math.min(W-1,b.x+r);x++)
        if((x-b.x)**2+(y-b.y)**2<r*r)land[y*W+x]=0;
  }
  function open(x,y){
    return x>=0&&x<W-.5&&y>=0&&y<H-.5&&!!land[key(x,y)];
  }
  function nearest(x,y,min=0){
    let best,score=Infinity;
    for(let r=0;r<=Math.max(W,H)&&r<Math.sqrt(score)+1;r++){
      for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
        if(Math.abs(i)!==r&&Math.abs(j)!==r)continue;
        const u=Math.round(x)+i,v=Math.round(y)+j,k=v*W+u;
        if(!open(u,v)||dirs[0]&&!dirs[0][k])continue;
        if(min&&(u-home.x)**2+(v-home.y)**2<min*min)continue;
        const d=(x-u)**2+(y-v)**2;
        if(d<score){score=d;best={x:u,y:v};}
      }
    }
    return best;
  }
  const todo=new Int32Array(W*H),dirs=[];
  const offsets=[1,-1,W,-W,W+1,-W-1,W-1,-W+1];
  function flow(goal){
    const way=new Int32Array(W*H);
    const start=key(goal.x,goal.y);
    let head=0,tail=1;
    way[start]=start+1;todo[0]=start;
    while(head<tail){
      const k=todo[head++],x=k%W;
      for(const delta of offsets){
        const j=k+delta;
        if(!land[j]||way[j]||Math.abs(j%W-x)>1)continue;
        // 不通の角を斜めに抜けない。
        if(Math.abs(delta)>1&&Math.abs(delta)!==W){
          const a=j%W-x;
          if(!land[k+a]||!land[j-a])continue;
        }
        way[j]=k+1;todo[tail++]=j;
      }
    }
    return way;
  }
  dirs[0]=flow(nearest(home.x,home.y+2));
  function goal(e,gate,index){
    const k=key(e.x,e.y);
    let flowTo=dirs[0];
    if(gate){
      if(index===5&&dirs.factory!==key(gate.x,gate.y)){
        dirs.factory=key(gate.x,gate.y);dirs[index]=null;
      }
      const way=dirs[index]??=flow(nearest(gate.x,gate.y));
      if(way[k]&&way[k]!==k+1)flowTo=way;
      else e.gate=null;
    }
    const next=flowTo[k]-1;
    if(next<0)return nearest(e.x,e.y);
    return cell(next);
  }
  // ばね・磁力・体当たり。押し戻された先から改めて防衛線を目指す。
  function move(e,dx,dy,amount){
    const d=Math.hypot(dx,dy);
    if(!d)return false;
    const steps=Math.ceil(amount/.23),factor=amount/d/steps;
    for(let i=0;i<steps;i++){
      const x=e.x+dx*factor,y=e.y+dy*factor;
      if(!open(x,y)||!dirs[0][key(x,y)]||!open(x,e.y)||!open(e.x,y))return false;
      e.x=x;e.y=y;
    }
    return true;
  }
  return {move,nearest,goal,open};
}
