import {stripFacing, stripSlant} from '../../data/eyeStrips.js';
import {AudioManager} from '../audioManager.js';
import {motionReduced} from '../settings.js';
import {imageWithFallback} from '../assets.js';
import {tx} from '../localization.js';
import {RED_FLAGS} from '../../data/redFlags.js';
import {stage3d} from './stage3d.js';
import {moveVisualFor} from '../../data/moveVisuals.js';

const fx = () => document.getElementById('fxLayer');

// VFX sprite path lookup: character_id -> { move_slug: vfx_path }
const VFX_SPRITES = {
  two_am: {
    'wyd': 'assets/vfx/red_flags/two_am/01_wyd_wave.png',
    'You Up?': 'assets/vfx/red_flags/two_am/02_you_up_beam.png',
    'Come Thru': 'assets/vfx/red_flags/two_am/03_come_through_curse.png',
    'No Pressure': 'assets/vfx/red_flags/two_am/04_no_pressure_pressure.png',
    'Midnight Doorway': 'assets/vfx/red_flags/two_am/05_midnight_doorway.png'
  },
  preference: {
    'You Look Like Beyoncé': 'assets/vfx/red_flags/preference/01_you_look_like_beyonc.png',
    'Preference Not Fetish': 'assets/vfx/red_flags/preference/02_preference_not_fetish.png',
    'I Grew Up Around It': 'assets/vfx/red_flags/preference/03_i_grew_up_around_it.png',
    'Parents Would Never Accept You': 'assets/vfx/red_flags/preference/04_parents_would_never_accept_you.png',
    'Exotic Compliment Chain': 'assets/vfx/red_flags/preference/05_exotic_compliment_chain.png'
  },
  coworker: {
    'After-Hours Slack': 'assets/vfx/red_flags/coworker/01_after_hours_ping.png',
    'You\'re Different': 'assets/vfx/red_flags/coworker/02_youre_different.png',
    'I\'m Just Curious': 'assets/vfx/red_flags/coworker/03_im_just_curious.png',
    'Don\'t Make It Weird': 'assets/vfx/red_flags/coworker/04_dont_make_it_weird.png',
    'HR Poster Peels Off': 'assets/vfx/red_flags/coworker/05_hr_poster_peels_off.png'
  },
  love_bomber: {
    'Compliment Pop': 'assets/vfx/red_flags/love_bomber/01_move_1.png',
    'Future Fake Grenade': 'assets/vfx/red_flags/love_bomber/02_move_2.png',
    'Love Bomb Airstrike': 'assets/vfx/red_flags/love_bomber/05_special.png'
  },
  dark_humor: {
    'Just Kidding': 'assets/vfx/red_flags/dark_humor/01_just_kidding_jab.png',
    'Too Sensitive': 'assets/vfx/red_flags/dark_humor/02_too_sensitive_slash.png',
    'Dark Humor Defense': 'assets/vfx/red_flags/dark_humor/03_dark_humor_defense.png',
    'Relax, I\'m Playing': 'assets/vfx/red_flags/dark_humor/04_relax_im_playing.png',
    'Schrödinger\'s Threat': 'assets/vfx/red_flags/dark_humor/05_schr_dingers_threat.png'
  },
  demon: {
    'Handle Me At My Worst': 'assets/vfx/red_flags/demon/05_handle_me_at_my_worst.png',
    'Fighting My Demons': 'assets/vfx/red_flags/demon/01_fighting_my_demons.png',
    'Loyalty Test': 'assets/vfx/red_flags/demon/02_loyalty_test.png',
    'Military School Flashback': 'assets/vfx/red_flags/demon/03_military_school_flashback.png',
    'Hot Disaster Aura': 'assets/vfx/red_flags/demon/04_hot_disaster_aura.png'
  },
  body_bag: {
    'Trunk Click': 'assets/vfx/red_flags/body_bag/02_trunk_click.png',
    'Dateline Cold Open': 'assets/vfx/red_flags/body_bag/05_dateline_cold_open.png',
    'Choose One': 'assets/vfx/red_flags/body_bag/01_choose_one.png',
    'Don\'t Be Scared': 'assets/vfx/red_flags/body_bag/03_dont_be_scared.png',
    'Empty Parking Lot': 'assets/vfx/red_flags/body_bag/04_empty_parking_lot.png'
  },
  nico_boundary_pusher: {
    'Just Kidding Touch': 'assets/vfx/red_flags/nico_boundary_pusher/02_just_kidding_touch.png',
    'Pushy Playfulness': 'assets/vfx/red_flags/nico_boundary_pusher/05_pushy_playfulness.png',
    'Boundary Creep': 'assets/vfx/red_flags/nico_boundary_pusher/01_boundary_creep.png',
    'Why So Serious?': 'assets/vfx/red_flags/nico_boundary_pusher/03_why_so_serious.png',
    'Read-the-Room Failure': 'assets/vfx/red_flags/nico_boundary_pusher/04_read_the_room_failure.png'
  },
  lucien_reservation_mirage: {
    'Reservation Mirage': 'assets/vfx/red_flags/lucien_reservation_mirage/01_table_for_never.png',
    'Vanishing Host Stand': 'assets/vfx/red_flags/lucien_reservation_mirage/05_next_time_i_swear.png',
    'Promise Loop': 'assets/vfx/red_flags/lucien_reservation_mirage/02_promise_loop.png',
    'Plan Swap': 'assets/vfx/red_flags/lucien_reservation_mirage/03_plan_swap.png',
    'Charm Fog': 'assets/vfx/red_flags/lucien_reservation_mirage/04_charm_fog.png'
  },
  roman_industry_mystery: {
    'NDA Flirt': 'assets/vfx/red_flags/roman_industry_mystery/01_ambiguous_income.png',
    'I Broke Her': 'assets/vfx/red_flags/roman_industry_mystery/05_i_broke_her.png',
    'Retirement Flex': 'assets/vfx/red_flags/roman_industry_mystery/02_retirement_flex.png',
    'Shock Reveal': 'assets/vfx/red_flags/roman_industry_mystery/03_shock_reveal.png',
    'Open-Mindedness Check': 'assets/vfx/red_flags/roman_industry_mystery/04_open_mindedness_check.png'
  },
  house_date: {
    'Come Over Instead': 'assets/vfx/red_flags/house_date/01_couch_date_trap.png',
    'Bare Minimum Audit': 'assets/vfx/red_flags/house_date/05_bare_minimum_audit.png',
    'I Don\'t Want To Be Used': 'assets/vfx/red_flags/house_date/02_i_dont_want_to_be_used.png',
    'You Pay Then': 'assets/vfx/red_flags/house_date/03_you_pay_then.png',
    'Coffee Is Expensive': 'assets/vfx/red_flags/house_date/04_coffee_is_expensive.png'
  },
  broke_dreamer: {
    'Invest in Me Emotionally': 'assets/vfx/red_flags/broke_dreamer/01_unreleased_track.png',
    'You Don\'t Support Dreams': 'assets/vfx/red_flags/broke_dreamer/05_you_dont_support_dreams.png',
    'Value Meal Serenade': 'assets/vfx/red_flags/broke_dreamer/02_value_meal_serenade.png',
    'Manifesting': 'assets/vfx/red_flags/broke_dreamer/03_manifesting.png',
    'Can You Spot Me?': 'assets/vfx/red_flags/broke_dreamer/04_can_you_spot_me.png'
  },
  millionaire: {
    'Subtle Flex': 'assets/vfx/red_flags/millionaire/01_low_key_millionaire_mirage.png',
    'Fake Quiet Luxury': 'assets/vfx/red_flags/millionaire/05_real_woman_requirement.png',
    'Believe In Me Barrage': 'assets/vfx/red_flags/millionaire/02_believe_in_me_barrage.png',
    'Between Opportunities': 'assets/vfx/red_flags/millionaire/03_between_opportunities.png',
    'Do You Want My Kids?': 'assets/vfx/red_flags/millionaire/04_do_you_want_my_kids.png'
  },
  normal_fake: {
    'Good Guy Mask': 'assets/vfx/red_flags/normal_fake/01_normal_guy_mask.png',
    'Advanced Threat Reveal': 'assets/vfx/red_flags/normal_fake/05_advanced_threat_reveal.png',
    'My Ex Was Crazy': 'assets/vfx/red_flags/normal_fake/02_my_ex_was_crazy.png',
    'Brutal Honesty': 'assets/vfx/red_flags/normal_fake/03_brutal_honesty.png',
    'You\'re Overthinking It': 'assets/vfx/red_flags/normal_fake/04_youre_overthinking_it.png'
  },
  old_young: {
    'Mature For Your Age': 'assets/vfx/red_flags/old_young/02_mature_for_your_age.png',
    'Midlife Trophy Case': 'assets/vfx/red_flags/old_young/05_midlife_trophy_case.png',
    'Young Girl Comment': 'assets/vfx/red_flags/old_young/01_young_girl_comment.png',
    'Drink Theft': 'assets/vfx/red_flags/old_young/03_drink_theft.png',
    'Women My Age Are Bitter': 'assets/vfx/red_flags/old_young/04_women_my_age_are_bitter.png'
  },
  julian_softboi_savior: {
    'Therapy-Speak Trap': 'assets/vfx/red_flags/julian_softboi_savior/01_therapy_speak_trap.png',
    'The Healing Era Monologue': 'assets/vfx/red_flags/julian_softboi_savior/05_the_healing_era_monologue.png',
    'Hold Space Shield': 'assets/vfx/red_flags/julian_softboi_savior/02_hold_space_shield.png',
    'Not Like Other Men': 'assets/vfx/red_flags/julian_softboi_savior/03_not_like_other_men.png',
    'Weaponized Vulnerability': 'assets/vfx/red_flags/julian_softboi_savior/04_weaponized_vulnerability.png'
  },
  blake_disruptor: {
    'Blockchain Monologue': 'assets/vfx/red_flags/blake_disruptor/01_blockchain_monologue.png',
    'The Pitch Deck': 'assets/vfx/red_flags/blake_disruptor/05_the_pitch_deck.png',
    'Passive Income Flex': 'assets/vfx/red_flags/blake_disruptor/02_passive_income_flex.png',
    'Founder Aura': 'assets/vfx/red_flags/blake_disruptor/03_founder_aura.png',
    'Actually, Let Me Explain': 'assets/vfx/red_flags/blake_disruptor/04_actually_let_me_explain.png'
  },
  algorithm: {
    '99+ Likes': 'assets/effects/amy/goddess/goddess_amy_fx_01_name_the_pattern.png',
    'Engagement Trap': 'assets/effects/amy/goddess/goddess_amy_fx_06_block_and_delete.png'
  },
  pattern: {
    'Familiar Ache': 'assets/effects/amy/goddess/goddess_amy_fx_03_i_know_this_feeling.png',
    'Choose the Old Wound': 'assets/effects/amy/goddess/goddess_amy_fx_04_thats_not_love.png'
  }
};

