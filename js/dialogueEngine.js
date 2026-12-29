import {state, andrewName} from './state.js';
import {talkArt} from '../data/artAlias.js';
import {t} from './localization.js';
import {imageWithFallback,Asset, setBackground} from './assets.js';
import {RED_FLAGS} from '../data/redFlags.js';
import {callName} from '../data/callNames.js';
import {ART_GRADE} from '../data/artFit.js';
import {GREEN_FLAGS} from '../data/greenFlags.js';
import {SCENE_SPRITES} from '../data/sceneSprites.js';
import {FRIENDS} from '../data/characters.js';
import {talkPortraitActive, talkPortrait, talkPortraitFallback, bossPortrait, moodFor, amyPortraitId, lineText as portraitSeed} from '../data/talkPortraits.js';
import {applyTalkFrame, faceOf} from '../data/talkFraming.js';
import {startParticles} from './scenes/bossCinematic.js';
import {AudioManager} from './audioManager.js';

let current = null;
let typingTimer = null;
let charIndex = 0;
let renderedText = '';

const layer = () => document.getElementById('dialogueLayer');

export function isDialogueActive(){ return !!current; }

// Determine speaker color based on character type
// purple = Amy, red = villain, green = green flag (only after Pattern defeated), blue = friend/NPC/green-flag-pre-unlock, black = boss
function speakerColor(characterId){
  if(!characterId) return 'blue';
  if(characterId === 'amy' || characterId === 'goddess_amy') return 'purple';
  if(characterId === 'algorithm' || characterId === 'pattern') return 'black';
  if(RED_FLAGS[characterId]) return 'red';
  if(GREEN_FLAGS[characterId]){
    // Green flags are blue-box NPCs until Amy clears the Pattern battle
    if(!current?.normalNpc && state.defeated && state.defeated.has('pattern')) return 'green';
    return 'blue';
  }
  return 'blue'; // friends and NPCs
}

// Check if this speaker is a boss (obscured portrait)
// Only Algorithm and Pattern get obscured — Evan (normal_fake) looks normal
function isBoss(characterId){
  return characterId === 'algorithm' || characterId === 'pattern';
}

// Puts a character's colour correction on a picture of them (css: .graded reads the three numbers)
export function gradeArt(img, id){
  const g = ART_GRADE[id];
  if(!g || !img) return;
  img.classList.add('graded');
  img.style.setProperty('--gb', g[0]); img.style.setProperty('--gs', g[1]); img.style.setProperty('--gc', g[2]);
}

// Get speaker display name
function speakerName(characterId){
  if(!characterId) return '';
  if(characterId === 'andrew') return andrewName();
  if(characterId === 'amy') return 'Amy';
  if(characterId === 'goddess_amy') return 'Goddess Amy';
  if(characterId === 'algorithm') return state.lang === 'ja' ? 'アルゴリズム' : 'The Algorithm';
  if(characterId === 'pattern') return state.lang === 'ja' ? 'パターン' : 'The Pattern';
  const rf = RED_FLAGS[characterId];
  // Their human name (Jay, Nico...), never the fight title: Amber, Dec 14 - "It shouldn't say their villain
  // names unless they're fighting." Scenes name their speakers themselves; this is the fallback for a line that doesn't.
  if(rf) return callName(rf, state.lang);
  const gf = GREEN_FLAGS[characterId];
  if(gf) return state.lang === 'ja' ? (gf.jaName || gf.name) : gf.name;
  const friend = FRIENDS[characterId];
  if(friend) return state.lang === 'ja' ? friend.jaName : friend.name;
  // Crown & Coil staff (Dec 15): Cherise owns the salon, Cameron works the wash station
  if(characterId === 'cherise') return state.lang === 'ja' ? 'シェリース' : 'Cherise';
  if(characterId === 'cameron') return state.lang === 'ja' ? 'キャメロン' : 'Cameron';
  return ({val: 'Val',sabrina: 'Sabrina',eli: 'Eli'})[characterId] || characterId;
}

