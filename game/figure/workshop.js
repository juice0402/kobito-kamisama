// 時計仕掛けの城、宝箱型の出発口、設備とカプセル砲。
import {front,side,both,ink,navy,oak,brass,gold,lemon,red,mint,aqua,ivory,gear,TAU} from './shape.js'
const {sin,cos,PI}=Math
const blue='3072a0', tile='c02d40', stone='ffdea4'
export function castle(s){
  // 回転盤に載る木のお城。外周の塔を低くして裏側に抜ける姿も見せる。
  s.cyl(0,.158,0,4.75,.27,oak,null,.07,32)
  s.cyl(0,.322,0,4.64,.14,'de9c51',null,.045,32)
  s.cyl(0,.422,0,4.42,.15,stone,null,.032,32)
  s.box(0,1.07,0,3.32,1.3,2.46,ivory,.17)
  s.box(0,.64,0,3.57,.32,2.64,navy,.12)
  s.box(0,1.64,0,3.47,.28,2.5,blue,.1)
  s.cyl(0,2,-.25,2.32,2,ivory,null,.14,22)
  s.cyl(0,2.37,-.25,2.39,.14,stone,null,.03,22)
  s.cyl(0,2.98,-.25,2.46,.19,navy,null,.06,22)
  s.cyl(0,3.11,-.25,2.55,.14,gold,null,.03,22)
  s.cone(0,3.16,-.25,2.65,.57,1.09,tile,22)
  s.cone(0,3.52,-.25,2.09,.32,.91,red,22)
  // 棟瓦と軒の金具。城門の真上に段状に積む。
  for(const i of both)for(let j=0;j<5;j++){
    const u=1.201-.185*j
    s.box(i*u,3.262+j*.218,u-.25,.154,.172,.15,j%2?'f77545':gold)
    s.box(i*.912,.828,1.359,.094,.132,.082,lemon)
  }
  // 屋根の塗り分けとリブ。遠くても針、歯車、旗の順で動きが読める。
  for(let j=0;j<12;j++){
    const a=j*TAU/12
    s.cyl(1.163*sin(a),3.343,-.25+1.163*cos(a),.056,.493,'ff8461',[-.747,a,0],0,5)
    s.ball(1.16*sin(a),2.854,-.25+1.16*cos(a),.193,.177,.192,lemon,null,6)
  }
  s.cyl(0,4.46,-.25,.35,.16,gold)
  s.cyl(0,4.96,-.25,.075,1,brass)
  s.ball(0,5.46,-.25,.203,.211,.203,lemon)
  for(const a of both){
    const x=a*1.51
    for(const b of both){
      const z=b*.965,h=b<0?2.38:1.69
      s.cyl(x,.4+h/2,z,1.03,h,ivory,null,.065,14)
      s.cyl(x,.583,z,1.12,.33,navy,null,.04,14)
      s.cyl(x,.816,z,1.062,.105,gold,null,.023,14)
      s.cyl(x,h+.31,z,1.14,.245,blue,null,.032,14)
      s.cyl(x,h+.439,z,1.19,.102,lemon,null,.025,14)
      s.cone(x,h+.48,z,1.33,.115,.97,blue,14)
      s.cone(x,h+.73,z,1.06,.106,.8,'4398c5',14)
      s.ball(x,h+1.54,z,.217,.228,.217,gold)
      for(let j=0;j<4;j++){
        const u=j*PI/2
        s.box(x+sin(u)*.498,h-.17,z+cos(u)*.498,.243,.48,.115,navy,.055,[0,u,0])
        s.box(x+sin(u)*.554,h-.166,z+cos(u)*.554,.123,.32,.041,lemon,.02,[0,u,0])
      }
    }
    // 門の縁取りとランプ。
    s.box(a*.814,1.15,1.332,.27,.67,.23,brass,.05)
    s.ball(a*.814,1.37,1.48,.275,.325,.28,lemon)
    for(let j=0;j<3;j++)s.box(a*(.32+j*.29),1.9,1.15,.22,.39,.3,ivory,.05)
  }
  for(const a of both){
    s.box(a*.908,1.086,1.325,.347,.863,.052,'cc2944',.012)
    s.cyl(a*.908,.944,1.369,.195,.039,gold,front,0,6)
    s.cyl(a*.908,.944,1.392,.086,.038,ink,front,0,6)
  }
  s.box(0,.97,1.312,1.21,1.36,.29,oak,.14)
  s.cyl(0,1.365,1.313,1.202,.275,oak,front,.05,18)
  s.cyl(0,1.305,1.477,.941,.136,ink,front,.029,18)
  s.box(0,.858,1.488,.938,.97,.146,ink,.042)
  for(let i=0;i<3;i++)s.box(0,.371-i*.104,1.672+i*.25,1.32+i*.123,.165,.32,'d9954d',.047)
  s.box(0,.473,1.697,.93,.051,.354,red,.021)
  for(const a of both)s.box(.408*a,.501,1.697,.056,.022,.319,gold,0)
  // 表の時計と背面の蒸気筒。
  s.cyl(0,2.535,.954,1.226,.276,navy,front,.062,24)
  s.cyl(0,2.535,1.077,1.133,.142,gold,front,.028,24)
  s.cyl(0,2.535,1.158,.927,.051,ivory,front,.016,24)
  for(let i=0;i<12;i++){
    const u=i*TAU/12
    s.box(.395*sin(u),2.535+.395*cos(u),1.187,.041,i%3?.056:.105,.02,ink,0,[0,0,-u])
  }
  for(const a of both){
    s.cyl(a*.639,2.183,-1.26,.372,1.714,tile)
    s.cyl(a*.639,3,-1.26,.47,.32,navy)
    s.cyl(a*.639,3.164,-1.26,.372,.027,ink)
  }
}
export function hands(s){
  s.box(0,.163,0,.053,.359,.044,ink,.02)
  s.box(.096,.065,0,.261,.062,.043,ink,.02,[0,0,.62])
  s.cyl(0,0,.027,.129,.067,red,front)
}
export function flag(s){
  for(let i=0;i<6;i++){
    const z=sin(i*.96)*.082
    s.box(.09+.15*i,.024*sin(1.23*i),z,.177,.508-.026*i,.103,i?red:lemon,.017)
  }
  s.cyl(.388,0,.134,.257,.058,lemon,front,0,8)
}
export function chest(s,color,lid){
  if(lid){
    s.box(0,.168,.88,2.66,.44,1.87,color,.15)
    s.box(0,.361,.88,2.57,.146,1.69,color,.07)
    for(const a of both)s.box(a*.934,.219,.88,.201,.489,1.89,gold,.085)
    gear(s,0,.213,1.854,.26)
    s.cyl(0,.447,.88,1.04,.081,ink,null,.02,16)
    s.ring(0,.481,.88,.441,.051,lemon,null,16)
    s.cone(0,.476,.88,.46,0,.39,aqua,6)
    return
  }
  s.box(0,.309,0,2.5,.487,1.757,navy,.12)
  for(const a of both){
    s.box(0,.735,.803*a,2.551,.833,.218,color,.054)
    s.box(a*1.171,.735,0,.21,.831,1.683,color,.046)
    s.box(a*.934,.746,0,.218,.873,1.88,gold,.081)
    for(const b of both)s.cyl(a*.933,.706,.947*b,.102,.066,ivory,front,0,7)
  }
  s.box(0,.909,.939,.38,.398,.162,ink,.056)
  s.cyl(0,.957,1.028,.147,.071,lemon,front,0,8)
}
const paint=['ffd45a','ee543a','68d8f2','8edefe','f97832','79be73','b490ee','3594c8']
export function gunBase(s,type){
  if(type===-1){
    s.box(0,.172,0,.796,.292,.697,'cf854a',.063)
    for(const x of both)s.box(x*.264,.403,0,.175,.49,.632,red,.054)
    return
  }
  s.cyl(0,.127,0,1.019,.226,ink,null,.063,14)
  s.cyl(0,.245,0,.975,.182,type?gold:red,null,.041,14)
  s.cone(0,.296,0,.86,.614,.282,type?navy:ivory,12)
  for(let i=0;i<6;i++){
    const u=TAU*i/6
    s.box(.44*sin(u),.322,.44*cos(u),.095,.145,.126,lemon,0,[0,u,.24])
  }
}
export function turret(s,type){
  const c=type<0?oak:type?paint[type-1]:aqua
  if(type===-1){
    s.box(0,0,.12,.293,.255,.96,'efb474',.055)
    s.box(0,.053,.374,.871,.138,.113,oak,.047)
    for(const i of both)s.box(i*.17,.084,.12,.052,.072,.629,lemon,0,[0,i*.6,0])
    return
  }
  s.plate(0,0,-.087,[3,4,5,5,5,5,5,5,4,3],.532,.082,c)
  s.plate(0,.294,-.102,[2,3,4,4,4,4,3,2],.106,.081,c)
  for(const i of both)s.box(i*.182,.319,-.113,.086,.101,.377,type?gold:navy)
  s.box(0,-.264,-.143,.593,.149,.417,navy)
  s.cyl(0,0,0,.51,.842,navy,side,.043,12)
  for(const i of both){
    s.cyl(.43*i,0,0,.312,.09,lemon,side,.026,8)
    s.cyl(.484*i,0,0,.152,.04,ink,side,0,6)
  }
  const n=type===1?2:1
  for(let i=0;i<n;i++){
    const x=n===1?0:(i-.5)*.27,d=n===2?.221:type===8?.253:.415,z=type===8?.87:.665
    s.cyl(x,.025,.375,d,.65,navy,front,.033,9)
    s.cyl(x,.025,z,d*1.2,.244,c,front,.026,10)
    s.cyl(x,.025,z+.119,d*.813,.048,ink,front,0,10)
  }
  if(type===3){
    for(let j=0;j<3;j++)s.cyl(0,.344+j*.104,0,.374-j*.048,.082,j===1?navy:aqua)
    s.box(0,.609,0,.132,.12,.132,lemon)
  }
  if(type===4)for(const i of both){
    s.box(i*.224,.34,.03,.094,.304,.099,ivory)
    s.box(i*.224,.392,.03,.231,.08,.086,'9efaff')
  }
  if(type===5)for(const i of both){
    s.cyl(i*.332,.161,-.202,.248,.637,red)
    s.cyl(i*.332,.512,-.202,.123,.12,lemon)
  }
  if(type===7)s.box(0,.363,.372,.131,.086,.557,mint)
  if(type===6||type===7)for(const i of both)s.box(i*.35,0,.34,.73,.136,.137,oak,.031,[0,i*.49,0])
  if(type===8)s.cyl(0,.368,-.03,.213,.55,ink,front)
}
export function trap(s,i){
  s.box(0,.104,0,.813,.164,.812,ink)
  for(const a of both)s.box(a*.221,.182,0,.103,.095,.814,lemon)
  for(let j=0;j<3;j++)s.box(0,.221+j*.088,0,.451,.081,.121,'b3dcf7',0,[0,0,j%2?-.293:.293])
  const color=[gold,red,aqua,'ee77d1'][i]
  s.plate(0,.427,0,[3,4,4,4,4,4,4,3],.158,.114,color)
  s.box(0,.502,0,.629,.074,.612,ivory)
  if(i===2)s.cone(0,.54,0,.464,0,.546,'66d7ff')
  else if(i===1){
    s.cyl(0,.613,0,.32,.284,red)
    s.cone(0,.733,0,.431,0,.263,lemon)
  }else if(i===3){
    for(const a of both)s.box(a*.137,.717,0,.141,.417,.135,color,0,[0,0,-a*.175])
  }else for(const a of both)s.box(a*.127,.557,0,.329,.077,.119,gold,0,[0,-a*.524,0])
}
const paints={4:lemon,5:'f38f39',7:blue,8:red,9:aqua,10:'c17ed6',11:lemon,12:oak,14:mint,15:'f9ac48',
  16:'50ce8c',17:'ae79ee',21:red,22:blue,23:'ec858c',26:mint}
