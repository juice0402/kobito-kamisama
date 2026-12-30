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
  toy(4,'tin','ブリキ隊長','盾',0x749acb,'tin',0,'正面を守る','背中のネジ','磁力で盾が外れる','ばねで転倒','前進'),
  toy(5,'bear','風船クマ','熊',0xbb6932,'cloth',0,'兵を落とす','風船のひも','落下で周囲を巻き込む','ばねで着地','浮遊'),
  toy(6,'magnet','マグネットロボ','磁',0xd74b46,'tin',1,'砲身を引く','電池','金属の兵も引く','砲台の狙いをそらす','吸引'),
  toy(7,'drum','おもちゃの鼓笛隊','鼓',0xe76036,'wood',0,'仲間を加速','太鼓','分裂した人形も加速','ばねで列から分離','行進'),
  toy(8,'train','暴走機関車','汽',0x26766c,'tin',1,'突進','煙突','箱や他の敵に衝突','砲台か岩に当たると転倒','突進'),
  toy(9,'yo','巨大ヨーヨー','糸',0xef497a,'plastic',1,'糸を往復','糸','巻き戻しで敵を弾く','砲台を一時停止','往復'),
  toy(10,'box','ビックリ箱','箱',0x8054d7,'wood',0,'兵が飛び出す','ふた','機関車の体当たりで壊れる','ばねで閉じる','開閉'),
  toy(11,'doll','つぎはぎぬいぐるみ','綿',0xe0a055,'cloth',0,'傷を縫う','縫い目','巻き込みで修復停止','ばねで糸が切れる','修復'),
  toy(12,'ink','お絵描きロボ','墨',0x427dce,'plastic',1,'インクを塗る','タンク','インクで後続も減速','砲台の装填が遅れる','塗装'),
  toy(13,'nest','マトリョーシカ','子',0xd23958,'wood',0,'分裂','つなぎ目','小さな人形を巻き込める','ばねで分裂数を減らす','分裂')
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
