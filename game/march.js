// 地上の通常兵だけに隊列と、一回限りの寄り道を割り当てる。
// p は常に工房へ減る。横取り、追跡や修理で足が止まり続けることはない。
import {distance} from './economy.js';
import {walkable} from './mapgen.js';
export function march(sim,map,T) {
  const {s}=sim;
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
  function step(e,speed,dt,{kx,ky}){
    if(!e.style){e.p-=speed*dt;[e.x,e.y]=sim.at(e.r,e.p);return;}
    const [x,y]=sim.at(e.r,e.p),[u,v]=sim.at(e.r,e.p-1);
    // 角を挟んだ前後の接線で列を回す。進み具合 p は全員同じ物差し。
    const [ax,ay]=sim.at(e.r,e.p+.75);
    const d=Math.hypot(u-ax,v-ay)||1, nx=-(v-ay)/d, ny=(u-ax)/d;
    // 3列を保ちながら、一体ずつ少しだけ草側や道の中央に寄る。
    let offset=e.file*.68+.145*Math.sin(e.id*2.4+e.p*.56),gap=5,friend;
    for(const o of s.enemies){
      if(o===e||o.r!==e.r||o.hp<=0)continue;
      if(o.file===e.file&&o.p>0&&o.p<e.p)gap=Math.min(gap,e.p-o.p);
      if(e.style==='medic'&&!e.used&&!o.cap&&o.kind!==2&&o.hp<o.max&&distance(o,e)<3)friend=o;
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
    if(e.style==='mole'&&!e.used&&e.p<=T.moleStart){
      // 足音、地面の罠、支援設備の振動で掘り出せる。潜るのは一度だけ。
      if(e.p<=T.moleEnd||Math.hypot(kx-e.x,ky-e.y)<T.digReach||
          s.run.stations.some(t=>distance(e,t)<T.digReach)||
          s.traps.some(t=>distance(e,t)<T.trapRadius)){
        e.dig=false;e.used=true;e.freeze=T.digRest;
        s.ev.push({k:'pulse',x:e.x,y:e.y});
      }else{
        e.dig=true;
        speed=T.molePace;
      }
    }
    if(friend){
      friend.hp=Math.min(friend.max,friend.hp+1.5);e.used=true;
      s.ev.push({k:'fix',x:friend.x,y:friend.y});
    }
    if(e.leap>0)e.leap=Math.max(0,e.leap-dt);
    if(!e.used&&!e.tell){
      if(e.style==='spring'&&s.traps.some(t=>distance(t,e)<2.25)){e.leap=.94;e.used=true;}
      if(e.style==='dog'&&Math.hypot(kx-x,ky-y)<2.7)e.tell={x:kx,y:ky,left:.9,r:1.12};
      if(e.style==='bomb'){
        const tower=s.turrets.find(t=>distance(t,e)<2.6&&!t.grace);
        if(tower)e.tell={x:tower.x,y:tower.y,left:.9,r:1.15};
      }
    }
    if(e.tell){
      const w=e.tell;
      offset=Math.max(-1.55,Math.min(1.55,(w.x-x)*nx+(w.y-y)*ny));
      speed*=1.28;
      if((w.left-=dt)<=0){
        if(e.style==='dog'&&Math.hypot(kx-w.x,ky-w.y)<w.r)sim.trip.hinder({x:kx,y:ky},1.1);
        if(e.style==='bomb')for(const t of s.turrets)if(distance(t,w)<w.r)sim.farm.stun(t,1.2);
        s.ev.push({k:'pulse',x:w.x,y:w.y});e.used=true;e.tell=null;
      }
    }
    e.p-=speed*dt;
    e.side+=Math.max(-2*dt,Math.min(2*dt,Math.min(1,dt*5)*(offset-e.side)));
    const [a,b]=sim.at(e.r,e.p), X=a+nx*e.side,Y=b+ny*e.side;
    if(walkable(map,Math.round(X),Math.round(Y))){e.x=X;e.y=Y;}
    else {e.x=a;e.y=b;}
    e.face=Math.atan2(ny,-nx);
  }
  return {assign,step};
}
