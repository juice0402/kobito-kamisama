// 世界の しくみ（game/sim.js）を 見える 形に：敵・砲台・資源の 山・ビーバーの 荷物・弾の 光・ぽんと 出る 印
// 絵は コードだけ。こびと役でも 神さま役（写し）でも 同じ 物を 映す
import { T, bx } from '../engine/core.js';

import { WILD } from './data/farm.js';
import { makeWildView } from './farmView.js';
import { facility,blocks } from './supportView.js';
import { dress } from './captainView.js';
import { toyOf } from './data/captains.js';
import { TUNE } from './data/tune.js';

const RES_COL = [0xb9793a, 0x9aa7b8, 0xffc93a, 0x7fe3ff];   // 木材・鉄・金・水晶（山と 荷物の 色）

function makeEnemy(parent, e, region) {
  const boss = e.kind === 2, quick = e.kind === 1, heavy = e.kind === 3;
  const toy=toyOf[e.kind];
  const color = e.style==='mole'?0x7a4b44:toy ? toy.color : boss ? {lava:0xd64f28,ice:0x558ee1,jungle:0x448a45,ruins:0x8746bc}[region] : quick ? 0xeb6330 : heavy ? 0x394967 : 0x7a4bd6;
  const g = new T.Group(), body = new T.Group(); g.add(body);
  bx(body, .56, .5, .56, 0, .36, 0, color, null, true); bx(body, .44, .2, .44, 0, .68, 0, quick ? 0xffb134 : color, null, true);
  bx(body, .1, .12, .04, -.12, .46, .29, 0xffffff); bx(body, .1, .12, .04, .12, .46, .29, 0xffffff);
  bx(body, .05, .06, .03, -.12, .44, .31, 0x1a1a22); bx(body, .05, .06, .03, .12, .44, .31, 0x1a1a22);
  if(e.style) {
    // 隊列の中で見分けられる記号を模型に付ける。
    const add=(...v)=>bx(body,...v);
    if(e.style==='mole'){
      // 真ちゅうの坑夫灯、桃色の鼻、大きな爪。潜っている間は土と灯りだけ。
      add(.68,.14,.63,0,.79,0,0xd77b1a);add(.30,.27,.18,0,.89,.24,0xffdc68);
      add(.16,.15,.08,0,.89,.36,0xfff7b0);
      add(.19,.13,.15,0,.36,.34,0xff9d97);
      for(const d of [-1,1])add(.22,.17,.38,.35*d,.23,.24,0xffe6bb).rotation.y=d*.32;
    } else if(e.style==='bomb'){
      add(.51,.22,.53,0,.88,0,0x28293a);add(.12,.26,.12,.12,1.07,0,0xff8131);
    } else if(e.style==='medic'){
      add(.52,.13,.14,0,.8,.23,0x7bffac);add(.13,.5,.14,0,.8,.23,0x7bffac);
    } else if(e.style==='soldier'){
      add(.63,.26,.63,0,.8,0,0xdb4438);add(.62,.08,.72,0,.7,.08,0xffc04a);
      add(.13,.13,.08,0,.84,.31,0xffd368).rotation.z=.78;
    } else if(e.style==='spring'||e.style==='dog'||e.style==='mouse'){
      const h=e.style==='spring'?.48:.23;
      for(const d of [-1,1])add(.18,h,.18,.2*d,.8+h*.32,0,e.style==='dog'?0x563625:0xffd67c).rotation.z=-d*.23;
      if(e.style==='dog')add(.23,.12,.16,0,.31,.33,0x2a2022);
    }
  }
  if (boss) {
    // 地域ごとの耳・装甲と胸のコア。歩行中も前がわかる左右の大きな拳。
    const crest = {ice:0x94edff,lava:0xff9d26,jungle:0xb4ef56,ruins:0xf69bff}[region];
    for (const side of [-1,1]) {
      bx(body,.22,.11,.36,side*.37,.56,0,crest);
      bx(body,.2,.17,.23,side*.37,.21,.16,0x253b5b);
      bx(body,.16,.046,.075,side*.13,.54,.292,0x20273e).rotation.z = side*.24;
      bx(body,.13,.12,.13,side*.2,1.01,0,crest);
      bx(body,.19,.14,.3,side*.16,.09,.06,0x283755);
      bx(body,.24,.42,.34,side*.37,.36,0,color);
      bx(body,.14,.3,.14,side*.2,.82,0,0xffc33a);
    }
    bx(body,.29,.16,.09,0,.23,.3,0x223951);
    bx(body,.13,.13,.1,0,.23,.32,crest).rotation.z = Math.PI/4;
    bx(body,.16,.12,.18,0,.78,.18,0xffc040);
    bx(body,.08,.07,.09,0,.81,.245,crest);
  }
  // 重装兵：上からも見える銀の肩当てと金の帯
  if (heavy && e.style!=='mole') {
    for (const side of [-1,1]) bx(body,.2,.34,.58,side*.34,.5,0,0xa9bfd3);
    bx(body,.62,.12,.6,0,.79,0x647fa7);
    bx(body,.12,.06,.62,0,.87,0,0xffc356);
  }
  if (quick && e.style!=='mole') bx(body,.14,.24,.36,0,.78,-.13,0xffdc55);
  if (!toy && !heavy && !boss && !quick && e.style!=='mole') {
    for (const side of [-1,1]) bx(body,.12,.17,.14,.2*side,.73,-.04,0xd997ff);
  }
  const stun = bx(g,.44,.12,.44,0,boss ? 1.16 : .99,0,0x6cfaff);
  const bar = bx(g, .6, .07, .07, 0, boss ? 1.32 : 1.12, 0, 0xff5a6a, { emissive: 0xff2a3a, emissiveIntensity: .5 });
  g.userData = { body, bar, stun, t: Math.random() * 6, hit: 0 };
  if(e.style==='mole'){
    const burrow=new T.Group();g.add(burrow);
    for(let i=0;i<5;i++){
      const d=i*.21;
      bx(burrow,.43-d*.26,.32-d*.25,.31,Math.sin(i*4)*.19,.1,.1-d,i%2?0xb77539:0x90522c);
    }
    bx(burrow,.25,.16,.25,0,.26,.17,0xffcf43);
    g.userData.burrow=burrow;
  }
  if (toy) {
    g.userData.dress=dress(body,toy);
    bar.position.y=toy.id==='bear'?2.25:1.48; stun.position.y=bar.position.y-.12;
    g.userData.toy=toy;
  }
  if (boss) {
    const crown=new T.Group();body.add(crown);
    for (let i=-2;i<=2;i++) bx(crown,.11,.23+(i%2?.03:.14),.11,i*.115,1.12,0,0xff9d20);
    // 怒ると肩のからくりが開く。上空からも形で地域を区別できる。
    const parts=[];
    for(const side of [-1,1]){
      const arm=new T.Group();body.add(arm);arm.position.set(side*.34,.55,-.03);
      const piece=(w,h,d,x,y,z,color)=>bx(arm,w,h,d,x*side,y,z,color);
      if(region==='ice'){
        for(let j=0;j<3;j++){
          const crystal=piece(.13,.58-.09*j,.15,.04+j*.1,.21-j*.05,.03-j*.08,j===1?0xf1ffff:0x8ee8ff);
          crystal.rotation.z=-side*(.14+j*.31);
        }
      }else if(region==='lava'){
        piece(.3,.3,.33,.05,.13,0,0x553136);
        piece(.24,.13,.26,.05,.34,0,0xff822c);
        piece(.13,.2,.14,.05,.45,0,0xffd33f);
      }else if(region==='jungle'){
        for(let j=-1;j<=1;j++)piece(.5,.12,.17,.17,.16,.13*j,j?0x4fc969:0xb3ed55).rotation.y=side*j*.57;
        piece(.16,.15,.16,.05,.27,0,0xff643d);
      }else{
        piece(.23,.56,.36,.11,.09,0,0xd6934d);
        piece(.3,.11,.42,.11,.4,0,0xffdf83);
        piece(.16,.16,.09,.11,.12,.19,0xabfff4).rotation.z=.785;
      }
      parts.push(arm);
    }
    g.userData.rage=(mad,t)=>{
      crown.visible=mad;
      parts.forEach((arm,i)=>{
        arm.rotation.z=(i?1:-1)*(mad?-.72+.12*Math.sin(t*7):.08*Math.sin(t*3));
        arm.scale.setScalar(mad?1.28:.87);
      });
    };
    g.userData.crown=crown;
  }
  parent.add(g); return g;
}
function makeTurret(parent,type) {
  if(type===-1)return blocks(parent);
  const g = new T.Group(), head = new T.Group(); head.position.y = .62; g.add(head);
  bx(g, .7, .22, .7, 0, .11, 0, 0x5a6478, null, true); bx(g, .44, .34, .44, 0, .39, 0, 0x7c88a0, null, true);
  bx(head, .46, .3, .46, 0, .12, 0, 0x2fb7c9, null, true); bx(head, .16, .16, .56, 0, .14, .42, 0x248e9c, null, true); bx(head, .2, .2, .1, 0, .14, .72, 0x1a2a3a);
  bx(g,.58,.08,.58,0,.55,0,0xffad27);
  bx(head,.2,.08,.26,0,.31,-.03,0x91f7ff);
  bx(head,.22,.21,.09,0,.14,.63,0xffad27);
  for (const side of [-1,1]) {
    bx(head,.08,.16,.29,side*.247,.11,0,0x1c7389);
    bx(head,.1,.08,.12,side*.25,.1,0,0xffbd46);
  }
  const crown = new T.Group(); head.add(crown);
  bx(crown,.58,.08,.47,0,.32,0,0xffc338);
  bx(crown,.12,.12,.12,0,.42,0,0xffed8f);
  if(type>0){
    const shade=[0,0xffc84a,0xde5136,0xa55dd1,0x55d7ed,0xff7b35,0x995c42,0x4fcb87,0x44587d][type];
    bx(head,.48,.14,.48,0,.3,0,shade);
    if(type===2)bx(head,.34,.31,.46,0,.17,.56,shade);
    if(type===1||type===5)bx(head,.09,.14,.47,.16,.16,.58,shade);
    if(type===3||type===4)bx(head,.23,.22,.23,0,.51,0,shade).rotation.y=.78;
    if(type===6||type===7)bx(head,.84,.11,.17,0,.21,.41,shade);
    if(type===8)bx(head,.15,.15,.84,0,.14,.63,shade);
  }
  g.userData = { head, crown, grow: 0 };
  parent.add(g); return g;
}