function findVfxSprite(enemyId, moveName){
  const charVfx = VFX_SPRITES[enemyId];
  if(!charVfx) return null;
  return charVfx[moveName] || null;
}

// Cutin art lookup: character_id -> [array of cutin image paths]
// Used for dramatic full-screen flashes during special moves
const CUTIN_SPRITES = {
  love_bomber: [
    'assets/cutins/red_flag_guys/love_bomber/adrian_vale_special_cutin.png',
    'assets/cutins/red_flag_guys/love_bomber/magical_warrior_surrounded_by_heart_bombs.png',
    'assets/cutins/red_flag_guys/love_bomber/magical_heart_bomb_attack_in_motion.png',
    'assets/cutins/red_flag_guys/love_bomber/magical_fighter_with_glowing_bomb.png',
    'assets/cutins/red_flag_guys/love_bomber/confident_hero_with_glowing_bomb.png',
    'assets/cutins/red_flag_guys/love_bomber/smug_charisma_and_playful_charm.png',
    'assets/cutins/red_flag_guys/love_bomber/magical_heart_bomber_in_action.png'
  ],
  blake_disruptor: [
    'assets/cutins/red_flag_guys/blake_disruptor/blake_sterling_the_disruptor.png',
    'assets/cutins/red_flag_guys/blake_disruptor/tech_pitch_with_confidence_and_style.png',
    'assets/cutins/red_flag_guys/blake_disruptor/crypto_pitch_with_confident_presentation.png',
    'assets/cutins/red_flag_guys/blake_disruptor/cyberpunk_tech_operator_with_holographic_aura.png',
    'assets/cutins/red_flag_guys/blake_disruptor/futuristic_entrepreneur_with_neon_tech_vibes.png',
    'assets/cutins/red_flag_guys/blake_disruptor/tech_mage_with_holographic_data_visuals.png'
  ],
  julian_softboi_savior: [
    'assets/cutins/red_flag_guys/julian_softboi_savior/julian_cross_the_performative_softboi.png',
    'assets/cutins/red_flag_guys/julian_softboi_savior/magical_aura_and_poetic_charm.png',
    'assets/cutins/red_flag_guys/julian_softboi_savior/healing_thoughts_and_soft_light.png',
    'assets/cutins/red_flag_guys/julian_softboi_savior/soft_truths_and_gentle_healing.png',
    'assets/cutins/red_flag_guys/julian_softboi_savior/confident_smile_and_soft_truths.png'
  ],
  lucien_reservation_mirage: [
    'assets/cutins/red_flag_guys/lucien_reservation_mirage/reservation_mirage_villainous_charm_at_play.png',
    'assets/cutins/red_flag_guys/lucien_reservation_mirage/reserved_allure_in_a_dreamlike_atmosphere.png',
    'assets/cutins/red_flag_guys/lucien_reservation_mirage/reserved_for_the_charismatic_hero.png',
    'assets/cutins/red_flag_guys/lucien_reservation_mirage/reserved_for_the_bold_charm.png'
  ],
  normal_fake: [
    'assets/cutins/red_flag_guys/normal_fake/evan_generated_option_01.png',
    'assets/cutins/red_flag_guys/normal_fake/evan_generated_option_02.png',
    'assets/cutins/red_flag_guys/normal_fake/evan_generated_option_03.png',
    'assets/cutins/red_flag_guys/normal_fake/evan_generated_option_04.png',
    'assets/cutins/red_flag_guys/normal_fake/evan_generated_option_05.png',
    'assets/cutins/red_flag_guys/normal_fake/evan_generated_option_06.png'
  ],
  algorithm: [
    'assets/cutins/bosses/clean/algorithm_digital_reaper_of_hearts.webp',
    'assets/cutins/bosses/clean/algorithm_neon_rogue_with_digital_heart_attack.webp',
    'assets/cutins/bosses/clean/algorithm_neon_sorcery_and_cyberpunk_magic.webp',
    'assets/cutins/bosses/clean/algorithm_neon_cyberpunk_avatar_with_glitch_effects.webp',
    'assets/cutins/bosses/clean/algorithm_digital_sorcerer_of_love_and_chaos.webp'
  ],
  pattern: [
    'assets/cutins/bosses/clean/pattern_dark_heart_of_chains_and_smoke.webp',
    'assets/cutins/bosses/clean/pattern_shadowed_figure_with_glowing_chains_and_spirits.webp',
    'assets/cutins/bosses/clean/pattern_shadowy_spirit_with_heart_chains.webp',
    'assets/cutins/bosses/clean/pattern_shadowed_heart_of_chains_and_fire.webp',
    'assets/cutins/bosses/clean/pattern_ethereal_figure_with_glowing_chains_and_mist.webp',
    'assets/cutins/bosses/clean/pattern_heartbroken_shadow_warrior_in_chaos.webp',
    'assets/cutins/bosses/clean/pattern_shadowed_goddess_with_a_ghostly_trail.webp',
    'assets/cutins/bosses/clean/pattern_shadowy_figure_with_energy_blast.webp',
    'assets/cutins/bosses/clean/pattern_defender_of_broken_hearts_and_chains.webp'
  ],
  ivy_mercer: [
    'assets/cutins/red_flag_girls/Ivy_Mercer/ivy_special_cutin.png',
    'assets/cutins/red_flag_girls/Ivy_Mercer/ivy_vs_cutin.png'
  ],
  simone_brooks: [
    'assets/cutins/red_flag_girls/Simone_Brooks/simone_special_cutin.png',
    'assets/cutins/red_flag_girls/Simone_Brooks/simone_vs_cutin.png'
  ],
  camila_reyes: [
    'assets/cutins/red_flag_girls/Camila_Reyes/camila_special_cutin.png',
    'assets/cutins/red_flag_girls/Camila_Reyes/camila_vs_cutin.png'
  ],
  amy: [
    'assets/sprites/amy/amy_ultimate_girl_stand_up.png',
    'assets/sprites/amy/amy_special_flag_beam.png'
  ]
};

