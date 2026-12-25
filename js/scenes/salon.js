// Crown & Coil: the hair salon in the mall (a peer of Heart & Hem and the Spa).
//
// Dec 15 (Amber): "we need to add a hair salon to the mall" ... "hair should be removed altogether from Sabrina's shop"
// ... "you could choose your style at Crown and Coil". Cherise (owner, Amy's longtime stylist) and Cameron (wash
// station) are Amber's characters; their scenes, services and conversation pools are data/salonScenes.js (written by
// Astra for Amber). Neither is a romance route: nothing here touches LoveLoop, dating flags or route stats.
//
// What you can do here
//   Choose a hairstyle  try any style that has a finished 3D model on Amy herself (free, never changes her saved look);
//                       wearing a style she already has is free; a new one is paid once, takes time, and is hers after
//                       that (it shows in her closet at home like any other piece she owns).
//   Hair care           two treatments (Soft Life Funds, time, Peace). They never change her hairstyle.
//   Talk to staff       everyday chat and shop tea with Cherise and Cameron. Free, no time, no stats. Scenes she has
//                       not heard come first and the last two are never repeated back to back.
//   Talk to friends     only when Jade and/or Malik dropped in on this visit (rolled once on arrival).
//
// Saved with the game as state.salon (its own record, separate from romance and stats).
import {state, advanceGameMinutes, saveGame, autosave, formatClockTime} from '../state.js';
import {tx} from '../localization.js';
import {clearStage, button, renderHud, screenLayer, showMessage} from '../screens.js';
import {playScene} from '../dialogueEngine.js';
import {imageWithFallback} from '../assets.js';
import {CLOSET_ITEMS} from '../../data/closetManifest.js';
import {hasPiece3d} from '../../data/closet3d.js';
import {renderDoll3d} from '../closet/doll3d.js';
import {initializeWardrobe, ownsItem, equipItem, purchaseItem} from '../closet/outfit.js';
import {AudioManager} from '../audioManager.js';
import {SALON} from '../../data/salonScenes.js';
import {HAIR_COLORS, hairColor} from '../closet/hairColor.js';

let routes = {};          // {backToMall}
let view = 'menu';        // which salon screen is up: menu | styles | care (so a language switch redraws the same one)
let preview = null;       // the look on the doll while she tries styles; her saved outfit is not touched until Apply
export function configureSalon(handlers){ routes = handlers || {}; }

const L = o => (o && (o[state.lang] || o.en)) || '';
const NAME = () => 'Crown & Coil';
// how long a new style takes in the chair (minutes of game time). A style she already owns is free and instant.
const STYLE_MINUTES = {amy_hair_012: 45, amy_hair_016: 60, amy_hair_018: 120, amy_hair_019: 75, amy_hair_020: 90, amy_hair_021: 60, amy_hair_022: 60, amy_hair_023: 60, amy_hair_024: 75,
  amy_hair_025: 60, amy_hair_026: 150, amy_hair_027: 150, amy_hair_028: 180, amy_hair_029: 60, amy_hair_030: 90, amy_hair_031: 30, amy_hair_032: 40, amy_hair_033: 90, amy_hair_034: 150};
const DEFAULT_STYLE_MINUTES = 60;
// colour: free to try. A colour is included when she pays for a new style; changing the colour of hair she already has is a
// service of its own. Going back to a style's original colour is free. (Placeholder numbers until Amber sets them.)
const COLOR_PRICE = 400, COLOR_MINUTES = 60;
const BAKED_HAIR = 'amy_hair_001';                         // her own afro is part of her head model: it keeps its natural colour
const colorOf = outfit => (outfit && outfit.hairColor) || 'original';
const colorName = id => { const c = hairColor(id); return tx(c.en, c.ja); };

// ---- the salon's own saved record
function rec(){
  const s = state.salon ||= {};
  s.visits ||= 0; s.seen ||= []; s.recent ||= []; s.guests ||= [];
  return s;
}
function setBg(){ const el = document.querySelector('.scene-bg'); if(el) el.style.backgroundImage = `url("${SALON.background}")`; }
function scene(ids){ return [].concat(ids).flatMap(id => SALON.scenes[id] || []); }
function play(ids, onComplete){ clearStage(); setBg(); renderHud(); playScene(scene(ids), {normalNpc: true, onComplete}); }
const hairWorn = outfit => (outfit && outfit.hair && outfit.hair.id) || null;
const itemName = item => state.lang === 'ja' ? (item.ja || item.name) : item.name;

