// 戦闘用の4枠。選択中の枠はこの画面にだけ置き、出発前の編成やマイセットは変えない。
import {GUN,TRAP} from './data/builds.js';
import {modelArt} from './icons.js';

const icon=(data,id)=>'<i data-art="'+modelArt(data,id)+'"></i>';
export function battleKit(){
  let opened=null;
  const close=()=>opened=null;
  function select(sim,d){
    if(d.socket){
      const [group,pos]=d.socket.split('-'),slot=Number(pos);
      opened=opened?.key===d.socket?null:{group,slot,key:d.socket};
    }else if(d.replace!=null&&opened){
      sim.arsenal.equip(opened.group,opened.slot,Number(d.replace));
      close();
    }
  }
  function render(sim){
    const r=sim.s.run,near=sim.economy.home();
    if(!near)close();
    function pair(group,name,data){
      const buttons=r[group].map((id,i)=>{
        const key=group+'-'+i,cool=group==='traps'&&Math.ceil(r.trapCd[i]);
        const lock=!near||cool;
        const label=name+(i?'右':'左')+'　'+data[id][0]+(cool?'　残り'+cool+'秒':'');
        return '<button data-socket="'+key+'" aria-expanded="'+(opened?.key===key)+'" aria-label="'+label+'"'+
          (lock?' disabled':'')+'>'+icon(data,id)+'<b>'+(cool?cool+'秒':data[id][0])+'</b></button>';
      }).join('');
      return '<section class="'+group+'"><strong>'+name+'</strong><div>'+buttons+'</div></section>';
    }
    let html='<div class="fieldKit">'+pair('guns','タレット',GUN)+pair('traps','罠',TRAP)+'</div>';
    if(!opened)return html+'<p>'+(near?'変更する装備をタップ。交換は今回の出撃だけ有効。':'トイベースの近くで装備を変更できます。')+'</p>';
    const {group,slot}=opened,data=group==='guns'?GUN:TRAP;
    const candidates=data.map(([name,desc],id)=>{
      const here=r[group][slot]===id,used=r[group].includes(id);
      return '<button data-replace="'+id+'" aria-pressed="'+here+'"'+(used?' disabled':'')+'>'+
        icon(data,id)+'<b>'+name+'</b><small>'+(used?(here?'装備中':'もう一方に装備中'):desc)+'</small></button>';
    }).join('');
    return html+'<h3>'+data[r[group][slot]][0]+'を交換</h3><div class="pick wide">'+candidates+'</div>';
  }
  return {select,render,close};
}
