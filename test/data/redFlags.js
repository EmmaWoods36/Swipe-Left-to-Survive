import {isRetired} from './artAlias.js';

export const RED_FLAGS = {
  two_am:{id:'two_am',name:'THE 2 A.M. SUMMONER',jaName:'午前2時の召喚者',className:'Low-Effort Hookup',jaClassName:'低努力フックアップ',bars:1,bg:'battle',gender:'male',sprite:['assets/characters/villains/jay_2am_summoner_headshot.png'],quote:'wyd',moves:[
    {name:'wyd',jaName:'今なにしてる？',damage:6,delusion:5,type:'normal',text:'The message arrived with no plan, no punctuation, and too much confidence.'},
    {name:'You Up?',jaName:'起きてる？',damage:7,delusion:7,type:'normal',text:'It was not even midnight. The audacity arrived early.'},
    {name:'Come Thru',jaName:'こっち来なよ',damage:9,delusion:8,type:'special',text:'A portal of low effort opened in the living room.',fx:'assets/vfx/red_flags/two_am/05_midnight_doorway.png'}
  ]},
  preference:{id:'preference',name:'THE PREFERENCE PALADIN',jaName:'好みパラディン',className:'Fetishizer Knight',jaClassName:'フェチ化ナイト',bars:2,bg:'restaurant',gender:'male',sprite:['assets/characters/villains/connor_preference_paladin_headshot.png'],quote:'It’s just my preference.',moves:[
    {name:'You Look Like Beyoncé',damage:11,delusion:9,type:'normal',text:'A compliment tried to wear racism as cologne.'},
    {name:'Preference Not Fetish',damage:12,delusion:10,type:'normal',text:'He hid behind vocabulary and hoped Amy would not check the receipts.'},
    {name:'Exotic Compliment Chain',damage:18,delusion:14,type:'special',text:'The chain rattled. Amy reached for boundaries.',fx:'assets/vfx/red_flags/preference/05_exotic_compliment_chain.png'}
  ]},
  coworker:{id:'coworker',name:'THE EXPERIMENTAL COWORKER',jaName:'実験的同僚',className:'Workplace Boundary Hazard',jaClassName:'職場境界線ハザード',bars:2,bg:'officeBg',gender:'male',sprite:['assets/characters/villains/experimental_coworker_reference.png'],quote:'We have such a connection at work.',moves:[
    {name:'Work Wife Wink',damage:11,delusion:8,type:'normal',text:'HR coughed somewhere in the distance.'},
    {name:'After-Hours Slack',damage:12,delusion:10,type:'normal',text:'The notification arrived after business hours and before common sense.'},
    {name:'HR Poster Peels Off',damage:19,delusion:13,type:'special',text:'The compliance poster tried its best.',fx:'assets/vfx/red_flags/coworker/05_hr_poster_peels_off.png'}
  ]},
  house_date:{id:'house_date',name:'THE HOUSE DATE ECONOMIST',jaName:'家デート経済学者',className:'Bare-Minimum Strategist',jaClassName:'最低限ストラテジスト',bars:2.5,bg:'villainApartment',gender:'male',sprite:['assets/characters/villains/terrence_house_date_economist_headshot.png'],quote:'Why go out when my couch is right there?',moves:[{name:'Come Over Instead',damage:12,delusion:9,type:'normal',text:'The couch was presented like a Michelin-star experience.'},{name:'Bare Minimum Audit',damage:20,delusion:13,type:'special',text:'Amy audited the offer. ROI was negative.'}]},
  demon:{id:'demon',name:'FIGHTING DEMONS GUY',jaName:'悪魔と戦ってる男',className:'Unpaid Crisis Arc',jaClassName:'無給危機管理ルート',bars:2.5,bg:'beachsideCafe',gender:'male',sprite:['assets/characters/villains/dante_demon_fighter_headshot.png'],quote:'I’m just fighting demons right now.',moves:[{name:'Handle Me At My Worst',damage:14,delusion:12,type:'normal',text:'He handed Amy a volunteer crisis-management badge.'},{name:'Demon Fighter Spiral',damage:22,delusion:16,type:'special',text:'The demons clocked in. Amy did not.'}]},
  broke_dreamer:{id:'broke_dreamer',name:'THE BROKE DREAMER',jaName:'夢見る金欠男',className:'Aspiring Everything',jaClassName:'何者かになりたい男',bars:2.5,bg:'bar',gender:'male',sprite:['assets/characters/villains/joey_broke_balladeer_headshot.png'],quote:'I’m about to blow up.',moves:[{name:'Invest in Me Emotionally',damage:13,delusion:11,type:'normal',text:'He offered future potential as present rent.'},{name:'You Don’t Support Dreams',damage:21,delusion:14,type:'special',text:'Basic standards were accused of betraying art.'}]},
  millionaire:{id:'millionaire',name:'THE LOW-KEY MILLIONAIRE',jaName:'隠れ金持ち風の男',className:'Status Fog Machine',jaClassName:'ステータス霧発生装置',bars:2.5,bg:'restaurant',gender:'male',sprite:['assets/characters/villains/marquis_low_key_millionaire_headshot.png'],quote:'I don’t like to talk about money.',moves:[{name:'Subtle Flex',damage:13,delusion:10,type:'normal',text:'The flex was not subtle. The rent was not verified.'},{name:'Fake Quiet Luxury',damage:21,delusion:14,type:'special',text:'The luxury whispered and then asked to split fries.'}]},
  body_bag:{id:'body_bag',name:'TRUE CRIME DATE',jaName:'トゥルークライムデート',className:'Parking Lot Menace',jaClassName:'駐車場の危険人物',bars:3,bg:'carNight',gender:'male',sprite:['assets/characters/villains/reggie_true_crime_headshot.png'],quote:'Don’t be scared.',moves:[{name:'Trunk Click',damage:16,delusion:8,type:'normal',text:'Amy heard the sound and chose life.'},{name:'Dateline Cold Open',damage:26,delusion:16,type:'special',text:'“She thought it was just a bad date...” Not today.'}]},
  dark_humor:{id:'dark_humor',name:'DERRICK, DARK HUMOR GUY',jaName:'ダークユーモア男デリック',className:'Joke-as-Weapon Specialist',jaClassName:'冗談を武器にする男',bars:3,bg:'bar',gender:'male',sprite:['assets/characters/villains/derrick_dark_humor_headshot.png'],quote:'Can’t you take a joke?',moves:[{name:'Just Kidding',damage:14,delusion:12,type:'normal',text:'The joke hid a blade and then blamed Amy for seeing it.'},{name:'Schrödinger’s Threat',damage:24,delusion:16,type:'special',text:'If Amy laughed, it was a joke. If she did not, she was the problem.'}]},
  old_young:{id:'old_young',name:'THE OLD YOUNG-GIRL GUY',jaName:'若い子好きおじさん',className:'Midlife Side Quest',jaClassName:'ミッドライフ横道ルート',bars:3,bg:'restaurant',gender:'male',sprite:['assets/characters/villains/victor_old_young_girl_headshot.png'],quote:'You’re so mature for your age.',moves:[{name:'Mature For Your Age',damage:15,delusion:13,type:'normal',text:'The compliment aged badly before it finished loading.'},{name:'Midlife Trophy Case',damage:25,delusion:17,type:'special',text:'Amy refused to become decoration for his identity crisis.'}]},
  lucien_reservation_mirage:{id:'lucien_reservation_mirage',name:'LUCIEN MOREAU',jaName:'ルシアン・モロー',className:'Reservation Mirage',jaClassName:'予約ミラージュ',bars:3,bg:'restaurant',gender:'male',sprite:['assets/characters/villains/lucien_reservation_mirage_card.png'],battleSprite:['assets/characters/villains/lucien_moreau_battle_standing.png','assets/characters/villains/lucien_moreau_standing_phone.png','assets/characters/villains/lucien_moreau_fullbody.png'],quote:'I know a place.',moves:[{name:'Reservation Mirage',damage:15,delusion:12,type:'normal',text:'The reservation shimmered. The table did not exist.'},{name:'Vanishing Host Stand',damage:25,delusion:16,type:'special',text:'The host stand became a portal to excuses.'}]},
  roman_industry_mystery:{id:'roman_industry_mystery',name:'ROMAN VEGA',jaName:'ローマン・ベガ',className:'Industry Mystery',jaClassName:'業界ミステリー男',bars:3,bg:'barNight',gender:'male',sprite:['assets/sprites/clean/talk/roman_industry_mystery.png'],quote:'I can’t really say what I do.',moves:[{name:'NDA Flirt',damage:15,delusion:12,type:'normal',text:'He turned unemployment into classified information.'},{name:'I Broke Her',damage:25,delusion:17,type:'special',text:'Roman mistook discomfort for awe.'}]},
  nico_boundary_pusher:{id:'nico_boundary_pusher',name:'NICO HART',jaName:'ニコ・ハート',className:'Boundary Pusher',jaClassName:'境界線押し男',bars:3,bg:'park',gender:'male',sprite:['assets/characters/villains/boundary_pusher_headshot.png'],battleSprite:['assets/sprites/clean/battle/roman_industry_mystery.png'],quote:'Relax, I’m just playing.',moves:[{name:'Just Kidding Touch',damage:16,delusion:12,type:'normal',text:'No became a door he tried to jiggle.'},{name:'Pushy Playfulness',damage:26,delusion:18,type:'special',text:'Amy changed the locks.'}]},
  blake_disruptor:{id:'blake_disruptor',name:'BLAKE STERLING',jaName:'ブレイク・スターリング',className:'The Disruptor',jaClassName:'ディスラプター',bars:3,bg:'beachsideCafe',gender:'male',sprite:['assets/characters/villains/blake_sterling_profile.png'],battleSprite:['assets/characters/villains/blake_sterling_standing_tablet.png'],quote:'I’m building something huge.',moves:[{name:'Blockchain Monologue',damage:15,delusion:11,type:'normal',text:'Buzzwords spawned in the air like mosquitoes.'},{name:'The Pitch Deck',damage:25,delusion:16,type:'special',text:'The date became a webinar.'}]},
  julian_softboi_savior:{id:'julian_softboi_savior',name:'JULIAN CROSS',jaName:'ジュリアン・クロス',className:'Softboi Savior',jaClassName:'ソフトボーイ救世主',bars:3,bg:'library',gender:'male',sprite:['assets/characters/villains/julian_cross_softboi_fullbody.png'],quote:'I want to hold space.',moves:[{name:'Therapy-Speak Trap',damage:15,delusion:13,type:'normal',text:'A beige fog asked Amy to applaud its vocabulary.'},{name:'The Healing Era Monologue',damage:26,delusion:18,type:'special',text:'The monologue needed a therapist and a timer.'}]},
  love_bomber:{id:'love_bomber',name:'ADRIAN VALE',jaName:'エイドリアン・ヴェイル',className:'The Love Bomber',jaClassName:'ラブボマー',bars:3,bg:'villainApartment',gender:'male',sprite:['assets/characters/villains/adrian_vale_headshot.png'],battleSprite:['assets/sprites/enemies/red_flag_guys/love_bomber/adrian_vale_battle_standing.png'],quote:'Nobody will love you like I do. You\u2019re mine. Forever.',moves:[{name:'Compliment Pop',jaName:'\u8a9e\u5f0f\u706b\u82b1',damage:16,delusion:14,type:'normal',text:'A tiny heart bomb burst into empty flattery. The words were sweet. The intent was sugar-coated control.'},{name:'Future Fake Grenade',jaName:'\u672a\u6765\u306e\u30b0\u30ec\u30cd\u30fc\u30c9',damage:18,delusion:16,type:'normal',text:'He painted a future so vivid it almost had a lease. Amy checked the receipts. The lease was in someone else\u2019s name.'},{name:'Love Bomb Airstrike',jaName:'\u30e9\u30d6\u30dc\u30e0\u7a7a\u885d',damage:32,delusion:24,type:'special',text:'Heart bombs rained down as he screamed \u201cI just care about you so much!\u201d Amy dodged. The caring was a weapon.',fx:'assets/vfx/red_flags/love_bomber/05_special.png'}]},
  ivy_mercer:{id:'ivy_mercer',name:'IVY MERCER',jaName:'アイヴィー・マーサー',className:'The Breadcrumb Poet',jaClassName:'パンくずの詩人',bars:3,bg:'bar',gender:'female',sprite:['assets/characters/villains/girl_red_flags/ivy_mercer_headshot.png'],battleSprite:['assets/characters/villains/girl_red_flags/ivy_mercer_battle_standing.png'],quote:'Consistency is such a heavy word.',moves:[{name:'Three-Day Silence',damage:15,delusion:14,type:'normal',text:'Silence wore eyeliner and called itself mystery.'},{name:'Breadcrumb Moon',damage:26,delusion:18,type:'special',text:'The trail went nowhere beautifully.'}]},
  simone_brooks:{id:'simone_brooks',name:'SIMONE BROOKS',jaName:'シモーヌ・ブルックス',className:'The Gold-Star Gatekeeper',jaClassName:'ゴールドスター門番',bars:3,bg:'bar',gender:'female',sprite:['assets/characters/villains/girl_red_flags/simone_brooks_headshot.png'],quote:'Then prove you belong here.',moves:[{name:'Are You Actually Queer?',damage:15,delusion:14,type:'normal',text:'Attraction became a pop quiz.'},{name:'Queer Enough Trial',damage:26,delusion:18,type:'special',text:'Amy refused to let belonging be stamped by someone else.'}]},
  camila_reyes:{id:'camila_reyes',name:'CAMILA REYES',jaName:'カミラ・レイエス',className:'The Soft Launch Siren',jaClassName:'ソフトローンチのセイレーン',bars:3,bg:'beach',gender:'female',sprite:['assets/characters/villains/girl_red_flags/camila_reyes_headshot.png'],quote:'No face, no case.',moves:[{name:'Soft Launch Blur',damage:15,delusion:14,type:'normal',text:'No face, no clarity, no access.'},{name:'Close Friends Confusion',damage:26,delusion:18,type:'special',text:'Close Friends swallowed the relationship status.'}]},
  normal_fake:{id:'normal_fake',name:'EVAN — GUY WHO SEEMS NORMAL',jaName:'エヴァン — 普通そうな男',className:'Advanced Red Flag Boss',jaClassName:'上級地雷ボス',bars:3,bg:'beachsideCafe',gender:'male',sprite:['assets/characters/villains/evan_guy_who_seems_normal_headshot.png','assets/characters/villains/evan_guy_who_seems_normal_headshot.jpg'],quote:'I’m just brutally honest.',moves:[{name:'Good Guy Mask',damage:18,delusion:15,type:'normal',text:'The mask smiled. The room got colder.'},{name:'Advanced Threat Reveal',damage:30,delusion:22,type:'special',text:'The pleasant café cracked. Behind it was a courtroom where he was judge and victim.'}]},
  algorithm:{id:'algorithm',name:'THE ALGORITHM',jaName:'アルゴリズム',className:'Dating App Overlord',jaClassName:'恋愛アプリの支配者',bars:3.5,bg:'algorithm',gender:'boss',sprite:['assets/characters/bosses/algorithm_headshot.png'],quote:'Your dissatisfaction is engagement.',moves:[{name:'99+ Likes',damage:22,delusion:18,type:'normal',text:'The feed refreshed before Amy could breathe.'},{name:'Engagement Trap',damage:34,delusion:28,type:'special',text:'Peace decreased because the app noticed Amy was calm.'}]},
  pattern:{id:'pattern',name:'THE PATTERN',jaName:'パターン',className:'Inner Loop',jaClassName:'内なるループ',bars:4,bg:'pattern',gender:'boss',sprite:['assets/characters/bosses/pattern_headshot.png'],quote:'You know me.',moves:[{name:'Familiar Ache',damage:24,delusion:26,type:'normal',text:'The old ache pretended to be love because Amy recognized it.'},{name:'Choose the Old Wound',damage:38,delusion:34,type:'special',text:'The Pattern offered the familiar wound. Amy said no.'}]}
};