// Who dropped in on this visit: rolled once on arrival, never again until she leaves and comes back.
function rollGuests(s){
  const table = SALON.friendVisits.presenceWeights, total = table.reduce((n, r) => n + Number(r.weight), 0);
  let x = Math.random() * total;
  for(const row of table){ x -= Number(row.weight); if(x < 0){ s.guests = [...row.guests]; return; } }
  s.guests = [];
}

// ---- arriving
export function showSalon(){
  const s = rec(); s.visits++; preview = null; view = 'menu'; state.screen = 'salon';
  AudioManager.playSceneMusic('mall');
  if(!s.visited){
    // first time on screen: they have known each other for years, so no introductions
    s.visited = true; s.guests = []; autosave();
    return play(SALON.walkIn.firstShownVisit, menu);
  }
  rollGuests(s); autosave();
  play(SALON.walkIn.returnGreeting, menu);
}
// language switch: the same salon screen again, nothing re-rolled
export function redrawSalon(){ if(view === 'styles') styles(); else if(view === 'care') care(); else menu(); }

function menu(){
  const s = rec(); state.screen = 'salon'; view = 'menu';
  clearStage(); setBg();
  const here = s.guests.map(g => L(SALON.guestPortraits[g] && SALON.guestPortraits[g].displayName) || g);
  const hereLine = here.length ? tx(`${here.join(' and ')} ${here.length > 1 ? 'are' : 'is'} here today.`, `今日は${here.join('と')}が来ている。`) : '';
  screenLayer().innerHTML = `<div class="center-screen"><section class="panel">
    <h2>${NAME()}</h2>
    <p class="muted">${tx('Natural hair salon. Cherise has the chair; Cameron has the wash station.', 'ナチュラルヘアサロン。席はシェリース、シャンプー台はキャメロン。')} ${hereLine}</p>
    <div id="salonActions" class="menu-grid"></div>
  </section></div>`;
  const g = document.getElementById('salonActions');
  g.append(button(tx('Choose a Hairstyle', 'ヘアスタイルを選ぶ'), () => { preview = null; play('cherise_style_start', styles); }, 'primary'));
  g.append(button(tx('Hair Care', 'ヘアケア'), care));
  g.append(button(tx('Talk to Staff', 'スタッフと話す'), talkStaff));
  if(s.guests.length) g.append(button(L(SALON.friendVisits.button), talkFriends));
  g.append(button(tx('Back to Mall', 'モールへ戻る'), () => { preview = null; (routes.backToMall || (() => {}))(); }));
  renderHud();
}

