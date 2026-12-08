// Free-typing chat with your Arcade opponent. Side panel on desktop, a drawer on phones.
// Peer-to-peer like the match itself, so nothing is stored anywhere once you leave.
//
// Guard rails, because this is a stranger and the game is literally about red flags:
//  - slurs and "kys"-style lines are masked before they're shown (theirs) or sent (yours)
//  - phone numbers, emails and @handles are never sent; you get a nudge instead
//  - 200 characters a message, at most 5 messages per 5 seconds
//  - Mute hides their messages; Block leaves the match and they can't match you again this session
import {state} from '../state.js';

const L = (en, ja) => state.lang === 'ja' ? (ja || en) : en;
const MAX = 200;

// Masked words: hateful slurs + self-harm taunts. Stems with common letter swaps.
const BAD = [
  /n+[i1!|l]+[gq]{2,}(?:[e3]+r|[a@]+h?|u+h)s?/gi, /\bn[i1]g\b/gi, /f+[a@4]+[gq]+(?:[o0]+t+|[e3]+t+)?s?\b/gi, /\btr[a@4]nn(?:y|ie)s?\b/gi,
  /\br[e3]t[a@4]rd(?:s|ed)?\b/gi, /\bk[i1y]k[e3]s?\b/gi, /\bch[i1]nks?\b/gi, /\bsp[i1]cs?\b/gi, /\bw[e3]tb[a@4]cks?\b/gi,
  /\bc[o0]{2}ns?\b/gi, /\bd[y1]k[e3]s?\b/gi, /\bk+\s*y+\s*s+\b/gi, /\bkill\s+(?:ur|your)\s*self\b/gi, /\bgo\s+die\b/gi
];
export function clean(text){
  let t = String(text || '').slice(0, MAX);
  for(const re of BAD) t = t.replace(re, m => '★'.repeat(Math.min(m.length, 6)));
  return t;
}
const PERSONAL = [/[\w.+-]+@[\w-]+\.[\w.]{2,}/, /(?:\+?\d[\s().-]*){7,}/, /(?:^|\s)@[\w.]{3,}/, /\b(?:snap(?:chat)?|insta(?:gram)?|ig|discord|whats ?app|telegram|kik)\s*[:@-]/i];
const looksPersonal = t => PERSONAL.some(re => re.test(t));

let C = null;

