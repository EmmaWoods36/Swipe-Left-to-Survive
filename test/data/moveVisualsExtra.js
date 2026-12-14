// Move visuals: which prop each move uses (Amber, Dec 13-14: "Lots of props needed for sure" ... "MAKE DA PROPS" ...
// "each playable character should probably have 5 props. 4 for regular moves and the 5th one is their big move...
// Just need more variety is all").
//
// Same format as data/moveVisuals.js, which merges this table in. Keys are the EXACT existing move names; nothing is
// renamed and no battle numbers change. The props are drawn in js/battle/props*.js.
//
// The rule this file follows: in a character's Versus set (four moves and the big one) every move has its OWN prop,
// five different props per character, and the props are that character's as far as possible. The three moves every
// red flag shares in Versus (Mixed Signals, Deflect Accountability, "I've Been Going Through a Lot") get a different
// prop for each man or woman: Terrence hides behind a pizza box, Connor behind a shield, Derrick behind a rubber
// chicken. tests/moveProps.test.mjs checks the rule.
//
// Fields beyond the original format:
//   label  words written on the prop, [English, Japanese] (a speech bubble's line, the stamp on a sheet of paper)
//   still  the prop stays upright instead of tumbling, so its words can be read (and a couch lands like a couch)
//   stand  a planted prop stands with its foot on the floor (without it, it is centred on the floor line like the flag)
// and two motions: mode 'swarm' = the props circle the TARGET and close in ('orbit' circles the one who made them);
// mode 'hold' = the one who made it keeps it with them: anchor 'front' (a shield in front of the chest), 'side'
// (floating at their shoulder, away from the opponent) or 'head' (on top of the head).
//
// Sizes are in stage units (a fighter is about 1.7 tall). These props are larger than the first eight on purpose:
// most of them carry words, and at the first set's size the words could not be read from the fight camera.
//
// Where a move has battle text in data/redFlags.js the prop follows it (quoted beside the move).
const T = {start: 0.36, impact: 0.3};                      // an overhand Throw lets go about 0.36 s in
const SIG = {impact: 0.9, recovery: 1.6};                  // the Flourish
const DEFLECT = 'Deflect Accountability', LOT = '“I’ve Been Going Through a Lot”', MIXED = 'Mixed Signals';
const say = (en, ja, extra = {}) => ({file: 'bubble', mode: 'throw', anchor: 'hand', size: 0.9, still: true, label: [en, ja], ...extra});
const sheet = (en, ja, extra = {}) => ({file: 'paper', mode: 'throw', anchor: 'hand', size: 0.72, still: true, label: [en, ja], ...extra});
// a guard: the fighter holds the prop up in front of them
const front = (file, size = 1, extra = {}) => ({clip: 'guard', markers: {impact: 0.2, recovery: 1.0}, prop: {file, mode: 'hold', anchor: 'front', size, still: true, ...extra}});
// a heal: the prop floats at the fighter's shoulder, on the side away from the opponent
const beside = (file, size = 0.8, extra = {}) => ({clip: 'guard', markers: {impact: 0.2, recovery: 1.1}, prop: {file, mode: 'hold', anchor: 'side', size, still: true, ...extra}});
// a heal or guard where a few small props circle the fighter
const around = (file, size = 0.5, count = 2, extra = {}) => ({clip: 'guard', prop: {file, mode: 'orbit', anchor: 'chest', size, count, still: true, ...extra}});