// ---- hairstyles: only styles with a finished 3D model are listed; her own afro is always one of them
function hairStyles(){ return CLOSET_ITEMS.filter(i => i.category === 'hair' && hasPiece3d(i.id)); }
function styles(){
  initializeWardrobe(state);
  state.screen = 'salon'; view = 'styles';
  preview ||= structuredClone(state.outfit);
  clearStage(); setBg();
  screenLayer().innerHTML = `<div class="wardrobe-screen salon-screen">
    <section class="panel wardrobe-panel">
      <header class="wardrobe-heading"><h2>${NAME()} · ${tx('Hairstyles', 'ヘアスタイル')}</h2>
        <p>${tx('Cherise: Try anything you like. Looking is free.', 'シェリース：気になるのは全部試して。見るだけならタダだよ。')}</p></header>
      <div class="wardrobe-layout">
        <div id="paperDollStage" class="paper-doll-stage"></div>
        <div class="wardrobe-catalog"><div id="salonStyles" class="wardrobe-grid"></div></div>
      </div>
      <div id="salonColors" class="salon-colors" role="group" aria-label="${tx('Hair color', 'ヘアカラー')}"></div>
      <p class="wardrobe-rules">${tx('Trying a style is free and changes nothing. A new style is paid once and is yours after that; styles you own are free to wear again, here or from your closet.', '試すのは無料で、何も変わらない。新しいスタイルは一度の支払いでずっと自分のもの。持っているスタイルは、ここでもクローゼットでも無料で付け替えられる。')}</p>
      <p id="salonStatus" class="wardrobe-status" role="status" aria-live="polite"></p>
      <footer id="salonActions" class="wardrobe-actions"></footer>
    </section></div>`;
  renderDoll3d(document.getElementById('paperDollStage'), preview);
  renderStyleCards(); renderColors(); renderStyleActions(); renderHud();
}
function refreshPreview(){ renderDoll3d(document.getElementById('paperDollStage'), preview); renderStyleCards(); renderColors(); renderStyleActions(); }
// one swatch per colour; the one being tried is pressed. Nothing is charged for looking.
function renderColors(){
  const row = document.getElementById('salonColors'); if(!row) return; row.replaceChildren();
  const baked = hairWorn(preview) === BAKED_HAIR, trying = baked ? 'original' : colorOf(preview);
  const label = document.createElement('span'); label.className = 'salon-colors-label';
  label.textContent = baked ? tx('Color: her natural afro keeps its own color. Pick another style to color it.', 'カラー：ナチュラルアフロは地毛の色のまま。ほかのスタイルで選べます。') : `${tx('Color', 'カラー')}: ${colorName(trying)}`;
  row.append(label);
  for(const c of HAIR_COLORS){
    const b = document.createElement('button'); b.type = 'button'; b.className = 'salon-swatch' + (c.id === trying ? ' selected' : '') + (c.ramp ? '' : ' original');
    b.dataset.color = c.id; b.title = tx(c.en, c.ja); b.setAttribute('aria-label', tx(c.en, c.ja)); b.setAttribute('aria-pressed', String(c.id === trying));
    if(c.ramp) b.style.background = c.streak ? `linear-gradient(135deg, ${c.ramp[2]} 0 45%, ${c.streak[1]} 45% 60%, ${c.ramp[1]} 60% 100%)` : `linear-gradient(135deg, ${c.ramp[3]} 0 12%, ${c.ramp[2]} 12% 55%, ${c.ramp[1]} 55% 100%)`;
    b.disabled = baked && c.id !== 'original';
    b.addEventListener('click', () => {
      preview = {...preview}; if(c.id === 'original') delete preview.hairColor; else preview.hairColor = c.id;
      refreshPreview(); setStatus('');
    });
    row.append(b);
  }
}
function renderStyleCards(){
  const grid = document.getElementById('salonStyles'); if(!grid) return; grid.replaceChildren();
  const worn = hairWorn(state.outfit), trying = hairWorn(preview);
  for(const item of hairStyles()){
    const owned = ownsItem(state, item), card = document.createElement('article'); card.className = 'wardrobe-card'; card.dataset.item = item.id;
    card.append(imageWithFallback([item.thumb, item.overlay], itemName(item)));
    const title = document.createElement('b'); title.textContent = itemName(item); card.append(title);
    const cost = document.createElement('small');
    cost.textContent = item.id === worn ? tx('Wearing now', '今のスタイル') : owned ? tx('Yours · free to wear', '所有済み・無料で付け替え') : `${item.price.toLocaleString('en-US')} SLF · ${minutesFor(item)} ${tx('min', '分')}`;
    card.append(cost);
    const on = item.id === trying;
    const b = button(on ? tx('✓ Trying on', '✓ 試着中') : tx('Try on', '試着'), () => {
      preview = equipItem(preview, item);
      refreshPreview();
      const s = rec();
      if(!s.triedOn && item.id !== hairWorn(state.outfit)){ s.triedOn = true; autosave(); setStatus(lineOf('first_try_on')); } else setStatus('');
    }, on ? 'selected' : '');
    b.setAttribute('aria-pressed', String(on)); card.append(b);
    grid.append(card);
  }
}
const minutesFor = item => STYLE_MINUTES[item.id] || DEFAULT_STYLE_MINUTES;
const lineOf = id => { const l = (SALON.scenes[id] || [])[0]; return l ? `${L(l.speaker)}: ${L(l.text)}` : ''; };
function setStatus(text){ const el = document.getElementById('salonStatus'); if(el) el.textContent = text; }
function renderStyleActions(){
  const foot = document.getElementById('salonActions'); if(!foot) return; foot.replaceChildren();
  const worn = hairWorn(state.outfit), trying = hairWorn(preview), item = CLOSET_ITEMS.find(i => i.id === trying);
  const colorWorn = colorOf(state.outfit), colorTrying = trying === BAKED_HAIR ? 'original' : colorOf(preview);
  const colorChanged = colorTrying !== colorWorn;
  const dye = colorChanged && colorTrying !== 'original';   // a new colour on hair she already has is paid; back to original is free
  if(item && trying !== worn){
    if(ownsItem(state, item)){
      if(dye) foot.append(button(tx(`Wear ${itemName(item)} in ${colorName(colorTrying)} · ${COLOR_PRICE} SLF · ${COLOR_MINUTES} min`, `${itemName(item)}を${colorName(colorTrying)}で · ${COLOR_PRICE} SLF · ${COLOR_MINUTES}分`), () => confirmColor(item, colorTrying), 'primary'));
      else foot.append(button(tx(`Wear ${itemName(item)}`, `${itemName(item)}にする`), () => applyStyle(item, false, colorTrying), 'primary'));
    } else {
      const price = item.price.toLocaleString('en-US'), need = Math.max(0, item.price - (state.funds || 0));
      const inColor = colorTrying !== 'original' ? tx(` in ${colorName(colorTrying)}`, `（${colorName(colorTrying)}）`) : '';
      const b = button(tx(`Get this style${inColor} · ${price} SLF · ${minutesFor(item)} min`, `このスタイルにする${inColor} · ${price} SLF · ${minutesFor(item)}分`), () => confirmStyle(item, colorTrying), 'primary');
      if(need){ b.disabled = true; b.title = tx(`${need} more SLF needed`, `あと${need} SLF必要`); setStatus(tx(`${itemName(item)} costs ${price} SLF. Amy has ${state.funds}: ${need} more needed. Trying it on is still free.`, `${itemName(item)}は${price} SLF。手持ちは${state.funds}：あと${need}必要。試着は無料。`)); }
      foot.append(b);
    }
  } else if(item && colorChanged){
    if(dye){
      const need = Math.max(0, COLOR_PRICE - (state.funds || 0));
      const b = button(tx(`Color my hair ${colorName(colorTrying)} · ${COLOR_PRICE} SLF · ${COLOR_MINUTES} min`, `${colorName(colorTrying)}に染める · ${COLOR_PRICE} SLF · ${COLOR_MINUTES}分`), () => confirmColor(item, colorTrying), 'primary');
      if(need){ b.disabled = true; b.title = tx(`${need} more SLF needed`, `あと${need} SLF必要`); }
      foot.append(b);
    } else foot.append(button(tx('Back to its original color · free', '元の色に戻す · 無料'), () => applyStyle(item, false, 'original'), 'primary'));
  }
  if(item && (trying !== worn || colorChanged)) foot.append(button(tx('Put my hair back', '元の髪に戻す'), () => { preview = structuredClone(state.outfit); refreshPreview(); setStatus(''); }));
  foot.append(button(tx('Back', '戻る'), () => { preview = null; menu(); }));
}
// the exact price, time and effect before she pays; nothing is charged until Confirm
function confirmStyle(item, color = 'original'){
  const price = item.price.toLocaleString('en-US'), back = () => styles();
  if((state.funds || 0) < item.price) return play('not_enough_funds', back);
  view = 'styles';
  showMessage(NAME(), tx(`${itemName(item)}: ${price} Soft Life Funds, ${minutesFor(item)} minutes in Cherise's chair.\nIt is yours after that: wearing it again is free, here or from your closet. Amy has ${state.funds} SLF.`,
      `${itemName(item)}：${price}ソフトライフファンド、シェリースの席で${minutesFor(item)}分。\n一度払えばずっと自分のもの。ここでもクローゼットでも無料で付け替えられる。手持ちは${state.funds} SLF。`),
    [{label: tx(`Confirm · ${price} SLF`, `決定 · ${price} SLF`), className: 'primary', onClick: () => applyStyle(item, true, color)}, {label: tx('Not today', '今日はやめておく'), onClick: back}]);
}
// a new colour on a style she already has: its own price and time, shown before she pays
function confirmColor(item, color){
  const back = () => styles();
  if((state.funds || 0) < COLOR_PRICE) return play('not_enough_funds', back);
  view = 'styles';
  showMessage(NAME(), tx(`${itemName(item)} in ${colorName(color)}: ${COLOR_PRICE} Soft Life Funds, ${COLOR_MINUTES} minutes in Cherise's chair.\nGoing back to the style's original color later is free. Amy has ${state.funds} SLF.`,
      `${itemName(item)}を${colorName(color)}に：${COLOR_PRICE}ソフトライフファンド、シェリースの席で${COLOR_MINUTES}分。\n元の色に戻すのは無料。手持ちは${state.funds} SLF。`),
    [{label: tx(`Confirm · ${COLOR_PRICE} SLF`, `決定 · ${COLOR_PRICE} SLF`), className: 'primary', onClick: () => {
      if((state.funds || 0) < COLOR_PRICE) return play('not_enough_funds', back);
      state.funds -= COLOR_PRICE; advanceGameMinutes(COLOR_MINUTES);   // one charge, one clock advance
      applyStyle(item, false, color);
    }}, {label: tx('Not today', '今日はやめておく'), onClick: back}]);
}
function applyStyle(item, paying = false, color = null){
  if(paying){
    const r = purchaseItem(state, item);                    // charges once; 'owned' if she somehow has it already
    if(r === 'insufficient') return play('not_enough_funds', () => styles());
    if(r === 'purchased') advanceGameMinutes(minutesFor(item));
  }
  state.outfit = equipItem(state.outfit, item);            // only the hair slot changes
  if(color !== null){ if(color === 'original' || item.id === BAKED_HAIR) delete state.outfit.hairColor; else state.outfit.hairColor = color; }
  preview = null; saveGame(); renderHud();
  play('after_apply', () => { preview = null; styles(); });
}

