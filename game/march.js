// 地上の通常兵だけに隊列と、一回限りの寄り道を割り当てる。
// p は常に工房へ減る。横取り、追跡や修理で足が止まり続けることはない。
import {platoon} from './platoon.js';
import {walkable} from './mapgen.js';
export function march(sim,map,T) {
  const {s}=sim;
  sim.platoon=platoon(sim,T);
  function assign(e,index,area) {
    if(e.kind===2||e.cap)return;
    const k=(map.seed+s.wave*3+index)%5;
    e.file=[0,-1,1][index%3];
    e.style=e.kind===1?(k<2?'mouse':area&&k===2?'dog':'spring'):
      e.kind===3?(k<2?'bomb':'guard'):area&&k===1?'medic':'soldier';
    // 後半の先頭に時々1体。攻略中の道は変えず、外側だけの防衛をすり抜ける。
    if(area>0&&!index&&k<2)e.style='mole';
    e.side=0; // 箱の出口から少しずつ3列に開く。
  }
  function step(e,speed,dt){
    if(!e.style){e.p-=speed*dt;[e.x,e.y]=sim.at(e.r,e.p);return;}
    const [x,y]=sim.at(e.r,e.p),[u,v]=sim.at(e.r,e.p-1);
    // 角を挟んだ前後の接線で列を回す。進み具合 p は全員同じ物差し。
    const [ax,ay]=sim.at(e.r,e.p+.75);
    const d=Math.hypot(u-ax,v-ay)||1, nx=-(v-ay)/d, ny=(u-ax)/d;
    // 3列を保ちながら、一体ずつ少しだけ草側や道の中央に寄る。
    let offset=e.file*.68+.145*Math.sin(e.id*2.4+e.p*.56),gap=5;
    for(const o of s.enemies){
      if(o===e||o.r!==e.r||o.hp<=0)continue;
      if(o.file===e.file&&o.p>0&&o.p<e.p)gap=Math.min(gap,e.p-o.p);
    }
    if(gap<.84){
      speed*=.76;offset=e.file===0?(e.id%2?1:-1)*.83:offset*1.28;
    }
    if(e.style==='mouse'){
      // カーブの内側の草を通る。道が直線でも狙いは防衛線の外側。
      const [a,b]=sim.at(e.r,e.p-4);
      const turn=(a-x)*nx+(b-y)*ny;
      offset=(Math.abs(turn)<.001?(e.file||-1):Math.sign(turn))*1.48;
    }
    if(e.dig)speed=T.molePace;
    if(e.tell)offset=Math.max(-1.55,Math.min(1.55,(e.tell.x-x)*nx+(e.tell.y-y)*ny));
    e.p-=speed*dt;
    e.side+=Math.max(-2*dt,Math.min(2*dt,Math.min(1,dt*5)*(offset-e.side)));
    const [a,b]=sim.at(e.r,e.p), X=a+nx*e.side,Y=b+ny*e.side;
    if(walkable(map,Math.round(X),Math.round(Y))){e.x=X;e.y=Y;}
    else {e.x=a;e.y=b;}
    e.face=Math.atan2(ny,-nx);
  }
  return {assign,step};
}
