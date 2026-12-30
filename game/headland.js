// 既存の内陸、初動、木橋を保ち、海だった外側に二方向から渡れる岬を足す。
// 箱の正面へ続く道の点番を使わず、外周の陸続きの足場だけで隣の地方へ歩ける。
export function headlands(m,TILE,BIOME,rand){
  const {W,H,nodes,tile,biome}=m;
  const capes=m.capes=[];
  if(W<48||H<80)return;
  const fill=m.outer=new Uint8Array(W*H);
  const buffs=[6,7,10,11]; // 連射・復帰・バディ・移動
  for(let i=0;i<4;i++){
    const b=nodes[i+1],[sx,sy]=b.dir;
    const across=u=>sx<0?u:W-1-u,down=v=>sy<0?v:H-1-v;
    const phase=rand()*Math.PI*2,kind=buffs.splice(Math.floor(rand()*buffs.length),1)[0];
    const cape={i,x:across(3),y:down(3),kind,biome:b.biome,sx,sy};
    capes.push(cape);
    const limit=Math.min(Math.floor(H*.21),Math.ceil(down(b.y)+6));
    for(let u=1;u<W/2;u++)for(let v=1;v<=limit;v++){
      const x=across(u),y=down(v),k=x+W*y;
      if(tile[k])continue;
      // 岬の両脇を浅くえぐる。南北の長い浜は2列以上つなぎ、折り返す所は広くする。
      const north=u<6?1:Math.round(2.1+.8*Math.sin(.51*u+phase));
      const side=v<6?1:Math.round(2.15+.83*Math.cos(.58*v+phase));
      if(v<north||u<side||u+v<=2)continue;
      tile[k]=TILE.land;fill[k]=1;
      if(u<=W*.38)biome[k]=BIOME[b.biome];
    }
  }
  // 海際の横断と、左右の岸からの回り込みに木をはみ出させない。
  const keep=o=>{
    const x=Math.min(o.x,W-1-o.x),y=Math.min(o.y,H-1-o.y);
    if(o.node||y>4.65&&(x>4.5||y>H*.2))return true;
    return nodes.slice(5).some(n=>Math.hypot(o.x-n.x,o.y-n.y)<3.2);
  };
  m.props=m.props.filter(keep);
  m.blocks=m.blocks.filter(keep);
}
