import {state} from '../state.js';
import {tx} from '../localization.js';
import {SAFE_AREAS,pickFriendConversation,pickNpcConversation} from '../../data/conversationBank.js';
import {pickKnownNpcConversation} from '../../data/knownNpcConversations.js';
import {playScene} from '../dialogueEngine.js';
import {showMessage,clearStage,renderHud} from '../screens.js';
import {AudioManager} from '../audioManager.js';
import {getDaypartFromClock,getLocationBg} from '../../data/locations.js';
import {GREEN_FLAGS} from '../../data/greenFlags.js';
import {isGreenFlagUnlocked} from '../routes/unlocks.js';
import {hangOut} from '../prep.js';

// A named action must always target that person. Random selection is confined
// to the area's friend pool and never changes a named NPC action's identity.
export function visitSafeArea(areaId,onReturn,{characterId=null,friendsOnly=false}={}){
  const area=SAFE_AREAS[areaId];
  if(!area){onReturn?.();return;}
  const locationKey=areaId==='cafe'?'beachsideCafe':areaId;
  const allowed=[...(area.friends||[]),area.npc,area.greenFlagNpc].filter(Boolean);
  let id=characterId;
  if(id && !allowed.includes(id)){onReturn?.();return;}
  if(!id && !friendsOnly) id=area.greenFlagNpc||area.npc;
  if(!id && area.friends?.length) id=area.friends[Math.floor(Math.random()*area.friends.length)];
  const encounterKey=`${id}EncounterStage`;
  const nextEncounter=(state[encounterKey]||0)+1;
  const lines=pickKnownNpcConversation(id,nextEncounter) ||
    (area.friends?.includes(id)?pickFriendConversation(id):pickNpcConversation(id));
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
    // After Amy wins (beats The Pattern), green flags ask her to hang out:
    // a friendly not-really-a-fight, then she can say yes to a date. Not a relationship.
    const gf=GREEN_FLAGS[id];
    if(gf && state.unlocked?.postPattern && isGreenFlagUnlocked(gf)){
      const nm=state.lang==='ja'?(gf.jaName||gf.name):gf.name;
      return showMessage(tx(`${gf.name} wants to hang out`,`${nm}が一緒に過ごしたいって`),
        tx(`${gf.name} challenges Amy to a friendly “battle.” Nobody is getting hurt. It’s mostly an excuse to ask her out.`,`${nm}がエイミーに友好的な「バトル」を挑む。誰も傷つかない。ほぼデートに誘う口実。`),[
        {label:tx('Let’s do it','やろう'),className:'primary',onClick:()=>import('../battle/battleEngine.js').then(m=>m.startGreenFlagBattle(id))},
        {label:tx('Maybe another time','また今度'),onClick:onReturn}]);
    }
    // Friends: Group Chat + one thing set up for the next fight (once a day)
    if(area.friends?.includes(id)){
      const line=hangOut(id);
      if(line){ renderHud(); return showMessage(tx('Friend time','友達との時間'),line,[{label:tx('Back','戻る'),className:'primary',onClick:onReturn}]); }
    }
    onReturn?.();
  }});
  renderHud();
}
export function getSafeAreaLocations(){return Object.entries(SAFE_AREAS).map(([id,area])=>({id,name:area.name,bg:area.bg}));}
