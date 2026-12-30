// 地形・隊の中身・ボス順・襲撃方向は別々の乱数列。時計や描画回数には依存しない。
import {rnd32} from './mapgen.js';

export function bossOrder(seed,regions,setup){
  const route=regions.map((_,i)=>i);
  // 練習と、検証用に指定した地域順は固定。
  if(setup.drill)return route;
  if(setup.order)return route.sort((i,j)=>setup.order.indexOf(regions[i])-setup.order.indexOf(regions[j]));
  const random=rnd32(seed^0xb04d5eed);
  for(let i=route.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [route[i],route[j]]=[route[j],route[i]];
  }
  return route;
}

// 行き先は攻略順の何番目かで持つ。地域を入れ替えても倒した箱からは出ない。
function plan(waves,seed){
  const random=rnd32(seed^0x43c196ab);
  const pick=list=>list[Math.floor(random()*list.length)];
  for(let area=0;area<4;area++){
    const group=waves.filter(w=>w.area===area);
    const live=[0,1,2,3].slice(area);
    // 第2地域から挟撃。クマの追い付きとボスの護衛は同じ道に残す。
    const eligible=group.filter(w=>!w.boss&&!(w.units.includes(5)&&w.units.includes(1)));
    const fork=area>0&&area<3&&eligible.length?pick(eligible):null;
    // 第3地域では間に1隊以上挟めるときだけ、もう一度来ることがある。
    const extra=eligible.filter(w=>Math.abs(group.indexOf(w)-group.indexOf(fork))>1);
    const again=area===2&&fork&&extra.length&&random()<.45?pick(extra):null;
    let last=-1,run=0;
    for(const w of group){
      const change=live.length>1&&(run>=2||random()<.67);
      w.main=w===waves[0]||w.boss?area:pick(live.filter(i=>!change||i!==last));
      run=w.main===last?run+1:1;
      last=w.main;
      if(w===fork||w===again){
        w.flank=pick(live.filter(i=>i!==w.main));
        // 頭数と間隔を変えずに後続だけ回す。主力には先頭と最初の中隊長を残す。
        w.turn=w.split||Math.ceil(w.units.length*.6);
      }
    }
  }
}

export function raids(sim,T){
  const {s,waves,enemyRoad,coop}=sim;
  if(!coop.drill)plan(waves,sim.seed);
  function road(w,index=0){
    const slot=w.flank!=null&&index>=w.turn?w.flank:w.main??w.area;
    return enemyRoad+s.trip.route[slot];
  }
  const mask=(w,route=s.trip.route)=>w?
    (1<<route[w.main??w.area])|(w.flank==null?0:1<<route[w.flank]):0;
  const sector=i=>(s.run.fronts>>(2*i))&3;
  function active(){
    let bits=s.run.gates;
    for(let i=0;i<4;i++)if(sector(i))bits|=1<<i;
    return bits;
  }
  // 足止めが長引いても、予告にない3本目が重ならないようにする。
  const ready=()=>!(active()&~mask(waves[s.wave]));
  const warning=()=>!coop.drill&&!s.phase&&s.left>=0&&s.left<=T.raidLead&&ready()?mask(waves[s.wave]):0;
  function trails(){
    if(s.phase)return 0;
    if(coop.drill)return 1<<(sim.trip.lane()-enemyRoad);
    return active()|(!s.wave?mask(waves[0]):warning());
  }
  sim.raids={road,mask,sector,ready,warning,trails};
}
