// Draws everyone Amy talks to at her scale, standing at a natural height next to her (Amber, Dec 11
// 2026: "sizing / perspective should be similar to Amy. It should look natural").
//
// Before this, every portrait was stretched to the height of its box, so how big someone's head
// looked depended on how their art happened to be cropped: James, Xavier and Malik came out as big
// close-ups, Val, Sabrina, Eli and Christy as small figures with tiny heads.
//
// data/talkFaces.js (tools/measure_talk_faces.py) has the eye line and chin of every portrait image.
// Amy's neutral portrait is the reference: it fills her box, and everyone else is fitted to it.
//   - head size: eye-to-chin matches Amy's, a little bigger for taller people (square root of the
//     height ratio: a 6'1" man's head is ~7% bigger than Amy's, not 14%)
//   - eye line: raised (or lowered) by the real height difference in data/characterHeights.js,
//     with Amy's own face as the ruler (eye to chin is about 11.5 cm on an adult)
//   - the art must still reach the dialogue box: if a portrait is cut too high (Malik's set is a
//     bust), he stands less tall rather than float, and only as a last resort is drawn a bit bigger.
// Each expression image has its own numbers, so changing expression never changes anyone's size.
// Dec 14: on top of that, data/artFit.js evens out head sizes between the wide-faced and narrow-faced drawing styles.
// Characters not measured yet (the villains, Goddess Amy, The Pattern) keep the old fit-to-box sizing.
import {heightCm} from './characterHeights.js';
import {TALK_FACES} from './talkFaces.js';
import {headFit} from './artFit.js';

const AMY_CM = 163, EYE_TO_CHIN_CM = 11.5;
// Where Amy's eyes and chin sit in her portrait box (fractions of its height). These were read from her neutral picture,
// which fills the box exactly; they are fixed numbers now so that taller art for her (Amber, Dec 13: "Amy needs bigger
// sprites... that also cover more of the screen like everybody else") keeps her face, and everyone fitted to it, where
// it is, with the extra body continuing behind the dialogue box.
const AMY_EYE = 0.4201, AMY_CHIN = 0.554;
const AMY_EC = AMY_CHIN - AMY_EYE;

// The two bosses are not fitted to Amy's scale. The Algorithm is 7'6" and The Pattern 10': at her scale their chests
// would start above the top of the screen. They LOOM instead: the top of the figure goes just under the top bar and
// the picture is drawn big enough that its `show` row sits on the dialogue box, so the same amount of each boss is
// always in view and the body does not move when the mood (and with it the tilt of the head) changes.
//   top: where the figure starts in the picture   show: the row that sits on the box   (fractions of the picture's height)
//   aspect: picture width / height, to keep a boss from growing wider than his side of a narrow screen
const LOOM = {algorithm: {top: 0.19, show: 0.80, aspect: 576 / 752}, pattern: {top: 0.11, show: 0.74, aspect: 576 / 752}};
const LOOM_ROOM = 0.8;   // never use more than this much of the space above the portrait box (in box heights)
function loomFrame(L, headroom, box){
  const room = Math.min(headroom, LOOM_ROOM) - 0.02;                         // head top this far above the portrait box
  let h = (1 + room) / (L.show - L.top);
  const b = box && box.getBoundingClientRect();
  if(b && b.height > 0){                                                     // a phone held upright: stay on his half
    const maxW = window.innerWidth * (window.innerWidth <= 820 ? 0.86 : 0.5);
    h = Math.min(h, maxW / (L.aspect * b.height));
  }
  // + LIFT: the pair is raised together afterwards (pairLift), which brings the head up to the bar
  return {height: h, top: 1 - L.show * h + LIFT};
}

// Measured by hand (Dec 25), as [eye line, chin] fractions like the generated file: the salon staff, whose pictures are scene
// sprites and so were never in the generated list, and Roman, whose leaning pose the tool could not match.
const HAND_FACES = {
  cherise: {cherise_awkward_smile: [0.2521, 0.3563], cherise_consult: [0.2396, 0.3469], cherise_delighted: [0.2458, 0.3625], cherise_excited: [0.2500, 0.3573], cherise_happy: [0.2500, 0.3573], cherise_love: [0.2604, 0.3646], cherise_phone: [0.2604, 0.3594], cherise_playful: [0.2521, 0.3552], cherise_question: [0.2604, 0.3594], cherise_reveal: [0.2500, 0.3490], cherise_shock: [0.2469, 0.3646], cherise_tea: [0.2760, 0.3979], cherise_welcome: [0.2500, 0.3542]},
  cameron: {cameron_amused: [0.1729, 0.2896], cameron_curious: [0.1906, 0.3052], cameron_deadpan: [0.1698, 0.2823], cameron_delighted: [0.1740, 0.2865], cameron_phone: [0.1781, 0.2917], cameron_shock: [0.1677, 0.2896], cameron_tea: [0.2167, 0.3229], cameron_wash: [0.1750, 0.2865], cameron_welcome: [0.1677, 0.2792]},
  roman_industry_mystery: {neutral: [0.2224, 0.3479]}
};

// [eye, chin] for one portrait file of one character, or null if not measured
export function faceOf(id, src){
  const faces = HAND_FACES[id] || TALK_FACES[id];
  if(!faces || !src) return null;
  const name = decodeURIComponent(String(src).split('/').pop() || '').replace(/\.webp$/, '');
  return faces[name] || null;
}

