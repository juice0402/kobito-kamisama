// 小さな箱を上面・側面・正面で描く。カードとボタンは同じ絵を使う。
const path = (d, c) => '<path fill="#'+c+'" d="'+d+'"/>';
function box(x,y,w,h,c,top,side) {
  return path('M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z',c)
    + path('M'+x+' '+y+'l6 -5h'+w+'l-6 5Z',top)
    + path('M'+(x+w)+' '+y+'l6 -5v'+h+'l-6 5Z',side);
}
const steel = (x,y,w,h) => box(x,y,w,h,'9aa7b8','e0efff','58677e');
const gold = (x,y,w,h) => box(x,y,w,h,'ffad27','ffe681','cc5d16');
const cyan = (x,y,w,h) => box(x,y,w,h,'2fb7c9','91f7ff','14677e');
const face = c => path('M5 12H10V7H30V12H35V31H29V36H11V31H5Z',c)
  + path('M10 17h5v6h-5zM25 17h5v6h-5z','12233a');
// 40四方の玩具。盤上と同じ砲身・金の帯・金属の台座を使う。
const shine = path('M6 5h2v3h3v2H8v3H6v-3H3V8h3z','fffbd9');
const art = {
  blocks:box(2,29,28,8,'d68340','ffe6a2','a54425')+box(5,14,18,15,'ee623b','ffb654','a33f29')+gold(14,11,14,10)+path('M22 10h4v17h-4Z','472923'),
  clock:steel(6,28,22,10)+gold(3,10,27,21)+path('M7 12h19v16H7z','fff5d1')+path('M15 13h3v7h6v3h-9Z','273d56'),
  wind:path('M1 20H23V16H34V9H30V6H20V11H14V7H18V2H32V5H39V18H34V22H1ZM4 26H30V29H34V36H28V39H16V33H27V30H4Z','a5faff')+shine,
  fire:path('M4 18H9V10H15V2H23V12H29V17H35V29H30V35H10V32H5Z','ff7144')+path('M14 34V23H19V15H22V21H27V35Z','ffe583'),
  shield:path('M3 9L20 2 37 9V24L20 39 3 24Z','ffb737')+path('M8 12L20 7 32 12V22L20 32 8 22Z','42bddd')+shine,
  battery:steel(11,8,10,8)+box(6,14,21,23,'6ac845','bbff6f','387930')+path('M14 16h5v6h5v5h-5v5h-5v-5h-5v-5h5z','ffffae'),
  factory:steel(2,22,27,15)+gold(4,16,22,8)+steel(19,7,7,11)+path('M5 26h6v6H5zM16 26h6v6h-6z','223853'),
  belt:steel(2,17,29,14)+path('M4 18l6 7-6 4h6l6-4-6-7zM16 18l6 7-6 4h6l6-4-6-7Z','ffd338'),
  totem:steel(2,30,29,7)+gold(8,21,18,10)+box(5,10,22,12,'d95542','ff9977','992020')+path('M7 13h6v5H7zM18 13h6v5h-6z','45293b'),
  stage:gold(1,29,30,8)+cyan(6,20,18,10)+shine+path('M17 2L22 12 32 13 25 19 27 29 17 24 8 29 10 19 2 13 13 12Z','ffea4c'),
  antenna:steel(2,32,29,5)+steel(14,11,5,22)+cyan(11,8,10,9)+path('M2 5H8V9H5V18H9V22H3ZM30 5h6v17h-6v-4h3V9h-3Z','ffe175'),
  magnet:path('M3 5H13V24H26V5H36V30H31V35H8V30H3Z','e44957')+steel(3,6,8,6)+steel(26,6,8,6),
  copy:cyan(15,10,17,16)+gold(2,22,18,15)+shine,
  expand:gold(6,11,22,21)+path('M11 24h5v-6h-4l8-6 7 6h-5v6h5l-8 6Z','fff0b4'),
  arrow:path('M3 30L22 11 15 4H36V25L30 18 11 37Z','ffe6aa')+shine,
  scope:steel(3,15,17,19)+cyan(11,20,21,7)+gold(13,9,14,7),

  gem: path('M20 1L37 18 20 39 3 18Z','224873')+path('M20 3L35 18 20 36 5 18Z','55ebff')
    + path('M5 18H35L20 36Z','087de6')+path('M20 3V18H5Z','dcffff')
    + path('M20 18L28 18 20 36 12 18Z','2bcbfe')+shine,
  drill: steel(4,30,25,7)+gold(4,11,25,10)+steel(10,23,14,5)+path('M4 16H31V20H4ZM11 28H24L18 36Z','314867'),
};
for (const [id,color,ears] of [
  ['dog','bd7437','M2 7h8v18H2zM30 7h8v18h-8z'],['rabbit','fff5db','M8 0h7v16H8zM25 0h7v16h-7z'],
  ['bee','ffd32d','M0 9h7v13H0zM33 9h7v13h-7z'],['elephant','87c8eb','M0 9h7v15H0zM33 9h7v15h-7zM16 27h8v13h-8z'],
  ['hedge','f59265','M5 0l6 10H5zM17 0l5 10h-8zM31 0l2 10h-8z'],['monkey','ce8547','M0 13h9v13H0zM31 13h9v13h-9z']
]) art[id]=face(color)+path(ears,id==='bee'?'c3eeff':color)+path('M16 26h7v3h-7z','5c3935');
// 一度だけ組み立てる小さな部品。可変長の札と六角ボタン、丸いつまみで同じ鋼材を使う。
const ramp=(name,colors,axis='y')=>{
  const stops=colors.split(' ').map((s,i,a)=>{
    const [hex,at]=s.split(':');
    return `<stop offset="${at??i/(a.length-1)}" stop-color="#${hex}"/>`;
  }).join('');
  if(axis==='r')return `<radialGradient id="${name}" cx=".4" cy=".12" r=".93">${stops}</radialGradient>`;
  return `<linearGradient id="${name}" x2="${axis==='y'?0:1}" y2="${axis==='x'?0:1}">${stops}</linearGradient>`;
};
const metal=[
  ramp('alloy','fffff7 e2e9eb:.14 b0cdd4:.51 7ea2b1:.88 e2e9e1'),
  ramp('brass','fffbcd ffdf7e:.22 ffd45a:.51 f2a331:.88 ffc445'),
  ramp('charcoal','122c44 285071:.18 203f60:.48 132d49:.88 244362'),
  ramp('blackout','323441 23232e 0b0b11'),
  ramp('chrome','69656d dddcdb:.14 fffff8:.33 95949f:.48 d8d6d8:.72 65636c','d'),
  ramp('button','fff8cf ffe17c:.25 ffd45a:.59 fba51f:.91 ffcd5e','r'),
  ramp('star','ffffd5 ffd138:.35 f68800:.82 ffb72b')
].join('');
const fill=c=>c[0]==='#'?c:`url(#${c})`;
const outline=(d,c,line='#211c24',n=1)=>`<path d="${d}" fill="${fill(c)}" stroke="${line}" stroke-width="${n}" stroke-linejoin="round"/>`;
const circle=(x,y,r,c,edge='none',n=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill(c)}" stroke="${edge}" stroke-width="${n}"/>`;
const line=(d,c,n=1)=>`<path d="${d}" fill="none" stroke="${fill(c)}" stroke-width="${n}" stroke-linecap="round" stroke-linejoin="round"/>`;
const bolt=(x,y,r)=>`<g transform="translate(${x} ${y}) scale(${r/3})">`+
  circle(0,.55,3.55,'#eee5d3')+circle(0,0,3.6,'#25212b')+circle(0,0,2.8,'alloy')+
  line('M-1.6 1.1L1.6 -1.1','#47434a',1.25)+line('M-1 1.4L1.7 -.5','#fffaf1',.45)+'</g>';
