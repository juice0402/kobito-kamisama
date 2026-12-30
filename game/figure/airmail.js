// 風船の下におもちゃを二つ運ぶ。帰り便は片方をつり下げて拠点まで走る。
import {both,ivory,ink,navy,brass,gold,red,mint,aqua,front,gear,TAU} from './shape.js';
import {cargo,landing,flight,action,pickup} from '../itinerary.js';
const {max,min,sin,cos,PI,round}=Math;
const edge=u=>min(1,max(0,u));
const smooth=u=>edge(u)**2*(3-2*edge(u));
const cream='fff8df',sea='197484',coral='fc6a50',white='fffdf1';

function airship(s){
  // 縫い目と白帯の入った浮き袋。進行方向はローカル+X。
  for(let i=-6;i<=6;i++){
    const u=Math.abs(i),r=[.71,.71,.683,.618,.51,.38,.22][u];
    const c=u===3?ivory:u>4?coral:sea;
    s.box(i*.27,1.31,0,.271,r*2,r*1.64,c);
    s.box(i*.27,1.31,0,.271,r*1.44,r*2,c);
    s.box(i*.27,1.39+r*.6,r*.84,.258,.076,.082,u===3?white:'73c5ba');
    s.box(i*.27,1.23,r+.012,.269,.149,.05,u===3?ivory:'edb155');
  }
  for(const d of both){
    s.box(-1.49,1.34,d*.52,.56,.105,.74,coral);
    s.box(d*.53,.54,.24,.07,.63,.074,brass);
  }
  s.box(-1.58,1.81,0,.48,.68,.15,coral);
  s.box(-1.74,2.14,0,.2,.24,.15,cream);
  s.box(0,.18,0,1.46,.5,.84,navy);
  s.box(0,.421,0,1.6,.107,.94,brass);
  s.box(0,-.053,0,1.23,.165,.78,coral);
  for(const i of [-1,0,1])s.box(i*.4,.22,.431,.255,.19,.073,'bcf5ef');
  s.box(1.815,1.31,0,.185,.245,.247,navy);
  s.box(1.06,.84,.475,.21,.22,.18,ink);
  s.box(1.08,.895,.55,.087,.082,.085,white);
}
function propeller(s){
  s.box(0,0,0,.081,1.2,.172,ink);
  for(const d of both)s.box(0,d*.55,0,.089,.167,.19,cream);
}
function keel(p,x,y,z,yaw,quiet,t,size,rescue){
  p.at(x,y,z,yaw,size,0,quiet?0:sin(t*2)*.043);
  p.add('mailShip',airship);
  p.add('mailProp',propeller,1.944,1.31,0,0,1,quiet?.45:t*11);
  if(rescue)p.add('mailLife',s=>{
    for(let i=0;i<12;i++){
      const a=i*TAU/12;
      s.box(.452*sin(a),.452*cos(a),0,.31,.234,.16,i%3===0?ivory:red,null,[0,0,-a]);
    }
  },0,1.34,.803);
}