// ---- hair care: Soft Life Funds and time for Peace. Never changes her hairstyle.
function care(){
  state.screen = 'salon'; view = 'care';
  clearStage(); setBg();
  screenLayer().innerHTML = `<div class="center-screen"><section class="panel">
    <h2>${NAME()} · ${tx('Hair Care', 'ヘアケア')}</h2>
    <p class="muted">${tx('Care keeps the hairstyle you have. Cameron washes; Cherise shapes.', 'ケアでは髪型は変わらない。洗うのはキャメロン、整えるのはシェリース。')}</p>
    <div id="salonCare" class="menu-grid"></div>
  </section></div>`;
  const g = document.getElementById('salonCare');
  for(const svc of SALON.services.filter(x => x.kind === 'care')){
    const price = Number(svc.priceSLF), mins = Number(svc.minutes), gain = Number(svc.peaceGain || 0), need = Math.max(0, price - (state.funds || 0));
    const label = L(svc.label), b = button(label, () => confirmCare(svc));
    b.innerHTML = `${label}<small class="btn-sub">${price} SLF · ${mins} ${tx('min', '分')} · ${tx(`Peace +${gain}`, `ピース +${gain}`)}${need ? ` · <b>${tx(`${need} more SLF needed`, `あと${need} SLF必要`)}</b>` : ''}</small>`;
    if(need){ b.classList.add('dim'); b.setAttribute('aria-disabled', 'true'); }
    g.append(b);
  }
  g.append(button(tx('Back', '戻る'), menu));
  renderHud();
}
function confirmCare(svc){
  const price = Number(svc.priceSLF), mins = Number(svc.minutes), gain = Number(svc.peaceGain || 0), label = L(svc.label);
  if((state.funds || 0) < price) return play('not_enough_funds', care);
  const peace = Math.round(state.peace || 0), after = Math.min(100, peace + gain);
  showMessage(NAME(), tx(`${label}: ${price} Soft Life Funds, ${mins} minutes. Peace ${peace} → ${after}.${after === peace ? ' (Amy is already at 100: this would be just for the pleasure of it.)' : ''}\nYour hairstyle stays as it is. Amy has ${state.funds} SLF.`,
      `${label}：${price}ソフトライフファンド、${mins}分。ピース ${peace} → ${after}。${after === peace ? '（もう100。純粋にご褒美として。）' : ''}\n髪型はそのまま。手持ちは${state.funds} SLF。`),
    [{label: tx(`Confirm · ${price} SLF`, `決定 · ${price} SLF`), className: 'primary', onClick: () => doCare(svc)}, {label: tx('Not today', '今日はやめておく'), onClick: care}]);
}
function doCare(svc){
  const price = Number(svc.priceSLF), mins = Number(svc.minutes), gain = Number(svc.peaceGain || 0), label = L(svc.label);
  if((state.funds || 0) < price) return play('not_enough_funds', care);
  const before = Math.round(state.peace || 0);
  state.funds -= price; state.peace = Math.min(100, (state.peace || 0) + gain); advanceGameMinutes(mins);   // one charge, one clock advance
  saveGame(); renderHud();
  const flow = SALON.serviceFlow[svc.id] || {}, ids = [flow.before, flow.handoff, flow.after === 'after_apply' ? 'care_complete' : flow.after].filter(Boolean);
  play(ids, () => showMessage(NAME(), tx(`Amy had the ${label}.`, `エイミーは${label}を受けた。`) + '\n' + tx(`Peace ${before} → ${Math.round(state.peace)}`, `ピース ${before} → ${Math.round(state.peace)}`) + '\n' +
    tx(`−${price} Soft Life Funds (${state.funds} left) · Now ${formatClockTime()}`, `−${price}ソフトライフファンド（残り${state.funds}）· 現在 ${formatClockTime()}`),
    [{label: tx('Back', '戻る'), className: 'primary', onClick: care}]));
}

