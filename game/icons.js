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
const art = {
  tower: steel(3,29,27,8)+steel(10,22,14,8)+gold(6,19,21,4)+cyan(5,10,20,11)+cyan(18,14,13,6)+path('M28 14h6v7h-6z','1a2a3a'),
  belt: steel(3,24,27,10)+path('M3 24L16 6H38L30 24Z','314867')+path('M9 22l9-6 6 6M15 15l9-6 6 6','ffcf36'),
  spring: steel(4,30,26,6)+steel(10,23,14,4)+steel(9,16,16,4)+gold(3,10,28,7)+path('M10 14l7-5 7 5','fffac0'),
  bolt: path('M22 2L4 24H16L10 40L37 14H24L32 2Z','5beaff')+path('M23 4L10 21H20L15 32L31 17H21L28 4Z','fffde0'),
  lamp: steel(5,31,24,6)+steel(11,19,12,12)+gold(9,11,16,10)+path('M4 11L19 1L35 11Z','ff6441'),
  iron: steel(2,21,24,10)+steel(8,14,22,9),
  wood: box(3,17,25,14,'b9793a','eeaa5e','82401e')+path('M3 17h13v14H3z','ffd597')+path('M7 21h5v6H7z','bd7335'),
  turtle: face('97d451')+path('M13 28h14v3H13z','416838'),
  beaver: face('c57e42')+path('M15 25h10v4H15z','392520')+path('M17 29h6v6h-6z','fffde8'),
};
export function paintIcons() {
  document.querySelectorAll('[data-art]').forEach(el => {
    el.innerHTML = '<svg aria-hidden="true" viewBox="0 0 40 40">'+art[el.dataset.art]+'</svg>';
  });
}
