// おもちゃ部屋の固定部分。tools/room/build.py で模型と影をまとめて描き出す。
import {T} from '../../engine/core.js';

const tall=new URL('../art/atelier.webp',import.meta.url).href;
const wide=new URL('../art/atelierWide.webp',import.meta.url).href;

// 絵の中央が天板の奥の端。メニューを開いて台座が上がると、天板も一緒に上げる。
function frame(photo,w,h,anchor,short){
  const aspect=photo.image.width/photo.image.height,ratio=w/h;
  const edge=Math.min(.5,Math.max(short ? .09 : .39,anchor-(short ? .095 : .125)));
  const height=Math.min(.5/(1-edge),aspect/ratio);
  const width=Math.min(1,height*ratio/aspect);
  photo.repeat.set(width,height);
  photo.offset.set((1-width)/2,Math.max(0,.5-height*(1-edge)));
}

export function roomArt(){
  const plaster=new T.Color(0x609591);
  let wanted,photo;
  function load(url,original){
    const img=new Image();
    img.decoding='async';
    img.onerror=()=>{
      // 初回の読み込み失敗時だけ、もう一方の構図を使う。毎フレームの再送はしない。
      if(wanted===original&&!photo&&url===original)load(url===wide?tall:wide,original);
    };
    img.onload=()=>{
      // 画面を回しているあいだに先の読み込みが終わっても、新しい構図を戻さない。
      if(wanted!==original||photo?.image.src===url)return;
      photo?.dispose();
      photo=new T.CanvasTexture(img);
      photo.colorSpace=T.SRGBColorSpace;
      photo.generateMipmaps=false;
      photo.minFilter=photo.magFilter;
    };
    img.src=url;
  }
  return (w,h,anchor,short,px)=>{
    if(typeof Image==='undefined')return plaster;
    const url=w/h<.91?tall:wide;
    if(wanted!==url){
      wanted=url;
      if(photo?.image.src!==url)load(url,url);
    }
    if(!photo)return plaster;
    frame(photo,w,h,anchor,short);
    // 試遊版の簡易描画でも同じ位置に台座の接地影を置く。
    photo.userData.foot=anchor;
    photo.userData.scale=px/h;
    return photo;
  };
}
