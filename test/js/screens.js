import {eat, quietTime, prepChips, foodTag, sip, drinkTag} from './prep.js';
import {secretRoutesArmed} from './profile.js';
import {canAskOut, askOut, bestieBeatFor} from './scenes/dateAsk.js';
import {state,hasSaveData,deleteSave,resetCampaign,autosave,advanceGameMinutes,TIME_COSTS,sleepUntilMorning,isDayZeroSleepLocked,getClockPeriod,formatClockTime,getClockHour,getDaypartFromClock,startPassiveClock,stopPassiveClock} from './state.js';
import {motionReduced, setMotionReduced} from './settings.js';
import {t,tx,toggleLanguage} from './localization.js';
import {setBackground} from './assets.js';
import {visitSafeArea} from './scenes/safeAreas.js';
import {showSalon, configureSalon} from './scenes/salon.js';
import {SAFE_AREAS, pickAndrewConversation} from '../data/conversationBank.js';
import {playScene,stopDialogue} from './dialogueEngine.js';
import {showBoutique as openBoutique} from './closet/closetEngine.js';
import {AudioManager} from './audioManager.js';
import {disposeStage3D} from './battle/stage3d.js';
import {GREEN_FLAGS} from '../data/greenFlags.js';
import {
  MAP_PINS, LOCATION_BACKGROUNDS, getLocationBg, getMapDaypart,
  isLocationOpen, formatHours, LOCATION_HOURS,
  OFFICE_EVENTS, LIBRARY_BOOKS, RESTAURANT_MENU, BAR_MENU, CAFE_DRINKS, CAFE_FOOD, SPA_PACKAGES,
  LOCATION_PEOPLE, APARTMENT_ACTIONS, BEACH_SUBLOCATIONS, MALL_SUBLOCATIONS
} from '../data/locations.js';

let worldRoutes = {};
let parkVisit = null;
export function configureScreens(handlers){ worldRoutes = handlers || {}; }

// Name lookup for characters used in location socialize buttons
const NPC_NAMES = {
  malik: { en: 'Malik', ja: 'マリク' },
  min: { en: 'Min', ja: 'ミン' },
  jade: { en: 'Jade', ja: 'ジェイド' },
  chloe: { en: 'Chloe', ja: 'クロエ' },
  mia: { en: 'Mia', ja: 'ミア' },
  eli: { en: 'Eli', ja: 'エリ' },
  sabrina: { en: 'Sabrina', ja: 'サブリナ' },
  val: { en: 'Val', ja: 'ヴァル' },
};

// Build a localized "Talk to [name]" label for a location's socialize button
function socializeLabel(locationKey) {
  const people = LOCATION_PEOPLE[locationKey];
  if (!people) return tx('Socialize','交流する');
  // Priority: green flag NPC (sleeper) > regular NPC > friends
  let nameEntry = null;
  if (people.greenFlagNpc) {
    const gf = GREEN_FLAGS[people.greenFlagNpc];
    nameEntry = { en: gf?.name || NPC_NAMES[people.greenFlagNpc]?.en, ja: gf?.jaName || NPC_NAMES[people.greenFlagNpc]?.ja };
  } else if (people.npc) {
    nameEntry = NPC_NAMES[people.npc];
  }
  if (nameEntry) {
    return tx(`Talk to ${nameEntry.en}`, `${nameEntry.ja}と話す`);
  }
  return tx('Talk to friends','友達と話す');
}

export const screenLayer = () => document.getElementById('screenLayer');
const hud = () => document.getElementById('hud');
const spriteLayer = () => document.getElementById('spriteLayer');
const dialogueLayer = () => document.getElementById('dialogueLayer');

export function clearStage(){
  stopDialogue();
  document.body.classList.remove('in-battle'); disposeStage3D();
  // Remove any leftover map resize listener before wiping the screen
  if(state._mapResizeHandler){
    window.removeEventListener('resize', state._mapResizeHandler);
    state._mapResizeHandler = null;
  }
  // Reset scene-bg sizing so non-map screens don't inherit contain/letterbox styling
  const sceneBg = document.querySelector('.scene-bg');
  if(sceneBg){
    sceneBg.style.backgroundSize = 'cover';
    sceneBg.style.backgroundPosition = 'center';
    sceneBg.style.backgroundRepeat = '';
  }
  screenLayer().innerHTML = '';
  spriteLayer().innerHTML = '';
  document.getElementById('fxLayer').innerHTML = '';
  dialogueLayer().classList.add('hidden');
  dialogueLayer().innerHTML = '';
}

export function renderHud(){
  const muted = AudioManager._isMuted;
  const period = getClockPeriod();
  const clockStr = formatClockTime();
  hud().innerHTML = `
    <span class="hud-chip">${state.lang==='ja' ? `<b>${state.day}</b>日目` : `${t('day')} <b>${state.day}</b>`}</span>
    <span class="hud-chip hud-clock"><b>${clockStr}</b> <span class="hud-period">${state.lang==='ja' ? ({Sunrise:'朝焼け',Day:'昼',Sunset:'夕方',Night:'夜'}[period] || period) : period}</span></span>
    <span class="hud-chip">${t('hp')} <b>${state.amyHp}/${state.amyMaxHp}</b></span>
    <span class="hud-chip">${t('funds')} <b>${state.funds}</b></span>
    ${prepChips().length ? `<span class="hud-chip hud-prep" title="${tx('Set up for the next fight','次の戦闘の準備')}">${tx('Prep','準備')} <b>${prepChips().join('')}</b></span>` : ''}
    <button id="langToggle" class="lang-toggle" type="button"><b>${state.lang==='ja'?'和':'EN'}</b> / ${state.lang==='ja'?'EN':'和'}</button>
    <button id="muteToggle" class="lang-toggle" type="button" title="${muted?'Unmute':'Mute'}">${muted?'🔇':'🔊'}</button>
    <button id="motionToggle" class="lang-toggle" type="button" title="${motionReduced()?tx('Reduced motion is on','視覚効果を控えめ中'):tx('Full motion','フル演出')}">${motionReduced()?'🍃':'✨'}</button>
  `;
  document.getElementById('langToggle').onclick = toggleLanguage;
  document.getElementById('muteToggle').onclick = () => { AudioManager.toggleMute(); renderHud(); };
  document.getElementById('motionToggle').onclick = () => { setMotionReduced(!motionReduced()); renderHud(); };
}

export function button(label, onClick, classes=''){
  const b = document.createElement('button');
  b.className = `btn ${classes}`.trim();
  b.type = 'button';
  b.textContent = label;
  b.onclick = onClick;
  return b;
}

// The last city screen drawn, so switching language redraws it in place.
let redraw = null;
export function redrawCityScreen(){ if(redraw){ redraw(); return true; } return false; }

let titleRoutes = {};
export function showTitle({startGame, showMap, showCloset, showPhoto, continueGame}={}){
  titleRoutes = {startGame, showMap, showCloset, showPhoto, continueGame};
  state.screen = 'title';
  clearStage();
  // Use clock-derived background — matches the time the game starts at
  const daypart = getDaypartFromClock(state.clockMinutes);
  const aptBg = getLocationBg('apartment', daypart) || 'assets/backgrounds/bg_apartment_day.png';
  const sceneBg = document.querySelector('.scene-bg');
  if(sceneBg){ sceneBg.style.backgroundImage = `url("${aptBg}")`; }
  AudioManager.playSceneMusic('title');
  screenLayer().innerHTML = `
    <div class="center-screen"><section class="panel">
      <h2>${tx('Swipe Left to Survive','マッチング地獄サバイバル')}</h2>
      <p class="subtitle">${tx('A turn-based dating survival RPG.','ターン制恋愛サバイバルRPG。')}</p>
      <p>${tx('Amy thought she was looking for love. LoveLoop thought she was looking for a boss rush.','エイミーは恋愛くらい普通にできると思っていた。LoveLoopはボスラッシュだと思っていた。')}</p>
      <div id="titleButtons" class="menu-grid"></div>
      <p class="ai-note">${AI_NOTE()}</p>
    </section></div>`;
  const g = document.getElementById('titleButtons');
  // Show Continue button if save data exists
  if(hasSaveData() && continueGame){
    g.append(button(tx('Continue','続きから'), continueGame, 'primary'));
  }
  // With a save, starting over is its own explicit choice (with a confirmation), never a
  // half-reset that keeps the old run's HP, money and matches.
  if(hasSaveData()) g.append(button(tx('New Game','はじめから'), () => confirmNewGame(startGame)));
  else g.append(button(t('start'), () => { markReplay(); startGame(); }, 'primary'));
  g.append(button(t('map'), showMap));
  g.append(button(t('closet'), showCloset));
  g.append(button(t('dateFit'), showPhoto));
  g.append(button(tx('Music Credits ♪','音楽クレジット ♪'), showMusicCredits));
  // Versus: unlocked after finishing the story once
  import('./profile.js').then(({hasClearedGame}) => {
    const open = hasClearedGame();
    const vb = button(open ? tx('Versus ⚔️','バーサス ⚔️') : tx('Versus 🔒','バーサス 🔒'), () => import('./versus/versusMode.js').then(m => m.showVersus({onExit: () => showTitle({startGame, showMap, showCloset, showPhoto, continueGame})})), open ? 'versus-btn' : 'versus-btn locked');
    if(document.getElementById('titleButtons') === g) g.append(vb);
  });
  renderHud();
}