// {height, top} as fractions of the portrait box's height (the box bottom is the top edge of the
// dialogue box), or null for portraits that keep the old sizing.
// headroom: how much screen there is above the box (in box heights) before the top bar. On a short
// screen (a phone on its side) a tall person stands only as tall as fits, so no one loses their head.
export function talkFrame(id, src, headroom = Infinity, box = null){
  const f = faceOf(id, src);
  if(!f) return null;
  if(LOOM[id]) return loomFrame(LOOM[id], headroom, box);
  const [eye, chin] = f, ec = chin - eye, below = 1 - eye;
  const cm = heightCm(id);
  // headFit: narrow, realistic faces are drawn a little bigger so every face covers about the same area as Amy's (data/artFit.js)
  let h = (AMY_EC / ec) * Math.sqrt(cm / AMY_CM) * headFit(id);   // image height, in box heights
  let eyeY = AMY_EYE - ((cm - AMY_CM) / EYE_TO_CHIN_CM) * AMY_EC;   // where their eyes go in the box
  if(eyeY + below * h < 1){                  // the art would stop short of the dialogue box
    eyeY = Math.min(AMY_EYE, 1 - below * h); // stand less tall...
    if(eyeY + below * h < 1) h = (1 - eyeY) / below;   // ...and only then draw a little bigger
  }
  const hairTop = eyeY - 1.9 * ec * h;       // top of the head, with a little hair, above the eye line
  if(hairTop < -headroom) eyeY = Math.min(Math.max(AMY_EYE, eyeY), eyeY + (-headroom - hairTop));
  return {height: h, top: eyeY - eye * h};
}

// How far a portrait can be raised (in box heights) before its art stops reaching far enough down or its top goes
// under the top bar. 0 for a bust that ends at the box (Malik's) and on short screens.
// reach: how far down the art must still come (1 = the top edge of the dialogue box).
export function liftRoom(id, src, headroom = Infinity, reach = 1.02){
  const f = faceOf(id, src), fr = talkFrame(id, src, headroom);
  if(!f || !fr) return 0;
  if(LOOM[id]) return LIFT;                  // a looming boss is placed with the full lift already allowed for
  const [eye, chin] = f;
  const top = Math.min(fr.top, fr.top + (eye - 1.9 * (chin - eye)) * fr.height);   // top of the picture or of the hair, whichever is higher
  return Math.max(0, Math.min(fr.top + fr.height - reach, top + headroom - 0.02));
}
// A portrait wholly behind the dialogue box only has to reach its top edge. One that shows beside the box (a wide
// screen: the box is at most 1160 px wide) has to run well down into the shaded foot of the screen, or its cut edge
// would hang in view.
function reachNeeded(box){
  const d = document.getElementById('vnActiveBox');
  if(!d || !box) return 1.02;
  const b = box.getBoundingClientRect(), r = d.getBoundingClientRect();
  if(!b.height || (b.left >= r.left - 4 && b.right <= r.right + 4)) return 1.02;
  return 1 + 0.62 * r.height / b.height;
}

// The pair is raised together (Dec 13). With Amy drawn head to boots, lifting both speakers by the same amount shows
// her waist and belt above the dialogue box instead of cutting her at the chest, and keeps everyone's eye line where
// it was relative to hers. The lift is the same for both, so it is capped by whichever has less room; a portrait with
// no measured face can't be lifted, so its partner isn't either.
const LIFT = 0.15;                 // of the portrait box's height (about 58 px on a 720-px-tall screen)
const pair = {amy: null, other: null};
function headroomOf(box){
  const bar = document.getElementById('topBar');
  if(!box || !bar) return Infinity;
  const b = box.getBoundingClientRect();
  return b.height > 0 ? (b.top - bar.getBoundingClientRect().bottom) / b.height : Infinity;   // negative: the box starts under the bar
}
function place(e, lift){
  const {img, id, src, box} = e, fr = talkFrame(id, src, headroomOf(box), box), s = img.style;
  if(!fr){
    ['position', 'left', 'top', 'height', 'width', 'maxHeight', 'maxWidth', 'transform'].forEach(k => s[k] = '');
    img.classList.remove('framed-face'); return;
  }
  img.classList.add('framed-face');
  s.position = 'absolute'; s.left = '50%'; s.transform = 'translateX(-50%)';
  s.height = (fr.height * 100).toFixed(2) + '%'; s.top = ((fr.top - lift) * 100).toFixed(2) + '%';
  s.width = 'auto'; s.maxHeight = 'none'; s.maxWidth = 'none';
}
// the lift the portraits on screen share right now (0 when there is none to share)
export function pairLift(){
  const on = Object.values(pair).filter(e => e && e.img.isConnected);
  return on.length ? Math.min(LIFT, ...on.map(e => faceOf(e.id, e.src) ? liftRoom(e.id, e.src, headroomOf(e.box), reachNeeded(e.box)) : 0)) : 0;
}

// Apply to an <img> inside a portrait box (absolute, centred). Unmeasured portraits: old styles.
// Amy's box is #vnAmy; anything else is the person she is talking to. Placing one re-places the other, since the lift
// they share depends on both.
export function applyTalkFrame(img, id, src = img.getAttribute('src') || img.src, box = img.parentElement){
  pair[box && box.id === 'vnAmy' ? 'amy' : 'other'] = {img, id, src, box};
  for(const k of Object.keys(pair)) if(pair[k] && !pair[k].img.isConnected) pair[k] = null;
  const lift = pairLift();
  for(const e of Object.values(pair)) if(e) place(e, lift);
}
