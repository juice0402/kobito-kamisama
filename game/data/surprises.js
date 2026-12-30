// 配列番号が通信ID。名称は資料・検証用で、戦場には表示しない。
// 隊長の希望順、海とランプの色。先頭3種は最初の遭遇でも対処しやすい。
export const specials=[
  null,
  ['ぬいぐるみ大行進',[5,11],'fa879e'],
  ['パラシュート部隊',[10],'a396fa'],
  ['電池大放出',[7],'46dcca'],
  ['消灯',[9],'6661bc'],
  ['磁気嵐',[6,4],'cf77da'],
  ['お片付けタイム',[13],'66c6dd'],
  ['暴走特急',[8,10],'ff784c'],
  ['ネジ泥棒',[12],'bb78ff'],
  ['お絵描き合戦',[12,9],'ec739c'],
  ['鼓笛隊パレード',[7,4],'fd976b'],
  ['びっくり宝箱',[10],'56d39a'],
  ['ゼンマイ大暴走',[8,7],'e05168']
];
export const BEARS=1, DROP=2, POWER=3, DARK=4, MAGNET=5, SWEEP=6,
  EXPRESS=7, THIEF=8, PAINT=9, BAND=10, CHEST=11, DASH=12;

// 同じタネなら両端末で同じ山札。最初は3種から選び、全種類を使うまで重複しない。
export function events(random){
  const pool=[];
  let next=1,last=0;
  return index=>{
    if(index!==next)return 0;
    if(!pool.length)for(let i=1;i<specials.length;i++)pool.push(i);
    const candidates=pool.filter(id=>id!==last&&(last||id<=3));
    last=candidates[Math.floor(random()*candidates.length)];
    pool.splice(pool.indexOf(last),1);
    next+=2+Number(random()<.45);
    return last;
  };
}
