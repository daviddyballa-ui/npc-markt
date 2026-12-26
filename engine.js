// Spielregeln ohne Bildschirm: der Markt, die Kunden, die Aufträge, der Ladendetektiv. Läuft auf dem großen Bildschirm und in den Tests.
export const W = 2000, H = 1100, SPEED = 115, ROUND = 90, THROWS = 3, CROWD = 38, NEAR = 38, HUNT = 215, REACH = 115;
export const FLOOR = { x0: 45, y0: 185, x1: 1955, y1: 1068 };
/** Orte im Laden. r = Möbel (x, y, Breite, Höhe), todo = Auftrag, btn = Knopf auf dem Handy, fx = was alle sehen. */
export const PLACES = {
  pfand: { r: [70, 30, 170, 130], name: 'Pfand', todo: 'Tritt gegen den Pfandautomaten', btn: 'Treten', fx: 'KLIRR!' },
  brot: { r: [340, 30, 310, 130], name: 'Bäcker', todo: 'Pikse in alle Brötchen', btn: 'Piksen', fx: 'PIKS! PIKS!' },
  wurst: { r: [730, 30, 330, 130], name: 'Wursttheke', todo: 'Schnorr dir eine Kinderwurst', btn: 'Schnorren', fx: 'MJAM!' },
  pudding: { r: [1140, 30, 330, 130], name: 'Kühlregal', todo: 'Klau den letzten Pudding', btn: 'Klauen', fx: 'PUDDING WEG!' },
  mikro: { r: [1780, 30, 150, 130], name: 'Info', todo: 'Rülps ins Mikrofon', btn: 'Rülpsen', fx: 'BÖÖÖRP!' },
  obst: { r: [90, 320, 260, 150], name: 'Obst', todo: 'Leck an der Wassermelone', btn: 'Schlecken', fx: 'SCHLECK!' },
  truhe: { r: [1340, 330, 290, 110], name: 'Tiefkühl', todo: 'Steck den Kopf in die Tiefkühltruhe', btn: 'Kopf rein', fx: 'BIBBER!' },
  papier: { r: [1720, 320, 200, 130], name: 'Klopapier', todo: 'Wirf den Klopapier-Turm um', btn: 'Umwerfen', fx: 'RUMMS!' },
  suess: { r: [1100, 800, 80, 125], name: 'Kasse 1', todo: 'Nasch von der Quengelware', btn: 'Naschen', fx: 'KNUSPER!' },
};
/** Regalreihen, Kassen und sonstige Möbel ohne Auftrag. */
export const SHELVES = [
  [440, 300, 80, 320, 'NUDELN'], [620, 300, 80, 320, 'SÜSSES'], [800, 300, 80, 320, 'DROGERIE'], [980, 300, 80, 320, 'KONSERVEN'], [1160, 300, 80, 320, 'TIERFUTTER'],
  [440, 740, 80, 210, 'CHIPS'], [620, 740, 80, 210, 'SAFT'], [800, 740, 80, 210, 'MÜSLI'],
  [100, 610, 230, 80, 'WEIN'], [1330, 570, 260, 80, 'KAFFEE'], [1690, 570, 230, 80, 'HAUSHALT'],
];
/** Kleine Aufsteller zwischen den Gängen. */
export const STANDS = [[960, 830, 70, 70, 'korb'], [1810, 810, 110, 90, 'blumen'],
  [480, 1010, 120, 60, 'palette'], [700, 1005, 70, 70, 'korb'], [870, 1010, 130, 60, 'blumen'], [1110, 1010, 120, 60, 'palette'], [1450, 1005, 70, 70, 'korb'], [1620, 1010, 120, 60, 'palette']];
export const TILLS = [PLACES.suess.r, [1370, 800, 80, 125], [1640, 800, 80, 125]], DRINKS = [1540, 30, 170, 130], PROMO = [100, 800, 220, 90];
export const SOLID = [...Object.values(PLACES).map(p => p.r), ...SHELVES, ...TILLS, ...STANDS, DRINKS, PROMO];
export const ORDERS = {
  kasse: { text: 'Kasse 3 öffnet!', hint: 'Alle rennen hin!', ms: 6 },
  tanz: { text: 'Unser Lieblingslied!', hint: 'Alle tanzen!', ms: 5 },
  halt: { text: 'Taschenkontrolle!', hint: 'Keiner bewegt sich!', ms: 4 },
};
const KASSE3 = [1680, 965];
const PAD = 16, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const inside = (x, y, [a, b, w, h], p = PAD) => x > a - p && x < a + w + p && y > b - p && y < b + h + p;
export const free = (x, y) => x >= FLOOR.x0 && x <= FLOOR.x1 && y >= FLOOR.y0 && y <= FLOOR.y1 && !SOLID.some(r => inside(x, y, r));
const gap = (x, y, [a, b, w, h]) => Math.hypot(Math.max(a - x, 0, x - a - w), Math.max(b - y, 0, y - b - h));
export const placeAt = (x, y) => { let best = null, d = 62; for (const k in PLACES) { const g = gap(x, y, PLACES[k].r); if (g < d) { d = g; best = k; } } return best; };