// AI disclosure: opening splash, title screen and credits.
export const AI_NOTE = () => tx('AI was used to create this game, including its artwork. Original concept and creative direction by Emma Woods.', 'このゲームの制作（イラストを含む）にはAIを使用しています。原案・クリエイティブディレクション：Emma Woods');

// Who made the music. CC BY songs must be credited: keep the artist, source and licence links.
const BY3 = ['CC BY 3.0', 'https://creativecommons.org/licenses/by/3.0/'];
const CC0 = ['CC0', 'https://creativecommons.org/publicdomain/zero/1.0/'];
const MUSIC_CREDITS = [
  ['The Time Has Come', 'Joshua Stephen Kartes (JSKNYC)', BY3, 'the-time-has-come'],
  ['Dark Ambience Loop', 'Iwan Gabovitch, qubodup.net', BY3, 'dark-ambience-loop'],
  ['Melancholy Piano BGM', 'syncopika', BY3, 'melancholy-piano-bgm'],
  ['DownTempo Avenue', 'David McKee (ViRiX Dreamcore), virixcore.net', BY3, 'upbeat-visual-novel-music'],
  ['Just Saying Tho', 'hernandack', CC0, 'short-loops-background-music-pack'],
  ['Swinging Sweet', 'hernandack', CC0, 'short-loops-background-music-pack'],
  ['Chill Lofi', 'omfgdude, loop by qubodup', CC0, 'chill-lofi-inspired-loop-edit'],
  ['Lofi Hip Hop', 'omfgdude', CC0, 'lofi-hip-hop-loop'],
  ['Emotional Piano', 'extenz', CC0, 'emotional-piano-loop'],
  ['Sad Orchestral Theme', 'Gichco (obscure music)', CC0, 'sad-orchestral-theme'],
  ['Upbeat Loop', 'BenjaTheMaker', CC0, 'upbeat-short-music-loop-vorbis-oog'],
  ['Up in the Sky', "Memoraphile @ You're Perfect Studio", CC0, 'up-in-the-sky'],
];
function showMusicCredits(){
  const link = (url, text) => `<a href="${url}" target="_blank" rel="noopener" style="color:inherit">${text}</a>`;
  screenLayer().innerHTML = `
    <div class="center-screen"><section class="panel" style="max-height:86vh;overflow-y:auto">
      <h2>${tx('Music Credits','音楽クレジット')}</h2>
      <p class="ai-note">${AI_NOTE()}</p>
      <ul style="list-style:none;margin:0 0 16px;padding:0;text-align:left">${MUSIC_CREDITS.map(([title, artist, [name, url], page]) =>
        `<li style="padding:7px 0;border-bottom:1px solid rgba(255,255,255,.16)"><b>${link('https://opengameart.org/content/' + page, title)}</b><br><small>${artist} · ${link(url, name)}</small></li>`).join('')}</ul>
      <div id="creditsBack" class="menu-grid"></div>
    </section></div>`;
  document.getElementById('creditsBack').append(button(tx('Back','戻る'), () => showTitle(titleRoutes), 'primary'));
}

// A secret route's own story beat (unlocked replay, after The Pattern): its own button, never the hangout
function addBestieBeat(g, place, back){
  const beat = bestieBeatFor(place);
  if(beat) g.append(button(tx(beat.label[0], beat.label[1]), () => askOut(beat.id, back), 'bestie-beat'));
}

// A New Game after the secret code (with all four canon romances done) is the replay where the
// secret routes can open. Nothing else from the old campaign comes along (resetCampaign).
function markReplay(){ if(secretRoutesArmed()) state.secretReplay = true; }

function confirmNewGame(startGame){
  showMessage(tx('Start a new game?','はじめからにする？'),
    tx('This erases your current campaign: day, HP, money, stats, matches, story progress and the clothes you bought.\nKept: your photo gallery, Versus/Arcade unlocks and achievements.',
       '現在のキャンペーンを消去します：日付、HP、お金、ステータス、マッチ、ストーリーの進行、買った服。\n残るもの：写真ギャラリー、バーサス／アーケードの解放、実績。'),
    [{label:tx('Yes, start over','はい、はじめから'), className:'danger', onClick:() => { resetCampaign(); markReplay(); deleteSave(); startGame(); }},
     {label:tx('Keep my game','やめておく'), className:'primary', onClick:() => showTitle(titleRoutes)}]);
}

