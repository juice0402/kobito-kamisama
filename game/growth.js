import {HELI,UFO} from './data/farm.js';

// すべて装備枠の強化回数から導く。残り時間や恒久解放とは別。
export const trapSpecial=['一斉に押し戻す','特大の爆風','周囲も凍結','広範囲に減速'];
export const buddySpecial=['ネジを追加納品','2連射','群れを減速','ボスに急所攻撃','連鎖攻撃','まとめて押し戻す','全方位に反撃','弱った敵に追撃'];

export function trapPower(T,kind,rank,extra,wide){
  const special=rank>=T.customAt,max=rank===T.rankMax;
  const scale=1+extra+.3*rank;
  const radius=kind===1?(wide?4:2.6)+(special?1.4:0):kind===3?(special?5.5:4):special?3.2:0;
  // Lv.4の制御罠には衝撃ダメージも付く。設置時でなく発動時のレベルを使う。
  const base=T.trapDmg*(1+extra+.3*Math.min(rank,T.customAt));
  const factor=max?3:1;
  const impact=Math.round(base*(kind===1?1:.75))*factor;
  return {scale,radius,impact,damage:base*factor,special};
}

export function buddyStrike(T,pet,rank,t,e,targets,hit,slow,at,damage){
  const special=rank>=T.customAt;
  const crit=(pet===3&&(e.cap?.weak||e.weak||(special&&e.kind===2)))||
    (pet===4&&(e.kind===5||e.wild===HELI||e.wild===UFO))||pet===6;
  const push=o=>{
    if(o.kind===2||o.wild!==undefined)return;
    if(at.push)return at.push(o,.65);
    o.p=Math.min(at.end(o.r),o.p+.65);
    [o.x,o.y]=at.position(o.r,o.p);
  };
  if(pet===2)slow(e,1.8);
  if(pet===5)push(e);
  const power=damage*(crit?2.6:1),finish=pet===7&&e.hp<=e.max/2;
  hit(t,e,power);
  if(!special)return;
  if(pet===1||finish)hit(t,e,power);
  if(pet===1||pet===3||pet===7)return;
  const anchor=pet===6?t:e;
  for(const o of targets){
    if(o===e||o.dig||o.hp<=0||Math.hypot(o.x-anchor.x,o.y-anchor.y)>2.5)continue;
    if(pet===2)slow(o,1.8);
    if(pet===5)push(o);
    if(pet===4||pet===6||pet===5)hit(t,o,power*.75,anchor);
    if(pet===4)break;
  }
}
