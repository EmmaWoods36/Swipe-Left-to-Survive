// Player profile: unlocks that outlive a single save (finishing the game,
// who you've fought). Versus mode reads this.
import {state} from './state.js';

const KEY = 'slts_profile_v1';
let cache = null;

function load(){
  if(cache) return cache;
  try{ cache = JSON.parse(localStorage.getItem(KEY) || 'null'); }catch(e){ cache = null; }
  if(!cache || typeof cache !== 'object') cache = {};
  cache.cleared = !!cache.cleared;
  cache.fought = Array.isArray(cache.fought) ? cache.fought : [];
  cache.greenForms = Array.isArray(cache.greenForms) ? cache.greenForms : [];
  cache.beaten = Array.isArray(cache.beaten) ? cache.beaten : [];
  cache.achievements = Array.isArray(cache.achievements) ? cache.achievements : [];
  // a save from before profiles existed still counts
  try{
    const d = state.defeated ? [...state.defeated] : [];
    for(const id of d){ if(!cache.fought.includes(id)) cache.fought.push(id); if(!cache.beaten.includes(id)) cache.beaten.push(id); }
    if(d.includes('pattern')) cache.cleared = true;
  }catch(e){}
  return cache;
}
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(cache)); }catch(e){} }

export function profile(){ return load(); }
export function hasClearedGame(){ return load().cleared; }
export function markCleared(){ load().cleared = true; save(); }
export function markFought(id){ const p = load(); if(id && !p.fought.includes(id)){ p.fought.push(id); save(); } }
// a friend fought as a green flag (Bestie Route) unlocks their green-flag form in Versus
export function markGreenForm(id){ const p = load(); if(id && !p.greenForms.includes(id)){ p.greenForms.push(id); save(); } }
export function hasFought(id){ return load().fought.includes(id); }
export function markBeaten(id){ const p = load(); if(id && !p.beaten.includes(id)){ p.beaten.push(id); save(); } }
export function hasBeaten(id){ return load().beaten.includes(id); }
export function hasGreenForm(id){ return load().greenForms.includes(id); }
// achievements: returns true the first time, so the toast only shows once
export function markAchievement(id){ const p = load(); if(!id || p.achievements.includes(id)) return false; p.achievements.push(id); save(); return true; }
export function hasAchievement(id){ return load().achievements.includes(id); }
