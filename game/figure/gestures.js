// 1画面ごとのポーズ。動きの始点は操作成功・発射・積み降ろしの実績だけ。
// s.t を使うので一時停止中に先に動かない。写し・入力・追従座標には戻さない。
const {sin,cos,PI,min,max,atan2,hypot}=Math
const unit=x=>max(0,min(1,x))
const pulse=(t,start,width)=>t<=start||t>=start+width?0:sin(PI*(t-start)/width)
const gap=(a,b)=>atan2(sin(a-b),cos(a-b))
export function gestures(){
  const pets=Array.from({length:8},()=>({})),b=pets[0]
  const hand={pets,step,reset,press}
  let last,load,kind,begin,work,haul,drop,first,frame,owner,lastTime
  function reset(){
    begin=work=haul=drop=-10
    last=frame=owner=kind=b.from=undefined
    first=true;hand.side=1
    for(const m of pets){m.start=-10;m.aim=m.kick=0}
  }
  reset()
  // 1台だけ、置いた場所で縮んでから定位置へ。持ち上げや移設前の影には掛けない。
  function press(o){
    return o.x===hand.x&&o.y===hand.y&&Boolean(o.pilot)===(kind!=='gun')?hand.settle:0
  }
  function step(sim,digs,still){
    const {s,home}=sim,{t,aides:a,bv:v}=s
    if(owner!==sim||t<lastTime)reset()
    owner=sim;lastTime=t
    const loaded=v.st===2&&v.carry>0
    if(still){
      reset()
      return
    }
    for(const e of s.ev){
      if(e.k==='build'&&e.place){
        begin=t;kind=e.place;hand.x=e.x;hand.y=e.y
      }else if(e.k==='hit'||e.k==='pop'){
        work=t;hand.pop=e.k==='pop';hand.side*=-1
      }
    }
    const age=t-begin,gun=kind==='gun',lift=gun?.32:.25
    hand.kind=kind
    hand.raise=pulse(age,0,lift)
    hand.land=pulse(age,lift-.02,.18)
    hand.settle=.37*pulse(age,-.045,.147)-.14*pulse(age,.102,.161)+.047*pulse(age,.263,.1)
    hand.dig=age>.4?pulse(t-work,0,hand.pop?.32:.249):0
    // 発射した本人だけを標的に向ける。同じ弾を再描画しても振り直さない。
    if(s.shots[0]!==frame){
      frame=s.shots[0]
      for(const h of s.shots){
        if(h.buddy===undefined)continue
        const m=pets[h.buddy]
        m.start=t;m.aim=atan2(h.ex-h.x,h.ey-h.y)
      }
    }
    for(const m of pets){
      const dt=t-m.start
      m.kick=unit(1-dt/.224)**2-.24*pulse(dt,.11,.186)
      m.lock=unit(1-(dt-.22)/.23)
    }
    const alarm=a.scout
    pets[2].watch=alarm?max(unit(1-(t-alarm.time)/.53),unit(((alarm.leap||0)-t)/.36)):0
    pets[2].jump=0
    pets[3].sprint=max(a.runEnd,a.dashEnd)>t?1:0
    const h=a.honey
    pets[4].mark=h?1:0
    pets[4].target=h?.e
    pets[5].pull=a.trunk?pulse(t,a.trunk.until-.35,.35):0
    pets[6].flare=a.prick?pulse(t,a.prick.until-.28,.28):0
    // 先に届いたネジは飛んでいる位置から受け取る。荷が減っていない空振りの帰りは無反応。
    if(loaded){
      if(!first&&!last){
        haul=t;b.angle=v.f||0;b.from=digs.collect(sim,v)
      }
      load=v.carry;b.res=v.res
    }else if(last){
      drop=t;b.n=load;b.dx=home.x-v.x;b.dz=home.y-v.y
      b.x=v.x;b.z=v.y;b.out=v.f||0
    }
    first=false;last=loaded
    b.pick=unit((t-haul)/.43);b.give=unit((t-drop)/.41)
    b.reach=0
    if(v.st===1&&s.piles[v.node]){
      const n=sim.resNodes[v.node]
      b.reach=unit(1-hypot(v.x-n.x,v.y-n.y)/1.55)
    }
    if(loaded)b.reach=unit(1-b.pick*3.2)
    b.lift=loaded&&b.pick<1?sin(PI*b.pick):0
    b.toss=b.give<1?sin(PI*b.give):0
    return hand
  }
  return hand
}

