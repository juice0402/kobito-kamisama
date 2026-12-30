// 下見に使った未使用の地図を1回だけ出撃に渡す。使用済みの地図は預からない。
import {makeMap} from '../mapgen.js'

const idle=typeof requestIdleCallback==='function'&&typeof cancelIdleCallback==='function'
export function schedule(fn){
  if(idle){
    const id=requestIdleCallback(fn)
    return ()=>cancelIdleCallback(id)
  }
  // iOS 等で空き時間通知がないときも入力と描画の間に少しずつ進める。
  const id=requestAnimationFrame(()=>fn(null))
  return ()=>cancelAnimationFrame(id)
}

export function islandLoader(tune,view,current,canWork,later=schedule){
  let pending=null
  function create(seed,preview){
    const terrain={W:tune.mapW,H:tune.mapH,roadWidth:tune.roadWidth,roadBend:tune.roadBend,density:tune.density}
    const key=JSON.stringify([seed,terrain])
    if(pending?.key===key)return pending
    cancel()
    const map=makeMap(seed,terrain)
    const plan=preview&&view&&current()?.terrainKey!==key?view.plan(map):null
    return {key,map,plan,stop:null}
  }
  function cancel(){
    pending?.stop?.()
    pending?.plan?.discard()
    pending=null
  }
  function preview(seed){
    const job=pending=create(seed,true)
    function advance(deadline){
      if(job!==pending)return
      job.stop=null
      if(!canWork()){cancel();return}
      const until=performance.now()+3
      do{
        if(job.plan.step())return
      }while(performance.now()<until&&(!deadline||deadline.timeRemaining()>1))
      job.stop=later(advance)
    }
    if(job.plan&&!job.plan.ready&&!job.stop)job.stop=later(advance)
    return job.map
  }
  function take(seed){
    const job=create(seed,false)
    job.stop?.()
    pending=null
    return job
  }
  return {preview,take,cancel}
}
