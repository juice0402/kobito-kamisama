// ?perf=1 のときだけ。requestAnimationFrame の呼び出し数でなく実際に描いた枚数を数える。
export function meter(renderer){
  const out=document.createElement('output')
  out.style.cssText='position:fixed;bottom:env(safe-area-inset-bottom,0px);left:50%;transform:translateX(-50%);padding:5px 9px;border-radius:9px;color:#ffd45a;background:#102840ee;white-space:nowrap;z-index:6;font:700 clamp(10px,3vw,12px) monospace;pointer-events:none'
  document.body.append(out)
  let start,last
  const spans=[]
  return now=>{
    if(last===undefined||now-last>1000||now<=last){
      spans.length=0
      start=last=now
      return
    }
    spans.push(now-last)
    last=now
    if(now-start>=1000){
      const {calls,triangles}=renderer.info.render
      const fps=Math.round(spans.length*1000/(now-start))
      // 平均で隠れるカクつきも見えるよう、遅い側の5%の境目を併記。端末内だけで計算。
      spans.sort((a,b)=>a-b)
      const p95=Math.round(spans[Math.ceil(spans.length*.95)-1])
      out.textContent=fps+' fps · p95 '+p95+'ms · '+calls+' draws · '+triangles+'△ · '+renderer.getPixelRatio().toFixed(2)+'×'
      start=now;spans.length=0
    }
  }
}