// ---------- Wegsuche auf einem groben Raster ----------
const C = 25, NX = W / C, NY = H / C, open = new Uint8Array(NX * NY);
for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) open[j * NX + i] = free((i + .5) * C, (j + .5) * C) ? 1 : 0;
const cell = (x, y) => clamp(Math.floor(y / C), 0, NY - 1) * NX + clamp(Math.floor(x / C), 0, NX - 1);
function nearOpen(c) { if (open[c]) return c; for (let d = 1; d < 8; d++) for (let j = -d; j <= d; j++) for (let i = -d; i <= d; i++) { const x = c % NX + i, y = (c / NX | 0) + j; if (x >= 0 && y >= 0 && x < NX && y < NY && open[y * NX + x]) return y * NX + x; } return c; }
const clear = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 10); for (let i = 1; i <= n; i++) if (!free(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true; };
export function route(from, to) {
  if (clear(from, to)) return [to];
  const s = nearOpen(cell(...from)), g = nearOpen(cell(...to)), prev = new Int32Array(NX * NY).fill(-1), q = [g]; prev[g] = g;
  for (let n = 0; n < q.length && prev[s] < 0; n++) for (const d of [1, -1, NX, -NX]) { const c = q[n] + d; if (c >= 0 && c < open.length && open[c] && prev[c] < 0 && !(Math.abs(d) === 1 && (c / NX | 0) !== (q[n] / NX | 0))) { prev[c] = q[n]; q.push(c); } }
  if (prev[s] < 0) return [to];
  const pts = []; for (let c = s; ; c = prev[c]) { pts.push([(c % NX + .5) * C, ((c / NX | 0) + .5) * C]); if (c === g) break; } pts.push(to);
  const out = []; let at = from, i = 0;
  while (i < pts.length) { let k = i; for (let j = pts.length - 1; j > i; j--) if (clear(at, pts[j])) { k = j; break; } out.push(at = pts[k]); i = k + 1; }
  return out;
}

// ---------- Runde ----------
const shuffle = (a, R) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export function createRound({ players, guard, R = Math.random, looks = 72 }) {
  const w = { t: 0, left: ROUND, R, guard, aim: { x: W / 2 + 20, y: 690, vx: 0, vy: 0, a: 0, moving: false }, throws: THROWS, order: null, nextOrder: 11 + R() * 5, panic: 0, chars: [], events: [], people: {}, over: false, cool: 0 };
  const figs = shuffle(Array.from({ length: looks }, (_, i) => i), R), hidden = players.filter(id => id !== guard), n = Math.max(CROWD, hidden.length * 4);
  for (let i = 0; i < n; i++) {
    let x, y; do { x = FLOOR.x0 + R() * (FLOOR.x1 - FLOOR.x0); y = FLOOR.y0 + R() * (FLOOR.y1 - FLOOR.y0); } while (!free(x, y));
    w.chars.push({ i, cart: i % 4 === 1, a: R() * 6.28, look: figs[i], x, y, dir: R() < .5 ? -1 : 1, moving: false, dance: false, owner: null, out: 0, path: [], wait: R() * 3, busy: 0, freeAt: 0, lag: 0, deaf: false, ph: R() * 9 });
  }
  shuffle(w.chars.map(c => c.i), R).slice(0, hidden.length).forEach((i, k) => {
    const id = hidden[k], c = w.chars[i]; c.owner = id;
    w.people[id] = { char: i, vx: 0, vy: 0, dance: false, todo: shuffle(Object.keys(PLACES), R).slice(0, 3).map(k => ({ k, done: false })), caught: false };
  });
  w.chars.sort((a, b) => a.i - b.i);
  return w;
}
const spot = (w, k) => { const [a, b, bw, bh] = PLACES[k].r; for (let n = 0; n < 40; n++) { const x = a - 45 + w.R() * (bw + 90), y = b - 45 + w.R() * (bh + 90); if (free(x, y)) return [x, y]; } return [W / 2 + 20, 690]; };
const anywhere = w => { for (;;) { const p = [FLOOR.x0 + w.R() * (FLOOR.x1 - FLOOR.x0), FLOOR.y0 + w.R() * (FLOOR.y1 - FLOOR.y0)]; if (free(...p)) return p; } };
const go = (c, to) => { c.path = route([c.x, c.y], to); };
function move(c, vx, vy, dt, speed) {
  const l = Math.hypot(vx, vy); c.moving = l > .01; if (!c.moving) return;
  const nx = c.x + vx / l * speed * dt, ny = c.y + vy / l * speed * dt;
  if (Math.abs(vx) > .15 * l) c.dir = vx < 0 ? -1 : 1;
  c.a = Math.atan2(vx, vy);
  if (free(nx, ny)) { c.x = nx; c.y = ny; } else if (free(nx, c.y)) c.x = nx; else if (free(c.x, ny)) c.y = ny; else if (!free(c.x, c.y)) { c.x = nx; c.y = ny; }
}
/** Wohin der Einkaufswagen zeigt: wie die Laufrichtung, aber nie ins Regal hinein. */
export function cartAngle(x, y, a) { for (const d of [0, .4, -.4, .8, -.8, 1.2, -1.2, 1.6, -1.6, 2, -2, 2.5, -2.5, 3.1]) if (free(x + Math.sin(a + d) * 46, y + Math.cos(a + d) * 46)) return a + d; return a; }
/** Niemand läuft durch andere hindurch: wer sich zu nahe kommt, schiebt sich zur Seite. Gilt für alle gleich. */
function spread(w) {
  const L = w.chars.filter(c => !c.out), dots = [];
  for (const c of L) { dots.push([c.x, c.y, c]); if (c.cart) { const a = cartAngle(c.x, c.y, c.a); dots.push([c.x + Math.sin(a) * 42, c.y + Math.cos(a) * 42, c]); } }
  const push = (c, x, y) => { if (free(c.x + x, c.y + y)) { c.x += x; c.y += y; } else if (free(c.x + x, c.y)) c.x += x; else if (free(c.x, c.y + y)) c.y += y; };
  for (let i = 0; i < dots.length; i++) for (let j = i + 1; j < dots.length; j++) {
    const [ax, ay, a] = dots[i], [bx, by, b] = dots[j]; if (a === b) continue; let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy); if (d >= NEAR) continue;
    if (d < .01) { dx = Math.sin(a.i + 1); dy = Math.cos(a.i + 1); d = 1; }
    const f = Math.min(3.2, (NEAR - d) * .28), x = dx / d * f, y = dy / d * f, s = .55; // etwas nach rechts ausweichen, damit sich niemand festläuft
    push(a, -x + (a.moving ? y * s : 0), -y - (a.moving ? x * s : 0)); push(b, x - (b.moving ? y * s : 0), y + (b.moving ? x * s : 0));
  }
}
function npc(w, c, dt) {
  const o = w.order, on = o && !c.deaf && w.t - o.at > c.lag, R = w.R;
  let speed = SPEED;
  if (w.panic > 0) { speed = SPEED * 2.3; c.dance = false; if (!c.path.length) go(c, anywhere(w)); }
  else if (on && o.k === 'halt') { c.dance = false; c.moving = false; return; }
  else if (on && o.k === 'tanz') { c.dance = true; c.moving = false; return; }
  else if (on && o.k === 'kasse') {
    speed = SPEED * 1.7; c.dance = false;
    if (c.ran !== o.at) { c.ran = o.at; for (let n = 0; ; n++) { const p = [KASSE3[0] + (R() - .5) * 420, KASSE3[1] + 80 - R() * 330]; if (free(...p) || n > 60) { go(c, free(...p) ? p : KASSE3); break; } } }
  } else if (c.dance && c.wait <= 0) c.dance = false;
  if (c.path.length) {
    const [x, y] = c.path[0], dx = x - c.x, dy = y - c.y;
    const far = Math.hypot(dx, dy); if (far < (c.near ?? 1e9) - 6) { c.near = far; c.held = 0; } else c.held = (c.held || 0) + dt;
    if (c.held > 1.1) { c.path = []; c.near = 1e9; c.held = 0; c.moving = false; c.wait = .3 + R(); return; } // kommt nicht durch: kurz stehen, neues Ziel
    if (far < speed * dt + 2 || (c.path.length === 1 && far < 30 && c.held > .25)) { c.near = 1e9; c.held = 0; c.path.shift(); if (!c.path.length) { c.moving = false; c.wait = .5 + R() * R() * 6; } return; }
    // Kunden bleiben manchmal mitten im Gang stehen, genau wie Menschen.
    if (!w.panic && !on && R() < dt * .06) { c.path = []; c.moving = false; c.wait = .4 + R() * 1.6; return; }
    return move(c, dx, dy, dt, speed);
  }
  c.moving = false; c.wait -= dt;
  if (c.wait <= 0 && !on) { if (R() < .05) { c.dance = true; c.wait = 1.2 + R() * 2; } else go(c, R() < .72 ? spot(w, Object.keys(PLACES)[Math.floor(R() * 9)]) : anywhere(w)); }
}
export function announce(w, k) { w.order = { k, at: w.t }; w.nextOrder = w.t + ORDERS[k].ms + 9 + w.R() * 8; for (const c of w.chars) { c.lag = .15 + w.R() * .75; c.deaf = w.R() < .06; } w.events.push({ e: 'order', k }); }
export function step(w, dt) {
  if (w.over) return;
  w.t += dt; w.left -= dt; w.cool = Math.max(0, w.cool - dt); w.panic = Math.max(0, w.panic - dt);
  if (w.order && w.t - w.order.at > ORDERS[w.order.k].ms) w.order = null;
  if (!w.order && !w.panic && w.t > w.nextOrder && w.left > 7) announce(w, Object.keys(ORDERS)[Math.floor(w.R() * 3)]);
  const rush = w.order?.k === 'kasse' ? 1.7 : w.panic > 0 ? 2.3 : 1;
  for (const c of w.chars) {
    if (c.out) continue;
    const p = c.owner && w.people[c.owner];
    if (!p) { npc(w, c, dt); continue; }
    if (c.busy > 0) {
      if (p.vx || p.vy) { c.busy = 0; }
      else { c.moving = false; c.busy -= dt; if (c.busy <= 0) { const t = p.todo.find(t => t.k === c.doing); t.done = true; w.events.push({ e: 'done', id: c.owner, k: t.k }); w.events.push({ e: 'fx', k: t.k, at: w.t + 1.3 }); if (p.todo.every(t => t.done)) p.at = w.t; } continue; }
    }
    c.dance = p.dance && !p.vx && !p.vy; if (p.vx || p.vy) p.dance = false;
    move(c, p.vx, p.vy, dt, SPEED * rush);
  }
  spread(w);
  // Der Detektiv läuft selbst durch den Laden, etwas schneller als die Kunden. Wer ihm im Weg steht, weicht aus.
  const a = w.aim; move(a, a.vx, a.vy, dt, HUNT * Math.min(1, Math.hypot(a.vx, a.vy)));
  for (const c of w.chars) { if (c.out) continue; const dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy); if (d >= NEAR || d < .01) continue; const f = Math.min(5, (NEAR - d) * .4), x = dx / d * f, y = dy / d * f; if (free(c.x + x, c.y + y)) { c.x += x; c.y += y; } else if (free(c.x + x, c.y)) c.x += x; else if (free(c.x, c.y + y)) c.y += y; }
  const alive = Object.values(w.people).filter(p => !p.caught);
  if (!alive.length) w.left = Math.min(w.left, 2.5);
  else if (alive.every(p => p.todo.every(t => t.done))) w.left = Math.min(w.left, 5);
  if (w.left <= 0) { w.left = 0; w.over = true; w.events.push({ e: 'over' }); }
}
const num = v => clamp(Number(v) || 0, -1, 1);
export function steer(w, id, x, y) {
  if (id === w.guard) { const l = Math.hypot(num(x), num(y)), k = l < .2 ? 0 : 1 / Math.max(1, l); w.aim.vx = num(x) * k; w.aim.vy = num(y) * k; return; }
  const p = w.people[id]; if (!p || p.caught) return;
  const l = Math.hypot(num(x), num(y)); p.vx = l > .25 ? num(x) / l : 0; p.vy = l > .25 ? num(y) / l : 0;
}
export function dance(w, id) { const p = w.people[id]; if (p && !p.caught) p.dance = !p.dance; }
/** Auftrag, der hier gerade möglich ist. */
export function chance(w, id) { const p = w.people[id]; if (!p || p.caught) return null; const c = w.chars[p.char], k = placeAt(c.x, c.y); return p.todo.some(t => t.k === k && !t.done) ? k : null; }
export function act(w, id) { const k = chance(w, id); if (!k || w.over) return false; const p = w.people[id], c = w.chars[p.char]; if (c.busy > 0 || p.vx || p.vy) return false; c.busy = 1.5; c.doing = k; p.dance = c.dance = false; return true; }
/** Wen der Detektiv gerade packen kann: in Reichweite, wer vor ihm steht zuerst. */
export function target(w) { const { x, y, a } = w.aim; let best = null, d = 1e9; for (const c of w.chars) { if (c.out) continue; const dx = c.x - x, dy = c.y - y, l = Math.hypot(dx, dy); if (l > REACH) continue; const g = l - (l > 1 ? (dx * Math.sin(a) + dy * Math.cos(a)) / l * 35 : 35); if (g < d) { d = g; best = c; } } return best; }
export function kick(w, id) {
  if (id !== w.guard || w.over || w.throws < 1 || w.cool > 0) return null;
  const c = target(w); if (!c) return null;
  w.throws--; w.cool = 1.5; c.out = w.t; c.dance = false; c.busy = 0;
  if (c.owner) { w.people[c.owner].caught = true; } else { w.panic = 4.5; w.order = null; for (const o of w.chars) { o.path = []; } }
  w.events.push({ e: 'out', char: c.i, id: c.owner });
  if (!w.throws) w.left = Math.min(w.left, 15);
  return c;
}
/** Punkte: 10 je Auftrag, 10 extra für alle drei, 10 fürs Nicht-Erwischtwerden mit mindestens einem Auftrag. Detektiv 20 je Treffer. */
export function points(w) {
  const out = { [w.guard]: Object.values(w.people).filter(p => p.caught).length * 20 };
  for (const id in w.people) { const p = w.people[id], n = p.todo.filter(t => t.done).length; out[id] = n * 10 + (n === 3 ? 10 : 0) + (n && !p.caught ? 10 : 0); }
  return out;
}