export function createSimView(scene, getWorld) {
  const root = new T.Group(); scene.add(root);
  let patrolling=[];
  const enemies = new Map(), traps = [], route = [];
  // 2方向でも点滅させず、進路と最終区間をそれぞれ示す。
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  for (let i=0;i<20;i++) {
    const arrow = new T.Group();
    for (const side of [-1,1]) {
      bx(arrow,.18,.05,.45,.13*side,.06,0,0xff8127).rotation.y = -side*Math.PI/4;
    }
    root.add(arrow); route.push(arrow);
  }
  const danger = [0,1].map(()=>bx(root,1.6,.06,1.6,0,.11,0,0xff3d46)); let turrets = [], piles = [], rays = [], puffs = [];
  const cargo = new T.Group(); root.add(cargo);
  const cargoBox = [0, 1, 2].map(i => bx(cargo, .24, .2, .24, 0, .68 + i * .2, -.06, 0xffffff, null, true));
  const rayMat = new T.MeshBasicMaterial({ color: 0xfff2a0, transparent: true, opacity: .95, depthWrite: false });
  const BOX = cargoBox[0].geometry;
  const at = (o, x, y) => { const [X, Z] = getWorld().toWorld(x, y); o.position.x = X; o.position.z = Z; };

  // 画面外の火花を作らず、弾28・粒48の上限内で箱と材質を再利用する。
  const spareRays=[], spareParts=[];
  const recycle=(m,pool)=>{root.remove(m);pool.push(m);};
  const clearEffects=()=>{
    for(const r of rays)recycle(r.m,spareRays);
    for(const p of puffs)recycle(p.m,spareParts);
    rays=[];puffs=[];
  };
  let visibleHere=()=>true;
  const wild=makeWildView(root,at);
  const fixtures = [];
  let lastView;
  const V = {};
  V.reset = sim => {
    wild.reset();
    while (fixtures.length) root.remove(fixtures.pop());
    for (const g of [...enemies.values(), ...turrets, ...piles]) root.remove(g);
    clearEffects();
    enemies.clear(); turrets = [];
    // 資源の 山：場所ごとに 箱を ならべて おく（数だけ 見せる）
    piles = sim.resNodes.map((n, k) => {
      const g = new T.Group(), c = RES_COL[['wood', 'iron', 'gold', 'crystal'].indexOf(n.res)]; at(g, n.x, n.y);
      for (let i = 0; i < 9; i++) {
        const item = new T.Group(); g.add(item);
        item.position.set((i%3-1)*.48,.12+Math.floor(i/3)*.25,(i%2)*.18-.09);
        bx(item,.42,.21,.24,0,0,0,c,null,true);
        if (n.res==='wood') bx(item,.04,.18,.2,-.21,0,0,0xffd597);
        if (n.res==='iron') bx(item,.34,.04,.2,0,.12,0,0xe0efff);
        item.visible=false;
      }
      root.add(g); return g;
    });
    cargo.visible = false;
  };

  function puff(x, y, col, n = 5, up = 1, material='') {
    if(!visibleHere(x,y))return;
    for (let i = 0; i < n && puffs.length<48; i++) {
      const m=spareParts.pop()||new T.Mesh(BOX,new T.MeshBasicMaterial({color:col,transparent:true}));
      m.material.color.setHex(col);m.material.opacity=1;
      m.rotation.set(0,0,0);m.scale.setScalar(.14);
      if(material==='cloth')m.scale.setScalar(.18+i%3*.045);
      if(material==='tin')m.scale.set(.08,.28,.09);
      if(material==='wood')m.scale.set(.28,.17,.23);
      if(material==='plastic')m.scale.set(.22,.09,.22);
      at(m, x, y); m.position.y = .5; root.add(m);
      const a = Math.random() * 6.28; puffs.push({ m, vx: Math.cos(a) * 1.4, vz: Math.sin(a) * 1.4, vy: 2.2 * up + Math.random(), t: material? .75:.45,
        spin:material==='cloth'?2:material?9+i%5:0 });
    }
  }

  // sim＝世界・dt・beaver＝ビーバーの 模型（荷物を のせる）
  V.draw = (sim, dt, beaver, overview) => {
    const s = sim.s;
    visibleHere=(x,y)=>overview||Math.abs(x-s.run.heroX)<15&&Math.abs(y-s.run.heroY)<15;
    wild.draw(sim,overview);
    if(lastView!==overview){
      lastView=overview;
      clearEffects();
    }
    // できごと（1回だけ 見せる）
    for (const e of s.ev) {
      if (e.k === 'hit') puff(e.x, e.y, RES_COL[e.res], 3, .7);
      else if (e.k === 'pop') puff(e.x, e.y, RES_COL[e.res], 8);
      else if (e.k === 'dep'&&(!overview||!e.wild)) puff(e.x, e.y, RES_COL[e.res], 8);
      else if (!overview && e.k==='die') puff(e.x,e.y,e.kind===3?0xc9d4e5:0xf8ae52,6,1.25,e.kind===3?'tin':'wood');
      else if (!overview && e.k==='wild') puff(e.x,e.y,WILD[e.id][1],e.id>=12?19:9,1.34,e.id===10?'cloth':e.id===1?'plastic':'tin');
      else if (!overview && e.k==='pulse') puff(e.x,e.y,0xff642f,7,1.2,'plastic');
      else if (!overview && e.k==='fix') puff(e.x,e.y,0x82ffab,3);
      else if (e.k === 'hurt') puff(e.x, e.y, 0xff4a5a, 12);
      else if (e.k === 'build') puff(e.x, e.y, 0x7fe3ff, 10);
    }
    while (traps.length > s.traps.length) root.remove(traps.pop());
    s.traps.forEach((t,i) => {
      if (!traps[i]||traps[i].userData.kind!==t.kind) {
        if(traps[i])root.remove(traps[i]);
        const g = new T.Group(); root.add(g); traps[i]=g; g.userData.kind=t.kind;
        bx(g,.84,.12,.84,0,.06,0,0x58677e);
        bx(g,.44,.21,.44,0,.2,0,0x9aa7b8);
        bx(g,.8,.12,.8,0,.36,0,[0xffad27,0xef5735,0x49dff5,0xd960dc][t.kind||0]);
        if(t.kind===1)bx(g,.18,.21,.18,0,.52,0,0xffd856);
        if(t.kind===2)bx(g,.28,.28,.28,0,.57,0,0xddffff).rotation.z=.785;
        if(t.kind===3)for(const side of [-1,1])bx(g,.15,.31,.15,.25*side,.52,0,0xffe6c6);
      }
      at(traps[i],t.x,t.y);
    });
    let index=0;
    const show=(id,p,level)=>{
      let g=fixtures[index];
      if(g?.userData.id!==id){
        if(g)root.remove(g);
        g=fixtures[index]=facility(root,id);
      }
      at(g,p.x,p.y);
      g.position.y=(id===5||id===11||id===12)?.044*(1+Math.sin(s.t*6+index)):0;
      g.scale.setScalar((overview?1.48:1)*(1+.06*(level-1)));index++;
    };
    for(const t of s.run.stations)show(t.id,t,t.level);
    for(const f of s.trip.rigs)show(5,sim.resNodes[f.node],f.level);
    while(fixtures.length>index)root.remove(fixtures.pop());
    const paths=sim.raids.trails();
    let track=0;
    for(let j=0;j<4&&track<2;j++)if(paths&(1<<j)){
      const lane=sim.enemyRoad+j, tile=danger[track];
      tile.visible=sim.raids.sector(j)===1;
      if(tile.visible)at(tile,...sim.at(lane,4));
      for(let i=0;i<10;i++){
        const dot=route[track*10+i], p=6+i*3-(reduced?.matches?0:(s.t*2)%3);
        const [x,y]=sim.at(lane,p), [nx,ny]=sim.at(lane,p-.6);
        dot.visible=true;at(dot,x,y);dot.rotation.y=Math.atan2(nx-x,ny-y);
        dot.scale.setScalar(overview?1.85:1);
      }
      track++;
    }
    for(let i=track;i<2;i++)danger[i].visible=false;
    for(let i=track*10;i<route.length;i++)route[i].visible=false;
    // 敵
    const seen = new Set();
    const boss=s.enemies.find(e=>e.kind===2);
    const group=s.enemies.slice();
    patrolling=[];
    if(!sim.coop.drill&&(!boss||boss.duel))for(let i=0;i<4;i++){
      if(sim.trip.cleared(i)||boss?.r===sim.enemyRoad+i)continue;
      const max=TUNE.bossHp[s.cores];
      group.push({...sim.posts.posts[i],...sim.posts.look(i),id:-10-i,kind:2,hp:max-sim.posts.damage(i),max,freeze:0});
      patrolling.push(i);
    }
    for (const e of group) {
      if(overview&&!e.cap&&e.kind!==2)continue;
      let g = enemies.get(e.id); if (!g) { g = makeEnemy(root,e,sim.regions[e.r-sim.enemyRoad]); g.userData.hp = e.hp; g.userData.lane=e.r-sim.enemyRoad; enemies.set(e.id, g); }
      g.scale.setScalar((e.kind === 2 ? 2.55 : e.cap ? 1.58 : e.child ? .79 : e.kind === 1 ? .93 : 1.14) * (overview ? 1.65 : 1));
      g.userData.stun.visible = e.freeze > 0;
      seen.add(e.id); const u = g.userData; u.t += dt;
      if (e.hp < u.hp) u.hit = .18; u.hp = e.hp; u.hit = Math.max(0, u.hit - dt);
      const [nx, ny] = sim.at(e.r, Math.max(0, e.p - .6)); at(g, e.x, e.y);
      if (Math.hypot(nx - e.x, ny - e.y) > .01) g.rotation.y = e.face??Math.atan2(nx - e.x, ny - e.y);
      if(u.hit&&Number.isFinite(e.push)){
        g.position.x+=Math.sin(e.push)*u.hit;g.position.z+=Math.cos(e.push)*u.hit;
      }
      u.body.rotation.z=e.tell?.26:Math.sin(u.t*8)*.075;
      u.body.position.y = e.leap>0?.83*Math.sin(e.leap/.94*Math.PI):Math.abs(Math.sin(u.t*6))*.1; const k = 1 + u.hit * 2.2; u.body.scale.set(k, 2 - k, k);
      if(u.burrow){
        u.body.visible=!e.dig;u.burrow.visible=!!e.dig;
        u.burrow.position.y=Math.abs(Math.sin(u.t*17))*.09;
      }
      if(u.rage)u.rage(e.hp<=e.max*TUNE.bossRage,u.t);
      if(u.dress) u.dress(e,u.t);
      u.x=e.x;u.y=e.y;
      u.bar.scale.x = .6 * Math.max(.05, e.hp / (e.max || e.hp)); u.bar.visible = !e.dig && e.hp < (e.max || e.hp);
    }
    for (const [id, g] of enemies) if (!seen.has(id)) {
      const u=g.userData;
      if(u.toy) {
        const col={cloth:0xfff2df,tin:0xcce6fc,wood:0xffac56,plastic:u.toy.color};
        puff(u.x,u.y,col[u.toy.material],8,1.6,u.toy.material);
        puff(u.x,u.y,u.toy.color,5);
      }
      if(u.crown&&id>=0&&!patrolling.includes(g.userData.lane)) puff(u.x,u.y,0xffda5d,23,1.9);
      root.remove(g); enemies.delete(id);
    }
    // 砲台
    while (turrets.length > s.turrets.length) root.remove(turrets.pop());
    s.turrets.forEach((t, i) => {
      let g=turrets[i];
      if(!g||g.userData.type!==t.type){
        if(g)root.remove(g);
        g=turrets[i]=makeTurret(root,t.type);g.userData.type=t.type;
      }
      const u=g.userData;
      g.rotation.z=t.broken?1.08:0;
      const recoil=Math.max(0,((t.flash||0)-.08)/.16);
      u.head.position.y=(t.type===-1?.59:.62)+recoil*.09;
      u.head.position.x=-Math.sin(t.a)*recoil*.15;
      u.head.position.z=-Math.cos(t.a)*recoil*.15;
      if(!u.flash)u.flash=bx(u.head,.24,.24,.29,0,.14,.93,0xfff19c);
      u.flash.visible=recoil>.25;u.flash.rotation.z=recoil*2;
      u.crown.visible=!!t.up;
      u.head.rotation.z=t.jam?.55:t.ink?-.3:0;
      at(g, t.x, t.y); u.head.rotation.y = t.a;
      u.grow = Math.min(1, u.grow + dt * 5); g.scale.setScalar((.4 + u.grow * .75)*(overview ? 1.55 : 1)*(t.type>0&&sim.industry.aura(15,t)?1.4:1));
    });
    // 弾の 光（砲台 → 敵）
    if(!overview)for (const h of s.shots) {
      if(rays.length>=TUNE.shotMax)break;
      if(!visibleHere(h.ex,h.ey)&&!visibleHere(h.x,h.y))continue;
      puff(h.ex,h.ey,0xffe589,2,.58);
      const w = getWorld(), [x0, z0] = w.toWorld(h.x, h.y), [x1, z1] = w.toWorld(h.ex, h.ey), L = Math.hypot(x1 - x0, z1 - z0);
      const m = spareRays.pop()||new T.Mesh(BOX, rayMat); m.scale.set(.063, .063, L); m.position.set((x0 + x1) / 2, .78, (z0 + z1) / 2); m.rotation.y = Math.atan2(x1 - x0, z1 - z0);
      root.add(m); rays.push({ m, t: .09 });
    }
    rays = rays.filter(r => (r.t -= dt) > 0 || (recycle(r.m,spareRays), false));
    puffs = puffs.filter(p => {
      if ((p.t -= dt) <= 0) { recycle(p.m,spareParts); return false; }
      if(p.spin){p.m.rotation.z+=p.spin*dt;p.m.rotation.y+=p.spin*.75*dt;}
      p.vy -= 9 * dt; p.m.position.x += p.vx * dt; p.m.position.z += p.vz * dt; p.m.position.y = Math.max(.07, p.m.position.y + p.vy * dt); p.m.material.opacity = Math.min(1, p.t * 4);
      return true;
    });
    // 資源の 山と ビーバーの 荷物
    piles.forEach((g, k) => g.children.forEach((c, i) => { c.visible = i < s.piles[k]; }));
    cargo.visible = s.bv.carry > 0;
    if (cargo.visible) {
      cargo.position.copy(beaver.position); cargo.rotation.y = beaver.rotation.y; cargo.scale.copy(beaver.scale);
      cargoBox.forEach((c, i) => { c.visible = i < s.bv.carry; c.material = matOf(s.bv.res); });
    }
    s.ev.length = 0;
  };
  const mats = RES_COL.map(c => new T.MeshLambertMaterial({ color: c })), matOf = i => mats[i] || mats[0];
  V.count = () => ({ patrolling, enemies: enemies.size-patrolling.length, wild:wild.count(), parts:puffs.length, rays:rays.length, turrets: turrets.length });
  return V;
}
