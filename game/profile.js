// 旧編成のキー・形とは独立した、この端末のおもちゃ部屋。試合の所持品は保存しない。
import {HERO,GOD,validHand,TRAP,validPair,GRACE} from './data/builds.js';
import {BOSS_BIOMES} from './mapgen.js';
const key='toybox.room.1';
export const SKIN=[['工房イエロー','ミントソーダ','いちごミルク'],['ネイビー','ラムネ','カシス']];
export const offers=[
  ['hero9',4,HERO[9][0],HERO[9][1],'worker'],
  ['god8',4,GOD[8][0],GOD[8][1],'clock'],
  ['s01',2,SKIN[0][1],'パイロットのヘルメット','worker'],
  ['s11',2,SKIN[1][1],'オペレーターの操作盤','map'],
  ['s02',3,SKIN[0][2],'パイロットのヘルメット','worker'],
  ['s12',3,SKIN[1][2],'オペレーターの操作盤','map'],
  ['hero10',5,...HERO[10],'spring'],
  ['god9',5,...GOD[9],'belt'],
];
const int=(i,n)=>Number.isInteger(i)&&i>=0&&i<n;
const copy=o=>JSON.parse(JSON.stringify(o));
const list=v=>Array.isArray(v)?v.filter(s=>typeof s==='string'&&s.length<80):[];
export function validSide(b,tab){
  if(!b)return false;
  if(tab)return int(b.god,GOD.length)&&validHand(b.hand);
  return int(b.hero,HERO.length)&&validPair(b.pets,8,b.hero===5?3:2)&&validPair(b.guns,8)&&validPair(b.traps,TRAP.length)&&
    (b.order==null||Array.isArray(b.order)&&b.order.length===4&&new Set(b.order).size===4&&b.order.every(x=>BOSS_BIOMES.includes(x)));
}
export function createProfile(storage){
  let saved={},persistent=true;
  try{saved=JSON.parse(storage.getItem(key))||{}}catch{persistent=false}
  const bought=new Set(list(saved.bought).filter(id=>offers.some(([v])=>id===v)));
  const found=new Set(list(saved.found));
  const owned=(tab,id)=>id===0||bought.has('s'+tab+id);
  const skin=[0,1].map(i=>owned(i,saved.skin?.[i])?saved.skin[i]:0);
  const unlocked=(i,n)=>n<(i?8:9)||bought.has((i?'god':'hero')+n);
  const good=(b,i)=>validSide(b,i)&&unlocked(i,i?b.god:b.hero)&&owned(i,b.skin)&&(!i||int(b.bless,GRACE.length));
  const sets=[0,1].map(i=>[0,1,2].map(j=>{const v=saved.sets?.[i]?.[j];return good(v,i)?v:null}));
  const clears=list(saved.clears).slice(-64);
  const p={bought,found,sets,skin,owned,unlocked,medals:int(saved.medals,1e9)?saved.medals:0,
    bless:int(saved.bless,GRACE.length)?saved.bless:0,quiet:saved.quiet===true,
    get persistent(){return persistent}};
  p.save=()=>{
    try{storage.setItem(key,JSON.stringify({bought:[...bought],found:[...found],sets,skin,clears,medals:p.medals,bless:p.bless,quiet:p.quiet}));persistent=true}
    catch{persistent=false}
  };
  p.remember=ids=>{
    const n=found.size;
    for(const id of ids)found.add(id);
    if(found.size!==n)p.save();
  };
  p.reward=(round,s)=>{
    if(!round||![1,2].includes(s.phase)||clears.includes(round))return 0;
    const n=1+Math.min(4,s.cores)+(s.phase===2?2:0);
    clears.push(round);if(clears.length>64)clears.shift();
    found.add('award0');if(s.phase===2)found.add('award1');
    p.medals+=n;p.save();return n;
  };
  p.buy=id=>{
    const f=offers.find(o=>o[0]===id);
    if(!f||bought.has(id)||f[1]>p.medals)return false;
    p.medals-=f[1];bought.add(id);p.save();return true;
  };
  const keys=[['hero','pets','guns','traps','order'],['god','hand']];
  function pack(b,i){
    return Object.fromEntries(keys[i].map(k=>[k,b[k]??null]));
  }
  p.preset=(op,i,j,b)=>{
    if(!int(i,2)||!int(j,3))return false;
    if(op==='store'){
      const item={...pack(b,i),skin:skin[i],bless:p.bless};
      if(!good(item,i))return false;
      sets[i][j]=copy(item);
    }else if(op==='load'){
      const item=sets[i][j];if(!good(item,i))return false;
      Object.assign(b,copy(pack(item,i)));skin[i]=item.skin;if(i)p.bless=item.bless;
    }else return false;
    p.save();return true;
  };
  return p;
}
export const profile=createProfile({getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)});