export function showMap(options={}){
  redraw = () => showMap(options);
  const {goBattle,showCloset,showPhoto,startBattle,showBoutique} = {...worldRoutes,...Object.fromEntries(Object.entries(options).filter(([,v])=>v!==undefined))};
  state.screen = 'map';
  clearStage();
  window.dispatchEvent(new CustomEvent('slts:mapShown'));
  // Use clockMinutes for authoritative time → derive daypart for background
  const mapDaypart = getDaypartFromClock(state.clockMinutes);
  const mapBg = getLocationBg('cityMap', mapDaypart) || 'assets/backgrounds/bg_city_map_day.png';
  // Map uses contain (not cover) so the full 16:9 map is always visible
  // Pins are positioned relative to the displayed map rectangle, not the viewport
  const sceneBg = document.querySelector('.scene-bg');
  if(sceneBg){
    sceneBg.style.backgroundImage = 'none';
    sceneBg.style.backgroundSize = 'contain';
    sceneBg.style.backgroundPosition = 'center';
    sceneBg.style.backgroundRepeat = 'no-repeat';
  }
  AudioManager.playSceneMusic('city_map');
  // Clock chip overlay on the map
  const clockStr = formatClockTime();
  const period = getClockPeriod();
  const clockChip = document.createElement('div');
  clockChip.className = 'map-clock-chip';
  clockChip.innerHTML = `<b>${clockStr}</b> • ${period}`;
  screenLayer().append(clockChip);
  // 9 canonical pins from data/locations.js MAP_PINS
  const mapWrap = document.createElement('div');
  mapWrap.className = 'city-map-pins map-overlay';
  const mapImage = document.createElement('img');
  mapImage.className = 'city-map-art';
  mapImage.alt = tx('City map','街のマップ');
  mapImage.src = mapBg;
  mapWrap.append(mapImage);
  // The map fills the whole map screen (no letterbox bars). When the screen is
  // narrower than the map (phones in portrait), the map is full height and you
  // swipe sideways to pan; when it is wider, the top and bottom are trimmed,
  // keeping every pin on screen.
  const scroller = document.createElement('div');
  scroller.className = 'map-scroller';
  let firstFit = true;
  function fitPinOverlay() {
    const stage = document.querySelector('.stage');
    if (!stage) return;
    const sw = stage.clientWidth, sh = stage.clientHeight;
    const iw = mapImage.naturalWidth || 16, ih = mapImage.naturalHeight || 9;
    const scale = Math.max(sw / iw, sh / ih);
    let mapW = iw * scale, mapH = ih * scale;
    // Playtest, Dec 24 (the Mall's and the Villain apartment's signs were cut off at the right edge): a screen that is only a little
    // narrower than the map gets the whole map, eased in to fit, instead of losing a strip of it. Phones held upright still swipe.
    if (mapW > sw && mapW < sw * 1.3) { mapW = sw; mapH = Math.max(sh, sw * ih / iw); }
    let mapY = (sh - mapH) / 2;
    // pins sit between 20% and 90% of the map's height: keep that band visible
    mapY = Math.max(-mapH * 0.2, Math.min(sh - mapH * 0.9, mapY));   // top pins (~20%) and bottom pins (~90%) on screen
    mapY = Math.max(sh - mapH, Math.min(0, mapY));                    // never show past the map's edges
    mapWrap.style.left = '0px';
    mapWrap.style.top = mapY + 'px';
    mapWrap.style.right = 'auto';
    mapWrap.style.bottom = 'auto';
    mapWrap.style.width = mapW + 'px';
    mapWrap.style.height = mapH + 'px';
    const pans = mapW > sw + 40;   // only phones in portrait really need to pan
    scroller.classList.toggle('pans', pans);
    if (firstFit && mapImage.naturalWidth) {
      firstFit = false;
      // start with Amy's apartment comfortably in view
      scroller.scrollLeft = Math.max(0, Math.min(mapW - sw, mapW * 0.35 - sw * 0.4));
      if (pans) {
        const hint = document.createElement('div');
        hint.className = 'map-pan-hint';
        hint.textContent = tx('Swipe to explore ⟷', 'スワイプで移動 ⟷');
        screenLayer().append(hint);
        setTimeout(() => hint.remove(), 3200);
      }
    }
  }
  // mouse drag to pan (touch already scrolls natively)
  let drag = null;
  scroller.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && scroller.classList.contains('pans')) drag = {x: e.clientX, left: scroller.scrollLeft}; });
  window.addEventListener('pointermove', e => { if (drag) scroller.scrollLeft = drag.left - (e.clientX - drag.x); });
  window.addEventListener('pointerup', () => { drag = null; });
  mapImage.onload = fitPinOverlay;
  fitPinOverlay();
  // Recalculate on resize
  window.addEventListener('resize', fitPinOverlay);
  // Clean up listener when leaving the map (checked on next clearStage)
  state._mapResizeHandler = fitPinOverlay;
  MAP_PINS.forEach(pin => {
    const name = tx(pin.label.en, pin.label.ja);
    // closed now, or closed by the time the 30-minute trip gets you there
    const isClosed = !isLocationOpen(pin.id, state.clockMinutes) || !isLocationOpen(pin.id, state.clockMinutes + TIME_COSTS.travel);
    const hoursStr = formatHours(pin.id);
    let action;
    // Wire each pin to its proper game function (+30 min travel time)
    const travel = (fn) => () => { advanceGameMinutes(TIME_COSTS.travel); renderHud(); fn(); };
    if(pin.id==='apartment') action = travel(() => showApartmentMenu({goBattle, showCloset, showPhoto}));
    else if(pin.id==='mall') action = travel(() => showMallMenu({goBattle, showCloset, showPhoto, showBoutique}));
    else if(pin.id==='restaurant') action = travel(() => showRestaurantMenu());
    else if(pin.id==='park') action = travel(() => {parkVisit={andrewAvailable:Math.random()<0.75,completed:false};showParkMenu({goBattle, showCloset, showPhoto});});
    else if(pin.id==='beach') action = travel(() => showBeachMenu({goBattle, showCloset, showPhoto}));
    else if(pin.id==='bar') action = travel(() => showBarMenu({goBattle, showCloset, showPhoto}));
    else if(pin.id==='library') action = travel(() => showLibraryMenu({goBattle, showCloset, showPhoto}));
    else if(pin.id==='office') action = travel(() => showOfficeMenu({goBattle, showCloset, showPhoto, startBattle}));
    else if(pin.id==='villainApt') action = travel(() => showMap({goBattle, showCloset, showPhoto}));
    else action = travel(() => showMap({goBattle, showCloset, showPhoto}));
    const pinEl = document.createElement('button');
    pinEl.className = `map-pin label-${pin.labelPos || 'below'}`;
    pinEl.type = 'button';
    pinEl.dataset.location = pin.id;
    pinEl.setAttribute('aria-label',name);
    pinEl.style.left = pin.x + '%';
    pinEl.style.top = pin.y + '%';
    if(isClosed){
      pinEl.classList.add('pin-closed');
      pinEl.title = hoursStr ? `Closed (${hoursStr})` : 'Closed';
      pinEl.setAttribute('aria-label', `${name} — ${tx('closed','閉店中')}${hoursStr ? ` (${hoursStr})` : ''}`);
      // Hours show before you go, and a closed venue costs no travel time.
      action = () => showClosedOverlay(name, hoursStr, () => showMap({goBattle, showCloset, showPhoto, startBattle}), isLocationOpen(pin.id, state.clockMinutes));
    }
    const hoursTag = isClosed ? `<small class="pin-hours">${tx('Closed','閉店')}${hoursStr ? ` · ${hoursStr}` : ''}</small>` : '';
    pinEl.innerHTML = `<span class="pin-teardrop"><svg width="24" height="32" viewBox="0 0 24 32"><path d="M12 0C5.37 0 0 5.37 0 12c0 8.2 12 20 12 20s12-11.8 12-20C24 5.37 18.63 0 12 0z" fill="${isClosed ? '#888' : '#ff1493'}" stroke="#fff" stroke-width="2.5"/><circle cx="12" cy="12" r="4.5" fill="#fff"/></svg></span><span class="pin-label">${name}${hoursTag}</span>`;
    pinEl.onclick = action;
    mapWrap.append(pinEl);
  });
  scroller.append(mapWrap);
  screenLayer().append(scroller);
  renderHud();
}

// Helper: set location background from LOCATION_BACKGROUNDS
function setLocationBg(locationKey){
  const daypart = getDaypartFromClock(state.clockMinutes);
  const bgPath = getLocationBg(locationKey, daypart);
  if(bgPath){
    const sceneBg = document.querySelector('.scene-bg');
    if(sceneBg){
      sceneBg.style.backgroundImage = `url("${bgPath}")`;
    }
  }
}

// Helper: show closed-location overlay
function showClosedOverlay(locationName, hoursStr, onBack, closingSoon=false){
  showMessage(
    tx('Closed', '閉まっている'),
    closingSoon
      ? tx(`${locationName} closes before you'd get there (30 min trip). Hours: ${hoursStr}`, `${locationName}は着く前に閉まる（移動30分）。営業時間: ${hoursStr}`)
      : tx(`${locationName} is closed right now. Hours: ${hoursStr}`, `${locationName}は今閉まっている。営業時間: ${hoursStr}`),
    [{label:tx('Back to Map','マップへ戻る'), className:'primary', onClick:onBack}]
  );
}