// ---------- Computer-Mitspieler zum Ausprobieren ----------
export function bot(w, id, dt) {
  const R = w.R;
  if (id === w.guard) {
    const b = w.gb ??= { wait: 7, path: [], plan: 0 }, all = w.chars.filter(c => !c.out); b.wait -= dt; b.plan -= dt;
    if (!b.who || b.who.out) { const sus = all.find(c => c.owner && R() < .06); b.who = sus || all[Math.floor(R() * all.length)]; b.sure = !!sus || R() < .22; b.plan = 0; b.stay = 1 + R() * 2; if (!b.who) return steer(w, id, 0, 0); }
    if (Math.hypot(b.who.x - w.aim.x, b.who.y - w.aim.y) < 80) { steer(w, id, 0, 0); b.stay -= dt; if (b.stay < 0) { if (b.sure && b.wait < 0) { if (target(w) !== b.who && b.stay > -2) return; kick(w, id); b.wait = 5; } b.who = null; } return; }
    if (b.plan <= 0 || !b.path.length) { b.path = route([w.aim.x, w.aim.y], [b.who.x, b.who.y]); b.plan = 1; }
    const [x, y] = b.path[0], dx = x - w.aim.x, dy = y - w.aim.y, l = Math.hypot(dx, dy); if (l < 10) b.path.shift(); else steer(w, id, dx / l * .9, dy / l * .9);
    return;
  }
  const p = w.people[id]; if (!p || p.caught) return; const c = w.chars[p.char];
  const o = w.order;
  if (c.busy > 0) return;
  if (o && w.t - o.at > .5) { if (o.k === 'halt') return steer(w, id, 0, 0); if (o.k === 'tanz') { steer(w, id, 0, 0); if (!p.dance) dance(w, id); return; } }
  if (p.dance) dance(w, id);
  const todo = p.todo.find(t => !t.done), here = chance(w, id);
  c.bw = (c.bw ?? 2 + R() * 6) - dt;
  if (todo && here === todo.k && !c.bp?.length) { steer(w, id, 0, 0); if (c.bw < 0) { act(w, id); c.bw = 3 + R() * 6; } return; }
  if (!c.bp?.length) { if (c.bw > 0) return steer(w, id, 0, 0); c.bp = route([c.x, c.y], o?.k === 'kasse' ? KASSE3 : todo ? spot(w, todo.k) : anywhere(w)); c.bw = 2 + R() * 4; }
  const [x, y] = c.bp[0]; if (Math.hypot(x - c.x, y - c.y) < (c.bp.length > 1 ? 9 : 16)) { c.bp.shift(); if (!c.bp.length) steer(w, id, 0, 0); } else { steer(w, id, x - c.x, y - c.y); c.bt = Math.hypot((c.lx ?? 0) - c.x, (c.ly ?? 0) - c.y) < 25 ? (c.bt || 0) + dt : (c.lx = c.x, c.ly = c.y, 0); if (c.bt > 1.3) { c.bt = 0; c.bp = null; c.bw = 0; } }
}
