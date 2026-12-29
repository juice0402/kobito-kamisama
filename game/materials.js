// 産地別の4枠は通信と採取のために残す。建築時は左右のネジ、上下の歯車をそれぞれ共有。
export const screws=p=>(p?.[0]||0)+(p?.[1]||0);
export const gears=p=>(p?.[2]||0)+(p?.[3]||0);
export const priceText=p=>[screws(p)?'ネジ'+screws(p):'',gears(p)?'歯車'+gears(p):''].join('')||'無料';
export function shortage(res,p){
  if(screws(res)<screws(p))return p[0]?'needWood':'needIron';
  if(gears(res)<gears(p))return p[2]?'needOre':'needCrystal';
  return '';
}
export function spend(res,p){
  if(shortage(res,p))return false;
  // 旧レシピの産地から優先し、不足分だけもう片方で補う。
  p.forEach((n,i)=>{
    const paid=Math.min(res[i],n);
    res[i]-=paid; res[i^1]-=n-paid;
  });
  return true;
}
