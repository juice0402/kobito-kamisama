// 実際の模型を10列で焼いた一覧。大きな1体だけを WebGL で動かす。
import {entries,catalogRows,sections,available} from './data/collection.js';
import {profile} from './profile.js';
import {turnEntry} from './motion.js';
const $=id=>document.getElementById(id);
export function thumbnail(key){
  const i=entries.findIndex(o=>o.key===key);
  return i<0?'':'<em class="mini" style="background-position:'+100*(i%10)/9+'% '+100*Math.floor(i/10)/(catalogRows-1)+'%;background-size:1000% '+(catalogRows*100)+'%"></em>';
}
export function figurines(){
  const group=$('group'),shelf=$('shelf'),spin=$('spin');
  const known=e=>available(e,profile);
  let index=0,items=entries,tip=false,auto=false,drag;
  const view={yaw:.19,zoom:1,pause:false};
  function describe(){
    const e=items[index],found=known(e);
    $('toyName').textContent=found?e.name:'？？？';
    $('mystery').hidden=found;$('camera').hidden=!found;
    $('story').textContent=found?(tip?e.hint:e.copy.replaceAll('｜','\n')):'まだ出会っていないおもちゃ';
    $('aboutTab').ariaPressed=String(!tip);$('hintTab').ariaPressed=String(tip);$('hintTab').disabled=!found;
    view.entry=found?e:null;
    view.yaw=.19;view.zoom=1;
    const old=shelf.querySelector('[aria-pressed="true"]');
    if(old)old.ariaPressed='false';
    const cur=shelf.children[index];
    cur.ariaPressed='true';
    shelf.scrollLeft=cur.offsetLeft-(shelf.clientWidth-cur.offsetWidth)/2;
  }
  function select(i,move=true){
    const dir=Math.sign(i-index);
    index=(i+items.length)%items.length;
    tip=false;describe();
    if(dir&&move)turnEntry(dir);
  }
  function list(start=0){
    items=entries.filter(e=>e.group===group.value);
    shelf.innerHTML=items.map((e,i)=>'<button data-index="'+i+'" aria-label="'+(known(e)?e.name:'未発見')+'">'+(known(e)?thumbnail(e.key):'？')+'</button>').join('');
    const first=items.findIndex(known);
    select(start||Math.max(first,0),false);
  }
  group.onchange=()=>{list();turnEntry(1)};
  shelf.onclick=e=>{const b=e.target.closest('button');if(b)select(+b.dataset.index)};
  $('prev').onclick=()=>select(index-1);$('next').onclick=()=>select(index+1);
  function showTip(on){
    if(tip===on)return;
    tip=on;describe();turnEntry(on?1:-1,true);
  }
  $('aboutTab').onclick=()=>showTip(false);$('hintTab').onclick=()=>showTip(true);
  $('closer').onclick=()=>view.zoom=Math.min(1.55,view.zoom+.15);
  $('farther').onclick=()=>view.zoom=Math.max(.65,view.zoom-.15);
  const turn=on=>{auto=on;$('rotate').ariaPressed=String(on)};
  $('rotate').onclick=()=>turn(!auto);
  $('freeze').onclick=()=>{
    view.pause=!view.pause;$('freeze').ariaPressed=String(view.pause);
    $('freeze').textContent=view.pause?'▶':'Ⅱ';
    $('freeze').ariaLabel=view.pause?'動かす':'動きを止める';
  };
  spin.onpointerdown=e=>{
    if(drag||!view.entry)return;
    turn(false);drag={id:e.pointerId,x:e.clientX,yaw:view.yaw};spin.setPointerCapture(e.pointerId);
  };
  spin.onpointermove=e=>{if(e.pointerId===drag?.id)view.yaw=drag.yaw+(e.clientX-drag.x)*.022};
  spin.onlostpointercapture=spin.onpointercancel=()=>drag=null;
  return {
    open(){
      group.innerHTML=Object.entries(sections).map(([id,n])=>{
        const arr=entries.filter(e=>e.group===id);
        return '<option value="'+id+'">'+n+'　'+arr.filter(known).length+'/'+arr.length+'</option>';
      }).join('');
      $('score').textContent=entries.filter(known).length+'/'+entries.length;
      group.value=entries.some(e=>e.group==='king'&&known(e))?'king':'hero';list();
    },
    state(dt){
      if(auto)view.yaw+=dt*.85;
      return view;
    }
  };
}
