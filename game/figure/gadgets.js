// 小さな卓上玩具。展示・編成と地上は同じ型、同じ色を使う。
import {ink,navy,ivory,oak,brass,mint,aqua,front,both,gear,TAU} from './shape.js';
import * as G from '../data/traps.js';
const pink='ed81bf',orange='ff9145',grape='8d64db',lilac='d5acff',lime='98db56',steel='92a8c0';
export const colors=[orange,orange,aqua,pink,orange,lime,grape,steel,orange,mint,'ffac52',aqua,
  pink,grape,'ed75ad',lilac,mint,orange,lime,aqua,pink,steel,aqua,grape,orange,mint];
// 据え付けのボンベと回転ヘッドは別の部品。展示では正面の1口を組み付ける。
export const burnerHeight=.731, mouth=.763;
export function burner(s,tier){
  const y=burnerHeight,ports=1<<tier;
  s.cyl(0,y,0,.551,.369,brass);
  s.cyl(0,y+.183,0,.577,.103,'e56b27');
  s.cyl(0,y+.268,0,.39,.076,ivory);
  s.box(0,y+.327,0,.206,.052,.21,navy);
  s.box(0,y+.36,0,.043,.023,.157,mint);
  for(let j=0;j<ports;j++){
    const a=j*TAU/ports,x=Math.sin(a),z=Math.cos(a);
    const tube=(d,r,w,c)=>s.cyl(x*d,y,z*d,r,w,c,[Math.PI/2,a,0]);
    tube(.379,.299,.358,navy);
    tube(.369,.324,.085,ivory);
    tube(.496,.342,.104,'de8a3e');
    tube(.607,.412,.166,'f49335');
    tube(.698,.445,.077,'ffcf78');
    tube(.73,.334,.039,ink);
    tube(mouth,.213,.044,'ff8a31');
  }
}
export function gadget(s,id,split=false){
  const c=colors[id];
  const box=(x,y,z,w,h,d,color,a=0)=>s.box(x,y,z,w,h,d,color,0,a?[0,0,a]:null);
  const disk=(y,w,h,col)=>s.cyl(0,y,0,w,h,col);
  const lens=(z,d,col,y=.61)=>s.cyl(0,y,z,d,.105,col,front);
  const post=()=>{disk(.43,.29,.46,navy);disk(.55,.4,.12,ivory);};
  box(0,.092,0,.98,.16,.98,ink);
  box(0,.213,0,.9,.112,.9,c);
  for(const i of both){
    box(i*.37,.273,0,.082,.046,.61,ivory);
    box(i*.333,.117,.506,.118,.09,.04,mint);
  }
  switch(id){
    case G.SPRING:
      for(let i=0;i<3;i++)box(0,.34+i*.091,0,.46,.07,.2,steel,i%2?.3:-.3);
      box(0,.626,0,1.02,.13,.92,orange);
      for(const i of both)box(i*.135,.71,.05,.32,.064,.11,ivory,-i*.55);
      break;
    case G.ROCKET:
      for(const i of [-1,0,1]){
        const y=i?.47:.62,x=i*.29;
        s.cyl(x,y,0,.258,y,navy);
        s.cyl(x,y+.085,0,.272,.116,ivory);
        s.cone(x,y*1.5,0,.355,.056,.315,i?mint:orange);
      }
      break;
    case G.ICE:
      for(const i of [-1,0,1]){
        const x=.245*i,h=i?.52:.93;
        s.cone(x,i?.286:.296,i?.085:0,.39,.06,h,i?'5aacff':aqua);
        box(x,.385+h*.37,.114,.068,h*.4,.052,ivory);
      }
      break;
    case G.BAIT:
      box(0,.648,0,.76,.744,.54,navy);
      lens(.29,.622,pink);lens(.37,.41,ink);lens(.45,.196,ivory);
      for(const i of both)box(i*.26,1.05,0,.116,.269,.13,pink,-i*.42);
      break;
    case G.FLAME:
      disk(.375,.664,.194,navy);disk(.499,.502,.126,steel);
      for(const i of both){
        s.cyl(.356*i,.381,-.296,.25,.23,'3a86ab');
        s.cyl(.356*i,.496,-.296,.161,.066,aqua);
        box(i*.319,.343,.337,.141,.142,.101,brass);
        box(i*.319,.411,.337,.079,.047,.067,ivory);
      }
      box(0,.318,.389,.321,.102,.135,ink);
      box(0,.371,.393,.207,.028,.073,mint);
      if(!split)burner(s,0);
      break;
    case G.TOXIN: case G.SYRUP:
      s.ball(0,.573,0,.83,.668,.83,id===G.TOXIN?grape:brass);
      disk(.82,.581,.14,ivory);disk(.911,.669,.119,c);
      for(const i of [-1,0,1])box(i*.175,.83-.062*i,.331,.137,.26+i*.109,.092,c);
      if(id===G.TOXIN)for(const i of both)s.ball(i*.146,1.1+i*.082,0,.2,.206,.2,lime);
      else box(.15,1.011,0,.106,.539,.11,oak,-.56);
      break;
    case G.COIL:
      post();
      for(let i=0;i<4;i++)disk(.39+.131*i,.71-i*.064,.085,i%2?aqua:grape);
      s.ball(0,1.014,0,.47,.423,.47,lilac);break;
    case G.SAW:
      disk(.425,.56,.24,navy);
      disk(.59,1.02,.096,steel);disk(.714,.31,.164,orange);
      for(let i=0;i<8;i++){
        const a=TAU*i/8;
        s.box(.501*Math.sin(a),.594,.501*Math.cos(a),.196,.079,.22,ivory,0,[0,a+.46,0]);
      }break;
    case G.VENT:
      s.cone(0,.266,0,1.095,.61,.55,'5f4966');disk(.809,.662,.142,brass);
      disk(.9,.454,.069,orange);
      for(let i=-1;i<=1;i++)box(i*.141,1.013-i*.04,.043+i*.016,.122,i?.187:.371,.13,i?orange:'ffe5b4',-.24*i);
      break;
    case G.VACUUM:
      s.ball(0,.644,-.095,.86,.75,.82,mint);
      lens(.28,.53,ivory);lens(.36,.375,ink);
      box(0,.368,.466,.81,.18,.213,navy);box(0,1,-.1,.3,.13,.3,orange);break;
    case G.BUBBLE:
      disk(.465,.72,.4,'368acf');disk(.635,.751,.138,aqua);
      s.ring(0,.866,0,.303,.082,ivory,front);
      s.ball(.31,1.037,.116,.305,.305,.305,pink);s.ball(-.306,.818,.26,.19,.19,.19,aqua);
      break;
    case G.LOOSE:
      post();gear(s,0,.789,0,.405,pink);
      box(0,.8,.155,.396,.122,.22,ivory);break;
    case G.MAGNET:
      box(0,.432,0,.731,.254,.333,grape);
      for(const i of both){
        box(i*.25,.735,0,.24,.481,.331,i===1?'458ce4':pink);
        box(i*.25,1.022,0,.249,.168,.339,ivory);
      }break;
    case G.PAINT:
      disk(.535,.68,.53,'4783bc');disk(.81,.732,.15,pink);
      for(const i of both)box(i*.148,.692,.341,.152,.256+.17*i,.11,i===1?pink:aqua);
      box(.19,1.036,0,.26,.389,.24,oak,-.433);break;
    case G.REVERSE:
      box(0,.615,0,.58,.69,.33,navy);lens(.176,.798,grape,.72);lens(.25,.593,ivory,.72);
      box(0,.793,.321,.084,.275,.05,ink,-.55);box(-.1,.679,.327,.226,.069,.082,ink,.3);
      for(const i of both)box(i*.309,1.034,0,.22,.169,.24,lilac,-.4*i);break;
    case G.DASH:
      box(0,.298,0,.648,.081,.806,navy);
      for(const i of both)for(const j of both)s.box(.13*i,.361,j*.173,.375,.071,.132,j===1?mint:ivory,0,[0,i*.61,0]);
      break;
    case G.WINDUP:
      disk(.509,.68,.423,brass);gear(s,0,.543,.273,.306,ivory);
      box(0,.851,0,.103,.324,.124,ink);for(const i of both)s.ring(.146*i,1.062,0,.153,.066,orange,front);
      break;
    case G.POWER:
      box(0,.626,0,.672,.679,.559,navy);box(0,1.024,0,.242,.107,.287,steel);
      for(let i=0;i<3;i++)box(0,.432+i*.201,.315,.475,.14,.071,i===2?ivory:lime);break;
    case G.RADIO:
      post();s.cone(0,.608,0,.27,.942,.31,aqua);
      disk(.896,.139,.418,ink);s.ball(0,1.142,0,.205,.2,.205,ivory);break;
    case G.HOUSE:
      box(0,.546,0,.705,.55,.668,ivory);box(0,.495,.35,.314,.436,.079,oak);
      for(const i of both)box(.212*i,.917,0,.6,.168,.844,pink,-.57*i);
      box(0,.757,.388,.17,.114,.116,mint);break;
    case G.DRILL:
      disk(.468,.725,.368,orange);
      for(let j=0;j<5;j++)disk(.711+j*.119,.589-.105*j,.123,j%2?ink:steel);
      break;
    case G.MIRROR:
      post();box(0,.805,0,.785,.854,.187,grape);box(0,.79,.107,.626,.678,.071,aqua);
      for(const i of both)box(i*.085,.832,.154,.077,i===1?.264:.463,.034,ivory,-.45);
      break;
    case G.BOX:
      box(0,.571,0,.694,.57,.704,grape);box(0,.866,0,.792,.165,.796,lilac);
      box(0,.614,0,.143,.647,.812,mint);
      for(const i of both)s.ring(.14*i,1.047,0,.148,.065,mint,front);
      break;
    case G.GIANT:
      box(0,.387,0,.74,.21,.72,navy);box(0,.697,0,.195,.522,.18,orange);
      for(const i of both)box(i*.143,.834,0,.173,.487,.19,ivory,.8*i);break;
    case G.FAN:
      post();s.ring(0,.758,.135,.48,.065,navy,front);
      for(let j=0;j<3;j++){
        const a=TAU*j/3;
        box(.241*Math.sin(a),.758+.241*Math.cos(a),.097,.205,.362,.114,mint,-a);
      }
      lens(.223,.211,ivory,.758);break;
  }
}
// 荷台、車輪、マジックハンドと寝ぼけた目。特殊襲撃の掃除機とは別の型。
export function collector(s){
  const edge='831e39',shell='e4424c';
  s.box(0,.48,0,.947,.536,.773,shell,.08);
  s.box(0,.524,.38,.739,.319,.106,ink);
  s.box(0,.807,0,1.085,.143,.936,edge);
  for(const i of both){
    s.box(i*.156,.534,.457,.083,.134,.047,ivory);
    s.box(i*.528,.728,0,.131,.467,.14,steel);
    s.box(i*.56,.953,0,.173,.163,.246,shell);
    for(const j of both)s.box(i*.344,.192,j*.283,.25,.302,.241,ink);
  }
}