export const EXTRA_MOVE_VISUALS = {
  // ================= Amy's friends =================
  // Malik (friend), and Malik as a green flag: same model, so one entry
  malik: {
    'Be So For Real': {clip: 'punch', markers: {impact: 0.3}, prop: say('be so for real', 'マジで言ってる？', {color: '#4aa8ff'}), vfx: {impact: '#4aa8ff'}},
    'Reality Check': {clip: 'cast', markers: {impact: 0.5, recovery: 1.2}, prop: {file: 'mirror', mode: 'trap', anchor: 'target', size: 1.2, still: true, color: '#4aa8ff'}, vfx: {impact: '#4aa8ff'}},
    'Walk You to Your Car': front('keyfob', 0.85, {color: '#4aa8ff'}),
    'Bro Code Breaker': {clip: 'cast', markers: {impact: 0.4}, prop: sheet('BRO CODE', 'ブロコード', {count: 3, color: '#4aa8ff'}), vfx: {impact: '#4aa8ff'}},
    // start 0.8: the car pulls up as the camera comes back from his face, not while it is still on it
    'Pull Up Energy': {clip: 'signature', markers: {start: 0.8, impact: 0.5, recovery: 1.8}, prop: {file: 'car', mode: 'wave', size: 1.5}, also: say('I’m outside', '着いたよ', {color: '#4aa8ff'}), vfx: {impact: '#4aa8ff'}, camera: 'shake'},
    // green flag
    'Remembered Your Order': {clip: 'throw', markers: T, prop: {file: 'coffee', mode: 'lob', anchor: 'hand', size: 0.8, still: true}, vfx: {impact: '#ffcf8a'}},
    'Shows Up On Time': beside('watch', 0.8),
    'Plans the Whole Day': {clip: 'cast', markers: {impact: 0.4}, prop: {file: 'map', mode: 'throw', anchor: 'hand', size: 0.8, count: 2, still: true}, vfx: {impact: '#3fd47a'}},
    'Holds Your Bag': front('bag', 0.9),
    'Real Date Courage': {clip: 'signature', markers: SIG, prop: {file: 'rose', mode: 'lob', anchor: 'hand', size: 0.9, count: 3, still: true}, vfx: {impact: '#ff8fa8'}, camera: 'shake'}
  },
  min: {
    'Silent Side-Eye': {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'eye', mode: 'throw', anchor: 'hand', size: 0.72, still: true, color: '#b9a3ff'}, vfx: {impact: '#b9a3ff'}},
    'Read, No Reply': {clip: 'cast', markers: {impact: 0.4}, prop: {file: 'seen', mode: 'throw', anchor: 'hand', size: 0.7, count: 2, still: true}, vfx: {impact: '#5ad18b'}},
    'Quiet Presence': around('teacup', 0.5, 2, {color: '#b9a3ff'}),
    // the one word comes down ON her and stays a moment
    'One-Word Truth': {clip: 'cast', markers: {impact: 0.5, recovery: 1.3}, prop: {file: 'bubble', mode: 'trap', anchor: 'target', size: 1.2, still: true, color: '#b9a3ff', label: ['no.', '違う。']}, vfx: {impact: '#b9a3ff'}},
    'The Long Pause': {clip: 'signature', markers: {impact: 1.1, recovery: 1.9}, prop: {file: 'hourglass', mode: 'trap', anchor: 'target', size: 1.4, still: true}, vfx: {impact: '#b9a3ff'}, camera: 'closeUp'},
    // green flag
    'Remembers Everything': {clip: 'cast', markers: {impact: 0.4}, prop: {file: 'notebook', mode: 'throw', anchor: 'hand', size: 0.75, count: 2, still: true}, vfx: {impact: '#7fa8ff'}},
    'Texts Back Instantly': {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'phone_projectile', mode: 'throw', anchor: 'hand', size: 0.3, count: 3, color: '#3fd47a'}, vfx: {impact: '#3fd47a'}},
    'Soft Spot': front('teddy', 0.9),
    'Aquarium Tickets': {clip: 'throw', markers: T, prop: {file: 'ticket', mode: 'throw', anchor: 'hand', size: 0.55, count: 2, still: true, label: ['AQUARIUM', '水族館']}, vfx: {impact: '#5ad1ff'}},
    'Quiet Confession': {clip: 'signature', markers: SIG, prop: {file: 'letter', mode: 'throw', anchor: 'hand', size: 0.8, count: 3, still: true}, vfx: {impact: '#ff8fc8'}, camera: 'closeUp'}
  },
  mia: {
    'No.': {clip: 'punch', markers: {impact: 0.3}, prop: say('No.', 'やだ。', {color: '#ff9ec7'}), vfx: {impact: '#ff9ec7'}},
    'Absolutely Not': {clip: 'kick', markers: {impact: 0.3}, prop: {file: 'stop', mode: 'throw', anchor: 'hand', size: 0.95, still: true, label: ['NOPE', 'ムリ']}, vfx: {impact: '#e63946'}, camera: 'push'},
    'Boundary Wall': front('bricks', 1.15),
    'Snack Break': around('cupcake', 0.55, 3),
    'NO (Final Answer)': {clip: 'signature', markers: SIG, prop: {file: 'gavel', mode: 'trap', anchor: 'target', size: 1.3, still: true}, also: say('NO', 'ノー', {color: '#ff9ec7', size: 1.1, count: 2}), vfx: {impact: '#ff9ec7'}, camera: 'shake'},
    // green flag
    'Behave': {clip: 'punch', markers: {impact: 0.3}, prop: say('behave.', 'いい子に。', {color: '#ff9ec7'}), vfx: {impact: '#ff9ec7'}},
    'Matching Order': {clip: 'throw', markers: T, prop: {file: 'fries', mode: 'lob', anchor: 'hand', size: 0.72, count: 2, still: true}, vfx: {impact: '#ffcf4a'}},
    'Saved You Dessert': around('donut', 0.55, 2, {still: false}),
    'Corner Booth': {clip: 'guard', prop: {file: 'couch', mode: 'plant', anchor: 'ground', size: 1.21, stand: true, color: '#ff9ec7'}},
    'Behave for Dessert': {clip: 'signature', markers: SIG, prop: {file: 'cupcake', mode: 'lob', anchor: 'hand', size: 0.87, count: 3, still: true}, vfx: {impact: '#ff9ec7'}, camera: 'shake'}
  },
  // Jade and Chloe have their attacks in data/moveVisuals.js; this is the one Versus move of Jade's that had nothing
  jade: {
    'Hype Woman': front('megaphone', 0.9)
  },

  // ================= the green flags =================
  xavier: {
    'Thoughtful Recommendation': {clip: 'throw', markers: T, prop: {file: 'book', mode: 'lob', anchor: 'hand', size: 0.87, still: true}, vfx: {impact: '#7fa8ff'}},
    'Annotated Margins': {clip: 'cast', markers: {impact: 0.4}, prop: {file: 'pencil', mode: 'throw', anchor: 'hand', size: 0.8, count: 4}, vfx: {impact: '#ffcf4a'}},
    'Quiet Study Date': around('glasses', 0.4, 2),
    'Due Date Reminder': {clip: 'cast', markers: {impact: 0.5, recovery: 1.2}, prop: {file: 'stamp', mode: 'trap', anchor: 'target', size: 1.1, still: true, label: ['DUE', '返却日']}, vfx: {impact: '#e63946'}},
    'Planetarium Night': {clip: 'signature', markers: {impact: 0.8, recovery: 1.8}, prop: {file: 'star', mode: 'swarm', size: 0.5, count: 8}, vfx: {impact: '#fff3b0'}, camera: 'shake'}
  },
  james: {
    'Fries and Follow-Through': {clip: 'throw', markers: T, prop: {file: 'fries', mode: 'lob', anchor: 'hand', size: 0.87, still: true}, vfx: {impact: '#ffcf4a'}},
    'Texts When Home': {clip: 'cast', markers: {impact: 0.4}, prop: {file: 'phone_projectile', mode: 'throw', anchor: 'hand', size: 0.3, count: 2, color: '#5ad18b'}, vfx: {impact: '#5ad18b'}},
    'Designated Driver': front('wheel', 0.95),
    'Bar Trivia Sweep': {clip: 'cast', markers: {impact: 0.4}, prop: {file: 'bulb', mode: 'throw', anchor: 'hand', size: 0.75, count: 3, still: true}, vfx: {impact: '#ffe36b'}},
    'Movie Night Marathon': {clip: 'signature', markers: {impact: 0.9, recovery: 1.8}, prop: {file: 'popcorn', mode: 'lob', anchor: 'hand', size: 0.9, count: 3, still: true},
      also: {file: 'tv', mode: 'trap', anchor: 'target', size: 1.32, still: true, color: '#ffcf4a', label: ['MOVIE NIGHT', '映画ナイト']}, vfx: {impact: '#ffcf4a'}, camera: 'shake'}
  },
  andrew: {
    'Steady Pace': {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'stopwatch', mode: 'throw', anchor: 'hand', size: 0.75, still: true}, vfx: {impact: '#7fd3ff'}},
    'Sunday Jog': {clip: 'cast', markers: {impact: 0.4}, prop: {file: 'sneaker', mode: 'throw', anchor: 'hand', size: 0.55, count: 2}, vfx: {impact: '#5ad18b'}},
    'Extra Water Bottle': around('bottle', 0.7, 2),
    'Dog Park Charm': {clip: 'cast', markers: {impact: 0.6, recovery: 1.5}, prop: {file: 'paw', mode: 'swarm', size: 0.56, count: 6}, vfx: {impact: '#ffc58a'}},
    'A Reservation That Exists': {clip: 'signature', markers: {impact: 0.9, recovery: 1.6}, prop: {file: 'podium', mode: 'plant', anchor: 'ground', size: 1.65, stand: true, label: ['RESERVED', '予約席']},
      also: {file: 'cloche', mode: 'lob', anchor: 'hand', size: 1.02, still: true}, vfx: {impact: '#ffd36b'}, camera: 'shake'}
  },
  christy: {
    'Spa Date Invitation': {clip: 'throw', markers: T, prop: {file: 'letter', mode: 'throw', anchor: 'hand', size: 0.87, still: true, color: '#a8e6cf'}, vfx: {impact: '#a8e6cf'}},
    'Honest Compliment': {clip: 'punch', markers: {impact: 0.3}, prop: say('you look rested', '顔色いいね', {color: '#a8e6cf'}), vfx: {impact: '#a8e6cf'}},
    'Herbal Tea Calm': around('teacup', 0.52, 2),
    'Face Mask Truce': beside('cucumber', 0.5),
    'Full Spa Day': {clip: 'signature', markers: {impact: 0.9, recovery: 1.7}, prop: {file: 'cloud', mode: 'trap', anchor: 'target', size: 1.54, still: true, color: '#a8e6cf'},
      also: {file: 'candle', mode: 'lob', anchor: 'hand', size: 0.8, count: 2, still: true}, vfx: {impact: '#a8e6cf'}, camera: 'shake'}
  },

  // ================= the red flags =================
  // Jay, the 2 A.M. Summoner ("wyd" stays in data/moveVisuals.js)
  two_am: {
    'You Up?': {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'alarmclock', mode: 'throw', anchor: 'hand', size: 0.75, still: true}, vfx: {impact: '#9fb4ff'}},
    [DEFLECT]: front('pillow', 0.85),
    [LOT]: beside('ramen', 0.75),
    'Come Thru': {clip: 'cast', markers: {impact: 0.3, recovery: 1.3}, prop: {file: 'door', mode: 'plant', anchor: 'ground', size: 1.7, stand: true},
      also: {file: 'phone_projectile', mode: 'throw', anchor: 'hand', size: 0.32, count: 3}, vfx: {impact: '#9fb4ff'}, camera: 'shake'}
  },
  // Connor, the Preference Paladin
  preference: {
    'You Look Like Beyoncé': {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'magazine', mode: 'throw', anchor: 'hand', size: 0.85, still: true}, vfx: {impact: '#ff5ad8'}},
    'Preference Not Fetish': {clip: 'kick', markers: {impact: 0.3}, prop: say('just a preference', 'ただの好み', {color: '#ffcf6b', count: 2}), vfx: {impact: '#ffcf6b'}},
    [DEFLECT]: front('shield', 1.05),
    [LOT]: beside('violin', 0.95),
    // "A compliment tried to wear racism as cologne." / "The chain rattled."
    'Exotic Compliment Chain': {clip: 'signature', markers: SIG, prop: {file: 'cologne', mode: 'throw', anchor: 'hand', size: 0.87, count: 2},
      also: {file: 'pattern_chain', mode: 'rise', anchor: 'target', size: 1.6, count: 3, color: '#ffcf6b'}, vfx: {impact: '#ffcf6b'}, camera: 'shake'}
  },
  // Terrence, the House Date Economist
  house_date: {
    // "The couch was presented like a Michelin-star experience."
    'Come Over Instead': {clip: 'cast', markers: {impact: 0.5, recovery: 1.2}, prop: {file: 'couch', mode: 'trap', anchor: 'target', size: 1.38, still: true}, vfx: {impact: '#9a7bd6'}, camera: 'push'},
    [MIXED]: {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'remote', mode: 'throw', anchor: 'hand', size: 0.85, count: 2}, vfx: {impact: '#ff5a6e'}},
    [DEFLECT]: front('pizza', 0.95),
    [LOT]: beside('piggybank', 0.75),
    // "Amy audited the offer. ROI was negative."
    'Bare Minimum Audit': {clip: 'signature', markers: SIG, prop: {file: 'clipboard', mode: 'throw', anchor: 'hand', size: 0.8, count: 4, still: true},
      also: {file: 'couch', mode: 'trap', anchor: 'target', size: 1.1, still: true}, vfx: {impact: '#ff5a6e'}, camera: 'shake'}
  },
  // Joey, the Broke Balladeer
  broke_dreamer: {
    // "He offered future potential as present rent."
    'Invest in Me Emotionally': {clip: 'punch', markers: {impact: 0.3}, prop: sheet('IOU', '借用書', {count: 2}), vfx: {impact: '#ffb347'}},
    // "He sang her a sweet song."
    'Charming Distraction': {clip: 'cast', markers: {impact: 0.4}, prop: {file: 'note', mode: 'throw', anchor: 'hand', size: 0.61, count: 5}, vfx: {impact: '#ff8fc8'}},
    [DEFLECT]: front('vinyl', 0.95, {still: false}),
    [LOT]: beside('tipjar', 0.8),
    'You Don’t Support Dreams': {clip: 'signature', markers: {start: 0.8, impact: 0.5, recovery: 1.8}, prop: {file: 'guitar', mode: 'wave', size: 1.43},
      also: {file: 'note', mode: 'throw', anchor: 'hand', size: 0.58, count: 4, color: '#ffb347'}, vfx: {impact: '#ffb347'}, camera: 'shake'}
  },
  // Marquis, the Low-Key Millionaire
  millionaire: {
    // "The flex was not subtle."
    'Subtle Flex': {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'watch', mode: 'throw', anchor: 'hand', size: 0.87, still: true}, vfx: {impact: '#ffd36b'}},
    [MIXED]: {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'wallet', mode: 'throw', anchor: 'hand', size: 0.75, still: true}, vfx: {impact: '#b9793f'}},
    [DEFLECT]: front('sunglasses', 0.55),
    [LOT]: beside('champagne', 0.95),
    // "The luxury whispered and then asked to split fries."
    'Fake Quiet Luxury': {clip: 'signature', markers: SIG, prop: {file: 'card', mode: 'lob', anchor: 'hand', size: 1.09, count: 2, still: true, label: ['DECLINED', '利用不可']},
      also: {file: 'cash', mode: 'throw', anchor: 'hand', size: 0.72, count: 3}, vfx: {impact: '#ffd36b'}, camera: 'shake'}
  },
  // Ethan, the Experimental Coworker
  coworker: {
    'Work Wife Wink': {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'mug', mode: 'throw', anchor: 'hand', size: 0.8, still: true, label: ['work wife', '職場妻']}, vfx: {impact: '#ffcf6b'}},
    // "The notification arrived after business hours and before common sense."
    'After-Hours Slack': {clip: 'cast', markers: {impact: 0.3}, prop: {file: 'phone_projectile', mode: 'throw', anchor: 'hand', size: 0.32, count: 3, color: '#8f6bff'}, vfx: {impact: '#8f6bff'}},
    [DEFLECT]: front('briefcase', 0.9),
    [LOT]: beside('battery', 0.5),
    // "The compliance poster tried its best."
    'HR Poster Peels Off': {clip: 'signature', markers: SIG, prop: {file: 'paper', mode: 'trap', anchor: 'target', size: 1.43, still: true, label: ['HR', '人事']}, vfx: {impact: '#ff5a6e'}, camera: 'shake'},
    // story fight only
    // "Compliments and cocktails, aimed at her defenses."
    'Happy Hour Hunter': {clip: 'throw', markers: T, prop: {file: 'cocktail', mode: 'lob', anchor: 'hand', size: 0.8, count: 2}, vfx: {impact: '#ff8fc8'}},
    'Compliment Fishing': {clip: 'cast', markers: {impact: 0.45}, prop: {file: 'hook', mode: 'throw', anchor: 'hand', size: 1.02, still: true}, vfx: {impact: '#cfd8ff'}},
    // "Policies don't apply to him. He said so."
    'HR Risk Ignored': {clip: 'kick', markers: {impact: 0.3}, prop: {file: 'stamp', mode: 'throw', anchor: 'hand', size: 0.8, count: 2, still: true, label: ['IGNORED', '無視']}, vfx: {impact: '#ff5a6e'}}
  },
  // Reggie, True Crime Date
  body_bag: {
    // "Amy heard the sound and chose life."
    'Trunk Click': {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'keyfob', mode: 'throw', anchor: 'hand', size: 0.8, still: true}, vfx: {impact: '#ff3b3b'}, camera: 'push'},
    [MIXED]: {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'flashlight', mode: 'throw', anchor: 'hand', size: 0.6, still: true}, vfx: {impact: '#fff3b0'}},
    [DEFLECT]: front('corkboard', 1.0),
    [LOT]: beside('headphones', 0.8),
    // "“She thought it was just a bad date...” Not today."
    'Dateline Cold Open': {clip: 'signature', markers: {impact: 0.9, recovery: 1.9}, prop: {file: 'tv', mode: 'trap', anchor: 'target', size: 1.38, still: true, label: ['COLD OPEN', 'コールドオープン']},
      also: {file: 'tape', mode: 'swarm', size: 0.48, count: 3, still: true}, vfx: {impact: '#ff3b3b'}, camera: 'shake'}
  },
  // Derrick, Dark Humor Guy
  dark_humor: {
    // "The joke hid a blade and then blamed Amy for seeing it."
    'Just Kidding': {clip: 'punch', markers: {impact: 0.3}, prop: say('jk', '冗談', {color: '#c77dff', count: 2}), vfx: {impact: '#c77dff'}},
    [MIXED]: {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'whoopee', mode: 'throw', anchor: 'hand', size: 0.75, still: true, label: ['PFFT', 'ブー']}, vfx: {impact: '#ff7fb5'}},
    [DEFLECT]: front('chicken', 1.1),
    [LOT]: beside('drum', 0.8),
    // "If Amy laughed, it was a joke. If she did not, she was the problem."
    'Schrödinger’s Threat': {clip: 'signature', markers: {impact: 0.9, recovery: 1.8}, prop: {file: 'box', mode: 'trap', anchor: 'target', size: 1.21, still: true},
      also: say('jk?', '冗談？', {color: '#c77dff', count: 3}), vfx: {impact: '#c77dff'}, camera: 'shake'}
  },
  // Victor, the Old Young-Girl Guy
  old_young: {
    // "The compliment aged badly before it finished loading."
    'Mature For Your Age': {clip: 'punch', markers: {impact: 0.3}, prop: say('so mature', '大人っぽいね', {color: '#d9b48a'}), vfx: {impact: '#d9b48a'}},
    // "He ordered the steak. She ordered water. “Let’s just split it.”"
    'Split Bill': {clip: 'throw', markers: T, prop: sheet('BILL ÷2', '割り勘', {count: 2}), vfx: {impact: '#fff3c4'}},
    [DEFLECT]: front('golfclub', 1.3),
    [LOT]: beside('polaroid', 0.8),
    // "Amy refused to become decoration for his identity crisis."
    'Midlife Trophy Case': {clip: 'signature', markers: {impact: 0.9, recovery: 1.8}, prop: {file: 'trophy', mode: 'rise', anchor: 'target', size: 1.05, count: 4}, vfx: {impact: '#ffd36b'}, camera: 'shake'},
    // story fight only: "“I’ve been doing this since before you were born.”"
    'Age Gap': {clip: 'cast', markers: {impact: 0.5}, prop: {file: 'cake', mode: 'lob', anchor: 'hand', size: 1.09, still: true}, vfx: {impact: '#ff9ec7'}}
  },
  // Lucien Moreau, Reservation Mirage
  lucien_reservation_mirage: {
    // "The reservation shimmered. The table did not exist."
    'Reservation Mirage': {clip: 'cast', markers: {impact: 0.5, recovery: 1.2}, prop: {file: 'cloche', mode: 'trap', anchor: 'target', size: 1.1, still: true}, vfx: {impact: '#e9d9ff'}},
    // "“I know the owner.” The owner did not know him."
    'Luxury Lie': {clip: 'throw', markers: T, prop: {file: 'wine', mode: 'lob', anchor: 'hand', size: 0.95, count: 2, still: true}, vfx: {impact: '#b0183f'}},
    [DEFLECT]: front('menu', 1.0),
    [LOT]: beside('candle', 0.9),
    // "The host stand became a portal to excuses."
    'Vanishing Host Stand': {clip: 'signature', markers: {impact: 0.9, recovery: 1.5}, prop: {file: 'podium', mode: 'plant', anchor: 'ground', size: 1.65, stand: true, label: ['RESERVED', '予約席']},
      also: {file: 'cloud', mode: 'wave', size: 1.65, color: '#cbb6ff'}, vfx: {impact: '#cbb6ff'}, camera: 'shake'},
    // story fight only: "“We never said Friday.” They said Friday."
    'Gaslight Gourmet': {clip: 'cast', markers: {impact: 0.4}, prop: {file: 'lamp', mode: 'throw', anchor: 'hand', size: 0.87, count: 2, still: true}, vfx: {impact: '#ffb347'}}
  },
  // Roman Vega, Industry Mystery
  roman_industry_mystery: {
    // "He turned unemployment into classified information."
    'NDA Flirt': {clip: 'punch', markers: {impact: 0.3}, prop: sheet('NDA', '秘密保持', {count: 2}), vfx: {impact: '#ff5a6e'}},
    // "Bottle service as a personality."
    'Money Flex': {clip: 'throw', markers: T, prop: {file: 'cash', mode: 'lob', anchor: 'hand', size: 0.8, count: 3}, vfx: {impact: '#5fbf7a'}},
    [DEFLECT]: front('rope', 0.85, {label: ['VIP', 'VIP']}),
    [LOT]: beside('clapper', 0.8, {label: ['TAKE 2', 'テイク2']}),
    // "Roman mistook discomfort for awe."
    'I Broke Her': {clip: 'signature', markers: SIG, prop: {file: 'eye', mode: 'swarm', size: 0.56, count: 5, still: true, color: '#ff4040'},
      also: {file: 'boundary_barrier', mode: 'wave', size: 1.8, color: '#ff4040'}, vfx: {impact: '#ff4040'}, camera: 'shake'},
    // story fight only: "He knew things about Amy she never told him."
    'Creepy Confidence': {clip: 'cast', markers: {impact: 0.6, recovery: 1.5}, prop: {file: 'magnifier', mode: 'swarm', size: 0.55, count: 3, still: true, color: '#b06bff'}, vfx: {impact: '#b06bff'}}
  },
  // Blake Sterling, the Disruptor
  blake_disruptor: {
    // "Buzzwords spawned in the air like mosquitoes."
    'Blockchain Monologue': {clip: 'cast', markers: {impact: 0.6, recovery: 1.5}, prop: {file: 'coin', mode: 'swarm', size: 0.5, count: 6}, vfx: {impact: '#ffd36b'}},
    // "A five-year roadmap for the relationship. Pre-seed."
    'Future Fake': {clip: 'punch', markers: {impact: 0.3}, prop: sheet('5-YR PLAN', '5か年計画', {count: 2, color: '#5ad1ff'}), vfx: {impact: '#5ad1ff'}},
    [DEFLECT]: front('laptop', 0.85),
    [LOT]: beside('can', 0.85),
    // "The date became a webinar."
    'The Pitch Deck': {clip: 'signature', markers: SIG, prop: {file: 'slide', mode: 'throw', anchor: 'hand', size: 0.87, count: 6, still: true, label: ['Q4', 'Q4']}, vfx: {impact: '#5ad1ff'}, camera: 'shake'},
    // story fight only
    // "The yacht was a rental. The rental was a screenshot."
    'Luxury Lie': {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'phone_projectile', mode: 'throw', anchor: 'hand', size: 0.34, count: 2, color: '#ffd36b'}, vfx: {impact: '#ffd36b'}},
    // "He pitched a future, raised her hopes, then pivoted."
    'VC Vaporware': {clip: 'cast', markers: {impact: 0.5}, prop: {file: 'cloud', mode: 'wave', size: 1.65, color: '#bfe8ff'}, vfx: {impact: '#bfe8ff'}}
  },
  // Julian Cross, Softboi Savior
  julian_softboi_savior: {
    // "A beige fog asked Amy to applaud its vocabulary."
    'Therapy-Speak Trap': {clip: 'cast', markers: {impact: 0.5, recovery: 1.3}, prop: {file: 'cloud', mode: 'trap', anchor: 'target', size: 1.54, still: true, color: '#e8d9c3'},
      also: say('I hear you', 'わかるよ', {color: '#e8d9c3'}), vfx: {impact: '#e8d9c3'}},
    // "He's working on himself. Publicly. With a ring light."
    'Performative Growth': {clip: 'cast', markers: {impact: 0.4}, prop: {file: 'ringlight', mode: 'orbit', anchor: 'chest', size: 1, count: 2}, vfx: {impact: '#fff3d6'}},
    [DEFLECT]: front('journal', 0.95, {label: ['feelings', '気持ち']}),
    [LOT]: around('crystal', 0.6, 3),
    // "The monologue needed a therapist and a timer."
    'The Healing Era Monologue': {clip: 'signature', markers: SIG, prop: {file: 'mic', mode: 'plant', anchor: 'ground', size: 1.43, stand: true},
      also: say('my journey', '俺の旅路', {color: '#e8d9c3', count: 5}), vfx: {impact: '#e8d9c3'}, camera: 'closeUp'},
    // story fight only
    // "Tears on cue. Amy ended up apologizing somehow."
    'Vulnerability Theater': {clip: 'throw', markers: T, prop: {file: 'masks', mode: 'lob', anchor: 'hand', size: 1.02, still: true},
      also: {file: 'tear', mode: 'throw', anchor: 'hand', size: 0.43, count: 3, still: true}, vfx: {impact: '#b9a3ff'}},
    // "“I'm just trying to be everything to everyone.” Venmo request attached."
    'Martyr Complex': {clip: 'punch', markers: {impact: 0.3}, prop: say('$ request', '送金リクエスト', {color: '#7fd3ff'}), vfx: {impact: '#7fd3ff'}}
  },
  // Dante, Fighting Demons Guy
  demon: {
    // "He handed Amy a volunteer crisis-management badge."
    'Handle Me At My Worst': {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'badge', mode: 'throw', anchor: 'hand', size: 0.87, still: true, label: ['CRISIS MGR', '危機対応係']}, vfx: {impact: '#ff5a6e'}},
    [MIXED]: {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'trident', mode: 'throw', anchor: 'hand', size: 1.1, still: true}, vfx: {impact: '#ff4a2e'}},
    [DEFLECT]: front('cloud', 1.1, {color: '#8a2638'}),
    [LOT]: around('bandaid', 0.34, 3),
    // "The demons clocked in. Amy did not."
    'Demon Fighter Spiral': {clip: 'signature', markers: {impact: 0.7, recovery: 1.7}, prop: {file: 'flame', mode: 'swarm', size: 0.63, count: 6}, vfx: {impact: '#ff4a2e'}, camera: 'shake'}
  },
  // Nico Hart, Boundary Pusher
  nico_boundary_pusher: {
    // "No became a door he tried to jiggle."
    'Just Kidding Touch': {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'finger', mode: 'throw', anchor: 'hand', size: 0.6, still: true}, vfx: {impact: '#ff7a7a'}},
    // "Her comfort zone shrank. He called it chemistry."
    'Boundary Override': {clip: 'cast', markers: {impact: 0.45}, prop: {file: 'boundary_barrier', mode: 'wave', size: 1.5, color: '#ff4d4d'}, vfx: {impact: '#ff4d4d'}, camera: 'push'},
    [DEFLECT]: front('emoji', 0.85),
    [LOT]: beside('rose', 0.9),
    // "Amy changed the locks."
    'Pushy Playfulness': {clip: 'signature', markers: {impact: 0.8, recovery: 1.8}, prop: {file: 'hand', mode: 'swarm', size: 0.63, count: 6, still: true}, vfx: {impact: '#ff7a7a'}, camera: 'shake'},
    // story fight only
    // "Personal space? Never heard of her."
    'Too Close': {clip: 'cast', markers: {impact: 0.6, recovery: 1.4}, prop: {file: 'hand', mode: 'swarm', size: 0.59, count: 3, still: true}, vfx: {impact: '#ff7a7a'}},
    'Relax, I’m Just Joking': {clip: 'kick', markers: {impact: 0.3}, prop: say('relax', '落ち着けって', {color: '#ff9a8a', count: 2}), vfx: {impact: '#ff9a8a'}}
  },
  // Adrian Vale, the Love Bomber (his attacks are in data/moveVisuals.js)
  love_bomber: {
    [DEFLECT]: front('bouquet', 1.0),
    [LOT]: beside('chocolates', 0.8)
  },
  // Ivy Mercer
  ivy_mercer: {
    [DEFLECT]: front('umbrella', 1.1),
    [LOT]: around('tarot', 0.6, 3)
  },
  // Simone Brooks
  simone_brooks: {
    [DEFLECT]: front('goldstar', 0.95),
    [LOT]: beside('tissue', 0.75)
  },
  // Camila Reyes
  camila_reyes: {
    [DEFLECT]: front('tag', 0.7, {label: ['NO LABELS', 'ラベルなし']}),
    [LOT]: beside('lipstick', 0.9)
  },
  // Evan, the Normal One
  normal_fake: {
    [MIXED]: {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'halo', mode: 'throw', anchor: 'hand', size: 0.5, still: true}, vfx: {impact: '#ffe36b'}},
    [DEFLECT]: front('fedora', 0.7),
    [LOT]: beside('sheep', 0.8)
  }
};