const screws=(w,h,x,y,r)=>bolt(x,y,r)+bolt(w-x,y,r)+bolt(x,h-y,r)+bolt(w-x,h-y,r);
function hex(panel,trim) {
  const hexagon='M29 2H71Q84 2 89 16L97 36Q102 49 97 62L89 82Q83 95 71 95H29Q16 95 11 82L3 62Q-2 49 3 36L11 16Q16 2 29 2Z';
  const inset=(k,c,edge,n)=>`<g transform="translate(50 48.5) scale(${k}) translate(-50 -48.5)">${outline(hexagon,c,edge,n)}</g>`;
  return '<g transform="translate(0 3)">'+outline(hexagon,'blackout','#150f11',2)+'</g>'+
    outline(hexagon,'alloy','#28242a',1.9)+inset(.957,'chrome','#ffffff',.85)+
    inset(.898,'charcoal','#49434a',1.2)+inset(.85,trim,'#160f19',1.4)+inset(.77,panel,'#ffeea0',1.35)+
    line('M25 4H75M5 37L13 17M87 17L95 37','#fffdef',1.2)+
    line('M22 91H78','#aaa2a0',1.4)+screws(100,97,25,8,3.1);
}
// 3本の板。角の溝と留め金は外周に置き、文字の下には重ねない。
function plaque(w,h,face,accent=false) {
  const cut=(i,c,edge,s)=>{
    const x=w-i,y=h-i,a=Math.min(9,h*.22)-i*.48;
    return outline(`M${i+a} ${i}H${x-a}L${x} ${i+a}V${y-a}L${x-a} ${y}H${i+a}L${i} ${y-a}V${i+a}Z`,c,edge,s);
  };
  return cut(1,'alloy','#1b151e',1.6)+cut(2.6,'chrome','#fffae8',.6)+cut(4.4,face,'#0c0c12',1.8)+
    (accent?line(`M22 2.7H11L3 10V14M${w-22} ${h-2.7}H${w-11}L${w-3} ${h-10}V${h-14}`,'brass',4):'')+
    bolt(4,h/2,1.95)+bolt(w-4,h/2,1.95);
}
function thumb() {
  return circle(50,54,45,'blackout','#211b24',2)+circle(50,49,46,'alloy','#282333',1.5)+
    circle(50,48,43,'chrome','#fff3db',1)+circle(50,48,38,'charcoal','#342637',2)+
    screws(100,96,20,19,3.15)+circle(50,48,33,'#84320a','#170f0e',2)+
    circle(50,43,33,'button','#61230c',1.2)+circle(50,42,31,'button','#ffc25d',1.2)+
    line('M21 34A30 30 0 0 1 62 16','#ffe38a',2.4)+
    '<ellipse fill="#fff9df" cx="43" cy="20" rx="8" ry="4" transform="rotate(-15 43 20)"/>'+
    line('M32 66Q53 81 73 59','#ff9745',1.4);
}
function dial() {
  return '<g fill="none" stroke="#fffce6"><circle cx="100" cy="100" r="97.8" stroke-width="2.2" opacity=".88"/>'+
    Array.from({length:60},(_,i)=>`<path d="M100 7v${i%15===0?14:i%5===0?9:4}" stroke-width="${i%15===0?2.8:i%5===0?1.7:1}" opacity="${i%5===0?1:.54}" transform="rotate(${i*6} 100 100)"/>`).join('')+'</g>';
}
function casing(el){
  const set=(key,w,h,d,defs=metal)=>{
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><defs>${defs}</defs>${d}</svg>`;
    el.style.setProperty('--'+key,'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")');
  };
  set('case',112,46,plaque(112,46,'charcoal'));
  set('ribbon',154,48,plaque(154,48,'charcoal',true));
  set('press',102,46,plaque(102,46,'brass'));
  set('socket',100,100,hex('charcoal','brass'));
  set('loaded',100,100,hex('button','chrome'));
  set('joystick',100,100,thumb());
  set('dial',200,200,dial(),'');
}

// 原画は64角。小さい数字の隣でも輪郭が消えないように、ハイライトは上と左に寄せる。
const paint=[
  ramp('snow','fffffe fff9de d2c6c0','r'),ramp('cherry','fff2ce ff5750:.25 e71f2d:.6 940e24'),
  ramp('sun','fffac4 ffc522:.35 f39105:.7 b55000'),ramp('lens','ffffff 8eeaff:.51 078bbb:.9 14567e','r'),
  ramp('pine','f4be77 c78240:.28 a05225:.68 73371c'),ramp('shell','c7fc77 79d03a:.35 308436'),
].join('');
const detailed=(id,d)=>{art[id]=`<g transform="scale(.625)">${d}</g>`;};
const star='M32 13L37 25L50 26L40 35L43 48L32 41L21 48L24 35L14 26L27 25Z';
detailed('coin',circle(32,34,27,'brass','#371f0a',3)+circle(32,30,27,'star','#ffeb87',2)+
  circle(32,30,21,'sun','#a64c0a',2)+line('M15 44A22 22 0 0 1 35 8','#fffad0',1.5)+
  outline(star,'star','#a95908',2)+line('M18 27L27 26L32 15L37 26L46 27','#fffbb0',2)+
  line('M12 12L16 9M8 20L9 18','#fff',3));
detailed('flag',outline('M16 11Q28 4 41 16Q49 22 61 20L56 27L61 35Q50 42 35 33Q26 27 16 35Z','cherry','#601a23',2.5)+
  line('M20 13Q28 9 39 18Q50 26 57 23','#ffbaa2',2)+path('M33 10L38 34L31 31Z','b72324')+
  line('M13 10V55','#432320',8)+line('M13 10V55','star',4)+circle(13,8,6,'star','#703318',1.5)+circle(13,55,5,'brass'));
detailed('heart',outline('M32 57L8 35C-9 14 16 -4 32 14C48 -4 73 14 56 35Z','cherry','#551322',3)+
  line('M10 23Q12 10 24 14M37 15Q44 9 53 16','#fff4d8',4)+path('M25 46L32 51L51 35L32 55Z','b11925'));
detailed('worker',
  outline('M8 55V37Q8 14 33 13Q54 13 57 37L58 55Q34 66 8 55Z','blackout','#23191c',2)+
  outline('M14 57V45Q15 29 32 35Q52 28 53 46V57Q35 64 14 57Z','snow','#482c1c',1)+
  circle(23,44,3.1,'#25171b')+circle(43,44,3.1,'#25171b')+circle(24,43,1,'#fff')+circle(44,43,1,'#fff')+
  '<ellipse cx="18" cy="51" rx="4" ry="2.6" fill="#ffa491"/><ellipse cx="48" cy="51" rx="4" ry="2.6" fill="#ffa491"/>'+
  outline('M26 50L33 46L40 50L33 55Z','brass','#a04e13',1.3)+
  outline('M7 29Q8 8 32 8Q55 8 57 29Z','sun','#582b12',2)+
  outline('M24 19L27 8L36 7L41 19Z','star','#aa5a0a',1)+
  line('M13 24Q16 16 21 15','#fff7b2',2.4)+line('M8 25Q31 18 56 25','#372830',7)+
  outline('M4 32Q11 22 34 23Q59 23 61 31L57 35Q35 28 8 36Z','star','#713612',2.3)+
  circle(34,22,9.7,'chrome','#432f2a',2.4)+circle(34,22,6.6,'lens','#313541',1.8)+circle(32,20,2.8,'#fff')+
  '<ellipse cx="32" cy="6.5" rx="16.5" ry="4.2" fill="none" stroke="#feab14" stroke-width="4"/><ellipse cx="32" cy="6" rx="16.5" ry="4" fill="none" stroke="#fffac2" stroke-width="2.1"/>');
const log=`<g transform="rotate(-35 32 32)">`+
  outline('M14 19H47Q56 19 56 31Q56 43 47 43H14Z','pine','#5e3019',2.4)+
  line('M17 22H47M30 27H53','#ffcb80',1.8)+line('M20 35H42M39 30H54','#844420',1.6)+
  '<ellipse cx="14" cy="31" rx="10" ry="12" fill="#ffd598" stroke="#713315" stroke-width="2.2"/>'+
  line('M9 28C14 18 24 30 17 37C11 43 6 30 13 29L15 32','#c17537',2)+'</g>';
detailed('wood',`<g transform="translate(-1 -3)">${log}</g><g transform="translate(17 16) scale(.8)">${log}</g>`);
detailed('iron',outline('M3 31L27 14L58 16L62 37L40 54H3Z','alloy','#27303b',2.6)+
  outline('M4 32H39L59 16L61 37L40 53H3Z','chrome','#354153',1.8)+
  path('M40 32L59 17L61 37L40 53Z','64748b')+path('M5 32L27 15H58L39 32Z','dbe6f3')+
  line('M4 49L5 32H39L58 17M39 32V51','#fffdf6',2)+line('M10 38H18','#7b808b',2));
const turretBase=outline('M5 51L13 41H48L59 48V56L49 61H12L5 58Z','alloy','#231d23',2.4)+
  outline('M7 48L15 41H46L55 47L45 53H13Z','blackout','#292530',1.5)+
  outline('M14 47L18 35L43 34L48 46Q33 54 14 47Z','sun','#44261c',2)+
  line('M24 43L20 48M33 43L29 49M42 42L38 48','#2c2532',4)+bolt(11,55,2.4)+bolt(49,55,2.4);
function turret(casing,wide=false){
  return turretBase+outline('M21 39V26H39V39Q31 44 21 39Z','chrome','#211d24',2)+
    outline('M8 23C8 2 42 -1 45 18V25Q45 37 28 37Q8 37 8 23Z',casing,'#26202a',2.5)+
    path('M9 15L17 8H37L29 15Z','fff99f')+
    path('M10 18L29 18V32H19L10 26Z',casing==='lens'?'168fa1':'e8970a')+
    line('M11 16H29L36 10','#ffffdd',2)+bolt(18,24,4.7)+
    outline(wide?'M29 17L52 7L62 29L38 37L32 33Z':'M30 18L54 11L58 25L35 32Z','alloy','#29232b',2.2)+
    line('M34 20L49 15','#fffefa',2.2)+line('M36 18L40 30','#48435a',3)+
    `<g transform="rotate(-18 53 19)"><ellipse cx="53" cy="19" rx="${wide?10:7}" ry="${wide?13:9}" fill="url(#chrome)" stroke="#2f2527" stroke-width="2.4"/>
      <ellipse cx="54" cy="19" rx="${wide?6.4:4.3}" ry="${wide?9:6}" fill="#1e1d22"/></g>`;
}
detailed('tower',turret('lens'));
detailed('gun',turret('star')+line('M13 12H31','#ffe676',3));
detailed('cannon',turret('cherry',true));
detailed('upgrade',turretBase+outline('M31 3L60 30H43V43H20V30H4Z','star','#663315',3)+
  line('M11 27L31 8L50 26','#fff7b5',3));
detailed('spring',outline('M5 49L13 41H49L58 49V56L48 61H14L5 56Z','alloy','#211a24',2.7)+
  line('M21 51L46 43L19 41L45 33L18 31L39 21','#231e28',10)+
  line('M21 51L46 43L19 41L45 33L18 31L39 21','chrome',6)+
  outline('M5 13L17 4H51L60 11V21L47 28H10L5 23Z','brass','#302029',2.3)+
  path('M6 14L18 6H51L59 11L45 19H12Z','ffe152')+
  line('M20 15L32 8L43 13','#fff9d5',3.6)+bolt(13,22,2.2)+bolt(47,22,2.2));
detailed('bolt',outline('M36 2L7 35H26L17 62L58 22H37L49 2Z','lens','#262243',3)+
  path('M34 8L16 32H32L26 48L49 25H32L43 8Z','fffbea')+line('M7 16H17M12 11V21M45 47H57M51 41V53','#fff3c5',3));
detailed('lamp',turretBase+outline('M19 40V18H45V40Z','star','#422521',2.5)+
  line('M20 37H44M24 23V38M40 23V38','#6c3620',3)+
  outline('M7 22L26 7H39L56 21Z','cherry','#4d1e24',2.5)+circle(32,7,4.5,'star','#8d4a13')+circle(31,29,5,'#fffcea'));
art.power=art.factory+'<g transform="translate(16 13) scale(.61)">'+art.bolt+'</g>';

// 罠は共通のばねに、盤上と同じ色と突起の天板を取り付ける。
function trap(top,side,detail){
  return outline('M4 48L14 40H47L60 47V55L48 61H13L4 56Z','alloy','#25202a',2.6)+
    line('M20 50L44 43L20 41L44 33','#272433',11)+line('M20 50L44 43L20 41L44 33','chrome',6)+
    outline('M5 24L17 15H50L59 22V31L47 38H12L5 34Z',side,'#251c2b',2.6)+
    outline('M6 24L18 16H50L58 22L45 29H12Z',top,'#fff9ce',1.3)+bolt(14,32,2)+bolt(46,32,2)+detail;
}
detailed('flashTrap',trap('#ff8b50','cherry',outline('M25 21V13H39V21L32 26Z','star','#71351e',2)+
  line('M32 10V3M43 12L49 6M21 11L15 5','#fff3ac',4)));
detailed('iceTrap',trap('#8efaff','lens',outline('M32 1L46 14L32 28L17 14Z','snow','#185388',2)+
  path('M32 2L45 14H32L19 14L32 27Z','44c1ff')+line('M32 24L43 14','#cff',1.8)));
detailed('baitTrap',trap('#ffa6ec','#ce4bd5',outline('M12 20V5H22L25 21L18 24Z','snow','#59323a',2)+
  outline('M38 20L41 5H51V20L44 24Z','snow','#59323a',2)));
detailed('alert',outline('M28 8Q32 2 36 8L61 53Q64 59 57 59H7Q0 59 4 53Z','star','#40231b',3)+
  path('M28 20H36L35 40H29Z','342636')+circle(32,48,4,'#342636'));
detailed('chat',outline('M8 13Q13 6 31 6Q58 6 59 27Q60 48 31 48L13 59L17 47Q4 43 4 27Z','snow','#281f27',3.2)+
  [18,31,44].map(x=>circle(x,28,3.7,'blackout')).join('')+line('M16 13Q26 9 38 11','#fff',2));
detailed('return',outline('M3 29L28 5V19H38Q59 19 59 40Q59 60 36 60H21V46H37Q45 46 45 39Q45 32 37 32H28V47Z','snow','#2c2023',3));
detailed('home',outline('M11 27H53V56H11Z','pine','#411c19',2.2)+
  outline('M39 20V7H49V24Z','chrome','#4b221d',2)+outline('M3 25L31 5L61 25V32L31 15L3 32Z','cherry','#532011',2.5)+
  line('M7 24L31 8L54 23','#ffd17d',2.3)+path('M24 56V41Q32 32 40 41V56Z','342432')+
  path('M14 34H21V44H14ZM43 34H50V44H43Z','ffec86')+circle(32,28,5,'star','#602f18',2));
// 針と左右の尖塔を残して、見下ろした城と同じ形で拠点耐久を表す。
detailed('base',
  outline('M13 56V21H51V56Z','snow','#173652',3)+
  outline('M8 23L31 3L56 23Z','cherry','#442133',2.5)+
  [2,43].map(x=>`<g transform="translate(${x} 10)">`+
    outline('M2 16H17V47H2Z','snow','#153151',2)+
    outline('M0 18L9 2L19 18Z','lens','#183854',2)+circle(9,3,3,'star')+
    line('M9 25V32','#1d4367',4)+'</g>').join('')+
  outline('M24 56V46Q32 34 40 46V56Z','blackout','#895022',2)+
  circle(32,29,11,'star','#173652',2.4)+circle(32,29,8,'snow')+
  line('M32 23V30L37 31','#133054',2.7));
detailed('exit',outline('M8 6H40V58H8Z','pine','#241823',3)+
  outline('M13 10L35 15V59L13 54Z','sun','#593022',2)+circle(28,36,3,'snow')+
  outline('M34 25H46V14L62 32L46 49V39H34Z','snow','#29202a',2.5));
detailed('map',outline('M4 11L22 5L41 13L60 6V53L42 59L22 52L4 57Z','star','#6b3319',2.2)+
  path('M20 6L42 14V57L20 51Z','de863c')+path('M6 20L20 13L42 22L58 15V43L42 51L20 42L6 49Z','9bd13c')+
  line('M8 42L21 28L31 36L43 26','#fff4c6',5)+outline('M42 37C38 31 29 23 29 14A13 13 0 0 1 55 14C55 24 47 31 42 37','cherry','#762217',2.2)+circle(42,14,5,'#fffad6'));
const eyes=c=>circle(21,30,4,c)+circle(44,30,4,c)+circle(22,29,1.6,'#fff')+circle(45,29,1.6,'#fff');
detailed('beaver',circle(13,15,10,'pine','#5a3217',2)+circle(51,15,10,'pine','#5a3217',2)+
  outline('M6 31Q5 10 31 10Q59 10 58 31L60 43Q59 57 32 57Q6 57 4 43Z','pine','#593218',2.4)+
  outline('M14 43Q15 34 32 35Q55 34 50 48H15Z','star','#5e371c',1.8)+eyes('#211519')+
  outline('M23 44H41L39 58H25Z','snow','#502c1f',2)+line('M32 44V57','#97684d',2)+circle(32,40,6,'blackout'));
detailed('turtle',outline('M4 39V25Q3 7 32 7Q61 7 60 25V39Q61 56 32 57Q3 56 4 39Z','shell','#264628',3)+
  outline('M9 42Q35 33 55 42Q52 55 32 55Q13 55 9 42Z','star','#50752c',1.7)+eyes('#171c21')+
  line('M23 44Q32 50 41 44','#412d1e',2.5)+line('M16 16Q30 10 42 14','#edffa0',3));

// 枠と絵は最初の1回だけ。手札更新・編成のスクロールでは小さな参照だけを差し替える。
const catalogue=Object.entries(art).map(([id,d])=>`<g id="piece-${id}">${d}</g>`).join('');
const ref=id=>`<svg aria-hidden="true" viewBox="0 0 40 40"><use href="#piece-${id}"/></svg>`;
export function paintIcons(root=document) {
  if(!document.getElementById('toyKit')){
    casing(document.documentElement);
    document.body.insertAdjacentHTML('afterbegin',
      `<svg aria-hidden="true" width="0" height="0" style="position:absolute" id="toyKit"><defs>${metal}${paint}${catalogue}</defs></svg>`);
  }
  for(const el of root.querySelectorAll('[data-art]')){
    const id=el.dataset.art;
    if(el.dataset.painted===id)continue;
    el.innerHTML=ref(id);el.dataset.painted=id;
  }
}