// Get full-body scene sprite for a character
const CLEAN_TALK_SPRITES = new Set(["algorithm", "andrew", "blake_disruptor", "body_bag", "broke_dreamer", "camila_reyes", "christy", "coworker", "dark_humor", "demon", "house_date", "ivy_mercer", "james", "julian_softboi_savior", "love_bomber", "lucien_reservation_mirage", "millionaire", "nico_boundary_pusher", "normal_fake", "old_young", "pattern", "preference", "roman_industry_mystery", "simone_brooks", "two_am", "xavier"]);
function resolveSceneSprite(characterId, lineIndex){
  if(!characterId) return null;
  if(CLEAN_TALK_SPRITES.has(characterId)) return talkArt(characterId);
  const expressions = SCENE_SPRITES[characterId];
  if(expressions?.length) return expressions[(lineIndex || 0) % expressions.length];
  // Use battle sprites for villains
  if(RED_FLAGS[characterId]){
    const rf = RED_FLAGS[characterId];
    return rf?.battleSprite || rf?.sprite || rf?.portrait || null;
  }
  // Use portrait for green flags
  if(GREEN_FLAGS[characterId]){
    const gf = GREEN_FLAGS[characterId];
    return gf?.portrait || gf?.sprite || null;
  }
  // Amy does NOT get a conversation sprite — only battle sprites and CGs
  if(characterId === 'amy' || characterId === 'goddess_amy') return null;
  return Asset.portraits[characterId] || null;
}

// Build speaker registry from scene lines
// scene sprites drawn waist-up that should not fade at the bottom (see the 'solid' class in css/game.css)
const SOLID_SCENE_SPRITES = new Set(['cherise', 'cameron']);
function buildSpeakerRegistry(lines){
  const registry = {};
  lines.forEach(line => {
    if(line.character && !registry[line.character]){
      registry[line.character] = {
        id: line.character,
        name: speakerName(line.character),
        color: speakerColor(line.character),
        portrait: Asset.portraits[line.character] || line.portrait || null,
        sceneSprite: resolveSceneSprite(line.character, lines.indexOf(line)),
        isBoss: isBoss(line.character)
      };
    }
  });
  // Sort: Amy first, then everyone else in order of appearance
  const speakers = Object.values(registry);
  speakers.sort((a, b) => {
    if(a.id === 'amy' || a.id === 'goddess_amy') return -1;
    if(b.id === 'amy' || b.id === 'goddess_amy') return 1;
    return 0;
  });
  return speakers;
}

// boss: 'algorithm' | 'pattern' for a boss conversation (js/scenes/bossTalk.js). Only then does a boss show a picture:
// as a dark shape on lines marked shape:true, as his face otherwise. Everywhere else a boss is still the "?" box.
export function playScene(lines, {onComplete=null, skippable=true, normalNpc=false, boss=null}={}){
  stopDialogue();
  current = {lines, index:0, onComplete, skippable, normalNpc, fullLine:'', speakers:[], boss: isBoss(boss) ? boss : null, bossLook: null};
  current.speakers = buildSpeakerRegistry(lines);
  // the other person is on screen from the first line when the scene opens on Amy's line
  // (only then, so narrated entrances still reveal the character when they speak)
  if(lines[0]?.character === 'amy') current.lastSceneCharacter = (lines.find(l => l.character && l.character !== 'amy' && l.character !== 'goddess_amy') || {}).character;
  // Amy's dialogue portrait (only when her portraits are switched on/previewed and she talks in this scene)
  current.amyIn = lines.some(l => l.character === 'amy' || l.character === 'goddess_amy') && talkPortraitActive(amyPortraitId());
  state.dialogueActive = true;
  layer().classList.remove('hidden');
  renderDialogueBox();
  if(current.boss) startBossMood(current.boss);
  layer().classList.toggle('with-amy', !!current.amyIn);   // set before any art is placed, so it all stands on the box
  window.addEventListener('slts:languageChanged', rerenderCurrentLine);
  // The box, its line and its buttons stay hidden until the art for the first line is ready, so the scene opens
  // with faces and words together (Shun's UAT, Dec 11: on entering Heart & Hem, an empty box with Continue showed
  // before Sabrina, Amy or the line). Before that: Christy and James appeared after their first line.
  layer().classList.add('vn-loading');
  const me = current, first = firstLineArt(lines), rest = new Set();
  for(const l of lines){
    const id = (l.character === 'amy' || l.character === 'goddess_amy') ? (current.amyIn ? amyPortraitId() : null) : l.character;
    const u = id && talkPortrait(id, moodFor(l), portraitSeed(l)); if(u && !first.includes(u)) rest.add(u);
    if(current.boss && isBoss(l.character)) rest.add(bossPortrait(l.character, l.mood || 'neutral'));
  }
  const load = u => new Promise(res => { const im = new Image(); im.onload = im.onerror = res; im.src = u; if(im.decode) im.decode().then(res, res); });
  const open = () => { if(current !== me || me.ready) return; me.ready = true; layer().classList.remove('vn-loading'); renderLine(); };
  // the first line's faces: waited for (a slow phone connection gets up to 8 s, then the scene opens anyway);
  // everyone else's start loading now and are given a moment, so later lines don't wait on a cold image
  const firstIn = Promise.all(first.map(load));
  const restIn = Promise.race([Promise.all([...rest].map(load)), new Promise(r => setTimeout(r, 1500))]);
  Promise.race([Promise.all([firstIn, restIn]), new Promise(r => setTimeout(r, 8000))]).then(open);
}

