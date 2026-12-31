// ?perf=2 のときだけ：実機の「自動しんだん」（ペンギンリロールの perfLab と同じ考え・しょーくん 12/31「襲撃が始まったときにかなりフレームレートが落ちる」）。
// 試合の間、約1秒ごとに「1つだけ止めた形」へ順に切りかえて、こまの速さをはかる。何まわりもして、止めた物ごとの fps を「しずか／襲撃」に分けて札に出す。
// ＝どれを止めると速くなるかで、その端末で重い所がわかる（作業場は GPU がソフト描画なので、実機でしか はかれない）。
// しんだんの間は遊びが変になる（敵や画面が1秒ずつ止まる）。画面収録しながら はからない（それだけで重くなる）。札をスクショで。
// main.js の frame() が off を見て、その こまだけ とばす。3D の倍率は しんだんの間 動かさない（pressure.js を呼ばない）。
const KINDS=[
  ['base','ふつう'],['fx','2Dの絵なし'],['hud','HUDなし'],['half','3D半分'],
  ['view','模型を止める'],['sim','しくみを止める'],['draw','3Dを描かない'],['snd','音なし']
]
const SPAN=1000,SETTLE=260

export function perfLab(renderer,app){
  const out=document.createElement('pre'),style=document.createElement('style')
  out.style.cssText='position:fixed;z-index:99;left:6px;top:calc(env(safe-area-inset-top,0px) + 6px);margin:0;padding:6px 8px;border-radius:8px;font:11px/1.35 ui-monospace,Menlo,monospace;color:#ffe9a8;background:#0c2038e8;pointer-events:none;white-space:pre'
  // HUD なし：3D と、この札と、2D の絵のほかを隠す（場所は そのまま＝レイアウトを動かさない）
  style.textContent='#app.labNoHud>:not(#stage):not(#battleFx):not(#opening){visibility:hidden!important}#app.labNoFx #battleFx{visibility:hidden!important}'
  document.head.append(style);document.body.append(out)
  const off={},stats={},fx=()=>app.classList
  let turn=0,round=0,at=0,frames=0,start=0,busy=0,tick0=0,full=0,raidSeen=0,calmSeen=0
  const median=a=>{if(!a.length)return '  -';const s=[...a].sort((x,y)=>x-y);return String(Math.round(s[s.length>>1])).padStart(3)}
  function enter(now){
    const key=KINDS[(turn+round)%KINDS.length][0]   // まわりごとに順番をずらす
    for(const k in off)off[k]=false
    if(key!=='base')off[key]=true
    fx().toggle('labNoHud',key==='hud');fx().toggle('labNoFx',key==='fx')
    const want=key==='half'?Math.max(.5,full*.5):full
    if(renderer.getPixelRatio()!==want)renderer.setPixelRatio(want)
    at=now;frames=0;start=0;busy=0;raidSeen=calmSeen=0
    return key
  }
  let key=null
  function show(){
    const rows=KINDS.map(([k,name])=>{
      const s=stats[k]||{}
      return name.padEnd(8,'　')+' '+median(s.calm||[])+'  '+median(s.raid||[])+(k==='base'?'  JS '+(s.js?(s.js.sum/s.js.n).toFixed(1):'-')+'ms':'')
    })
    out.textContent='しんだん '+(round+1)+'まわり目 · '+innerWidth+'×'+innerHeight+' ×'+(window.devicePixelRatio||1).toFixed(1)+' · 3D '+full.toFixed(2)+'\n'
      +'止めた物　　 しずか 襲撃（fps）\n'+rows.join('\n')
  }
  return {
    off,
    // 試合に入りなおしたとき：いまの倍率を「ふつう」として覚えなおす
    arm(){full=0;key=null},
    // こまの はじめに呼ぶ。raid＝襲撃の予告中か、敵がいる
    tick(now,raid){
      if(!full)full=renderer.getPixelRatio()
      if(key===null)key=enter(now)
      tick0=performance.now()
      raid?raidSeen++:calmSeen++
      if(now-at<SETTLE)return
      if(!start){start=now;frames=0;return}
      frames++
      if(now-at>=SPAN){
        const fps=frames*1000/(now-start),phase=raidSeen>=calmSeen?'raid':'calm',s=stats[key]??={}
        ;(s[phase]??=[]).push(fps)
        if(key==='base'&&frames){s.js??={sum:0,n:0};s.js.sum+=busy/frames;s.js.n++}
        if(++turn%KINDS.length===0)round++
        key=enter(now);show()
      }
    },
    // こまの おわりに呼ぶ（その こまの JS の時間）
    done(){if(start)busy+=performance.now()-tick0},
    stats
  }
}
