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
// 足元の罠は盤上の台座・天板・突起を合わせ、砲種やオトモの絵と区別する。
const trapBase=steel(3,31,27,6)+path('M9 17h17v14H9Z','354667')+steel(8,26,18,3)+steel(8,19,18,3);
const art = {
  coin:gold(4,12,25,22)+box(8,14,17,18,'e38117','ffa82e','ad461d')+path('M14 15h6v3h3v4h-3v5h-6v-5h-3v-4h3Z','ffed79')+shine,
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
  heart: path('M2 10H6V5H16V9H24V5H34V10H38V23H34V27H30V31H26V35H22V38H18V35H14V31H10V27H6V23H2Z','672039')
    +path('M4 11H8V7H16V11H24V7H32V11H36V21H32V25H28V29H24V33H16V29H12V25H8V21H4Z','ff334e')
    +path('M4 11H8V7H16V11H24V7H32V11H36V16H4Z','ff8190')+path('M8 11h6v4H8v4H6v-4H8Z','fff7de'),
  home: box(6,18,24,16,'bb672d','ffcb65','743a28')+path('M1 18L17 4 35 18V21H1Z','ff7945')
    +path('M4 16L17 4H24L39 16H32L17 7 6 18Z','ffca64')+path('M14 23h8v11h-8zM8 24h3v4H8zM25 24h3v4h-3z','ffed9e'),
  map: path('M2 7L14 3 26 7 38 3V33L26 37 14 33 2 37Z','ffe4a1')
    +path('M14 3L26 7V37L14 33Z','e8ab53')+path('M6 14L13 11 18 16 27 13 35 18V28L28 30 16 25 6 29Z','71b354')
    +path('M26 4h8v3h3v8h-3v3h-2v4h-4v-4h-2v-3h-3V7h3z','fe5638')+path('M28 8h5v5h-5z','fff6b8'),
  return: path('M4 17L19 3V12H28L37 20V34H28V23H19V32Z','fff2b2'),
  worker: path('M7 16H33V36H7Z','182b46')+path('M10 21H30V35H10Z','fff9db')
    +path('M12 23h4v4h-4zM24 23h4v4h-4z','172540')+path('M16 27h8v4h-8z','ff9c22')
    +gold(4,14,27,6)+gold(8,8,20,6)+gold(16,5,4,8)+path('M14 12h10v9H14Z','784623')+path('M16 13h6v6h-6Z','fff8ce')
    +path('M5 33H35V38H5Z','ea4f29')+path('M8 33H30V35H8Z','ff9d43'),
  tower: steel(2,31,27,7)+steel(8,21,15,10)+gold(4,21,22,4)+cyan(3,10,22,12)
    +path('M5 11H21V13H5ZM6 16H9V19H6Z','cdfffb')+cyan(16,16,15,7)+gold(25,16,6,8)+steel(30,16,4,8)
    +path('M30 17h4v6h-4zM6 34h4v2H6zM21 34h4v2h-4z','1a2a3a'),
  upgrade: steel(3,29,27,8)+gold(7,23,20,6)+path('M20 1L2 18H12V28H28V18H38Z','f7941d')
    +path('M20 3L8 15H16V24H24V15H32Z','fff790')+shine,
  drill: steel(4,30,25,7)+gold(4,11,25,10)+steel(10,23,14,5)+path('M4 16H31V20H4ZM11 28H24L18 36Z','314867'),
  flashTrap:trapBase+box(2,16,29,7,'ef5735','ff9870','a32d32')+gold(12,10,10,6)
    +path('M3 8H9V11H3ZM30 5H33V9H30ZM18 0H21V4H18Z','fff69a'),
  iceTrap:trapBase+box(2,16,29,7,'49dff5','acfeff','117da6')
    +path('M19 0L29 10L19 20L9 10Z','eaffff')+path('M19 3L26 10L19 17Z','75caff'),
  baitTrap:trapBase+box(2,16,29,7,'d960dc','ffacf2','813988')
    +box(6,8,5,9,'ffe6c6','fffae0','db9c72')+box(22,8,5,9,'ffe6c6','fffae0','db9c72'),
  spring:trapBase+gold(2,10,29,7)+path('M9 13l8-6 8 6h-5l-3-2-3 2z','fffac0'),
  bolt: shine+path('M30 31h2v3h3v2h-3v3h-2v-3h-3v-2h3Z','ffc757')+path('M22 2L4 24H16L10 40L37 14H24L32 2Z','5beaff')+path('M23 4L10 21H20L15 32L31 17H21L28 4Z','fffde0'),
  lamp: steel(5,31,24,6)+steel(11,19,12,12)+gold(9,11,16,10)+path('M4 11L19 1L35 11Z','ff6441'),
  iron: steel(2,21,24,10)+steel(8,14,22,9),
  wood: box(3,17,25,14,'b9793a','eeaa5e','82401e')+path('M3 17h13v14H3z','ffd597')+path('M7 21h5v6H7z','bd7335'),
  turtle: face('83c939')+path('M10 7h20v4H10zM5 15h3v11H5z','cffa77')
    +path('M11 26h18v7H11Z','ffec90')+path('M15 28h10v2H15Z','405535')+path('M10 17h2v2h-2zM25 17h2v2h-2z','ffffff'),
  beaver: path('M4 6h9v9H4zM27 6h9v9h-9z','7d4425')+face('c57e42')+path('M10 25h20v9H10zM10 8h20v3H10z','f5b86f')+path('M15 25h10v4H15z','392520')+path('M17 29h6v6h-6z','fffde8'),
};
art.gun=art.tower+cyan(19,23,13,4);
art.cannon=art.tower+steel(21,15,12,12);
art.power=art.factory+art.bolt;
for (const [id,color,ears] of [
  ['dog','bd7437','M2 7h8v18H2zM30 7h8v18h-8z'],['rabbit','fff5db','M8 0h7v16H8zM25 0h7v16h-7z'],
  ['bee','ffd32d','M0 9h7v13H0zM33 9h7v13h-7z'],['elephant','87c8eb','M0 9h7v15H0zM33 9h7v15h-7zM16 27h8v13h-8z'],
  ['hedge','f59265','M5 0l6 10H5zM17 0l5 10h-8zM31 0l2 10h-8z'],['monkey','ce8547','M0 13h9v13H0zM31 13h9v13h-9z']
]) art[id]=face(color)+path(ears,id==='bee'?'c3eeff':color)+path('M16 26h7v3h-7z','5c3935');
export function paintIcons(root=document) {
  root.querySelectorAll('[data-art]').forEach(el => {
    el.innerHTML = '<svg aria-hidden="true" viewBox="0 0 40 40">'+art[el.dataset.art]+'</svg>';
  });
}
