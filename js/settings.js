// Player settings that aren't part of the save file (their own storage key, so save data is untouched).
const KEY = 'slts_settings_v1';
let cache = null;
function load(){
  if(cache) return cache;
  try{ cache = JSON.parse(localStorage.getItem(KEY) || '{}'); }catch(e){ cache = {}; }
  // Off unless the player turns it on (🍃 in the HUD): the fights are meant to be chaos.
  if(cache.reducedMotion === undefined) cache.reducedMotion = false;
  return cache;
}
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(cache)); }catch(e){} }

// Reduced motion: no camera shakes/swoops or flashes, short big-move cutscenes, calmer particles
export function motionReduced(){ return !!load().reducedMotion; }
export function setMotionReduced(v){ load().reducedMotion = !!v; save(); document.body.classList.toggle('reduced-motion', !!v); }
export function applySettings(){ document.body.classList.toggle('reduced-motion', motionReduced()); }
