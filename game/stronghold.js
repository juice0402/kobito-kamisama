// ボスは出撃順を持たない。パイロットが近づいた1か所だけ戦闘オブジェクトにする。
// 戦闘を離れた時のダメージと回復開始時刻を記録。回復のための通信は発生させない。
export function strongholds(sim,map,T){
  const {s,enemyRoad,trip:A}=sim,a=s.trip;
  const posts=sim.regions.map((_,i)=>{
    const r=enemyRoad+i,p=map.roads[r].pts.length-1-T.bossStand;
    const [x,y]=sim.at(r,p);
    return {r,p,x,y};
  });
  const boxes=map.nodes.slice(1,5);
  const damage=i=>{
    const wound=a.wounds[i];
    if(!wound)return 0;
    return Math.max(0,wound.lost-Math.max(0,s.t-wound.until)*T.bossHp[wound.stage]*T.bossRecovery);
  };
  const maxHP=()=>T.bossHp[Math.min(s.cores,3)];
  function reset(){
    a.arena=-1;a.arrival=0;
    A.clear();
  }
  function approach(x,y){
    if(sim.coop.drill||s.cores===4)return;
    const dist=o=>Math.hypot(x-o.x,y-o.y);
    const boss=s.enemies.find(e=>e.kind===2);
    if(a.arena>=0&&dist(boxes[a.arena])>T.bossLeave){
      if(boss){
        if(boss.hp<=0)return;
        const lost=Math.min(boss.max-.01,Math.round((boss.max-boss.hp)*100)/100);
        if(lost>0)a.wounds[a.arena]={lost,until:s.t+T.bossGrace,stage:s.cores};
        // 離脱は撃破ではない。古いタレット・戻り弾・仲間で画面外のボスを削れない。
        s.enemies.splice(s.enemies.indexOf(boss),1);
      }
      reset();
    }
    else if(boss)return;
    if(a.arena<0){
      const i=posts.findIndex((o,j)=>!A.cleared(j)&&dist(boxes[j])<=T.bossWake);
      if(i<0)return;
      a.arena=i;a.arrival=s.t+T.bossEntrance;
    }
    if(s.t+1e-8<a.arrival||s.enemies.length>=T.enemyMax)return;
    const i=a.arena,max=maxHP();
    const hp=Math.max(.01,Math.round((max-damage(i))*100)/100);
    s.enemies.push(sim.duel.land({...posts[i],kind:2,id:s.id++,hp,max,freeze:0}));
    a.wounds[i]=null;
  }
  function defeat(e){
    const i=e.r-enemyRoad;
    if(A.cleared(i))return;
    // 前半だけが実際の討伐順。未踏の地域を先回りして削っても次の耐久は討伐数で上がる。
    a.route.splice(s.cores,0,...a.route.splice(a.route.indexOf(i),1));
    a.wounds[i]=null;
    s.cores++;
    reset();
    sim.raids.close(i);
    s.ev.push({k:'core',r:e.r});
  }
  function snap(){
    const data=[a.arena+1,Math.round(a.arrival*10)];
    a.wounds.forEach((v,i)=>{
      if(v&&damage(i)>0)data.push(i,Math.round(v.lost*100),Math.round(v.until*10),v.stage);
    });
    return data;
  }
  function valid(data,route,cores,time,en){
    if(!Array.isArray(data)||data.length<2||data.length>18||data.length%4!==2||
       !data.every(Number.isSafeInteger))return false;
    const [slot,at]=data,used=new Set(route.slice(0,cores));
    if(slot<0||slot>4||(!slot&&at)||(slot&&!at)||at<0||at>time+Math.ceil(T.bossEntrance*10)+1||used.has(slot-1))return false;
    let count=0;
    for(let k=0;k<en.length;k+=7)if(en[k+5]===2){
      if(++count>1||en[k+1]<enemyRoad||en[k+1]>=enemyRoad+4||route.slice(0,cores).includes(en[k+1]-enemyRoad))return false;
      if(slot&&(slot-1!==en[k+1]-enemyRoad||en[k+4]!==T.bossHp[cores]||en[k+3]<=0||en[k+3]>100*en[k+4]||
          en[k+2]!==Math.round(posts[slot-1].p*10)||at>time+1))return false;
    }
    // 再戦の登場演出中は、召喚が終わるまで同じ箱の傷も保持する。
    if(slot&&count)used.add(slot-1);
    for(let j=2;j<data.length;j+=4){
      const i=data[j],lost=data[j+1],until=data[j+2],stage=data[j+3];
      if(i<0||i>3||used.has(i)||stage<0||stage>3||stage>cores||lost<=0||lost>=T.bossHp[stage]*100||
          until<0||until>time+10*T.bossGrace+1)return false;
      used.add(i);
    }
    return true;
  }
  function load(data){
    a.arena=data[0]-1;a.arrival=data[1]/10;
    a.wounds.fill(null);
    for(let j=2;j<data.length;j+=4)a.wounds[data[j]]={
      lost:data[j+1]/100,until:data[j+2]/10,stage:data[j+3]};
  }
  sim.posts={posts,damage,approach,defeat,snap,valid,load};
}
