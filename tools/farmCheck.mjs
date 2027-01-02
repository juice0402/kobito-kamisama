// 地上の敵と会計、同じ便りで描く神さまの画面を別々に点検。
import {makeMap,TILE} from '../game/mapgen.js';
import {createSim} from '../game/sim.js';
import {TUNE as T} from '../game/data/tune.js';
import {WILD,RED,BLUE,REX,TRAIN,UFO,CRAB,BEAR,CAT,GREEN,RABBIT} from '../game/data/farm.js';
import {NET} from '../game/data/net.js';

export function checkFarm(ok) {
  const map=makeMap(5), make=(seed=5)=>createSim(seed===5?map:makeMap(seed),T);
  const camp=(sim,k)=>sim.s.farm.camps.find(c=>c.kind===k);
  const step=(sim,p,dt=.05)=>sim.step(dt,{kx:p.x,ky:p.y,bx:p.x,by:p.y});
  const run=(sim,p,time)=>{
    for(let i=0;i<time*20;i++){
      step(sim,typeof p==='function'?p(i):p);sim.s.ev.length=0;
    }
  };
  // 全種類を対象にする戦闘試験は、通常の開幕を経て巣がそろってから始める。
  const hunt=()=>{const a=make();run(a,map.spawn,7);return a;};
  ok(NET.ver==='k29','通信の版（オペレーターをシンプルに）');
  const starts=new Set();
  for(const [W,H] of [[36,56],[48,80],[T.mapW,T.mapH],[64,110]])for(let seed=1;seed<=40;seed++){
    const m=makeMap(seed,{W,H}),a=createSim(m,T),b=createSim(m,T),c=a.s.farm.camps;
    starts.add(c[0].kind);
    ok(JSON.stringify(c)===JSON.stringify(b.s.farm.camps),'同じタネで巣が変わる');
    ok(new Set(c.map(o=>o.kind)).size===12 && c.every(o=>m.tile[o.x+o.y*W]===TILE.land
      && !a.industry.spot(o)),'12か所の巣と置き場 '+seed);
    ok(Math.hypot(m.spawn.x-c[0].x,m.spawn.y-c[0].y)<=11,'初めの寄り道 '+seed);
  }
  ok(starts.size===6,'近場の種類の変化');
  for(let k=0;k<12;k++){
    const a=hunt(),b=make(),c=camp(a,k),s=a.s;
    const snap=JSON.stringify(a.snap()),e=c.toys[0],x=e.x;
    e.x+=.2;
    ok(snap===JSON.stringify(a.snap()),'通常の野良・強化対象の個別位置は同期不要');
    e.x=x;s.left=999;
    ok(a.arsenal.canTrap(1,c.x,c.y)===''&&!a.arsenal.drop(c.x,c.y),'巣で罠と砲台を使える');
    // 位置を変えながら攻撃。装備や特定カードの指定なし。
    for(let i=0;i<420&&!c.back;i++)step(a,{x:c.x+Math.sin(i/10),y:c.y+Math.cos(i/10)});
    ok(c.back>s.t&&!c.toys.length&&s.run.coins>0,'通常装備だけで '+WILD[k][0]);
    if(k>=RED)ok(a.farm.active(k)&&s.farm.until[k-RED]-s.t<=T.buffTime,'一時効果開始');
    if(k===2||k===3||k===4||k===5)ok(s.res[0]+s.res[1]>0,'基本資源の報酬');
    const coins=s.run.coins, m=a.snap();
    ok(b.load(m)&&b.load(m)&&b.s.run.coins===coins&&b.s.hp===T.homeHp,'撃破報酬と拠点耐久の再送');
    if(k>=RED)ok(Math.abs(camp(b,k).back-c.back)<.051&&b.farm.active(k),'神さまに残り時間を復元');
    const invalid={...m,f:m.f.slice(1),a:[...m.a]};invalid.a[2]=0;
    ok(!b.load(invalid)&&b.s.hp===T.homeHp,'壊れた便りは全部拒否');
    // 隣の巣も交戦する。最後の操作から8秒の交戦が切れた後の収入を比較する。
    run(a,c,9);
    const idleCoins=s.run.coins;
    run(a,c,2*T.buffReturn-9);
    ok(c.toys.length&&c.cycle===2&&s.run.coins===idleCoins&&!a.farm.active(k),'放置した砲台で再出現直後に自動撃破できる '+k);
    ok(c.toys[0].x!==x,'再出現位置に変化');
  }
  {
    const a=make(), c=camp(a,0),s=a.s;
    ok(!a.arsenal.trap(1,c.x,c.y),'巣に花火罠');
    step(a,c);
    ok(c.back&&s.run.coins===9&&s.traps.length===1&&s.traps[0].kind===1,'ネズミをまとめて撃破');
    run(a,map.spawn,7);
    const crab=camp(a,CRAB).toys[0];crab.face=0;
    a.farm.strike(crab,{x:crab.x,y:crab.y+1},1);const first=crab.hp;
    a.farm.strike(crab,{x:crab.x,y:crab.y-1},1);
    ok(crab.max-first<first-crab.hp,'カニの背中をねらう');
  }
  {
    const a=make(),s=a.s,B=a.arsenal;
    for(let i=0;i<3;i++)ok(!B.drop(...map.roads[i].pts[5]),'防衛の3基');
    const first=s.turrets[0],last=s.turrets[2];
    ok(B.next()===last&&first.keep,'最終枠まで自動保護しない');
    B.protect(2);
    const c=camp(a,RED);
    ok(B.drop(c.x,c.y)==='locked'&&!B.recall(false),'保護した防衛線は勝手に撤去しない');
    B.protect(1);
    ok(!B.drop(c.x,c.y)&&s.turrets[0]===first&&s.turrets[1]===last,'保護していない枠だけ回収');
    const data=JSON.stringify(a.snap());
    ok(!data.includes('keep'),'保護操作はこびとだけ');
    s.left=0;run(a,c,5);
    ok(s.wave===1&&s.enemies.length>0,'狩り中も進軍が続く');
  }
  // 実際に上がった威力・採取量・報酬・歩速を比較。取得しただけの飾りは不可。
  for(let k=RED;k<REX;k++){
    const score=buff=>{
      const a=hunt(),s=a.s;
      if(buff)s.farm.until[k-RED]=50;
      if(k===CAT){a.economy.loot({hp:0,kind:0,x:0,y:0});return s.run.coins;}
      if(k===GREEN){const v=a.veins[0];v.hits=T.mineHits-1;a.mine(v.x,v.y);return s.piles[v.node];}
      if(k===RABBIT)return a.trip.speed();
      const c=camp(a,5);
      if(k!==BEAR)a.arsenal.drop(c.x,c.y);
      if(k===BLUE){s.turrets[0].broken=7;step(a,c);return 7-s.turrets[0].broken;}
      run(a,c,1.62);
      return T.wildHp[5]-(c.toys[0]?.hp||0);
    };
    ok(score(true)>score(false),'強化の実効値 '+WILD[k][0]);
  }
  {
    const a=hunt(),s=a.s, c=camp(a,RED), e=c.toys[0];
    const t={x:e.x+2,y:e.y,type:1};
    s.run.heroX=e.x+1;s.run.heroY=e.y;
    const start=e.hp;a.farm.strike(e,t,1);const front=e.hp;
    s.run.heroX=e.x-1;a.farm.strike(e,t,1);
    ok(front-e.hp>start-front&&!!e.cross,'挟撃は移動と固定砲台の組合せで成立');
    s.farm.next=0;
    const r=a.trip.lane(), [x,y]=a.at(r,6);
    s.enemies.push({kind:0,r,p:6,hp:5,max:5,x,y,freeze:0});
    step(a,a.home);
    ok(!s.farm.big,'拠点近くに敵がいると大型の出現を保留');
    s.enemies=[];step(a,a.home);
    ok(!!s.farm.big,'危険が去ると大型が出現');
    const invalid=a.snap(),b=make();
    invalid.f[2]+=99999;
    ok(!b.load(invalid),'不正なバフ時刻を拒否');
    const c0=s.run.coins;s.left=300;
    run(a,a.home,T.eventLife+.25);
    ok(!s.farm.big&&s.run.coins===c0&&s.hp===T.homeHp,'見送った大型は無報酬で退出');
  }
  // 入り口の砲台だけでは地下を狙えない。足音・足元罠・設備のどれでも引き出せる。
  for(const help of ['wait','walk','trap','tower']){
    const sim=make(), {s}=sim,r=sim.trip.lane(), [x,y]=sim.at(r,18);
    const e={id:1,r,kind:0,p:18,hp:7,max:7,freeze:0,x,y,file:0,side:0,style:'mole'};
    s.left=500;s.enemies.push(e);
    sim.arsenal.add({x,y},1);
    run(sim,sim.home,.6);
    const copy=make();
    ok(e.dig&&e.hp===7&&copy.load(sim.snap())&&!copy.s.enemies.length&&copy.s.run.alert===2&&copy.s.run.sector===1,
      '潜った兵は個別に見せず、工房方面の危険だけ伝える');
    if(help==='trap')s.traps.push({kind:0,x:e.x,y:e.y});
    if(help==='tower')s.run.stations.push({id:7,level:1,x:e.x,y:e.y});
    const p=help==='walk'?{x:e.x,y:e.y}:sim.home;
    step(sim,p);
    if(help==='wait'){
      ok(e.dig,'砲台は潜った相手を掘り出さない');
      run(sim,p,6);
      ok(e.used&&!e.dig&&e.p<=T.moleEnd,'防衛線を越えた後に地上へ戻る');
      run(sim,p,8);ok(s.hp===T.homeHp-1&&!s.enemies.length,'対処せずにいると侵入する');
    }else{
      ok(!e.dig&&e.used&&e.freeze>0&&s.traps.length===0,'迎撃手段 '+help);
      run(sim,p,2);
      ok(e.hp<7&&!e.dig,'掘り出したモグラは再度潜らず攻撃が届く '+help);
    }
  }
  const seen=new Set();
  for(let i=1;i<=20&&seen.size<3;i++){
    const a=make(i), b=make(i),s=a.s, f=s.farm;
    s.left=900;f.next=0;
    step(a,a.home);const c=f.big;
    ok(c&&c.end>s.t&&b.load(a.snap())&&b.s.farm.big.kind===c.kind,'大型の出現と共有');
    seen.add(c.kind);
    const old=s.run.coins;
    a.arsenal.drop(c.x,c.y);
    if(c.kind===TRAIN){
      c.toys[0].hp=0;step(a,c);
      ok(s.run.coins>old&&c.toys.length===2&&b.load(a.snap())&&b.s.farm.big.cars===2,'途中で離れても貨物の報酬');
    }
    for(let j=0;j<1000&&f.big;j++){
      step(a,{x:c.x+Math.sin(j/10),y:c.y+Math.cos(j/10)});
      if(!(j%5))ok(b.load(a.snap()),'大型との交戦を復元');
    }
    ok(!f.big&&s.run.coins>old&&s.hp===T.homeHp,'大型を任意撃破 '+c.kind);
    if(c.kind===REX)ok(f.power===1,'恐竜の永続強化');
    if(c.kind===TRAIN)ok(s.res[2]+s.res[3]===1,'列車完走の貴重資源');
    if(c.kind===UFO)ok(s.res[0]&&s.res[1]&&a.farm.active(BLUE),'UFOから素材と復帰強化');
    ok(b.load(a.snap())&&!b.s.farm.big&&s.run.coins===b.s.run.coins,'大型撃破後に表示と報酬が一致');
    const fresh=make(i);ok(!fresh.s.farm.power&&!fresh.s.run.coins&&!fresh.s.farm.until.some(Boolean),'新しい旅に強化を持ち越さない');
  }
  ok(seen.size===3,'大型の3種抽選');
  const a=make(),s=a.s,h=a.home;
  s.left=0;a.waves[0].units=[0,0,0,0];run(a,h,6);
  ok(new Set(s.enemies.map(e=>e.file)).size===3,'隊列は横3列');
  ok(s.enemies.some(e=>{const [x,y]=a.at(e.r,e.p);return Math.hypot(x-e.x,y-e.y)>.4;}),'道幅を活用する');
}