// The pictures the first line shows: the other character (their portrait, or their scene sprite),
// Amy's portrait when she's in the scene, and a CG if the line opens on one. Mirrors renderLine().
function firstLineArt(lines){
  const line = lines[0] || {}, id = line.character || '', urls = [];
  const isAmy = id === 'amy' || id === 'goddess_amy';
  const sceneId = id && !isAmy ? id : current.lastSceneCharacter;
  if(sceneId && !isBoss(sceneId)){
    const own = line.character === sceneId ? line : null;
    const portrait = talkPortrait(sceneId, moodFor(own), portraitSeed(own));
    urls.push(line.sceneSprite || line.reactions?.[sceneId] || portrait || resolveSceneSprite(sceneId, 0));
  }
  if(current.amyIn){ const own = isAmy ? line : null; urls.push(talkPortrait(amyPortraitId(), moodFor(own), portraitSeed(own))); }
  if(typeof line.cg === 'string') urls.push(line.cg);
  return urls.filter(Boolean);
}

function renderDialogueBox(){
  const speakers = current.speakers;

  // Build speaker tabs HTML — Amy always left, all others right
  const amySpeakers = speakers.filter(s => s.id === 'amy' || s.id === 'goddess_amy');
  const otherSpeakers = speakers.filter(s => s.id !== 'amy' && s.id !== 'goddess_amy');
  function buildTabs(arr) {
    return arr.map(s => {
      const portraitSrc = s.portrait ? (Array.isArray(s.portrait) ? s.portrait[0] : s.portrait) : null;
      let portraitHtml = '';
      if(s.isBoss){
        portraitHtml = `<div class="vn-tab-img vn-tab-obscured"><span class="vn-tab-unknown">?</span></div>`;
      } else if(portraitSrc){
        portraitHtml = `<img src="${portraitSrc}" alt="${s.name}" class="vn-tab-img" onerror="this.style.display='none'">`;
      } else {
        portraitHtml = `<div class="vn-tab-img vn-tab-placeholder"></div>`;
      }
      return `<div class="vn-tab vn-tab-${s.color}" data-speaker="${s.id}">
        ${portraitHtml}
        <span class="vn-tab-name">${s.name}</span>
      </div>`;
    }).join('');
  }
  const amyTabsHtml = buildTabs(amySpeakers);
  const otherTabsHtml = buildTabs(otherSpeakers);

  // Build nested colored outlines for all participants
  const nestedBorders = speakers.map(s =>
    `<div class="vn-nested-border vn-nested-${s.color}" data-speaker="${s.id}"></div>`
  ).join('');

  layer().innerHTML = `
    <div class="vn-overlay-bg"></div>
    <div id="vnSceneSprite" class="vn-scene-sprite"></div>
    <div id="vnAmy" class="vn-amy" aria-hidden="true"></div>
    <div class="vn-wrap ${speakers.length > 1 ? 'multi-speaker' : ''}">
      <div id="vnSpeakerTabs" class="vn-tabs-row"><div class="vn-tabs-left">${amyTabsHtml}</div><div class="vn-tabs-right">${otherTabsHtml}</div></div>
      <div id="vnNestedBorders" class="vn-nested-stack">
        ${nestedBorders}
        <div id="vnActiveBox" class="vn-box vn-box-blue">
          <div class="vn-content">
            <div id="vnSpeaker" class="vn-speaker"></div>
            <div id="vnText" class="vn-text"></div>
          </div>
          <div class="vn-actions">
            <button id="vnSkip" class="btn vn-skip">${t('skip')}</button>
            <button id="vnContinue" class="btn primary vn-continue">${t('continue')}</button>
          </div>
        </div>
      </div>
    </div>`;
  document.getElementById('vnContinue').onclick = advanceOrReveal;
  document.getElementById('vnSkip').onclick = () => {
    // skipping never skips a decision: jump to the next line that asks for a choice
    const ask = current ? current.lines.findIndex((l, i) => i > current.index && l.choices?.length) : -1;
    if(ask >= 0){ if(typingTimer){ clearInterval(typingTimer); typingTimer = null; } current.index = ask; renderLine(); return; }
    finishScene(true);
  };
  document.getElementById('vnSkip').style.display = current.skippable ? '' : 'none';
  layer().onclick = e => {
    if(e.target.closest('button')) return;
    advanceOrReveal();
  };
}

