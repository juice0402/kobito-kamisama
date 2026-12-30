// 巡回・追跡・帰還で同じ足場を使う。直線で進めない時だけ、地図の8近傍を探索する。
const {hypot,abs,min,max,round}=Math;
export const gap=(a,b)=>hypot(a.x-b.x,a.y-b.y);
export const face=(a,b)=>Math.atan2(b.x-a.x,b.y-a.y);
export function royalPath(map){
  const {W,H,tile,blocks}=map;
  const length=W*H;
  const key=p=>round(p.y)*W+round(p.x);
  const point=k=>({x:k%W,y:Math.floor(k/W)});
  const local=[];
  for(const b of blocks){
    for(let y=max(0,round(b.y)-2);y<=min(H-1,round(b.y)+2);y++)
      for(let x=max(0,round(b.x)-2);x<=min(W-1,round(b.x)+2);x++)
        (local[x+y*W]??=[]).push(b);
  }
  function free(p,margin=0){
    const {x,y}=p;
    if(x<0||y<0||x>=W-.5||y>=H-.5)return false;
    const k=key(p),r=.34+margin;
    if(!tile[k]||!tile[round(x-r)+round(y)*W]||!tile[round(x+r)+round(y)*W]||
       !tile[round(x)+round(y-r)*W]||!tile[round(x)+round(y+r)*W])return false;
    const row=local[k];
    if(row)for(const b of row)if((x-b.x)**2+(y-b.y)**2<(b.r+.64+margin)**2)return false;
    return true;
  }
  function clear(start,end){
    const n=Math.max(1,Math.ceil(gap(start,end)*10));
    for(let i=1;i<=n;i++){
      if(!free({x:start.x+(end.x-start.x)*i/n,y:start.y+(end.y-start.y)*i/n},i===n?0:.052))return false;
    }
    return true;
  }
  function stand(p){
    if(free(p))return {x:p.x,y:p.y};
    let best,score=Infinity;
    for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
      const q={x:round(p.x)+i,y:round(p.y)+j},d=gap(p,q);
      if(d<score&&free(q)){score=d;best=q;}
    }
    return best;
  }
  let open,prev,queue;
  const dirs=[-1,1,-W,W,W-1,W+1,-W-1,-W+1];
  // 最初の足場、角の対角線、最後の端数も検査。届かない時は最も近い足場で止まる。
  function plan(start,end){
    if(clear(start,end))return [end];
    if(!open){
      open=Uint8Array.from(tile,(v,k)=>v&&free(point(k))?1:0);
      prev=new Int32Array(length);queue=new Int32Array(length);
    }
    let tail=0,best=null,cost=Infinity;
    prev.fill(-1);
    for(let y=round(start.y)-1;y<=round(start.y)+1;y++)for(let x=round(start.x)-1;x<=round(start.x)+1;x++){
      const k=x+y*W;
      if(!open[k]||!clear(start,{x,y}))continue;
      prev[k]=k;queue[tail++]=k;
    }
    for(let h=0;h<tail;h++){
      const k=queue[h],p=point(k),d=gap(p,end);
      if(d<cost){best=k;cost=d;}
      if(d<1.48&&clear(p,end)){best=k;break;}
      for(const step of dirs){
        const j=k+step,dx=j%W-p.x;
        if(!open[j]||prev[j]>=0||abs(dx)>1)continue;
        if(dx&&abs(step)>1&&(!open[k+dx]||!open[j-dx]))continue;
        if((local[k]||local[j])&&!clear(p,point(j)))continue;
        prev[j]=k;queue[tail++]=j;
      }
    }
    if(best===null)return [];
    const reverse=[];
    if(clear(point(best),end))reverse.push(end);
    for(let j=best;;j=prev[j]){reverse.push(point(j));if(prev[j]===j)break;}
    const out=[];
    let p=start;
    while(reverse.length){
      const index=reverse.findIndex(o=>clear(p,o));
      if(index<0)break;
      const q=reverse[index];
      if(gap(p,q)>.001)out.push(q);
      // 配列の先頭が目的地。採用した点より手前の経路だけを捨てる。
      reverse.length=index;
      p=q;
    }
    return out;
  }
  return {free,stand,plan,clear,key};
}
