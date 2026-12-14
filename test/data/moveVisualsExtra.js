// Move visuals for the fighters who had none (Amber, Dec 13-14: "Lots of props needed for sure" ... "MAKE DA PROPS").
// Same format as data/moveVisuals.js, which merges this table in. Keys are the EXACT existing move names; nothing is
// renamed and no battle numbers change. The props are drawn in js/battle/propsExtra.js.
//
// Two fields are new with these props:
//   label  words written on the prop, [English, Japanese] (a speech bubble's line, the stamp on a sheet of paper)
//   still  the prop stays upright instead of tumbling, so its words can be read (and a couch lands like a couch)
//   stand  a planted prop stands with its foot on the floor (without it, it is centred on the floor line like the flag)
// and one motion: mode 'swarm' = the props circle the TARGET and close in ('orbit' circles the one who made them).
//
// Sizes are in stage units (a fighter is about 1.7 tall). These props are larger than the first eight on purpose:
// most of them carry words, and at the first set's size the words could not be read from the fight camera.
//
// Each choice follows the move's own battle text in data/redFlags.js (quoted beside it).
const T = {start: 0.36, impact: 0.3};                      // an overhand Throw lets go about 0.36 s in
const SIG = {impact: 0.9, recovery: 1.6};                  // the Flourish
const say = (en, ja, extra = {}) => ({file: 'bubble', mode: 'throw', anchor: 'hand', size: 0.9, still: true, label: [en, ja], ...extra});
const sheet = (en, ja, extra = {}) => ({file: 'paper', mode: 'throw', anchor: 'hand', size: 0.72, still: true, label: [en, ja], ...extra});

