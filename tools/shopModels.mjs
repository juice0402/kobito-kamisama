// 商品画像の書き出し専用。大きな商品カードにも戦場と同じ模型・スキンを使う。
import {T} from '../engine/core.js'
import {entries} from '../game/data/collection.js'
import {paint} from '../game/figure/batch.js'
import {helmet} from '../game/figure/blocks.js'
import {both,front,ink,navy,ivory,gold,lemon,mint} from '../game/figure/shape.js'

function binoculars(s){
  s.box(0,0,.015,.835,.293,.83,'df791e')
  s.box(0,.135,.08,.439,.184,.712,lemon)
  s.cyl(0,.175,-.198,.244,.155,navy)
  s.cyl(0,.266,-.198,.172,.066,ivory)
  for(const i of both){
    const x=i*.375
    s.cyl(x,0,-.553,.486,.29,ink,front)
    s.cyl(x,0,-.653,.522,.169,navy,front)
    s.cyl(x,0,-.275,.561,.462,'e48917',front)
    s.cyl(x,0,.135,.659,.712,lemon,front)
    s.cyl(x,0,.487,.693,.176,gold,front)
    s.cyl(x,0,.58,.536,.035,ink,front)
    s.cyl(x,0,.602,.411,.017,'29476b',front)
    s.box(x-.048,.085,.618,.099,.092,.027,'9ce7ff')
    s.box(x+.074,-.056,.618,.048,.046,.025,ivory)
    s.box(x,.303,.203,.146,.044,.477,'ffdf6e')
  }
}

function antenna(p){
  p.at(0,0,0,-.68)
  p.add('socket',s=>{
    s.cyl(0,.067,0,1.181,.134,'155c57')
    s.cyl(0,.183,0,1.134,.132,mint)
    s.cyl(0,.313,0,.901,.166,'138365')
    s.box(0,.596,0,.426,.577,.401,'16765b')
    for(const i of both){
      s.box(.375*i,.173,.392,.092,.096,.102,lemon)
      s.box(.237*i,.59,0,.093,.193,.191,gold)
    }
    s.box(0,.179,.549,.094,.083,.092,lemon)
  })
  p.at(0,.969,0,-.68,1,.79)
  p.add('dish',s=>{
    s.cyl(0,-.082,0,.811,.241,'d95024')
    s.cyl(0,.009,0,1.174,.146,'fa7229')
    s.cyl(0,.109,0,1.343,.119,'ff9131')
    s.ring(0,.22,0,.654,.068,'fc6a20')
    s.cyl(0,.183,0,1.154,.078,'ffdfa5')
    s.cyl(0,.228,0,.916,.031,ivory)
    s.box(0,.468,0,.122,.516,.129,'fc6a20')
    s.box(0,.743,0,.209,.166,.208,lemon)
  })
}

function consolePanel(s,blue){
  const base=blue?'234d78':'432b69',rim=blue?'459bc4':'885ba3',button=blue?'72ebff':'ffb2ed'
  s.plate(0,.089,0,[7,8,9,9,9,9,9,9,9,8,7],.182,.09,base)
  s.plate(0,.215,0,[7,8,9,9,9,9,9,9,9,8,7],.138,.09,rim)
  s.box(-.224,.29,0,.823,.078,.654,base)
  s.box(-.224,.362,0,.692,.068,.545,ink)
  s.cyl(-.223,.536,.02,.121,.334,ivory)
  s.ball(-.223,.732,.02,.402,.347,.412,button)
  s.box(-.277,.863,.131,.082,.045,.057,ivory)
  for(const i of both){
    s.cyl(.42+.083*i,.326,.151*i,.291,.125,base)
    s.cyl(.42+.083*i,.405,.151*i,.229,.109,i===1?gold:button)
    s.box(.563*i,.201,.489,.128,.066,.041,lemon)
  }
}

export function shopModel(id,draw){
  if(id==='hero10'||id==='god9'){
    const entry=entries.find(e=>e.key===(id==='god9'?'tower13':id))
    return draw({w:1,h:1,t:2.1,entry,view:'sheet',yaw:id==='god9'?.63:.26,skin:0})
  }
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,130)
  cam.position.set(0,1.8,5)
  cam.lookAt(0,.35,0)
  const p=paint({scene,sun:{}},true)
  switch(id){
    case 'hero9': p.at(0,0,0,-.422,1,.149);p.add(id,binoculars);break
    case 'god8': antenna(p);break
    case 's01': case 's02':
      p.at(0,-1.24,0,.45)
      p.add(id,s=>helmet(s,id==='s01'?1:2))
      break
    case 's11': case 's12':
      p.at(0,0,0,-.51,1,.25)
      p.add(id,s=>consolePanel(s,id==='s11'))
      break
    default: throw Error('商品模型がありません '+id)
  }
  p.flush()
  return {scene,cam}
}
