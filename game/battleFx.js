// 一時的な予告と着弾だけを描く。両視点とも地面の座標から毎フレーム投影する。
import { terrainFx } from './supportView.js';
import { captainSignals } from './captainView.js';
export function battleFx(canvas,S,views) {
  const g=canvas.getContext('2d');
  let current, idle, bolts=0, impacts=0, flashes=[], cores=0;
  const screen=(x,y)=>{
    const [X,Z]=S.world.toWorld(x,y);
    return views.C.project({x:X,y:.06,z:Z});
  };
  const ring=(x,y,r,color,amount=1)=>{
    const [u,v]=screen(x,y),[p,q]=screen(x+r,y),[i,j]=screen(x,y+r);
    // カメラの向きは0か90度。画面上の円でなく地面の円を使う。
    g.beginPath();
    g.ellipse(u,v,Math.hypot(p-u,i-u),Math.hypot(q-v,j-v),0,-Math.PI/2,Math.PI*(2*amount-.5));
    g.lineWidth=2.5; g.strokeStyle=color; g.stroke();
  };
  function light(x,y,f) {
    const [u,v]=screen(x,y);
    g.globalAlpha=f;
    const h=Math.min(210,Math.max(42,v));
    g.beginPath(); g.moveTo(u,v-h);
    for(let i=1;i<=7;i++) g.lineTo(u+(i%2?9:-8),v-h+i*h/8);
    g.lineTo(u,v); g.lineJoin='bevel';
    for (const [width,color] of [[9,'#ffd13eab'],[4,'#fffbd8']]) {
      g.lineWidth=width;g.strokeStyle=color;g.stroke();
    }
    ring(x,y,3-2*f,'#fffadc');
  }
  return (sim,dt)=>{
    const {trip:a}=sim.s;
    if (current!==sim) { current=sim; idle=null; bolts=impacts=cores=0; flashes=[]; }
    if (a.bolt && a.bolt.id!==bolts) { bolts=a.bolt.id; flashes.push({...a.bolt,bolt:true,t:1}); }
    if (a.impact && a.impact.id!==impacts) { impacts=a.impact.id; flashes.push({...a.impact,t:1}); }
    if (sim.s.cores>cores) {
      cores=sim.s.cores;
      const node=S.map.nodes.filter(n=>n.kind==='boss')[a.route[cores-1]];
      flashes.push({x:node.x,y:node.y,core:true,t:1});
    }
    const hasCaptain=sim.s.enemies.some(e=>e.cap);
    S.labels=null;
    if (!S.playing) {
      idle=null; if(!canvas.hidden) canvas.hidden=true;
      return;
    }
    if(canvas.hidden) canvas.hidden=false;
    if(canvas.width!==innerWidth || canvas.height!==innerHeight) {
      canvas.width=innerWidth; canvas.height=innerHeight;
    }
    // 静止時に加護を毎コマ描き直さない。地上は追従カメラが止まったときだけ再利用。
    const r=sim.s.run;
    if(!a.warning&&!flashes.length&&!hasCaptain&&!r.belts.length&&!r.stations.length&&!r.alert&&!a.rigs.length){
      const [x,y]=screen(r.heroX,r.heroY);
      const key=[S.view,canvas.width,canvas.height,Math.round(x),Math.round(y),r.bless].join();
      if(idle===key)return;
      idle=key;
    }else idle=null;
    g.clearRect(0,0,canvas.width,canvas.height);
    terrainFx(g,sim,screen,ring,S);
    if(hasCaptain) S.labels=captainSignals(g,sim,screen,ring,S.view==='kami');
    const w=a.warning;
    if (w) {
      const progress=1-w.left/w.duration;
      ring(w.x,w.y,w.r,'#ac122f');
      g.fillStyle='rgba(238,30,59,'+(.21+progress*.2)+')';g.fill();
      ring(w.x,w.y,w.r,'#fff5c7',progress);
      ring(w.x,w.y,w.r*.85,'#ff4a46');
      const [x,y]=screen(w.x,w.y);
      g.fillStyle='#fff3d8';g.strokeStyle='#8f1930';g.lineWidth=4;
      g.textAlign='center';g.font='bold 20px sans-serif';
      g.strokeText('!',x,y+7);g.fillText('!',x,y+7);
    }
    for(const f of flashes) {
      g.globalAlpha=f.t;
      if(f.bolt) light(f.x,f.y,f.t);
      else {
        ring(f.x,f.y,.4+(1-f.t)*2,f.core?'#fff5a3':'#ff5631');
        const [u,v]=screen(f.x,f.y);
        g.fillStyle=f.core?'#79faff':'#ffbe65';
        for(let i=0;i<12;i++){
          const d=(1-f.t)*42, k=i*Math.PI/6;
          g.fillRect(u+Math.cos(k)*d-2,v+Math.sin(k)*d-2,5,5);
        }
      }
      f.t-=dt*(f.core?1.1:2.4);
    }
    g.globalAlpha=1;
    if(flashes.length) flashes=flashes.filter(f=>f.t>0);
  };
}