let cutinIndex = 0;

export function getCutinPath(characterId){
  const cutins = CUTIN_SPRITES[characterId];
  if(!cutins || !cutins.length) return null;
  const path = cutins[cutinIndex % cutins.length];
  cutinIndex++;
  return path;
}

export function popFx(text, opts={}){
  const el = document.createElement('div');
  el.className = 'fx-pop';
  el.textContent = text;
  fx().append(el);
  // Show VFX sprite overlay if provided
  if(opts.vfxPath) flingEffect(Array.isArray(opts.vfxPath) ? opts.vfxPath[0] : opts.vfxPath, {from: opts.side || 'amy', color: opts.color || '#ff7cc7', self: !!opts.self});
  setTimeout(()=>el.remove(), 950);
}

// ---------- move effects: travel, impact, callout ----------
// A move's painted effect flies from the attacker to the target and bursts there (flash, ring,
// sparks) instead of flashing flat over the middle of the screen, and the move's name is a
// callout over the ATTACKER, so the two never land on top of each other.
function stageRect(){ const s = document.getElementById('stage'); return s ? s.getBoundingClientRect() : {left: 0, top: 0, width: innerWidth, height: innerHeight}; }
function fighterPoint(side, frac = 0.55){
  const r = stageRect();
  const p = stage3d.screenPoint(side, frac);
  if(p && isFinite(p.x) && isFinite(p.y)) return {x: p.x - r.left, y: p.y - r.top};
  const el = document.querySelector(side === 'amy' ? '#amyFighter img' : '#enemyFighter img');
  if(el){ const b = el.getBoundingClientRect(); if(b.width) return {x: b.left + b.width / 2 - r.left, y: b.bottom - b.height * frac - r.top}; }
  return {x: r.width * (side === 'amy' ? 0.28 : 0.72), y: r.height * (1 - frac * 0.6)};
}

