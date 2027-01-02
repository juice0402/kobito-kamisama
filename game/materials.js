// 資源は4種類（sim.js の RES と同じ並び）。基本＝左右の産地の つみき・ネジ（自動採掘できる）／貴重＝上下の産地の 歯車・ビー玉（手で掘るだけ）。
// しょーくん 1/2「基本資源2種類と貴重資源2種類」＝まとめ払いはしない。値段は [つみき, ネジ, 歯車, ビー玉] の順で、種類ごとに払う。
export const RES_NAME=['つみき','ネジ','歯車','ビー玉'];
export const RES_ART=['res0','res1','res2','res3'];
const LACK=['needWood','needIron','needOre','needCrystal'];
export const basics=p=>(p?.[0]||0)+(p?.[1]||0);
export const rares=p=>(p?.[2]||0)+(p?.[3]||0);
// 値段の中身：[[資源の番号, 数], …]（0 の種類は出さない）
export const priceParts=p=>RES_NAME.flatMap((_,i)=>p?.[i]?[[i,p[i]]]:[]);
export const priceText=p=>priceParts(p).map(([i,n])=>RES_NAME[i]+n).join(' ')||'無料';
// 値段の札（絵＋数）の HTML。足りない種類には no がつく。入れたあとに icons.js の paintIcons を呼ぶ。
export const payHtml=(p,res)=>priceParts(p).map(([i,n])=>
  '<span class="pay'+(res&&(res[i]||0)<n?' no':'')+'"><i data-art="'+RES_ART[i]+'"></i>'+n+'</span>').join('')||'無料';
export function shortage(res,p){
  const i=RES_NAME.findIndex((_,j)=>(res[j]||0)<(p?.[j]||0));
  return i<0?'':LACK[i];
}
export function spend(res,p){
  if(shortage(res,p))return false;
  p.forEach((n,i)=>{res[i]-=n;});
  return true;
}
