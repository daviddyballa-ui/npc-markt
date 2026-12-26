// Leitung zwischen großem Bildschirm und Handys.
// Lokal reicht dev.js die Nachrichten weiter. Im Netz finden sich die Geräte über Supabase Realtime und reden danach
// direkt miteinander (WebRTC). Klappt der direkte Weg nicht, läuft alles gedrosselt über Realtime weiter.
import { URL_DB, KEY } from './config.js?v=50193f0daf';
import { RealtimeClient } from './vendor.js?v=50193f0daf';
import { post, listen, uuid } from './common.js?v=50193f0daf';
const ICE = { iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }] }, MAX = 24;
const fresh = () => new RealtimeClient(URL_DB.replace(/^http/, 'ws') + '/realtime/v1', { params: { apikey: KEY } });
let client; const rt = () => client ??= fresh();
const wait = ms => new Promise(r => setTimeout(r, ms)), idOf = key => key.replace(/-/g, '').slice(0, 20);
const cast = (ch, event, payload) => ch.send({ type: 'broadcast', event, payload });
/** Klopft beim großen Bildschirm an, ohne selbst mitzuhören. So sieht kein Handy, was andere schicken. */
const knock = (pin, payload) => fetch(URL_DB + '/realtime/v1/api/broadcast', { method: 'POST', headers: { apikey: KEY, 'content-type': 'application/json' }, body: JSON.stringify({ messages: [{ topic: 'npc:' + pin, event: 'x', payload, private: false }] }) }).catch(() => {});
const gathered = pc => Promise.race([wait(1500), new Promise(r => { if (pc.iceGatheringState === 'complete') r(); pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && r()); })]);
const parse = s => { try { return JSON.parse(s); } catch { return null; } };
/** Verwirft Nachrichten, die von einer neueren derselben Art überholt wurden (Wechsel zwischen beiden Wegen). */
const sieve = () => { let last = {}; return { ok: o => { if (!o?.m?.t || o.n < (last[o.m.t] ?? 0)) return false; last[o.m.t] = o.n; return true; }, reset() { last = {}; } }; };