export function flingEffect(path, {from = 'enemy', to = from === 'amy' ? 'enemy' : 'amy', color = '#ff4f8b', self = false} = {}){
  const host = fx(); if(!path || !host) return;
  const reduced = motionReduced(), r = stageRect();
  const a = fighterPoint(from, 0.6), b = fighterPoint(self ? from : to, 0.55);
  const size = Math.round(Math.min(r.height * 0.44, r.width * 0.3, 400));
  const wrap = document.createElement('div'); wrap.className = 'move-fx'; wrap.style.setProperty('--fx', color);
  host.append(wrap);
  const art = cls => { const im = imageWithFallback(path, ''); im.className = cls; im.style.width = im.style.height = size + 'px'; wrap.append(im); return im; };
  const at = (p, s, rot, o, offset) => ({transform: `translate(${p.x - size / 2}px, ${p.y - size / 2}px) scale(${s}) rotate(${rot}deg)`, opacity: o, ...(offset !== undefined ? {offset} : {})});
  const T = reduced ? 600 : 900, arrive = self ? 0.26 : 0.38;
  const mid = {x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) - r.height * 0.05};
  const frames = self
    ? [at(b, 0.4, 0, 0), at(b, 1.04, 0, 1, arrive), at(b, 1.1, 0, 0.9, 0.7), at(b, 1.22, 0, 0)]
    // lands big, blooms, then CLEARS the target quickly so you can see them react (UAT Dec 13: Adrian's heart bomb
    // sat over Amy until she read as a pale silhouette)
    : [at(a, 0.28, -10, 0), at(a, 0.42, -8, 1, 0.08), at(mid, 0.72, -3, 1, arrive * 0.6), at(b, 0.95, 0, 1, arrive), at({x: b.x, y: b.y - size * 0.12}, 1.3, 2, 0.5, arrive + 0.14), at({x: b.x + (b.x - a.x) * 0.04, y: b.y - size * 0.2}, 1.45, 4, 0, arrive + 0.3), at({x: b.x, y: b.y - size * 0.2}, 1.45, 4, 0)];
  const timing = {duration: T, easing: 'cubic-bezier(.22,.7,.3,1)', fill: 'both'};   // 'both': trail copies stay hidden while they wait to start
  art('move-fx-art').animate(frames, timing);
  if(!self && !reduced) [1, 2, 3].forEach(k => art('move-fx-art ghost').animate(frames.map(f => ({...f, opacity: f.opacity * (0.42 - k * 0.11)})), {...timing, delay: k * 32}));
  setTimeout(() => impactAt(b, color, size, reduced), T * arrive);
  setTimeout(() => wrap.remove(), T + 200);
}