export function stopDialogue(){
  if(typingTimer) clearInterval(typingTimer);
  typingTimer = null;
  stopBossMood();
  current = null;
  state.dialogueActive = false;
  layer().classList.add('hidden');
  layer().innerHTML = '';
  window.removeEventListener('slts:languageChanged', rerenderCurrentLine);
}

// url: the picture, or false to take it away. fit 'whole' shows the entire picture in the space
// above the text box (for pictures whose point is at the bottom, where the box would hide it);
// otherwise it fills the screen behind the box.
function setSceneCg(url, fit){
  const L = layer(); if(!L) return;
  let el = L.querySelector('.vn-cg');
  if(!url){
    L.classList.remove('has-cg');
    if(el){ el.classList.remove('on'); setTimeout(() => { if(!el.classList.contains('on')) el.remove(); }, 700); }
    return;
  }
  if(!el){ el = document.createElement('div'); el.className = 'vn-cg'; el.setAttribute('aria-hidden', 'true'); L.prepend(el); }
  // The picture and a blurred copy behind it (which fills see-through specks, and the sides of
  // a 'whole' picture) are both drawn by the stylesheet from --cg. A full address, because a
  // stylesheet reads a relative one from its own folder (css/): the blurred copy never loaded.
  el.dataset.cg = url;
  el.style.setProperty('--cg', `url('${new URL(url, document.baseURI).href}')`);
  el.classList.toggle('whole', fit === 'whole');
  if(fit === 'whole'){ fitWholeCg(); requestAnimationFrame(fitWholeCg); setTimeout(fitWholeCg, 400); }   // again once the new line has set the box's height
  L.classList.add('has-cg');
  requestAnimationFrame(() => el.classList.add('on'));
}
// a 'whole' picture stops where the text box starts
function fitWholeCg(){
  const L = layer(), el = L && L.querySelector('.vn-cg.whole'), box = L && L.querySelector('.vn-box');
  if(!el || !box) return;
  const floor = L.getBoundingClientRect().bottom - box.getBoundingClientRect().top;
  el.style.setProperty('--cg-floor', Math.max(0, Math.round(floor)) + 'px');
}
window.addEventListener('resize', fitWholeCg);

function lineText(line){
  if(!line) return '';
  if(typeof line.text === 'string') return line.text;
  return (line.text && (line.text[state.lang] || line.text.en)) || '';
}
function lineSpeaker(line){
  if(!line) return '';
  if(line.character === 'andrew') return andrewName();
  if(['james','xavier','christy'].includes(line.character)) return speakerName(line.character);
  if(typeof line.speaker === 'string') return line.speaker;
  // a villain's line with no speaker written on it shows his human name, not an empty tag (and never his fight title)
  if(!line.speaker && ((RED_FLAGS[line.character] && !isBoss(line.character)) || FRIENDS[line.character])) return speakerName(line.character);
  return (line.speaker && (line.speaker[state.lang] || line.speaker.en)) || '';
}

