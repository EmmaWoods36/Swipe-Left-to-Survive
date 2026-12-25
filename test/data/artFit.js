// Two small corrections that make the 2D conversation art look like one cast (Amber, Dec 14 2026: "their heads should
// be proportional to each other to make it look like they belong on screen together. And then some people's colors
// are more washed out than others... I want it to look cohesive.").
//
// The pictures come from different batches of art. Amy, Jade, Chloe, Mia and Christy are drawn with wide, big-eyed
// faces; the villains, Min, Xavier and James with narrow, realistic ones; Andrew, Malik, Camila and Ivy in between.
// The game sizes everyone by eye-to-chin, so at the same eye-to-chin a narrow face came out visibly smaller than a wide
// one, and the head counts for less on screen.
//
// HEAD_FIT: how much bigger than the eye-to-chin fit each character is drawn in conversation, so that faces cover about
// the same AREA as Amy's rather than only the same height. Amy is the reference (1). Narrow faces: 1.10. In between:
// 1.04 to 1.08. Three numbers also correct old measurements that were off (checked with the lines drawn over the
// pictures on Dec 14): Malik's chin was read too high, which drew him about 15% big; James's and Min's too low, which
// drew them 13% and 8% small.
// Dec 25 (Amber: "Why is Jade so much bigger?"): measured from the drawn faces at game size (pupils to the real chin),
// Jade, Val, Sabrina and Xavier came out 10-20% bigger than the rest, because their recorded chin lines sit too high.
export const HEAD_FIT = {
  amy: 1, jade: 0.87, chloe: 1, mia: 1, christy: 1.07,
  andrew: 1.04, malik: 0.94, min: 1.19, xavier: 1.00, val: 0.91, sabrina: 0.95, james: 1.26,
  camila_reyes: 1.05, ivy_mercer: 1.08
};
const NARROW = 1.10;   // every other villain
export const headFit = id => HEAD_FIT[id] ?? NARROW;

// ART_GRADE: [brightness, colour, contrast] for each character's conversation pictures, applied as a filter in the game
// (the files are untouched). Built by tools/build_art_grade.py from the pictures themselves: the colour of each
// character's skin is measured and brought most of the way to one level for the whole cast (0.66 on a 0-1 scale; Amy is
// the most vivid at 0.82 and is left alone, nobody is turned down). So the washed-out ones (Reggie, Julian, Victor,
// Ethan...) gain the most and the already vivid ones nothing. Brightness is NOT matched per character: that would
// lighten the darker-skinned characters. The villains' sets, which are painted darker as a whole, all get the same
// small lift in brightness and contrast.
export {ART_GRADE} from './artGrade.generated.js';
