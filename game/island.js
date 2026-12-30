// 海を引き込んで細い足場と回り道を作る。中央の初動・産地・ボスの広場は削らない。
// 入口は各箱につながる外浜と内陸の二か所。乱数は装飾や生息地とは別。
export function island(m,random,TILE){
  const {W,H,cx,cy,tile,nodes}=m;
  const cuts=m.coves=[],ports=m.ports=[];
  if(W<48||H<80)return;
  const at=(x,y)=>Math.round(x)+Math.round(y)*W;
  const land=(x,y)=>tile[at(x,y)]===TILE.land;
  const byGate=(x,y)=>ports.some(p=>(x-p.x)**2+(y-p.y)**2<2.4**2);
  const fix=(x,y)=>!tile[at(x,y)]||byGate(x,y)||cuts.some(p=>Math.abs(x-p.x)<2.3&&Math.abs(y-p.y)<3.1);
  for(let i=0;i<4;i++){
    const [sx,sy]=nodes[1+i].dir;
    const row=Math.round(cy+sy*(.188+random()*.074)*H);
    const column=sx>0?W-1:0;
    const water=[];
    const depth=Math.round(W*(.167+random()*.084));
    const bend=random()<.5?1:-1;
    let bank=-1;
    for(let j=0;j<W/2;j++){
      const x=column-sx*j;
      if(bank<0){
        if(!land(x,row))continue;
        bank=j;
      }
      if(j-bank>=depth)break;
      const center=row+(j-bank>=8?bend:0);
      if([-3,-2,-1,0,1,2,3].some(d=>tile[at(x,center+d)]>TILE.land))break;
      const span=j-bank<3?2:1;
      water.push({x,center,span});
    }
    if(water.length<7)continue;
    const index=4+Math.floor(random()*Math.min(3,water.length-6));
    const x=water[index].x;
    for(const cell of water){
      if(Math.abs(cell.x-x)<=1)continue;
      for(let dy=-cell.span;dy<=cell.span;dy++)tile[at(cell.x,cell.center+dy)]=TILE.sea;
    }
    cuts.push({i,x,y:row,end:water.at(-1).x,side:sx});
  }
  // 浜側と草原側に、道と違う角度から出られる3×3の遊び場をとる。
  for(let i=0;i<4;i++){
    const [sx,sy]=nodes[1+i].dir;
    for(let j=0;j<2;j++){
      const x0=cx+sx*(j?.10+random()*.074:.35+random()*.043)*W;
      const y0=cy+sy*(j?.235+random()*.06:.285+random()*.05)*H;
      let best,score=Infinity;
      for(let x=Math.round(x0)-6;x<=Math.round(x0)+6;x++)for(let y=Math.round(y0)-6;y<=Math.round(y0)+6;y++){
        const d=(x-x0)**2+(y-y0)**2;
        if(x<2||x>=W-2||y<2||y>=H-2||d>=score||Math.abs(y-cy)<15||fix(x,y))continue;
        if(Math.hypot(nodes[i+1].x-x,nodes[i+1].y-y)<7.8)continue;
        if(!land(x,y)||!land(x-1,y)||!land(x+1,y)||!land(x,y-1)||!land(x,y+1))continue;
        if(!land(x-1,y-1)||!land(x+1,y-1)||!land(x-1,y+1)||!land(x+1,y+1))continue;
        best={i,slot:j+1,x,y};score=d;
      }
      if(best)ports.push(best);
    }
  }
  // 通り道の上には木も岩も残さない。巣は橋の上と扉の直上を避ける。
  m.props=m.props.filter(o=>o.node||!fix(o.x,o.y));
  m.blocks=m.blocks.filter(o=>!fix(o.x,o.y));
  for(const p of [...ports,...cuts])m.habitatBlocks.push({x:p.x,y:p.y,r:.85});
}