function impactAt(p, color, size, reduced){
  const host = fx(); if(!host) return;
  const box = document.createElement('div'); box.className = 'fx-impact';
  box.style.left = p.x + 'px'; box.style.top = p.y + 'px'; box.style.setProperty('--fx', color);
  host.append(box);
  const part = (cls, w) => { const e = document.createElement('i'); e.className = cls; if(w){ e.style.width = e.style.height = w + 'px'; } box.append(e); return e; };
  part('fx-flash', size * 0.6).animate([{transform: 'translate(-50%,-50%) scale(.2)', opacity: reduced ? 0.45 : 0.7}, {transform: 'translate(-50%,-50%) scale(1.6)', opacity: 0}], {duration: 300, easing: 'ease-out', fill: 'forwards'});   // a contained pop, not a full-body whiteout
  part('fx-ring', size * 0.45).animate([{transform: 'translate(-50%,-50%) scale(.3)', opacity: 1}, {transform: 'translate(-50%,-50%) scale(2.4)', opacity: 0}], {duration: 460, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'forwards'});
  if(!reduced) for(let i = 0; i < 14; i++){
    const deg = Math.random() * 360, d = size * (0.26 + Math.random() * 0.34);
    part('fx-spark').animate([{transform: `translate(-50%,-50%) rotate(${deg}deg) translateX(0) scaleX(.4)`, opacity: 1}, {transform: `translate(-50%,-50%) rotate(${deg}deg) translateX(${d}px) scaleX(1)`, opacity: 0}], {duration: 340 + Math.random() * 220, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'forwards'});
  }
  setTimeout(() => box.remove(), 720);
}

// the move's name, over whoever is using it (kept below the HP cards and on screen)
export function moveCallout(text, side = 'amy', color = null){
  const host = fx(); if(!host || !text) return;
  const r = stageRect(), p = fighterPoint(side, 1.0);
  const el = document.createElement('div');
  el.className = 'move-callout ' + (side === 'amy' ? 'mine' : 'theirs'); el.textContent = text;
  if(color) el.style.setProperty('--fx', color);
  host.append(el);
  const w = el.offsetWidth;
  el.style.left = Math.max(12 + w / 2, Math.min(r.width - 12 - w / 2, p.x)) + 'px';
  el.style.top = Math.max(r.height * 0.2, Math.min(r.height * 0.6, p.y - 14)) + 'px';
  const dx = side === 'amy' ? -36 : 36;
  el.animate([
    {transform: `translate(calc(-50% + ${dx}px), -50%) skewX(-10deg)`, opacity: 0},
    {transform: 'translate(-50%, -50%) skewX(-10deg)', opacity: 1, offset: 0.14},
    {transform: 'translate(-50%, -50%) skewX(-10deg)', opacity: 1, offset: 0.8},
    {transform: 'translate(-50%, -85%) skewX(-10deg)', opacity: 0}], {duration: 1200, easing: 'ease-out', fill: 'forwards'});
  setTimeout(() => el.remove(), 1250);
}

