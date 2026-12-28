// しょーくんの「ブリキ王の立体工房」フィギュア版の成形面。+Zが正面。
// 描画・当たり判定から切り離し、可動部ごとに色と微小な陰影を頂点へ焼く。
const {sin,cos,PI,max,min,hypot,abs}=Math
export const TAU=PI*2, front=[PI/2,0,0], side=[0,0,PI/2], both=[-1,1]
export const gold='ffb420', lemon='ffd45a', ink='162b49', navy='264870', ivory='fff2ce',
 red='e93842', mint='3bcba5', aqua='50d9ef', brass='b75f22', oak='a95830'
function turn(x,y,z){
 const a=cos(x),b=sin(x),c=cos(y),d=sin(y),e=cos(z),f=sin(z)
 return [c*e+d*b*f,a*f,c*b*f-d*e,0,d*b*e-c*f,a*e,d*f+c*b*e,0,d*a,-b,c*a]
}
const clamp=(x,r)=>max(-r,min(r,x))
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
 constructor(){this.pos=[];this.norm=[];this.col=[];this.ind=[]}
 get triangles(){return this.ind.length/3}
 at(x,y,z,c,rot){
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
 box(x,y,z,w,h,d,c,rad=.035,rot){
  this.at(x,y,z,c,rot)
  const half=[w/2,h/2,d/2],r=min(rad,...half.map(t=>t*.98))
  const coords=half.map(t=>r?[-t,-t+r,t-r,t]:[-t,t])
  for(let a=0;a<3;a++)for(let dir of [-1,1]){
   const b=(a+1)%3,k=(a+2)%3,U=coords[b],V=coords[k]
   for(let v=0;v<V.length;v++)for(let u=0;u<U.length;u++){
    let p=[0,0,0];p[a]=half[a]*dir;p[b]=U[u]*dir;p[k]=V[v]
    let n=[0,0,0];n[a]=dir
    if(r){
     let mid=p.map((f,i)=>clamp(f,half[i]-r))
     n=p.map((f,i)=>f-mid[i]);let len=hypot(...n)
     n=n.map(f=>f/len);p=n.map((q,i)=>mid[i]+q*r)
    }
    const i=this.pos.length/3
    this.point(...p,...n,.96+.04*p[1]/half[1])
    if(u&&v)this.q(i-U.length-1,i-U.length,i,i-1)
   }
  }
 }
 sweep(seq,n){
  for(let [rx,ry,rz,nx,ny,nz,ao] of seq){
   for(let j=0;j<n;j++){
    let u=TAU*j/n,a=sin(u),b=cos(u),l=hypot(nx*a,ny,nz*b)||1,i=this.pos.length/3
    this.point(rx*a,ry,rz*b,nx*a/l,ny/l,nz*b/l,ao)
    if(i>=this.base+n){let next=j===n-1?1-n:1;if(!this.tip)this.ind.push(i-n,i-n+next,i+next)
     if(rx>1e-8)this.ind.push(i-n,i+next,i)}
   }
   this.tip=rx<1e-8
  }
 }
 ball(x,y,z,w,h,d,c,rot,n=8){
  this.at(x,y,z,c,rot)
  let f=[],v=Math.ceil(n/2)
  for(let j=0;j<=v;j++){
   let a=(j/v-.5)*PI,r=cos(a),b=sin(a)
   f.push([w*r/2,h*b/2,d*r/2,r/w,b/h,r/d,.94+.06*b])
  }
  this.base=this.pos.length/3;this.sweep(f,n)
 }
 cyl(x,y,z,w,h,c,rot,r=.035,n=10){
  this.at(x,y,z,c,rot)
  r=min(r,w*.205,h*.42)
  let R=w/2,H=h/2
  // 小さな留め具は面取りを省く。
  let f=!r?[[0,-H,0,-1],[R,-H,1,-.22],[R,H,1,.22],[0,H,0,1]]:[[0,-H,0,-1],[R-r,-H,0,-1],[R,-H+r,1,0],[R,H-r,1,0],[R-r,H,0,1],[0,H,0,1]]
  this.base=this.pos.length/3;this.sweep(f.map(([x,y,n,v])=>[x,y,x,n,v,n,.95+.05*y/H]),n)
 }
 ring(x,y,z,r,t,c,rot,n=10){
  this.at(x,y,z,c,rot)
  const m=4,seq=[]
  for(let i=0;i<=m;i++){
   let a=TAU*i/m,p=r+t*cos(a);seq.push([p,t*sin(a),p,cos(a),sin(a),cos(a),1])
  }
  this.base=this.pos.length/3;this.sweep(seq,n)
 }
 // 円錐台。屋根、もみの木、リベットの傾斜。
 cone(x,y,z,w,top,h,c,n=10,rot){
  this.at(x,y,z,c,rot)
  const a=w/2,b=top/2,v=(a-b)/h
  this.base=this.pos.length/3
  this.sweep([[0,0,0,0,-1,0,.7],[a,0,a,1,v,1,.78],[b,h,b,1,v,1,1],[0,h,0,0,1,0,1]],n)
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
  s.box(x+sin(a)*r*.927,y+cos(a)*r*.927,z,.38*r,.34*r,.31*r,c,0,[0,0,-a])
 }
 s.cyl(x,y,z+.16*r,r*1.12,r*.2,ink,front,0)
 s.cyl(x,y,z+.27*r,r*.62,r*.24,lemon,front,0,6)
}
