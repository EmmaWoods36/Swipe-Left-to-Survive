import {state} from '../state.js';
import {tx} from '../localization.js';
import {SAFE_AREAS,FRIEND_CONVERSATIONS,NPC_CONVERSATIONS,GREEN_FLAG_NPC_CONVERSATIONS} from '../../data/conversationBank.js';
import {KNOWN_NPC_CONVERSATIONS} from '../../data/knownNpcConversations.js';
import {playScene} from '../dialogueEngine.js';
import {showMessage,clearStage,renderHud} from '../screens.js';
import {AudioManager} from '../audioManager.js';
import {getDaypartFromClock,getLocationBg} from '../../data/locations.js';
import {canAskOut,askOut} from './dateAsk.js';
import {hangOut} from '../prep.js';

// A named action must always target that person. Random selection is confined
// to the area's friend pool and never changes a named NPC action's identity.
export function visitSafeArea(areaId,onReturn,{characterId=null,friendsOnly=false,place=null}={}){
  const area=SAFE_AREAS[areaId];
  if(!area){onReturn?.();return;}
  // place: where Amy actually is (Val works the Restaurant and the Food Court; the backdrop follows Amy)
  const locationKey=place||(areaId==='cafe'?'beachsideCafe':areaId);
  const allowed=[...(area.friends||[]),area.npc,area.greenFlagNpc].filter(Boolean);
  let id=characterId;
  if(id && !allowed.includes(id)){onReturn?.();return;}
  if(!id && !friendsOnly) id=area.greenFlagNpc||area.npc;
  if(!id && area.friends?.length) id=area.friends[Math.floor(Math.random()*area.friends.length)];
  const encounterKey=`${id}EncounterStage`;
  const nextEncounter=(state[encounterKey]||0)+1;
  const lines=pickVisitConversation(id,nextEncounter,!!area.friends?.includes(id),{place:locationKey,minutes:state.clockMinutes});
  clearStage();
  state.screen=locationKey;
  const bg=getLocationBg(locationKey,getDaypartFromClock(state.clockMinutes));
  if(bg) document.getElementById('sceneBg').style.backgroundImage=`url("${bg}")`;
  AudioManager.playSceneMusic(area.musicTrack||area.bg);
  if(!lines){
    showMessage(tx(area.name.en,area.name.ja),tx('Nobody here right now.','今は誰もいない。'),[
      {label:tx('Back','戻る'),onClick:onReturn}]);return;
  }
  playScene(lines,{normalNpc:true,skippable:true,onComplete:()=>{
    state[encounterKey]=nextEncounter;
    if(['james','xavier','christy'].includes(id)) state[`${id}NameKnown`]=true;
    // A hangout ends as a hangout. Friends: Group Chat + one thing set up for the next fight (once a day)
    const wrapUp=()=>{
      if(area.friends?.includes(id)){
        const line=hangOut(id);
        if(line){ renderHud(); return showMessage(tx('Friend time','友達との時間'),line,[{label:tx('Back','戻る'),className:'primary',onClick:onReturn}]); }
      }
      onReturn?.();
    };
    // After The Pattern: green flags (and unlocked bestie routes) may ask Amy out, in conversation.
    // Only a yes starts anything; no keeps everything as it was. See js/scenes/dateAsk.js.
    if(canAskOut(id)) return askOut(id,wrapUp);
    wrapUp();
  }});
  renderHud();
}
// Casual visits draw from every exchange that fits the person and how well Amy knows them, and never play the
// same exchange twice in a row when another one qualifies (Shun's UAT). Known regulars (James, Xavier, Christy):
// the first exchange is how they meet and plays once; after that, the "back again" exchanges, plus warmer ones
// that only make sense later (James saving her seat "three times, actually") from the third visit.
// Two older lines are left out on purpose: Xavier's "you're the girl from the library?" (it would play IN the
// library) and Christy's "I tried the tea you recommended" (she recommended the tea to Amy, not the other way).
const LATER = {james: 3};
// Where and when an exchange makes sense (UAT Dec 13: Mia said she'd "just pulled a fresh batch from the oven" in
// the Park at 2 AM). Keyed by the exchange's opening line; exchanges with no rule fit anywhere, any time. When nothing
// fits, a short neutral exchange plays instead (FALLBACK_VISIT). Who can appear where is unchanged (SAFE_AREAS).
const FOOD_PLACES = ['cafe', 'beachsideCafe', 'restaurant'];
const VISIT_CONTEXT = {
  'Amy! Perfect timing. I just pulled a fresh batch from the oven. Sit, sit!': {places: FOOD_PLACES, hours: [7, 21]},
  'So... I heard about the last one.': {places: FOOD_PLACES},   // "have another plate", "pass the butter"
};
const hourOf = m => Math.floor(((m || 0) % 1440) / 60);
function fitsContext(conv, {place, minutes} = {}){
  const rule = VISIT_CONTEXT[conv?.[0]?.text?.en]; if(!rule) return true;
  if(rule.places && place && !rule.places.includes(place)) return false;
  if(rule.hours && minutes != null){ const h = hourOf(minutes); if(h < rule.hours[0] || h >= rule.hours[1]) return false; }
  return true;
}
const L2 = (who, en, ja) => ({character: who, speaker: {en: who === 'amy' ? 'Amy' : who[0].toUpperCase() + who.slice(1), ja: {amy: 'エイミー', mia: 'ミア'}[who] || who}, text: {en, ja}});
const FALLBACK_VISIT = {
  mia: {
    late: [L2('mia', 'Amy? It’s the middle of the night. Are you okay?', 'エイミー？こんな真夜中に。大丈夫？'),
      L2('amy', 'My brain wouldn’t shut off, so I went for a walk.', '頭が止まらなくて、散歩に出てきたの。'),
      L2('mia', 'Same, honestly. One lap together, then we both go home and sleep. Deal?', '正直、私も。一緒に一周したら、二人とも帰って寝る。いい？'),
      L2('amy', 'Deal.', 'いいよ。')],
    day: [L2('mia', 'Amy! Out for some air too?', 'エイミー！あなたも気分転換？'),
      L2('amy', 'I needed a minute away from my phone.', 'ちょっとスマホから離れたくて。'),
      L2('mia', 'Good. Sit with me. No dating talk unless you want it.', 'いいね。座って。話したくないなら恋愛の話はなし。')]
  }
};
export function pickVisitConversation(id, encounter, isFriend, ctx = {}){
  let pool;
  const known = KNOWN_NPC_CONVERSATIONS[id];
  if(known?.length){
    if(encounter <= 1) return known[0];
    pool = known.slice(1);
    if(LATER[id] && encounter >= LATER[id]) pool = pool.concat(GREEN_FLAG_NPC_CONVERSATIONS[id] || []);
  } else pool = (isFriend ? FRIEND_CONVERSATIONS[id] : NPC_CONVERSATIONS[id]) || [];
  const fitting = pool.filter(c => fitsContext(c, ctx));
  if(pool.length && !fitting.length && FALLBACK_VISIT[id]){ const h = hourOf(ctx.minutes); return FALLBACK_VISIT[id][(h >= 22 || h < 6) ? 'late' : 'day']; }
  pool = fitting;
  if(!pool.length) return null;
  const keyOf = c => (c[0]?.text?.en || '') + '|' + c.length;
  const last = (state.lastConversation || {})[id];
  const fresh = pool.filter(c => keyOf(c) !== last), pick = (fresh.length ? fresh : pool)[Math.floor(Math.random() * (fresh.length || pool.length))];
  (state.lastConversation ||= {})[id] = keyOf(pick);
  return pick;
}
export function getSafeAreaLocations(){return Object.entries(SAFE_AREAS).map(([id,area])=>({id,name:area.name,bg:area.bg}));}