// === APARTMENT ===
// Amy's home hub — nested choices, NOT a single action
// Closet, LoveLoop, Date Fit Studio are NOT map pins — they're apartment actions
export function showApartmentMenu({goBattle, showCloset, showPhoto}={}){
  redraw = () => showApartmentMenu(arguments[0]);
  state.screen = 'apartment';
  clearStage();
  setLocationBg('apartment');
  screenLayer().innerHTML = `<div class="center-screen"><section class="panel">
    <h2>${tx('Amy\'s Apartment','エイミーの部屋')}</h2>
    <p class="muted">${tx('Home base. Rest, check your phone, or get ready.','ホームベース。休む、携帯を見る、準備する。')}</p>
    <div id="aptActions" class="menu-grid"></div>
  </section></div>`;
  const g = document.getElementById('aptActions');
  // LoveLoop — dating progression entry point
  g.append(button(tx('Open LoveLoop','LoveLoopを開く'), () => { if(goBattle) goBattle(); }, 'primary'));
  // Closet — in Amy's room, not a map pin
  g.append(button(tx('Open Closet','クローゼットを開く'), showCloset));
  // Date Fit Studio
  g.append(button(tx('Date Fit Studio','デートコーデスタジオ'), showPhoto));
  // Sleep — advance to next day at 8:00 AM, restore stats (v1.34)
  // Day 0 story gate: Sleep is locked until the mandatory 2AM Summoner prologue is won.
  const tomorrowHp = Math.min(state.amyMaxHp, Math.round((state.amyHp||0) + state.amyMaxHp * 0.5));
  g.append(button(isDayZeroSleepLocked() ? tx('Sleep','寝る') : tx(`Sleep · HP ${state.amyHp} → ${tomorrowHp}`,`寝る · HP ${state.amyHp} → ${tomorrowHp}`), () => {
    if(isDayZeroSleepLocked()){
      showMessage(tx('Not Yet','まだ早い'), tx('Amy is too wired to sleep. Something needs to be dealt with first tonight.', 'エイミーは眠るには気が張りすぎている。今夜、まず片付けないといけないことがある。'),
        [{label:tx('Open LoveLoop','LoveLoopを開く'), className:'primary', onClick:() => { if(goBattle) goBattle(); }},
         {label:tx('Back to Map','マップへ戻る'), onClick:() => showMap({goBattle, showCloset, showPhoto})}]);
      return;
    }
    // After The Algorithm is beaten, going to sleep is when The Pattern comes for her.
    if(state.defeated.has('algorithm') && !state.defeated.has('pattern') && worldRoutes.startBattle){
      return worldRoutes.startBattle('pattern');
    }
    // LoveLoop won't let Amy end the day without at least one date (only the LOVELOOP GOLD code skips it)
    import('./loveloop/loveLoopApp.js').then(({sleepGate}) => {
      if(!sleepGate()) return;
      doSleep();
    });
  }, 'primary'));
  function doSleep(){
    const hpBefore = Math.round(state.amyHp || 0);
    // why no date was needed tonight, when it wasn't (post-story is free by design)
    const freeNight = state.defeated.has('pattern') ? tx('Story complete: no date needed. Sleep whenever you like.', 'ストーリー完了：デート不要。好きな時に寝ていい。')
      : state.defeated.has('normal_fake') ? tx('LoveLoop is deleted: no date needed.', 'LoveLoopは削除済み：デート不要。')
      : (state.ll && state.ll.gold) ? tx('LOVELOOP GOLD: no date needed tonight.', 'LOVELOOP GOLD：今夜はデート不要。') : '';
    sleepUntilMorning();
    renderHud();
    const hpNow = Math.round(state.amyHp), hpMax = Math.round(state.amyMaxHp);
    showMessage(tx('Slept','寝た'), tx(`Amy slept through the night. Day ${state.day}, ${formatClockTime()}.\nHP ${hpBefore} → ${hpNow}/${hpMax}. Peace +20.`, `エイミーは一晩寝た。${state.day}日目、${formatClockTime()}。\nHP ${hpBefore} → ${hpNow}/${hpMax}。ピース+20。`) + (freeNight ? '\n' + freeNight : ''),
      [{label:tx('Back to Map','マップへ戻る'), className:'primary', onClick:() => showMap({goBattle, showCloset, showPhoto})}]);
  }
  g.append(button(tx('Back to Map','マップへ戻る'), () => showMap({goBattle, showCloset, showPhoto})));
  renderHud();
}

// === OFFICE ===
// One button: "Do Office Things" → random unhinged corporate BS → 500-1000 SLF → advance time
// Canon event: after 3 battles defeated, next office visit triggers the creepy coworker (Battle 4)
function showOfficeMenu({goBattle, showCloset, showPhoto, startBattle}={}){
  redraw = () => showOfficeMenu(arguments[0]);
  // Office is not available at night
  if(!isLocationOpen('office', state.clockMinutes)){
    showClosedOverlay(tx('Office','オフィス'), formatHours('office'), () => showMap({goBattle, showCloset, showPhoto, startBattle}));
    return;
  }
  state.screen = 'office';
  clearStage();
  setLocationBg('office');

  // === CANON EVENT: Coworker introduction after Battle 3 ===
  if(!state.coworkerEvent) state.coworkerEvent = {};
  const ce = state.coworkerEvent;
  if(ce.unlocked && !ce.triggered){
    // This is the scripted creepy coworker encounter
    ce.triggered = true;
    autosave();
    AudioManager.playSceneMusic('cutscene');
    screenLayer().innerHTML = `<div class="center-screen"><section class="panel">
      <h2>${tx('Office','オフィス')}</h2>
      <p class="muted">${tx('Amy walked into the office expecting another day of corporate absurdity. Instead, she found him waiting by her desk.','エイミーはまた日常の企業の不条理を期待してオフィスに入った。代わりに、彼女のデスクの隣で彼が待っていた。')}</p>
      <div class="menu-grid">
        <button class="btn primary" onclick="this.disabled=true">${tx('A coworker approaches...','同僚が近づいてくる...')}</button>
      </div>
    </section></div>`;
    // After a beat, trigger the pre-battle scene → coworker battle
    setTimeout(() => {
      if(startBattle){
        startBattle('coworker');
      } else {
        showMap({goBattle, showCloset, showPhoto, startBattle});
      }
    }, 3000);
    renderHud();
    return;
  }

  // === NORMAL: Do Office Things (random corporate BS) ===
  screenLayer().innerHTML = `<div class="center-screen"><section class="panel">
    <h2>${tx('Office','オフィス')}</h2>
    <p class="muted">${tx('Amy\'s day job. It pays the bills and funds the wardrobe.','エイミーの日常の仕事。請求書とワードローブの資金になる。')}</p>
    <div id="officeActions" class="menu-grid"></div>
  </section></div>`;
  const g = document.getElementById('officeActions');
  g.append(button(tx('Do Office Things','仕事をする'), () => {
    // Pick a random corporate BS event each click
    const event = OFFICE_EVENTS[Math.floor(Math.random() * OFFICE_EVENTS.length)];
    const reward = event.reward;
    const eventText = tx(event.text.en, event.text.ja);
    state.funds += reward;
    // Office Things = 4 hours (the big half-day action)
    advanceGameMinutes(TIME_COSTS.officeWork);
    renderHud();
    showMessage(tx('Office Things','仕事'),
      tx(`${eventText}\n\n+${reward} Soft Life Funds.\nTime advanced to ${formatClockTime()}.`, `${eventText}\n\n+${reward}ソフトライフファンド。\n時間が${formatClockTime()}に進んだ。`),
      [{label:tx('Back to Map','マップへ戻る'), className:'primary', onClick:() => showMap({goBattle, showCloset, showPhoto, startBattle})}]);
  }, 'primary'));
  g.append(button(tx('Back to Map','マップへ戻る'), () => showMap({goBattle, showCloset, showPhoto, startBattle})));
  renderHud();
}

// === LIBRARY ===
// Hierarchical: Read → book menu, Socialize, Return to Map
function showLibraryMenu({goBattle, showCloset, showPhoto}={}){
  redraw = () => showLibraryMenu(arguments[0]);
  if(!isLocationOpen('library', state.clockMinutes)){
    showClosedOverlay(tx('Library','図書館'), formatHours('library'), () => showMap({goBattle, showCloset, showPhoto}));
    return;
  }
  state.screen = 'library';
  clearStage();
  setLocationBg('library');
  screenLayer().innerHTML = `<div class="center-screen"><section class="panel">
    <h2>${tx('Library','図書館')}</h2>
    <p class="muted">${tx('Quiet. Books. No notifications.','静か。本。通知なし。')}</p>
    <div id="libActions" class="menu-grid"></div>
  </section></div>`;
  const g = document.getElementById('libActions');
  // Read → opens book genre submenu
  g.append(button(tx('Read','読む'), () => showLibraryReadMenu({goBattle, showCloset, showPhoto}), 'primary'));
  // Talk to [location person]
  g.append(button(socializeLabel('library'), () => visitSafeArea('library', () => showLibraryMenu({goBattle, showCloset, showPhoto}), {characterId:'xavier'})));
  g.append(button(tx('Talk to Friends','友達と話す'), () => visitSafeArea('library', () => showLibraryMenu({goBattle, showCloset, showPhoto}), {friendsOnly:true})));
  addBestieBeat(g, 'library', () => showLibraryMenu({goBattle, showCloset, showPhoto}));
  g.append(button(tx('Return to Map','マップへ戻る'), () => showMap({goBattle, showCloset, showPhoto})));
  renderHud();
}