function toy(s,id){
  const c=cargo[id][2];
  const part=(x,y,z,w,h,d,color,roll=0)=>s.box(x,y,z,w,h,d,color,0,roll?[0,0,roll]:null);
  const box=(y,w,h,d,col)=>part(0,y,0,w,h,d,col);
  const eyes=(y,z)=>{for(const i of both)part(i*.167,y,z,.094,.117,.071,ink);};
  switch(id){
    case 0:
      box(.61,.48,.88,.45,cream);box(.28,.55,.21,.5,brass);
      box(1.11,.54,.25,.53,c);box(1.31,.3,.21,.3,c);
      part(0,.74,.244,.247,.241,.08,aqua);
      for(const d of both)part(.31*d,.36,0,.21,.45,.315,c,d*.34);
      break;
    case 1:
      box(.43,.841,.638,.7,white);box(.762,.9,.153,.768,red);
      box(1.037,.712,.495,.66,ivory);eyes(1.11,.342);
      part(.02,.988,.399,.129,.143,.207,coral);
      box(1.36,.842,.141,.76,navy);box(1.546,.54,.302,.565,c);break;
    case 2:
      box(.698,.791,1.116,.682,sea);box(1.148,.814,.333,.71,c);
      box(1.38,.358,.142,.403,navy);box(.175,.831,.145,.73,navy);
      for(const d of both)part(0,.62+.116*d,.355,d===1?.098:.381,d===1?.413:.104,.078,cream);
      break;
    case 3:
      box(.158,.711,.182,.645,navy);box(.58,.165,.833,.181,mint);
      for(let j=0;j<4;j++){
        const a=j*PI/2;
        part(.326*sin(a),1+.326*cos(a),.095,.264,.521,.18,c,-a-.32);
      }
      part(0,1,.218,.295,.296,.206,cream);break;
    case 4:
      box(.313,1,.398,.455,navy);
      for(const d of both){
        part(.369*d,.773,0,.311,.756,.46,d===1?c:'3773bc');
        part(.369*d,1.257,0,.321,.269,.485,cream);
      }
      break;
    case 5:
      box(.245,.633,.259,.54,navy);box(.46,.65,.196,.54,ivory);
      box(.87,.916,.697,.687,c);box(1.233,.713,.178,.566,coral);
      part(-.51,.783,.2,.304,.443,.482,red,.38);
      part(.163,1.098,.356,.355,.088,.058,'ffac8a');break;
    case 6:
      for(const d of both){
        part(d*.282,.204,0,.196,.28,.655,'d6516c');
        part(d*.326,1.078,0,.206,.305,.231,'d6516c',-d*.34);
      }
      box(.658,1.016,.77,.874,c);eyes(.768,.449);
      part(0,.57,.51,.492,.247,.18,'de6573');
      for(const d of both)part(d*.104,.565,.621,.076,.122,.073,ink);
      part(0,1.071,0,.405,.083,.085,ink);part(0,1.242,0,.32,.288,.116,gold);break;
    case 7:
      box(.264,.686,.291,.485,sea);box(.65,.172,.733,.173,brass);
      for(const d of both){
        part(d*.302,1.12,0,.605,.653,.237,c);
        part(d*.302,1.12,.08,.284,.309,.134,navy);
      }
      break;
    case 8:
      box(.493,.76,.756,.768,c);box(.199,.814,.152,.816,navy);
      box(.855,.89,.155,.85,brass);
      for(const d of [-1,0,1]){
        part(.234*d,1.051,0,.135,.438,.17,ink,-.37*d);
        part(.326*d,1.358-.141*Math.abs(d),0,.183,.188,.188,coral);
      }
      part(0,.51,.386,.282,.296,.088,ivory,.785);break;
    case 9:
      box(.313,.898,.396,.726,c);box(.553,.793,.216,.693,ink);
      for(let i=0;i<5;i++)box(.741+i*.158,.71-i*.134,.167,.706-i*.133,i%2?navy:'bcdbe3');
      break;
    case 10:
      box(.562,1.214,.592,.798,cream);box(.927,.811,.301,.738,white);
      box(1.172,.44,.187,.269,red);part(.46,.871,.06,.28,.287,.72,aqua);
      for(const d of both){
        part(.391*d,.264,.019,.326,.324,.878,ink);
        part(-.136,.707,.42,d===1?.46:.138,d===1?.137:.452,.062,red);
      }
      break;
    case 11:
      box(.478,.244,.713,.217,brass);
      for(let i=0;i<5;i++)part(-.44+i*.21,.923,0,.223,.194+i*i*.045,.211+i*i*.032,c);
      part(.584,.923,0,.081,.758,.512,brass);part(-.623,.923,0,.16,.26,.303,red);
  }
}
function stand(p,id,x,y,z,size,active,clock){
  p.at(x,y,z,0,size);
  p.add('mailStand'+id,b=>{
    b.box(0,.12,0,1.43,.241,1.29,navy);
    b.box(0,.242,0,1.49,.135,1.337,cargo[id][2]);
    b.box(0,.309,0,1.27,.08,1.12,cream);
    for(const d of both)b.box(.52*d,.12,.646,.174,.104,.088,aqua);
  });
  p.add('mailToy'+id,b=>toy(b,id),0,.246,0,.21*sin(clock*1.35),1);
  if(active)for(let j=0;j<6;j++){
    const a=clock*1.4+TAU*j/6;
    p.add('mailGlint',b=>{b.lit=true;b.box(0,0,0,.13,.246,.13,ivory);},1.18*cos(a),.74+.26*sin(a*2),1.18*sin(a),0,1,0,.6);
  }
}
function weather(p,sim,m,centerX,centerZ,calm){
  const {climate,law}=sim.life.mail;
  if(law<0||calm)return;
  const time=sim.s.t,wind=law===1?1.42:law===4?.07:.36;
  const w=21,h=29;
  // 同じ場所を通れば同じ粒が見えるよう地面に固定し、カメラに追従させない。
  for(let j=0;j<24;j++){
    const u=(time*(law===4?.76:.178)+j*.656)%1;
    const x=(time*wind+j*7.79)%w,z=j*13.782%h;
    p.at(x+w*round((centerX-x)/w),.16+(1-u)*3.9,z+h*round((centerZ-z)/h));
    p.add('mailWeather'+law,b=>{
      if(law===2)b.lit=true;
      b.box(0,0,0,law===1?.42:law===4?.036:.128,law===4?.353:.067,.084,climate.color);
      if(law===2||law===3)b.box(0,0,0,.053,.184,.075,cream);
    },0,0,0,law===1?.17:j+u,max(.01,sin(u*PI)),0,law===4?.14:law===1?.2:time+j);
  }
}

