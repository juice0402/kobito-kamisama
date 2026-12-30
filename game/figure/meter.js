// ?perf=1 のときだけ。requestAnimationFrame の呼び出し数でなく実際に描いた枚数を数える。
export function meter(renderer){
  const out=document.createElement('output')
  out.style.cssText='position:fixed;bottom:env(safe-area-inset-bottom,0px);left:50%;transform:translateX(-50%);padding:5px 9px;border-radius:9px;color:#ffd45a;background:#102840ee;white-space:nowrap;z-index:6;font:700 12px monospace;pointer-events:none'
  document.body.append(out)
  let start,frames=0
  return now=>{
    start??=now
    if(now-start>=1000){
      const {calls,triangles}=renderer.info.render
      out.textContent=Math.round(frames*1000/(now-start))+' fps  '+calls+' draws  '+triangles+' △  '+renderer.getPixelRatio().toFixed(2)+'×'
      start=now;frames=0
    }
    frames++
  }
}
