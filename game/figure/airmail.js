// 風船の下におもちゃを二つ運ぶ。帰り便は片方をつり下げて拠点まで走る。
import {both,ivory,ink,navy,brass,red,gear,TAU} from './shape.js';
import {stand} from './parcels.js';
import {landing,flight,action,pickup} from '../itinerary.js';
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
    const low=quiet||sky,open=back||low?0:smooth((landing-dt)/.34);
    const bounce=!back&&!low&&dt>landing&&dt<landing+.32?.117*sin(PI*(dt-landing)/.32):0;
    stand(p,v.pair[j],X-(duo?.78*size:0),.082+up+bounce,Z,size,life>=0,t,open,low);
    if(duo)stand(p,v.pair[1-j],X+.78*size,.082,Z,size,true,t,0,low);
    if(back&&u<1)ship(a,b,2.21+up,Math.atan2(q.y-base.y,base.x-q.x));
    if(!v.chosen&&dt>=landing&&dt<landing+pickup-3){
      p.at(X,.089,Z,0,size);
      p.add('mailPinion',b=>gear(b,0,0,0,.256,brass),0,.163,.701,0,.7,0,-t);
    }
  }
}
