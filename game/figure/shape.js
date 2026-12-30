// TinKing-3D のボクセル版と同じく、関節ごとに独立した積み木を成形する。+Z が正面。
import {brick,cut,stepped} from './voxel.js'
const {sin,cos,PI}=Math
export const TAU=PI*2, front=[PI/2,0,0], side=[0,0,PI/2], both=[-1,1]
export const gold='ffb420', lemon='ffd45a', ink='162b49', navy='264870', ivory='fff2ce',
 red='e93842', mint='3bcba5', aqua='50d9ef', brass='b75f22', oak='a95830'
function turn(x,y,z){
 const a=cos(x),b=sin(x),c=cos(y),d=sin(y),e=cos(z),f=sin(z)
 return [c*e+d*b*f,a*f,c*b*f-d*e,0,d*b*e-c*f,a*e,d*f+c*b*e,0,d*a,-b,c*a]
}
const colors=new Map()
const lin=x=>x<=10?x/3294.6:((x/255+.055)/1.055)**2.4
function pigment(c){
 if(!colors.has(c)){
  const v=typeof c==='number'?c:parseInt(c,16)
  colors.set(c,{r:lin(v>>16),g:lin((v>>8)&255),b:lin(v&255)})
 }
 return colors.get(c)
}
export class Shape {
 constructor(pitch=.092,limit=12){this.pitch=pitch;this.limit=limit;this.pos=[];this.norm=[];this.col=[];this.ind=[]}
 get triangles(){return this.ind.length/3}
 at(x,y,z,c,rot){
  // 分解を描く型だけ、組み立てた積み木の先頭と中心を控える。
  this.bricks?.push({start:this.ind.length,x,y,z})
  this.color=pigment(c);this.off=[x,y,z];this.rot=rot?turn(...rot):null
 }
 point(x,y,z,a,b,c,ao=1){
  const r=this.rot,[X,Y,Z]=this.off,d=this.color
  if(r){
   this.pos.push(X+r[0]*x+r[4]*y+r[8]*z,Y+r[1]*x+r[5]*y+r[9]*z,Z+r[2]*x+r[6]*y+r[10]*z)
   this.norm.push(r[0]*a+r[4]*b+r[8]*c,r[1]*a+r[5]*b+r[9]*c,r[2]*a+r[6]*b+r[10]*c)
  }else{this.pos.push(X+x,Y+y,Z+z);this.norm.push(a,b,c)}
  this.col.push(d.r*ao,d.g*ao,d.b*ao)
 }
 q(i,j,k,l){this.ind.push(i,j,k,i,k,l)}
 // 第8引数はもとの模型の面取り指定。角材の寸法はそのまま使う。
 box(x,y,z,w,h,d,c,r,rot){
  this.at(x,y,z,c,rot)
  brick(this,w,h,d)
 }
 plate(x,y,z,widths,h,unit,c){
  this.at(x,y,z,c)
  cut(this,widths,h,unit)
 }
 ball(x,y,z,w,h,d,c,rot){
  this.at(x,y,z,c,rot)
  stepped(this,w,h,d,'ball')
 }
 cyl(x,y,z,w,h,c,rot){
  this.at(x,y,z,c,rot)
  stepped(this,w,h,w,'drum')
 }
 ring(x,y,z,r,t,c,rot){
  this.at(x,y,z,c,rot)
  stepped(this,2*(r+t),2*t,2*(r+t),'loop',(r-t)/(r+t))
 }
 cone(x,y,z,w,top,h,c,n,rot){
  this.at(x,y+h*.5,z,c,rot)
  if(this.rot)this.off=[x+this.rot[4]*h*.5,y+this.rot[5]*h*.5,z+this.rot[6]*h*.5]
  const span=Math.max(top,w)
  stepped(this,span,h,span,'roof',(top-w)/span)
 }
 // 三角形の頂点は表から反時計回り。盤面の曲線や布旗に使う。
 quad(a,b,c,d,color,n=[0,1,0],shade=1){
  const i=this.pos.length/3
  this.at(0,0,0,color)
  for(const p of [a,b,c,d])this.point(...p,...n,shade)
  this.q(i,i+1,i+2,i+3)
 }
}
export function gear(s,x,y,z,r,c=gold,n=8) {
 s.cyl(x,y,z,r*1.72,r*.32,c,front,0,12)
 for(let i=0;i<n;i++){
  const a=TAU*i/n
  s.box(x+sin(a)*r*.927,y+cos(a)*r*.927,z,.38*r,.34*r,.265*r,c,0,[0,0,-a])
 }
 s.cyl(x,y,z+.16*r,r*1.12,r*.2,ink,front,0)
 s.cyl(x,y,z+.27*r,r*.62,r*.24,lemon,front,0,6)
}