function renderLine(){
  if(!current) return;
  const line = current.lines[current.index];
  if(!line) return finishScene(false);
  if(typingTimer) clearInterval(typingTimer);
  charIndex = 0;
  renderedText = '';
  if(line.revealsName && line.character==='andrew') state.andrewNameKnown = true;
  current.fullLine = lineText(line);
  document.getElementById('vnSpeaker').textContent = lineSpeaker(line);
  document.getElementById('vnText').textContent = '';
  renderChoices(line);

  const speakerId = line.character || '';
  const color = speakerColor(speakerId);

  // Update tabs — highlight active
  const tabs = document.querySelectorAll('.vn-tab');
  tabs.forEach(tab => {
    const isActive = tab.dataset.speaker === speakerId;
    tab.classList.toggle('active', isActive);
    tab.classList.toggle('inactive', !isActive);
    const name = speakerName(tab.dataset.speaker);
    tab.querySelector('.vn-tab-name').textContent = name;
    const portrait = tab.querySelector('img');
    if(portrait) portrait.alt = name;
  });

  // Update nested borders — active speaker's border highlighted
  const borders = document.querySelectorAll('.vn-nested-border');
  borders.forEach(border => {
    const isActive = border.dataset.speaker === speakerId;
    border.classList.toggle('active-border', isActive);
    border.classList.toggle('inactive-border', !isActive);
  });

  // Update box color
  const box = document.getElementById('vnActiveBox');
  if(box){
    box.className = 'vn-box vn-box-' + color;
    box.classList.add('box-change');
    setTimeout(() => box.classList.remove('box-change'), 300);
  }

  // Full-screen CG (endings, story beats): a line with cg shows that picture until a line sets cg:false
  if('cg' in line) setSceneCg(line.cg, line.cgFit);
  // a line can also move the scene somewhere else (e.g. a dream, then the next morning)
  if(line.bg) setBackground(line.bg);

  // Show full-body scene sprite — mid-screen, on top of the background
  const spriteEl = document.getElementById('vnSceneSprite');
  if(spriteEl){
    spriteEl.innerHTML = '';
    const isBossSpeaker = isBoss(speakerId);
    // a boss conversation: he is on screen from his first line (or from a line that says enter:'<boss>') and stays
    // there while Amy or the narrator has the line
    const bossOn = current.boss && (isBossSpeaker ? speakerId : isBoss(line.enter) ? line.enter : isBoss(current.lastSceneCharacter) ? current.lastSceneCharacter : null);
    spriteEl.classList.toggle('boss-portrait', !!bossOn);
    if(bossOn){
      renderBossPortrait(spriteEl, line, bossOn, isBossSpeaker);
    } else if(isBossSpeaker){
      spriteEl.innerHTML = '<div class="vn-scene-obscured"><span>?</span></div>';
    } else {
      // Resolve each speaking turn, never cache the first expression in the registry.
      // Keep the other character present while Amy answers.
      if(speakerId && speakerId!=='amy' && speakerId!=='goddess_amy') current.lastSceneCharacter = speakerId;
      const sceneId = current.lastSceneCharacter;
      const turn = current.lines.slice(0,current.index+1).filter(l=>l.character===sceneId).length-1;
      // expression portrait (when that character's portraits are on): their mood on their own line,
      // otherwise the mood of the last thing they said
      const lastOwn = sceneId ? current.lines.slice(0, current.index + 1).filter(l => l.character === sceneId).pop() : null;
      const portrait = sceneId && talkPortrait(sceneId, moodFor(lastOwn), portraitSeed(lastOwn));
      const spritePath = line.sceneSprite || line.reactions?.[sceneId] || portrait || resolveSceneSprite(sceneId,Math.max(0,turn));
      // measured scene art (the salon staff) stands at Amy's scale too, like everyone else's portraits (Dec 25)
      const isPortrait = (!!portrait && spritePath === portrait) || !!faceOf(sceneId, spritePath);
      spriteEl.classList.toggle('talk-portrait', isPortrait);
      if(isPortrait){ spriteEl.classList.remove('framed'); spriteEl.style.setProperty('--vn-box-top', boxTop() + 'px'); footShade(); }
      spriteEl.classList.toggle('speaking', !isPortrait || speakerId === sceneId);
      if(spritePath){
        const img = imageWithFallback(spritePath, speakerName(current.lastSceneCharacter), 'vn-scene-sprite-img');
        spriteEl.append(img);
        if(isPortrait) applyTalkFrame(img, sceneId, spritePath);   // Amy's scale, standing at their real height next to her
        // colour evened out across the cast (data/artFit.js): the washed-out sets gain colour, the villains a little light
        if(isPortrait) gradeArt(img, sceneId);
        // Dec 15 (Amber: "why are Cherise and Cameron like fading?"): a framed sprite fades out over its bottom fifth, which
        // suits a bust but washed out the salon staff from the waist down. Theirs stay solid down to the dialogue box.
        spriteEl.classList.toggle('solid', !isPortrait && SOLID_SCENE_SPRITES.has(sceneId));
        if(!isPortrait) frameBust(img, spriteEl);   // expression portraits are already torso-up: same frame and scale as Amy's
      }
    }
  }

  renderAmyPortrait(line, speakerId);
  if(line.fx) window.dispatchEvent(new CustomEvent('slts:sceneFx',{detail:line.fx}));
  // A boss's own lines in a boss conversation: The Algorithm's text resolves out of noise, The Pattern speaks slowly.
  const bossVoice = current.boss && isBoss(speakerId) ? speakerId : null;
  layer().classList.toggle('boss-speaking', !!bossVoice);
  const textEl = document.getElementById('vnText');
  if(textEl) textEl.dataset.text = '';
  typingTimer = setInterval(()=>{
    charIndex += 1;
    renderedText = current.fullLine.slice(0,charIndex);
    const el = document.getElementById('vnText');
    const done = charIndex >= current.fullLine.length;
    if(el){
      el.textContent = renderedText + (bossVoice === 'algorithm' && !done ? NOISE[Math.random() * NOISE.length | 0] + NOISE[Math.random() * NOISE.length | 0] : '');
      if(bossVoice) el.dataset.text = renderedText;   // css draws a faint second copy from this (the echo)
    }
    if(done){
      clearInterval(typingTimer);
      typingTimer = null;
    }
  }, bossVoice === 'pattern' ? 44 : bossVoice ? 24 : 18);
}

