// スティックの中心を原点に、同じ半径で左右に2つずつ置く。
// 下の余白が18pxしかない横長画面では、弧を左右に開いて指の幅を確保する。
export function skillArc(width,height){
  const short=height<540,r=short?Math.min(88,Math.round(height*.15)):88;
  const diameter=short?Math.max(44,Math.min(56,Math.round(height*.107))):
    Math.max(44,Math.min(78,Math.round(width*.205)));
  const side=width/2-11-diameter/2;
  const radius=short?r+diameter/2+9:Math.min(139,side/Math.sin(Math.PI/3));
  const inner=short?Math.acos((18+r-6-diameter/2)/radius):Math.PI/9;
  const outer=short?inner+2*Math.asin((diameter+7)/(2*radius)):Math.PI/3;
  const points=[-outer,-inner,inner,outer].map(a=>[radius*Math.sin(a),radius*Math.cos(a)]);
  return {radius,diameter,outer,points};
}

export function mountArc(tray){
  const layout=()=>{
    const {radius,diameter,outer,points}=skillArc(innerWidth,innerHeight);
    tray.style.setProperty('--orbit',radius+'px');
    tray.style.setProperty('--size',diameter+'px');
    tray.style.setProperty('--sweep',outer+'rad');
    for(const [i,[x,y]] of points.entries()){
      const b=tray.children[i];
      b.style.setProperty('--dx',x+'px');
      b.style.setProperty('--dy',y+'px');
    }
  };
  layout();
  window.addEventListener('resize',layout);
}
