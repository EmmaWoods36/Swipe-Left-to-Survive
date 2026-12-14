import {state,countDefeatedRedFlags} from '../state.js';

export const HP_PER_BAR = 50;

export function amyBarCount(){
  const wins = countDefeatedRedFlags();
  return Math.min(5, 1 + Math.min(wins, 6) * 0.5);
}

export function syncAmyHp({healOnWin=false}={}){
  const oldMax = state.amyMaxHp || HP_PER_BAR;
  const bars = amyBarCount();
  const nextMax = Math.round(bars * HP_PER_BAR);
  state.amyBars = bars;
  if(healOnWin){
    state.amyMaxHp = nextMax;
    state.amyHp = Math.min(nextMax, (state.amyHp || oldMax) + 22);
  }else{
    // Fights never start below 40% (a second wind), and the battle log says so when it
    // kicks in. It used to be a silent 72% floor, which made food and rest pointless.
    const raw = (state.amyHp ?? oldMax) / oldMax;
    const ratio = Math.max(.4, Math.min(1, raw));
    state.amyMaxHp = nextMax;
    state.amyHp = Math.round(nextMax * ratio);
    return {secondWind: raw < .4};
  }
}

export function algorithmBars(){
  if(state.amyBars >= 4) return 4.5;
  if(state.amyBars >= 3.5) return 4;
  return 3.5;
}

export function patternBars(){
  return state.amyBars >= 4 ? 5 : 4;
}

export function enemyBarCount(enemy){
  if(!enemy) return 1;
  if(enemy.id === 'algorithm') return algorithmBars();
  if(enemy.id === 'pattern') return patternBars();
  return enemy.bars || 2;
}

export function hpForBars(bars){ return Math.round(bars * HP_PER_BAR); }

// Nearly out: 6 HP or less (Amber, Dec 14). They go dizzy: stars swirl round the head, and a sway.
// A plain number of HP, not a share of the bar, so it means the same for every fighter.
export const DIZZY_HP = 6;
export const isLowHp = hp => hp > 0 && Math.round(hp) <= DIZZY_HP;   // rounded, as the bar shows it

// Layered life bars, fighting-game style (Amber, Dec 12: "4 bars on top of each other", not 4 next to
// each other). One full-width bar shows the layer being worn down; the next layer's colour waits
// underneath; a white trail drains after each hit; ×N and the pips say how many layers are left.
// A fractional top layer (2.5 bars) still fills the whole width: it's just a shorter layer.
export function renderHealthBar(target, {name, hp, maxHp, bars}){
  if(!target) return; // battle screen already replaced by a story scene
  const whole = Math.ceil(bars);
  const cap = k => Math.max(1, Math.min(HP_PER_BAR, maxHp - (k - 1) * HP_PER_BAR));
  const L = hp <= 0 ? 0 : Math.min(whole, Math.ceil(hp / HP_PER_BAR - 1e-9));
  const frac = L ? Math.max(0, Math.min(1, (hp - (L - 1) * HP_PER_BAR) / cap(L))) : 0;
  const prev = target._hpPrev;
  const lag = prev && prev.L === L && prev.frac > frac ? prev.frac : frac;
  const broke = prev && prev.L > L;                          // a whole layer just went
  target._hpPrev = {L, frac};
  const pips = Array.from({length: whole}, (_, i) => `<i class="hp-pip bar${i + 1}${i + 1 <= L ? '' : ' gone'}"></i>`).join('');
  target.innerHTML = `
    <div class="hp-label"><span>${name}</span><span class="hp-nums"><span class="hp-pips">${pips}</span>${Math.max(0, hp)}/${maxHp}</span></div>
    <div class="hp-stack${broke ? ' broke' : ''}" title="${state.lang==='ja' ? `ゲージ${bars}本` : `${bars} ${bars===1?'bar':'bars'}`}">
      <div class="hp-under${L > 1 ? ' bar' + (L - 1) : ''}"></div>
      <div class="hp-lag" style="width:${lag * 100}%"></div>
      <div class="hp-fill${L ? ' bar' + L : ''}" style="width:${frac * 100}%"></div>
      ${whole > 1 && L > 0 ? `<b class="hp-count">×${L}</b>` : ''}
    </div>`;
  if(lag > frac){ const el = target.querySelector('.hp-lag'); requestAnimationFrame(() => requestAnimationFrame(() => { el.style.width = frac * 100 + '%'; })); }
}
