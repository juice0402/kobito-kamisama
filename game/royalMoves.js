import {royalPath} from './royalPath.js';
// 色のついた地域全体で戦う。p は所属を表す固定値、接触・照準・罠は実際の足元で判定。
import {royalId,zones} from './royals.js';
const {min,max,sin,cos,hypot,atan2,PI}=Math;
const clamp=x=>min(1,max(0,x));
const face=(a,b)=>atan2(b.x-a.x,b.y-a.y);
const gap=(a,b)=>hypot(a.x-b.x,a.y-b.y);
const along=(p,d,n)=>({x:p.x+sin(d)*n,y:p.y+cos(d)*n});
export const flight=w=>w?.move?clamp(1-w.left/[0,.78,.94,.91,1.13,.58,.72,.81,.83][w.move]):0;
export function glide(e,w){
  const u=flight(w);
  const k=w.move===2?u*u*(3-2*u):u;
  e.x=w.from.x+(w.to.x-w.from.x)*k;
  e.y=w.from.y+(w.to.y-w.from.y)*k;
}
export function arenaMoves(sim,map,T){
  const {s}=sim,a=s.trip;
  let terrain,revision=-1,trail;
  const patrol=()=>trail??=royalPath({...map,blocks:sim.life.initial});
  function nav(){
    if(revision!==sim.life.revision){
      revision=sim.life.revision;
      terrain=revision?royalPath({...map,blocks:sim.life.blocks}):patrol();
    }
    return terrain;
  }
  const legal=(i,p)=>sim.posts.roam.allowed(i,p)&&nav().free(p);
  function land(e,target=sim.home){
    e.duel={face:face(e,target),turn:0,pace:0,until:0};
    a.cooldown=.68;
    return e;
  }
  // 水面や林を挟んだ時は歩ける足場を探索。目標が同じなら道筋を使い回す。
  function chase(e,p,dt,i){
    const m=e.duel,path=nav(),goal=path.stand(p);
    if(!goal)return;
    const k=path.key(goal);
    if(!m.path||m.dest!==k||m.path.length===0){
      m.path=path.plan(e,goal);m.dest=k;
    }
    const q=m.path[0];
    if(!q)return;
    const speed=(e.slow>0?1.93:3.48),d=gap(e,q),turn=face(e,q);
    const step=along(e,turn,min(d,dt*speed));
    if(!legal(i,step)){m.path=null;return;}
    e.x=step.x;e.y=step.y;m.face=turn;m.pace=speed;
    if(d<=dt*speed+.001)m.path.shift();
  }
  // 追う・回り込む・再び距離を取る。反撃時間の最初はその場に膝をつく。
  function follow(e,p,dt){
    const m=e.duel,i=e.r-sim.enemyRoad,j=royalId(sim.regions[i]);
    const box=map.nodes[i+1],d=gap(e,p),aim=face(e,p);
    m.pace=0;
    if(a.opening>1.54||e.freeze>0)return;
    if(d>5.35||d>2.25&&!nav().clear(e,p)){
      chase(e,p,dt,i);return;
    }
    m.path=null;
    const side=m.turn%2?1:-1;
    let yaw=aim, speed=[1.23,1.35,1.91,1.58][j];
    if(j===0)yaw+=side*(d<2.2?1.76:.27);
    if(j===1)yaw+=side*(d<3.2?2.18:d<5?1.23:.56);
    if(j===2)yaw+=side*(d<1.74?2.21:.21);
    if(j===3)yaw=Math.round((aim+(d<2.6?side*PI*.5:0))/(PI/4))*PI/4;
    if(e.hp<=e.max*T.bossRage)speed*=1.17;
    speed*=e.slow>0?.53:1;
    if(a.cooldown<.46)speed*=.66;
    for(const turn of [yaw,yaw+side*.75,yaw-side*.75,yaw+side*1.58,yaw-side*1.58,face(e,box)]){
      const q=along(e,turn,dt*speed);
      if(!legal(i,q))continue;
      e.x=q.x;e.y=q.y;m.pace=speed;
      m.face=j===3?turn:aim;
      return;
    }
  }
  function draw(e,p,w){
    const i=e.r-sim.enemyRoad,m=e.duel;
    const j=w.form%4,rage=w.form>=4,side=m.turn%2?1:-1;
    const move=1+j+4*(m.turn++%2);
    const from={x:e.x,y:e.y};
    // 初めの一発は足元、二手目は持ち味。暴走中も予告後は追尾しない。
    let ang=face(e,p);
    if(gap(e,p)<.12)ang=face(e,sim.home);
    if(move===4)ang=Math.round(ang/(PI/8))*PI/8;
    const reach=[0,3.45,4.6,5.05,6.21,1.3,1.9,1.12,2.34][move];
    const aim=move===6||move===8?ang+side*PI/2:ang;
    const length=move===3||move===4||move===6||move===8?reach:min(reach,max(.84,gap(e,p)-[0,.81,0,0,0,1.4,0,.21,0][move]));
    let to=from;
    for(let n=1;n<=32;n++){
      const q=along(e,aim,length*n/32);
      if(!legal(i,q))break;
      to=q;
    }
    const wait=[0,1.91,2.03,2.07,2.39,1.43,1.67,1.82,2.03][move]-(rage?.14:0);
    const r=[0,1.67,2.18,1.17,1.01,1.78,1.35,1.16,.88][move]+(rage?.21:0);
    Object.assign(w,{move,from,to,ang,r,left:wait,duration:wait});
    if(move<=4||move===7){w.x=to.x;w.y=to.y;}
    m.face=ang;m.pace=0;m.path=null;
  }
  function strike(e,w){
    const areas=zones(w);
    sim.life.crash(areas,5);
    // 可動のおもちゃは陣営を区別しない。巻き込みで隊長の大技も止まる。
    for(const o of s.enemies)if(o!==e&&o.hp>0&&!o.dig&&!o.air&&areas.some(p=>gap(p,o)<=p.r)){
      o.hp-=o.cap?6:9;
      o.freeze=max(o.freeze,w.form%4===1?2.35:.89);
      if(o.cap){o.cap.active=0;o.charge=null;}
    }
    // タックルを空振りさせると盾が下がる。怒りで手数が増えるが反撃時間は短くしない。
    a.cooldown=(w.form>=4?3.0:3.72)+(w.move===4?.45:0);
    if(w.move===1||w.move===3||w.move===4){
      if(gap(w.from,w.to)<1.05){a.opening=T.openingTime;a.cooldown+=.48;}
    }
  }
  return sim.duel={patrol,nav,land,follow,draw,strike};
}
