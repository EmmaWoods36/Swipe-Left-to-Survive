// Arcade matchmaking: everyone searching sits in one lobby room. Any two searchers pair up:
// the one with the smaller id proposes a private match room, the other accepts if still free.
// Both then leave the lobby and meet in that room, where the host (the proposer) sends the
// match setup. Everything here is peer-to-peer; see net.js.
import {join, myId, NET_VERSION} from './net.js';

const LOBBY = 'lobby-' + NET_VERSION;
const blocked = new Set();            // people you blocked this session (ids reset when they reload)
export const blockPeer = id => blocked.add(id);

let search = null;

// findMatch({fighter, tag, onStatus(text), onMatch({room, peer, host, hello}), onFail(reason)}) -> cancel()
export function findMatch({fighter, tag, onStatus = () => {}, onMatch, onFail = () => {}}){
  cancelSearch();
  const me = {fighter, tag, v: NET_VERSION};
  const S = search = {done: false, lobby: null, pending: null, seekers: new Map(), timers: []};
  const later = (fn, ms) => S.timers.push(setTimeout(() => { if(!S.done) fn(); }, ms));

  (async () => {
    const self = await myId();
    if(S.done) return;
    onStatus('lobby');
    const lobby = S.lobby = await join(LOBBY);
    if(S.done){ lobby.leave(); return; }
    const [sendSeek, onSeek] = lobby.makeAction('seek');
    const [sendOffer, onOffer] = lobby.makeAction('offer');
    const [sendAnswer, onAnswer] = lobby.makeAction('answer');

    const tryNext = () => {
      if(S.done || S.pending) return;
      // propose to someone with a bigger id; people with smaller ids propose to us
      const target = [...S.seekers.keys()].find(id => id > self && !blocked.has(id));
      if(!target) return;
      S.pending = target;
      const roomId = 'm-' + self.slice(0, 6) + '-' + Math.random().toString(36).slice(2, 8);
      S.pendingRoom = roomId;
      sendOffer({room: roomId, me}, target);
      later(() => { if(S.pending === target){ S.pending = null; S.seekers.delete(target); tryNext(); } }, 7000);
    };
    const paired = (peer, roomId, host, them) => {
      if(S.done) return;
      S.done = true;
      S.timers.forEach(clearTimeout);
      setTimeout(() => lobby.leave(), 600);   // let the last lobby message get out first
      onStatus('connecting');
      startMatchRoom({roomId, peer, host, me, them, onMatch, onFail});
    };

    lobby.onPeerJoin(id => sendSeek(me, id));
    lobby.onPeerLeave(id => { S.seekers.delete(id); if(S.pending === id){ S.pending = null; tryNext(); } });
    onSeek((d, id) => {
      if(S.done || blocked.has(id) || !d || d.v !== NET_VERSION) return;
      S.seekers.set(id, d);
      tryNext();
    });
    onOffer((d, id) => {
      if(S.done) return;
      const free = (!S.pending || S.pending === id) && !blocked.has(id) && d?.me?.v === NET_VERSION;
      sendAnswer({ok: free, room: d?.room, me}, id);
      if(free) paired(id, d.room, false, d.me);
    });
    onAnswer((d, id) => {
      if(S.done || S.pending !== id) return;
      if(d?.ok && d.room === S.pendingRoom) paired(id, d.room, true, d.me);
      else { S.pending = null; S.seekers.delete(id); tryNext(); }
    });
    onStatus('searching');
  })().catch(e => { if(!S.done){ S.done = true; onFail('network'); } console.warn('[pvp] lobby failed', e); });

  return cancelSearch;
}

export function cancelSearch(){
  if(!search) return;
  const S = search; search = null;
  if(!S.done){ S.done = true; S.timers.forEach(clearTimeout); try{ S.lobby?.leave(); }catch(e){} }
}

// In the private room: wait for the partner, swap hellos, hand over a ready connection.
async function startMatchRoom({roomId, peer, host, me, them, onMatch, onFail}){
  let room;
  try{ room = await join(roomId); }catch(e){ onFail('network'); return; }
  let met = false;
  const giveUp = setTimeout(() => { if(!met){ room.leave(); onFail('connect'); } }, 25000);
  const [sendHello, onHello] = room.makeAction('hello');
  room.onPeerJoin(id => { if(id === peer) sendHello(me, id); });
  onHello((d, id) => {
    if(id !== peer || met) return;
    met = true; clearTimeout(giveUp);
    sendHello(me, id);   // in case they joined after our first hello went out
    onMatch({room, peer, host, them: d || them});
  });
}
