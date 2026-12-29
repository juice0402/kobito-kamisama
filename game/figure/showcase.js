// 戦場、机、コレクションで描画器を共有。背景は一枚の静止画。
import {T} from '../../engine/core.js';
import {paint} from './batch.js';
import {star} from './blocks.js';
import {hero,pal} from './cast.js';
import {makeRoyal} from './regents.js';
import {soldier,runner,boot,mitten,key,leader,dress,wild} from './toys.js';
import {castle,gunBase,turret,trap,facility,hands,chest} from './workshop.js';
import {resource} from './field.js';
import {gear,navy,ink,ivory,gold,lemon,red,mint,aqua,front,both,TAU} from './shape.js';
import {marchStyles} from '../data/collection.js';

const {sin,cos,PI}=Math;
// 机上の小さな草原。足の接地面、色の帯、飾りが重ならない段に積む。
function desk(s){
  const rim=[9,13,16,18,20,22,23,24,25,26,26,27,27,27,27,27,27,27,27];
  const cut=rim.concat([...rim].reverse());
  s.plate(0,.092,0,cut,.184,.101,ink);
  s.plate(0,.211,0,cut,.084,.102,gold);
  s.plate(0,.341,0,cut,.178,.101,'a75a29');
  s.plate(0,.446,0,cut,.087,.102,'deb06a');
  s.plate(0,.511,0,cut,.073,.103,'288675');
  s.plate(0,.562,0,cut,.046,.103,'a8d965');
  for(const i of both){
    for(let j=0;j<3;j++){
      const x=(2.164+.16*j)*i,z=-.704+.38*j;
      s.box(x,.687,z,.214,.194+.142*(1-j),.207,j===1?'60ab4c':'84bf46');
    }
    for(const [u,z] of [[2.187,.784],[1.663,1.21]]){
      s.box(u*i,.613,z,.238,.045,.081,ivory);
      s.box(u*i,.619,z,.081,.048,.24,ivory);
      s.box(u*i,.659,z,.083,.055,.083,gold);
    }
    s.box(1.602*i,.284,1.816,.083,.093,.08,gold);
  }
  s.box(0,.312,1.949,.637,.405,.114,ink);
  s.box(0,.312,1.961,.461,.559,.128,ink);
  star(s,0,.322,2.042,.057,lemon);
}
const stand=s=>{
  s.cyl(0,-.16,0,4.19,.34,ink,null,.072,48);
  s.cyl(0,.01,0,4.13,.096,gold,null,.041,48);
  s.cyl(0,.073,0,3.87,.075,'fff4cf',null,.023,48);
};
function badge(s,id){
  s.cyl(0,.751,0,1.188,.209,id===2?gold:lemon,front,.058,26);
  s.cyl(0,.751,.105,.922,.115,id===2?'e99414':navy,front,.045,24);
  gear(s,0,.751,.205,.387,id===2?ivory:gold);
  if(id!==2)for(const a of both)s.box(a*.218,1.428,0,.265,.753,.078,a===1?red:aqua,.034,[0,0,-a*.47]);
}
const scale={hero:1.25,pet:1.68,enemy:1.57,king:.553,cap:1.253,wild:1.479,gun:1.628,trap:1.766,place:.477,part:1.35,tower:1.21,award:1.2};
// おもちゃ部屋の背景。絵のファイルを使わず、積み木のマス（1マス16px・32×48マス）でコードから描く。
function roomArt(){
  const c=document.createElement('canvas'),u=16;c.width=32*u;c.height=48*u;
  const g=c.getContext('2d'),box=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x*u,y*u,w*u,h*u)};
  const wood='8a5a36',toys=['e2483d','f5c542','3f8fd6','49b36b','f08a3c'];
  // 縦持ちでは横のまん中6割だけが見えるので、窓と棚は 7〜26 マスの間に置く。
  box(0,0,32,29,'#3d6772');box(0,0,32,2,'#'+wood);
  box(7,5,7,11,'#'+wood);box(8,6,5,9,'#d6f0ff');box(8,10,5,1,'#'+wood);box(10,6,1,9,'#'+wood);box(6,16,9,1,'#a8713f');
  [[19,9],[19,16],[19,23],[6,24]].forEach(([x,y],k)=>{
    box(x,y,8,1,'#'+wood);box(x,y+1,8,1,'#335b66');
    for(let i=0,at=x+1;at<x+7;i++){
      const w=1+(i+k)%2,h=1+(i*2+k)%3;
      box(at,y-h,w,h,'#'+toys[(i+2*k)%5]);
      at+=w+(i+k)%2;
    }
  });
  box(0,28,32,1,'#2c4c55');
  const planks=['#c98a4b','#bf7f42','#d39655','#c58545'];
  for(let y=29;y<48;y+=2)for(let x=-((y>>1)%3)*2,i=0;x<32;x+=6,i++){
    box(x,y,6,2,planks[(i+(y>>1))%4]);g.fillStyle='#a56c36';g.fillRect(x*u,y*u,2,2*u);g.fillRect(x*u,(y+2)*u-2,6*u,2);
  }
  g.fillStyle='rgba(255,238,176,.2)';g.beginPath();g.moveTo(7*u,30*u);g.lineTo(14*u,30*u);g.lineTo(22*u,45*u);g.lineTo(9*u,45*u);g.closePath();g.fill();
  return c;
}
export function showroom(){
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,130);
  const sun=new T.DirectionalLight(0xfff5e6,2.22),hemi=new T.HemisphereLight(0xfff7eb,0xffdddb,1.58);
  sun.position.set(-5,8,6);scene.add(hemi,sun);
  const p=paint({scene,sun},true),arm=new T.Group();
  // 机と台座は固定し、模型だけを回す。
  const kings=[];
  let photo;
  const blue=new T.Color(0x102c46),soft=new T.Color(0xb8e3cc),peach=new T.Color(0xffcea9);
  function background(w,h,short){
    if(!photo&&typeof document!=='undefined'){
      photo=new T.CanvasTexture(roomArt());photo.colorSpace=T.SRGBColorSpace;photo.magFilter=1003;   // NearestFilter（小さくした three には名前がない）
    }
    if(!photo)return soft;
    const height=Math.min(short?.55:.89,.68*h/w),width=Math.min(1,height*1.5*w/h);
    photo.repeat.set(width,height);photo.offset.set((1-width)/2,Math.max(0,.407-height*(short?.806:.51)));
    return photo;
  }
  function model({group:g,id:i},time,skin,yaw,z=0,size=1){
    const t=time,w=sin(5*t),base=g==='place'?[.429,1.32,1.83,.763][i]:g==='part'&&i<2?2.37:g==='wild'&&i===12?1.19:scale[g];
    const n=size*base;
    if(g==='hero')return hero(p,{face:yaw,moving:.51},0,0,t,false,i,skin);
    if(g==='pet')return pal(p,{id:i,face:yaw},0,0,t,.6,0,0);
    p.at(0,.129,z,yaw,n);
    if(g==='king'){
      const king=kings[i]??=makeRoyal(i,false);
      king.pose(t,t*5,.78,Math.min(1.21,(t%4.2)*.72),0);
      p.rig('king'+i,king);
    }else if(g==='cap'||g==='enemy'){
      const cap=g==='cap',style=marchStyles[i],basic=['soldier','guard','medic'].includes(style);
      if(cap){
        p.add('cap'+i,s=>leader(s,i));
        dress(p,{kind:i,cap:{active:(t*.74)%1.6}},t);
      }else p.add('army'+i,s=>basic?soldier(s,style):runner(s,style));
      if(!cap||i!==8)for(const a of both){
        p.add('boot',boot,a*.145,.135+Math.max(0,a*cos(t*5))*.079,.044+a*w*.119);
        if(basic||cap)p.add('mitten',mitten,a*(cap?.388:.33),.51,0,0,1,a*w*.625);
      }
      if(cap?i===4:basic||style==='mouse')p.add('key',key,0,.5,-.42,0,1,0,t*2.6);
    }else if(g==='wild'){
      p.at(0,.207+.094*sin(t*4),0,yaw,n);
      p.add('wild'+i,s=>wild(s,i));
      if(!i)p.add('key',key,0,.45,-.4,0,1,0,t*3);
      if(i===4)p.add('blade',s=>{for(const a of [0,PI/2])s.box(0,0,0,.143,.061,1.593,ink,.018,[0,a,0])},0,1.19,0,t*17);
    }else if(g==='gun'||g==='tower'&&(i===0||i===6)){
      const type=g==='gun'?i+1:i===6?-1:0;
      p.add('base'+type,s=>gunBase(s,type));
      p.add('gun'+type,s=>turret(s,type),0,type===-1?.559:.735,-.18*Math.max(0,1-t%1.3*6),.31*w);
    }else if(g==='trap')p.add('trap'+i,s=>trap(s,i),0,.086+.078*w,0);
    else if(g==='tower'){
      p.add('tower'+i,s=>facility(s,i));
      if(i===13)p.add('crate',s=>{
        s.box(0,0,0,.626,.586,.611,'c47638',.065)
        s.box(0,.015,0,.109,.629,.649,lemon,.027)
        gear(s,0,0,.353,.192,gold,6)
      },sin(t*1.6)*.576,.995,0)
      if(i===7)p.add('hands',hands,0,1.468,.393,0,.853,0,-t);
    }else if(g==='place'){
      if(!i)p.add('castle',castle);
      if(i===1)p.add('bench',s=>{s.box(0,.736,0,1.936,.21,1.172,'b97645',.082);for(const a of both)s.box(.712*a,.367,0,.226,.735,.989,'9f633e',.04);gear(s,0,1.219,0,.46)});
      if(i===2)p.add('cog',s=>resource(s,'gold'));
      if(i===3){p.add('box',s=>chest(s,red,false));p.add('lid',s=>chest(s,red,true),0,1.128,-.878,0,1,-.884*(1+sin(2*t)))}
    }else if(g==='part'&&i<2)p.add('part'+i,s=>resource(s,i?'gold':'iron'));
    else p.add('medal'+(g==='award'?5:i),s=>badge(s,g==='award'?5:i),0,.042+.057*w,0);
  }
  const chosen={face:0,moving:0,wave:true};
  function draw({w,h,t,entry,setup,skin,view,yaw,zoom=1,focus,fit=1,centerX=.5}){
    const album=!!entry||view==='album',short=view==='play';
    scene.background=album?(view==='pilot'?soft:view==='operator'?peach:blue):background(w,h,short);
    const px=album?Math.min(w*.197,h*.118)*zoom*fit:Math.min(w*.153,h*(short?.075:.103))*fit;
    const anchor=focus??(album?.445:short?.397:.638);
    const height=h/px,width=w/px;
    Object.assign(cam,{left:-width*centerX,right:width*(1-centerX),top:height*anchor,bottom:height*(anchor-1)});
    cam.position.set(0,album?11:8.6,40);cam.lookAt(0,0,0);cam.updateProjectionMatrix();
    if(album&&entry){
      if(view!=='sheet'){p.at(0,0,0);p.add('stand',stand);p.shade(0,0,1.24);}
      if(entry.group==='hero'||entry.group==='pet'){
        arm.position.set(0,.105,0);arm.scale.setScalar(scale[entry.group]);arm.updateMatrix();
        p.offset(arm.matrix);
      }
      model(entry,t,skin,yaw,0,view==='operator'&&entry.id===0?1.28:1);
      p.offset(null);
    }else if(!album){
      p.shade(0,0,2.91);p.at(0,0,0);p.add('desk',desk);
      chosen.face=.167*sin(t*.84)-.066;
      arm.position.set(0,.586,.04);arm.scale.setScalar(1.54);arm.updateMatrix();p.offset(arm.matrix);
      hero(p,chosen,0,0,t,false,setup.hero,skin);p.offset(null);
      for(let i=0;i<setup.pets.length;i++){
        const x=[-1.80,1.76,.903][i],z=i===2?1.536:.305;
        arm.position.set(x,.597,z);arm.scale.setScalar(i===2?.93:1.27);arm.updateMatrix();p.offset(arm.matrix);
        pal(p,{id:setup.pets[i],face:-.213*x+.101*sin(t+i)},0,0,t,.19,0,0);p.offset(null);
      }
    }
    p.flush();return {scene,cam};
  }
  return draw;
}