// === LIBRARY READ SUBMENU ===
function showLibraryReadMenu({goBattle, showCloset, showPhoto}={}){
  redraw = () => showLibraryReadMenu(arguments[0]);
  clearStage();
  setLocationBg('library');
  screenLayer().innerHTML = `<div class="center-screen"><section class="panel">
    <h2>${tx('Read','読む')}</h2>
    <p class="muted">${tx('Pick a genre. Books cost time, not funds.','ジャンルを選んで。本は時間を消費し、お金はかからない。')}</p>
    <div id="libReadActions" class="menu-grid"></div>
  </section></div>`;
  const g = document.getElementById('libReadActions');
  LIBRARY_BOOKS.forEach(book => {
    const label = tx(book.label.en, book.label.ja);
    const statDesc = Object.entries(book.stats).filter(([k]) => k !== 'amyHp').map(([k,v]) => `${k} ${v>0?'+':''}${v}`).join(', ');
    g.append(button(label, () => {
      if(book.stats.peace) state.peace = Math.min(100, (state.peace||50) + book.stats.peace);
      if(book.stats.hope) state.hope = (state.hope||50) + book.stats.hope;
      if(book.stats.clarity) state.clarity = Math.min(100, (state.clarity||40) + book.stats.clarity);
      if(book.stats.selfRespect) state.selfRespect = Math.min(100, (state.selfRespect||45) + book.stats.selfRespect);
      // Reading = 2 hours. Quiet time: composure for the next fight, not an HP heal.
      advanceGameMinutes(TIME_COSTS.reading);
      const calm = quietTime();
      showMessage(tx('Reading','読書'), tx(`Amy read a ${label.toLowerCase()} book. (${statDesc})\nTime advanced to ${formatClockTime()}.`, `エイミーは${label}の本を読んだ。(${statDesc})\n時間が${formatClockTime()}に進んだ。`) + '\n' + calm,
        [{label:tx('Back','戻る'), className:'primary', onClick:() => showLibraryReadMenu({goBattle, showCloset, showPhoto})}]);
    }));
  });
  g.append(button(tx('Back to Library','図書館へ戻る'), () => showLibraryMenu({goBattle, showCloset, showPhoto})));
  renderHud();
}

// === BAR ===
// Hierarchical: Order → drink/snack menu, Socialize, Return to Map
function showBarMenu({goBattle, showCloset, showPhoto}={}){
  redraw = () => showBarMenu(arguments[0]);
  state.screen = 'bar';
  clearStage();
  setLocationBg('bar');
  screenLayer().innerHTML = `<div class="center-screen"><section class="panel">
    <h2>${tx('Bar','バー')}</h2>
    <p class="muted">${tx('Drinks with the girls. Or a quiet corner.','女子会で飲む。静かな隅っこも。')}</p>
    <div id="barActions" class="menu-grid"></div>
  </section></div>`;
  const g = document.getElementById('barActions');
  // Order → opens drink/snack submenu
  g.append(button(tx('Order','注文'), () => showBarOrderMenu({goBattle, showCloset, showPhoto}), 'primary'));
  // Talk to [location person]
  g.append(button(tx('Talk to Friends','友達と話す'), () => visitSafeArea('bar', () => showBarMenu({goBattle, showCloset, showPhoto}), {friendsOnly:true})));
  g.append(button(socializeLabel('bar'), () => visitSafeArea('bar', () => showBarMenu({goBattle, showCloset, showPhoto}), {characterId:'james'})));
  g.append(button(tx('Return to Map','マップへ戻る'), () => showMap({goBattle, showCloset, showPhoto})));
  renderHud();
}

// === BAR ORDER SUBMENU ===
function showBarOrderMenu({goBattle, showCloset, showPhoto}={}){
  redraw = () => showBarOrderMenu(arguments[0]);
  clearStage();
  setLocationBg('bar');
  screenLayer().innerHTML = `<div class="center-screen"><section class="panel">
    <h2>${tx('Order','注文')}</h2>
    <p class="muted">${tx('What can I get you?','何にする？')}</p>
    <div id="barOrderActions" class="menu-grid"></div>
  </section></div>`;
  const g = document.getElementById('barOrderActions');
  BAR_MENU.forEach(item => {
    const label = tx(item.label.en, item.label.ja);
    g.append(button(`${label} · ${item.price} SLF · ${item.food ? foodTag(item.price) : drinkTag()}`, () => {
      if(state.funds < item.price){
        showMessage(tx('Not Enough Funds','資金不足'), tx('Amy can\'t afford that right now.','今はそれを買う余裕がない。'),
          [{label:tx('Back','戻る'), className:'primary', onClick:() => showBarOrderMenu({goBattle, showCloset, showPhoto})}]);
        return;
      }
      state.funds -= item.price;
      // Use per-item time cost (snacks/drinks are short, not 2 hours)
      advanceGameMinutes(item.timeCostMinutes || 30);
      const fed = item.food ? eat(item.price) : sip();
      renderHud();
      showMessage(tx('Ordered','注文'), orderedText(label, item.price, fed),
        [{label:tx('Back','戻る'), className:'primary', onClick:() => showBarOrderMenu({goBattle, showCloset, showPhoto})}]);
    }));
  });
  g.append(button(tx('Back to Bar','バーへ戻る'), () => showBarMenu({goBattle, showCloset, showPhoto})));
  renderHud();
}

// === BEACH ===
// Main map location with nested Beachside Cafe sublocation
// === PARK ===
function showParkMenu({goBattle, showCloset, showPhoto}={}){
  redraw = () => showParkMenu(arguments[0]);
  state.screen = 'park';
  clearStage();
  setLocationBg('park');
  screenLayer().innerHTML = `<div class="center-screen"><section class="panel">
    <h2>${tx('Park','公園')}</h2>
    <p class="muted">${tx('Quiet paths, green grass, and fresh air.','静かな道、緑の芝生、新鮮な空気。')}</p>
    <div id="parkActions" class="menu-grid"></div>
  </section></div>`;
  const g = document.getElementById('parkActions');
  // Take a Walk
  g.append(button(tx('Take a Walk','散歩する'), () => {
    state.peace = Math.min(100, (state.peace||50) + 10);
    advanceGameMinutes(TIME_COSTS.relax);
    const calm = quietTime();
    renderHud();
    showMessage(tx('Walking','散歩'), tx('Amy took a peaceful walk through the park. Peace +10.','エイミーは公園を穏やかに散歩した。ピース+10。') + '\n' + calm,
      [{label:tx('Back','戻る'), className:'primary', onClick:() => showParkMenu({goBattle, showCloset, showPhoto})}]);
  }, 'primary'));
  // Relax in Park
  g.append(button(tx('Relax in Park','公園でリラックス'), () => {
    state.peace = Math.min(100, (state.peace||50) + 15);
    advanceGameMinutes(TIME_COSTS.relax);
    const calm = quietTime();
    renderHud();
    showMessage(tx('Relaxing','リラックス'), tx('Amy sat on a bench and watched the clouds. Peace +15.','エイミーはベンチに座って雲を眺めた。ピース+15。') + '\n' + calm,
      [{label:tx('Back','戻る'), className:'primary', onClick:() => showParkMenu({goBattle, showCloset, showPhoto})}]);
  }));
  // Talk to Friends (Min, Mia)
  g.append(button(tx('Talk to Friends','友達と話す'), () => visitSafeArea('park', () => showParkMenu({goBattle, showCloset, showPhoto}), {friendsOnly:true})));
  addBestieBeat(g, 'park', () => showParkMenu({goBattle, showCloset, showPhoto}));
  // Andrew / Cute Stranger encounter
  const stage = state.andrewEncounterStage || 0;
  const andrewLabel = state.andrewNameKnown ? tx('Talk to Andrew','アンドリューと話す')
    : stage >= 1 ? tx('Say hi to the guy from the park','公園で会った彼に声をかける')
    : tx('Notice the Handsome Park Stranger','公園のイケメンに気づく');
  if(parkVisit?.andrewAvailable && !parkVisit.completed) g.append(button(andrewLabel, () => visitAndrewEncounter(() => showParkMenu({goBattle, showCloset, showPhoto}))));
  // Back to Map
  g.append(button(tx('Return to Map','マップへ戻る'), () => showMap({goBattle, showCloset, showPhoto})));
  renderHud();
}

// Andrew encounter: staged progression (??? → name exchange → Andrew)
function visitAndrewEncounter(onReturn){
  clearStage();
  setLocationBg('park');
  const stage = state.andrewEncounterStage || 0;
  const nextStage = stage + 1;
  // Pick conversation based on the NEXT stage (what's about to happen)
  const lines = pickAndrewConversation(nextStage);
  if(lines){
    playScene(lines, {normalNpc:true, skippable:true,onComplete:()=>{
      state.andrewEncounterStage = nextStage;
      if(parkVisit) parkVisit.completed = true;
      autosave();
      // Andrew is a green flag: once Amy knows him and has beaten The Pattern, he may ask her
      // out in conversation. Only her yes starts their date (js/scenes/dateAsk.js).
      if(canAskOut('andrew')) return askOut('andrew', onReturn);
      onReturn?.();
    }});
  } else {
    showMessage(
      tx('Park','公園'),
      tx('Nobody here right now.', '今は誰もいない。'),
      [{label:tx('Back to Park','公園へ戻る'), className:'primary', onClick:onReturn}]
    );
  }
  renderHud();
}

