// 0 は旧コレクションのブリキ王。移動や抽選順には依存させない。
export const royals=[
 ['ruins','ブリキ王','盾の突進は横へ。後ろからゼンマイを狙い、ハンマーの十字を斜めに抜ける。','★'],
 ['ice','テディクイーン','着地で近くの兵まで凍る。氷の列は前後に抜けよう。','❄','北の国から来た。冷凍庫の二段目に実家がある。'],
 ['jungle','ブロックザウルス','頭を下げたら横へ。尻尾を振り回すときは鼻先が安全。','◆','対象年齢は6歳以上。お父さんが組み立てに失敗した。'],
 ['lava','レールタイタン','単線は線路の横へ。複線は真ん中に逃げ道がある。','▤','決められた道しか進めない。将来について悩んでいる。']
];
export const royalId=biome=>Math.max(0,royals.findIndex(v=>v[0]===biome));
// 予告を出した時点で形状を確定。途中で怒っても安全地帯は変えない。
export function zones(w){
  const {x,y,r,form=0}=w, id=form%4,rage=form>=4;
  if(w.move){
    const {move,from,to,ang}=w,dx=Math.sin(ang),dy=Math.cos(ang),out=[];
    const place=(p,n,side=0,size=r)=>out.push({x:p.x+n*dx+side*dy,y:p.y+n*dy-side*dx,r:size});
    if(move===1||move===3||move===4){
      const n=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.y-from.y)/.72));
      for(let i=0;i<=n;i++)out.push({x:from.x+(to.x-from.x)*i/n,y:from.y+(to.y-from.y)*i/n,r});
      if(move===1||rage)place(to,.31,0,r*1.32);
    }else if(move===2){
      place(to,0);
      for(const side of [-1,1])place(to,0,side*r*1.27,r*(rage?.78:.57));
    }else if(move===5){
      place(w,0);
      for(const i of [-1,1])for(let n=1;n<=(rage?3:2);n++){
        place(w,i*n*1.49,0,r*.55);place(w,0,i*n*1.49,r*.55);
      }
    }else if(move===6){
      for(let i=-3;i<=3;i++)place(w,0,i*1.39,i?r*.72:r);
      if(rage)for(const side of [-1,1])place(w,1.54,side*2.6,r*.74);
    }else if(move===7){
      // 尻尾は背後を一周。鼻先にだけ切れ目を残す。
      place(to,0,0,r*.78);
      const n=rage?6:5;
      for(let i=-n;i<=n;i++){const u=Math.PI+i*.3927;place(to,2.13*Math.cos(u),2.13*Math.sin(u));}
    }else if(move===8){
      for(const side of [-1,1])for(let j=-4;j<=4;j++)place(w,j*.92,side*1.85);
    }
    return out;
  }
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
