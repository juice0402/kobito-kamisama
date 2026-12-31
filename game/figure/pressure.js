// 時計はエンジンのまま。試合中、実際に描いているフレームの間隔だけで3Dの解像度を選ぶ。
// ボタン・地面の予告・カメラはCSSの寸法を使う。端末名、敵の数や同期時刻には依存しない。
export function scales(w,h,dpr){
  const full=Math.min(2,dpr||1),pixels=Math.max(1,w*h)
  // 画面を広く使う端末では、最初の重いコマから上限を守る。視野は変えない。
  if(pixels>=560000){
    const levels=[],floor=Math.min(full,.75)
    for(const budget of [1650000,1220000,900000,700000]){
      const target=Math.floor(100*Math.sqrt(budget/pixels))/100
      const ratio=Math.max(floor,Math.min(full,target))
      if(!levels.length||levels.at(-1)-ratio>=.045)levels.push(ratio)
    }
    return levels
  }
  const levels=[full]
  // 大きな画面では倍率だけでなく総画素も抑える。小さい画面は細部を残す。
  for(const [fraction,budget] of [[.84,1850000],[.71,1250000],[.6,850000]]){
    const target=Math.min(full*fraction,Math.sqrt(budget/pixels))
    const ratio=Math.max(1,Math.round(target*100)/100)
    if(ratio<levels.at(-1)-.05)levels.push(ratio)
  }
  return levels
}

export function battleResolution(renderer){
  let levels,level=0,dirty=true,playing=false,native
  let last,skip=0,elapsed=0,frames=0,slow=0,fast=0,retry=10000,raised=0
  // 下げても速くならない端末（省電力で毎秒30コマに止められている・計算のほうが重い）を粗いままにしない。
  // いちばん下の段でもまだ遅いとき、下りる途中で見た速さとくらべ、1割も伸びていない段まで戻して、しばらく下げない。
  // 戻して1割より遅くなったら（＝下げたほうが速かった）すぐ下の段へ帰り、その試合ではもう試さない。
  // 下げない間に、戻したときより15%より遅くなったら（敵がふえた）、待たずにもう一度ためす。
  let seen=[],before=0,judged=false,proven=false,check=null,locked=0,hold=60000,calm=0,real=0,worst=0
  const reset=()=>{
    last=undefined
    skip=450
    elapsed=frames=slow=fast=before=real=worst=0
    if(check)check.n=check.sum=0
  }
  function apply(i){
    level=i
    judged=false
    // ホームと模型の拡大は端末本来の倍率へ。試合の上限とは切り離す。
    const target=playing?levels[i]:native
    if(renderer.getPixelRatio()!==target)renderer.setPixelRatio(target)
    reset()
  }
  window.addEventListener('resize',()=>{dirty=true})
  document.addEventListener('visibilitychange',reset)
  return (now,sim)=>{
    const active=!!sim
    if(dirty||active!==playing){
      const continuing=active&&playing
      playing=active
      native=Math.min(2,window.devicePixelRatio||1)
      levels=scales(innerWidth,innerHeight,native)
      dirty=false
      seen=[];check=null;proven=false;locked=calm=0;hold=60000;retry=10000;raised=0
      apply(continuing?Math.min(level,levels.length-1):0)
    }
    if(!playing)return
    if(levels.length===1||document.hidden)return
    const dt=now-last
    last=now
    if(!Number.isFinite(dt)||dt<=0)return
    if(dt>500){reset();return}
    if(skip>0){skip-=dt;return}
    // 1回だけの引っ掛かりで解像度を変えない。長いコマの寄与は最大1/15秒。
    elapsed+=Math.min(dt,1000/15)
    real+=dt
    if(dt>worst)worst=dt
    frames++
    if(elapsed<490)return
    const fps=frames*1000/elapsed
    // 効き目をくらべる速さは、頭打ちにしない（毎秒15コマより遅い端末でも差が見える）。いちばん長い1コマだけのぞく。
    const rate=frames>1?(frames-1)*1000/(real-worst):fps
    const paths=sim.raids.trails()
    const flank=!!(paths&(paths-1))
    slow=fps<(flank?54:48)?slow+elapsed:0
    fast=!flank&&fps>=57?fast+elapsed:0
    elapsed=frames=real=worst=0
    const usual=before?(before+rate)/2:rate
    before=rate
    if(check){
      // 戻した直後の2区間：下の段より1割より遅ければ、下げたほうが速い端末。
      check.sum+=rate
      if(++check.n<2)return
      const c=check
      check=null
      if(c.sum/2*1.1<c.fps){proven=true;locked=0;raised=0;apply(c.level)}
      else calm=c.sum/2
      return
    }
    if(now<locked&&slow>=980&&usual<calm*.85)locked=0
    // 挟撃の予告中から余裕を見ておく。解像度の復帰は挟撃が終わり速い状態が続いてから。
    if(level+1<levels.length&&now>=locked&&(fps<36||slow>=980)){
      // 戻してすぐ重ければ、次に試す間隔を延ばして往復を抑える。
      retry=raised&&now-raised<4000?Math.min(retry*3,90000):10000
      raised=0
      seen[level]=[rate,now]
      apply(level+1)
    }else if(level&&level+1===levels.length&&slow>=980&&!judged&&!proven){
      // いちばん下でもまだ遅い。下りる途中（15秒以内）の速さと1割も変わらない、いちばん細かい段をさがす。
      judged=true
      let i=0
      while(i<level&&!(seen[i]&&now-seen[i][1]<15000&&seen[i][0]*1.1>=usual))i++
      if(i<level){
        // 次に下げてみるまでの間隔は 1分 → 2分 → 4分 → 8分。
        locked=now+hold
        hold=Math.min(hold*2,480000)
        check={fps:usual,level,n:0,sum:0}
        raised=0
        apply(i)
      }
    }else if(level&&fast>=retry){
      if(raised&&now-raised>=4000)retry=10000
      raised=now
      apply(level-1)
    }
  }
}
