import {playScene} from '../dialogueEngine.js';
import {setBackground} from '../assets.js';
import {startBattleRaw} from '../battle/battleEngine.js';
import {playBossCinematic} from './bossCinematic.js';
import {playBossTalk, hasBossTalk} from './bossTalk.js';
import {disposeStage3D} from '../battle/stage3d.js';

export function playBossCutscene(id){
  // Dec 14 (Amber: "add boss convos... Should feel spooky"): the exchange before the fight is a real conversation now,
  // with the boss's pictures (data/bossTalk.js: same words as before), and the animated intro's last shot, the title
  // card, closes it. The old dialogue version below stays as the fallback.
  if((id === 'algorithm' || id === 'pattern') && hasBossTalk(id, 'intro')){
    // the conversation is drawn over whatever is on screen, so take the map (or the phone) down first, the way the
    // red flags' pre-fight scenes do
    const screen = document.getElementById('screenLayer'); if(screen) screen.innerHTML = '';
    const fighters = document.getElementById('spriteLayer'); if(fighters) fighters.innerHTML = '';
    disposeStage3D();
    document.querySelectorAll('.ll-push').forEach(n => n.remove());   // a LoveLoop notification still on screen from the map
    setBackground('bedroomNight');   // both scenes open in Amy's bedroom at night
    return playBossTalk(id, 'intro', () => { setBackground(id); playBossCinematic(id, ()=>startBattleRaw(id), {titleOnly: true}); });
  }
  if(id === 'algorithm' || id === 'pattern'){
    setBackground(id);
    return playBossCinematic(id, ()=>startBattleRaw(id));
  }
  return playBossDialogue(id);
}

function playBossDialogue(id){
  if(id === 'algorithm'){
    setBackground('algorithm');
    return playScene([
      {speaker:{en:'LoveLoop',ja:'LOVELOOP'}, text:{en:'Not finding what you’re looking for?',ja:'お探しの相手が見つかりませんか？'}},
      {speaker:{en:'LoveLoop',ja:'LOVELOOP'}, text:{en:'Your dissatisfaction is still engagement.',ja:'あなたの不満も、エンゲージメントの一種です。'}},
      {speaker:{en:'Amy',ja:'エイミー'}, text:{en:'Oh. So you are the problem.',ja:'ああ。問題はそっちなんだ。'}},
      {speaker:{en:'THE ALGORITHM',ja:'アルゴリズム'}, text:{en:'Correction: I am the system.',ja:'訂正します。私はシステムです。'}}
    ], {onComplete:()=>startBattleRaw('algorithm'), skippable:true});
  }
  if(id === 'pattern'){
    setBackground('pattern');
    return playScene([
      {speaker:{en:'Narrator',ja:'ナレーター'}, text:{en:'That night, Amy went to sleep with her phone face down.',ja:'その夜、エイミーはスマホを伏せて眠った。'}},
      {speaker:{en:'Narrator',ja:'ナレーター'}, text:{en:'The room dissolved into an old feeling.',ja:'部屋は、懐かしい痛みに溶けていった。'}},
      {speaker:{en:'THE PATTERN',ja:'パターン'}, text:{en:'You know me.',ja:'あなたは私を知っている。'}},
      {speaker:{en:'Amy',ja:'エイミー'}, text:{en:'I do. That is the problem.',ja:'知ってる。だから問題なんだ。'}}
    ], {onComplete:()=>startBattleRaw('pattern'), skippable:true});
  }
  startBattleRaw(id);
}
