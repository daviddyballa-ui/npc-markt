import { $, $$, esc, store, uuid } from './common.js';
import { phoneLink } from './netz.js';
import { sticker, lookOf, OPTIONS, randomAvatar } from './figuren.js';
import { createStage } from './laden3d.js';
import { PLACES } from './engine.js';
const ransom = t => `<span class="t3">${esc(t)}</span>`;
const app = $('#app'), digits = s => String(s ?? '').replace(/\D/g, '').slice(0, 4), TITLE = 'Benimm dich wie ein NPC';
let av = store.get('avatar'); if (!av || !(av.o >= 0 && av.o < OPTIONS.o && av.f >= 0 && av.f < OPTIONS.f)) av = randomAvatar();
let key = sessionStorage.getItem('npc.key') || store.get('key'); if (!key || new URLSearchParams(location.search).has('neu')) key = uuid();
store.set('key', key); sessionStorage.setItem('npc.key', key); // zweiter Tab auf demselben Gerät mit ?neu ist eine zweite Person
let pin = digits(new URLSearchParams(location.search).get('pin')), name = store.get('name', ''), joined = store.get('room') === pin && !!name && !!pin, note = '', close = null, V = null, screen = '';
if (!pin && store.get('room')) { pin = store.get('room'); joined = !!name; }

// ---------- Leitung ----------
let link = null; const send = m => link?.send(m) ?? Promise.resolve();
function connect() {
  close?.(); link = phoneLink(pin, key, {
    onStatus(ok) { $('#net').hidden = ok; },
    onMessage(m) {
      if (m.t === 'hallo') send({ t: 'hi', name, av });
      if (m.t === 'gone') quit('Dieses Spiel gibt es nicht. Schau noch mal auf die PIN.');
      if (m.t === 'voll') quit('Der Laden ist voll. Mehr Leute passen nicht rein.');
      if (m.t === 'weg') quit('Du bist nicht mehr dabei. Du kannst wieder einsteigen.');
      if (m.t === 'host') $('#net').hidden = m.on;
      if (m.t === 's') return snap(m);
      if (m.t === 'view') { const old = V; V = m; store.set('room', pin); buzz(old, m); render(); }
    },
  }); window.link = link; close = link.close;
}
function quit(text = '') { close?.(); close = null; V = null; joined = false; store.set('room', null); if (/PIN/.test(text)) pin = ''; note = text; $('#net').hidden = true; screen = ''; render(); }
function buzz(a, b) { const v = p => navigator.vibrate?.(p); if (!a) return; if (b.caught && !a.caught) v([200, 80, 300]); else if (b.done > a.done) v(80); else if (b.phase === 'play' && a.phase !== 'play') v([60, 40, 60]); }