// ---------------- boss conversations ----------------
const NOISE = '01♥✕▓▒░#%&?';
let bossFx = null;
// the mood of the whole screen while a boss talks: dark, his particles (falling code / smoke and embers) behind everyone
function startBossMood(id){
  const L = layer();
  L.classList.add('vn-boss', 'vn-boss-' + id);
  const c = document.createElement('canvas'); c.className = 'vn-boss-fx'; c.setAttribute('aria-hidden', 'true');
  const bg = L.querySelector('.vn-overlay-bg'); (bg ? bg.after(c) : L.prepend(c));
  let stop = null; try{ stop = startParticles(c, id); }catch(e){}
  bossFx = {id, stop};
}
function stopBossMood(){
  const L = layer(); if(!L) return;
  if(bossFx && bossFx.stop) try{ bossFx.stop(); }catch(e){}
  bossFx = null;
  L.classList.remove('vn-boss', 'vn-boss-algorithm', 'vn-boss-pattern', 'boss-speaking', 'boss-jolt');
}
// His picture: a dark shape while the line (or the last line he had) says shape:true, his face otherwise. The first
// line that shows the face plays the reveal.
function renderBossPortrait(spriteEl, line, bossId, speaking){
  const was = current.bossLook;
  if(speaking || !was) current.bossLook = {id: bossId, mood: (speaking && line.mood) || (was && was.mood) || 'neutral', shape: speaking ? !!line.shape : (was ? was.shape : true)};
  const look = current.bossLook;
  current.lastSceneCharacter = bossId;
  const src = bossPortrait(bossId, look.mood);
  spriteEl.innerHTML = '';
  spriteEl.classList.add('talk-portrait'); spriteEl.classList.remove('framed');
  spriteEl.classList.toggle('shape', look.shape);
  spriteEl.classList.toggle('speaking', speaking);
  spriteEl.style.setProperty('--vn-box-top', boxTop() + 'px'); footShade();
  if(!src) return;
  const img = imageWithFallback(src, '', 'vn-scene-sprite-img');
  spriteEl.append(img);
  applyTalkFrame(img, bossId, src);
  const reveal = speaking && !look.shape && (!was || was.shape);
  const entering = !was;
  spriteEl.classList.remove('boss-reveal', 'boss-enter');
  if(reveal || entering){
    void spriteEl.offsetWidth;   // restart the animation
    spriteEl.classList.add(reveal ? 'boss-reveal' : 'boss-enter');
  }
  // the jolt (shake, flash, a hit sound) is for the moment a shape becomes a face, and for lines that ask for it;
  // a boss who simply opens a scene with his face already known glitches or bleeds in without it
  if((reveal && was) || (speaking && line.jolt)){
    const L = layer(); L.classList.remove('boss-jolt'); void L.offsetWidth; L.classList.add('boss-jolt');
    try{ AudioManager.playSfx('damage'); }catch(e){}
  }
}

