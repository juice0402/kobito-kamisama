// 地形・隊の中身・最初の道・襲撃方向は別々の乱数列。時計や描画回数には依存しない。
import {rnd32} from './mapgen.js';

export function firstRoads(seed,regions,setup){
  const route=regions.map((_,i)=>i);
  // 練習と、検証用に指定した初動方向は固定。
  if(setup.drill)return route;
  if(setup.order)return route.sort((i,j)=>setup.order.indexOf(regions[i])-setup.order.indexOf(regions[j]));
  const random=rnd32(seed^0xb04d5eed);
  for(let i=route.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [route[i],route[j]]=[route[j],route[i]];
  }
  return route;
}

export const pressure=(T,t)=>T.pressureAt.reduce((v,at)=>v+Number(t>=at),0);
export const interval=(T,t)=>Math.max(T.waveFloor,T.waveGap-pressure(T,t)*T.waveDrop);

// 地域の候補と挟撃の抽選を分離。出発の直前まで、その時点の未攻略の地域に割り当て直せる。
function plan(waves,seed){
  const random=rnd32(seed^0x43c196ab);
  let last=0,prior=-2;
  for(const [j,w] of waves.entries()){
    w.main=!j?0:(last+1+Math.floor(3*random()))%4;
    last=w.main;
    if(!w.area||j===prior+1||w.units.includes(5)&&w.units.includes(1))continue;
    if(prior>=0&&j-prior<5&&random()>.34)continue;
    prior=j;
    w.flank=Math.floor(3*random());
    w.turn=w.split||Math.ceil(w.units.length*.6);
  }
}

export function raids(sim,T,map){
  const {s,waves,enemyRoad,coop}=sim;
  if(!coop.drill)plan(waves,sim.seed);
  function paths(w,route=s.trip.route,cores=s.cores){
    if(coop.drill)return [1];
    const n=4-cores;
    if(!w||n<=0)return [];
    const first=w.main%n,list=[route[cores+first]];
    if(n>1&&w.flank!=null)list.push(route[cores+(first+1+w.flank%(n-1))%n]);
    return list;
  }
  const bits=list=>list.reduce((v,i)=>v|1<<i,0);
  const mask=(w,route,cores)=>bits(paths(w,route,cores));
  function road(w,index=0){
    const list=w.departure||paths(w);
    return enemyRoad+list[Number(list.length>1&&index>=w.turn)];
  }
  // 一つの地域が複数の地形とつながる。予告と出発で必ず同じ扉を引く。
  function port(w,i){
    if(!w?.doors||coop.drill)return;
    const slot=w.doors[i];
    if(!slot)return;
    return map.ports.find(p=>p.i===i&&p.slot===slot);
  }
  const doors=[...map.ports,...map.nodes.slice(1,5).map(({x,y},i)=>({x,y,i,slot:0}))];
  function opening(p){
    const matches=w=>p.slot?port(w,p.i)===p:!port(w,p.i);
    if(s.phase||coop.drill||sim.trip.cleared(p.i))return 0;
    const bit=1<<p.i;
    if((s.run.gates&bit)&&matches(waves[s.wave-1]))return 1;
    if((warning()&bit)&&matches(waves[s.wave]))return 1-s.left/T.raidLead;
    return 0;
  }
  function begin(w){
    w.departure=paths(w);
    s.run.gates=bits(w.departure);
  }
  function close(i){
    // ボスを倒した地域では出発前の後続だけ取り消す。進軍済みの兵はそのまま。
    s.run.gates&=~(1<<i);
    if(!s.run.gates)s.queue=0;
    if(s.left<T.raidLead&&s.cores<4)s.left=T.raidLead;
  }
  function validGates(gates,w,route,cores){
    if(!gates)return true;
    if(!w||gates&bits(route.slice(0,cores)))return false;
    // 出撃中にボスを倒したときは、撃破直前の順序に戻して検証する。
    if(gates===mask(w,route,cores))return true;
    if(!cores)return false;
    const rest=route.slice(cores-1),last=rest.shift();
    for(let i=0;i<=rest.length;i++){
      const earlier=[...route.slice(0,cores-1),...rest.slice(0,i),last,...rest.slice(i)];
      if((mask(w,earlier,cores-1)&~(1<<last))===gates)return true;
    }
    return false;
  }
  const sector=i=>(s.run.fronts>>(2*i))&3;
  function active(){
    let bits=s.run.gates;
    for(let i=0;i<4;i++)if(sector(i))bits|=1<<i;
    return bits;
  }
  const warning=()=>!coop.drill&&!s.phase&&s.left>=0&&s.left<=T.raidLead?mask(waves[s.wave]):0;
  function trails(){
    if(s.phase)return 0;
    if(coop.drill)return 1<<(sim.trip.lane()-enemyRoad);
    return active()|(!s.wave?mask(waves[0]):warning());
  }
  sim.raids={doors,port,opening,road,mask,sector,begin,close,validGates,warning,trails};
}