/** Großer Bildschirm. Liefert { pin, key, base, send(an, nachricht), close() }. */
export async function hostLink(old, { onStatus, onMessage }) {
  if (!URL_DB) {
    const r = await (await post('./create', old ?? {})).json(), close = listen(r.pin, r.key, { onStatus, onMessage });
    return { ...r, close, send: (to, m) => post('./msg', { pin: r.pin, key: r.key, to, m }).catch(() => {}) };
  }
  const key = old?.key ?? uuid(), mark = idOf(key).slice(0, 8), all = new Map(); let pin = old?.pin, room, line, heard = 0, asked = 0, ended = false;
  let taken = false;
  for (;;) {
    pin ??= String(1000 + crypto.getRandomValues(new Uint32Array(1))[0] % 9000); taken = false;
    if (!await join()) { ended = true; line.disconnect(); throw new Error('Keine Verbindung'); }
    cast(room, 'x', { t: 'who', mark }); await wait(700); if (!taken) break;
    line.disconnect(); pin = null;
  }
  /** Jede Anmeldung bekommt eine eigene Leitung. Zwei Anmeldungen auf einer Leitung können sich gegenseitig abmelden. */
  function join() {
    line?.disconnect(); const l = line = fresh(); heard = 0; asked = Date.now();
    return new Promise(first => {
      room = l.channel('npc:' + pin, { config: { private: false } });
      room.on('broadcast', { event: 'x' }, ({ payload: o }) => {
        if (l !== line) return; heard = Date.now();
        if (o?.t === 'hi') return enter(String(o.id));
        if (o?.t === 'who' && o.mark !== mark) cast(room, 'x', { t: 'da', mark });
        if (o?.t === 'da' && o.mark !== mark) taken = true;
      }).subscribe(s => { if (l !== line || ended) return; if (s === 'SUBSCRIBED') { onStatus(true); first(true); echo(); } else { if (s !== 'CLOSED') onStatus(false); setTimeout(first, 8000, false); } });
    });
  }
  /** Hört der große Bildschirm sich selbst? Wenn nicht, ist die Leitung taub und wird neu aufgebaut. */
  async function echo() {
    const l = line, at = asked = Date.now(), res = await knock(pin, { t: 'echo', mark }); if (!res?.ok) return;
    await wait(3000); if (l === line && !ended && heard < at) { onStatus(false); join(); }
  }
  function put(c, m, loose) {
    const s = { n: ++c.n, m };
    if (c.dc?.readyState === 'open') { const d = loose && c.fast?.readyState === 'open' ? c.fast : c.dc; if (!loose || d.bufferedAmount < 2e4) d.send(JSON.stringify(s)); return; }
    if (loose) { const now = performance.now(), slow = [...all.values()].filter(x => x.dc?.readyState !== 'open').length; if (now - c.at < Math.max(180, slow * 40)) return; c.at = now; }
    if (c.live) cast(c.ch, 'h', s);
  }
  function enter(id) {
    if (!/^[a-f0-9]{20}$/.test(id)) return;
    const c = all.get(id); if (c) { if (!c.asked) { c.asked = true; c.seen = Date.now(); } if (c.live) hello(id, c); return; }
    if (all.size >= MAX) return;
    const k = { n: 0, at: 0, seen: Date.now(), live: false, asked: true, sieve: sieve(), ch: rt().channel(`npc:${pin}:${id}`, { config: { private: false } }) }; all.set(id, k);
    k.ch.on('broadcast', { event: 'p' }, ({ payload }) => got(id, k, payload)).subscribe(s => { const was = k.live; k.live = s === 'SUBSCRIBED'; if (k.live && !was && all.get(id) === k) hello(id, k); });
  }
  function hello(id, c) { c.sieve.reset(); c.n = 0; put(c, { t: '_yes' }); onMessage({ from: id, m: { t: 'on' } }); }
  function got(id, c, o) {
    if (all.get(id) !== c || !c.sieve.ok(o)) return; const { m } = o; c.seen = Date.now(); c.asked = false;
    if (m.t === '_p') return put(c, { t: '_q' }); if (m.t === '_bye') return drop(id, c); if (m.t === '_o') return answer(id, c, m.sdp).catch(() => {});
    if (m.t[0] !== '_' && m.t !== 'on' && m.t !== 'off') onMessage({ from: id, m });
  }
  async function answer(id, c, sdp) {
    c.pc?.close(); const pc = c.pc = new RTCPeerConnection(ICE); c.dc = c.fast = null;
    pc.ondatachannel = ({ channel: d }) => { if (c.pc !== pc) return; d.onmessage = e => got(id, c, parse(e.data)); if (d.label === 'l') c.fast = d; else { c.dc = d; d.onclose = () => { if (c.dc === d) c.dc = c.fast = null; }; } };
    await pc.setRemoteDescription({ type: 'offer', sdp }); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc);
    if (c.pc === pc) put(c, { t: '_a', sdp: pc.localDescription.sdp });
  }
  function drop(id, c) { all.delete(id); c.pc?.close(); rt().removeChannel(c.ch); onMessage({ from: id, m: { t: 'off' } }); }
  const watch = setInterval(() => { for (const [id, c] of all) if (Date.now() - c.seen > 13000) drop(id, c); if (Date.now() - Math.max(asked, heard) > 8000) echo(); }, 2000);
  return {
    pin, key, base: new URL('./', location.href).href,
    async send(to, m) { if (to === '*') for (const c of all.values()) put(c, m, m.t === 's'); else { const c = all.get(to); if (c) put(c, m); } },
    close() { ended = true; clearInterval(watch); for (const c of all.values()) { c.pc?.close(); rt().removeChannel(c.ch); } all.clear(); line.disconnect(); },
    stats: () => [...all.values()].map(c => c.dc?.readyState === 'open' ? 'direkt' : 'umweg'),
  };
}