// Roman Vega is retired (data/artAlias.js): he stays in the list here so the order he had is on record,
// and is filtered out, so the story, LoveLoop and everything else built from this list skip him.
export const STORY_ORDER = ['two_am','preference','house_date','demon','broke_dreamer','millionaire','body_bag','dark_humor','old_young','lucien_reservation_mirage','roman_industry_mystery','nico_boundary_pusher','blake_disruptor','julian_softboi_savior','love_bomber','normal_fake','algorithm','pattern'].filter(id => !isRetired(id));
// Coworker is NOT in STORY_ORDER — he's triggered by the Office canon event after Battle 3.
// See showOfficeMenu() in screens.js and state.coworkerEvent.
export const GIRL_RED_FLAGS = ['ivy_mercer','simone_brooks','camila_reyes'];

// ---- Amber's character sheets (docs/character_sheets/) -------------------------------
// The sheets are newer than the first data pass: they rename one character and give
// fuller move lists. Existing moves stay; the missing ones from the sheets are added.
// selfHeal: the red flag recovers HP instead of only hitting. ghost: the move IS ghosting.
const SHEET_RENAMES = {
  // Simone stays Simone: her sheet says "Nia", but Nia was renamed because it's too close to Mia
  broke_dreamer: {name: 'JOEY DELIVERY', jaName: 'ジョーイ・デリバリー', className: 'The Broke Balladeer', jaClassName: '金欠バラード歌い', quote: 'I’m not broke, I’m pre-successful.'}
};
const m = (name, jaName, damage, delusion, text, extra = {}) => ({name, jaName, damage, delusion, type: 'normal', text, ...extra});
const SHEET_MOVES = {
  ivy_mercer: [
    m('Midnight Poem', '真夜中の詩', 18, 12, 'A poem at 1 a.m. Gorgeous. About someone else, probably.'),
    m('Almost Vulnerable', 'ほぼ本音', 12, 16, 'She almost opened up. Then took it back like a library book.'),
    m('Read Receipt Ritual', '既読の儀式', 17, 15, 'Amy relived every “Seen” she ever got. All at once.')],
  simone_brooks: [
    m('Straight Girl Energy', 'ストレート女子オーラ', 17, 15, 'A whole identity, dismissed in three words.'),
    m('Gold-Star Shield', 'ゴールドスターの盾', 8, 8, 'She raised her standards like a wall and stood behind it.', {selfHeal: 14}),
    m('Prove It Pressure', '証明しろプレッシャー', 14, 17, 'The audition never ends. Neither does the stress.')],
  camila_reyes: [
    m('Vibe Check Trap', 'バイブチェックの罠', 15, 15, 'Pass the vibe check, fail the loyalty test. Same question.'),
    m('No Labels Glitter Bomb', 'ノーラベル・グリッター爆弾', 17, 16, 'Charm and ambiguity, everywhere, impossible to clean up.'),
    m('Attention Refill', 'アテンション補給', 6, 10, 'She drained the room’s validation and topped herself off.', {selfHeal: 16})],
  love_bomber: [
    m('Bouquet Barrage', 'ブーケ弾幕', 17, 15, 'Roses detonated into petals and red flags.'),
    m('Constant Contact', '常時接続', 14, 18, '“Good morning beautiful” “wyd?” “miss you” “why are you distant?” — 4 minutes.'),
    m('Grand Gesture Trap', 'グランドジェスチャーの罠', 19, 17, 'A giant teddy bear. It exploded when Amy got close.')],
  julian_softboi_savior: [
    m('Performative Growth', 'パフォーマンス成長', 14, 16, 'He’s working on himself. Publicly. With a ring light.'),
    m('Vulnerability Theater', '弱さの劇場', 16, 15, 'Tears on cue. Amy ended up apologizing somehow.'),
    m('Martyr Complex', '殉教者コンプレックス', 15, 14, '“I’m just trying to be everything to everyone.” Venmo request attached.')],
  blake_disruptor: [
    m('Future Fake', 'フューチャー・フェイク', 15, 17, 'A five-year roadmap for the relationship. Pre-seed.'),
    m('Luxury Lie', 'ラグジュアリーな嘘', 16, 13, 'The yacht was a rental. The rental was a screenshot.'),
    m('VC Vaporware', 'VCベーパーウェア', 17, 15, 'He pitched a future, raised her hopes, then pivoted.'),
    m('Ghost Mode', 'ゴーストモード', 0, 0, '', {ghost: true})],
  roman_industry_mystery: [
    m('Money Flex', 'マネーフレックス', 16, 13, 'Bottle service as a personality.'),
    m('Creepy Confidence', '不気味な自信', 15, 16, 'He knew things about Amy she never told him.'),
    m('Ghosting King', 'ゴースト王', 0, 0, '', {ghost: true})],
  nico_boundary_pusher: [
    m('Boundary Override', 'バウンダリー上書き', 17, 15, 'Her comfort zone shrank. He called it chemistry.'),
    m('Too Close', '近すぎ', 15, 14, 'Personal space? Never heard of her.'),
    m('Relax, I’m Just Joking', 'リラックス、冗談だよ', 14, 17, '“Don’t be so intense.” He was.')],
  lucien_reservation_mirage: [
    m('Luxury Lie', 'ラグジュアリーな嘘', 16, 13, '“I know the owner.” The owner did not know him.'),
    m('Gaslight Gourmet', 'ガスライト・グルメ', 17, 16, '“We never said Friday.” They said Friday.'),
    m('Ghost Mode', 'ゴーストモード', 0, 0, '', {ghost: true})],
  old_young: [
    m('Split Bill', '割り勘', 14, 12, 'He ordered the steak. She ordered water. “Let’s just split it.”'),
    m('Age Gap', '年の差', 16, 16, '“I’ve been doing this since before you were born.” That’s the problem.')],
  broke_dreamer: [
    m('Charming Distraction', '魅惑の気そらし', 16, 15, 'He sang her a sweet song. Her standards and her bank account dropped.')],
  coworker: [
    m('Happy Hour Hunter', 'ハッピーアワー・ハンター', 15, 14, 'Compliments and cocktails, aimed at her defenses.'),
    m('Compliment Fishing', '褒め言葉釣り', 14, 16, 'A backhanded “joke” disguised as flirting.'),
    m('HR Risk Ignored', 'HRリスク無視', 17, 15, 'Policies don’t apply to him. He said so.')]
};
for(const [id, r] of Object.entries(SHEET_RENAMES)) if(RED_FLAGS[id]) Object.assign(RED_FLAGS[id], r);
for(const [id, moves] of Object.entries(SHEET_MOVES)){
  const f = RED_FLAGS[id]; if(!f) continue;
  const have = new Set(f.moves.map(x => x.name));
  const specialAt = f.moves.findIndex(x => x.type === 'special');
  const add = moves.filter(x => !have.has(x.name));
  f.moves.splice(specialAt < 0 ? f.moves.length : specialAt, 0, ...add);   // specials stay last
}
// Breadcrumb Moon heals Ivy on the sheet
{ const bm = RED_FLAGS.ivy_mercer && RED_FLAGS.ivy_mercer.moves.find(x => x.name === 'Breadcrumb Moon'); if(bm) bm.selfHeal = 12; }
// Sheets that list a ghosting ability: these ghost more often in a fight
export const GHOST_PRONE = new Set(['blake_disruptor', 'roman_industry_mystery', 'lucien_reservation_mirage', 'nico_boundary_pusher', 'ivy_mercer', 'two_am']);
