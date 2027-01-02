import {collector} from './gadgets.js';
// 戦場、机、コレクションで描画器を共有。机の奥は画面比に合う一枚だけを使う。
import {T} from '../../engine/core.js';
import {roomArt} from './roomArt.js';
import {paint} from './batch.js';
import {star} from './blocks.js';
import {hero,pal} from './cast.js';
import {makeRoyal} from './regents.js';
import {soldier,runner,boot,mitten,key,leader,dress} from './toys.js';
import {poseWild} from './wildToys.js';
import {castle,gunBase,turret,trap,facility,hands,chest} from './workshop.js';
import {resource} from './field.js';
import {gear,navy,ink,ivory,gold,lemon,red,mint,aqua,front,both,TAU} from './shape.js';
import {marchStyles} from '../data/collection.js';

const {sin,cos,PI}=Math;
// 窓のそばの光と、机の奥を走る小さな木のアヒル。ホームにいる間だけ。
function duck(s){
  s.box(0,.213,0,.781,.133,.472,'be532b');
  s.box(0,.404,0,.663,.249,.414,lemon);
  s.box(-.342,.52,0,.159,.14,.271,gold);
  s.box(.254,.674,0,.37,.313,.373,lemon);
  s.box(.487,.63,0,.143,.079,.293,'ff703a');
  for(const i of both){
    s.box(.303,.717,.193*i,.059,.078,.041,ink);
    s.box(-.057,.467,.222*i,.307,.142,.091,ivory);
    s.cyl(i*.247,.131,.24,.262,.123,navy,front);
    s.cyl(i*.247,.131,.31,.119,.051,red,front);
  }
}
function sunbeam(p,t,width,px,h){
  const edge=width*.5+1;
  const u=((t+10)%15)/5.2;
  const z=-Math.min(4.1,.414*h/px);
  if(u<1){
    const x=(2*u-1)*edge;
    for(let j=0;j<2;j++){
      const a=x-j*1.016,scale=j?.66:1;
      p.shade(a,z,.598*scale,.71);
      p.at(a,0,z,0,scale,0,.062*sin(13*t-j));
      p.add('sunDuck',duck);
    }
  }
  for(let i=0;i<13;i++){
    const f=(.128*t+i*.3819)%1,a=sin(PI*f);
    const x=-width*(.03+(i*.193%1)*.43)+.153*sin(t*.72+i);
    p.at(x,1.52+f*2.09+i%3*.43,-2.87,t*.32,a*(i%3?.65:1));
    p.add('sunDot',s=>{s.lit=true;s.box(0,0,0,.041,.044,.044,ivory)});
  }
}
const pulse=(t,d)=>t>0&&t<d?sin(PI*t/d)**2:0;
const ease=u=>u<=0?0:u>=1?1:u*u*(3-2*u);
const follow=(from,to,step)=>step?Math.max(from-step,Math.min(from+step,to)):to;

// 机の上の挨拶。両手を広げる反応が入ったら、途中の挨拶からなめらかに移る。
export function deskPose(k,t,react,friend,quiet,short){
  const clock=quiet||short?-1:t%13;
  // 連続タップで時計が戻った瞬間も、前の姿勢から動かせる範囲に収める。
  const elapsed=t-k.last,dt=clock>=0&&k.desk&&elapsed>0&&elapsed<=.11?elapsed:0;
  k.last=t;k.desk=!short;
  const tap=short?0:quiet?Number(react<.65):follow(k.cheer,pulse(react,1.02),dt*3.2);
  const left=pulse(clock-5.5,2.7),right=pulse(clock-10,1.86);
  // 本人なら正面、バディならその子の方へ。見回している間にタップしても向きを飛ばさない。
  k.lookLeft=follow(k.lookLeft,left*(1-tap)+(friend===0?tap:0),dt*3.2);
  k.lookRight=follow(k.lookRight,right*(1-tap)+(friend===1?tap:0),dt*3.2);
  const turn=.64*(right-left)*(1-tap)+.4*tap*(friend===0?-1:friend===1?1:0);
  k.face=follow(k.face,-.036+(quiet?0:.126*sin(t*.84)+turn),dt*1.6);
  const hello=clock<0?0:ease((2.16-clock)/.46)+ease((clock-12.54)/.46);
  const salute=ease((clock-2.6)/.46)*ease((4.16-clock)/.51);
  k.wave=quiet?tap:(hello*(1-tap)+tap)*(.96+.04*sin(t*7));
  k.salute=salute*(1-tap)*(.92+.08*cos((clock-3.06)*10));
  k.cheer=tap;
  k.hop=quiet||short?0:follow(k.hop,pulse(react,.52)*.181,dt*1.1);
}

