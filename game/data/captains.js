import {specials} from './surprises.js';
// kind 0〜3 は従来の兵・巨人。以後の番号は通信のため追加しても並べ替えない。
// 地域番号は0から。効果の数字は tune.js、固有の動きは ability で参照。
function toy(kind,id,name,icon,color,material,area,attack,weak,interaction,terrain,pattern) {
  return {kind,id,name,icon,color,material,area,attack,weak,interaction,terrain,pattern,
    type:'captain',ability:id,model:id,stats:id,limit:1,
    warning:icon+'→'+attack, kobito:weak+'に接近、または砲台を投下', kami:'札を外して'+weak+'をタップ',
    together:'相手が開いた弱点を追撃'};
}
export const toys=[
  toy(4,'tin','ブリキ隊長','盾',0x749acb,'tin',0,'盾で後ろの兵も守る','背中のネジ','磁力で盾が外れる','ばねで転倒','前進'),
  toy(5,'bear','風船クマ','熊',0xbb6932,'cloth',0,'爆弾ロボを落とす','風船のひも','落下で周囲を巻き込む','ばねで着地','浮遊'),
  toy(6,'magnet','マグネットロボ','磁',0xd74b46,'tin',1,'砲身を引く','電池','重装兵と盾を引き寄せる','吸引を切ると重装兵が吹き飛ぶ','吸引'),
  toy(7,'drum','おもちゃの鼓笛隊','鼓',0xe76036,'wood',0,'仲間を加速','太鼓','分裂した人形も加速','演奏中に止めると兵がつまずく','行進'),
  toy(8,'train','暴走機関車','汽',0x26766c,'tin',1,'突進','煙突','箱や他の敵に衝突','ボスにぶつけて転ばせる','突進'),
  toy(9,'yo','巨大ヨーヨー','糸',0xef497a,'plastic',1,'糸を往復','糸','巻き戻しで兵を引き寄せる','砲台を一時停止','往復'),
  toy(10,'box','ビックリ箱','箱',0x8054d7,'wood',0,'ウサギが飛び出す','ふた','機関車の体当たりで壊れる','開く瞬間に止めると兵が飛ぶ','開閉'),
  toy(11,'doll','つぎはぎぬいぐるみ','綿',0xe0a055,'cloth',0,'味方の傷を縫う','縫い目','縫い糸を切って修理を止める','ばねで糸が切れる','修復'),
  toy(12,'ink','お絵描きロボ','墨',0x427dce,'plastic',1,'足と砲を鈍らせる','タンク','インクで後続も減速','砲台の装填が遅れる','塗装'),
  toy(13,'nest','マトリョーシカ','子',0xd23958,'wood',0,'分裂','つなぎ目','小さな人形を巻き込める','割れ目を狙うとイヌが出ない','分裂')
];
export const toyOf=Object.fromEntries(toys.map(t=>[t.kind,t]));
export function deal(waves,random) {
  let last=[];
  waves.forEach((w,index)=>{
    const count=!index ? 0 : w.area>=2 || (w.area===1 && index%2) ? 2:1;
    // 通常隊で次の主役を先取りしない。初回の特殊枠は全て地域0の隊長。
    const reserve=specials[waves[index+1]?.special]?.[1][0];
    const take=w.special?[specials[w.special][1][0]]:[];
    while (take.length<count) {
      const pool=toys.filter(t=>t.area<=w.area && t.kind!==reserve && !last.includes(t.kind) && !take.includes(t.kind) &&
        !(take.some(k=>['bear','box','nest'].includes(toyOf[k].id)) && ['bear','box','nest'].includes(t.id)));
      if (!pool.length) break;
      const partner=specials[w.special]?.[1][1];
      take.push(pool.find(t=>t.kind===partner)?.kind??pool[Math.floor(random()*pool.length)].kind);
    }
    // 召喚組は増やし過ぎない。前後に分けて通常兵と同じ道から来る。
    take.forEach((kind,i)=>{w.units[1+2*i]=kind;});
    w.leaders=take;
    if (take.length) last=take;
  });
}