export function facility(s,id){
  if(id===13){
    for(const i of both){
      s.box(0,.408,i*.454,1.866,.373,.166,navy,.057)
      for(let j=-2;j<=2;j++)s.cyl(j*.355,.409,i*.549,.195,.077,lemon,front,0,8)
    }
    for(let j=-2;j<=2;j++)s.cyl(j*.355,.493,0,.364,.838,'7494ae',front)
    return
  }
  const color=paints[id]||blue
  s.cyl(0,.18,0,1.253,.281,navy,null,.075,14)
  s.cyl(0,.349,0,1.074,.166,color)
  if([11,12,17,23,26].includes(id)){
    s.box(0,.716,0,.985,.817,.94,ivory,.109)
    s.box(0,1.103,0,1.115,.235,1.036,color,.081)
    for(const i of both){
      s.cyl(i*.262,1.265,-.241,.241,.559,navy)
      s.cyl(i*.262,1.537,-.241,.273,.129,color)
      s.box(i*.21,.784,.459,.321,.344,.092,id===26?red:blue,.037)
    }
    if(id===23)s.box(0,1.441,.024,.433,.431,.433,lemon)
    if(id===26){
      s.box(0,1.419,.066,.341,.115,.114,red)
      s.box(0,1.419,.066,.114,.341,.115,red)
    }
    if(id===12)for(let j=0;j<3;j++)s.box(0,1.18+j*.097,.141,.827,.071,.513,j%2?brass:oak)
    if(id===17)for(const a of both)s.box(a*.186,1.357,.124,.25,.302,.251,'cb91ed')
    if(id===11)s.ring(0,1.493,.19,.29,.069,lemon,front)
  }else if(id===5){
    for(const i of both)s.box(i*.426,.92,0,.153,1.24,.33,navy,.054)
    s.box(0,1.499,0,1.112,.37,.571,color,.074)
    s.cone(0,.406,0,.058,.435,.814,'90b8ca')
  }else{
    s.cone(0,.362,0,.82,.472,.79,ivory,10)
    s.cyl(0,1.106,0,.826,.196,navy)
    if(id===4){
      s.cyl(0,1.453,0,.643,.635,'ffe173')
      for(const a of both)for(const d of both)s.box(.26*a,1.46,.26*d,.061,.672,.06,brass)
      s.cone(0,1.76,0,1.119,.16,.45,red)
      s.box(0,2.245,0,.131,.149,.139,gold)
    }else if(id===7){
      s.cyl(0,1.468,0,1.037,.515,color,front,.069,16)
      s.cyl(0,1.468,.278,.899,.099,lemon,front,.027,16)
      s.cyl(0,1.468,.351,.772,.061,ivory,front,.022,16)
    }else if(id===8||id===10||id===21){
      for(const i of both)s.box(i*.317,1.493,0,.279,.83,.351,color,.057,[0,0,i*.21])
      s.cyl(0,1.198,0,.9,.238,gold)
      if(id!==21)s.ball(0,1.505,.173,.418,.404,.412,color)
      if(id===21)for(const a of both)s.box(a*.399,1.888,0,.288,.152,.372,'c9e5f6')
      if(id===10)s.box(0,1.64,.32,.529,.063,.498,lemon)
      if(id===8)for(const a of both)s.box(a*.136,1.526,.362,.122,.084,.074,ink)
    }else if(id===16){
      s.cyl(0,1.523,0,.713,.836,mint)
      s.cyl(0,1.974,0,.377,.145,ink)
    }else{
      s.ball(0,1.421,0,.649,.661,.655,color)
      s.ring(0,1.457,0,.479,.057,lemon,front)
      if(id===9||id===15)s.ring(0,1.501,0,.658,.045,color,front,16)
      if(id===22)s.box(0,1.871,0,1.388,.122,.149,navy,.036)
    }
  }
}