function rerenderCurrentLine(){
  if(!current) return;
  const line = current.lines[current.index];
  if(!line) return;
  current.fullLine = lineText(line);
  document.getElementById('vnSpeaker').textContent = lineSpeaker(line);
  if(typingTimer){
    document.getElementById('vnText').textContent = current.fullLine.slice(0, charIndex);
  }else{
    document.getElementById('vnText').textContent = current.fullLine;
  }
  document.querySelectorAll('.vn-tab').forEach(tab=>{tab.querySelector('.vn-tab-name').textContent=speakerName(tab.dataset.speaker);});
  const skip = document.getElementById('vnSkip'); if(skip) skip.textContent = t('skip');
  const cont = document.getElementById('vnContinue'); if(cont) cont.textContent = t('continue');
  document.querySelectorAll('.vn-choice').forEach(b => { const c = (line.choices || []).find(x => x.id === b.dataset.choice); if(c) b.textContent = state.lang === 'ja' ? (c.ja || c.en) : c.en; });
}

// A line can end in a choice: line.choices = [{id, en, ja}]. The scene ends with that choice
// passed to onComplete({choice}). Clicking the box only finishes the typing; it never picks.
function renderChoices(line){
  const actions = document.querySelector('#vnActiveBox .vn-actions'); if(!actions) return;
  actions.querySelectorAll('.vn-choice').forEach(b => b.remove());
  const has = Array.isArray(line.choices) && line.choices.length;
  actions.classList.toggle('has-choices', !!has);
  const cont = document.getElementById('vnContinue'), skip = document.getElementById('vnSkip');
  if(cont) cont.style.display = has ? 'none' : '';
  if(skip) skip.style.display = has || !current.skippable ? 'none' : '';
  if(!has) return;
  line.choices.forEach((c, i) => {
    const b = document.createElement('button');
    b.className = 'btn vn-choice' + (i === 0 ? ' primary' : '');
    b.textContent = state.lang === 'ja' ? (c.ja || c.en) : c.en;
    b.dataset.choice = c.id;
    b.onclick = e => { e.stopPropagation(); const cb = current && current.onComplete; stopDialogue(); if(cb) cb({skipped:false, choice:c.id}); };
    actions.append(b);
  });
}

export function advanceOrReveal(){
  if(!current || !current.ready) return;   // still preloading the first portraits
  if(typingTimer){
    clearInterval(typingTimer);
    typingTimer = null;
    document.getElementById('vnText').textContent = current.fullLine;
    return;
  }
  if(current.lines[current.index]?.choices?.length) return;   // wait for a choice
  current.index += 1;
  renderLine();
}

function finishScene(skipped){
  if(skipped && current?.lines.some(l=>l.character==='andrew' && l.revealsName)) state.andrewNameKnown=true;
  const cb = current && current.onComplete;
  stopDialogue();
  if(cb) cb({skipped});
}


