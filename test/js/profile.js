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
  cache.romances = Array.isArray(cache.romances) ? cache.romances : [];
  cache.secretArmed = !!cache.secretArmed;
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

// === Secret routes (Malik, Min, Mia): the gate (Amber / Shun, Dec 11 2026) ===
// 1) complete all four canon romances: Andrew, Xavier, James and Christy (Amy accepts their date
//    after their green-flag encounter); 2) enter the secret code; 3) replay the game (New Game).
// The four completions and the armed code outlive a replay; day, date and conversation state don't.
// Beating The Pattern, meeting everyone or going on four LoveLoop dates is never a substitute.
export const CANON_ROMANCES = ['andrew', 'xavier', 'james', 'christy'];
export function markRomance(id){ const p = load(); if(CANON_ROMANCES.includes(id) && !p.romances.includes(id)){ p.romances.push(id); save(); } }
export function romancesDone(){ return CANON_ROMANCES.filter(id => load().romances.includes(id)); }
export function allRomancesDone(){ return romancesDone().length === CANON_ROMANCES.length; }
// the code only takes once all four are done; returns whether it took
export function armSecretRoutes(){ if(!allRomancesDone()) return false; const p = load(); p.secretArmed = true; save(); return true; }
export function secretRoutesArmed(){ return load().secretArmed && allRomancesDone(); }
// QA only: forget profile-level progress (used by the test scripts, never by the game)
export function _resetProfileForQA(){ cache = {}; save(); cache = null; }
