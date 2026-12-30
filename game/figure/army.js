// 先に用意するのは兵の型・縁と分解用の面番号だけ。個体と姿勢は画面に来てから。
import {soldier,runner,leader,boot,mitten,key} from './toys.js'
import {toyOf} from '../data/captains.js'
import {schedule} from './prepare.js'

const bodies=new Map()
export function bodyFor(kind,cap,style){
  const type=style||(kind===3?'guard':kind===1?'spring':'soldier')
  const id=cap?'officer'+kind:'army'+type
  let model=bodies.get(id)
  if(!model){
    const arms=type==='soldier'||type==='medic'||type==='guard'
    const build=cap?b=>leader(b,kind):arms?b=>soldier(b,type):b=>runner(b,type)
    model={id,build,arms,wind:kind===4||!cap&&(arms||type==='mouse')}
    bodies.set(id,model)
  }
  return model
}

const limbs=[['boot',boot],['mitten',mitten],['key',key]]
// 別の隊や視点に移ったら残りを取り消す。出現が早くても通常描画で同じ型を作れる。
export function reserveArmy(p,later=schedule){
  const ready=new Set()
  let last,overview,stop
  function reset(){
    stop?.();stop=null;last=null
  }
  function next(wave,sky){
    if(!wave||wave===last&&sky===overview)return
    reset()
    last=wave;overview=sky
    const edge=sky?'map':'captain'
    const tasks=[]
    function add(id,build,color){
      const name=color+'/'+id
      if(!ready.has(name))tasks.push({id,build,color,name})
    }
    function body(kind,style){
      const cap=!!toyOf[kind],model=bodyFor(kind,cap,style)
      add(model.id,model.build,cap?edge:'enemy')
    }
    const kinds=new Set(wave.units)
    if(!sky){
      for(const [id,build] of limbs)add(id,build,'enemy')
      if(kinds.has(0)){body(0,'soldier');if(wave.area)body(0,'medic')}
      if(kinds.has(1)){body(1,'spring');body(1,'mouse');if(wave.area)body(1,'dog')}
      if(kinds.has(3)){body(3,'guard');body(3,'bomb')}
      if(wave.area)body(0,'mole')
    }
    for(const k of kinds)if(toyOf[k])body(k)
    if(!tasks.length)return
    function advance(){
      stop=null
      if(overview!==sky||last!==wave)return
      const {id,build,color,name}=tasks.shift()
      p.prepare(id,build,color)
      ready.add(name)
      if(tasks.length)stop=later(advance)
    }
    stop=later(advance)
  }
  return {reset,next}
}
