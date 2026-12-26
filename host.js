import { $, $$, esc, reduced, store } from './common.js?v=93335410e4';
import { hostLink } from './netz.js?v=93335410e4';
import { sticker, portrait, KAREN, DETEKTIV, lookOf, lookId, OPTIONS, randomAvatar } from './figuren.js?v=93335410e4';
import { qrSvg } from './vendor.js?v=93335410e4';
import { sound } from './sound.js?v=93335410e4';
import * as G from './engine.js?v=93335410e4';
import { createStage, wx, wz, FRONT } from './laden3d.js?v=93335410e4';
const scene = $('#scene'), MAX = 16, INTRO = 7000, title = t => `<span class="t3">${esc(t)}</span>`;
let room = null, stopListen = null, S = null, w = null, timers = [];
const later = (f, ms) => { timers.push(setTimeout(f, ms)); };
const people = () => [...S.players.values()], by = id => S.players.get(id);
const fresh = () => ({ phase: 'lobby', round: 0, rounds: 0, players: new Map(), guard: null });

// ---------- Leitung ----------
async function open(neu) {
  const old = neu ? null : store.get('host');
  stopListen?.(); stopListen = null;
  let r; try { r = await hostLink(old, { onStatus: ok => { $('#net').hidden = ok; }, onMessage: m => m.t === 'gone' ? open(true) : m.from && S && take(m.from, m.m) }); } catch { $('#net').hidden = false; return setTimeout(() => open(neu), 1500); }
  stopListen = r.close; window.room = r; const same = old && r.key === old.key; room = r; store.set('host', { pin: r.pin, key: r.key });
  S = fresh(); w = null;
  if (same) for (const p of store.get('saved', [])) S.players.set(p.id, { ...p, on: !!p.bot, sent: '' });
  show();
}
const tell = (id, m) => room.send(id, m);
const save = () => store.set('saved', people().map(({ id, name, av, score, bot }) => ({ id, name, av, score, bot })));
function take(id, m) {
  const p = by(id);
  if (m.t === 'hi') {
    const av = by(id)?.av ?? randomAvatar();
    let name = String(m.name ?? '').replace(/[\p{C}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14) || 'Gast';
    for (let n = 2; people().some(x => x.id !== id && x.name.toLowerCase() === name.toLowerCase()); n++) name = name.replace(/ \d+$/, '').slice(0, 11) + ' ' + n;
    if (p) Object.assign(p, { name, av, on: true, sent: '' }); else { if (S.players.size >= MAX) return tell(id, { t: 'voll' }); S.players.set(id, { id, name, av, on: true, score: 0, sent: '' }); sound.join(); }
    save(); if (S.phase === 'lobby') wall(); return views();
  }
  if (!p) return m.t === 'on' ? 0 : tell(id, { t: 'weg' });
  if (m.t === 'off') { p.on = false; if (w) G.steer(w, id, 0, 0); if (S.phase === 'lobby') wall(); return; }
  if (m.t === 'bye') { if (S.phase === 'lobby') { S.players.delete(id); save(); wall(); } else p.on = false; return; }
  if (m.t === 'go' && S.phase === 'result' && id === nextGuard()?.id) return next();
  if (S.phase !== 'play' || !w) return;
  if (m.t === 's') G.steer(w, id, m.x, m.y);
  if (m.t === 'd') G.dance(w, id);
  if (m.t === 'a') G.act(w, id);
  if (m.t === 'k') { if (!G.kick(w, id) && id === w.guard && w.cool <= 0) sound.nope(); }
  views();
}
/** Jedes Handy bekommt nur, was die Person selbst wissen darf. */
function views() {
  for (const p of people()) {
    if (p.bot || !p.on) continue;
    const v = { t: 'view', wid: S.wid, looks: w && ['intro', 'play'].includes(S.phase) ? w.chars.map(c => c.look) : undefined, phase: S.phase, round: S.round, name: p.name, av: p.av, score: p.score }, me = w?.people[p.id];
    if (S.phase === 'intro' || S.phase === 'play') {
      if (p.id === w.guard) Object.assign(v, { role: 'guard', throws: w.throws });
      else if (me) { const c = w.chars[me.char], k = G.chance(w, p.id); Object.assign(v, { role: 'guest', look: c.look, me: me.char, todo: me.todo.map(t => ({ k: t.k, text: G.PLACES[t.k].todo, where: G.PLACES[t.k].name, done: t.done })), done: me.todo.filter(t => t.done).length, can: k && G.PLACES[k].btn, busy: c.busy > 0, dance: me.dance, caught: me.caught }); }
      else v.phase = 'wait';
    }
    if (S.phase === 'result') Object.assign(v, { gain: S.gain[p.id] ?? 0, next: S.round < S.rounds && nextGuard()?.id === p.id });
    if (S.phase === 'final') v.place = 1 + people().filter(x => x.score > p.score).length;
    const s = JSON.stringify(v); if (s !== p.sent) { p.sent = s; tell(p.id, v); }
  }
}

// ---------- Ablauf ----------
const active = () => people().filter(p => p.on || p.bot);
/** Jede Runde rein zufällig, auch zweimal hintereinander. Das Los bleibt bis zur nächsten Runde gleich, damit die Ansage stimmt. */
const nextGuard = () => { const l = active(); l.forEach(p => { p.lot ??= Math.random(); }); return l.sort((a, b) => a.lot - b.lot)[0]; };
function next() {
  sound.unlock();
  if (S.phase === 'lobby') { if (active().length < 2) return; for (const p of people()) p.score = 0; S.round = 0; S.rounds = Math.min(6, active().length); return round(); }
  if (S.phase === 'result') return S.round < S.rounds && active().length > 1 ? round() : phase('final');
  if (S.phase === 'final') { S.round = 0; for (const p of people()) { p.score = 0; if (!p.on && !p.bot) S.players.delete(p.id); } save(); return phase('lobby'); }
}
function round() { const g = nextGuard(); people().forEach(p => { p.lot = Math.random(); }); S.round++; w = G.createRound({ players: active().map(p => p.id), guard: g.id, looks: OPTIONS.o * OPTIONS.f }); S.wid = Math.random().toString(36).slice(2, 8); save(); phase('intro'); later(() => phase('play'), INTRO); }
function phase(p) {
  timers.forEach(clearTimeout); timers = []; S.phase = p; $('#over').innerHTML = '';
  if (p === 'result') { S.gain = G.points(w); for (const id in S.gain) if (by(id)) by(id).score += S.gain[id]; for (const id in w.people) if (by(id)) by(id).av = lookOf(w.chars[w.people[id].char].look); by(w.guard).av = lookOf(DETEKTIV); save(); } // erst jetzt darf man sehen, wer welche Figur war
  show(); views();
}

// ---------- Bildschirme ----------
function show() { document.body.dataset.phase = S.phase; $('#where').textContent = S.phase === 'lobby' ? '' : `Runde ${S.round} von ${S.rounds}   PIN ${room.pin}`; screens[S.phase](); }
/** 3D-Figuren vorne im Laden, bei der Siegerehrung mit Namensschild. In der Lobby bleibt geheim, wer mitspielt. */
let tags = [];
function lineup(list) { stage?.show(list); tags = list; $('#tags').innerHTML = list.map(e => `<div class="tag3 ${e.off ? 'off' : ''}">${e.html}</div>`).join(''); }
function wall() {
  if (S.phase !== 'lobby' || !$('#start')) return; const n = active().length, bots = people().filter(p => p.bot).length;
  const c = $('.count'), t = n ? `<b class="num">${n}</b> ${n === 1 ? 'Person ist' : 'Leute sind'} dabei${bots ? `<small>davon ${bots} vom Computer</small>` : ''}` : 'Handy raus und Code scannen!'; if (c.dataset.t !== t) { c.dataset.t = t; c.innerHTML = t; }
  $('#less').hidden = !bots; $('#bot').disabled = S.players.size >= MAX; const s = $('#start'); s.disabled = n < 2; s.textContent = n < 2 ? (n ? 'Noch eine Person' : 'Ab 2 Leuten') : 'Laden öffnen';
}
const NAMES = ['Oma', 'Ben', 'Tante Ute', 'Mia', 'Opa Heinz', 'Kyla', 'Emre', 'Lena'];
const screens = {
  lobby() {
    sound.music('lobby'); stage?.view('lobby'); idle ??= quiet();
    scene.innerHTML = `<div class="lobby"><h1>${title('Benimm dich wie ein NPC')}</h1><section class="join"><p>Scannen und mitspielen</p><div class="qr" role="img" aria-label="QR-Code zum Mitspielen"></div><p class="url">${esc(room.base.replace(/^https?:\/\/|\/$/g, ''))}</p><p class="pin num">${room.pin}</p></section><p class="count" role="status"></p>
      <section class="setup"><ol><li><b>Untertauchen:</b> Benimm dich wie ein normaler Kunde.</li><li><b>Unsinn machen:</b> Erledige heimlich drei peinliche Aufträge.</li><li><b>Nicht auffliegen:</b> Der Ladendetektiv darf dreimal jemanden rauswerfen.</li></ol><div><span class="bots"><button class="plain" id="bot">Computer-Mitspieler dazu</button><button class="plain" id="less" aria-label="Computer-Mitspieler entfernen" hidden>−</button></span><button class="go" id="start" data-main></button></div></section></div>`;
    const v = new URL(import.meta.url).searchParams.get('v'); // so lädt jedes Handy dieselbe Fassung wie der große Bildschirm
    qrSvg(room.base + '?pin=' + room.pin + (v ? '&v=' + v : ''), { type: 'svg', margin: 0, errorCorrectionLevel: 'M' }).then(s => { const q = $('.qr'); if (q) q.innerHTML = s; });
    $('#start').onclick = next; $('#bot').onclick = () => { if (S.players.size >= MAX) return; const n = NAMES.find(n => !people().some(p => p.name === n)) ?? 'Gast ' + S.players.size, id = 'bot' + Math.random().toString(36).slice(2, 8); S.players.set(id, { id, name: n, av: randomAvatar(), bot: true, on: true, score: 0 }); save(); wall(); sound.join(); };
    $('#less').onclick = () => { const b = people().filter(p => p.bot).pop(); if (b) { S.players.delete(b.id); save(); wall(); } };
    lineup([{ look: DETEKTIV, x: 1.35, z: FRONT + 8.9, tagY: -9, html: '' }]); wall();
  },
  intro() {
    sound.music(null); sound.drumroll(INTRO - 1200); const g = by(w.guard); lineup([{ look: DETEKTIV, x: 0, z: FRONT + 8.9, tagY: -9, html: '' }]); stage?.view('hero');
    scene.innerHTML = `<div class="intro"><h2>${title(g.name)}</h2><p>ist der Ladendetektiv</p><p class="hint">Alle anderen: Schau auf dein Handy, da siehst du deine Figur.</p></div>`;
  },
  play() {
    sound.music('question'); sound.reveal(); lineup([]); stage?.view('big');
    scene.innerHTML = `<div class="play"><div class="bar"><span class="det">${sticker(lookOf(DETEKTIV))}<span><small>Ladendetektiv</small><b>${esc(by(w.guard).name)}</b></span></span><b class="num" id="sec"></b><span id="throws" role="img"></span><span id="rest"></span></div></div>`; bar();
  },
  result() {
    sound.music('board'); sound.fanfare(false); lineup([]);
    const g = by(w.guard), hits = Object.values(w.people).filter(p => p.caught).length, ps = Object.keys(w.people).filter(by).sort((a, b) => S.gain[b] - S.gain[a]), end = S.round >= S.rounds || active().length < 2;
    scene.innerHTML = `<div class="result"><h2>${title('Wer war wer?')}</h2><ul class="${ps.length > 8 ? 'many' : ''}">${ps.map((id, i) => { const p = by(id), me = w.people[id]; return `<li style="--i:${i}"><span class="was">${sticker(lookOf(w.chars[me.char].look))}</span><span><b>${esc(p.name)}</b><small>${me.caught ? 'Erwischt' : 'Nicht erwischt'}</small></span><span class="ticks" aria-label="${me.todo.filter(t => t.done).length} von 3 Aufträgen">${me.todo.map(t => `<i class="${t.done ? 'on' : ''}">${t.done ? '✓' : ''}</i>`).join('')}</span><strong>+${S.gain[id]}</strong></li>`; }).join('')}
      <li class="g" style="--i:${ps.length}"><span class="was">${sticker(lookOf(DETEKTIV))}</span><span><b>${esc(g?.name)}</b><small>Ladendetektiv, ${hits} erwischt</small></span><span></span><strong>+${S.gain[w.guard]}</strong></li></ul>
      <div class="foot"><p>Je Auftrag 10, alle drei +10, nicht erwischt +10. Detektiv: 20 je Treffer.</p><button class="go" data-main>${end ? 'Zur Siegerehrung' : `Weiter mit ${esc(nextGuard()?.name)} als Detektiv`}</button></div></div>`;
    $('[data-main]').onclick = next;
  },
  final() {
    sound.music('board'); sound.fanfare(true); stage?.view('final'); idle = quiet();
    const ps = people().sort((a, b) => b.score - a.score), top = ps.slice(0, 7), order = [5, 3, 1, 0, 2, 4, 6].filter(i => i < top.length), mid = order.indexOf(0);
    lineup(order.map((r, k) => { const p = top[r], place = 1 + ps.filter(x => x.score > p.score).length; return { look: lookId(p.av), x: (k - mid) * 1.35, z: FRONT + 9.2, h: Math.max(.25, 1.5 - (place - 1) * .38), c: [0xffc928, 0xc9d2d8, 0xc98350][place - 1] ?? 0xcf1420, dance: place <= 3, tagY: 2.7, html: `<b>${esc(p.name)}</b><i>${p.score}</i>` }; }));
    scene.innerHTML = `<div class="final"><h2>${title('Beste NPCs des Tages')}</h2><div class="foot"><p></p><button class="go" data-main>Noch mal spielen</button></div></div>`; $('[data-main]').onclick = next;
  },
};

// ---------- 3D-Bühne ----------
let stage = null, idle = null, last = performance.now(), fx = [], sentAt = 0, sending = false;
const quiet = () => { const q = G.createRound({ players: ['x', 'y'], guard: 'x', looks: OPTIONS.o * OPTIONS.f }); q.nextOrder = Infinity; q.left = Infinity; q.idle = 'i' + Math.random(); return q; };
const QUIP = ['Ich wollte nur Butter!', 'Ich komme hier jeden Tag her!', 'Mein Eis schmilzt!', 'Das wird eine schlechte Bewertung!', 'Ich zahle hier seit 1987!', 'Ich habe noch Pfand!'];
function bar() {
  const s = Math.ceil(w.left), el = $('#sec'); if (!el) return;
  if (el.textContent !== String(s)) { el.textContent = s; el.classList.toggle('hot', s <= 10); if (s <= 10 && s > 0 && !w.over) sound.tick(); }
  const t = $('#throws'); if (t.dataset.n !== String(w.throws)) { t.dataset.n = w.throws; t.setAttribute('aria-label', `Noch ${w.throws} Rauswürfe`); t.innerHTML = Array.from({ length: G.THROWS }, (_, i) => `<i class="${i < w.throws ? '' : 'off'}">RAUS</i>`).join(''); }
  const n = Object.values(w.people).filter(p => !p.caught).length, r = `Noch ${n} ${n === 1 ? 'Mensch' : 'Menschen'} im Laden`; if ($('#rest').textContent !== r) $('#rest').textContent = r;
}
const pop = (html, x, y, ms, cls = '') => { const o = $('#over'), el = document.createElement('div'); el.className = 'fx ' + cls; el.innerHTML = html; o.append(el); const h = el.offsetWidth / 2 + 14; if (x != null) el.style.cssText = `left:${Math.max(h, Math.min(innerWidth - h, x))}px;top:${Math.max(70, y)}px`; setTimeout(() => el.remove(), ms); };
function speak(t) { if (!sound.on || !window.speechSynthesis) return; try { const u = new SpeechSynthesisUtterance(t); u.lang = 'de-DE'; u.rate = 1.05; u.pitch = .9; speechSynthesis.speak(u); } catch {} }
function events() {
  for (const e of w.events.splice(0)) {
    if (e.e === 'fx') fx.push(e);
    if (e.e === 'order') { const o = G.ORDERS[e.k], el = document.createElement('div'); $('.order')?.remove(); el.className = 'order'; el.innerHTML = `<img src="${portrait(KAREN)}" alt=""><div>${title(o.text)}<p>${o.hint}</p></div>`; $('#over').append(el); setTimeout(() => el.remove(), o.ms * 1000); sound.ding(1); setTimeout(() => sound.ding(0), 260); setTimeout(() => speak(o.text), 700); }
    if (e.e === 'out') {
      const c = w.chars[e.char], p = by(e.id); $('.fx.big')?.remove(); stage?.boom(p ? .5 : 1);
      if (p) { sound.fanfare(false); pop(`${sticker(lookOf(c.look))}<div>${title('Erwischt!')}<p>Das war ${esc(p.name)}.</p></div>`, null, 0, 2800, 'big hit'); }
      else { sound.stop(); $('.order')?.remove(); pop(`${sticker(lookOf(c.look))}<div>${title('Das war ein NPC!')}<p>„${QUIP[e.char % QUIP.length]}“ Jetzt drehen alle durch.</p></div>`, null, 0, 3000, 'big'); }
    }
    if (e.e === 'over') { sound.stop(); pop(title('Ladenschluss!'), null, 0, 1400, 'big'); setTimeout(() => { if (S.phase === 'play') { window.speechSynthesis?.cancel?.(); phase('result'); } }, 1400); }
  }
  fx = fx.filter(e => { if (w.t < e.at) return true; const [x, y, ww, h] = G.PLACES[e.k].r; (w.used ??= []).push(e.k); stage?.fx(e.k); if (stage) pop(title(G.PLACES[e.k].fx), ...stage.project(wx(x + ww / 2), 2.6, wz(y + h / 2)), 2400); sound.slap(true); return false; });
}
/** Alle Handys bekommen dieselben Positionen. Wer ein Mensch ist, steht nicht dabei. */
async function broadcast() { if (sending) return; sending = true; try { await tell('*', { t: 's', id: S.wid, T: +w.t.toFixed(2), c: w.chars.flatMap(c => [Math.round(c.x), Math.round(c.y), (c.moving ? 1 : 0) + (c.dance ? 2 : 0), c.out ? Math.max(1, Math.round((w.t - c.out) * 10)) : 0]), a: [Math.round(w.aim.x), Math.round(w.aim.y), +w.aim.a.toFixed(2), w.aim.moving ? 1 : 0, w.cool > .6 ? 1 : 0], g: w.throws ? G.target(w)?.i ?? null : null, n: w.throws, o: w.order?.k ?? null, w: w.panic > 0, e: w.over, u: w.used ?? [], l: Math.ceil(w.left) }); } finally { sending = false; } }
setInterval(() => {
  const now = performance.now(); let dt = Math.min(1, (now - last) / 1000); last = now; if (!S) return;
  const live = S.phase === 'play', q = live ? w : ['lobby', 'final'].includes(S.phase) ? idle : null; if (!q) return;
  while (dt > 0) { const d = Math.min(dt, 1 / 30); if (live) for (const p of people()) if (p.bot) G.bot(w, p.id, d); G.step(q, d); dt -= d; }
  if (live) { events(); if (S.phase === 'play') { bar(); if (now - sentAt > 95) { sentAt = now; views(); broadcast(); } } } else q.events.length = 0;
}, 16);
let drawn = performance.now();
function frame() {
  const now = performance.now(), dt = (now - drawn) / 1000; drawn = now;
  if (stage && S) { const q = ['lobby', 'final'].includes(S.phase) ? idle : w; stage.draw(q && { id: q.idle ?? S.wid, t: q.t, chars: q.chars, aim: { ...q.aim, point: q.cool > .6 }, target: S.phase === 'play' ? G.target(q)?.i : null, throws: S.phase === 'play' ? q.throws : 0, order: S.phase === 'play' ? q.order?.k : null, wild: q.panic > 0, over: q.over }, dt);
    [...$('#tags').children].forEach((el, i) => { const e = tags[i], [x, y] = stage.project(e.x, (e.h || 0) + e.tagY, e.z); el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`; }); }
  requestAnimationFrame(frame);
}
createStage($('#stage'), { big: true }).then(s => { stage = s; window.stage = s; $('#load').hidden = true; if (S) show(); frame(); }, () => { $('#load').textContent = 'Dieser Browser zeigt kein 3D an. Öffne die Seite in Chrome oder Safari.'; });

// ---------- Rahmen ----------
$('#mute').onclick = e => { sound.toggle(); e.currentTarget.blur(); }; sound.onchange = () => { $('#mute').textContent = sound.on ? 'Ton ist an' : 'Ton ist aus'; }; sound.onchange();
$('#full').onclick = e => { e.currentTarget.blur(); document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); };
$('#fresh').onclick = e => { e.currentTarget.blur(); const d = $('#ask'); d.returnValue = ''; d.showModal(); d.onclose = () => { if (d.returnValue === 'ja') { timers.forEach(clearTimeout); for (const p of people()) if (!p.bot) tell(p.id, { t: 'weg' }); store.set('saved', []); open(true); } }; };
addEventListener('pointerdown', e => { if (!e.target.closest?.('#mute')) sound.unlock(); });
addEventListener('keydown', e => { sound.unlock(); if ($('dialog[open]') || e.repeat || e.target.closest('button,input')) return; if (e.key === 'f') $('#full').click(); if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('[data-main]:not(:disabled)', scene)?.click(); } });
const neu = new URLSearchParams(location.search).has('neu'); if (neu) { history.replaceState(null, '', location.pathname); store.set('saved', []); }
open(neu);
