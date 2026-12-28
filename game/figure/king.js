// TinKing-3D.mp4 右側。元試作の骨格・比率を保ち、画面上の大きさ別に分割数を落とす。
import { T } from '../../engine/core.js'
import {Shape,TAU} from './shape.js'
const {PI,sin,cos,abs,max,min}=Math
const G='ffaf14',Y='ffdb57',O='b55613',R='e12a30',D='971c30',C='24d7df',B='193357',S='427499',N='101c32',W='fff2d3',L='d6dbca',P='ffa969',F='ffbe86',TAN='a95624'
const front=[PI/2,0,0]
function cog(s,r,n,z,col=G){
 s.cyl(0,0,z,1.71*r,.16,col,front,.023,28)
 for(let i=0;i<n;i++){
  const a=i*TAU/n
  s.box(sin(a)*r*.89,cos(a)*r*.89,z,r*.32,r*.32,.161,col,.022,[0,0,-a])
 }
 s.cyl(0,0,z+.088,1.16*r,.08,B,front)
 s.cyl(0,0,z+.14,.71*r,.09,O,front)
 s.cyl(0,0,z+.19,.56*r,.094,Y,front,.012,8)
}
function crown(h){
 h.cyl(0,.63,0,2.13,.88,R,null,.14,36)
 h.ball(0,1.03,0,1.85,.63,1.85,'bf1c39')
 h.cyl(0,.45,0,2.33,.18,O)
 h.cyl(0,.54,0,2.41,.1,Y)
 h.cyl(0,.77,0,2.31,.39,G)
 h.cyl(0,.984,0,2.38,.096,Y)
 h.ball(0,1.36,0,.29,.27,.29,Y)
 for(let i=0;i<10;i++){
  let a=TAU*i/10,x=sin(a),z=cos(a),t=i%2?.12:0
  h.box(x*1.045,1.16-t*.5,z*1.045,.324,.63-t,.224,G,.069,[0,a,0])
  h.ball(x*1.05,1.48-t,z*1.05,.266,.26,.266,Y,null,12)
  if(!h.far)h.cyl(1.156*x,.77,1.156*z,.308,.07,O,[PI/2,a,0],.02,12)
  h.ball(1.19*x,.77,1.19*z,.235,.263,.158,i%2?'ef293d':C,[0,a,0],12)
  if(!h.far)h.ball(1.24*x-.033*z,.817,1.24*z+.033*x,.063,.063,.063,W,null,8)
 }
}
function face(h){
 h.cyl(0,0,0,2.015,1.12,F,null,.215,40)
 h.cyl(0,-.26,0,1.874,.69,'eb895b',null,.15)
 h.ball(0,-.028,-.515,2.053,1.01,1.212,L)
 for(let a of [-1,1]){
  h.ball(a*1.021,-.093,0,.406,.527,.485,P)
  h.ball(a*.91,-.27,-.345,.485,.635,.714,W)
  h.ball(a*.786,-.369,-.718,.5,.595,.52,W)
  h.ball(a*.7,-.209,.718,.26,.153,.082,'f37d59',[0,a*.68,0])
  h.ball(a*.39,-.033,.927,.178,.267,.124,N,[0,a*.34,0])
  h.ball(a*.39-.017,.022,.987,.048,.052,.031,W,null,8)
  h.box(a*.403,.19,.93,.493,.145,.14,'47202b',.058,[0,a*.38,a*.31])
  h.ball(.357*a,-.425,1.019,.92,.384,.466,W,[0,a*.23,-a*.18])
  h.ball(.738*a,-.401,.917,.455,.26,.326,W,[0,.196*a,.44*a],12)
 }
 h.ball(0,-.232,1.073,.381,.334,.329,'ff9962')
 crown(h)
}
function armor(b){
 b.cyl(0,0,0,1.795,1.277,R,null,.16,32)
 b.cyl(0,.58,0,1.761,.17,D)
 b.cyl(0,-.42,0,1.87,.32,N)
 b.cyl(0,-.644,0,1.91,.139,G)
 b.box(0,-.42,.93,.553,.339,.126,G)
 b.box(0,-.42,1,.358,.185,.05,B)
 for(let a of [-1,1]){
  for(let i=0;i<3;i++)b.ball(.61*a,.378-.234*i,.697,.116,.116,.105,Y,null,10)
  b.ball(a*1.015,.381,0,.955,.511,1.062,G)
  b.cyl(a*1.06,.33,0,.925,.164,Y)
  if(!b.far)for(let j=0;j<6;j++){
   b.cyl(a*(1.09+.357*sin(j*PI/5)),.176,.372*cos(j*PI/5),.127,.305,G,null,.025,10)
  }
 }
 // Battery hatch and winding stem on the back
 b.box(0,.002,-.866,1.336,1.037,.311,N,.117)
 b.box(0,.002,-1.014,1.177,.872,.106,S,.05)
 for(let a of [-1,1])for(let b1 of [-1,1])
  b.cyl(a*.483,b1*.34,-1.082,.092,.06,Y,front,.01,8)
 b.cyl(0,.061,-1.128,.653,.197,G,front)
 b.cyl(0,.061,-1.265,.37,.249,N,front)
 b.cyl(0,.061,-1.49,.216,.436,G,front)
}
class Mold extends Shape {
 constructor(far){super();this.far=far}
 ball(x,y,z,w,h,d,c,rot){
  super.ball(x,y,z,w,h,d,c,rot,this.far?5:w<.32?5:w<.8?7:10)
 }
 cyl(x,y,z,w,h,c,rot,r=.035,n=16){
  super.cyl(x,y,z,w,h,c,rot,this.far||w<.79||h<.22?0:r,Math.min(n,this.far?7:w<.42?6:w<1?9:16))
 }
 box(x,y,z,w,h,d,c,r,rot){
  super.box(x,y,z,w,h,d,c,this.far||Math.min(w,h,d)<.19?0:r,rot)
 }
 ring(x,y,z,r,t,c,rot){super.ring(x,y,z,r,t,c,rot,this.far?6:10)}
}
function model(far){
 let bones=[]
 function bone(parent,x,y,z){
  let o=new T.Group;parent.add(o);o.position.set(x,y,z);o.g=new Mold(far);bones.push(o);return o
 }
 const root=new T.Group,body=bone(root,0,1.45,0),head=bone(body,0,1.109,0)
 face(head.g);armor(body.g)
 let chest=bone(body,0,.117,.937);cog(chest.g,.404,8,0)
 let key=bone(body,0,.061,-1.74)
 for(let a of [-1,1])key.g.ring(.434*a,0,0,.36,.09,G,front,22)
 key.g.cyl(0,0,0,.329,.161,Y,front);key.g.cyl(0,0,-.097,.187,.071,N,front)
 const boots=[],arms=[]
 for(let a of [-1,1]){
  let leg=bone(root,a*.517,.911,0),s=leg.g;boots.push(leg)
  s.cyl(0,-.19,0,.68,.748,B)
  s.cyl(0,-.254,0,.768,.146,G)
  s.box(0,-.6,.135,.891,.534,1.192,N,.231)
  s.box(0,-.816,.135,.925,.172,1.21,'0a1b32',.083)
  s.box(0,-.459,.275,.809,.303,.681,B,.145)
  s.box(0,-.436,.626,.335,.196,.084,G)
  s.box(0,-.439,.671,.174,.09,.027,O)
  const arm=bone(body,a*1.176,.282,0);arms.push(arm);let q=arm.g
  q.cyl(.128*a,-.29,.07,.614,.753,R,[0,0,a*.184],.112)
  q.ball(.182*a,-.472,.24,.595,.603,.666,D)
  q.cyl(.191*a,-.456,.452,.632,.37,G,front)
  q.ball(.196*a,-.449,.686,.645,.611,.576,B)
  q.ball(.102*a,-.331,.812,.341,.312,.333,B)
 }
 const shield=bone(arms[0],-.148,-.45,.972)
 shield.g.cyl(0,0,-.116,1.462,.234,N,front)
 cog(shield.g,.916,10,0);shield.g.cyl(0,0,.246,.316,.061,C,front)
 for(let i=0;i<6;i++){
  const a=TAU*i/6
  shield.g.cyl(.411*sin(a),.411*cos(a),.154,.107,.045,S,front,.009,10)
 }
 const handle=bone(arms[1],.277,-.431,.785),m=handle.g
 m.cyl(0,.19,0,.244,2.294,TAN)
 m.cyl(0,-.85,0,.336,.231,G)
 for(let i=0;i<3;i++)m.cyl(0,.4+i*.16,0,.268,.079,O)
 m.cyl(0,.79,0,.503,.22,Y)
 m.box(0,1.311,0,1.502,1.055,1.078,B,.155)
 for(let a of [-1,1]){
  m.box(a*.601,1.311,0,.23,1.15,1.173,G,.08)
  m.box(a*.765,1.311,0,.176,1.006,1.014,N,.072)
  m.box(a*.864,1.311,0,.067,.801,.794,S,.028)
  m.cyl(a*.9,1.311,0,.413,.075,B,[0,0,PI/2])
  m.cyl(a*.95,1.311,0,.297,.061,Y,[0,0,PI/2],.014,6)
  m.cyl(0,1.31,.546*a,.651,.088,N,front)
  m.cyl(0,1.31,.591*a,.544,.104,G,front)
  m.cyl(0,1.31,.657*a,.392,.094,R,front,.021,10)
 }
 m.cyl(0,1.878,0,.359,.158,G,null,.034,8)
 return {root,bones,body,head,key,shield,chest,arms,boots,handle}
}
const sat=n=>min(1,max(0,n)),ease=n=>(n=sat(n),n*n*(3-2*n))
export function makeKing(far){
 const {root,bones,body,head,key,shield,chest,arms,boots,handle}=model(far)
 function pose(t,phase,gait,action,yaw){
  const wind=ease(action/.43),down=ease((action-.43)/.215),up=ease((action-.795)/.411)
  const raise=wind-down,slam=down-up,lift=sin(sat((action-.19)/.43)*PI)*.19
  let w=gait*(1-wind+up),stride=sin(phase)*w,roll=.048*stride
  root.rotation.y=yaw
  root.position.y=lift
  body.position.set(.077*stride,1.48+.039*sin(2.85*t)+.086*abs(stride)-.244*slam+.106*raise,0)
  body.rotation.set(.03*w-.119*raise+.21*slam,.094*stride-.219*raise+.169*slam,roll+.14*raise-.09*slam)
  head.rotation.set(.047*sin(2.85*t-.45)+.13*slam,-.069*stride+.08*sin(t*.94),-.62*roll)
  chest.rotation.z=-t*1.3
  key.rotation.z=t*2.06+.08*sin(phase)
  shield.rotation.z=-.64*t
  for(let i=0;i<2;i++){
   let a=i*2-1,f=boots[i],p=max(0,-a*cos(phase))*w
   f.position.y=.913+.236*p
   f.position.z=a*stride*.31
   f.rotation.x=-p*.14*a
  }
  arms[0].rotation.set(.217*stride+.13*slam,-.172,.027-.3*raise)
  arms[1].rotation.set(-.23*stride+.094+.39*raise-.43*slam,.138,.127*raise)
  handle.rotation.set(-.13+.08*stride-1.01*raise+2.119*slam,.06,-.13+.036*sin(t*2)-.12*raise+.14*slam)
  root.updateMatrixWorld(true)
 }
 return {parts:bones.map(o=>({shape:o.g,matrix:o.matrixWorld})),pose}
}