export function airmailView(p,sim,m,local,sky,quiet,x,z){
  if(!sky)weather(p,sim,m,x,z,quiet);
  const mail=sim.life.mail,v=mail.live;
  if(!v)return;
  const now=sim.s.t,t=quiet?0:now,dt=now-v.at,age=v.chosen?now-v.chosen:-1;
  if(!v.chosen&&dt>=landing+pickup)return;
  const base=mail.base;
  const ship=(a,b,h,yaw=0)=>{
    if(local(a-m.cx,b-m.cy))keel(p,a-m.cx,h,b-m.cy,yaw,quiet,t,sky?1.45:1,v.rescue);
  };
  if(!v.chosen&&dt<landing+.93){
    const [a,b]=v.spots;
    const f=quiet?0:smooth((dt-landing)/.93)-smooth((.85-dt)/.85);
    ship((a.x+b.x)/2+f*11,(a.y+b.y)/2-2,3.88+Math.abs(f)*1.34);
  }
  for(const [j,q] of v.spots.entries()){
    const back=!!v.chosen&&j!==v.side;
    const u=back?edge(age/flight):0,r=quiet?Number(u===1):smooth(u);
    const life=back?(v.guard?now-v.guard:-1):age;
    if(v.chosen&&life>=action)continue;
    const a=q.x+(base.x-q.x)*r,b=q.y+(base.y-q.y)*r;
    const X=a-m.cx,Z=b-m.cy;
    if(!local(X,Z))continue;
    const up=quiet?0:back?3.56*sin(PI*u):3.12*smooth(1-dt/landing);
    const size=(sky?1.76:1.09)*(v.chosen?.87:1);
    p.shade(X,Z,size*1.28);
    const duo=v.duo&&life>=0;
    stand(p,v.pair[j],X-(duo?.68*size:0),.082+up,Z,size,life>=0,t);
    if(duo)stand(p,v.pair[1-j],X+.68*size,.082,Z,size,true,t);
    if(back&&u<1)ship(a,b,2.21+up,Math.atan2(q.y-base.y,base.x-q.x));
    if(!v.chosen&&dt>=landing&&dt<landing+pickup-3){
      p.at(X,.089,Z,0,size);
      p.add('mailPinion',b=>gear(b,0,0,0,.256,brass),0,.163,.701,0,.7,0,-t);
    }
  }
}