// ---- conversations: free, no time, no stats
// Pick from the scenes she is allowed to hear: ones she has not heard first, never one of the last two, and when every
// scene has been heard, the one heard longest ago.
function pick(ids){
  const s = rec(), pool = ids.filter(id => SALON.scenes[id]);
  if(!pool.length) return null;
  const fresh = pool.filter(id => !s.seen.includes(id));
  let from = fresh.length ? fresh : pool.filter(id => !s.recent.includes(id));
  if(!from.length) from = pool;
  let id;
  if(fresh.length) id = from[Math.floor(Math.random() * from.length)];
  else id = from.slice().sort((a, b) => s.seen.lastIndexOf(a) - s.seen.lastIndexOf(b))[0];
  s.seen = s.seen.filter(x => x !== id).concat(id); s.recent = s.recent.concat(id).slice(-2); autosave();
  return id;
}
function gossipAllowed(g){
  const r = g.requires || {};
  if(r.kind === 'always') return true;
  if(r.kind === 'defeated') return !!(state.defeated && state.defeated.has(r.redFlagId));   // only after she really won that fight in Story
  return false;
}
function talkStaff(){
  const s = rec();
  const everyday = Object.values(SALON.talkPool.buckets).flatMap(b => b.scenes);
  const tea = SALON.gossipEntries.filter(gossipAllowed).map(g => g.scene);
  const unheard = list => list.some(id => !s.seen.includes(id));
  // everyday chat or shop tea, half and half while both have something she has not heard
  let list = everyday.concat(tea);
  if(unheard(everyday) && unheard(tea)) list = Math.random() < 0.5 ? everyday : tea;
  else if(unheard(everyday)) list = everyday; else if(unheard(tea)) list = tea;
  const id = pick(list); if(!id) return menu();
  play(id, menu);
}
function talkFriends(){
  const s = rec(), here = new Set(s.guests);
  const ok = Object.values(SALON.friendVisits.buckets).filter(b => (b.requiresGuests || []).every(g => here.has(g)) && (b.participants || []).filter(p => p === 'jade' || p === 'malik').every(p => here.has(p)));
  const id = pick(ok.flatMap(b => b.scenes)); if(!id) return menu();
  play(id, menu);
}

// QA: what the salon remembers (console: SLTS_V2.state.salon)
export function salonDebug(){ return {view, preview: hairWorn(preview), worn: hairWorn(state.outfit), color: colorOf(state.outfit), previewColor: colorOf(preview), ...rec()}; }
