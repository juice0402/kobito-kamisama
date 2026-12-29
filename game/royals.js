// 0 は旧コレクションのブリキ王。移動や抽選順には依存させない。
export const royals=[
 ['ruins','ブリキ王','王笏の一撃。怒ると四方にも衝撃波。斜めに避けよう。','★'],
 ['ice','テディクイーン','左右に氷を打つ。上下へ抜けよう。','❄','北の国から来た。冷凍庫の二段目に実家がある。'],
 ['jungle','ブロックザウルス','大きな足で踏みつける。小指の反対側が空く。','◆','対象年齢は6歳以上。お父さんが組み立てに失敗した。'],
 ['lava','レールタイタン','縦に車両を落とす。線路の横へ逃げよう。','▤','決められた道しか進めない。将来について悩んでいる。']
];
export const royalId=biome=>Math.max(0,royals.findIndex(v=>v[0]===biome));
// 予告を出した時点で形状を確定。途中で怒っても安全地帯は変えない。
export function zones(w){
  const {x,y,r,form=0}=w, id=form%4,rage=form>=4;
  const out=[{x,y,r}];
  const add=(a,b,size)=>out.push({x:x+r*a,y:y+r*b,r:size*r});
  for(const i of [-1,1]){
    if(!id&&rage){add(i*1.55,0,.61);add(0,i*1.55,.61);}
    if(id===1)add(i*1.49,0,rage?.9:.68);
    if(id===2&&(rage||i===1))add(i*.93,-.79,.47);
    if(id===3){
      add(0,i*1.48,.84);
      if(rage)add(0,i*2.86,.78);
    }
  }
  return out;
}
