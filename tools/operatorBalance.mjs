// 同じシードと地上の作戦で、オペレーターの判断だけを変える。入力成功は5秒に1回まで。
// 工場・強化・攻撃塔は従来の patrol、後半の指揮砲は画面と同じ公開情報で置く。
import {makeMap} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {TUNE} from '../game/data/tune.js';
import {defend,assist,front,leadGun,covers,linkReach,lines} from '../game/dispatch.js';
import {patrol} from './patrol.mjs';

const modes=process.argv.slice(3);
for(const mode of modes.length?modes:['off','stop','keep']){
  const results=[];
  for(let seed=1;seed<=Number(process.argv[2]||12);seed++){
    const map=makeMap(seed),sim=createSim(map,TUNE),{s}=sim;
    let last=-10,actions=0,guards=0,assists=0;
    const build=sim.build;
    sim.build=(...args)=>{
      if(s.t-last<4.999)return 'wait';
      const why=build(...args);
      if(!why){last=s.t;actions++;}
      return why;
    };
    const operator=(sim,engineer)=>{
      if(mode==='off'||s.t-last<4.999||(mode==='stop'&&s.t>=240))return;
      const i=front(sim),gun=leadGun(s);
      if(mode==='keep'&&s.t>=240){
        if(i>=0){
          const [x,y]=sim.at(sim.enemyRoad+i,12);
          if(!covers(gun,{x,y},6)){
            const q=defend(sim,i);
            if(q&&!sim.build(q.x,q.y,6)){guards++;return;}
          }
        }else{
          const b=s.enemies.find(e=>e.kind===2);
          if(b&&!covers(gun,b,linkReach(lines(s)))){
            const q=assist(sim);
            if(q&&!sim.build(q.x,q.y,6)){assists++;return;}
          }
        }
      }
      engineer();
    };
    const {won,hp,seconds}=patrol(sim,map,[0,1,2,3].map(i=>(i+seed)%4),{operator});
    results.push({seed,won,hp,seconds,actions,guards,assists});
  }
  const med=k=>{const a=results.map(r=>r[k]).sort((a,b)=>a-b);return (a[(a.length-1)>>1]+a[a.length>>1])/2;};
  console.log(mode,results.filter(r=>r.won).length+'/'+results.length,'中央値',med('seconds'),'秒　耐久',med('hp'),'操作',med('actions'),'防衛',med('guards'),'援護',med('assists'),'各島の耐久',results.map(r=>r.hp).join());
}