function showBeachMenu({goBattle, showCloset, showPhoto}={}){
  redraw = () => showBeachMenu(arguments[0]);
  state.screen = 'beach';
  clearStage();
  setLocationBg('beach');
  screenLayer().innerHTML = `<div class="center-screen"><section class="panel">
    <h2>${tx('Beach','海辺')}</h2>
    <p class="muted">${tx('Sun, sand, and zero red flags.','太陽、砂、地雷ゼロ。')}</p>
    <div id="beachActions" class="menu-grid"></div>
  </section></div>`;
  const g = document.getElementById('beachActions');
  // Beach activity
  g.append(button(tx('Relax on the Beach','海辺でリラックス'), () => {
    state.peace = Math.min(100, (state.peace||50) + 15);
    // Relax = 1 hour
    advanceGameMinutes(TIME_COSTS.relax);
    const calm = quietTime();
    renderHud();
    showMessage(tx('Relaxing','リラックス'), tx('Amy walked the shoreline and soaked up the sun. Peace +15.','エイミーは波打ち際を歩いて日差しを浴びた。ピース+15。') + '\n' + calm,
      [{label:tx('Back','戻る'), className:'primary', onClick:() => showBeachMenu({goBattle, showCloset, showPhoto})}]);
  }, 'primary'));
  // Talk to [location person]
  g.append(button(socializeLabel('beach'), () => visitSafeArea('beach', () => showBeachMenu({goBattle, showCloset, showPhoto}))));
  addBestieBeat(g, 'beach', () => showBeachMenu({goBattle, showCloset, showPhoto}));
  // Beachside Cafe — nested sublocation
  const cafeOpen = isLocationOpen('beachsideCafe', state.clockMinutes);
  g.append(button(tx('Visit Beachside Cafe','海辺のカフェに行く'), () => {
    if(!cafeOpen){
      showClosedOverlay(tx('Beachside Cafe','海辺のカフェ'), formatHours('beachsideCafe'), () => showBeachMenu({goBattle, showCloset, showPhoto}));
      return;
    }
    showBeachsideCafeMenu({goBattle, showCloset, showPhoto});
  }, cafeOpen ? '' : ''));
  g.append(button(tx('Return to Map','マップへ戻る'), () => showMap({goBattle, showCloset, showPhoto})));
  renderHud();
}

// === BEACHSIDE CAFE (sublocation of Beach) ===
// Hierarchical: Order Drink → drink menu, Order Food → food menu, etc.
function showBeachsideCafeMenu({goBattle, showCloset, showPhoto}={}){
  redraw = () => showBeachsideCafeMenu(arguments[0]);
  state.screen = 'beachsideCafe';
  clearStage();
  setLocationBg('beachsideCafe');
  screenLayer().innerHTML = `<div class="center-screen"><section class="panel">
    <h2>${tx('Beachside Cafe','海辺のカフェ')}</h2>
    <p class="muted">${tx('Coffee, ocean view, good company.','コーヒー、海の景色、良い仲間。')}</p>
    <div id="cafeActions" class="menu-grid"></div>
  </section></div>`;
  const g = document.getElementById('cafeActions');
  // Order Drink → opens drink submenu
  g.append(button(tx('Order Drink','ドリンクを注文'), () => showCafeDrinkMenu({goBattle, showCloset, showPhoto}), 'primary'));
  // Order Food → opens food submenu
  g.append(button(tx('Order Food','フードを注文'), () => showCafeFoodMenu({goBattle, showCloset, showPhoto}), 'primary'));
  // Open Laptop
  g.append(button(tx('Open Laptop','ノートパソコンを開く'), () => {
    state.peace = Math.min(100, (state.peace||50) + 5);
    state.clarity = Math.min(100, (state.clarity||40) + 8);
    // Laptop = 2 hours (meaningful sit-down work)
    advanceGameMinutes(TIME_COSTS.laptop);
    renderHud();
    showMessage(tx('Laptop Time','パソコン時間'), tx(`Amy opened her laptop and caught up on things. Peace +5, Clarity +8.\nTime advanced to ${formatClockTime()}.`, `エイミーはノートパソコンを開いて色々確認した。ピース+5、クラリティ+8。\n時間が${formatClockTime()}に進んだ。`),
      [{label:tx('Back','戻る'), className:'primary', onClick:() => showBeachsideCafeMenu({goBattle, showCloset, showPhoto})}]);
  }));
  // Relax by the Window
  g.append(button(tx('Relax by the Window','窓際でリラックス'), () => {
    state.peace = Math.min(100, (state.peace||50) + 20);
    // Relax = 1 hour
    advanceGameMinutes(TIME_COSTS.relax);
    const calm = quietTime();
    renderHud();
    showMessage(tx('Relaxing','リラックス'), tx('Amy watched the waves through the window. Peace +20.','エイミーは窓から波を眺めた。ピース+20。') + '\n' + calm,
      [{label:tx('Back','戻る'), className:'primary', onClick:() => showBeachsideCafeMenu({goBattle, showCloset, showPhoto})}]);
  }));
  // Talk to [location person] (context-sensitive: Mia/Chloe, Sabrina, Christy)
  g.append(button(tx('Talk to Friends','友達と話す'), () => visitSafeArea('cafe', () => showBeachsideCafeMenu({goBattle, showCloset, showPhoto}), {friendsOnly:true})));
  g.append(button(socializeLabel('beachsideCafe'), () => visitSafeArea('beachsideCafe', () => showBeachsideCafeMenu({goBattle, showCloset, showPhoto}))));
  // Eli, the barista (his conversation and portraits existed but nothing led to him)
  // Return to parent location (Beach), NOT directly to map
  g.append(button(tx('Back to Beach','海辺へ戻る'), () => showBeachMenu({goBattle, showCloset, showPhoto})));
  renderHud();
}

// What an order tells the player (Amber, Dec 14): the price of what she just bought, what it did, and the time.
// It used to print her remaining balance ("Soft Life Funds: 1380"), which read as the price of the drink.
function orderedText(label, price, effect){
  return tx(`Amy ordered ${label} for ${price} SLF.`, `エイミーは${label}を${price} SLFで注文した。`) + (effect ? '\n' + effect : '') +
    '\n' + tx(`It’s now ${formatClockTime()}.`, `現在${formatClockTime()}。`);
}

// === CAFE DRINK SUBMENU ===
function showCafeDrinkMenu({goBattle, showCloset, showPhoto}={}){
  redraw = () => showCafeDrinkMenu(arguments[0]);
  clearStage();
  setLocationBg('beachsideCafe');
  screenLayer().innerHTML = `<div class="center-screen"><section class="panel">
    <h2>${tx('Order Drink','ドリンクを注文')}</h2>
    <p class="muted">${tx('What would Amy like to drink?','エイミーは何を飲みたい？')}</p>
    <div id="cafeDrinkActions" class="menu-grid"></div>
  </section></div>`;
  const g = document.getElementById('cafeDrinkActions');
  CAFE_DRINKS.forEach(item => {
    const label = tx(item.label.en, item.label.ja);
    g.append(button(`${label} · ${item.price} SLF · ${drinkTag()}`, () => {
      if(state.funds < item.price){
        showMessage(tx('Not Enough Funds','資金不足'), tx('Amy can\'t afford that right now.','今はそれを買う余裕がない。'),
          [{label:tx('Back','戻る'), className:'primary', onClick:() => showCafeDrinkMenu({goBattle, showCloset, showPhoto})}]);
        return;
      }
      state.funds -= item.price;
      // Use per-item time cost (drinks are quick, not 2 hours)
      advanceGameMinutes(item.timeCostMinutes || 20);
      const sipped = sip();
      renderHud();
      showMessage(tx('Ordered','注文'), orderedText(label, item.price, sipped),
        [{label:tx('Back','戻る'), className:'primary', onClick:() => showCafeDrinkMenu({goBattle, showCloset, showPhoto})}]);
    }));
  });
  g.append(button(tx('Back to Cafe','カフェへ戻る'), () => showBeachsideCafeMenu({goBattle, showCloset, showPhoto})));
  renderHud();
}

