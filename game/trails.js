// 一本道は直進と45度の斜めだけでつなぐ。節点をまたぐ補間でも角を切らない。
// 始点と終点の差は整数。長い軸を u、短い軸を v として全方角で共用する。
export function trail(home,node,bend,random){
  const dx=node.x-home.x,dy=node.y-home.y;
  const vertical=Math.abs(dy)>Math.abs(dx);
  const [long,slant]=vertical?[Math.abs(dy),Math.abs(dx)]:[Math.abs(dx),Math.abs(dy)];
  const straight=long-slant;
  const pts=[[home.x,home.y]];
  let u=0,v=0;
  function line(length,diagonal){
    if(!length)return;
    // 進軍は点の数で時間が決まる。斜めの節も直線の節もほぼ同じ距離にする。
    const count=diagonal?length:Math.max(1,Math.round(length/1.36));
    for(let i=1;i<=count;i++){
      const a=u+length*i/count,b=diagonal?v+i:v;
      pts.push([home.x+Math.sign(dx)*(vertical?b:a),home.y+Math.sign(dy)*(vertical?a:b)]);
    }
    u+=length;
    if(diagonal)v+=length;
  }
  // 曲がり具合を変えても、その次の道や採取場に使う乱数の順番は同じ。
  const a=random()-.5,b=random()-.5;
  function split(n,at,margin){
    if(n<margin*2)return n;
    return Math.max(margin,Math.min(n-margin,Math.round(at)));
  }
  if(node.kind==='boss'){
    // 広場から四隅へ。中腹の曲がり角は二つの長い直線の間で前後する。
    const first=split(slant,slant*.54+a*bend*1.6,6);
    const middle=split(straight,straight*.5+b*bend*1.6,4);
    line(first,true);
    line(middle,false);
    line(slant-first,true);
    line(straight-middle,false);
  }else{
    // 東西・南北はまっすぐ出る。産地の横ずれは道の中ほどだけで吸収。
    const start=split(straight,straight*.6+a*bend,4);
    line(start,false);
    line(slant,true);
    line(straight-start,false);
  }
  return pts;
}