// Dialogue framing: a chest-up shot so faces can act. Measures the drawn figure (ignoring
// transparent padding), puts the top of the head a little below the top of the frame and
// the head in the middle, and zooms so roughly head-to-chest fills the frame. The frame
// sits right above the dialogue panel, so the panel never covers a face. Results are cached
// per image so every turn of a conversation frames a character the same way.
const bustCache = new Map();
function measureFigure(img){
  if(bustCache.has(img.src)) return bustCache.get(img.src);
  const k = Math.min(1, 320 / img.naturalHeight), w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0, w, h);
  let a; try{ a = g.getImageData(0, 0, w, h).data; }catch(e){ return null; }
  let top = -1, bottom = -1;
  for(let y = 0; y < h && top < 0; y++) for(let x = 0; x < w; x++) if(a[(y*w+x)*4+3] > 60){ top = y; break; }
  for(let y = h-1; y >= 0 && bottom < 0; y--) for(let x = 0; x < w; x++) if(a[(y*w+x)*4+3] > 60){ bottom = y; break; }
  if(top < 0) return null;
  let sx = 0, n = 0; const band = Math.round((bottom - top) * .1);
  for(let y = top; y < top + band; y++) for(let x = 0; x < w; x++) if(a[(y*w+x)*4+3] > 60){ sx += x; n++; }
  const m = {top: top / h, bottom: bottom / h, headX: n ? sx / n / w : .5};
  bustCache.set(img.src, m);
  return m;
}
// Expression portraits stand ON the dialogue box: distance from the bottom of the screen to the
// box's top edge (not the whole panel, which also holds the name tabs).
// the shaded foot of the screen behind the dialogue box starts at the box's top edge (css: .vn-wrap::before)
function footShade(){ const w = document.querySelector('#dialogueLayer .vn-wrap'); if(w) w.style.setProperty('--vn-foot', boxTop() + 'px'); }
function boxTop(){
  const box = document.getElementById('vnNestedBorders') || document.getElementById('vnActiveBox');
  if(!box) return 190;
  return Math.round(layer().getBoundingClientRect().bottom - box.getBoundingClientRect().top);
}

// Amy on the left while she's in the scene: her mood from her latest line, dimmed when she isn't talking
function renderAmyPortrait(line, speakerId){
  const el = document.getElementById('vnAmy'), lay = layer();
  if(!el) return;
  if(!current || !current.amyIn){ el.innerHTML = ''; lay.classList.remove('with-amy'); return; }
  const mine = current.lines.slice(0, current.index + 1).filter(l => l.character === 'amy' || l.character === 'goddess_amy');
  const lastAmy = mine[mine.length - 1];
  const src = talkPortrait(amyPortraitId(), moodFor(lastAmy), portraitSeed(lastAmy));
  lay.classList.add('with-amy');
  el.style.setProperty('--vn-box-top', boxTop() + 'px'); footShade();
  el.classList.toggle('speaking', speakerId === 'amy' || speakerId === 'goddess_amy');
  el.classList.toggle('waiting', !mine.length);   // hasn't spoken yet: just a little dimmer
  let img = el.querySelector('img');
  if(!img){
    img = document.createElement('img'); img.alt = 'Amy'; el.append(img);
    // a long picture that can't load: her bust of the same mood, framed by its own numbers
    img.addEventListener('error', () => { const fb = talkPortraitFallback(img.getAttribute('src')); if(fb){ img.src = fb; applyTalkFrame(img, amyPortraitId(), fb); } });
  }
  if(src && !img.src.endsWith(src)) img.src = src;
  applyTalkFrame(img, amyPortraitId(), src);
}

function frameBust(img, box){
  const run = () => {
    const wrap = document.querySelector('.vn-wrap');
    // sit right on top of the panel; with portraits (no tab row) that's the box's own top edge
    // (a solid sprite also runs down to the box itself when she is alone on screen, not to the top of the name-tab row)
    if(layer().classList.contains('with-amy') || box.classList.contains('solid')) box.style.setProperty('--vn-box-h', (boxTop() + 4) + 'px');
    else if(wrap) box.style.setProperty('--vn-box-h', wrap.offsetHeight + 'px');
    box.classList.add('framed');
    if(!img.naturalWidth || !box.clientHeight) return;
    const m = measureFigure(img); if(!m) return;
    const bh = box.clientHeight, bw = box.clientWidth;
    const fig = (m.bottom - m.top);                       // figure height as a share of the image
    const full = fig * img.naturalHeight / img.naturalWidth > 1.7;   // full-body art vs. an existing bust
    const show = fig * (full ? .5 : .82);                 // how much of the figure (from the head down) to show
    const headroom = .07;
    const scale = bh * (1 - headroom) / (show * img.naturalHeight);
    const W = img.naturalWidth * scale, H = img.naturalHeight * scale;
    img.style.width = Math.round(W) + 'px'; img.style.height = Math.round(H) + 'px';
    img.style.top = Math.round(bh * headroom - m.top * H) + 'px';
    img.style.left = Math.round(bw / 2 - m.headX * W) + 'px';
    box.classList.add('framed');
  };
  if(img.complete && img.naturalWidth) run(); else img.addEventListener('load', run, {once: true});
}
