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
// Characters not measured yet (the villains, Goddess Amy, The Pattern) keep the old fit-to-box sizing.
import {heightCm} from './characterHeights.js';
import {TALK_FACES} from './talkFaces.js';

const AMY_CM = 163, EYE_TO_CHIN_CM = 11.5;
const [AMY_EYE, AMY_CHIN] = TALK_FACES.amy.neutral;
const AMY_EC = AMY_CHIN - AMY_EYE;   // Amy's neutral fills her box, so these are also fractions of the box

// [eye, chin] for one portrait file of one character, or null if not measured
export function faceOf(id, src){
  const faces = TALK_FACES[id];
  if(!faces || !src) return null;
  const name = decodeURIComponent(String(src).split('/').pop() || '').replace(/\.webp$/, '');
  return faces[name] || null;
}

// {height, top} as fractions of the portrait box's height (the box bottom is the top edge of the
// dialogue box), or null for portraits that keep the old sizing.
// headroom: how much screen there is above the box (in box heights) before the top bar. On a short
// screen (a phone on its side) a tall person stands only as tall as fits, so no one loses their head.
export function talkFrame(id, src, headroom = Infinity){
  const f = faceOf(id, src);
  if(!f) return null;
  const [eye, chin] = f, ec = chin - eye, below = 1 - eye;
  const cm = heightCm(id);
  let h = (AMY_EC / ec) * Math.sqrt(cm / AMY_CM);                 // image height, in box heights
  let eyeY = AMY_EYE - ((cm - AMY_CM) / EYE_TO_CHIN_CM) * AMY_EC;   // where their eyes go in the box
  if(eyeY + below * h < 1){                  // the art would stop short of the dialogue box
    eyeY = Math.min(AMY_EYE, 1 - below * h); // stand less tall...
    if(eyeY + below * h < 1) h = (1 - eyeY) / below;   // ...and only then draw a little bigger
  }
  const hairTop = eyeY - 1.9 * ec * h;       // top of the head, with a little hair, above the eye line
  if(hairTop < -headroom) eyeY = Math.min(Math.max(AMY_EYE, eyeY), eyeY + (-headroom - hairTop));
  return {height: h, top: eyeY - eye * h};
}

// Apply to an <img> inside a portrait box (absolute, centred). Unmeasured portraits: old styles.
export function applyTalkFrame(img, id, src = img.getAttribute('src') || img.src, box = img.parentElement){
  let headroom = Infinity;
  const bar = document.getElementById('topBar');
  if(box && bar){
    const b = box.getBoundingClientRect();
    if(b.height > 0) headroom = (b.top - bar.getBoundingClientRect().bottom) / b.height;   // negative: the box starts under the bar
  }
  const fr = talkFrame(id, src, headroom), s = img.style;
  if(!fr){
    ['position', 'left', 'top', 'height', 'width', 'maxHeight', 'maxWidth', 'transform'].forEach(k => s[k] = '');
    img.classList.remove('framed-face'); return;
  }
  img.classList.add('framed-face');
  s.position = 'absolute'; s.left = '50%'; s.transform = 'translateX(-50%)';
  s.height = (fr.height * 100).toFixed(2) + '%'; s.top = (fr.top * 100).toFixed(2) + '%';
  s.width = 'auto'; s.maxHeight = 'none'; s.maxWidth = 'none';
}