// ---------- Ansichten ----------
const mid = html => `<div class="mid">${html}</div>`, look = lookOf;
const views = {
  home: () => mid(`<h1 class="title">${ransom(TITLE, 'npc3')}</h1>${note ? `<p class="note">${esc(note)}</p>` : ''}<form class="card" id="f" novalidate><label for="pin">PIN vom großen Bildschirm</label><input id="pin" inputmode="numeric" autocomplete="off" maxlength="4" value="${pin}"><p class="problem" id="p" role="alert"></p><button class="go wide">Rein in den Laden</button></form>`),
  join: () => mid(`<h1 class="title small">${ransom(TITLE, 'npc3')}</h1>${note ? `<p class="note">${esc(note)}</p>` : ''}<form class="card" id="f" novalidate><div class="maker">${sticker(av)}<button type="button" data-a="o" aria-label="Andere Figur">Figur</button><button type="button" data-a="f" aria-label="Anderes Outfit">Outfit</button></div><label for="name">Dein Name</label><input id="name" maxlength="14" autocomplete="nickname" autocapitalize="words" spellcheck="false" enterkeyhint="go" value="${esc(name)}"><p class="problem" id="p" role="alert"></p><button class="go wide">Mitspielen</button></form>`),
  load: () => mid('<p class="note">Verbinde…</p>'),
  lobby: () => mid(`${sticker(V.av, 'boil')}<h1 class="title" style="font-size:${Math.min(3.2, 21 / V.name.length)}rem">${ransom(V.name)}</h1><p class="note">Du bist dabei. Gleich geht es los, schau auf den großen Bildschirm.</p><button class="link" id="bye">Runde verlassen</button>`),
  wait: () => mid(`${sticker(V.av, 'boil')}<p class="note">Die Runde läuft schon. In der nächsten bist du dabei.</p>`),
  intro: () => mid(V.role === 'guard'
    ? `<h1 class="title">${ransom('Du bist der Ladendetektiv', 'det')}</h1><p class="note">Finde die echten Menschen und wirf sie raus. Du hast nur 3 Rauswürfe.</p>`
    : `<p class="note">Das bist du im Laden. Verrat es niemandem!</p>${sticker(look(V.look), 'boil')}<p class="note">Finde deine Figur auf dem großen Bildschirm und benimm dich wie ein NPC.</p>`),
  play: () => V.role === 'guard'
    ? `<div class="pad-view guard"><header><h1>Ladendetektiv</h1><p id="info"></p></header><b id="left" class="num"></b><div class="pad" id="pad" aria-label="Detektiv bewegen"><i id="knob"></i><span>Wischen zum Laufen</span></div><button class="act kick" id="kick">RAUS!</button></div>`
    : `<div class="pad-view"><header class="me">${sticker(look(V.look))}<ol id="todo"></ol></header><div class="pad" id="pad" aria-label="Figur bewegen"><i id="knob"></i><span>Wischen zum Laufen</span></div><div class="acts"><button class="act dance" id="dance">Tanzen</button><button class="act do" id="act"></button></div></div>`,
  caught: () => mid(`<h1 class="title">${ransom('Erwischt!', 'erw')}</h1><p class="note">Du bist draußen. Hilf den anderen und verrate nichts.</p>`),
  result: () => mid(`${sticker(V.av)}<p class="score num">+${V.gain}</p><p class="note">${V.gain === 1 ? 'Punkt' : 'Punkte'} in dieser Runde, insgesamt ${V.score}.</p>${V.next ? '<p class="note">Als Nächstes bist du der Ladendetektiv.</p><button class="go wide" id="go">Nächste Runde starten</button>' : ''}`),
  final: () => mid(`${sticker(V.av, 'boil')}<h1 class="title">${ransom(V.place === 1 ? 'Gewonnen!' : `Platz ${V.place}`, 'pl' + V.place)}</h1><p class="note">${V.score} Punkte</p>`),
};
const wire = {
  home() { $('#f').onsubmit = e => { e.preventDefault(); pin = digits($('#pin').value); if (pin.length < 4) { $('#p').textContent = 'Die PIN hat vier Ziffern.'; return; } note = ''; render(); }; },
  join() {
    $$('[data-a]').forEach(b => { b.onclick = () => { const k = b.dataset.a; av = { ...av, [k]: (av[k] + 1) % OPTIONS[k] }; store.set('avatar', av); $('.maker .sticker').outerHTML = sticker(av); }; });
    $('#f').onsubmit = e => { e.preventDefault(); name = $('#name').value.trim(); if (!name) { $('#p').textContent = 'Gib noch deinen Namen ein.'; return $('#name').focus(); } store.set('name', name); store.set('avatar', av); note = ''; joined = true; connect(); render(); };
  },
  lobby() { $('#bye').onclick = () => { send({ t: 'bye' }); quit(); }; },
  play() {
    stick($('#pad'), $('#knob'));
    const tap = (id, t) => { const b = $(id); if (b) b.onpointerdown = e => { e.preventDefault(); if (!b.disabled) { send({ t }); navigator.vibrate?.(25); } }; if (b) b.onclick = e => { if (e.detail === 0 && !b.disabled) send({ t }); }; };
    tap('#dance', 'd'); tap('#act', 'a'); tap('#kick', 'k');
  },
  result() { const b = $('#go'); if (b) b.onclick = () => { b.disabled = true; send({ t: 'go' }); }; },
};
// ---------- Eigene 3D-Ansicht ----------
let stage = null, wanted = false, world = null, seen = new Set(), at = performance.now();
function prepare() {
  if (world?.id !== V.wid) { world = { id: V.wid, t: 0, chars: V.looks.map((look, i) => ({ i, look, x: 800, y: 580, out: 0 })), aim: { x: 800, y: 560 }, throws: 0, ready: false }; seen = new Set(); }
  world.marks = V.role === 'guest' && !V.caught ? V.todo.filter(t => !t.done).map(t => t.k) : [];
  if (!wanted) { wanted = true; createStage($('#stage')).then(s => { stage = s; frame(); }, () => { document.body.classList.add('flat'); }); }
}
function snap(m) {
  if (!world || m.id !== world.id) return; const s = world; s.t = m.T; s.ready = true;
  s.chars.forEach((c, i) => { const [x, y, f, o] = m.c.slice(i * 4, i * 4 + 4); Object.assign(c, { x, y, moving: !!(f & 1), dance: !!(f & 2) }); c.out = o ? c.out || m.T - o / 10 : 0; });
  Object.assign(s, { aim: { x: m.a[0], y: m.a[1], a: m.a[2], moving: !!m.a[3], point: !!m.a[4] }, target: m.g, throws: V?.role === 'guard' ? m.n : 0, order: m.o, wild: m.w, over: m.e });
  for (const k of m.u) if (!seen.has(k)) { seen.add(k); stage?.fx(k); }
  const l = $('#left'); if (l) l.textContent = m.l;
}
function frame() {
  requestAnimationFrame(frame); const now = performance.now(), dt = (now - at) / 1000; at = now;
  if (!world?.ready || !document.body.classList.contains('live')) return; world.t += dt;
  V.role === 'guest' && !V.caught ? stage.view('follow', world.chars[V.me]) : stage.view('aim', world.aim); stage.draw(world, dt);
  const c = world.chars[V.me]; if (c) $$('#todo [data-k]').forEach(i => { const [x, y, a, b] = PLACES[i.dataset.k].r; i.style.rotate = Math.atan2(y + b / 2 - c.y, x + a / 2 - c.x) + 'rad'; });
}
function live() {
  if (V.role === 'guard') { $('#info').textContent = V.throws ? `Noch ${V.throws} ${V.throws === 1 ? 'Rauswurf' : 'Rauswürfe'}` : 'Keine Rauswürfe mehr'; $('#kick').disabled = !V.throws; return; }
  const html = V.todo.map(t => `<li class="${t.done ? 'done' : ''}"><i data-k="${t.k}" aria-hidden="true">➤</i><span>${esc(t.text)}<small>${esc(t.where)}</small></span></li>`).join(''); if ($('#todo').dataset.h !== html) { $('#todo').dataset.h = html; $('#todo').innerHTML = html; }
  const a = $('#act'); a.disabled = !V.can || V.busy; a.textContent = V.busy ? 'Pssst…' : V.can || (V.done === 3 ? 'Alles erledigt, nicht auffallen!' : 'Geh zu einem Auftrag');
  $('#dance').setAttribute('aria-pressed', V.dance);
}
function render() {
  const k = !joined ? (pin.length === 4 ? 'join' : 'home') : !V ? 'load' : V.phase === 'play' && V.caught ? 'caught' : V.phase;
  const at = k + (V?.round ?? '') + (V?.role ?? '');
  document.body.className = V && ['play', 'caught'].includes(k) ? 'live' : V && k === 'intro' && V.role === 'guard' ? 'dark' : '';
  if (V?.looks) prepare();
  if (at !== screen) { screen = at; halt?.(); halt = null; app.innerHTML = views[k](); app.scrollTop = 0; wire[k]?.(); }
  if (k === 'play') live();
}

