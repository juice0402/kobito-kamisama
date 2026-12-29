// 同じ連撃の入金を1つにまとめる。実際の加算と音は既存のまま。
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
export function receipts(){
  let batch;
  return (events,dt,visible)=>{
    if(batch&&(batch.silent+=dt)>=.72)batch=null;
    for(const e of events){
      if(e.k!=='coin'||!visible(e))continue;
      if(!batch||batch.silent>.29)batch={n:0,x:e.x,y:e.y};
      batch.n+=e.n;
      batch.silent=0;
    }
    return batch;
  };
}

export function coinFx(g,screen,dot,text){
  const bundle=receipts();
  let last,wallet,W,H;
  return (s,dt,visible,boxes)=>{
    const c=bundle(s.ev,dt,e=>visible(...screen(e.x,e.y)));
    if(!c||s.trip.warning)return;
    if(last!==c||W!==g.canvas.width||H!==g.canvas.height){
      W=g.canvas.width;H=g.canvas.height;last=c;
      wallet=document.getElementById('wallet').getBoundingClientRect();
    }
    const [u,v]=screen(c.x,c.y);
    const x=Math.max(34,Math.min(W-34,u)),y=v-36;
    const blocked=(a,b)=>boxes.some(r=>a+27>r.l&&a-27<r.r&&b+11>r.t&&b-11<r.b);
    const stop=reduced?.matches,fly=stop?0:Math.max(0,(c.silent-.29)/.43);
    const a=x+(wallet.left+18-x)*fly*fly;
    const b=y+(wallet.top+19-y)*fly*fly-24*Math.sin(fly*Math.PI);
    if(!visible(a,b)||blocked(a,b))return;
    g.save();
    g.globalAlpha=stop?Math.min(1,(.72-c.silent)*6):1;
    const px=fly?a:a-14;
    dot(px,b,7,7,'#773b14');dot(px,b-1,6,6,'#ffbb26');dot(px-2,b-2,2,3,'#fff590');
    if(!fly)text(a+8,b,'+'+c.n,'#ffdf74',14);
    g.restore();
  };
}