// === CAFE FOOD SUBMENU ===
function showCafeFoodMenu({goBattle, showCloset, showPhoto}={}){
  redraw = () => showCafeFoodMenu(arguments[0]);
  clearStage();
  setLocationBg('beachsideCafe');
  screenLayer().innerHTML = `<div class="center-screen"><section class="panel">
    <h2>${tx('Order Food','フードを注文')}</h2>
    <p class="muted">${tx('What would Amy like to eat?','エイミーは何を食べたい？')}</p>
    <div id="cafeFoodActions" class="menu-grid"></div>
  </section></div>`;
  const g = document.getElementById('cafeFoodActions');
  CAFE_FOOD.forEach(item => {
    const label = tx(item.label.en, item.label.ja);
    g.append(button(`${label} · ${item.price} SLF · ${foodTag(item.price)}`, () => {
      if(state.funds < item.price){
        showMessage(tx('Not Enough Funds','資金不足'), tx('Amy can\'t afford that right now.','今はそれを買う余裕がない。'),
          [{label:tx('Back','戻る'), className:'primary', onClick:() => showCafeFoodMenu({goBattle, showCloset, showPhoto})}]);
        return;
      }
      state.funds -= item.price;
      // Use per-item time cost (snacks are quick, not 2 hours)
      advanceGameMinutes(item.timeCostMinutes || 30);
      const fed = eat(item.price);
      renderHud();
      showMessage(tx('Ordered','注文'), orderedText(label, item.price, fed),
        [{label:tx('Back','戻る'), className:'primary', onClick:() => showCafeFoodMenu({goBattle, showCloset, showPhoto})}]);
    }));
  });
  g.append(button(tx('Back to Cafe','カフェへ戻る'), () => showBeachsideCafeMenu({goBattle, showCloset, showPhoto})));
  renderHud();
}

// === MALL ===
// Hierarchical: Shop / Closet, Visit Spa, Return to Map
export function showMallMenu({goBattle, showCloset, showPhoto, showBoutique}={}){
  redraw = () => showMallMenu(arguments[0]);
  if(!isLocationOpen('mall', state.clockMinutes)){
    showClosedOverlay(tx('Mall','モール'), formatHours('mall'), () => showMap({goBattle, showCloset, showPhoto}));
    return;
  }
  state.screen = 'mall';
  clearStage();
  setLocationBg('mall');
  screenLayer().innerHTML = `<div class="center-screen"><section class="panel">
    <h2>${tx('Mall','モール')}</h2>
    <p class="muted">${tx('Shopping, spa, food court, and people-watching.','ショッピング、スパ、フードコート、人間観察。')}</p>
    <div id="mallActions" class="menu-grid"></div>
  </section></div>`;
  const g = document.getElementById('mallActions');
  // Shop / Boutique — opens the Boutique store (NOT Amy's Closet)
  g.append(button(tx('Heart & Hem Boutique','Heart & Hem ブティック'), showBoutique || worldRoutes.showBoutique || openBoutique, 'primary'));
  // Crown & Coil — hair salon (Dec 15). Hair is chosen here, not at Heart & Hem. Shares the mall's hours.
  g.append(button(tx('Crown & Coil Hair Salon','Crown & Coil ヘアサロン'), () => {
    configureSalon({backToMall: () => showMallMenu({goBattle, showCloset, showPhoto, showBoutique})});
    redraw = null;   // the salon redraws itself on a language switch (main.js)
    showSalon();
  }));
  // Visit Spa — nested sublocation
  const spaOpen = isLocationOpen('spa', state.clockMinutes);
  g.append(button(tx('Visit Spa','スパに行く'), () => {
    if(!spaOpen){
      showClosedOverlay(tx('Spa','スパ'), formatHours('spa'), () => showMallMenu({goBattle, showCloset, showPhoto}));
      return;
    }
    showSpaMenu({goBattle, showCloset, showPhoto});
  }));
  // Sabrina, who runs the boutique floor
  // Food Court
  g.append(button(tx('Food Court','フードコート'), () => showRestaurantMenu({foodCourt:true,onReturn:() => showMallMenu({goBattle, showCloset, showPhoto,showBoutique})})));
  // Return to Map
  g.append(button(tx('Return to Map','マップへ戻る'), () => showMap({goBattle, showCloset, showPhoto})));
  renderHud();
}

// === SPA (sublocation of Mall) ===
// Hierarchical: Book Treatment → treatment menu, Back to Mall
function showSpaMenu({goBattle, showCloset, showPhoto}={}){
  redraw = () => showSpaMenu(arguments[0]);
  if(!isLocationOpen('spa', state.clockMinutes)){
    showClosedOverlay(tx('Spa','スパ'), formatHours('spa'), () => showMallMenu({goBattle, showCloset, showPhoto}));
    return;
  }
  state.screen = 'spa';
  clearStage();
  setLocationBg('spa');
  screenLayer().innerHTML = `<div class="center-screen"><section class="panel">
    <h2>${tx('Spa','スパ')}</h2>
    <p class="muted">${tx('Self-care is not selfish.','セルフケアは利己的じゃない。')}</p>
    <div id="spaActions" class="menu-grid"></div>
  </section></div>`;
  const g = document.getElementById('spaActions');
  // Book Treatment → opens treatment submenu
  g.append(button(tx('Book Treatment','トリートメントを予約'), () => showSpaTreatmentMenu({goBattle, showCloset, showPhoto}), 'primary'));
  // Eli works the spa (his approved art is the spa uniform)
  g.append(button(tx('Talk to Eli','エリと話す'), () => visitSafeArea('spa', () => showSpaMenu({goBattle, showCloset, showPhoto}), {characterId:'eli'})));
  // Back to Mall
  g.append(button(tx('Back to Mall','モールへ戻る'), () => showMallMenu({goBattle, showCloset, showPhoto})));
  renderHud();
}