// ---------- Steuerkreuz ----------
let halt = null, want = null, last = [0, 0], busy = false;
async function flush() { if (busy) return; busy = true; while (want) { const [x, y] = last = want; want = null; await send({ t: 's', x: +x.toFixed(2), y: +y.toFixed(2) }); await new Promise(r => setTimeout(r, 35)); } busy = false; }
function push(x, y) { const [a, b] = want ?? last; if (Math.hypot(a - x, b - y) < .07 && !(x === 0 && y === 0 && (a || b))) return; want = [x, y]; flush(); }
function stick(pad, knob) {
  let id = null, ox = 0, oy = 0; const R = 62, keys = new Set();
  const show = (x, y) => { knob.style.transform = `translate(${x * R}px, ${y * R}px)`; };
  const end = e => { if (e && e.pointerId !== id) return; id = null; pad.classList.remove('on'); show(0, 0); push(0, 0); };
  pad.onpointerdown = e => { if (id !== null) return; e.preventDefault(); id = e.pointerId; pad.setPointerCapture(id); const r = pad.getBoundingClientRect(); ox = e.clientX; oy = e.clientY; pad.style.setProperty('--x', ox - r.left + 'px'); pad.style.setProperty('--y', oy - r.top + 'px'); pad.classList.add('on', 'used'); };
  pad.onpointermove = e => { if (e.pointerId !== id) return; let x = (e.clientX - ox) / R, y = (e.clientY - oy) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } show(x, y); l < .2 ? push(0, 0) : push(x, y); };
  pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = end;
  const dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const key = e => { if (!dirs[e.key]) return; e.preventDefault(); e.type === 'keydown' ? keys.add(e.key) : keys.delete(e.key); let x = 0, y = 0; keys.forEach(k => { x += dirs[k][0]; y += dirs[k][1]; }); push(x, y); };
  const blur = () => { keys.clear(); id = null; pad.classList.remove('on'); show(0, 0); push(0, 0); };
  addEventListener('keydown', key); addEventListener('keyup', key); addEventListener('blur', blur);
  halt = () => { removeEventListener('keydown', key); removeEventListener('keyup', key); removeEventListener('blur', blur); last = [0, 0]; want = null; };
}
document.addEventListener('contextmenu', e => e.preventDefault());
let lock; const awake = async () => { try { if (!document.hidden) lock = await navigator.wakeLock?.request('screen'); } catch {} }; document.addEventListener('visibilitychange', awake); addEventListener('pointerdown', () => { if (!lock || lock.released) awake(); });
if (joined) connect();
render();
