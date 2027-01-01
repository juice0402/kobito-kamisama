// 同じ型の部品の「鍵」と「組み立て方」を、型ごとに1回だけ作って使い回す。
// 毎こま 'prop'+type のように字をつないだり、b=>… の関数を作ったりすると、木と岩の数だけゴミが出て、
// ゴミ集めで こまが止まる（戦いの場面で 1こま 約25KB＝いちばん多かった・1/1 にはかった）。
// 使い方：const PROP=kinds('prop',grove) … const q=PROP(type); p.add(q[0],q[1])
export const kinds=(name,make)=>{
  const made={}
  return id=>made[id]??=[name+id,b=>make(b,id)]
}
