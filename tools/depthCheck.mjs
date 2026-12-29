// 地上の追従、全体図、縦横切り替えで、画面の端の地面や大きな模型が欠けないこと。
import assert from 'node:assert/strict'
import {T} from '../engine/core.js'
import {TUNE} from '../game/data/tune.js'
import {makeMap} from '../game/mapgen.js'
import {createViews} from '../game/views.js'

const {document:doc,getComputedStyle:style}=globalThis
try{
  globalThis.document={documentElement:{}}
  globalThis.getComputedStyle=()=>({getPropertyValue:k=>({'--top-h':62,'--bot-h':172}[k]||0)})
  const el={parentElement:{style:{setProperty(){}},classList:{toggle(){}}}}
  const cam=new T.OrthographicCamera(-1,1,1,-1,.1,400)
  const views=createViews({cam,renderer:{setSize(){}},sun:new T.DirectionalLight(),shadowBox(){}},el,TUNE)
  const map=makeMap(7),pos=new T.Vector3(),p=new T.Vector3()
  views.setMap(map)
  let checks=0
  for(const [w,h] of [[390,844],[320,568],[844,390],[768,1024],[1024,768],[1024,1366]]){
    el.clientWidth=w;el.clientHeight=h
    for(const role of ['kobito','kami','kobito']){
      views.set(role,pos.set(0,0,0))
      const {near,far}=cam
      assert(near<far&&far-near<128,'不要な遠方を省く')
      for(const k of [-1,0,1]){
        views.follow(pos.set(k*map.cx,0,k*map.cy),.2)
        cam.updateMatrixWorld()
        assert(cam.near===near&&cam.far===far,'移動中に奥行きの範囲を変えない')
        for(const x of [-map.cx-2,map.cx+2])for(const z of [-map.cy-2,map.cy+2])for(const y of [-1,0,10]){
          p.set(x,y,z).project(cam)
          assert(Math.abs(p.z)<1,role+' '+w+'×'+h+' 島の隅が欠ける')
          p.unproject(cam)
          assert(Math.hypot(p.x-x,p.y-y,p.z-z)<1e-6,'地上の座標に戻せる')
          checks++
        }
      }
    }
  }
  console.log('DEPTH OK',checks)
}finally{
  if(doc===undefined)delete globalThis.document
  else globalThis.document=doc
  if(style===undefined)delete globalThis.getComputedStyle
  else globalThis.getComputedStyle=style
}
