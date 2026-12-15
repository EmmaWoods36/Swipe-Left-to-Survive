// The prop rule (Amber, Dec 14): "each playable character should probably have 5 props. 4 for regular moves and the
// 5th one is their big move." Run: node --test tests/
import test from 'node:test';
import {isRetired, RETIRED} from '../data/artAlias.js';
import assert from 'node:assert/strict';
import {ROSTER_BY_ID} from '../data/versusRoster.js';
import {RED_FLAGS, STORY_ORDER} from '../data/redFlags.js';
import {GREEN_FLAGS} from '../data/greenFlags.js';
import {MOVE_VISUALS, moveVisualFor} from '../data/moveVisuals.js';
import {EXTRA_MOVE_VISUALS, SUPPORT_PROPS} from '../data/moveVisualsExtra.js';
import {extraGlow} from '../js/battle/propsExtra.js';
import {friendsGlow} from '../js/battle/propsFriends.js';
import {redFlagsGlow} from '../js/battle/propsRedFlags.js';
import {redFlagsGlow2} from '../js/battle/propsRedFlags2.js';

const stub = {canvasTex: () => null, glow(){}, rrect(){}, heartPath(){}, neon(){}};
const FIRST_EIGHT = ['phone_projectile', 'receipts_projectile', 'love_bomb', 'pattern_chain', 'algorithm_halo', 'evan_mask', 'boundary_flag', 'boundary_barrier'];
const DRAWN = new Set([...FIRST_EIGHT, ...[extraGlow, friendsGlow, redFlagsGlow, redFlagsGlow2].flatMap(f => Object.keys(f(stub)))]);
const MODES = ['throw', 'lob', 'plant', 'wave', 'orbit', 'trap', 'rise', 'swarm', 'hold'];
const HOLDS = ['front', 'side', 'head'];
const kindOf = m => (m.kind === 'guard' || m.kind === 'heal') ? 'guard' : 'attack';
// the prop a move is known by: its main prop, or Evan's giant mask
const mainProp = spec => spec && (spec.prop ? spec.prop.file : spec.giantMask ? 'giant evan_mask' : null);

test('no prop is drawn twice under one name', () => {
  const names = [extraGlow, friendsGlow, redFlagsGlow, redFlagsGlow2].flatMap(f => Object.keys(f(stub)));
  assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), []);
});

test('every playable character has five props: one for each regular move and one for the big move', () => {
  const short = [];
  for(const f of Object.values(ROSTER_BY_ID)){
    const id = f.base || f.id, kit = [...f.moves, f.big].filter(Boolean);
    const props = kit.map(m => mainProp(moveVisualFor(id, m.name, kindOf(m))));
    if(kit.length !== 5 || props.some(p => !p) || new Set(props).size !== 5) short.push(`${f.id}: ${kit.map((m, i) => `${m.name} = ${props[i]}`).join(' | ')}`);
  }
  assert.deepEqual(short, []);
});

test('every move in a story fight has visuals (ghost moves keep their own effect)', () => {
  const bare = [];
  for(const [id, e] of Object.entries(RED_FLAGS)) for(const m of e.moves) if(!m.ghost && !mainProp(moveVisualFor(id, m.name))) bare.push(`${id}: ${m.name}`);
  for(const [id, g] of Object.entries(GREEN_FLAGS)) if(!mainProp(moveVisualFor(id, g.attack))) bare.push(`${id}: ${g.attack}`);
  assert.deepEqual(bare, []);
});

test('every prop a move names is drawn, and every motion exists', () => {
  const bad = [];
  const check = (where, p) => { if(!p) return; if(!DRAWN.has(p.file)) bad.push(`${where}: no prop "${p.file}"`); if(p.mode && !MODES.includes(p.mode)) bad.push(`${where}: no motion "${p.mode}"`); if(p.mode === 'hold' && !HOLDS.includes(p.anchor)) bad.push(`${where}: hold has no place "${p.anchor}"`); };
  for(const [id, moves] of Object.entries(MOVE_VISUALS)) for(const [name, spec] of Object.entries(moves)){
    if(!spec || typeof spec !== 'object' || Array.isArray(spec) || name === 'ambient') continue;
    check(`${id} / ${name}`, spec.prop); check(`${id} / ${name}`, spec.also); if(spec.guard) check(`${id} / ${name} (guard)`, spec.guard.prop);
  }
  for(const [id, set] of Object.entries(SUPPORT_PROPS)) set.forEach(p => check(`support ${id}`, p));
  assert.deepEqual(bad, []);
});

test('every move in the extra table is a real move of that character', () => {
  const wrong = [];
  for(const [id, moves] of Object.entries(EXTRA_MOVE_VISUALS)){
    if(isRetired(id)) continue;   // a retired character's entries stay on file, unused (data/artAlias.js)
    const real = new Set([...(RED_FLAGS[id] ? RED_FLAGS[id].moves.map(m => m.name) : []), ...(GREEN_FLAGS[id] ? [GREEN_FLAGS[id].attack] : []),
      ...Object.values(ROSTER_BY_ID).filter(f => (f.base || f.id) === id).flatMap(f => [...f.moves, f.big].filter(Boolean).map(m => m.name))]);
    for(const name of Object.keys(moves)) if(!real.has(name)) wrong.push(`${id}: ${name}`);
  }
  assert.deepEqual(wrong, []);
});

test('each of Amy\'s five friends has two support props', () => {
  for(const id of ['malik', 'min', 'jade', 'chloe', 'mia']) assert.equal((SUPPORT_PROPS[id] || []).length, 2, id);
});

test('a retired character is in no list the player can reach', () => {
  for(const id of RETIRED){
    assert.ok(!STORY_ORDER.includes(id), id + ' is still in the story order');
    assert.ok(!ROSTER_BY_ID[id], id + ' is still in the Versus roster');
    assert.ok(RED_FLAGS[id], id + ': the record itself stays on file');
  }
});
