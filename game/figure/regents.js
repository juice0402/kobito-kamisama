// 一体分だけ成形。戦場の近景・全景とコレクションで同じ関節を使う。
import {T} from '../../engine/core.js'
import {Shape,gear,front,side,both,ink,ivory,gold,lemon,brass,navy,aqua,red,mint} from './shape.js'
import {makeKing} from './king.js'

const {sin,cos,max,abs,PI}=Math
const frost='b4ecff',fur='faf0d5',rose='ff8b9b',plum='835190',teal='10867f',coal='364261'
function face(s,d,y,z,c=ink){
  for(const i of both){
    s.ball(i*d,y,z,.243,.315,.17,c,null,10)
    s.ball(i*d-.036,y+.059,z+.071,.081,.096,.058,'ffffff',null,6)
  }
}
function teddy(b,h,paw,boot,far){
  b.ball(0,0,0,2.27,2.16,1.99,'67bbeb',null,far?10:18)
  b.ball(0,-.12,.564,1.57,1.5,1.024,frost,null,12)
  b.cyl(0,.55,0,2.23,.35,plum,null,.134,16)
  b.ball(0,.47,-1.018,1.35,.411,.348,rose)
  b.ball(0,-.49,-.985,.654,.654,.634,fur)
  h.ball(0,0,.031,2.45,1.946,1.986,fur,null,far?12:20)
  for(const i of both){
    h.ball(i*.921,.586,0,.832,.822,.511,fur,null,12)
    h.ball(i*.921,.586,.202,.537,.533,.184,rose)
    h.ball(i*.752,-.235,.793,.299,.159,.118,rose)
    b.ball(i*.324,.532,1.049,.766,.474,.384,plum,[0,0,i*.19])
    if(!far)for(let j=0;j<3;j++)h.box(i*(.796+j*.062),.126-j*.084,.744,.126,.038,.047,'cc9566',.01,[0,i*.642,i*.3])
  }
  paw.ball(0,-.412,0,.91,1.131,.945,fur,null,12)
  paw.ball(0,-.497,.398,.479,.414,.191,rose)
  for(let j=-1;j<=1;j++)paw.ball(j*.198,-.199,.391-abs(j)*.05,.133,.148,.124,rose,null,6)
  boot.ball(0,0,.124,1.104,.867,1.22,fur,null,12)
  boot.cyl(0,.216,.021,1.053,.19,plum)
  b.cyl(0,.528,1.242,.285,.185,lemon,front)
  h.ball(0,-.262,.862,.956,.646,.493,'efc28f',null,14)
  h.ball(0,-.132,1.106,.334,.249,.17,ink)
  face(h,.524,.065,.922)
  h.cyl(0,.845,0,1.112,.278,gold,null,.06,16)
  for(let j=0;j<6;j++){
    const a=j*PI/3
    h.cone(.389*sin(a),1.109,.389*cos(a),.323,.052,.524,j%2?lemon:aqua,6)
    h.ball(.389*sin(a),1.381,.389*cos(a),.13,.13,.13,ivory,null,6)
  }
}
function dinosaur(b,h,paw,boot,far,tail,jaw){
  b.box(0,-.015,0,2.29,2.025,1.876,teal,.374)
  b.box(0,-.054,.816,1.692,1.649,.573,lemon,.24)
  for(let j=0;j<3;j++){
    b.box(0,-.478+j*.39,1.092,1.276,.069,.052,brass)
    tail.box(0,-.377-j*.105,-.24-j*.491,1.36-j*.372,1.029-j*.212,.978,teal,.161)
    tail.cone(0,.246-j*.224,-.301-j*.504,.736-j*.107,.039,.865-j*.175,red,5,[-.383,0,0])
  }
  h.box(0,.09,-.037,2.305,1.526,1.789,mint,.339)
  jaw.box(0,0,.59,1.932,.476,1.326,ivory,.18)
  h.box(0,-.241,1.013,1.975,.269,1.267,ink,.101)
  h.box(0,.112,1.079,2.113,.763,1.252,'6fd734',.242)
  for(const i of both){
    h.ball(i*.558,.374,1.578,.238,.179,.192,ink)
    h.ball(i*.629,.529,.685,.689,.773,.363,ivory,null,far?8:14)
    h.box(i*.602,.863,.643,.789,.162,.333,teal,.073,[0,0,i*.259])
    h.cyl(i*.591,.892,-.153,.52,.224,teal)
    if(!far)h.cyl(i*1.131,.1,-.227,.411,.109,lemon,side,0,8)
  }
  for(let j=-2;j<=2;j++)h.cone(j*.368,-.282,1.648,.241,.031,.291,ivory,5,[PI,0,0])
  face(h,.563,.498,.866)
  for(let j=0;j<3;j++)h.cone(0,.906-j*.168,.048-j*.481,.663,.03,.72,red,4,[-.22,0,0])
  paw.box(0,-.173,.16,.604,.713,.917,mint,.186)
  boot.box(0,.092,.143,1.153,.986,1.467,teal,.214)
  for(let j=-1;j<=1;j++){
    paw.cone(.17*j,-.242,.643,.181,.037,.286,lemon,6,front)
    boot.cone(.318*j,-.119,.91,.316,.049,.511,ivory,6,front)
  }
}
function engine(b,h,wheel,base,far){
  b.box(0,-.48,0,2.53,.665,2.92,red,.187)
  b.box(0,-.624,1.425,2.754,.574,.314,gold,.127)
  b.cyl(0,.32,.429,2.067,2.086,navy,front,.114,far?10:20)
  b.box(0,.651,-.822,2.259,2.334,1.201,red,.24)
  b.box(0,1.894,-.868,2.694,.306,1.588,ink,.124)
  b.box(0,1.131,-1.439,1.622,.777,.12,coal,.057)
  for(const i of both){
    b.box(i*1.11,1.137,-.824,.123,.842,.684,ink,.059)
    b.box(i*1.174,1.127,-.853,.076,.651,.48,aqua,.032)
    b.cyl(i*.954,-.433,1.612,.372,.299,ink,front)
    b.cyl(i*.954,-.433,1.795,.283,.11,lemon,front)
    b.cyl(i*.769,1.408,-.095,.288,.962,brass)
    b.cyl(i*.769,1.974,-.095,.412,.273,lemon)
  }
  h.cyl(0,0,0,2.091,.282,brass,front,.08,16)
  h.cyl(0,0,.153,1.844,.285,lemon,front,.061,18)
  h.cyl(0,0,.294,1.593,.187,ivory,front,.05,18)
  face(h,.364,.098,.388)
  for(const i of both)h.box(i*.364,.39,.393,.535,.117,.129,ink,.053,[0,0,i*.341])
  h.box(0,-.359,.387,.658,.166,.073,ink,.037)
  h.cone(0,1.322,-.743,.58,1.04,.867,coal,12)
  h.cyl(0,1.749,-.743,1.089,.244,red)
  h.cyl(0,1.902,-.743,.831,.109,ink)
  wheel.cyl(0,0,0,1.431,.374,ink,side,.08,far?10:18)
  for(const i of both){
    wheel.cyl(i*.19,0,0,1.191,.148,red,side)
    wheel.cyl(i*.301,0,.32,.342,.221,gold,side)
    if(!far)for(let j=0;j<3;j++)wheel.box(i*.26,0,0,.051,.114,1.027,brass,0,[j*PI/3,0,0])
  }
  base.box(0,0,0,1.949,.441,2.424,coal,.14)
  for(let j=-2;j<=2;j++)base.box(j*.377,-.015,1.591,.268,.198,1.023,ink,.042,[.32,0,0])
}
export function makeRoyal(id,far=false){
  if(!id)return makeKing(far)
  const root=new T.Group(),parts=[]
  const block=()=>new Shape(far?.25:.141,far?6:14)
  function joint(parent,x,y,z,g=block()){
    const o=new T.Group()
    parent.add(o);o.position.set(x,y,z);o.g=g
    parts.push({shape:g,matrix:o.matrixWorld})
    return o
  }
  const train=id===3
  const body=joint(root,0,1.463,0),head=joint(body,0,train?.307:1.184,train?1.421:.054)
  const hand=block(),foot=block()
  const sculpt=[teddy,dinosaur,engine][id-1]
  const tail=id===2&&joint(body,0,0,-.9),jaw=id===2&&joint(head,0,-.455,.26)
  sculpt(body.g,head.g,hand,foot,far,tail?.g,jaw?.g)
  const arms=both.map(i=>joint(body,i*(train?1.255:1.272),train?-.719:.178,train?.617:.211,hand))
  const feet=train?[joint(root,0,.513,0,foot)]:both.map(i=>joint(root,i*.615,.463,.042,foot))
  const rear=train?both.map(i=>joint(body,i*1.255,-.719,-.852,hand)):[]
  const rotor=joint(body,0,train?.645:.14,train?-1.634:-1.145)
  gear(rotor.g,0,0,0,.424,gold,far?5:9)
  rotor.rotation.y=PI
  function pose(t,phase,gait,action,yaw,move=0,f=0){
    const swing=sin(phase)*gait,wind=sin(PI*Math.min(1,action/.675))
    const impact=max(0,sin(PI*Math.min(1,(action-.591)/.61)))
    root.rotation.y=yaw
    body.position.y=1.463+(train?.028:.091)*abs(swing)+wind*.159-impact*.187
    body.rotation.set(impact*.218-wind*.205,train?0:swing*.127,swing*(train?.03:.073))
    head.rotation.set(.048*sin(t*3)+impact*.315,-swing*.061,-swing*.038)
    if(tail){
      tail.rotation.y=.34*swing+(move===7?wind*1.09-f*.73:0)
      jaw.rotation.x=.069+.053*swing+(move===3?.58*wind:.31*impact)
      if(move===3){head.rotation.x+=wind*.51;body.rotation.x+=.24*wind+.19*f}
    }
    if(move===2)body.position.y-=.41*wind
    rotor.rotation.z=-t*2.26
    for(let j=0;j<2;j++){
      const i=j*2-1
      if(train){
        arms[j].rotation.x=rear[j].rotation.x=phase*1.32+f*12.57
      }else{
        feet[j].position.set(i*.615,.463+max(0,cos(phase)*i)*gait*.246,.042+i*swing*.284)
        arms[j].rotation.set(swing*i*.442-wind*1.76+impact*.328,0,i*(.261+wind*.326))
      }
    }
    root.updateMatrixWorld(true)
  }
  return {parts,pose}
}