// === SPA TREATMENT SUBMENU ===
function showSpaTreatmentMenu({goBattle, showCloset, showPhoto}={}){
  redraw = () => showSpaTreatmentMenu(arguments[0]);
  clearStage();
  setLocationBg('spa');
  screenLayer().innerHTML = `<div class="center-screen"><section class="panel">
    <h2>${tx('Book Treatment','トリートメントを予約')}</h2>
    <p class="muted">${tx('Treat yourself. You earned it.','自分を労わって。頑張ったんだから。')}</p>
    <div id="spaTreatmentActions" class="menu-grid"></div>
  </section></div>`;
  const g = document.getElementById('spaTreatmentActions');
  // Every treatment says what it costs, how long it takes and what it does BEFORE you pay,
  // and the result shows the actual change. (Stamina isn't used by anything, so it isn't sold.)
  const fx = pkg => {
    const e = pkg.effects, out = [];
    if(e.fullRestore) out.push(tx('HP to full','HP全回復'), tx('Peace to 100','ピース100'));
    if(e.amyHp) out.push(tx(`HP +${e.amyHp}`,`HP +${e.amyHp}`));
    if(e.peace) out.push(tx(`Peace +${e.peace}`,`ピース +${e.peace}`));
    if(e.delusion) out.push(tx(`Delusion ${e.delusion}`,`妄想 ${e.delusion}`));
    if(e.selfRespect) out.push(tx(`Self-Respect +${e.selfRespect}`,`自尊心 +${e.selfRespect}`));
    return out.join(' · ');
  };
  // 'nothing': the treatment would change nothing at all; 'partial': the HP part would be wasted
  const waste = pkg => {
    const e = pkg.effects, full = state.amyHp >= state.amyMaxHp;
    if((e.amyHp || e.fullRestore) && full && !e.peace && !e.selfRespect && !e.delusion && !(e.fullRestore && (state.peace||0) < 100)) return 'nothing';
    if(e.amyHp && full) return 'partial';
    return '';
  };
  const short = pkg => Math.max(0, pkg.price - (state.funds||0));
  SPA_PACKAGES.forEach(pkg => {
    const label = tx(pkg.label.en, pkg.label.ja);
    const w = waste(pkg), need = short(pkg);
    const note = need ? tx(`${need} more SLF needed`,`あと${need} SLF必要`)
      : w === 'nothing' ? tx('Amy is already at full HP: this would only be for fun.','エイミーはHP満タン。受けても気分転換だけ。')
      : w === 'partial' ? tx('Already at full HP: the HP part would be wasted.','HPは満タン。HP回復分はムダになる。') : '';
    const b = button(label, () => buy(pkg, label));
    b.innerHTML = `${label}<small class="btn-sub">${pkg.price} · ${tx('2 hr','2時間')} · ${fx(pkg)}${note ? ` · <b>${note}</b>` : ''}</small>`;
    if(need || w === 'nothing') b.classList.add('dim');
    if(need) b.setAttribute('aria-disabled', 'true');
    g.append(b);
  });
  function buy(pkg, label, forFun = false){
      const back = () => showSpaTreatmentMenu({goBattle, showCloset, showPhoto});
      const need = short(pkg);
      if(need){
        showMessage(tx('Not Enough Funds','資金不足'), tx(`${label} costs ${pkg.price}. Amy has ${state.funds}: ${need} more Soft Life Funds needed.`,`${label}は${pkg.price}。手持ちは${state.funds}：あと${need}ソフトライフファンド必要。`),
          [{label:tx('Back','戻る'), className:'primary', onClick:back}]);
        return;
      }
      // Never charge for nothing without asking: at full HP it's an explicit "just for fun" choice
      if(waste(pkg) === 'nothing' && !forFun){
        showMessage(tx('Already at full HP','HPはもう満タン'), tx(`Amy's at ${Math.round(state.amyHp)}/${Math.round(state.amyMaxHp)} HP, so the ${label} won't heal anything. Book it anyway, just for fun? (${pkg.price} Soft Life Funds, 2 hours)`,`エイミーはHP${Math.round(state.amyHp)}/${Math.round(state.amyMaxHp)}。${label}で回復するものはない。それでも気分転換で予約する？（${pkg.price}ソフトライフファンド・2時間）`),
          [{label:tx('Book it for fun','気分転換で予約'), onClick:() => buy(pkg, label, true)}, {label:tx('Never mind','やめておく'), className:'primary', onClick:back}]);
        return;
      }
      const before = {hp: Math.round(state.amyHp), peace: Math.round(state.peace||0), delusion: Math.round(state.delusion||0), sr: Math.round(state.selfRespect||0)};
      state.funds -= pkg.price;
      if(pkg.effects.fullRestore){ state.amyHp = state.amyMaxHp; state.peace = 100; state.stamina = 100; }
      if(pkg.effects.peace) state.peace = Math.min(100, (state.peace||50) + pkg.effects.peace);
      if(pkg.effects.delusion) state.delusion = Math.max(0, (state.delusion||0) + pkg.effects.delusion);
      if(pkg.effects.amyHp) state.amyHp = Math.min(state.amyMaxHp, state.amyHp + pkg.effects.amyHp);
      if(pkg.effects.stamina) state.stamina = Math.min(100, (state.stamina||50) + pkg.effects.stamina);
      if(pkg.effects.selfRespect) state.selfRespect = Math.min(100, (state.selfRespect||45) + pkg.effects.selfRespect);
      advanceGameMinutes(TIME_COSTS.spa);   // 2 hours
      autosave(); renderHud();
      const lines = [];
      if(Math.round(state.amyHp) !== before.hp) lines.push(`HP ${before.hp} → ${Math.round(state.amyHp)}/${Math.round(state.amyMaxHp)}`);
      if(Math.round(state.peace) !== before.peace) lines.push(tx(`Peace ${before.peace} → ${Math.round(state.peace)}`,`ピース ${before.peace} → ${Math.round(state.peace)}`));
      if(Math.round(state.delusion) !== before.delusion) lines.push(tx(`Delusion ${before.delusion} → ${Math.round(state.delusion)}`,`妄想 ${before.delusion} → ${Math.round(state.delusion)}`));
      if(Math.round(state.selfRespect) !== before.sr) lines.push(tx(`Self-Respect ${before.sr} → ${Math.round(state.selfRespect)}`,`自尊心 ${before.sr} → ${Math.round(state.selfRespect)}`));
      if(!lines.length) lines.push(tx('Nothing changed — Amy was already at her best. Relaxing, though.','変化なし。エイミーはもう絶好調だった。リラックスはできた。'));
      showMessage(tx('Spa Treatment','スパトリートメント'), tx(`Amy enjoyed the ${label}.`,`エイミーは${label}を楽しんだ。`) + '\n' + lines.join('\n') + '\n' + tx(`−${pkg.price} Soft Life Funds (${state.funds} left) · Now ${formatClockTime()}.`,`ソフトライフファンド −${pkg.price}（残り${state.funds}）・現在${formatClockTime()}。`),
        [{label:tx('Back','戻る'), className:'primary', onClick:() => showSpaTreatmentMenu({goBattle, showCloset, showPhoto})}]);
  }
  g.append(button(tx('Back to Spa','スパへ戻る'), () => showSpaMenu({goBattle, showCloset, showPhoto})));
  renderHud();
}

// Restaurant and Food Court remain optional activity menus, not forced encounters.
export function showRestaurantMenu({foodCourt=false,onReturn=()=>showMap()}={}){
  redraw = () => showRestaurantMenu({foodCourt,onReturn});
  if(!isLocationOpen('restaurant',state.clockMinutes)){
    showClosedOverlay(tx('Restaurant','レストラン'),formatHours('restaurant'),onReturn);return;
  }
  state.screen='restaurant'; clearStage(); setLocationBg(foodCourt?'foodCourt':'restaurant');
  const back=()=>showRestaurantMenu({foodCourt,onReturn});
  screenLayer().innerHTML=`<div class="center-screen"><section class="panel"><h2>${foodCourt?tx('Food Court','フードコート'):tx('Restaurant','レストラン')}</h2><p>${tx('Good food. A little breathing room.','おいしいごはん。ひと息つける場所。')}</p><div id="restaurantActions" class="menu-grid"></div></section></div>`;
  const g=document.getElementById('restaurantActions');
  g.append(button(tx('Order Food','料理を注文'),()=>{
    clearStage();setLocationBg('restaurant');
    screenLayer().innerHTML=`<div class="center-screen"><section class="panel"><h2>${tx('Order Food','料理を注文')}</h2><div id="mealActions" class="menu-grid"></div></section></div>`;
    const menu=document.getElementById('mealActions');
    RESTAURANT_MENU.forEach(item=>menu.append(button(`${tx(item.label.en,item.label.ja)} · ${item.price} SLF · ${foodTag(item.price)}`,()=>{
      if(state.funds<item.price){showMessage(tx('Not Enough Funds','資金不足'),tx('Choose something within your budget.','予算に合うものを選ぼう。'),[{label:tx('Back','戻る'),onClick:back}]);return;}
      state.funds-=item.price;advanceGameMinutes(item.timeCostMinutes);
      const fed=eat(item.price);renderHud();
      showMessage(tx('Ordered','注文しました'),tx(`Amy ordered ${item.label.en}.`,`エイミーは${item.label.ja}を注文した。`)+'\n'+fed,[{label:tx('Back','戻る'),onClick:back}]);
    })));
    menu.append(button(tx('Back','戻る'),back));renderHud();
  },'primary'));
  if(!foodCourt) g.append(button(tx('Talk to Val','ヴァルと話す'),()=>visitSafeArea('restaurant',back,{characterId:'val'})));   // Val works the Restaurant only
  g.append(button(tx('Talk to Friends','友達と話す'),()=>visitSafeArea('restaurant',back,{friendsOnly:true})));
  g.append(button(foodCourt?tx('Back to Mall','モールへ戻る'):tx('Return to Map','マップへ戻る'),onReturn));renderHud();
}

export function setActions(actions){
  const box = document.getElementById('battleButtons');
  if(!box) return;
  box.innerHTML = '';
  actions.forEach(a => {
    const el = button(a.label, a.onClick, a.className||'');
    if(a.sub){ const sm = document.createElement('small'); sm.className = 'btn-sub'; sm.textContent = a.sub; el.append(sm); el.setAttribute('aria-label', `${a.label}. ${a.sub}`); }   // what it costs / does, before committing
    if(a.disabled){ el.disabled = true; el.classList.add('disabled'); }
    box.append(el);
  });
}

export function showMessage(title, body, actions=[]){
  redraw = null;   // a message is one-off text; don't rebuild the screen under it
  clearStage();
  screenLayer().innerHTML = `<div class="center-screen"><section class="panel"><h2>${title}</h2><p class="msg-body">${body}</p><div id="messageActions" class="choice-grid"></div></section></div>`;
  const g = document.getElementById('messageActions');
  actions.forEach(a => g.append(button(a.label, a.onClick, a.className||'')));
  renderHud();
}