export const EXTRA_MOVE_VISUALS = {
  // ---------------- red flags ----------------
  // Connor, the Preference Paladin
  preference: {
    'You Look Like Beyoncé': {clip: 'punch', markers: {impact: 0.3}, prop: say('you look like…', '…に似てるね', {color: '#ffcf6b'}), vfx: {impact: '#ffcf6b'}},
    'Preference Not Fetish': {clip: 'kick', markers: {impact: 0.3}, prop: say('just a preference', 'ただの好み', {color: '#ffcf6b', count: 2}), vfx: {impact: '#ffcf6b'}},
    // "A compliment tried to wear racism as cologne." / "The chain rattled."
    'Exotic Compliment Chain': {clip: 'signature', markers: SIG, prop: {file: 'pattern_chain', mode: 'rise', anchor: 'target', size: 1.6, count: 3, color: '#ffcf6b'},
      also: {file: 'cologne', mode: 'throw', anchor: 'hand', size: 0.87, count: 2}, vfx: {impact: '#ffcf6b'}, camera: 'shake'}
  },
  // Terrence, the House Date Economist
  house_date: {
    // "The couch was presented like a Michelin-star experience."
    'Come Over Instead': {clip: 'cast', markers: {impact: 0.5, recovery: 1.2}, prop: {file: 'couch', mode: 'trap', anchor: 'target', size: 1.38, still: true}, vfx: {impact: '#9a7bd6'}, camera: 'push'},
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
    'You Don’t Support Dreams': {clip: 'signature', markers: SIG, prop: {file: 'guitar', mode: 'wave', size: 1.43},
      also: {file: 'note', mode: 'throw', anchor: 'hand', size: 0.58, count: 4, color: '#ffb347'}, vfx: {impact: '#ffb347'}, camera: 'shake'}
  },
  // Marquis, the Low-Key Millionaire
  millionaire: {
    // "The flex was not subtle."
    'Subtle Flex': {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'watch', mode: 'throw', anchor: 'hand', size: 0.87, still: true}, vfx: {impact: '#ffd36b'}},
    // "The luxury whispered and then asked to split fries."
    'Fake Quiet Luxury': {clip: 'signature', markers: SIG, prop: {file: 'card', mode: 'lob', anchor: 'hand', size: 1.09, count: 2, still: true, label: ['DECLINED', '利用不可']},
      also: {file: 'cash', mode: 'throw', anchor: 'hand', size: 0.72, count: 3}, vfx: {impact: '#ffd36b'}, camera: 'shake'}
  },
  // Ethan, the Experimental Coworker
  coworker: {
    'Work Wife Wink': {clip: 'punch', markers: {impact: 0.3}, prop: say('work wife ;)', '職場の妻 ;)', {color: '#ff8fc8'}), vfx: {impact: '#ff8fc8'}},
    // "The notification arrived after business hours and before common sense."
    'After-Hours Slack': {clip: 'cast', markers: {impact: 0.3}, prop: {file: 'phone_projectile', mode: 'throw', anchor: 'hand', size: 0.32, count: 3, color: '#8f6bff'}, vfx: {impact: '#8f6bff'}},
    // "Compliments and cocktails, aimed at her defenses."
    'Happy Hour Hunter': {clip: 'throw', markers: T, prop: {file: 'cocktail', mode: 'lob', anchor: 'hand', size: 0.8, count: 2}, vfx: {impact: '#ff8fc8'}},
    'Compliment Fishing': {clip: 'cast', markers: {impact: 0.45}, prop: {file: 'hook', mode: 'throw', anchor: 'hand', size: 1.01, still: true}, vfx: {impact: '#cfd8ff'}},
    // "Policies don't apply to him. He said so."
    'HR Risk Ignored': {clip: 'kick', markers: {impact: 0.3}, prop: sheet('HR', '人事', {count: 3}), vfx: {impact: '#ff5a6e'}},
    // "The compliance poster tried its best."
    'HR Poster Peels Off': {clip: 'signature', markers: SIG, prop: {file: 'paper', mode: 'trap', anchor: 'target', size: 1.43, still: true, label: ['HR', '人事']}, vfx: {impact: '#ff5a6e'}, camera: 'shake'}
  },
  // Reggie, True Crime Date
  body_bag: {
    // "Amy heard the sound and chose life."
    'Trunk Click': {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'keyfob', mode: 'throw', anchor: 'hand', size: 0.8, still: true}, vfx: {impact: '#ff3b3b'}, camera: 'push'},
    // "“She thought it was just a bad date...” Not today."
    'Dateline Cold Open': {clip: 'signature', markers: {impact: 0.9, recovery: 1.9}, prop: {file: 'tv', mode: 'trap', anchor: 'target', size: 1.38, still: true, label: ['COLD OPEN', 'コールドオープン']},
      also: {file: 'tape', mode: 'swarm', size: 0.48, count: 3, still: true}, vfx: {impact: '#ff3b3b'}, camera: 'shake'}
  },
  // Derrick, Dark Humor Guy
  dark_humor: {
    // "The joke hid a blade and then blamed Amy for seeing it."
    'Just Kidding': {clip: 'punch', markers: {impact: 0.3}, prop: say('jk', '冗談', {color: '#c77dff', count: 2}), vfx: {impact: '#c77dff'}},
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
    // "“I’ve been doing this since before you were born.”"
    'Age Gap': {clip: 'cast', markers: {impact: 0.5}, prop: {file: 'cake', mode: 'lob', anchor: 'hand', size: 1.09, still: true}, vfx: {impact: '#ff9ec7'}},
    // "Amy refused to become decoration for his identity crisis."
    'Midlife Trophy Case': {clip: 'signature', markers: {impact: 0.9, recovery: 1.8}, prop: {file: 'trophy', mode: 'rise', anchor: 'target', size: 1.04, count: 4}, vfx: {impact: '#ffd36b'}, camera: 'shake'}
  },
  // Lucien Moreau, Reservation Mirage
  lucien_reservation_mirage: {
    // "The reservation shimmered. The table did not exist."
    'Reservation Mirage': {clip: 'cast', markers: {impact: 0.5, recovery: 1.2}, prop: {file: 'cloche', mode: 'trap', anchor: 'target', size: 1.1, still: true}, vfx: {impact: '#e9d9ff'}},
    // "“I know the owner.” The owner did not know him."
    'Luxury Lie': {clip: 'punch', markers: {impact: 0.3}, prop: say('I know the owner', 'オーナーと知り合い', {color: '#e9c46a'}), vfx: {impact: '#e9c46a'}},
    // "“We never said Friday.” They said Friday."
    'Gaslight Gourmet': {clip: 'cast', markers: {impact: 0.4}, prop: {file: 'lamp', mode: 'throw', anchor: 'hand', size: 0.87, count: 2, still: true}, vfx: {impact: '#ffb347'}},
    // "The host stand became a portal to excuses."
    'Vanishing Host Stand': {clip: 'signature', markers: {impact: 0.9, recovery: 1.5}, prop: {file: 'podium', mode: 'plant', anchor: 'ground', size: 1.65, stand: true, label: ['RESERVED', '予約席']},
      also: {file: 'cloud', mode: 'wave', size: 1.65, color: '#cbb6ff'}, vfx: {impact: '#cbb6ff'}, camera: 'shake'}
  },
  // Roman Vega, Industry Mystery
  roman_industry_mystery: {
    // "He turned unemployment into classified information."
    'NDA Flirt': {clip: 'punch', markers: {impact: 0.3}, prop: sheet('NDA', '秘密保持', {count: 2}), vfx: {impact: '#ff5a6e'}},
    // "Bottle service as a personality."
    'Money Flex': {clip: 'throw', markers: T, prop: {file: 'cash', mode: 'lob', anchor: 'hand', size: 0.8, count: 3}, vfx: {impact: '#5fbf7a'}},
    // "He knew things about Amy she never told him."
    'Creepy Confidence': {clip: 'cast', markers: {impact: 0.6, recovery: 1.5}, prop: {file: 'eye', mode: 'swarm', size: 0.59, count: 4, still: true}, vfx: {impact: '#b06bff'}},
    // "Roman mistook discomfort for awe."
    'I Broke Her': {clip: 'signature', markers: SIG, prop: {file: 'boundary_barrier', mode: 'wave', size: 1.8, color: '#ff4040'},
      also: {file: 'eye', mode: 'swarm', size: 0.56, count: 3, still: true, color: '#ff4040'}, vfx: {impact: '#ff4040'}, camera: 'shake'}
  },
  // Blake Sterling, the Disruptor
  blake_disruptor: {
    // "Buzzwords spawned in the air like mosquitoes."
    'Blockchain Monologue': {clip: 'cast', markers: {impact: 0.6, recovery: 1.5}, prop: {file: 'coin', mode: 'swarm', size: 0.5, count: 6}, vfx: {impact: '#ffd36b'}},
    // "A five-year roadmap for the relationship. Pre-seed."
    'Future Fake': {clip: 'punch', markers: {impact: 0.3}, prop: sheet('5-YR PLAN', '5か年計画', {count: 2, color: '#5ad1ff'}), vfx: {impact: '#5ad1ff'}},
    // "The yacht was a rental. The rental was a screenshot."
    'Luxury Lie': {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'phone_projectile', mode: 'throw', anchor: 'hand', size: 0.34, count: 2, color: '#ffd36b'}, vfx: {impact: '#ffd36b'}},
    // "He pitched a future, raised her hopes, then pivoted."
    'VC Vaporware': {clip: 'cast', markers: {impact: 0.5}, prop: {file: 'cloud', mode: 'wave', size: 1.65, color: '#bfe8ff'}, vfx: {impact: '#bfe8ff'}},
    // "The date became a webinar."
    'The Pitch Deck': {clip: 'signature', markers: SIG, prop: {file: 'slide', mode: 'throw', anchor: 'hand', size: 0.87, count: 6, still: true, label: ['Q4', 'Q4']}, vfx: {impact: '#5ad1ff'}, camera: 'shake'}
  },
  // Julian Cross, Softboi Savior
  julian_softboi_savior: {
    // "A beige fog asked Amy to applaud its vocabulary."
    'Therapy-Speak Trap': {clip: 'cast', markers: {impact: 0.5, recovery: 1.3}, prop: {file: 'cloud', mode: 'trap', anchor: 'target', size: 1.54, still: true, color: '#e8d9c3'},
      also: say('I hear you', 'わかるよ', {color: '#e8d9c3'}), vfx: {impact: '#e8d9c3'}},
    // "He's working on himself. Publicly. With a ring light."
    'Performative Growth': {clip: 'cast', markers: {impact: 0.4}, prop: {file: 'ringlight', mode: 'orbit', anchor: 'chest', size: 1, count: 2}, vfx: {impact: '#fff3d6'}},
    // "Tears on cue. Amy ended up apologizing somehow."
    'Vulnerability Theater': {clip: 'throw', markers: T, prop: {file: 'masks', mode: 'lob', anchor: 'hand', size: 1.01, still: true},
      also: {file: 'tear', mode: 'throw', anchor: 'hand', size: 0.43, count: 3, still: true}, vfx: {impact: '#b9a3ff'}},
    // "“I'm just trying to be everything to everyone.” Venmo request attached."
    'Martyr Complex': {clip: 'punch', markers: {impact: 0.3}, prop: say('$ request', '送金リクエスト', {color: '#7fd3ff'}), vfx: {impact: '#7fd3ff'}},
    // "The monologue needed a therapist and a timer."
    'The Healing Era Monologue': {clip: 'signature', markers: SIG, prop: {file: 'mic', mode: 'plant', anchor: 'ground', size: 1.43, stand: true},
      also: say('my journey', '俺の旅路', {color: '#e8d9c3', count: 5}), vfx: {impact: '#e8d9c3'}, camera: 'closeUp'}
  },
  // Dante, Fighting Demons Guy
  demon: {
    // "He handed Amy a volunteer crisis-management badge."
    'Handle Me At My Worst': {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'badge', mode: 'throw', anchor: 'hand', size: 0.87, still: true, label: ['CRISIS MGR', '危機対応係']}, vfx: {impact: '#ff5a6e'}},
    // "The demons clocked in. Amy did not."
    'Demon Fighter Spiral': {clip: 'signature', markers: {impact: 0.7, recovery: 1.7}, prop: {file: 'flame', mode: 'swarm', size: 0.63, count: 6}, vfx: {impact: '#ff4a2e'}, camera: 'shake'}
  },
  // Nico Hart, Boundary Pusher
  nico_boundary_pusher: {
    // "No became a door he tried to jiggle."
    'Just Kidding Touch': {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'hand', mode: 'throw', anchor: 'hand', size: 0.87, still: true}, vfx: {impact: '#ff7a7a'}},
    // "Her comfort zone shrank. He called it chemistry."
    'Boundary Override': {clip: 'cast', markers: {impact: 0.45}, prop: {file: 'boundary_barrier', mode: 'wave', size: 1.5, color: '#ff4d4d'}, vfx: {impact: '#ff4d4d'}, camera: 'push'},
    // "Personal space? Never heard of her."
    'Too Close': {clip: 'cast', markers: {impact: 0.6, recovery: 1.4}, prop: {file: 'hand', mode: 'swarm', size: 0.59, count: 3, still: true}, vfx: {impact: '#ff7a7a'}},
    'Relax, I’m Just Joking': {clip: 'kick', markers: {impact: 0.3}, prop: say('relax', '落ち着けって', {color: '#ff9a8a', count: 2}), vfx: {impact: '#ff9a8a'}},
    // "Amy changed the locks."
    'Pushy Playfulness': {clip: 'signature', markers: {impact: 0.8, recovery: 1.8}, prop: {file: 'hand', mode: 'swarm', size: 0.63, count: 6, still: true}, vfx: {impact: '#ff7a7a'}, camera: 'shake'}
  },

  // Jade already has her moves in data/moveVisuals.js; this is the one Versus move that had nothing
  jade: {
    'Hype Woman': {clip: 'guard', prop: {file: 'bubble', mode: 'orbit', anchor: 'chest', size: 0.9, count: 2, still: true, color: '#ff8fc8', label: ['you ate!', '最高！']}}
  },

  // ---------------- friends and green flags (their date-battle move, and their Versus set) ----------------
  malik: {
    'Real Date Courage': {clip: 'throw', markers: T, prop: {file: 'rose', mode: 'throw', anchor: 'hand', size: 1.01, still: true}, vfx: {impact: '#ff8fa8'}},
    'Be So For Real': {clip: 'punch', markers: {impact: 0.3}, prop: say('be so for real', 'マジで言ってる？', {color: '#4aa8ff'}), vfx: {impact: '#4aa8ff'}},
    'Reality Check': {clip: 'cast', markers: {impact: 0.45}, prop: sheet('FACTS', '事実', {count: 3, color: '#4aa8ff'}), vfx: {impact: '#4aa8ff'}},
    'Walk You to Your Car': {clip: 'guard', prop: {file: 'boundary_barrier', mode: 'wave', size: 1.3, color: '#4aa8ff'}},
    'Bro Code Breaker': {clip: 'signature', markers: SIG, prop: sheet('BRO CODE', 'ブロコード', {count: 5, color: '#4aa8ff'}), vfx: {impact: '#4aa8ff'}, camera: 'shake'},
    // his Green Flag form in Versus (same model, so the same entry)
    'Remembered Your Order': {clip: 'throw', markers: T, prop: {file: 'teacup', mode: 'lob', anchor: 'hand', size: 0.8, still: true, color: '#ffcf8a'}, vfx: {impact: '#ffcf8a'}},
    'Shows Up On Time': {clip: 'guard', prop: {file: 'watch', mode: 'orbit', anchor: 'chest', size: 0.56, count: 2}},
    'Plans the Whole Day': {clip: 'cast', markers: {impact: 0.4}, prop: sheet('THE PLAN', '計画', {count: 3, color: '#3fd47a'}), vfx: {impact: '#3fd47a'}},
    'Holds Your Bag': {clip: 'guard', prop: {file: 'rose', mode: 'orbit', anchor: 'chest', size: 0.62, count: 2}},
    'Pull Up Energy': {clip: 'signature', markers: SIG, prop: say('I’m outside', '着いたよ', {color: '#4aa8ff', count: 3}), also: {file: 'keyfob', mode: 'orbit', anchor: 'chest', size: 0.5, color: '#4aa8ff'}, vfx: {impact: '#4aa8ff'}, camera: 'shake'}
  },
  min: {
    'Quiet Confession': {clip: 'throw', markers: T, prop: {file: 'letter', mode: 'throw', anchor: 'hand', size: 0.87, still: true}, vfx: {impact: '#ff8fc8'}},
    'Silent Side-Eye': {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'eye', mode: 'throw', anchor: 'hand', size: 0.72, still: true, color: '#b9a3ff'}, vfx: {impact: '#b9a3ff'}},
    'Read, No Reply': {clip: 'cast', markers: {impact: 0.4}, prop: {file: 'phone_projectile', mode: 'throw', anchor: 'hand', size: 0.3, count: 2, color: '#b9a3ff'}, vfx: {impact: '#b9a3ff'}},
    'Quiet Presence': {clip: 'guard', prop: {file: 'teacup', mode: 'orbit', anchor: 'chest', size: 0.5, count: 2, color: '#b9a3ff'}},
    // the one word comes down ON her and stays a moment (thrown, it crossed the screen while the camera was on Min's face)
    'One-Word Truth': {clip: 'signature', markers: SIG, prop: {file: 'bubble', mode: 'trap', anchor: 'target', size: 1.2, still: true, color: '#b9a3ff', label: ['no.', '違う。']}, vfx: {impact: '#b9a3ff'}, camera: 'closeUp'},
    // her Green Flag form in Versus
    'Remembers Everything': {clip: 'cast', markers: {impact: 0.4}, prop: {file: 'letter', mode: 'throw', anchor: 'hand', size: 0.65, count: 3, still: true, color: '#b9a3ff'}, vfx: {impact: '#b9a3ff'}},
    'Texts Back Instantly': {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'phone_projectile', mode: 'throw', anchor: 'hand', size: 0.3, count: 3, color: '#3fd47a'}, vfx: {impact: '#3fd47a'}},
    'Soft Spot': {clip: 'guard', prop: {file: 'letter', mode: 'orbit', anchor: 'chest', size: 0.5, count: 2}},
    'Aquarium Tickets': {clip: 'throw', markers: T, prop: sheet('TICKET', 'チケット', {count: 2, color: '#5ad1ff'}), vfx: {impact: '#5ad1ff'}},
    'The Long Pause': {clip: 'signature', markers: {impact: 1.1, recovery: 1.9}, prop: {file: 'bubble', mode: 'trap', anchor: 'target', size: 1.3, still: true, color: '#b9a3ff'}, vfx: {impact: '#b9a3ff'}, camera: 'closeUp'}
  },
  mia: {
    'Behave for Dessert': {clip: 'throw', markers: T, prop: {file: 'cupcake', mode: 'lob', anchor: 'hand', size: 0.87, still: true}, vfx: {impact: '#ff9ec7'}},
    'No.': {clip: 'punch', markers: {impact: 0.3}, prop: say('No.', 'やだ。', {color: '#ff9ec7'}), vfx: {impact: '#ff9ec7'}},
    'Absolutely Not': {clip: 'kick', markers: {impact: 0.3}, prop: say('ABSOLUTELY NOT', '絶対ムリ', {color: '#ff9ec7', count: 2}), vfx: {impact: '#ff9ec7'}, camera: 'push'},
    'Boundary Wall': {clip: 'guard', prop: {file: 'boundary_barrier', mode: 'wave', size: 1.4, color: '#ff9ec7'}},
    'Snack Break': {clip: 'guard', prop: {file: 'cupcake', mode: 'orbit', anchor: 'chest', size: 0.5, count: 3}},
    // her Green Flag form in Versus
    'Behave': {clip: 'punch', markers: {impact: 0.3}, prop: say('behave.', 'いい子に。', {color: '#ff9ec7'}), vfx: {impact: '#ff9ec7'}},
    'Matching Order': {clip: 'throw', markers: T, prop: {file: 'fries', mode: 'lob', anchor: 'hand', size: 0.72, count: 2, still: true}, vfx: {impact: '#ffcf4a'}},
    'Saved You Dessert': {clip: 'guard', prop: {file: 'cupcake', mode: 'orbit', anchor: 'chest', size: 0.53, count: 2}},
    'Corner Booth': {clip: 'guard', prop: {file: 'couch', mode: 'plant', anchor: 'ground', size: 1.21, stand: true, color: '#ff9ec7'}},
    'NO (Final Answer)': {clip: 'signature', markers: SIG, prop: say('NO', 'ノー', {color: '#ff9ec7', size: 1.1, count: 3}), also: {file: 'boundary_barrier', mode: 'wave', size: 1.6, color: '#ff9ec7'}, vfx: {impact: '#ff9ec7'}, camera: 'shake'}
  },
  xavier: {
    'Thoughtful Recommendation': {clip: 'throw', markers: T, prop: {file: 'book', mode: 'lob', anchor: 'hand', size: 0.87, still: true}, vfx: {impact: '#7fa8ff'}},
    'Annotated Margins': {clip: 'cast', markers: {impact: 0.4}, prop: {file: 'paper', mode: 'throw', anchor: 'hand', size: 0.65, count: 3, still: true, color: '#7fa8ff'}, vfx: {impact: '#7fa8ff'}},
    'Quiet Study Date': {clip: 'guard', prop: {file: 'book', mode: 'orbit', anchor: 'chest', size: 0.5, count: 3}},
    'Due Date Reminder': {clip: 'signature', markers: SIG, prop: sheet('DUE', '返却日', {count: 4, color: '#7fa8ff'}), vfx: {impact: '#7fa8ff'}, camera: 'shake'},
    'Planetarium Night': {clip: 'signature', markers: {impact: 0.8, recovery: 1.8}, prop: {file: 'star', mode: 'swarm', size: 0.5, count: 8}, vfx: {impact: '#fff3b0'}, camera: 'shake'}
  },
  james: {
    'Fries and Follow-Through': {clip: 'throw', markers: T, prop: {file: 'fries', mode: 'lob', anchor: 'hand', size: 0.87, still: true}, vfx: {impact: '#ffcf4a'}},
    'Texts When Home': {clip: 'cast', markers: {impact: 0.4}, prop: {file: 'phone_projectile', mode: 'throw', anchor: 'hand', size: 0.3, count: 2, color: '#5ad18b'}, vfx: {impact: '#5ad18b'}},
    'Designated Driver': {clip: 'guard', prop: {file: 'boundary_barrier', mode: 'wave', size: 1.3, color: '#ffcf4a'}},
    'Bar Trivia Sweep': {clip: 'signature', markers: SIG, prop: say('correct!', '正解！', {color: '#ffcf4a', count: 4}), vfx: {impact: '#ffcf4a'}, camera: 'shake'},
    'Movie Night Marathon': {clip: 'signature', markers: {impact: 0.9, recovery: 1.8}, prop: {file: 'tv', mode: 'trap', anchor: 'target', size: 1.32, still: true, color: '#ffcf4a', label: ['MOVIE NIGHT', '映画ナイト']},
      also: {file: 'fries', mode: 'lob', anchor: 'hand', size: 0.72, count: 2, still: true}, vfx: {impact: '#ffcf4a'}, camera: 'shake'}
  },
  andrew: {
    'Steady Pace': {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'paw', mode: 'throw', anchor: 'hand', size: 0.58, count: 3}, vfx: {impact: '#ffc58a'}},
    'Sunday Jog': {clip: 'cast', markers: {impact: 0.4}, prop: {file: 'paw', mode: 'throw', anchor: 'hand', size: 0.52, count: 5}, vfx: {impact: '#ffc58a'}},
    'Extra Water Bottle': {clip: 'guard', prop: {file: 'tear', mode: 'orbit', anchor: 'chest', size: 0.43, count: 3, color: '#7fd3ff'}},
    'Dog Park Charm': {clip: 'signature', markers: {impact: 0.8, recovery: 1.7}, prop: {file: 'paw', mode: 'swarm', size: 0.56, count: 6}, vfx: {impact: '#ffc58a'}, camera: 'shake'},
    'A Reservation That Exists': {clip: 'signature', markers: {impact: 0.9, recovery: 1.6}, prop: {file: 'podium', mode: 'plant', anchor: 'ground', size: 1.65, stand: true, label: ['RESERVED', '予約席']},
      also: {file: 'cloche', mode: 'lob', anchor: 'hand', size: 1.01, still: true}, vfx: {impact: '#ffd36b'}, camera: 'shake'}
  },
  christy: {
    'Spa Date Invitation': {clip: 'throw', markers: T, prop: {file: 'letter', mode: 'throw', anchor: 'hand', size: 0.87, still: true, color: '#a8e6cf'}, vfx: {impact: '#a8e6cf'}},
    'Honest Compliment': {clip: 'punch', markers: {impact: 0.3}, prop: say('you look rested', '顔色いいね', {color: '#a8e6cf'}), vfx: {impact: '#a8e6cf'}},
    'Herbal Tea Calm': {clip: 'guard', prop: {file: 'teacup', mode: 'orbit', anchor: 'chest', size: 0.53, count: 2}},
    'Face Mask Truce': {clip: 'guard', prop: {file: 'cloud', mode: 'orbit', anchor: 'chest', size: 0.75, count: 2, color: '#a8e6cf'}},
    'Full Spa Day': {clip: 'signature', markers: {impact: 0.9, recovery: 1.7}, prop: {file: 'cloud', mode: 'trap', anchor: 'target', size: 1.54, still: true, color: '#a8e6cf'},
      also: {file: 'teacup', mode: 'lob', anchor: 'hand', size: 0.8, count: 2, still: true}, vfx: {impact: '#a8e6cf'}, camera: 'shake'}
  }
};

// The three moves every red flag shares in Versus (data/versusRoster.js builds them into each red-flag set). Used for
// any fighter whose own table doesn't name the move.
export const SHARED_MOVE_VISUALS = {
  // one green flag, one red flag, thrown together
  'Mixed Signals': {clip: 'punch', markers: {impact: 0.3}, prop: {file: 'boundary_flag', mode: 'throw', anchor: 'hand', size: 0.6, color: '#3fd47a'},
    also: {file: 'boundary_flag', mode: 'throw', anchor: 'hand', size: 0.6, color: '#ff4f6d'}, vfx: {impact: '#ff4f6d'}},
  'Deflect Accountability': {clip: 'guard', prop: {file: 'bubble', mode: 'orbit', anchor: 'chest', size: 0.9, count: 2, still: true, color: '#ff9a8a', label: ['not my fault', '俺のせいじゃない']}},
  '“I’ve Been Going Through a Lot”': {clip: 'guard', prop: {file: 'tear', mode: 'orbit', anchor: 'chest', size: 0.4, count: 4, still: true}}
};
