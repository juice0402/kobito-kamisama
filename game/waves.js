// 地図・編成・特殊な出来事は独立した乱数。隊長は先に確保し、残りを兵で使い切る。
import {rnd32} from './mapgen.js';
import {deal} from './data/captains.js';
import {events,BEARS,BAND} from './data/surprises.js';
import {pressure,interval} from './raids.js';
const NORMAL=0,RUNNER=1,ARMOR=3;
const teams = ['swarm', 'rush', 'armor', 'reserve'];

export function rollWaves(seed,T) {
  const random = rnd32(seed ^ 0x51acc0de);
  const pick = n => Math.floor(random() * n);
  const waves = [],draw=events(rnd32(seed^0x691164c));
  let last = -1;
  // 最後の32隊は繰り返せる。出撃回数ではクリアしない。
  let at=T.firstWave;
  for (let i=0;i<72;i++) {
    const area=Math.min(3,pressure(T,at));
    // 同じ中隊が続かないよう、前の種類を除いて引く
    const index = last < 0 ? pick(teams.length) : (last + 1 + pick(teams.length - 1)) % teams.length;
    last = index;
    const team = teams[index];
    const n = T.waveBase + T.waveAdd * area + pick(2);
    const units = [], gap = Math.max(.4, T.spawnGap - T.gapDrop * area);
    let split = 0;
    if (team === 'swarm') {
      // 数で押す。後半は列の途中に俊足も混じる
      for (let j = 0; j < n + 2; j++) units.push(j > 0 && j <= area ? RUNNER : NORMAL);
    } else if (team === 'rush') {
      for (let j = 0; j < n; j++) units.push(j % 3 === 2 ? NORMAL : RUNNER);
    } else if (team === 'armor') {
      for (let j = 0; j < n - 1; j++) units.push(j % 3 === 0 ? ARMOR : NORMAL);
    } else {
      // 先発の後に間を空け、俊足が追いついてくる
      split = Math.ceil(n / 2);
      for (let j = 0; j < n + 1; j++) units.push(j < split ? NORMAL : RUNNER);
    }
    waves.push({ area, team, units, split, gap, at, special:draw(i) });
    at+=interval(T,at);
  }
  deal(waves,rnd32(seed ^ 0x63ea51c));
  const path=rnd32(seed^0x342fcf);
  for(const w of waves.slice(1)){
    spend(w,T);
    // 箱の正面と二つの抜け穴。支隊は別の出口。到着の順番や間隔も崩す。
    const door=Math.floor(path()*3);
    // 扉は地域にひも付ける。反対側の箱が途中で閉じても、残る箱の予告は変わらない。
    const side=(door+1+Math.floor(path()*2))%3;
    if(!w.special&&!(w.units.includes(5)&&w.units.includes(1)))w.doors=[door,side,side,door];
    w.gap*=.76+path()*.52;
    w.rhythm=w.special?1:.85+path()*.15;
    w.burst=1+Math.floor(path()*(w.units.length-1));
  }
  return waves;
}

export const cost=k=>k>=4?6:k===ARMOR?4:k===RUNNER?3:2;

function spend(w,T){
  // 予算は時間帯で増える。重装・複数の隊長が来る回は取り巻きを抑える。
  const noisy=w.special===BEARS||w.special===BAND;
  const opening=!w.area&&w.special;
  let left=w.budget=opening?13:T.raidBudget[w.area]+(w.units.length%2)*2+(noisy?2:0);
  const squad=[...w.leaders];
  for(const k of squad)left-=cost(k);
  const pool=noisy?[1,0,0]:w.units.filter(k=>k<4);
  for(let j=0;left>=2;j++){
    const k=pool[j%pool.length],pick=cost(k)<=left&&cost(k)!==left-1?k:left===3?RUNNER:NORMAL;
    squad.push(pick);left-=cost(pick);
  }
  const head=squad.shift();
  if(squad[0]>=4)squad.splice(3,0,...squad.splice(0,1));
  squad.splice(w.special?0:1,0,head);
  w.units=squad;
  w.split=w.team==='reserve'&&!w.special?Math.ceil(squad.length/2):0;
  // 同じ総勢でも、先頭と後続がひとかたまりになって押し寄せる。
  if(w.special)w.gap*=noisy?.47:.68;
}