/** Handy. Liefert { send(nachricht), close() }. */
export function phoneLink(pin, key, { onStatus, onMessage }) {
  if (!URL_DB) return { close: listen(pin, key, { onStatus, onMessage }), send: m => post('./msg', { pin, key, m }).catch(() => {}) };
  const id = idOf(key), sv = sieve(); let ch, line, fixed = 0;
  let up = false, ever = false, stop = false, live = false, since = 0, asked = 0, seen = Date.now(), pinged = 0, n = 0, dc = null, pc = null, tries = 0, dialed = 0, lastSteer = 0, held = null;
  const raw = m => { const o = { n: ++n, m }; if (dc?.readyState === 'open') dc.send(JSON.stringify(o)); else if (live) cast(ch, 'p', o); };
  function send(m) {
    if (stop) return Promise.resolve();
    // Auf dem Umweg nur etwa sieben Richtungswechsel je Sekunde, der letzte kommt immer an.
    if (m.t === 's' && dc?.readyState !== 'open') { clearTimeout(held); const d = 140 - (Date.now() - lastSteer); if (d > 0) { held = setTimeout(() => { lastSteer = Date.now(); raw(m); }, d); return Promise.resolve(); } lastSteer = Date.now(); }
    else if (m.t === 's') clearTimeout(held);
    raw(m); return Promise.resolve();
  }
  function lost() { up = false; since = Date.now(); asked = 0; onStatus(false); hang(); }
  function hang() { const p = pc; pc = dc = null; p?.close(); }
  function got(o) {
    if (stop || !o?.m) return; if (o.m.t === '_yes') sv.reset(); if (!sv.ok(o)) return; const { m } = o; seen = Date.now();
    if (m.t === '_yes') { if (up) return; up = ever = true; fixed = 0; tries = 0; n = 0; onStatus(true); onMessage({ t: 'hallo' }); return dial(); }
    if (m.t === '_q') return; if (m.t === '_a') return pc?.signalingState === 'have-local-offer' && pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }).catch(() => {});
    if (up) onMessage(m);
  }
  async function dial() {
    if (!window.RTCPeerConnection || tries >= 3) return; tries++; dialed = Date.now(); hang();
    try {
      const p = pc = new RTCPeerConnection(ICE), r = p.createDataChannel('r'), l = p.createDataChannel('l', { ordered: false, maxRetransmits: 0 });
      r.onmessage = l.onmessage = e => got(parse(e.data)); r.onopen = () => { if (pc === p) { dc = r; tries = 0; } };
      r.onclose = () => { if (dc !== r) return; dc = null; seen = Math.min(seen, Date.now() - 5000); raw({ t: '_p' }); };
      await p.setLocalDescription(await p.createOffer()); await gathered(p); if (pc === p && !stop) raw({ t: '_o', sdp: p.localDescription.sdp });
    } catch { hang(); }
  }
  function join() {
    line?.disconnect(); const l = line = fresh(); live = false; ch = l.channel(`npc:${pin}:${id}`, { config: { private: false } });
    ch.on('broadcast', { event: 'h' }, ({ payload }) => { if (l === line) got(payload); }).subscribe(s => { if (l !== line) return; live = s === 'SUBSCRIBED'; if (live && !up) { if (!fixed) since = Date.now(); asked = 0; } });
  }
  join();
  const opened = Date.now(), tick = setInterval(() => {
    const now = Date.now();
    if (!live && dc?.readyState !== 'open') { if (now - opened > 4000) onStatus(false); }
    if (up) { if (now - seen > 9000) return lost(); if (now - pinged > 3000) { pinged = now; raw({ t: '_p' }); } if (!dc && live && now - dialed > 12000) dial(); return; }
    if (!live) return;
    if (!ever && now - since > 15000) { close(); return onMessage({ t: 'gone' }); }
    if (now - Math.max(since, fixed) > 6000) { fixed = now; return join(); } // keine Antwort: eigene Leitung frisch aufbauen
    if (now - asked > 1600) { asked = now; knock(pin, { t: 'hi', id }); }
  }, 300);
  const wake = () => { if (!document.hidden && !stop && up && Date.now() - seen > 5000) lost(); }, bye = () => { if (up) raw({ t: '_bye' }); };
  document.addEventListener('visibilitychange', wake); addEventListener('pageshow', wake); addEventListener('pagehide', bye);
  function close() { if (stop) return; bye(); stop = true; clearInterval(tick); clearTimeout(held); document.removeEventListener('visibilitychange', wake); removeEventListener('pageshow', wake); removeEventListener('pagehide', bye); setTimeout(() => { hang(); line.disconnect(); }, 200); }
  return { send, close, direct: () => dc?.readyState === 'open' };
}