// mountChat({room, peer, myTag, theirTag, onBlock}) -> {post(systemText), unmount()}
export function mountChat({room, peer, myTag, theirTag, onBlock}){
  unmountChat();
  const [sendMsg, onMsg] = room.makeAction('chat');
  const el = document.createElement('aside');
  el.id = 'pvpChat'; el.className = 'pvp-chat';
  el.setAttribute('aria-label', L('Chat with your opponent', '対戦相手とのチャット'));
  el.innerHTML = `
    <header class="pvp-chat-head">
      <div><b>${L('Chat', 'チャット')}</b><small>${esc(theirTag)}</small></div>
      <div class="pvp-chat-tools">
        <button type="button" class="pvp-mute" aria-pressed="false">${L('Mute', 'ミュート')}</button>
        <button type="button" class="pvp-block">${L('Block', 'ブロック')}</button>
        <button type="button" class="pvp-close" aria-label="${L('Close chat', 'チャットを閉じる')}">✕</button>
      </div>
    </header>
    <p class="pvp-chat-safety">${L('You’re talking to a stranger. Keep your number, socials and real name to yourself — that’s the whole point of this game.', '相手は知らない人。電話番号・SNS・本名は教えないで。それがこのゲームの教訓。')}</p>
    <ol class="pvp-chat-log" aria-live="polite"></ol>
    <form class="pvp-chat-form">
      <input type="text" maxlength="${MAX}" autocomplete="off" enterkeyhint="send" placeholder="${L('Say something…', 'メッセージ…')}" aria-label="${L('Message', 'メッセージ')}">
      <button type="submit" class="primary">${L('Send', '送信')}</button>
    </form>`;
  const toggle = document.createElement('button');
  toggle.type = 'button'; toggle.id = 'pvpChatToggle'; toggle.className = 'pvp-chat-toggle';
  toggle.innerHTML = `💬 <span>${L('Chat', 'チャット')}</span><i class="pvp-unread" hidden>0</i>`;
  document.body.append(el, toggle);
  document.body.classList.add('has-pvp-chat');

  const logEl = el.querySelector('.pvp-chat-log'), form = el.querySelector('form'), input = form.querySelector('input');
  const unread = toggle.querySelector('.pvp-unread');
  let muted = false, n = 0, sent = [];
  const isOpen = () => el.classList.contains('open') || matchMedia('(min-width: 821px)').matches && !el.classList.contains('closed');
  const add = (who, text, cls = '') => {
    const li = document.createElement('li');
    li.className = 'pvp-msg ' + cls;
    li.innerHTML = who ? `<b>${esc(who)}</b> <span></span>` : '<span></span>';
    li.querySelector('span').textContent = text;
    logEl.append(li);
    while(logEl.children.length > 120) logEl.firstChild.remove();
    logEl.scrollTop = logEl.scrollHeight;
  };
  const bump = () => { if(isOpen()) return; n++; unread.textContent = n > 9 ? '9+' : n; unread.hidden = false; toggle.classList.add('ping'); setTimeout(() => toggle.classList.remove('ping'), 600); };
  const setOpen = open => {
    el.classList.toggle('open', open); el.classList.toggle('closed', !open);
    toggle.setAttribute('aria-expanded', open);
    if(open){ n = 0; unread.hidden = true; setTimeout(() => input.focus({preventScroll: true}), 50); }
  };
  toggle.onclick = () => setOpen(!isOpen());
  el.querySelector('.pvp-close').onclick = () => setOpen(false);
  el.querySelector('.pvp-mute').onclick = e => {
    muted = !muted; e.currentTarget.setAttribute('aria-pressed', muted);
    e.currentTarget.textContent = muted ? L('Unmute', 'ミュート解除') : L('Mute', 'ミュート');
    add('', muted ? L(`${theirTag} is muted.`, `${theirTag}をミュートしました。`) : L(`${theirTag} is unmuted.`, `${theirTag}のミュートを解除。`), 'sys');
  };
  el.querySelector('.pvp-block').onclick = () => {
    if(!confirmBlock()) return;
    onBlock && onBlock();
  };
  // Escape closes the drawer (and the panel stays out of the way of game keys while typing)
  el.addEventListener('keydown', e => { if(e.key === 'Escape'){ setOpen(false); toggle.focus(); } e.stopPropagation(); });

  form.onsubmit = e => {
    e.preventDefault();
    const raw = input.value.trim(); if(!raw) return;
    if(looksPersonal(raw)){ add('', L('Not sent — looks like a number, email or social handle. Keep those for people you actually know.', '送信しませんでした。電話番号・メール・SNSっぽい内容は、知ってる人だけに。'), 'sys warn'); return; }
    const now = Date.now(); sent = sent.filter(t => now - t < 5000);
    if(sent.length >= 5){ add('', L('Slow down a sec.', 'ちょっと落ち着いて。'), 'sys'); return; }
    sent.push(now);
    const text = clean(raw);
    sendMsg({text}, peer);
    add(L('You', 'あなた'), text, 'me');
    input.value = '';
  };
  onMsg((d, from) => {
    if(from !== peer || muted || !d || typeof d.text !== 'string') return;
    const text = clean(d.text).trim(); if(!text) return;
    add(theirTag, text, 'them'); bump();
    try{ if(!isOpen()) navigator.vibrate?.(30); }catch(e){}
  });

  add('', L(`Matched with ${theirTag}. Be nice. Or at least be funny.`, `${theirTag}とマッチ。優しくね。せめて面白く。`), 'sys');
  // desktop: open by default; phone: closed until tapped
  setOpen(matchMedia('(min-width: 821px)').matches);
  C = {el, toggle, add};
  return {post: text => add('', text, 'sys'), unmount: unmountChat};
}

function confirmBlock(){
  // no browser confirm() dialogs (they freeze the page) — a second tap within 3s confirms
  const b = document.querySelector('#pvpChat .pvp-block'); if(!b) return false;
  if(b.dataset.armed){ return true; }
  b.dataset.armed = '1'; const t = b.textContent; b.textContent = L('Tap again to block', 'もう一度でブロック');
  setTimeout(() => { if(b.isConnected){ delete b.dataset.armed; b.textContent = t; } }, 3000);
  return false;
}

export function chatNote(text){ C?.add('', text, 'sys'); }

export function unmountChat(){
  if(!C) return;
  C.el.remove(); C.toggle.remove(); C = null;
  document.body.classList.remove('has-pvp-chat');
}

function esc(s){ return String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c])); }
