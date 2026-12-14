import {state} from '../state.js';
import {imageWithFallback,Asset} from '../assets.js';
import {GARMENT_BOUNDS} from '../../data/paperDollLayout.js';
import {outfitItems} from './outfit.js';

// Registration is in body coordinates, independent of each source image's canvas.
// Headroom lets tall hairstyles sit above the scalp without clipping.
const WIDTH=1024, HEIGHT=1700, HEADROOM=160;
const BOXES={
  hair:[325,-100,370,370], tops:[350,310,325,320], bottoms:[330,610,380,770],
  dresses:[305,320,415,900], full_outfits:[260,300,500,1040], swimwear:[365,370,290,380],
  outerwear:[300,300,430,550], shoes:[342,1330,393,160],
  earrings:[412,200,190,75], necklaces:[435,287,145,120], bracelets:[250,685,48,70],
  watches:[722,690,48,65], bags:[690,650,230,280], hats:[365,-30,285,170],
  hair_ribbons:[355,10,310,85], sunglasses:[438,151,141,54], goddess:[390,-30,235,130]
};
export function garmentPlacement(item){
  const source=GARMENT_BOUNDS[item.id];
  if(!source) return {left:0,top:HEADROOM/HEIGHT*100,width:100,height:1536/HEIGHT*100};
  let box=BOXES[item.category] || [390,300,250,250];
  if(item.category==='dresses' && /mini|jersey|racerback/i.test(item.name)) box=[330,340,365,540];
  if(item.category==='bottoms' && /skirt|short/i.test(item.name)) box=[330,610,380,330];
  if(item.category==='goddess'){
    if(/necklace|choker/i.test(item.name)) box=BOXES.necklaces;
    else if(/sandals/i.test(item.name)) box=BOXES.shoes;
    else if(/gown/i.test(item.name)) box=BOXES.dresses;
    else if(/forearms|jewelry/i.test(item.name)) box=BOXES.bracelets;
  }
  const [x,y,w,h]=box,[l,t,r,b]=source.bounds,[iw,ih]=source.size;
  const sx=w/(r-l), sy=h/(b-t);
  return {left:(x-l*sx)/WIDTH*100,top:(y+HEADROOM-t*sy)/HEIGHT*100,width:iw*sx/WIDTH*100,height:ih*sy/HEIGHT*100};
}
export function renderPaperDoll(target,outfit=state.outfit){
  if(!target) return;
  target.replaceChildren();
  const stage=document.createElement('div');stage.className='paper-doll';stage.style.aspectRatio=`${WIDTH} / ${HEIGHT}`;target.append(stage);
  const base=imageWithFallback(Asset.paperDoll.base,'Amy');base.className='paper-doll-layer';
  Object.assign(base.style,{left:'0%',top:`${HEADROOM/HEIGHT*100}%`,width:'100%',height:`${1536/HEIGHT*100}%`});stage.append(base);
  const items=outfitItems(outfit).filter(i=>!((outfit.full||outfit.dress||outfit.swim)&&['tops','bottoms'].includes(i.category)));
  fitBaseToClothes(stage,base,items);
  items.sort((a,b)=>(a.renderLayer||0)-(b.renderLayer||0));
  for(const item of items){
    if(!item.overlay) continue;
    const img=imageWithFallback(item.overlay,item.name);img.className='paper-doll-layer';img.dataset.item=item.id;img.dataset.slot=item.category;
    const placement=garmentPlacement(item);for(const [key,value] of Object.entries(placement))img.style[key]=`${value}%`;
    // Hair is on top of the scalp; its transparent face opening reveals Amy's face.
    stage.append(img);
  }
}

// The base doll has pink slides painted on, and her legs are posed wider than the
// long-pants art. Under long pants or closed shoes, trim the base (in a canvas copy;
// the PNG is never changed) so no skin edge or slide peeks out around the garment.
const LONG_PANTS=/jean|pant|legging|trouser/i, CLOSED_SHOES=/boot|sneaker/i;
const LEG_TOP=760, FEET_CUT=1395;   // body coordinates (base image space)
function loadImg(src){ return new Promise(res=>{ const i=new Image(); i.onload=()=>res(i); i.onerror=()=>res(null); i.src=src; }); }
export function baseTrimFor(items){
  const pants=items.find(i=>i.category==='bottoms'&&LONG_PANTS.test(i.name||'')&&GARMENT_BOUNDS[i.id]);
  const shoes=items.find(i=>i.category==='shoes'&&CLOSED_SHOES.test(i.name||''));
  return (pants||shoes)?{pants,shoes}:null;
}
// Returns a 1024x1536 canvas of the base with the trims applied, or null when nothing needs trimming.
// Shared by the closet/fitting room doll and the Studio's "Wear my outfit", so every view and the
// saved photo layer the same way.
export async function trimmedBase(baseImg,items){
  const trim=baseTrimFor(items); if(!trim||!baseImg) return null;
  const p=trim.pants?await loadImg(trim.pants.overlay):null;
  const c=document.createElement('canvas'); c.width=1024; c.height=1536;
  const g=c.getContext('2d'); g.drawImage(baseImg,0,0,1024,1536);
  const m=document.createElement('canvas'); m.width=1024; m.height=1536;
  const mg=m.getContext('2d'); mg.fillStyle='#000'; mg.fillRect(0,0,1024,1536);
  let feetCut=FEET_CUT;
  if(trim.pants&&p){
    const pl=garmentPlacement(trim.pants), gb=GARMENT_BOUNDS[trim.pants.id];
    const x=pl.left*WIDTH/100, y=pl.top*HEIGHT/100-HEADROOM, w=pl.width*WIDTH/100, h=pl.height*HEIGHT/100;
    const [l,t,r,bt]=gb.bounds, sx=w/gb.size[0], sy=h/gb.size[1];
    const x0=x+l*sx-14, x1=x+r*sx+14, hem=y+bt*sy;
    mg.clearRect(x0,LEG_TOP,x1-x0,hem-LEG_TOP);       // legs inside the pants' span...
    mg.drawImage(p,x,y,w,h);                           // ...only where the pants are
    feetCut=Math.min(FEET_CUT,hem);                    // closed shoes over the hem: no ankle needed below it
  }
  if(trim.shoes) mg.clearRect(320,feetCut,450,1536-feetCut);   // painted-on slides under boots/sneakers
  g.globalCompositeOperation='destination-in'; g.drawImage(m,0,0);
  c.dataset.trimmed=[trim.pants&&'pants',trim.shoes&&'shoes'].filter(Boolean).join(',');
  return c;
}
async function fitBaseToClothes(stage,base,items){
  if(!baseTrimFor(items)) return;
  const b=await loadImg(base.src);
  if(!stage.isConnected||!base.isConnected) return;
  const c=await trimmedBase(b,items);
  if(!c||!stage.isConnected||!base.isConnected) return;
  c.className='paper-doll-layer'; c.setAttribute('aria-label','Amy');
  Object.assign(c.style,{left:base.style.left,top:base.style.top,width:base.style.width,height:base.style.height});
  base.replaceWith(c);
}
