// 同じシードと地上の作戦で、オペレーターの判断だけを変える。入力成功は5秒に1回まで。
// off＝何もしない・stop＝4分で手を止める・keep＝最後まで（攻撃塔と工場）・buff＝keep＋強くする塔（トーテム → 時計台）・
// mix＝keep で、攻撃塔の2基に1基を砲撃塔にする（はじめの手札の攻撃の塔2種類）。
// node tools/operatorBalance.mjs 24 off stop keep buff mix
import {makeMap} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {TUNE} from '../game/data/tune.js';
import {patrol} from './patrol.mjs';

const modes=process.argv.slice(3);
for(const mode of modes.length?modes:['off','stop','keep','buff','mix']){
  const results=[];
  for(let seed=1;seed<=Number(process.argv[2]||12);seed++){
    const map=makeMap(seed),sim=createSim(map,TUNE),{s}=sim;
    let last=-10,actions=0,buffs=0;
    const build=sim.build;
    let towers=0;
    sim.build=(...args)=>{
      if(s.t-last<4.999)return 'wait';
      if(mode==='mix'&&!(args[2]||0)&&!sim.canBuild(args[0],args[1],28)&&towers++%2)args[2]=28;
      const why=build(...args);
      if(!why){last=s.t;actions++;}
      return why;
    };
    const operator=(sim,engineer)=>{
      if(mode==='off'||s.t-last<4.999||(mode==='stop'&&s.t>=240))return;
      if(mode==='buff'&&s.t>=120){
        // 輪の外の攻撃塔が 3基より多く かたまっている所に、強くする塔を1つ（トーテム → 時計台）。
        const R=sim.industry.radius({id:8,level:1})-1;
        for(const id of [8,7]){
          const bare=s.turrets.filter(t=>!t.type&&!sim.industry.aura(id,t));
          const spot=bare.find(t=>bare.filter(o=>Math.hypot(o.x-t.x,o.y-t.y)<=R).length>=3);
          if(!spot)continue;
          for(const [dx,dy] of [[1.6,0],[-1.6,0],[0,1.6],[0,-1.6],[2.4,1.2],[-2.4,-1.2]])
            if(!sim.build(spot.x+dx,spot.y+dy,id)){buffs++;return;}
        }
      }
      engineer();
    };
    const {won,hp,seconds}=patrol(sim,map,[0,1,2,3].map(i=>(i+seed)%4),{operator});
    results.push({seed,won,hp,seconds,actions,buffs});
  }
  const med=k=>{const a=results.map(r=>r[k]).sort((a,b)=>a-b);return (a[(a.length-1)>>1]+a[a.length>>1])/2;};
  console.log(mode,results.filter(r=>r.won).length+'/'+results.length,'中央値',med('seconds'),'秒　耐久',med('hp'),'操作',med('actions'),'強くする塔',med('buffs'),'各島の耐久',results.map(r=>r.hp).join());
}
