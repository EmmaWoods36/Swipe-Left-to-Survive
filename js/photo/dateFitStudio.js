import {state} from '../state.js';
import {tx} from '../localization.js';
import {clearStage,button,renderHud} from '../screens.js';
import {setBackground,imageWithFallback,Asset} from '../assets.js';
import {playCameraFlash} from '../battle/vfx.js';

const COMPANION_NAMES = {malik:['Malik','マリク'],min:['Min','ミン'],jade:['Jade','ジェイド'],chloe:['Chloe','クロエ'],mia:['Mia','ミア'],xavier:['Xavier','ザビエル'],james:['James','ジェームズ'],andrew:['Andrew','アンドリュー'],christy:['Christy','クリスティ']};
const companionName = c => COMPANION_NAMES[c] ? tx(COMPANION_NAMES[c][0], COMPANION_NAMES[c][1]) : c;

let routes={};
export function configurePhoto(handlers){routes=handlers||{};}

export function showDateFitStudio(){
  clearStage(); setBackground('closet'); renderHud();
  const companions = ['solo','malik','min','jade','chloe','mia','xavier','james','andrew','christy'];
  const layer=document.getElementById('screenLayer');
  layer.innerHTML=`<div class="center-screen"><section class="panel"><h2>${tx('Date Fit Studio','デートコーデスタジオ')}</h2><p class="subtitle">${tx('Choose companion and setting after dressing Amy.','エイミーを着せ替えた後、相手と背景を選ぶ。')}</p><div id="photoChoices" class="choice-grid"></div><div id="photoStage" class="photo-stage"><div class="muted">${tx('Photo preview will appear here.','ここに写真プレビューが出ます。')}</div></div><div id="photoActions" class="choice-grid"></div></section></div>`;
  const choices=document.getElementById('photoChoices');
  companions.forEach(c=>choices.append(button(c==='solo'?tx('Solo Amy','エイミーだけ'):companionName(c),()=>takePhoto(c),'primary')));
  const actions=document.getElementById('photoActions');
  actions.append(button(tx('Back to Closet','クローゼットへ戻る'),routes.showCloset||(()=>{})));
  actions.append(button(tx('Back to Map','マップへ戻る'),routes.showMap||(()=>{})));
}

function takePhoto(companion){
  playCameraFlash();
  const stage=document.getElementById('photoStage');
  const fit = Object.values(state.outfit).flat().filter(Boolean).map(x=>x.name).join(', ') || tx('Current outfit','現在のコーデ');
  stage.innerHTML = `<div class="polaroid"><div class="polaroid-frame" id="polaroidFrame" style="height:340px;display:flex;align-items:flex-end;justify-content:center;gap:0;overflow:hidden;background:linear-gradient(180deg,#ffe3f1,#ffc2dd)"></div><p style="margin:10px 0 0"><b>Amy${companion==='solo'?'':' + '+companionName(companion)}</b></p><p>${tx('Soft life snapshot saved to gallery shell.','ソフトライフ写真をギャラリー枠に保存。')}</p></div>`;
  // Full-body photo: Amy and the companion standing side by side (cleaned full-body art).
  const frame=document.getElementById('polaroidFrame');
  if(frame){
    frame.innerHTML='';
    const people=[['assets/sprites/clean/fullbody/amy.png','Amy']];
    if(companion!=='solo') people.push([`assets/sprites/clean/fullbody/${companion}.png`, companionName(companion)]);
    people.forEach(([src,alt])=>{ const img=imageWithFallback([src], alt); img.style.cssText='height:100%;width:auto;max-width:48%;object-fit:contain;object-position:bottom'; frame.append(img); });
  }
  state.gallery.push({companion,fit,date:Date.now()});
}