// one call per move: name callout + its painted effect, if it has one
export function playMoveFx(side, name, {vfxPath = null, color = null, self = false} = {}){
  const c = color || (side === 'amy' ? '#ff7cc7' : '#ff4f6d');
  moveCallout(name, side, c);
  if(vfxPath) flingEffect(Array.isArray(vfxPath) ? vfxPath[0] : vfxPath, {from: side, color: c, self});
}
export function moveColor(charId, moveName, fallback){
  const spec = moveVisualFor(charId, moveName);
  return (spec && spec.vfx && spec.vfx.impact) || fallback;
}
export const enemyVfxPath = (enemyId, moveName) => findVfxSprite(enemyId, moveName);

// older entry points (other modes): same travel + impact
export function popEnemyVfx(enemyId, moveName){
  const path = findVfxSprite(enemyId, moveName);
  if(path) flingEffect(path, {from: 'enemy', color: moveColor(enemyId, moveName, '#ff4f6d')});
}
export function popPlayerVfx(moveName){
  const path = findVfxSprite('amy', moveName);
  if(path) flingEffect(path, {from: 'amy', color: '#ff7cc7'});
}

export function screenShake(){
  if(motionReduced()) return;
  const stage = document.getElementById('stage');
  stage.animate([
    {transform:'translate(0,0)'},{transform:'translate(-7px,3px)'},{transform:'translate(7px,-3px)'},{transform:'translate(0,0)'}
  ], {duration:280, iterations:1});
}

// Pre-battle: Amy's cut-in slides in from the left, the opponent's from the right, then VS slams in.
// Place one of Amber's eye strips inside a box: big enough to fill it (cover) or a set share
// of the screen height (flash), with the face (about 60% across a strip) at a target spot,
// and never leaving a gap at either edge. Mirrored strips have the face at about 40%.
export function fitStrip(img, {box, target = .5, mirrored = false, fill = 'cover', share = .5, pass = 'left', dur = 1.35, stay = false, grow = 1.38}){
  // Sized by HEIGHT so a cut-in owns about half the screen (each VS band, or a flash),
  // face centred on the target spot. On a narrow phone the strip is wider than the
  // screen, so it travels all the way across while it plays: every part of the drawing
  // goes by, nothing is chopped off and left sitting there.
  const run = () => {
    if(!img.naturalWidth) return;
    const bw = box.clientWidth, ar = img.naturalWidth / img.naturalHeight;
    // big: at least the full screen width, and taller than its half / most of the screen
    // The drawing is a diagonal ribbon about 60% as tall as its image, so the image has to be
    // much taller than the space it should fill: grow 1.38 keeps each VS face a bit under its whole half (1.6 was too much).
    let H = fill === 'cover' ? box.clientHeight * grow : window.innerHeight * share;
    H = Math.max(H, bw / ar);
    if(fill !== 'cover') box.style.height = Math.round(H) + 'px';
    const W = H * ar;
    const face = mirrored ? .4 : .6;
    let left = target * bw - face * W;
    left = W <= bw ? Math.min(bw - W, Math.max(0, left)) : Math.min(0, Math.max(bw - W, left));
    img.style.width = Math.round(W) + 'px'; img.style.left = Math.round(left) + 'px';
    // mirrored: flip, then turn back so the ribbon still rises to the right like every other strip
    // Mirror + turn live inside the slide animation's transform (after the translate), so the
    // slide/pan always runs in screen space and a mirrored strip doesn't slide backwards.
    img.style.setProperty('--mx', mirrored ? '-1' : '1');
    img.style.setProperty('--rot', mirrored ? `${-2 * stripSlant(img.src)}deg` : '0deg');
    const fromLeft = pass !== 'right';
    const offL = -(left + W) - 20, offR = (bw - left) + 20;   // shifts that put the strip fully off each edge
    img.style.setProperty('--from', (fromLeft ? offL : offR) + 'px');
    img.style.setProperty('--to', (fromLeft ? offR : offL) + 'px');
    img.style.setProperty('--drift', (fromLeft ? 1 : -1) * bw * .03 + 'px');
    img.style.setProperty('--land', '0px');
    if(stay && W > bw + 4){
      // Huge VS strip, wider than the screen: land showing one end, then pan slowly to the
      // other end, so every part of the drawing is on screen at some point (face mid-pan).
      const showRight = bw - W - left, showLeft = -left;
      img.style.setProperty('--land', (fromLeft ? showRight : showLeft) + 'px');
      img.style.setProperty('--drift', (fromLeft ? showLeft : showRight) + 'px');
    }
    img.style.setProperty('--pass-dur', dur + 's');
    img.classList.add(stay ? 'strip-in' : 'strip-pass');
  };
  if(img.complete && img.naturalWidth) run(); else img.addEventListener('load', run, {once: true});
}

// Fallback art (no strip yet): the whole figure fitted inside its half.
function fitArt(img, box, target){
  const run = () => {
    if(!img.naturalWidth) return;
    const bw = box.clientWidth, bh = box.clientHeight, ar = img.naturalWidth / img.naturalHeight;
    const H = Math.min(bh * .92, bw * .98 / ar), W = H * ar;
    img.style.width = Math.round(W) + 'px';
    img.style.left = Math.round(Math.min(bw - W, Math.max(0, target * bw - W / 2))) + 'px';
  };
  if(img.complete && img.naturalWidth) run(); else img.addEventListener('load', run, {once: true});
}

