// 出撃した順で枠を固定する。協力中に報酬が入っても指の下のボタンは作り直さない。
import {GUN,TRAP,PET,TRAP_SLOT,PET_SLOT} from './data/builds.js';
import {TUNE} from './data/tune.js';
import {trapSpecial,buddySpecial,trapUltra,buddyUltra,buddyGain} from './growth.js';
import {variants} from './mods.js';
import {modelArt,paintIcons} from './icons.js';


const coin='<i data-art="coin"></i>';
function effect(data,id,rank){
  const perk=data===GUN?variants[id][0]:data===TRAP?trapSpecial[id]:buddySpecial[id];
  if(rank+1===TUNE.customAt)return '次で '+perk+' 解放';
  if(data!==GUN&&rank>=TUNE.customAt){
    const boost=(data===PET?buddyUltra:trapUltra)[id];
    return (rank===TUNE.rankMax?'超強化　':'次で ')+boost;
  }
  if(rank>=TUNE.customAt){
    const boost='威力2倍';
    if(rank===TUNE.rankMax)return perk+'・'+boost;
    return perk+'｜次で'+boost;
  }
  if(data===PET)return buddyGain[id]+'アップ';
  if(data===TRAP)return '効果アップ・移設短縮';
  return '威力と連射アップ';
}

export function battleKit(dialog,body){
  let rows=[],balance,notice;
  function open(sim,solo){
    const r=sim.s.run;
    dialog.querySelector('#workTitle').innerHTML='<span>装備強化<small class="milestones">Lv.4 特殊強化　Lv.5 超強化</small></span><span class="funds">'+coin+'<b></b></span>';
    balance=dialog.querySelector('.funds b');
    const groups=[[GUN,r.guns,0,'タレット'],[TRAP,r.traps,TRAP_SLOT,'罠'],[PET,r.pets,PET_SLOT,'バディ']];
    const slots=groups.flatMap(([data,ids,first,category])=>
      ids.map((id,i)=>({data,id,slot:first+i,category,name:data[id][0]})));
    body.innerHTML=(!solo?'<div class="inAction">協力プレイ中は時間が進みます</div>':'')+
      '<div class="rankList">'+slots.map(({data,id,slot,category,name})=>
        '<div class="rankItem" data-kind="'+category+'">'+
        '<div class="rankToy"><i data-art="'+modelArt(data,id)+'"></i><small>'+category+'</small></div>'+
        '<div class="rankInfo'+(name.length>5?' long':'')+'"><b>'+name+'</b><span class="level"></span><small></small></div>'+
        '<button type="button" data-rank="'+slot+'"><span></span><strong>'+coin+'<b></b></strong></button></div>'
      ).join('')+'</div><span class="rankNotice" role="status"></span>';
    notice=body.querySelector('.rankNotice');
    const items=body.querySelectorAll('.rankItem');
    rows=slots.map((item,i)=>{
      const row=items[i],key=row.querySelector('button');
      return {...item,row,key,level:row.querySelector('.level'),effect:row.querySelector('.rankInfo small'),
        cost:key.querySelector('b'),action:key.querySelector('span')};
    });
    paintIcons(dialog);
  }
  function update(sim,bought){
    const {s,economy:E}=sim,coins=s.run.coins;
    balance.textContent=coins;
    for(const {row,key,level,effect:hint,cost,action,slot,name,data,id} of rows){
      const rank=s.trip.ranks[slot],price=E.price(slot),max=price===undefined;
      const shortage=price-coins;
      level.textContent='Lv.'+(rank+1)+(max?'':' → '+(rank+2));
      hint.textContent=effect(data,id,rank);
      row.classList.toggle('special',rank>=TUNE.customAt);
      row.classList.toggle('mastered',max);
      key.disabled=max||shortage>0;
      cost.textContent=price??'';
      cost.parentElement.hidden=max;
      const label=rank+1===TUNE.customAt?'特殊強化':rank+1===TUNE.rankMax?(data===GUN?'最終強化':'超強化'):'強化';
      action.textContent=max?'最大':shortage>0?'あと'+shortage:label;
      key.setAttribute('aria-label',name+' '+level.textContent+(max?' 最大':' '+price+'コインで'+label+
        (shortage>0?' あと'+shortage+'コイン':''))+'、'+hint.textContent);
      if(slot===bought){
        notice.textContent=name+'がレベル'+(rank+1)+'になりました。残り'+coins+'コイン';
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
          row.querySelector('.rankToy i').animate([{transform:'translateY(0)'},{transform:'translateY(-4px) scale(1.1)'},{transform:'none'}],210);
      }
    }
  }
  return {open,update};
}
