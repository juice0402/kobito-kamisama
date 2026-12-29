// 8方向の芯、寄り道と飾り、同期を別々に点検。通常の node tools/check.mjs からも呼ぶ。
import assert from 'node:assert/strict';
import {makeMap,TILE} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {TUNE} from '../game/data/tune.js';
import {march} from '../game/march.js';
import {grove,buildField} from '../game/figure/field.js';
import {trailsOnField} from '../game/figure/verge.js';
import {Shape} from '../game/figure/shape.js';

const directions=([x,y],[a,b])=>[Math.sign(a-x),Math.sign(b-y)].join(',');
const variants=new Set();
for(let seed=1;seed<=100;seed++){
  const m=makeMap(seed),routes=m.roads;
  assert.equal(m.W,56);assert.equal(m.H,92);
  assert.equal(new Set(routes.map(({pts})=>directions(pts[0],pts[1]))).size,8);
  assert(m.tile.filter(t=>t===TILE.land).length>3000,'道の外の草地');
  assert(m.tracks.length===4&&m.tracks.every(Boolean));
  const corners=[];
  for(const [r,{pts}] of routes.entries()){
    const end=m.nodes[r+1];
    assert.deepEqual(pts[0],[m.cx,m.cy]);
    assert.deepEqual(pts.at(-1),[end.x,end.y]);
    let prev,turns=0;
    for(let i=1;i<pts.length;i++){
      const [x,y]=pts[i-1],[u,v]=pts[i],dx=Math.abs(x-u),dy=Math.abs(y-v);
      assert(dx===0||dy===0||dx===dy,'斜めは45度');
      assert(Math.hypot(dx,dy)>.95&&Math.hypot(dx,dy)<1.7,'節の距離');
      const dir=directions(pts[i-1],pts[i]);
      if(prev&&prev!==dir){turns++;corners.push(i);}
      prev=dir;
      for(const t of [0,.5,1]){
        const tile=m.tile[Math.round(y+(v-y)*t)*m.W+Math.round(x+(u-x)*t)];
        assert(tile===TILE.road||tile===TILE.plaza||tile===TILE.site);
      }
    }
    assert(r<4?turns===3:turns<=2);
  }
  variants.add(corners.join(','));
}
assert(variants.size>90);
const m=makeMap(7),s=new Shape();
const before=structuredClone(m);
trailsOnField(m,()=>s);
assert.deepEqual(m,before,'草の描画で通行や建築、巣を変更しない');
// 道ばたの飾りは、見えない面を作らず・同じ色をまとめて 約25,000（まとめる前は 約46,800）。ふえたら軽さを見直す。
assert(s.pos.every(Number.isFinite)&&s.triangles>0&&s.triangles<30000);
// 底・北・西の面はどのカメラにも映らないので、置かない（game/views.js は南の上か東の上から見る）。
for(let i=0;i<s.norm.length;i+=3)assert(s.norm[i]!==-1&&s.norm[i+1]!==-1&&s.norm[i+2]!==-1,'映らない向きの面');
// 位置と向きが決まっている木の箱と岸に、前から1本の線を通す。
// 同じ線に交わる手前の2面が、奥行きの粗い端末でも別々の段にあるか。
function layers(pos,norm,axis,point){
  const levels=[];
  for(let i=0;i<pos.length;i+=12){
    if(norm[i+axis]!==1)continue;
    const inside=point.every((p,k)=>{
      if(k===axis)return true;
      const a=pos[i+k],b=pos[i+k+6];
      return Math.min(a,b)<p&&p<Math.max(a,b);
    });
    if(inside)levels.push(pos[i+axis]);
  }
  return levels.sort((a,b)=>b-a);
}
for(const kind of ['tree','restree','palm']){
  const shape=new Shape();
  grove(shape,kind);
  const [a,b]=kind==='palm'?layers(shape.pos,shape.norm,1,[.03,0,.05]):
    layers(shape.pos,shape.norm,2,[.01,1.33,0]);
  assert(a-b>.02,kind+' 葉の段が近すぎる');
}
// 1マスの切り出しで岸の木口を点検。広場が重ならない位置にずらす。
const edge=buildField({add(){}},{W:1,H:1,cx:9,cy:9,tile:[1],biome:[0],seed:7,roads:[],props:[],nodes:[]},{});
const {position,normal}=edge.group.children[0].geometry.attributes;
for(const y of [-.65,-.34,-.231]){
  assert.equal(layers(position.array,normal.array,2,[-9,y,0]).length,1,'岸の同じ位置に色板は1枚');
}
const sim=createSim(m,TUNE),copy=createSim(makeMap(7),TUNE);
const formation=march(sim,m,TUNE);
for(let r=0;r<4;r++){
  const p=m.roads[r].pts.length-1;
  const e={id:1,kind:0,r,p};
  formation.assign(e,2,0);
  [e.x,e.y]=sim.at(r,p);
  while(e.p>4){
    const {x,y,p}=e;
    formation.step(e,1,.05,{kx:0,ky:0});
    const [u,v]=sim.at(r,e.p);
    assert(e.p<p&&Math.hypot(e.x-x,e.y-y)<.16,'角を回っても瞬間移動しない');
    assert(Math.hypot(e.x-u,e.y-v)<=.83,'列を外れない');
  }
  // ゲスト側は道と進みだけでボスの足元を再現する。
  for(let i=4;i<=p;i++){
    sim.s.enemies=[{id:i,kind:2,r,p:i,hp:30,max:30,freeze:0}];
    const snapshot=sim.snap();
    assert(copy.load(snapshot));
    const [boss]=copy.s.enemies;
    assert.deepEqual([boss.x,boss.y],sim.at(r,i));
  }
}
console.log('TRAILS OK',variants.size,'layouts / 100, verge triangles',s.triangles);