// VS screen: player 1 slides in across the TOP half, player 2 across the BOTTOM half, using
// Amber's eye-strip cut-ins (player 1 mirrored, so the two face each other). A fighter with
// no strip yet shows their art framed on the head in that half.
export function playVsIntro({playerName='Amy', enemyName='Enemy', enemySub='', playerSub='', playerImg, playerArt, enemyImg, enemyArt, enemyColor='#ff3f6c', playerFlip=false, enemyFlip=false, playerStrip=null, enemyStrip=null, hold=null}, done){
  const layer = fx();
  layer.innerHTML = '';
  const wrap = document.createElement('div');
  wrap.className = 'vs3';
  wrap.style.setProperty('--enemy', enemyColor);
  const half = (cls, sub, name) => `<div class="vs3-half ${cls}"><div class="vs3-lines"></div><img class="vs3-img" alt=""><div class="vs3-name"><small>${sub}</small>${name}</div></div>`;
  wrap.innerHTML = half('top', playerSub || tx('Player 1','プレイヤー1'), playerName) + half('bottom', enemySub || tx('Player 2','プレイヤー2'), enemyName) +
    `<div class="vs3-slash"></div><div class="vs3-vs">VS</div>`;
  layer.append(wrap);
  const [ph, eh] = wrap.querySelectorAll('.vs3-half');
  const [pi, ei] = wrap.querySelectorAll('.vs3-img');
  const setup = (box, img, strip, art, fallback, flip, target, stripMirror) => {
    if(strip){ box.classList.add('has-strip'); img.src = strip; fitStrip(img, {box, target, mirrored: stripMirror, fill: 'cover', pass: target < .5 ? 'left' : 'right', stay: true}); return; }
    box.classList.add('has-art');
    img.src = art || fallback; img.onerror = ()=>{ img.onerror = null; img.src = fallback; };
    if(flip) img.style.scale = '-1 1';
    fitArt(img, box, target);   // whole drawing, fitted in the half
  };
  // always face each other: player 1 looks right, player 2 looks left
  setup(ph, pi, playerStrip, playerArt || 'assets/sprites/clean/fullbody/amy.png', playerImg, playerFlip, .36, stripFacing(playerStrip) === 'L');
  setup(eh, ei, enemyStrip, enemyArt || enemyImg, enemyImg, enemyFlip, .64, stripFacing(enemyStrip) === 'R');
  let ended = false;
  const end = ()=>{ if(ended) return; ended = true; wrap.classList.add('out'); setTimeout(()=>{ wrap.remove(); done&&done(); }, 380); };
  setTimeout(()=>{ wrap.classList.add('slam'); screenShake(); try{ AudioManager.playSfx('attack'); }catch(e){} }, 820);
  // `hold`: the fighters' 3D models loading. The VS screen stays up until they're in (Amber, Dec 13), so the
  // fight opens with everyone already there; a tap skips only once they are. Never more than 12 s.
  let loaded = !hold, wantEnd = false;
  const tryEnd = ()=>{ wantEnd = true; if(loaded) end(); };
  if(hold){ Promise.race([hold, new Promise(r => setTimeout(r, 12000))]).then(()=>{ loaded = true; if(wantEnd) end(); }); }
  setTimeout(tryEnd, 3200);   // long enough for the strips' slow pan
  wrap.addEventListener('click', tryEnd);
}

// Cut-in flash: the character's eye strip whooshes across the screen (left to right for
// player 1 and Amy's side, right to left for player 2), name plate underneath. Without a
// strip it falls back to the old blue band with their art.
export function playSupportCutin({name, art, title, line='', glitch=false, strip=null, side='player'}, done){
  const wrap = document.createElement('div');
  wrap.className = 'support-cutin' + (glitch ? ' glitch' : '') + (strip ? ' strip' : '') + (side === 'enemy' ? ' from-right' : '');
  const text = `<div class="sc2-text"><small>${title}</small><b>${name}</b>${line?`<span>${line}</span>`:''}</div>`;
  wrap.innerHTML = strip ? `<div class="sc2-flash"><div class="sc2-stripbox"><img class="sc2-strip" alt=""></div>${text}</div>`
                         : `<div class="sc2-band"><div class="sc2-lines"></div><img class="sc2-art" alt="">${text}</div>`;
  fx().append(wrap);
  if(strip){
    const img = wrap.querySelector('.sc2-strip'); img.src = strip;
    // the face looks the way the strip travels, toward the other side (Amber, Dec 14: Mia's faced the wrong way)
    const facing = stripFacing(strip), mirrored = side === 'enemy' ? facing === 'R' : facing === 'L';
    fitStrip(img, {box: wrap.querySelector('.sc2-stripbox'), target: .52, mirrored, fill: 'flash', share: .86, pass: side === 'enemy' ? 'right' : 'left', dur: line ? 1.7 : 1.35});
  } else wrap.querySelector('.sc2-art').src = art;
  try{ AudioManager.playSfx('levelup'); }catch(e){}
  setTimeout(()=>{ wrap.remove(); done&&done(); }, line ? 1700 : 1350);
}

