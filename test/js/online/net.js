// Online plumbing for Arcade PvP.
//
// Real matches: Trystero (nostr strategy). Two browsers find each other through public nostr
// relays, then talk directly over WebRTC — no game server, which is what lets this stay a
// static GitHub Pages site. The relays only carry the introduction, never the match or chat.
//
// Testing: add ?net=local to the URL. Rooms then run over BroadcastChannel, so two tabs of the
// same browser can match, fight and chat with each other with no internet at all. Same API.

const APP_ID = 'swipe-left-to-survive-arcade';
export const NET_VERSION = 'slts-pvp-1';   // both players must match; bump when the protocol changes

const local = /[?&]net=local\b/.test(location.search);
let trystero = null;
async function lib(){
  if(!trystero) trystero = await import('../vendor/trystero-nostr.min.js');
  return trystero;
}

// one id per page load, the same in every room (Trystero's selfId behaves the same way)
const localSelf = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);

export async function myId(){ return local ? localSelf : (await lib()).selfId; }
export const isLocalNet = () => local;

// join(roomId) -> {makeAction(name) -> [send(data, peerId?), onReceive(cb(data, peerId))],
//                  onPeerJoin(cb), onPeerLeave(cb), getPeers(), leave()}
export async function join(roomId){
  if(local) return localRoom(roomId);
  const {joinRoom} = await lib();
  const room = joinRoom({appId: APP_ID}, roomId);
  const joins = [], leaves = [];
  room.onPeerJoin(id => joins.forEach(f => f(id)));
  room.onPeerLeave(id => leaves.forEach(f => f(id)));
  return {
    makeAction: name => {
      const [send, get] = room.makeAction(name.slice(0, 12));   // Trystero caps action names at 12 bytes
      return [(data, to) => send(data, to || null), cb => get((data, from) => cb(data, from))];
    },
    onPeerJoin: f => joins.push(f),
    onPeerLeave: f => leaves.push(f),
    getPeers: () => Object.keys(room.getPeers()),
    leave: () => { try{ room.leave(); }catch(e){} }
  };
}

function localRoom(roomId){
  const ch = new BroadcastChannel('slts-net-' + roomId);
  const peers = new Set(), joins = [], leaves = [], handlers = {};
  let left = false;
  const post = m => { if(!left) ch.postMessage({...m, from: localSelf}); };
  ch.onmessage = ({data: m}) => {
    if(left || m.from === localSelf || (m.to && m.to !== localSelf)) return;
    if(m.k === 'join' || m.k === 'here'){
      if(m.k === 'join') post({k: 'here', to: m.from});
      if(!peers.has(m.from)){ peers.add(m.from); setTimeout(() => joins.forEach(f => f(m.from)), 30); }
    } else if(m.k === 'leave'){
      if(peers.delete(m.from)) leaves.forEach(f => f(m.from));
    } else if(m.k === 'act' && peers.has(m.from)){
      (handlers[m.name] || []).forEach(f => f(m.data, m.from));
    }
  };
  const bye = () => { if(!left){ post({k: 'leave'}); left = true; ch.close(); } };
  addEventListener('pagehide', bye);
  setTimeout(() => post({k: 'join'}), 20);
  return {
    makeAction: name => [(data, to) => post({k: 'act', name, data, to: to || null}), cb => (handlers[name] ||= []).push(cb)],
    onPeerJoin: f => joins.push(f),
    onPeerLeave: f => leaves.push(f),
    getPeers: () => [...peers],
    leave: () => { removeEventListener('pagehide', bye); bye(); }
  };
}
