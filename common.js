export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const uuid = () => crypto.randomUUID?.() ?? '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (+c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +c / 4).toString(16));
export const store = {
  get(k, d = null) { try { return JSON.parse(localStorage.getItem('npc.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { v == null ? localStorage.removeItem('npc.' + k) : localStorage.setItem('npc.' + k, JSON.stringify(v)); } catch {} },
};
export const post = (url, o) => fetch(url, { method: 'POST', body: JSON.stringify(o), keepalive: true });
/** Dauerleitung vom Server. Bricht sie ab, verbindet sie sich von selbst neu. */
export function listen(pin, key, { onMessage, onStatus }) {
  let es, stop = false, again, seen = Date.now();
  const open = () => {
    clearTimeout(again); es?.close(); if (stop) return; seen = Date.now();
    es = new EventSource(`./ev?pin=${pin}&key=${key}`);
    es.onmessage = e => { const m = JSON.parse(e.data); if (m.t === 'gone' || m.t === 'voll') { stop = true; es.close(); } if (m.t === 'hallo') onStatus(true); onMessage(m); };
    es.onerror = () => { es.close(); if (stop) return; onStatus(false); again = setTimeout(open, 1200); };
  };
  const wake = () => { if (!document.hidden && !stop && es.readyState !== 1) open(); };
  document.addEventListener('visibilitychange', wake); addEventListener('pageshow', wake); open();
  return () => { stop = true; clearTimeout(again); es.close(); document.removeEventListener('visibilitychange', wake); };
}
