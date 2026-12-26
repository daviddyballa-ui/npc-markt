// Der Supermarkt in 3D. Dieselbe Bühne läuft auf dem großen Bildschirm (Blick auf den ganzen Markt) und auf den Handys (Kamera hinter der Figur).
import * as T from './three3d.js?v=93335410e4';
import { PLACES, W as MW, H as MH, SHELVES, TILLS, DRINKS, PROMO, STANDS, cartAngle } from './engine.js?v=93335410e4';
import { Parts, clay, person, pose, light, KAREN, DETEKTIV } from './figuren.js?v=93335410e4';
export const wx = x => (x - MW / 2) / 50, wz = y => (y - MH / 2) / 50, FRONT = MH / 100 - 9;
const B = -MH / 100, X0 = MW / 100;
const ISLES = [...['obst', 'truhe', 'papier'].map(k => PLACES[k].r), ...TILLS, ...SHELVES, ...STANDS, PROMO].map(([x, y, w]) => [wx(x), wz(y), w / 50]);
const ball = new T.SphereGeometry(1, 14, 10), box = (w, h, d) => new T.BoxGeometry(w, h, d), soft = (w, h, d, r = .06) => new T.RoundedBoxGeometry(w, h, d, 2, r), cyl = (a, b, h, n = 16) => new T.CylinderGeometry(a, b, h, n);
const RED = 0xcf1420, GOODS = [0xe8391d, 0xffc928, 0x1fa85a, 0x2f7de0, 0xf25c9a, 0xff8a1f, 0x8e4fc4, 0xf7f3e8, 0x18a3a0, 0x7a3b1c];
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const clay2 = c => new T.MeshPhysicalMaterial({ color: c, roughness: .45, clearcoat: .3 });
function sign(text, w, h, { bg = '#cf1420', fg = '#fff', glow = .22 } = {}) {
  const t = canvas(1024, Math.round(1024 * h / w), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; let s = H * .66; g.font = `900 ${s}px Archivo, Arial`; const l = g.measureText(text).width; if (l > W * .9) s *= W * .9 / l; g.font = `900 ${s}px Archivo, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H * .54); });
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: glow, roughness: .5 }));
}
function tiles() {
  const R = seeded(77), N = 8, S = 1024, q = S / N, tint = ['#d9cfb6', '#cfc4a8', '#e0d7c0', '#b9cdb9', '#8fbcae', '#d6c7a2', '#a9c8bd', '#ddd2b8'];
  const map = canvas(S, S, g => { g.fillStyle = '#8f8a7c'; g.fillRect(0, 0, S, S); for (let i = 0; i < N * N; i++) { const x = i % N * q, y = Math.floor(i / N) * q, a = g.createLinearGradient(x, y, x + q, y + q); a.addColorStop(0, tint[Math.floor(R() * 8)]); a.addColorStop(1, tint[Math.floor(R() * 8)]); g.fillStyle = a; g.beginPath(); g.roundRect(x + 3, y + 3, q - 6, q - 6, 9); g.fill(); } });
  const bump = canvas(S, S, g => { g.fillStyle = '#000'; g.fillRect(0, 0, S, S); for (let i = 0; i < N * N; i++) { const x = i % N * q, y = Math.floor(i / N) * q; for (let k = 0; k < 7; k++) { g.fillStyle = `rgb(${110 + k * 22},${110 + k * 22},${110 + k * 22})`; g.beginPath(); g.roundRect(x + 2 + k * 1.6, y + 2 + k * 1.6, q - 4 - k * 3.2, q - 4 - k * 3.2, 10); g.fill(); } } });
  for (const t of [map, bump]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(5.6, 5.6); } bump.colorSpace = T.NoColorSpace;
  return new T.MeshPhysicalMaterial({ map, bumpMap: bump, bumpScale: 1.2, roughness: .2, clearcoat: .7, clearcoatRoughness: .12 });
}

function build(scene) {
  const P = new Parts(), G = new Parts(), L = new Parts(), R = seeded(4711), pick = a => a[Math.floor(R() * a.length)], A = (g, c, p, r, s) => P.add(g, c, p, r, s);
  // Boden, Wände, rotes Band, Holzlatten
  const floor = new T.Mesh(new T.PlaneGeometry(50, 50), tiles()); floor.rotation.x = -Math.PI / 2; floor.position.z = 6; floor.receiveShadow = true; scene.add(floor);
  const BW = X0 * 2 + 4.4, SW = X0 + 2.2, len = -B + 18;
  A(box(BW, 6, .3), 0xd9c8a4, [0, 3, B - .15]); A(box(BW, 1.15, .1), RED, [0, 4.55, B + .02]); A(box(BW, .16, .14), 0xffffff, [0, 3.93, B + .04]); A(box(BW, .3, .12), 0x4a3a2c, [0, .15, B + .03]);
  for (const s of [-1, 1]) { const z = B + len / 2; A(box(.3, 6, len), 0x2c5f57, [s * SW, 3, z]); A(box(.1, .5, len), RED, [s * (SW - .17), 4.7, z]); A(box(.12, .3, len), 0x23302d, [s * (SW - .2), .15, z]); }
  for (let i = 0; i < 28; i++) A(box(.14, 1.5, .1), i % 2 ? 0xa56a35 : 0x8f5727, [wx(330) + i * .24, 3.1, B + .05]);
  const at = k => { const [x, y, w, h] = PLACES[k].r; return [wx(x + w / 2), wz(y + h / 2), w / 50, h / 50]; };
  const shelf = (cx, cz, w, h, d, rows, face = 1, side = false) => { // Regal voller Ware
    const p = (x, y, z) => side ? [cx + z * face, y, cz + x] : [cx + x, y, cz + z * face], b = (a, y, c) => side ? box(c, y, a) : box(a, y, c);
    A(b(w, h, .08), 0x39444a, p(0, h / 2, -d / 2 + .04)); for (const s of [-1, 1]) A(b(.07, h, d), 0x2a3338, p(s * w / 2, h / 2, 0));
    for (let r = 0; r <= rows; r++) { const y = .12 + r * (h - .1) / rows; A(b(w, .05, d), 0x6f7b80, p(0, y, 0)); if (r < rows) { A(b(w, .09, .03), 0xffffff, p(0, y, d / 2 + .01)); const rh = (h - .1) / rows; for (let x = -w / 2 + .16; x < w / 2 - .14;) { const c = pick(GOODS), k = Math.floor(R() * 4), n = 2 + Math.floor(R() * 3), c2 = pick(GOODS); if (R() < .6) A(b(.13, .055, .02), pick([0xffe100, RED, 0xffe100]), p(x + .1, y, d / 2 + .03)); for (let i = 0; i < n && x < w / 2 - .14; i++) { const ph = rh * (.58 + (k * .08)); if (k === 0) { A(cyl(.085, .085, ph, 10), c, p(x, y + .03 + ph / 2, d * .12)); A(cyl(.088, .088, ph * .4, 10), c2, p(x, y + .03 + ph / 2, d * .12)); x += .2; } else if (k === 1) { A(cyl(.07, .085, ph * .7, 10), c, p(x, y + .03 + ph * .35, d * .12)); A(cyl(.03, .035, ph * .3, 8), 0xffffff, p(x, y + .03 + ph * .84, d * .12)); x += .2; } else { A(b(.2, ph, .22), c, p(x + .02, y + .03 + ph / 2, d * .1)); A(b(.14, ph * .35, .01), c2, p(x + .02, y + .03 + ph * .55, d * .1 + .115)); x += .235; } } x += .03; } } }
  };
  // Seitenwände voller Regale (hinter der Laufzone)
  for (const [sx, f] of [[-1, 1], [1, -1]]) for (const z of [-6.2, 1, 8.2]) shelf(sx * (SW - .7), z, 6.8, 2.6, .8, 5, f, true);
  for (const [x, y, w, h] of SHELVES) { const X = wx(x + w / 2), Z = wz(y + h / 2), up = h > w, l = (up ? h : w) / 50, o = .36; shelf(X - (up ? o : 0), Z - (up ? 0 : o), l, 1.75, .7, 3, -1, up); shelf(X + (up ? o : 0), Z + (up ? 0 : o), l, 1.75, .7, 3, 1, up); A(up ? box(1.5, .08, l + .06) : box(l + .06, .08, 1.5), 0x2a3338, [X, 1.8, Z]); if (up) for (let k = 0; k < Math.round(l); k++) A(soft(.5, .3 + R() * .2, .55, .04), pick([0xb9803f, 0xc99a5c, 0xe8391d, 0x2f7de0]), [X + (k % 2 - .5) * .6, 2.02, Z - l / 2 + .5 + k * (l - 1) / (Math.round(l) - 1)]); }
  { const [x, y, w, h] = DRINKS, X = wx(x + w / 2), Z = wz(y + h / 2); for (let i = 0; i < 4; i++) for (let l = 0; l < 5; l++) { const c = [0xe0301e, 0x1f63c9, 0x1c7a45, 0xffb31f][i], cx = X - w / 100 + .42 + i * .84, cy = .22 + l * .43; A(soft(.8, .4, 1.5, .04), c, [cx, cy, Z + .3]); if (l === 4) for (let k = 0; k < 6; k++) A(cyl(.06, .08, .34, 8), 0x6b3f1a, [cx - .24 + (k % 3) * .24, cy + .3, Z + .1 + Math.floor(k / 3) * .4]); } }
  { const [x, y, w, h] = PROMO, X = wx(x + w / 2), Z = wz(y + h / 2); A(box(w / 50, .16, h / 50), 0xa56a35, [X, .08, Z]); for (let l = 0; l < 3; l++) for (let i = 0; i < 5 - l; i++) for (let k = 0; k < 2; k++) A(soft(.74, .42, .74, .04), (i + k + l) % 2 ? 0xffc928 : 0xe8391d, [X - (4 - l) * .39 + i * .78, .4 + l * .44, Z + (k - .5) * .8]); }
  for (const [a, b, w, h, k] of STANDS) { const x = wx(a + w / 2), z = wz(b + h / 2), W = w / 50, D = h / 50;
    if (k === 'korb') { A(cyl(.62, .5, .85, 20), 0x1f63c9, [x, .43, z]); A(new T.TorusGeometry(.63, .05, 8, 26), 0xffffff, [x, .86, z], [Math.PI / 2, 0, 0]); for (let i = 0; i < 26; i++) { const q = i * 2.4, r = .1 + .1 * Math.sqrt(i); A(ball, pick(GOODS), [x + Math.sin(q) * r * .85, 1.05 - r * .3 + R() * .08, z + Math.cos(q) * r * .85], undefined, .15); } }
    else if (k === 'palette') { A(box(W, .14, D), 0xa56a35, [x, .07, z]); for (let l = 0; l < 2; l++) for (let i = 0; i < 3 - l; i++) { const c = [0x1f63c9, 0x1fa85a, 0xff8a1f][(i + l + Math.round(a / 100)) % 3], cx = x - (2 - l) * W / 6 + i * W / 3, y = .34 + l * .46; A(soft(W / 3 - .04, .4, D - .1, .04), c, [cx, y, z]); if (l || i === 0 || i === 2) for (let n = 0; n < 6; n++) A(cyl(.05, .07, .26, 8), n % 2 ? 0xf7f3e8 : c, [cx - .2 + (n % 3) * .2, y + .3, z - .2 + Math.floor(n / 3) * .4]); } }
    else { for (let l = 0; l < 3; l++) A(soft(W, .28 + l * .26, D / 3, .04), 0x8f5a2c, [x, .14 + l * .13, z + D / 3 - l * D / 3]); for (let l = 0; l < 3; l++) for (let i = 0; i < 5; i++) { const px = x - W / 2 + .24 + i * (W - .48) / 4, y = .3 + l * .26, pz = z + D / 3 - l * D / 3, c = pick([0xff4f8a, 0xffd21f, 0xffffff, 0x8e4fc4, 0xe8391d]); A(cyl(.13, .1, .24, 10), 0x2f7d6a, [px, y + .12, pz]); for (let n = 0; n < 5; n++) { const q = n * 1.26 + i, ox = Math.sin(q) * .11, oz = Math.cos(q) * .11; A(cyl(.012, .012, .3, 5), 0x2a8f45, [px + ox * .6, y + .36, pz + oz * .6]); A(ball, c, [px + ox, y + .54 + (n % 2) * .07, pz + oz], undefined, .075); } } } }
  { const [x, z, w] = at('pfand'); A(soft(w, 2.9, 1.9, .12), 0x49565c, [x, 1.45, z - .5]); A(soft(w - .5, 2.2, .1, .05), 0xc9d2d3, [x - .15, 1.45, z + .47]); A(new T.TorusGeometry(.5, .11, 12, 28), 0x22282b, [x - .45, 1.6, z + .54]); A(cyl(.5, .5, .05, 28), 0x0d0f10, [x - .45, 1.6, z + .5], [Math.PI / 2, 0, 0]); L.add(box(.8, .5, .04), 0x5dffa0, [x + .85, 2, z + .54]); A(box(.6, .12, .06), 0x111111, [x + .85, 1.5, z + .54]); A(box(.42, .55, .015), 0xffffff, [x + .85, 1.23, z + .6], [.12, 0, 0]);
    for (let i = 0; i < 2; i++) { const y = .3 + i * .42; A(soft(.9, .4, .7, .04), 0xe0301e, [x + w / 2 + .35, y, z - .1]); } for (let i = 0; i < 6; i++) A(cyl(.05, .06, .4, 8), i % 2 ? 0x2c7a42 : 0x7a4518, [x + w / 2 + .05 + (i % 3) * .28, 1.05, z - .25 + Math.floor(i / 3) * .32]); }
  { const [x, z, w] = at('brot'); A(soft(w, 2.8, .9, .06), 0x7a4a24, [x, 1.4, z - .9]); A(soft(w, 1, 1.1, .08), 0xb0713a, [x, .5, z + .55]); A(box(w - .1, .06, 1.15), 0xe9d2a8, [x, 1.02, z + .55]); for (let r = 0; r < 3; r++) { A(box(w - .3, .05, .7), 0xc98d4e, [x, 1.15 + r * .55, z - .45], [.14, 0, 0]); for (let i = 0; i < 11; i++) { const c = pick([0xd08a3c, 0xb9702a, 0xe3ab5d, 0x8f521f]), bx = x - w / 2 + .4 + i * .5; r === 1 ? A(new T.CapsuleGeometry(.1, .42, 4, 10), c, [bx, 1.3 + r * .55, z - .4], [1.35, 0, 0]) : A(ball, c, [bx, 1.27 + r * .55, z - .42], [.1, 0, 0], [.2, .13, .24]); } } for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) A(ball, pick([0xd9964a, 0xc77f35]), [x - w / 2 + .5 + i * .69, 1.13, z + .35 + j * .4], undefined, [.18, .12, .15]); L.add(box(w - .3, .05, .08), 0xffd9a0, [x, 2.72, z - .42]); }
  { const [x, z, w] = at('wurst'); A(box(w, 2.6, .12), 0xf7f7f3, [x, 1.3, z - 1.2]); A(cyl(.03, .03, w - .3, 8), 0x9aa3a6, [x, 2.5, z - .85], [0, 0, Math.PI / 2]); for (let i = 0; i < 12; i++) A(new T.CapsuleGeometry(.09 + R() * .05, .35 + R() * .3, 5, 10), pick([0xa83222, 0xc74a34, 0x8a2418, 0xd97a5a]), [x - w / 2 + .4 + i * .49, 2.05, z - .85]); A(soft(w, .85, 1.3, .08), RED, [x, .43, z + .55]); A(box(w, .1, 1.32), 0xffffff, [x, .88, z + .55]); for (let i = 0; i < 9; i++) { const c = pick([0xe88a82, 0xd9605a, 0xffd35a, 0xb9402f, 0xf4b8a8]), bx = x - w / 2 + .45 + i * .66; i % 3 === 1 ? A(cyl(.24, .24, .2, 20), 0xffcf4a, [bx, 1.04, z + .5]) : A(new T.CapsuleGeometry(.13, .5, 5, 12), c, [bx, 1.06, z + .5], [Math.PI / 2, 0, 0]); } G.add(box(w - .1, .5, .03), 0xffffff, [x, 1.2, z + 1.12], [-.28, 0, 0]); G.add(box(w - .1, .03, .75), 0xffffff, [x, 1.46, z + .68]); L.add(box(w - .2, .04, .05), 0xffffff, [x, 1.43, z + 1.0]); }
  { const [x, z, w] = at('pudding'); A(soft(w, 2.9, .8, .06), 0x2b363b, [x, 1.45, z - .75]); for (const s of [-1, 1]) A(box(.09, 2.9, 1.5), 0x2b363b, [x + s * w / 2, 1.45, z]); A(soft(w, .45, 1.6, .06), 0x39464c, [x, .22, z]); A(box(w, .14, 1.55), 0xe9eef0, [x, 2.85, z]); L.add(box(w - .2, .06, .1), 0xdff8ff, [x, 2.74, z + .65]); for (let r = 0; r < 4; r++) { const y = .55 + r * .56; A(box(w - .1, .04, 1.05), 0xffffff, [x, y, z - .05]); L.add(box(w - .2, .02, .03), 0xc8f4ff, [x, y - .02, z + .47]); for (let i = 0; i < 17; i++) for (let j = 0; j < 2; j++) { if (r === 2 && i === 8 && j) continue; const c = [0xf4d9b0, 0x7a4524, 0xf25c9a, 0xffd84a, 0x9fe05a][(Math.floor(i / 3) + r * 2) % 5], bx = x - w / 2 + .36 + i * .295; A(cyl(.115, .085, .24, 12), 0xfafafa, [bx, y + .14, z - .05 + j * .32]); A(cyl(.12, .12, .035, 12), c, [bx, y + .27, z - .05 + j * .32]); } } }
  { const [x, z, w] = at('mikro'); A(soft(w, 1.15, 1.7, .1), RED, [x, .57, z + .2]); A(soft(w + .2, .1, 1.9, .05), 0xffffff, [x, 1.18, z + .2]); A(soft(.8, .55, .06, .03), 0x15181a, [x - .7, 1.62, z], [-.15, .2, 0]); L.add(box(.68, .43, .01), 0x7fd0ff, [x - .695, 1.63, z + .04], [-.15, .2, 0]); A(new T.TubeGeometry(new T.CatmullRomCurve3([[.6, 1.2, .2], [.6, 1.55, .15], [.6, 1.8, .4]].map(v => new T.Vector3(...v))), 10, .03, 8), 0x22282b, [x, 0, z]); A(ball, 0x111111, [x + .6, 1.84, z + .48], undefined, .12); }
  { const [x, z, w, d] = at('obst'); A(soft(w, .75, d, .08), 0x8f5a2c, [x, .38, z]); for (let i = 0; i < 6; i++) A(box(w + .02, .02, .03), 0x6b3f1a, [x, .12 + i * .12, z + d / 2 + .005]); const crates = [[0xe23424, 0], [0x8fd13a, 1], [0xff9420, 0], [0xffd52e, 1], [0x7a2f8f, 0], [0xc3e04a, 1]]; crates.forEach(([c], i) => { const cx = x - w / 2 + .85 + (i % 3) * 1.65, cz = z - d / 4 + Math.floor(i / 3) * d / 2; if (i === 4) return; A(soft(1.5, .22, 1.12, .04), 0xb9803f, [cx, .86, cz]); for (let k = 0; k < 24; k++) { const fx = cx - .57 + (k % 6) * .228, fz = cz - .4 + Math.floor(k / 6) * .26; i === 3 ? A(new T.TorusGeometry(.17, .05, 7, 10, 2.2), c, [fx, 1, fz], [Math.PI / 2, 0, R()]) : A(ball, c, [fx + R() * .03, 1.02 + R() * .07, fz], undefined, .125 + R() * .02); } }); A(cyl(.55, .62, .12, 24), 0x1c7a45, [x, .8, z + d / 4]); }
  { const [x, z, w, d] = at('truhe'); A(soft(w, .85, d, .16), 0xf4f7f7, [x, .43, z]); A(box(w + .03, .16, d + .03), 0x1f63c9, [x, .28, z]); A(box(w - .4, .06, d - .4), 0xcdeffa, [x, .8, z]); for (let i = 0; i < 40; i++) A(soft(.44, .16, .5, .04), pick([0x1f63c9, 0xff8a1f, 0xffffff, 0xe8391d, 0x18a3a0, 0xffd84a]), [x - w / 2 + .5 + (i % 10) * .6, .88 + R() * .06, z - .72 + Math.floor(i / 10) * .48], [0, R() * .5, 0]); for (let i = 0; i < 3; i++) A(box(.05, .06, d - .2), 0x9fb0b6, [x - w / 2 + (i + .5) * w / 3, 1.02, z]); G.add(box(w - .25, .03, d - .25), 0xd8f6ff, [x, 1.02, z]); }
  { const [x, z, w, d] = at('papier'); A(soft(w, .2, d, .05), 0xa56a35, [x, .1, z]); }
  for (const [i, X] of TILLS.map(t => t[0] + 40).entries()) { // Kassen
    const x = wx(X), z = wz(TILLS[0][1] + 62); A(soft(1.55, .85, 2.5, .08), 0x5d6a70, [x, .42, z]); A(box(.62, .05, 1.75), 0x15181a, [x - .4, .88, z - .3]); for (let k = 0; k < 5; k++) A(soft(.2 + R() * .15, .14 + R() * .2, .2, .03), pick(GOODS), [x - .4 + (R() - .5) * .2, 1, z - 1 + k * .34]); A(soft(.6, .1, .55, .03), 0xb9c3c5, [x + .4, .9, z + .5]); A(soft(.4, .34, .06, .02), 0x15181a, [x + .4, 1.28, z + .15], [-.3, 0, 0]); L.add(box(.32, .25, .01), 0x8fe0ff, [x + .4, 1.285, z + .185], [-.3, 0, 0]); A(cyl(.04, .04, 2.5, 8), 0xaab2b4, [x + .65, 1.25, z - 1.1]);
    if (!i) for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k++) A(soft(.13, .16, .1, .02), pick(GOODS), [x - .72 + k * .2, .32 + r * .26, z - 1.3 - (2 - r) * .03]);
  }
  for (let i = 0; i < 6; i++) { const x = wx(420) + i * .42, z = 9.4 + FRONT + .4; for (const s of [-1, 1]) A(box(.03, .5, .8), 0xaab2b4, [x + s * .18, .65, z]); A(box(.36, .03, .8), 0xaab2b4, [x, .42, z]); A(box(.4, .05, .06), RED, [x, .95, z + .45]); }
  A(box(5, .03, 1.5), 0x33403f, [wx(185), .015, 7.9 + FRONT]);
  const wall = new T.Mesh(P.done(), clay); wall.castShadow = wall.receiveShadow = true; scene.add(wall);
  scene.add(new T.Mesh(G.done(), new T.MeshPhysicalMaterial({ vertexColors: true, transparent: true, opacity: .22, roughness: .05, clearcoat: 1, depthWrite: false })));
  scene.add(new T.Mesh(L.done(), new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })));
  // Schilder an der Rückwand und an den Inseln
  for (const [k, t, w] of [['pfand', 'PFAND', 2.6], ['brot', 'BÄCKEREI', 4.4], ['wurst', 'WURST & KÄSE', 5.6], ['pudding', 'KÜHLREGAL', 4.6], ['mikro', 'INFO', 2]]) { const m = sign(t, w, .85); m.position.set(at(k)[0], 4.55, B + .1); scene.add(m); }
  for (const [k, t, w, bg, h] of [['obst', 'OBST & GEMÜSE', 3, '#1c7a45', .42], ['truhe', 'TIEFKÜHL', 2.4, '#1f63c9', .4]]) { const [x, z, , d] = at(k), m = sign(t, w, h, { bg }); m.position.set(x, .45, z + d / 2 + .07); scene.add(m); }
  for (const [x, y, w, h, t] of SHELVES) { const up = h > w, m = sign(t, up ? 1.5 : 2.4, .36, { bg: '#232d33', fg: '#ffd21f' }); m.position.set(wx(x + w / 2), up ? 1.62 : 1.98, wz(y + h) + (up ? .06 : -.1)); if (up) { const e = new T.Mesh(soft(1.5, 1.8, .06, .02), clay2(0xcf1420)); e.position.set(wx(x + w / 2), .9, wz(y + h) + .02); e.castShadow = true; scene.add(e); } scene.add(m); }
  { const m = sign('ANGEBOT', 2.6, .5, { bg: '#ffd21f', fg: '#cf1420' }); m.position.set(wx(PROMO[0] + PROMO[2] / 2), 1.95, wz(PROMO[1] + PROMO[3] / 2)); m.material.side = T.DoubleSide; scene.add(m); }
  // Decke mit Leuchtfeldern, nur bei tiefem Kamerablick
  const roof = new T.Group(), c = new T.Mesh(new T.PlaneGeometry(50, 40), new T.MeshStandardMaterial({ color: 0xe4e0d6, roughness: .95 })); c.rotation.x = Math.PI / 2; c.position.set(0, 5.6, 5); roof.add(c); for (let i = 0; i < 45; i++) { const p = new T.Mesh(new T.PlaneGeometry(1.9, .8), new T.MeshBasicMaterial({ color: 0xfff8ea })); p.rotation.x = Math.PI / 2; p.position.set(-20 + (i % 9) * 5, 5.58, -9 + Math.floor(i / 9) * 5); roof.add(p); } scene.add(roof);
  return { roof, at };
}

/** big: großer Bildschirm mit Leuchteffekten, sonst sparsam fürs Handy. */
export async function createStage(cv, { big = false } = {}) {
  await document.fonts.load('900 40px Archivo').catch(() => {});
  const r = new T.WebGLRenderer({ canvas: cv, antialias: !big, powerPreference: 'high-performance' }), scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 16 / 9, .1, 120);
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = .82; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; scene.background = new T.Color(0x182023); light(scene, r); scene.environmentIntensity = .3;
  const hemi = new T.HemisphereLight(0xfff6e6, 0x6b5a48, .4), sun = new T.DirectionalLight(0xffe9c8, 2); sun.position.set(-9, 19, 9); sun.castShadow = true; sun.shadow.mapSize.setScalar(big ? 4096 : 1536); Object.assign(sun.shadow.camera, big ? { left: -26, right: 26, top: 19, bottom: -19, near: 1, far: 60 } : { left: -8, right: 8, top: 9, bottom: -9, near: 1, far: 50 }); sun.shadow.normalBias = .04; sun.shadow.radius = 3; scene.add(hemi, sun, sun.target);
  const spot = new T.SpotLight(0xfff2b0, 0, 40, .1, .45, 0); spot.position.set(0, 16, 12); scene.add(spot, spot.target);
  const disco = [0xff2f8a, 0x2f8aff, 0x3dff7a].map(c => { const l = new T.SpotLight(c, 0, 40, .3, .7, 0); l.position.set(0, 9, 2); scene.add(l, l.target); return l; });
  const { roof, at } = build(scene), add = (g, m, p) => { const o = new T.Mesh(g, m); if (p) o.position.set(...p); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
  const lamps = TILLS.map(t => t[0] + 40).map((X, i) => { const g = new T.Group(), a = sign(String(i + 1), .62, .62, { glow: .9 }), b = sign(String(i + 1), .62, .62, { bg: '#ffe100', fg: '#111', glow: 1.6 }); g.add(add(soft(.7, .7, .3, .05), clay2(0xffffff)), a, b); a.position.z = b.position.z = .16; b.visible = false; g.position.set(wx(X) + .65, 2.75, wz(TILLS[0][1] + 62) - 1.1); scene.add(g); return { a, b, g }; });
  // Bewegliche Requisiten
  const [ox, oz, , od] = at('obst'), melon = new T.Group(), cutMelon = new T.Group(); { const P = new Parts(); P.add(ball, 0x2a8f45, [0, 0, 0], undefined, [.62, .54, .56]); for (let i = 0; i < 9; i++) P.add(new T.TorusGeometry(.6, .02, 5, 26, Math.PI), 0x0f4d28, [0, 0, 0], [0, 0, 0].map((v, k) => k === 0 ? i * Math.PI / 4.5 : 0).map((v, k) => k === 2 ? Math.PI / 2 : v), [1, .92, 1]); melon.add(new T.Mesh(P.done(), clay)); const Q = new Parts(); Q.add(new T.SphereGeometry(.6, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), 0x2a8f45, [0, 0, 0], [Math.PI + .45, 0, 0]); Q.add(cyl(.57, .57, .03, 26), 0xe9ffd8, [0, .0, 0], [.45, 0, 0]); Q.add(cyl(.51, .51, .05, 26), 0xf23d4a, [0, .01, 0], [.45, 0, 0]); for (let i = 0; i < 12; i++) Q.add(ball, 0x1a1210, [Math.sin(i * 2.4) * (.12 + i * .028), .045 - Math.cos(i * 2.4) * (.12 + i * .028) * .43, Math.cos(i * 2.4) * (.12 + i * .028) * .9], undefined, [.03, .02, .04]); cutMelon.add(new T.Mesh(Q.done(), clay)); for (const m of [melon, cutMelon]) { m.position.set(ox, 1.4, oz + od / 4); m.children[0].castShadow = true; scene.add(m); } cutMelon.visible = false; }
  const cupG = (() => { const P = new Parts(); P.add(cyl(.115, .085, .24, 12), 0xfafafa); P.add(cyl(.12, .12, .035, 12), 0xffd84a, [0, .13, 0]); return P.done(); })(), [px, pz, pw] = at('pudding'), cupHome = [px - pw / 2 + .36 + 8 * .295, .55 + 1.12 + .14, pz + .27], cup = add(cupG, clay, cupHome);
  const rollG = (() => { const P = new Parts(); P.add(cyl(.27, .27, .4, 18), 0xffffff); P.add(cyl(.09, .09, .41, 12), 0x8a7350); P.add(cyl(.275, .275, .02, 18), 0xe6e6e2, [0, .17, 0]); return P.done(); })(), [tx, tz] = at('papier'), rolls = []; for (let l = 0; l < 6; l++) for (let i = 0; i < 6 - l; i++) for (let j = 0; j < (l < 4 ? 3 : 1); j++) { const h = [tx + (i - (5 - l) / 2) * .56, .4 + l * .41, tz + (l < 4 ? (j - 1) * .56 : 0)], m = add(rollG, clay, h); m.userData = { h, v: null }; rolls.push(m); }
  const ring = add(new T.TorusGeometry(.62, .06, 8, 40), new T.MeshBasicMaterial({ color: 0xffd400, toneMapped: false })), cross = new T.Group(); ring.rotation.x = Math.PI / 2; ring.castShadow = false; ring.visible = false; { const o = new T.Mesh(new T.RingGeometry(.62, .74, 44), new T.MeshBasicMaterial({ color: 0xff2a2a, toneMapped: false, transparent: true, opacity: .85, depthWrite: false })); o.rotation.x = -Math.PI / 2; cross.add(o); scene.add(cross); cross.visible = false; }
  const arrowG = new T.ConeGeometry(.3, .6, 4), marks = {}; for (const k in PLACES) { const [x, z, , d] = at(k), m = new T.Mesh(arrowG, new T.MeshBasicMaterial({ color: 0xffd400, toneMapped: false })); m.rotation.x = Math.PI; m.position.set(x, 0, z + (z < -7 ? 1.4 : 0)); m.visible = false; scene.add(m); marks[k] = m; }
  // Weicher Kontaktschatten unter den Füßen
  const blob = new T.MeshBasicMaterial({ map: canvas(64, 64, g => { const a = g.createRadialGradient(32, 32, 4, 32, 32, 31); a.addColorStop(0, 'rgba(20,14,8,.62)'); a.addColorStop(1, 'rgba(20,14,8,0)'); g.fillStyle = a; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false }), blobG = new T.PlaneGeometry(1.3, 1.1);
  const make = (look, carry, cart) => { const p = person(look, carry, cart), s = new T.Mesh(blobG, blob); s.rotation.x = -Math.PI / 2; s.position.y = .012; p.add(s); p.userData.shade = s; scene.add(p); return p; };
  // Karen an der Kasse. Öffnet Kasse 3, muss sie selbst rüber.
  const karen = make(KAREN), till = i => [wx(TILLS[i][0] + 40) + .42, wz(TILLS[i][1] + 62) + .98]; karen.position.set(till(0)[0], .12, till(0)[1]); karen.userData.shade.visible = false;
  const work = (o, dt) => { const [x, z] = till(o === 'kasse' ? 2 : 0), u = karen.userData, d = x - karen.position.x, far = Math.abs(d) > .1; if (far) { karen.position.x += Math.sign(d) * Math.min(Math.abs(d), dt * 9); karen.position.y = 0; karen.position.z = z + 1; } else { karen.position.set(x, .12, z); } u.shade.visible = far; karen.rotation.y += ((far ? Math.sign(d) * 1.5 : -.35) - karen.rotation.y) * Math.min(1, dt * 9);
    pose(karen, { moving: far, wild: far, t: time, ph: 2, up: big ? .3 : 0 }); if (far) return; const loud = !!o; u.aR.rotation.x = loud ? -2.5 + Math.sin(time * 14) * .25 : -.95 + Math.sin(time * 3) * .3; u.aL.rotation.x = loud ? .5 : -.9 - Math.sin(time * 3) * .3; u.aL.rotation.z = loud ? -.75 : 0; u.head.rotation.y = loud ? Math.sin(time * 9) * .35 : Math.sin(time * .8) * .5; u.head.rotation.z = Math.sin(time * 1.1) * .12; };
  // Der Ladendetektiv läuft als eigene Figur durch den Laden.
  const cop = make(DETEKTIV); cop.visible = false; let copAt = null;
  const patrol = (s, dt, k) => {
    cop.visible = !!s?.aim && !['lobby', 'hero', 'final'].includes(view.mode); if (!cop.visible) { copAt = null; return; }
    const a = s.aim, x = wx(a.x), z = wz(a.y), u = cop.userData; if (copAt !== s.id) { copAt = s.id; cop.position.set(x, 0, z); }
    const dx = x - cop.position.x, dz = z - cop.position.z; cop.position.x += dx * k; cop.position.z += dz * k;
    let d = (a.point && s.target != null && crowd[s.target] ? Math.atan2(crowd[s.target].position.x - x, crowd[s.target].position.z - z) : a.a ?? 0) - cop.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); cop.rotation.y += d * Math.min(1, dt * 11);
    pose(cop, { moving: a.moving, t: time * 1.15, ph: 4, up: big ? .3 : 0 }); if (a.point) u.aL.rotation.x += (-1.6 - u.aL.rotation.x) * Math.min(1, dt * 18); u.aR.rotation.x += (-.75 + Math.sin(time * 2) * .1 - u.aR.rotation.x) * .5;
  };
  // Nachbearbeitung
  let comp = null, bloom; if (big) { const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }); comp = new T.EffectComposer(r, rt); bloom = new T.UnrealBloomPass(new T.Vector2(4, 4), .16, .45, 1.15); comp.addPass(new T.RenderPass(scene, cam)); comp.addPass(bloom); comp.addPass(new T.OutputPass()); }
  let ratio = Math.min(devicePixelRatio, big ? 1.75 : 1.6), W = 0, Hh = 0;
  const size = () => { const w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight; if (w === W && h === Hh) return; W = w; Hh = h; r.setPixelRatio(ratio); r.setSize(w, h, false); if (comp) { comp.setPixelRatio(ratio); comp.setSize(w, h); } cam.aspect = w / h; cam.updateProjectionMatrix(); };

  let world = null, crowd = [], row = [], flying = [], shake = 0, view = { mode: 'lobby' }, time = 0, used = new Set(), slow = 0, warm = 0;
  const pos = new T.Vector3(0, 3, 16), look = new T.Vector3(0, 1.3, 0), tp = new T.Vector3(), tl = new T.Vector3(), v = new T.Vector3();
  const drop = a => { a.forEach(p => scene.remove(p)); a.length = 0; };
  function reset() { used = new Set(); melon.visible = true; cutMelon.visible = false; cup.visible = true; cup.position.set(...cupHome); rolls.forEach(m => { m.userData.v = null; m.position.set(...m.userData.h); m.rotation.set(0, 0, 0); }); flying.forEach(f => scene.remove(f.m)); flying = []; }
  const throwOut = (g, m, p, n, pow = 5, s = 1, life = 4) => { for (let i = 0; i < n; i++) { const o = new T.Mesh(g, m); o.position.set(p[0] + (Math.random() - .5) * .8, p[1], p[2]); o.scale.setScalar(s); o.castShadow = true; scene.add(o); flying.push({ m: o, v: [(Math.random() - .5) * pow, pow * (.7 + Math.random() * .7), Math.random() * pow * .75], w: [Math.random() * 9, Math.random() * 9, 0], life: life + Math.random(), r: .1 }); } };
  const puff = (c, p, n, grow = 1.2) => { for (let i = 0; i < n; i++) { const o = new T.Mesh(ball, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .2, depthWrite: false })); o.position.set(p[0] + (Math.random() - .5) * 3, p[1], p[2] + (Math.random() - .5)); o.scale.setScalar(.2); scene.add(o); flying.push({ m: o, puff: grow, v: [(Math.random() - .5), .9 + Math.random(), .5], life: 1.6 + Math.random() * .6, r: 0 }); } };
  const G1 = { bottle: cyl(.05, .07, .4, 8), bun: new T.SphereGeometry(.17, 12, 8), wurst: new T.CapsuleGeometry(.09, .4, 5, 10), candy: soft(.16, .1, .12, .02), drop: new T.SphereGeometry(.09, 8, 6) };
  /** Steht die Figur direkt hinter einem Möbel, muss die Kamera höher. */
  const hid = (X, Z) => ISLES.some(([a, b, w]) => X > a - .7 && X < a + w + .7 && Z < b && Z > b - 3.8);
  const cam8 = {
    big: () => { const a = .6, dir = v.set(0, Math.sin(a), Math.cos(a)).clone(); cam.fov = 30; let d = 24; const pts = [[-X0 - 1.2, 0, -B + .2], [X0 + 1.2, 0, -B + .2], [-X0 - 1.4, 5, B], [X0 + 1.4, 5, B]]; cam.updateProjectionMatrix(); for (; d < 90; d += 1) { cam.position.set(0, 0, .6).addScaledVector(dir, d); cam.lookAt(0, 0, .6); cam.updateMatrixWorld(); if (pts.every(q => { const s = new T.Vector3(...q).project(cam); return Math.abs(s.x) < 1.04 && s.y < 1.02 && s.y > -.9; })) break; } tp.set(0, 0, .6).addScaledVector(dir, d); tl.set(0, 0, .6); },
    lobby: () => { cam.fov = 36; tp.set(Math.sin(time * .16) * .7, 2.5, 17.2 + FRONT); tl.set(0, .95, 7 + FRONT); },
    hero: () => { cam.fov = 30; tp.set(.5 + Math.sin(time * .5) * .5, 2.1, 14.2 + FRONT); tl.set(0, 1.2, 8.9 + FRONT); },
    final: () => { cam.fov = 38; tp.set(Math.sin(time * .25) * 2, 3.3, 18.6 + FRONT); tl.set(0, 2.45, 6 + FRONT); },
    follow: () => { const f = crowd[view.at.i]?.position, p = f ? { x: f.x * 50 + MW / 2, y: f.z * 50 + MH / 2 } : view.at; cam.fov = cam.aspect < 1 ? 58 : 46; const X = wx(p.x), Z = wz(p.y), h = hid(X, Z); tp.set(X, h ? 6.6 : 2.7, Z + (h ? 3.8 : 5.8)); tl.set(X, 1.3, Z - 1.7); },
    aim: () => { const p = view.at; cam.fov = cam.aspect < 1 ? 60 : 46; const X = cop.position.x, Z = cop.position.z, h = hid(X, Z); tp.set(X, h ? 6.2 : 3.9, Z + (h ? 5.4 : 6.8)); tl.set(X, 1.1, Z - 1.6); },
  };
  let snapCam = true, bigKey = '';
  const stage = {
    /** list: [{look, x, z, h, dance}] stellt Figuren vorne in den Laden. */
    show(list) { drop(row); for (const e of list) { const g = make(e.look); g.position.set(e.x, e.h || 0, e.z); g.userData.e = e; if (e.h) { const b = new T.Mesh(soft(1.15, e.h, 1.15, .06), clay2(e.c ?? RED)); b.position.y = -e.h / 2; b.castShadow = b.receiveShadow = true; g.add(b); g.userData.shade.position.y = .01; } row.push(g); } },
    view(mode, at) { if (mode !== view.mode) snapCam = true; view = { mode, at }; },
    fx(k) {
      if (!big && !PLACES[k]) return; const [x, z, , d] = at(k), f = z + d / 2 + .2; used.add(k); shake = Math.max(shake, .25);
      if (k === 'pfand') { throwOut(G1.bottle, clay2(0x2c7a42), [x, 1.6, f], 12, 5); throwOut(G1.bottle, clay2(0x7a4518), [x, 1.6, f], 8, 5); shake = .5; }
      if (k === 'brot') throwOut(G1.bun, clay2(0xd08a3c), [x, 1.6, f], 18, 5);
      if (k === 'wurst') throwOut(G1.wurst, clay2(0xd9605a), [x, 1.6, f], 12, 5);
      if (k === 'pudding') { cup.position.z += .8; flying.push({ m: cup, keep: true, v: [0, 5.5, 2.2], w: [5, 3, 0], life: 1.7, r: 0 }); }
      if (k === 'mikro') { puff(0xa8e04a, [x, 2, f], 12, 2.4); shake = .8; }
      if (k === 'obst') { melon.visible = false; cutMelon.visible = true; throwOut(G1.drop, clay2(0xf23d4a), [x, 1.6, z + .6], 26, 4.5); }
      if (k === 'truhe') puff(0xe6fbff, [x, 1.1, z + .4], 22, 1.9);
      if (k === 'papier') { rolls.forEach(m => { m.userData.v = [(Math.random() - .5) * 6, 1 + Math.random() * 4, (Math.random() - .3) * 5]; m.userData.w = [Math.random() * 6 - 3, 0, Math.random() * 6 - 3]; }); shake = .7; }
      if (k === 'suess') GOODS.slice(0, 6).forEach(c => throwOut(G1.candy, clay2(c), [x, 1, z - 1.3], 5, 4.5));
    },
    boom(n = .8) { shake = n; },
    project(x, y, z) { v.set(x, y, z).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * Hh]; },
    /** s: { id, t, chars, aim, target, throws, order, wild, over, dim, marks, blind } */
    draw(s, dt) {
      size(); dt = Math.min(dt, .1); time += dt;
      if (s && s.id !== world) { world = s.id; drop(crowd); crowd = s.chars.map(c => { const g = make(c.look, c.i % 4 === 3, c.i % 4 === 1); g.position.set(wx(c.x), 0, wz(c.y)); g.userData.p = [c.x, c.y]; g.userData.ph = c.i * 1.7; return g; }); reset(); }
      const o = s?.order, k = Math.min(1, dt * 12);
      if (s) s.chars.forEach((c, i) => {
        const g = crowd[i], u = g.userData, out = c.out ? s.t - c.out : 0; g.visible = !c.out || out < 1.7; if (!g.visible) return;
        const x = wx(c.x), z = wz(c.y);
        if (c.out) { u.fly ??= [g.position.x, g.position.z]; g.position.set(u.fly[0] * (1 - out * .45), 12 * out - 3 * out * out, u.fly[1] + out * out * 5.5); g.rotation.set(out * 7, out * 5, out * 3); u.shade.visible = false; pose(g, { moving: true, wild: true, t: time }); return; }
        const dx = x - g.position.x, dz = z - g.position.z; if (Math.hypot(dx, dz) > 4) g.position.set(x, 0, z); else { g.position.x += dx * k; g.position.z += dz * k; }
        if (c.moving && Math.hypot(dx, dz) > .008) u.yaw = Math.atan2(dx, dz); const cart = u.cart && !c.dance; let d = (cart ? cartAngle(c.x, c.y, u.yaw ?? 0) : u.yaw ?? 0) - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); g.rotation.y += d * Math.min(1, dt * 10);
        pose(g, { moving: c.moving, dance: c.dance, wild: s.wild, cart: u.cart, t: time, ph: u.ph, up: big ? .42 : 0 });
      });
      row.forEach((g, i) => { const e = g.userData.e; pose(g, { dance: e.dance, moving: false, t: time + i * .37, ph: i }); g.rotation.y = e.dance ? Math.sin(time * 2 + i) * .5 : Math.sin(time * .6 + i * 2) * .25; });
      for (const m of rolls) { const q = m.userData; if (!q.v) continue; q.v[1] -= 14 * dt; m.position.x += q.v[0] * dt; m.position.y += q.v[1] * dt; m.position.z += q.v[2] * dt; m.rotation.x += q.w[0] * dt; m.rotation.z += q.w[2] * dt; if (m.position.y < .27) { m.position.y = .27; q.v[1] *= -.35; q.v[0] *= .82; q.v[2] *= .82; q.w = q.w.map(n => n * .7); } }
      flying = flying.filter(f => { f.life -= dt; if (f.life <= 0) { if (f.keep) f.m.visible = false; else scene.remove(f.m); if (f.puff) f.m.material.dispose(); return false; } const p = f.m.position; p.x += f.v[0] * dt; p.y += f.v[1] * dt; p.z += f.v[2] * dt; if (f.puff) { f.m.scale.addScalar(f.puff * dt); f.m.material.opacity = Math.min(.2, f.life * .16); return true; } f.v[1] -= 12 * dt; if (f.w) { f.m.rotation.x += f.w[0] * dt; f.m.rotation.y += f.w[1] * dt; } if (p.y < f.r && f.v[1] < 0) { p.y = f.r; f.v = [f.v[0] * .6, f.v[1] * -.4, f.v[2] * .6]; f.w = [0, 0, 0]; } if (f.life < .4) f.m.scale.multiplyScalar(.9); return true; });
      patrol(s, dt, k); work(o, dt); melon.rotation.y = time * .2;
      // Licht folgt dem Geschehen
      const party = o === 'tanz' || view.mode === 'final', stop = o === 'halt', near = Math.min(1, dt * 6), hunt = s && s.throws > 0 && !s.over && (view.mode === 'big' || view.mode === 'aim');
      sun.intensity += ((party ? .7 : stop ? 1 : 2) - sun.intensity) * near; hemi.intensity += ((party ? .3 : .4) - hemi.intensity) * near; hemi.color.lerp(v2.set(stop ? 0xff4a3a : party ? 0xb48cff : 0xfff6e6), near);
      disco.forEach((l, i) => { l.intensity += ((party ? 9 : 0) - l.intensity) * near; const c = view.mode === 'final' ? 7 + FRONT : 0, a = time * (1.3 + i * .4) + i * 2.1; l.target.position.set(Math.cos(a) * 12, 0, c + Math.sin(a * 1.3) * 5); });
      spot.intensity += ((hunt ? 3.2 : 0) - spot.intensity) * near; cross.visible = !!hunt; if (hunt) { const x = wx(s.aim.x), z = wz(s.aim.y); cross.position.x += (x - cross.position.x) * k; cross.position.z += (z - cross.position.z) * k; cross.position.y = .06; spot.target.position.copy(cross.position); spot.position.set(cross.position.x, 15, cross.position.z + 9); }
      const tg = hunt && s.target != null ? crowd[s.target] : null; ring.visible = !!tg; if (tg) { ring.position.set(tg.position.x, .08, tg.position.z); ring.scale.setScalar(1 + Math.sin(time * 9) * .08); }
      const hot = o === 'kasse' && Math.floor(time * 4) % 2; lamps[2].b.visible = !!hot; lamps[2].g.scale.setScalar(o === 'kasse' ? 1.5 : 1);
      for (const m in marks) { marks[m].visible = !!s?.marks?.includes(m); marks[m].position.y = 3.1 + Math.sin(time * 5) * .2; marks[m].rotation.y = time * 2; }
      crowd.forEach(g => { if (s?.hide) g.visible = false; });
      // Kamera
      const key = view.mode + W + Hh; if (view.mode !== 'big' || key !== bigKey) { cam8[view.mode](); bigKey = key; cam.updateProjectionMatrix(); }
      const q = snapCam ? 1 : Math.min(1, dt * (view.mode === 'follow' ? 7 : 4)); snapCam = false; pos.lerp(tp, q); look.lerp(tl, q); shake = Math.max(0, shake - dt * 1.4); cam.position.copy(pos); cam.position.x += Math.sin(time * 61) * shake * .35; cam.position.y += Math.sin(time * 47) * shake * .3; cam.lookAt(look);
      if (view.mode === 'follow' || view.mode === 'aim') { const me = view.mode === 'aim' ? cop.position : crowd[view.at.i]?.position, far = view.mode === 'aim' ? 2.6 : 1; if (me) for (const g of [...crowd, karen]) { if (!g || g.position === me) continue; const q = g.position, block = q.z > me.z + far && q.z < cam.position.z + 1 && Math.abs(q.x - me.x) < 1.5; if (block) { g.visible = false; g.userData.cut = true; } else if (g.userData.cut) { g.visible = true; g.userData.cut = false; } } }
      roof.visible = cam.position.y < 5; if (!big) { sun.target.position.set(look.x, 0, look.z); sun.position.set(look.x - 6, 15, look.z + 7); }
      comp ? comp.render() : r.render(scene, cam);
      // Zu langsam? Dann etwas gröber zeichnen.
      if (++warm > 60 && dt > .034) slow++; else slow = Math.max(0, slow - .5); if (slow > 45 && ratio > .8) { ratio = Math.max(.8, ratio * .75); W = 0; slow = 0; warm = 0; }
    },
    get info() { return { ...r.info.render, ratio }; },
  };
  const v2 = new T.Color(); return stage;
}
