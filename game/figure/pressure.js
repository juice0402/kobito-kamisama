// 時計はエンジンのまま。試合中、実際に描いているフレームの間隔だけで3Dの解像度を選ぶ。
// ボタン・地面の予告・カメラはCSSの寸法を使う。端末名、敵の数や同期時刻には依存しない。
function scales(w,h,dpr){
  const full=Math.min(2,dpr||1),levels=[full]
  const pixels=Math.max(1,w*h)
  // 大きな画面では倍率だけでなく総画素も抑える。小さい画面は細部を残す。
  for(const [fraction,budget] of [[.84,1850000],[.71,1250000],[.6,850000]]){
    const target=Math.min(full*fraction,Math.sqrt(budget/pixels))
    const ratio=Math.max(1,Math.round(target*100)/100)
    if(ratio<levels.at(-1)-.05)levels.push(ratio)
  }
  return levels
}

export function battleResolution(renderer){
  let levels,level=0,dirty=true,playing=false
  let last,skip=0,elapsed=0,frames=0,slow=0,fast=0,retry=10000,raised=0
  const reset=()=>{
    last=undefined
    skip=450
    elapsed=frames=slow=fast=0
  }
  function apply(i){
    level=i
    if(renderer.getPixelRatio()!==levels[i])renderer.setPixelRatio(levels[i])
    reset()
  }
  window.addEventListener('resize',()=>{dirty=true})
  document.addEventListener('visibilitychange',reset)
  return (now,sim)=>{
    if(dirty){
      levels=scales(innerWidth,innerHeight,window.devicePixelRatio)
      dirty=false
      apply(sim?Math.min(level,levels.length-1):0)
    }
    if(!sim){
      if(playing){apply(0);retry=10000;raised=0}
      playing=false
      return
    }
    playing=true
    if(levels.length===1||document.hidden)return
    const dt=now-last
    last=now
    if(!Number.isFinite(dt)||dt<=0)return
    if(dt>500){reset();return}
    if(skip>0){skip-=dt;return}
    // 1回だけの引っ掛かりで解像度を変えない。長いコマの寄与は最大1/15秒。
    elapsed+=Math.min(dt,1000/15)
    frames++
    if(elapsed<490)return
    const fps=frames*1000/elapsed
    const paths=sim.raids.trails()
    const flank=!!(paths&(paths-1))
    slow=fps<(flank?54:48)?slow+elapsed:0
    fast=!flank&&fps>=57?fast+elapsed:0
    elapsed=frames=0
    // 挟撃の予告中から余裕を見ておく。解像度の復帰は挟撃が終わり速い状態が続いてから。
    if(level+1<levels.length&&(fps<36||slow>=980)){
      // 戻してすぐ重ければ、次に試す間隔を延ばして往復を抑える。
      retry=raised&&now-raised<4000?Math.min(retry*3,90000):10000
      raised=0
      apply(level+1)
    }else if(level&&fast>=retry){
      if(raised&&now-raised>=4000)retry=10000
      raised=now
      apply(level-1)
    }
  }
}