// 机上の小さな草原。足の接地面、色の帯、飾りが重ならない段に積む。
function desk(s){
  const rim=[9,13,16,18,20,22,23,24,25,26,26,27,27,27,27,27,27,27,27];
  const cut=rim.concat([...rim].reverse());
  s.plate(0,.092,0,cut,.184,.101,ink);
  s.plate(0,.211,0,cut,.084,.102,gold);
  s.plate(0,.341,0,cut,.178,.101,'a75a29');
  s.plate(0,.446,0,cut,.087,.102,'deb06a');
  s.plate(0,.507,0,cut,.064,.103,'288675');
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
  if(id!==2)for(const a of both)s.box(a*.218,1.428,a*.018,.265,.753,.078,a===1?red:aqua,.034,[0,0,-a*.47]);
}
const scale={hero:1.25,pet:1.68,enemy:1.57,king:.553,cap:1.253,wild:1.479,gun:1.628,trap:1.766,place:.477,part:1.35,tower:1.21,award:1.2};
export function showroom(){
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,130);
  const sun=new T.DirectionalLight(0xfff5e6,2.22),hemi=new T.HemisphereLight(0xfff7eb,0xffdddb,1.58);
  sun.position.set(-5,8,6);scene.add(hemi,sun);
  const p=paint({scene,sun},true),arm=new T.Group();
  // 机と台座は固定し、模型だけを回す。
  const kings=[];
  const background=roomArt();
  const blue=new T.Color(0x102c46),soft=new T.Color(0xb8e3cc),peach=new T.Color(0xffcea9);
  function model({group:g,id:i},time,skin,yaw,z=0,size=1){
    const t=time,w=sin(5*t),base=g==='place'?[.429,1.32,1.83,.763][i]:g==='part'&&(i<2||i>3)?2.37:g==='wild'&&i===12?1.19:scale[g];
    const n=size*base;
    if(g==='hero')return hero(p,{face:yaw,moving:.51},0,0,t,false,i,skin);
    if(g==='pet')return pal(p,{id:i,face:yaw},0,0,t,.6,0,0);
    p.at(0,.129,z,yaw,n);
    if(g==='king'){
      const king=kings[i]??=makeRoyal(i,false);
      king.pose(t,t*5,.78,Math.min(1.21,(t%4.2)*.72),0);
      p.rig('king'+i,king);
    }else if(g==='enemy'&&i===8)p.add('collector',collector);
    else if(g==='cap'||g==='enemy'){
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
      poseWild(p,i,0,t);
      if(!i)p.add('key',key,0,.45,-.4,0,1,0,t*3);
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
    }else if(g==='part'&&(i<2||i>3))p.add('part'+i,s=>resource(s,['iron','gold',,,'wood','crystal'][i]));
    else p.add('medal'+(g==='award'?5:i),s=>badge(s,g==='award'?5:i),0,.042+.057*w,0);
  }
  const chosen={moving:0};
  function draw({w,h,t,entry,setup,skin,view,yaw,zoom=1,focus,fit=1,centerX=.5,react=9,friend=-1,quiet=false}){
    const album=!!entry||view==='album',short=view==='play';
    const px=album?Math.min(w*.197,h*.118)*zoom*fit:Math.min(w*.153,h*(short?.075:.103))*fit;
    const anchor=focus??(album?.445:short?.397:.638);
    scene.background=album?(view==='pilot'?soft:view==='operator'?peach:blue):background(w,h,anchor,short,px);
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
      p.shade(.12,.63,3.62,.75);p.at(0,0,0);p.add('desk',desk);
      if(!short&&!quiet)sunbeam(p,t,width,px,h);
      deskPose(chosen,t,react,friend,quiet,short);
      if(quiet&&view==='home')t=0;
      arm.position.set(0,.586,.04);arm.scale.setScalar(1.54);arm.updateMatrix();p.offset(arm.matrix);
      hero(p,chosen,0,0,t,false,setup.hero,skin);p.offset(null);
      for(let i=0;i<setup.pets.length;i++){
        const x=[-1.80,1.76,.903][i],z=i===2?1.536:.305;
        arm.position.set(x,.597,z);arm.scale.setScalar(i===2?.93:1.27);arm.updateMatrix();p.offset(arm.matrix);
        const hop=quiet||short?0:pulse(react-.11-i*.097,.59)*.284;
        const look=i===0?chosen.lookLeft:i===1?chosen.lookRight:0;
        const face=-.213*x+.101*sin(t+i)-Math.sign(x)*.72*look;
        pal(p,{id:setup.pets[i],face,hop},0,0,t,.19,0,0);p.offset(null);
      }
    }
    p.flush();return {scene,cam};
  }
  return draw;
}