export function poseAngle(m,face){
  if(!m)return face
  if(m.pick<1)return face+gap(m.angle,face)*unit(1-m.pick*1.62)
  if(m.give<1)return face+gap(m.out,face)*unit(1.47-m.give*1.63)
  return face+gap(m.aim,face)*m.lock
}

// カゴのネジは2列に積む。最後の1本まで同じ型で、受け取りと納品で数を変えない。
function bolt(s){
  s.cyl(0,0,0,.157,.42,'6e93b4',null,0,6)
  for(const y of [-.149,-.043,.068])s.cyl(0,y,0,.226,.056,'b8d2df',[.11,0,.13],0,6)
  s.cyl(0,.22,0,.359,.14,'e6f7ff',null,0,6)
  s.box(0,.297,0,.251,.018,.052,'33496c')
  s.box(0,.295,0,.045,.017,.202,'33496c')
}
function gear(s){
  s.cyl(0,0,0,.411,.125,'e49839',null,0,8)
  s.cyl(0,.063,0,.16,.018,'704428',null,0,6)
  for(let i=0;i<8;i++)s.box(.223*sin(i*PI/4),0,.223*cos(i*PI/4),.11,.128,.117,'ffce63',0,[0,i*PI/4,0])
}
export function freight(p,b,m,n,res,x,z,w){
  const give=!n&&b.give<1
  if(!give&&!n)return
  const count=give?b.n:n,rare=(give?b.res:res)>=2
  const key=rare?'parcelGear':'parcelBolt',build=rare?gear:bolt
  // 飛び出した荷は拠点へ。帰りのビーバーが方向転換しても引き戻さない。
  if(give)p.at(x+b.x-m.x,0,z+b.z-m.y)
  for(let i=0;i<count;i++){
    const u=give?b.give:unit((b.pick-.022*i)/(1-.022*i))
    const off=count===1?0:(i%2?.18:-.18),row=i>>1
    const height=1.173+row*.264+(1+row)*.019*w
    const size=count<2?1.13:.86
    if(give){
      const r=1-u,dx=off*cos(b.out)-.36*sin(b.out),dz=-off*sin(b.out)-.36*cos(b.out)
      p.add(key,build,dx*r+b.dx*u,height*r+1.36*u+1.28*sin(u*PI),dz*r+b.dz*u,
        b.out+u*4,size*min(1,4*r),.85+u*4,i*.32)
      continue
    }
    // その場で前足ですくって頭上を通し、荷台に収める。
    const lift=unit((u-.13)/.87),e=lift*lift*(3-2*lift)
    const arc=sin(PI*lift),turn=rare?.23:1.07
    if(i===0&&b.from&&u<.19){
      const f=1-u/.19,dx=b.from[0]-m.x,dz=b.from[2]-m.y,c=cos(b.angle),s=sin(b.angle)
      p.add(key,build,(c*dx-s*dz)*f+off*(1-f),b.from[1]*f+.53*(1-f),
        (s*dx+c*dz)*f+.733*(1-f),0,size,turn)
    }else{
      p.add(key,build,off+.45*arc,.53+(height-.53)*e+1.027*arc,
        .733-1.101*e+.069*arc,.19*i+arc*2,size*(1+.45*arc),turn+arc*2.36,.12*w+.31*arc)
    }
  }
}
