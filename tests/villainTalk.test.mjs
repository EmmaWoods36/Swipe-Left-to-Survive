// The villains' conversation sets (Dec 14 2026): every picture a set names is on disk and has its face measurements,
// every tagged line is a line the villains really say, and the tags only use moods a set has.
//   node --test tests/villainTalk.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {VILLAIN_TALK_SETS, VILLAIN_MOOD_ALIAS, VILLAIN_LINE_MOODS} from '../data/villainTalkSets.js';
import {TALK_FACES} from '../data/talkFaces.js';
import {RED_FLAGS} from '../data/redFlags.js';
import {isRetired} from '../data/artAlias.js';
import {EYE_STRIPS, EYE_STRIP_ROLES, stripFacing} from '../data/eyeStrips.js';

const root = new URL('../', import.meta.url);
const MOODS = ['neutral', 'smug', 'menacing', 'upset', 'defeated', 'triumphant'];

test('every villain in play has a full set, and every picture exists and is measured', () => {
  const want = Object.keys(RED_FLAGS).filter(id => !isRetired(id) && !['algorithm', 'pattern'].includes(id)).sort();
  assert.deepEqual(Object.keys(VILLAIN_TALK_SETS).sort(), want);
  for(const [id, set] of Object.entries(VILLAIN_TALK_SETS)){
    assert.deepEqual(Object.keys(set), MOODS, id);
    for(const [mood, file] of Object.entries(set)){
      assert.ok(fs.existsSync(new URL(file, root)), `${id} ${mood}: ${file} is missing`);
      const name = file.split('/').pop().replace(/\.webp$/, '');
      const row = TALK_FACES[id] && TALK_FACES[id][name];
      assert.ok(row && row[1] > row[0] && row[0] > 0 && row[1] < 1, `${id} ${mood}: no face measurements for ${name}`);
    }
  }
});

test('the usual moods point at moods a set has', () => {
  for(const as of Object.values(VILLAIN_MOOD_ALIAS)) assert.ok(MOODS.includes(as), as);
});

test('every tagged line is really in the villains\' scenes, with a mood the set has', () => {
  const scenes = fs.readFileSync(new URL('js/scenes/redFlagScenes.js', root), 'utf8').replace(/\\'/g, "'");
  for(const [id, lines] of Object.entries(VILLAIN_LINE_MOODS)){
    assert.ok(VILLAIN_TALK_SETS[id], id);
    for(const [text, mood] of Object.entries(lines)){
      assert.ok(MOODS.includes(mood), `${id}: "${mood}" is not a mood of the set`);
      assert.ok(scenes.includes(text), `${id}: tagged line not found in the scenes: ${text}`);
    }
  }
});

test('every cut-in the game names exists, and only strips checked as right-facing are listed so', () => {
  const all = new Set([...Object.values(EYE_STRIPS).flat(), ...Object.values(EYE_STRIP_ROLES).flatMap(r => [...(r.vs || []), ...(r.special || [])])]);
  for(const u of all) assert.ok(fs.existsSync(new URL(u, root)), u + ' is missing');
  const right = [...all].filter(u => stripFacing(u) === 'R').map(u => u.split('/').pop()).sort();
  assert.deepEqual(right, ['amy_vs.webp', 'jade.webp', 'malik.webp', 'min.webp', 'two_am_3_red.webp']);
});

test('every fighter on the pick screen has a conversation picture for their card', async () => {
  const {CARD_PORTRAITS} = await import('../data/cardPortraits.js');
  const {VERSUS_ROSTER} = await import('../data/versusRoster.js');
  for(const f of VERSUS_ROSTER){
    const c = CARD_PORTRAITS[f.id] || CARD_PORTRAITS[f.base];
    assert.ok(c, `${f.id}: no card picture`);
    assert.ok(fs.existsSync(new URL(c.src, root)), `${f.id}: ${c.src} is missing`);
    assert.ok(c.h > 80 && c.h < 260, `${f.id}: card picture height ${c.h}% looks wrong`);
  }
});
