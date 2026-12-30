import {state,setLanguage,hasSaveData,loadGame,saveGame,autosave,startPassiveClock,getClockPeriod,isDayZeroSleepLocked} from './state.js';
import {updateStaticText,tx} from './localization.js';
import {AI_NOTE,showTitle,showMap,configureScreens,renderHud,clearStage,screenLayer,showApartmentMenu,showMallMenu,redrawCityScreen} from './screens.js';
import {startOpening} from './scenes/opening.js';
import {startNextBattle,configureBattleRoutes,startGreenFlagBattle,startBattle,refreshBattleLanguage} from './battle/battleEngine.js';
import {showCloset,showBoutique,showFittingRoom,configureCloset} from './closet/closetEngine.js';
import {showDateFitStudio,configurePhoto} from './photo/dateFitStudio.js';
import {AudioManager} from './audioManager.js';
import {applySettings} from './settings.js';
import {openLoveLoop,configureLoveLoop,maybeNag} from './loveloop/loveLoopApp.js';
applySettings();   // reduced-motion preference (its own storage key; saves untouched)

function guardStoryWorld(action){
  return (...args) => {
    if(isDayZeroSleepLocked()) return startOpening();
    return action(...args);
  };
}

function routes(){
  const worldMap = () => showMap({goBattle:openLoveLoop, showCloset, showPhoto:showDateFitStudio, startBattle, showBoutique});
  return {
    startGame: startOpening,
    continueGame: () => {
      loadGame();
      if(isDayZeroSleepLocked()) return startOpening();
      return worldMap();
    },
    showMap: guardStoryWorld(worldMap),
    showCloset: guardStoryWorld(showCloset),
    showBoutique: guardStoryWorld(showBoutique),
    showPhoto: guardStoryWorld(showDateFitStudio),
    goBattle: () => openLoveLoop(),
    startGreenFlagBattle,
    startBattle
  };
}

function showSplash(onComplete){
  state.screen = 'splash';
  // Full-screen fixed overlay — matches Calamity War / Long Goodbye splash
  const splash = document.createElement('div');
  splash.id = 'emma-woods-splash';
  splash.innerHTML = '<img src="assets/splash/emma_woods_studio_splash.jpeg" alt="Emma Woods Studio" />';
  const aiNote = document.createElement('p');
  aiNote.className = 'splash-ai';
  aiNote.textContent = AI_NOTE();
  splash.append(aiNote);
  document.body.prepend(splash);
  AudioManager.playSceneMusic('title');
  let dismissed = false;
  const dismiss = () => {
    if(dismissed) return;
    dismissed = true;
    document.removeEventListener('keydown', start);
    splash.classList.add('hidden');
    setTimeout(() => {
      splash.remove();
      clearStage();
      if(onComplete) onComplete();
    }, 700);
  };
  // A browser only lets a page make sound once the player has touched it. So when the game is opened, the title music
  // is asked for and refused, and the splash and the title screen used to sit in silence until the first button was
  // pressed (Amber, Dec 14: "When you open the game, there's no music"). The splash now waits for that first touch:
  // "Tap to start". The touch starts the menu music, and the title screen arrives with it already playing.
  // If the browser does let the music start by itself (some do for a site it already trusts), nothing is asked and
  // the splash leaves after 3 seconds as it always did.
  const start = () => { AudioManager.resume(); dismiss(); };
  splash.addEventListener('click', start);
  document.addEventListener('keydown', start);
  setTimeout(() => {
    if(dismissed) return;
    if(AudioManager.isPlaying()){ setTimeout(dismiss, 2100); return; }
    const tap = document.createElement('div');
    tap.className = 'splash-tap';
    tap.textContent = tx('Tap to start', 'タップしてスタート');
    splash.append(tap);
  }, 900);
}

function boot(){
  setLanguage(state.lang);
  updateStaticText();
  AudioManager.init();
  const _resumeAudio = () => {
    AudioManager.resume();
    document.removeEventListener('click', _resumeAudio);
    document.removeEventListener('keydown', _resumeAudio);
    document.removeEventListener('touchend', _resumeAudio);
  };
  document.addEventListener('click', _resumeAudio);
  document.addEventListener('touchend', _resumeAudio);   // iPhone: the first touch is what unlocks sound
  document.addEventListener('keydown', _resumeAudio);
  const r = routes();
  configureScreens(r);
  configureBattleRoutes({goBattle:openLoveLoop, showCloset:r.showCloset, showPhoto:r.showPhoto});
  configureCloset({showMap:r.showMap, showPhoto:r.showPhoto, showApartment:()=>showApartmentMenu({goBattle:openLoveLoop, showCloset:r.showCloset, showPhoto:r.showPhoto}), showMall:()=>showMallMenu({goBattle:openLoveLoop, showCloset:r.showCloset, showPhoto:r.showPhoto, showBoutique:r.showBoutique})});
  configurePhoto({showMap:r.showMap, showCloset:r.showCloset});
  configureLoveLoop({showMap:r.showMap, showApartment:()=>showApartmentMenu({goBattle:openLoveLoop, showCloset:r.showCloset, showPhoto:r.showPhoto})});
  if(hasSaveData()) loadGame();
  startPassiveClock();
  // Refresh HUD when clock ticks passively
  window.addEventListener('slts:clockTick', () => {
    if(state.screen !== 'title' && state.screen !== 'splash') renderHud();
    maybeNag();   // LoveLoop pesters you while you live your life
  });
  window.addEventListener('slts:mapShown', () => setTimeout(() => maybeNag(), 1400));
  // When day/night period changes, refresh current screen for backgrounds/availability
  window.addEventListener('slts:periodChanged', () => {
    if(state.screen === 'map') routes().showMap();
  });
  showSplash(() => { showTitle(r); renderHud(); });
  setInterval(()=>{ if(state.screen !== 'title' && state.screen !== 'splash') autosave(); }, 30000);
}

window.addEventListener('slts:languageChanged', () => {
  updateStaticText();
  renderHud();
  // Re-render the current major screen so buttons and labels update immediately.
  if(state.dialogueActive) return;
  if(state.screen === 'closet') routes().showCloset();
  else if(state.screen === 'boutique') routes().showBoutique();
  else if(state.screen === 'fittingRoom') showFittingRoom();
  else if(state.screen === 'title') showTitle(routes());
  else if(state.screen === 'map') routes().showMap();
  else if(state.screen === 'loveloop') import('./loveloop/loveLoopApp.js').then(m => m.redrawLoveLoop());
  else if(state.screen === 'salon') import('./scenes/salon.js').then(m => m.redrawSalon());   // Crown & Coil: same salon screen, nothing re-rolled
  else if(state.screen === 'battle') refreshBattleLanguage();
  else if(['versus','versusSelect','opening','splash','date'].includes(state.screen)) {}   // mid-sequence: they switch at their next screen
  else if(['bar','beach','beachsideCafe','library','office','park','restaurant','spa','apartment','mall'].includes(state.screen) && !redrawCityScreen()){
    if(state.screen === 'apartment') showApartmentMenu({goBattle:openLoveLoop, showCloset:routes().showCloset, showPhoto:routes().showPhoto});
    else if(state.screen === 'mall') showMallMenu({goBattle:openLoveLoop, showCloset:routes().showCloset, showPhoto:routes().showPhoto, showBoutique:routes().showBoutique});
  }
  renderHud();   // the HUD (clock, HP, funds, prep chip) is on every screen
});

window.SLTS_V2 = {state, boot, startOpening, startNextBattle, showCloset, showDateFitStudio};
boot();