export function playSupportSummon(name, done){
  const wrap = document.createElement('div');
  wrap.className = 'support-aura';
  wrap.innerHTML = `<div class="support-banner">${name}<br><small>${tx('Support Summon','サポート召喚')}</small></div>`;
  fx().append(wrap);
  setTimeout(()=>{wrap.remove(); done&&done();}, 1000);
}

export function playSpecialCutin(label, side='player', done, vfxPath=null, cutinPath=null){
  // Full-screen cutin art flash
  if(cutinPath){
    const cutinEl = document.createElement('div');
    cutinEl.className = 'cutin-flash';
    cutinEl.style.cssText = 'position:absolute;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.7);animation:cutinShow 1.2s ease-out forwards;pointer-events:none;';
    const cutinImg = imageWithFallback(cutinPath, label + ' Cutin');
    cutinImg.style.cssText = 'max-width:90%;max-height:90%;object-fit:contain;animation:cutinZoom 1.2s ease-out;';
    cutinEl.append(cutinImg);
    fx().append(cutinEl);
    setTimeout(()=>cutinEl.remove(), 1200);
  }
  popFx(label, {vfxPath});
  screenShake();
  setTimeout(()=>done&&done(), cutinPath ? 1100 : 650);
}

export function playCameraFlash(){
  const div = document.createElement('div');
  div.className = 'flash';
  fx().append(div);
  setTimeout(()=>div.remove(), 850);
}

// A real-life interruption that bursts into the fight (used in every fight):
// a tilted comic sticker slams in, the event's emoji sprays across the field, the screen jolts.
function skipLabel(long){
  return long ? tx('Skip and continue', 'スキップして続ける') : tx('Skip ▸', 'スキップ ▸');
}
export function showLifeNotification({icon, app, text, hl = '', tone = 'wild', result = ''}, done){
  const host = fx();
  const b = document.createElement('div'); b.className = `life-burst tone-${tone}`;
  b.innerHTML = `<div class="lb-star"><span>${icon}</span></div><div class="lb-card"><small>${app}</small><b>${hl || app}</b><p>${text}</p>${result ? `<p class="lb-result">${result}</p>` : ''}</div>`;
  host.append(b);
  // emoji spray
  const rect = host.getBoundingClientRect();
  for(let i = 0; i < (motionReduced() ? 0 : 16); i++){
    const e = document.createElement('div'); e.className = 'lb-spray'; e.textContent = icon;
    e.style.left = (rect.width * (.3 + Math.random() * .4)) + 'px'; e.style.top = (rect.height * .3) + 'px';
    host.append(e);
    const ang = Math.random() * Math.PI * 2, d = 160 + Math.random() * Math.max(rect.width, rect.height) * .45;
    e.animate([{transform: 'translate(-50%,-50%) scale(.4) rotate(0deg)', opacity: 1},
      {transform: `translate(calc(-50% + ${Math.cos(ang) * d}px), calc(-50% + ${Math.sin(ang) * d + 120}px)) scale(${1 + Math.random()}) rotate(${(Math.random() - .5) * 540}deg)`, opacity: 0}],
      {duration: 1200 + Math.random() * 700, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards'}).onfinish = () => e.remove();
  }
  const stage = document.getElementById('stage');
  !motionReduced() && stage && stage.animate([{transform: 'rotate(0)'}, {transform: 'rotate(-1.2deg) translate(-8px,4px)'}, {transform: 'rotate(1deg) translate(8px,-4px)'}, {transform: 'rotate(0)'}], {duration: 420, easing: 'ease-out'});
  try{ AudioManager.playSfx('notification'); setTimeout(() => AudioManager.playSfx('damage'), 120); }catch(e){}
  screenShake();
  // A real Skip button on the card (keyboard-focusable); tapping anywhere on the card works too.
  // Otherwise it holds long enough to read (a bit longer when it has a result line).
  let finished = false;
  const hold = result ? 2800 : 2000;
  const finish = () => { if(finished) return; finished = true; b.classList.add('out'); setTimeout(() => { b.remove(); done && done(); }, 300); };
  const card = b.querySelector('.lb-card'); card.style.pointerEvents = 'auto'; card.style.cursor = 'pointer';
  const skip = document.createElement('button');
  skip.type = 'button'; skip.className = 'lb-skip'; skip.textContent = skipLabel();
  skip.setAttribute('aria-label', skipLabel(true));
  card.append(skip);
  card.addEventListener('click', finish);
  skip.addEventListener('keydown', e => { if(e.key === 'Escape') finish(); });
  try{ skip.focus({preventScroll: true}); }catch(e){}
  setTimeout(finish, hold);
}