// Fallback for the three shared Versus moves, for anyone not given their own above (nobody, today).
export const SHARED_MOVE_VISUALS = {
  [MIXED]: {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'boundary_flag', mode: 'throw', anchor: 'hand', size: 0.6, color: '#3fd47a'},
    also: {file: 'boundary_flag', mode: 'throw', anchor: 'hand', size: 0.6, color: '#ff4f6d'}, vfx: {impact: '#ff4f6d'}},
  [DEFLECT]: {clip: 'guard', prop: {file: 'bubble', mode: 'orbit', anchor: 'chest', size: 0.72, count: 2, still: true, color: '#ff9a8a', label: ['not my fault', '俺のせいじゃない']}},
  [LOT]: {clip: 'guard', prop: {file: 'tear', mode: 'orbit', anchor: 'chest', size: 0.32, count: 4, still: true}}
};

// What Amy's friends throw when she calls them in a fight: two each, taken in turn (Amber, Dec 14: "her supports
// also have... 2 support moves each"). Each matches one of that friend's support moments in data/supportMoments.js
// (Malik's nature-documentary voice and his pie chart, Min's side-eye and "left on read", Jade's hype and her mirror,
// Chloe's receipts and her red-string board, Mia's soft reset and her "NO.").
export const SUPPORT_PROPS = {
  malik: [{file: 'mic', size: 0.9, still: true}, {file: 'piechart', size: 0.75}],
  min: [{file: 'eye', size: 0.8, still: true, color: '#b9a3ff'}, {file: 'seen', size: 0.75, still: true}],
  jade: [{file: 'crown', size: 0.75, still: true}, {file: 'mirror', size: 1.0, still: true, color: '#ff8fc8'}],
  chloe: [{file: 'receipts_projectile', size: 0.45, count: 5}, {file: 'corkboard', size: 0.8, still: true}],
  mia: [{file: 'teacup', size: 0.7, still: true}, {file: 'stop', size: 0.9, still: true, label: ['NO.', 'やだ。']}]
};
