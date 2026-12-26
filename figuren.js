// Die Kunden: zwölf Typen in je sechs Outfits, als Knetfiguren aus einfachen Körpern.
import * as T from './three3d.js?v=93335410e4';
export const TYPES = ['Locke', 'Kommissar', 'Professor', 'Roter Bob', 'Tolle', 'Oma', 'Mütze', 'Zopf', 'Afro', 'Urlauber', 'Käppi', 'Pony'];
export const OPTIONS = { o: TYPES.length, f: 6 };
export const randomAvatar = () => ({ o: Math.floor(Math.random() * OPTIONS.o), f: Math.floor(Math.random() * OPTIONS.f) });
/** Die Kassiererin ist keine Kundin und kommt nur an der Kasse vor. */
export const KAREN = 'karen';
/** Der Ladendetektiv: Mantel, Hut, Lupe. Kein Kunde sieht so aus. */
export const DETEKTIV = 'detektiv';
export const lookOf = l => l === KAREN ? { o: 12, f: 0 } : l === DETEKTIV ? { o: 13, f: 0 } : ({ o: l % OPTIONS.o, f: Math.floor(l / OPTIONS.o) });
export const lookId = a => a.o === 13 ? DETEKTIV : a.o === 12 ? KAREN : a.o + a.f * OPTIONS.o;
// Jacke, Oberteil, Hose, Schuhe
const WEAR = [[0x9aa0a8, 0xbfe3d6, 0x8a4f22, 0x26324f], [0x7a4a2a, 0xf3eee2, 0x3c3f45, 0x8d8f94], [0x1f2226, 0x1f6fd0, 0x4a4d52, 0x222428], [0xb09a6c, 0xffffff, 0x1f63c9, 0x1c1c1e], [0x2f8fe0, 0x2f8fe0, 0x6b6a26, 0xb9bcc0], [0xd23b34, 0xffd84a, 0x2b3a55, 0xf2f2f2]];
const WEAR2 = [[0x2fa84f, 0x9be36f, 0x24272b, 0xd8d8d8], [0xf08a24, 0xfff1d6, 0x355c7d, 0x5b3a21], [0x8e4fc4, 0xf6c6ff, 0x33363d, 0xefefef], [0x147d7a, 0xffe08a, 0x7b5a3a, 0x2a2a2c], [0xf25c8f, 0xffffff, 0x3a4f9a, 0xf7f7f7], [0xe9e4d8, 0x3a4148, 0x59703a, 0x7a4a2a]];
const SKIN = [0xf2b27a, 0xf4bd8c, 0xf6c79c, 0xf6c08d, 0xe9a468, 0xf5c9a4, 0xd9935a, 0xf8caa0, 0x8d5a36, 0xeaa76c, 0xc98350, 0xf3bf92, 0xf7c7a3, 0xf0b184];
const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S = new T.Vector3();
/** Sammelt Teile und verschmilzt sie zu einer einzigen Form mit Farben. */
export class Parts {
  constructor() { this.l = []; }
  add(g, c, [x, y, z] = [0, 0, 0], [a, b, d] = [0, 0, 0], s = 1) {
    g = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const k = Array.isArray(s) ? s : [s, s, s]; g.applyMatrix4(M.compose(V.set(x, y, z), Q.setFromEuler(E.set(a, b, d)), S.set(...k)));
    const n = g.attributes.position.count, col = new Float32Array(n * 3), C = new T.Color(c); for (let i = 0; i < n; i++) C.toArray(col, i * 3);
    g.setAttribute('color', new T.BufferAttribute(col, 3)); this.l.push(g); return this;
  }
  done() { const g = this.l.length ? T.mergeGeometries(this.l) : new T.BufferGeometry(); this.l.forEach(x => x.dispose()); this.l = []; return g; }
}
export const clay = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .52, clearcoat: .22, clearcoatRoughness: .45, side: T.DoubleSide });
const ball = new T.SphereGeometry(1, 16, 11), pill = (r, l) => new T.CapsuleGeometry(r, l, 4, 10);
const lathe = (p, a = 0, b = Math.PI * 2, n = 22) => new T.LatheGeometry(new T.SplineCurve(p.map(([r, y]) => new T.Vector2(r, y))).getPoints(14), n, a, b);
const tube = (p, r, n = 8) => new T.TubeGeometry(new T.CatmullRomCurve3(p.map(q => new T.Vector3(...q))), 10, r, n);
const dome = (r, t = .5) => new T.SphereGeometry(r, 20, 10, 0, Math.PI * 2, 0, Math.PI * t);
const starG = (() => { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? .42 : 1; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } return new T.ExtrudeGeometry(s, { depth: .25, bevelEnabled: false }); })();
const cache = new Map();
function shapes(look) {
  if (cache.has(look)) return cache.get(look);
  const { o, f } = lookOf(look), karen = o === 12, cop = o === 13, [jac, shirt, pants, shoe] = cop ? [0xc79a55, 0xf7f3ea, 0x2b2622, 0x1a1512] : karen ? [0xc4141f, 0xf7f3ea, 0x23282c, 0x1a1a1c] : (o % 2 ? WEAR2 : WEAR)[f], skin = SKIN[o], P = new Parts(), dark = new T.Color(skin).multiplyScalar(.86).getHex();
  const fat = [1, 1.28, 1.08, .92, 1, 1.16, 1.3, .9, 1, 1.34, .9, .95, 1.06, 1.12][o], coat = [1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 0, 1, 1, 1][o], long = o === 5;
  // Rumpf
  const body = [[0, .8], [.24 * fat, .82], [.33 * fat, 1], [.335 * fat, 1.2], [.29, 1.42], [.2, 1.56], [.1, 1.6]];
  P.add(lathe(long ? [[.3, .52], [.38, .6], [.38, 1], [.35, 1.2], [.29, 1.42], [.2, 1.56], [.1, 1.6]] : body), coat ? shirt : jac, [0, 0, 0], [0, 0, 0], [1, 1, .84]);
  P.add(lathe([[.0, .74], [.2, .75], [.27 * fat, .86], [.3 * fat, .95]]), long ? jac : pants, [0, 0, 0], [0, 0, 0], [1, 1, .84]);
  if (coat) {
    P.add(lathe([[.33 * fat, .74], [.385 * fat, .95], [.385 * fat, 1.18], [.33, 1.42], [.225, 1.575]], .3, Math.PI * 2 - .6), jac, [0, 0, 0], [0, 0, 0], [1, 1, .88]);
    for (const s of [-1, 1]) P.add(new T.BoxGeometry(.1, .3, .025), new T.Color(jac).multiplyScalar(.8).getHex(), [s * .125, 1.4, .275], [-.28, s * .35, s * .32]);
    if (cop) { const d = 0x9c7436; P.add(lathe([[.46, .42], [.43, .6], [.4, .82], [.38, .98]], .22, Math.PI * 2 - .44), jac, [0, 0, 0], [0, 0, 0], [1, 1, .9]); P.add(new T.TorusGeometry(.425, .035, 7, 28), 0x5a3a1c, [0, .97, 0], [Math.PI / 2, 0, 0], [1, .89, 1.3]); P.add(new T.RoundedBoxGeometry(.13, .11, .03, 1, .01), 0xffd21f, [0, .97, .4]); P.add(lathe([[.3, 1.5], [.27, 1.66]], .5, Math.PI * 2 - 1), d); P.add(new T.ConeGeometry(.05, .36, 4), 0xc4141f, [0, 1.3, .325], [Math.PI - .08, 0, 0]); for (const s of [-1, 1]) for (const y of [1.08, 1.24]) P.add(ball, 0x4a2f16, [s * .16, y, .345], undefined, .024); P.add(starG, 0xffd21f, [-.24, 1.3, .29], [-.15, -.5, 0], .07); }
    if (karen) { P.add(new T.RoundedBoxGeometry(.17, .08, .02, 1, .01), 0xffffff, [.19, 1.32, .29], [-.15, .45, 0]); P.add(new T.BoxGeometry(.11, .015, .01), 0xc4141f, [.195, 1.325, .303], [-.15, .45, 0]); }
    if (o === 1 || o === 11) { P.add(new T.ConeGeometry(.045, .34, 4), 0xa82a2a, [0, 1.32, .305], [Math.PI - .08, 0, 0]); }
    if (o === 9) for (let i = 0; i < 9; i++) P.add(ball, 0xffe86b, [Math.sin(i * 2.4) * .3 * fat, .95 + i * .055, Math.cos(i * 2.4) * .27 * fat + .02], [0, 0, 0], .045);
  } else if (o === 4) P.add(new T.TorusGeometry(.215, .06, 8, 20), jac, [0, 1.6, 0], [Math.PI / 2, 0, 0], [1, .92, 1]);
  else if (o === 6 || o === 10) { for (let i = 0; i < 4; i++) P.add(new T.TorusGeometry([.325, .345, .34, .315][i] * (o === 6 ? 1.27 : .93), .022, 6, 26), shirt, [0, .94 + i * .12, 0], [Math.PI / 2, 0, 0], [1, .84, 1]); }
  else if (o === 7) for (const s of [-1, 1]) { P.add(tube([[s * .15, 1.55, .12], [s * .17, 1.4, .27], [s * .16, 1.1, .29]], .028), 0x3a5fa8); if (s > 0) P.add(new T.BoxGeometry(.36, .26, .03), 0x3a5fa8, [0, 1.06, .285]); }
  else if (o === 5) for (let i = 0; i < 26; i++) P.add(ball, i % 2 ? shirt : 0xffffff, [Math.sin(i * 2.4) * .375, .62 + i * .031, Math.cos(i * 2.4) * .315], [0, 0, 0], .034);
  const torso = P.done();
  // Kopf mit Hals, Ursprung am Halsansatz
  const H = (g, c, [x, y, z], r, s) => P.add(g, c, [x, y - 1.55, z], r, s);
  H(lathe([[.2, 1.48], [.235, 1.62], [.245, 1.8], [.235, 2], [.2, 2.17], [.11, 2.27], [0, 2.295]]), skin, [0, 0, 0], [0, 0, 0], [1, 1, .94]);
  for (const s of [-1, 1]) {
    H(ball, skin, [s * .245, 1.9, 0], [0, 0, s * .2], [.05, .08, .055]); H(ball, 0xffffff, [s * .098, 2, .17], undefined, .098);
    H(ball, 0x17181a, [s * .088, 1.992, .254], undefined, [.036, .038, .02]);
    H(dome(.106, .37), dark, [s * .098, 2, .17], [.32 + (o % 3) * .12, 0, s * -.08 * (o % 4)]);
  }
  H(ball, new T.Color(skin).lerp(new T.Color(0xff5a3a), .16).getHex(), [0, 1.885, .25], undefined, [.052, .075, .075]);
  const glum = [0, 0, .1, 0, -.12, .16, 0, .2, .2, .16, -.1, 0, -.22, .06][o]; H(tube([[-.085, 1.745 + glum * .25, .222], [0, 1.745 - glum * .2, .243], [.085, 1.745 + glum * .25, .222]], .012, 6), karen ? 0xb0122f : 0x5a2418, [0, 0, 0]);
  const hair = [0x24201f, 0x4a2c18, 0xf1f1ee, 0xd8761d, 0x4b2f1c, 0xd5d3da, 0x2b1c14, 0xf4cf57, 0x1d1614, 0x8a5a2c, 0x3a2417, 0x161518, 0xd2331a, 0x2a1a12][o], brow = (y = 2.115) => { for (const s of [-1, 1]) H(pill(.016, .09), hair, [s * .1, y, .222], [0, 0, Math.PI / 2 + s * .14]); };
  const cap = (r = .262, t = .5, tilt = -.35, y = 2.08, c = hair) => H(dome(r, t), c, [0, y, -.015], [tilt, 0, 0], [1, .95, 1]);
  const glasses = (c = 0x2a2a2c) => { for (const s of [-1, 1]) H(new T.TorusGeometry(.108, .013, 6, 22), c, [s * .11, 1.995, .262]); H(pill(.011, .03), c, [0, 2, .275], [0, 0, Math.PI / 2]); };
  if (o === 0) { for (let i = 0; i < 17; i++) { const a = .95 + i / 16 * (Math.PI * 2 - 1.9); H(ball, hair, [Math.sin(a) * .235, 2.09 + (i % 2) * .06, Math.cos(a) * .22], undefined, .075); } brow(); }
  if (o === 1) { H(dome(.27, .5), jac, [0, 2.13, -.01], [.05, 0, 0], [1.08, .55, 1.1]); H(ball, jac, [0, 2.14, .19], [.2, 0, 0], [.2, .025, .15]); for (const s of [-1, 1]) H(ball, hair, [s * .062, 1.79, .25], [0, 0, s * -.35], [.085, .036, .035]); brow(2.1); }
  if (o === 2) { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) H(ball, hair, [s * (.235 - i * .02), 2.04 - i * .03, -.02 - i * .06], undefined, .08); glasses(0x7a3b1c); brow(2.135); }
  if (o === 3) { cap(.272, .52, -.45); H(ball, hair, [.09, 2.2, .14], [0, 0, -.4], [.19, .07, .12]); for (const s of [-1, 1]) H(ball, hair, [s * .235, 1.88, -.03], undefined, [.07, .24, .13]); H(ball, hair, [0, 1.88, -.17], undefined, [.22, .26, .1]); brow(); }
  if (o === 4) { cap(.262, .48, -.5); for (let i = 0; i < 5; i++) H(ball, hair, [-.13 + i * .065, 2.26 + Math.sin(i * .8) * .035, .1], [.5, 0, .2], [.07, .1, .12]); for (const s of [-1, 1]) H(ball, hair, [s * .235, 1.99, .03], undefined, [.025, .1, .05]); brow(2.12); }
  if (o === 5) { cap(.28, .55, -.42); H(ball, hair, [0, 2.4, -.08], undefined, .135); for (let i = 0; i < 7; i++) H(ball, hair, [-.21 + i * .07, 2.17 + Math.sin(i / 6 * Math.PI) * .05, .15 + Math.sin(i / 6 * Math.PI) * .05], undefined, .058); glasses(0xb0316a); for (const s of [-1, 1]) H(ball, 0xffd84a, [s * .26, 1.8, 0], undefined, .035); }
  if (o === 6) { H(dome(.275, .5), shirt, [0, 2.12, -.01], [-.1, 0, 0], [1, 1.05, 1]); H(new T.TorusGeometry(.255, .05, 8, 24), jac, [0, 2.12, 0], [Math.PI / 2 - .1, 0, 0]); H(ball, jac, [0, 2.44, -.03], undefined, .08); H(lathe([[.2, 1.55], [.265, 1.68], [.262, 1.82]], -1.75, 3.5), hair, [0, 0, 0], undefined, [1, 1, 1.03]); H(ball, hair, [0, 1.795, .245], undefined, [.12, .03, .035]); H(ball, 0x8a3a2a, [0, 1.745, .262], undefined, [.055, .014, .014]); }
  if (o === 7) { cap(.27, .52, -.4); H(ball, hair, [-.08, 2.19, .15], [0, 0, .4], [.17, .06, .1]); H(new T.TorusGeometry(.27, .022, 6, 24), 0xff4f8a, [0, 2.17, -.02], [Math.PI / 2 - .65, 0, 0]); H(tube([[0, 2.25, -.2], [0, 2.3, -.4], [0, 2, -.48], [.03, 1.72, -.42]], .075), hair, [0, 0, 0]); brow(); }
  if (o === 8) { for (let i = 0; i < 34; i++) { const a = i * 2.4, h = i / 33, r = Math.sqrt(1 - (h * 1.35 - .5) ** 2); if (Math.cos(a) * r > .52 && h < .62) continue; H(ball, hair, [Math.sin(a) * r * .28, 2.1 + (h * 1.35 - .5) * .33, Math.cos(a) * r * .26 - .03], undefined, .125); } brow(2.105); }
  if (o === 9) { H(new T.CylinderGeometry(.2, .265, .2, 22), 0xe8d9a8, [0, 2.25, 0]); H(new T.CylinderGeometry(.27, .43, .07, 26), 0xe8d9a8, [0, 2.14, 0]); H(new T.CylinderGeometry(.268, .272, .05, 22), shirt, [0, 2.185, 0]); for (const s of [-1, 1]) H(new T.RoundedBoxGeometry(.19, .13, .04, 2, .03), 0x111214, [s * .108, 1.99, .275], [0, s * .1, 0]); H(pill(.014, .05), 0x111214, [0, 2.02, .285], [0, 0, Math.PI / 2]); }
  if (o === 10) { H(dome(.275, .5), shirt, [0, 2.1, -.01], [-.12, 0, 0]); H(ball, shirt, [0, 2.09, -.28], [-.15, 0, 0], [.19, .025, .17]); H(new T.TorusGeometry(.285, .025, 6, 20, Math.PI), 0x1a1b1d, [0, 2.05, 0]); for (const s of [-1, 1]) H(new T.CylinderGeometry(.085, .085, .07, 16), 0xe8391d, [s * .285, 1.94, 0], [0, 0, Math.PI / 2]); H(ball, hair, [0, 2.12, .19], undefined, [.15, .04, .06]); brow(2.12); }
  if (o === 11) { cap(.29, .55, -.15); H(new T.RoundedBoxGeometry(.42, .1, .12, 3, .045), hair, [0, 2.15, .175], [.12, 0, 0]); H(lathe([[.29, 1.68], [.305, 1.9], [.285, 2.1]], .85, Math.PI * 2 - 1.7), hair, [0, 0, 0], undefined, [1, 1, .95]); for (const s of [-1, 1]) H(ball, 0xe0354b, [s * .14, 1.84, .22], undefined, [.04, .025, .012]); }
  if (karen) { // Kurzhaarschnitt: hinten frech hochgestellt, vorne langer schräger Pony
    cap(.285, .54, -.5); H(ball, hair, [.1, 2.21, .15], [.1, 0, -.5], [.24, .085, .13]); H(ball, hair, [.235, 2, .1], [0, 0, .12], [.06, .25, .13]); H(ball, hair, [.25, 1.86, .13], [0, 0, .25], [.045, .15, .075]); H(ball, hair, [-.24, 2.06, .03], undefined, [.045, .13, .12]);
    for (let i = 0; i < 17; i++) { const a = 1.9 + (i % 6) * .48, h = Math.floor(i / 6); H(new T.ConeGeometry(.075, .3, 7), i % 4 ? hair : 0xf06a2c, [Math.sin(a) * (.23 - h * .05), 2.15 + h * .11, Math.cos(a) * (.23 - h * .05) - .03], [Math.cos(a) * .75, 0, -Math.sin(a) * .75]); }
    for (const s of [-1, 1]) { H(new T.TorusGeometry(.06, .011, 6, 18), 0xffd21f, [s * .275, 1.79, .02], [0, 1.2, 0]); H(pill(.017, .1), 0x8a1d0e, [s * .1, 2.115, .225], [0, 0, Math.PI / 2 + s * .5]); H(dome(.109, .22), 0x4aa3d8, [s * .098, 2, .17], [.25, 0, 0]); } H(starG, 0x1f3f8f, [-.15, 1.64, .185], [0, -.7, .2], .045);
  }
  if (cop) { const b = 0x7d5428; H(new T.CylinderGeometry(.46, .47, .035, 30), b, [0, 2.15, 0], [-.06, 0, 0]); H(new T.CylinderGeometry(.19, .27, .27, 24), b, [0, 2.29, 0], [-.06, 0, 0]); H(new T.CylinderGeometry(.272, .278, .07, 24), 0x1d1411, [0, 2.195, 0], [-.06, 0, 0]); H(ball, b, [0, 2.42, 0], undefined, [.19, .035, .19]); for (const s of [-1, 1]) { H(ball, hair, [s * .075, 1.785, .25], [0, 0, s * -.3], [.1, .042, .04]); H(pill(.022, .1), hair, [s * .1, 2.1, .235], [0, 0, Math.PI / 2 + s * .32]); H(ball, hair, [s * .235, 1.97, .02], undefined, [.025, .11, .06]); } }
  const head = P.done();
  // Arme und Beine, Ursprung am Gelenk
  const arm = s => { const bare = [0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0][o]; P.add(ball, jac, [0, -.02, 0], undefined, .115); P.add(tube([[0, 0, 0], [s * .085, -.2, 0], [s * .1, -.36, .02]], karen ? .075 : .092), karen ? skin : jac); if (karen) { P.add(tube([[0, 0, 0], [s * .05, -.12, 0]], .098), jac); for (const [x, y, z, a, k] of [[.155, -.24, .02, 1.45, .058], [.16, -.36, .05, 1.5, .04], [.1, -.3, .09, .25, .042], [.09, -.44, .115, .15, .05], [.135, -.5, .07, 1.2, .036], [.06, -.55, .13, 0, .032]]) P.add(starG, 0x1f3f8f, [s * x, y, z], [0, s * a, y * 5], k); }; P.add(tube([[s * .1, -.34, .02], [s * .1, -.48, .05], [s * .07, -.64, .1]], bare ? .06 : .082), bare ? skin : jac); P.add(ball, skin, [s * .06, -.71, .13], [.4, 0, 0], [.066, .095, .078]); for (let i = 0; i < 3; i++) P.add(pill(.022, .06), skin, [s * .06 + (i - 1) * .04, -.8, .15], [.2, 0, 0]); P.add(pill(.021, .04), skin, [s * .005, -.73, .19], [.7, 0, s * .5]); return P.done(); };
  const leg = () => { const lp = long ? skin : pants; P.add(new T.CylinderGeometry(.135, .092, .66, 14), lp, [0, -.35, 0]); P.add(ball, lp, [0, -.02, 0], undefined, .135); if (!long) P.add(new T.TorusGeometry(.09, .026, 7, 16), new T.Color(pants).multiplyScalar(.85).getHex(), [0, -.66, 0], [Math.PI / 2, 0, 0]); P.add(new T.CylinderGeometry(.06, .06, .14, 10), long ? skin : 0xf4f4f0, [0, -.73, 0]); P.add(ball, shoe, [0, -.8, .06], undefined, [.105, .085, .19]); P.add(new T.CylinderGeometry(.11, .11, .035, 16), new T.Color(shoe).multiplyScalar(.6).getHex(), [0, -.862, .06], undefined, [1, 1, 1.72]); return P.done(); };
  if (cop) { const lens = s => { P.add(new T.TorusGeometry(.15, .026, 8, 24), 0x2b2622, [s * .06, -.79, .53]); P.add(new T.CylinderGeometry(.14, .14, .012, 22), 0xbfe9ff, [s * .06, -.79, .53], [Math.PI / 2, 0, 0]); P.add(pill(.03, .2), 0x5a3a1c, [s * .06, -.77, .27], [Math.PI / 2, 0, 0]); }; lens(1); }
  const lupe = cop ? P.done() : null;
  const r = { lupe, torso, head, armL: arm(-1), armR: arm(1), leg: leg() }; cache.set(look, r); return r;
}
let basket;
const basketShape = () => basket ??= (() => { const P = new Parts(), c = 0xd6201f; P.add(new T.RoundedBoxGeometry(.44, .04, .3, 1, .02), c, [0, -.11, 0]); for (const s of [-1, 1]) { P.add(new T.BoxGeometry(.46, .22, .02), c, [0, 0, s * .155]); P.add(new T.BoxGeometry(.02, .22, .31), c, [s * .23, 0, 0]); P.add(new T.BoxGeometry(.5, .03, .03), 0xa81414, [0, .11, s * .16]); } P.add(new T.TorusGeometry(.19, .012, 5, 14, Math.PI), 0x333333, [0, .1, 0]); P.add(ball, 0x5cb83a, [-.1, .02, 0], undefined, .1); P.add(new T.BoxGeometry(.12, .24, .1), 0xffd23a, [.1, .04, .03]); return P.done(); })();
/** Eine bewegliche Figur. Gelenke in userData. */
let cartGeo;
/** Einkaufswagen mit Ware, Griff bei z = 0.45. */
export const cartShape = () => cartGeo ??= (() => {
  const P = new Parts(), m = 0xb4bdc1, b = (w, h, d, p, r) => P.add(new T.BoxGeometry(w, h, d), m, p, r);
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) b(.018, .018, .98, [s * (.27 + i * .012), .62 + i * .13, 1.02]); for (let i = 0; i < 8; i++) b(.014, .42, .014, [s * .285, .81, .55 + i * .135], [0, 0, s * -.08]); b(.03, .03, 1, [s * .24, .24, 1]); b(.03, .75, .03, [s * .25, .6, .53], [.12, 0, 0]); for (const z of [.55, 1.45]) { P.add(new T.CylinderGeometry(.075, .075, .05, 14), 0x22282b, [s * .24, .08, z], [0, 0, Math.PI / 2]); b(.03, .14, .03, [s * .24, .18, z]); } }
  for (let i = 0; i < 3; i++) for (const z of [.54, 1.5]) b(.58, .018, .018, [0, .62 + i * .19, z]); for (let i = 0; i < 6; i++) b(.014, .42, .014, [-.25 + i * .1, .81, 1.5]); for (let i = 0; i < 7; i++) b(.54, .012, .014, [0, .61, .56 + i * .155]);
  P.add(new T.CapsuleGeometry(.03, .56, 4, 10), 0xcf1420, [0, 1.06, .45], [0, 0, Math.PI / 2]);
  const c = [0xffc928, 0x1fa85a, 0xe8391d, 0x2f7de0, 0xf7f3e8, 0xff8a1f, 0xf25c9a]; for (let i = 0; i < 9; i++) P.add(new T.RoundedBoxGeometry(.17, .22 + (i % 3) * .09, .2, 1, .03), c[i % 7], [-.17 + (i % 3) * .17, .77 + (i % 2) * .06, .72 + Math.floor(i / 3) * .27], [0, i, 0]); P.add(ball, 0x5cb83a, [.1, 1, 1.05], undefined, .13); P.add(new T.CapsuleGeometry(.05, .5, 4, 8), 0xd08a3c, [-.15, 1, .8], [.7, 0, .2]);
  return P.done();
})();
export function person(look, carry = false, cart = false) {
  const g = new T.Group(), s = shapes(look), up = new T.Group(), mk = (geo, x, y) => { const m = new T.Mesh(geo, clay); m.position.set(x, y, 0); m.castShadow = true; m.receiveShadow = true; return m; };
  const head = mk(s.head, 0, 1.55), aL = mk(s.armL, -.31, 1.44), aR = mk(s.armR, .31, 1.44), lL = mk(s.leg, -.15, .885), lR = mk(s.leg, .15, .885);
  up.add(mk(s.torso, 0, 0), head, aL, aR); if (s.lupe) aR.add(mk(s.lupe, 0, 0)); if (carry) { const b = new T.Mesh(basketShape(), clay); b.position.set(.05, -.98, .14); b.castShadow = true; aR.add(b); } g.add(up, lL, lR); if (cart) { const c = new T.Mesh(cartShape(), clay); c.castShadow = c.receiveShadow = true; g.add(c); } g.userData = { cart, up, head, aL, aR, lL, lR, look }; return g;
}
/** Haltung für einen Zeitpunkt. Hängt nur vom Verhalten ab, nie davon, wer die Figur steuert. */
export function pose(g, { moving, dance, cart, wild, t, ph = 0, up = 0 }) {
  const u = g.userData, w = Math.sin(t * (wild ? 17 : 9) + ph), b = Math.sin(t * 9 + ph), k = .3, to = (o, a, v) => { o.rotation[a] += (v - o.rotation[a]) * k; };
  let leg = 0, al = 0, ar = 0, zl = -.06, zr = .06, y = 0, tilt = 0, twist = 0;
  if (moving) { leg = w * (wild ? .95 : .6); al = -w * .55; ar = w * .4; y = Math.abs(w) * .05; tilt = w * .045; if (wild) { al = ar = -2.7; zl = -.4 + w * .3; zr = .4 + w * .3; } }
  else if (dance) { al = -1.6 + b * 1.2; ar = -1.6 - b * 1.2; zl = -.5; zr = .5; y = Math.abs(b) * .13; tilt = b * .2; twist = b * .45; leg = b * .28; }
  else { al = Math.sin(t * 1.3 + ph) * .05; ar = -al; tilt = Math.sin(t * .9 + ph) * .015; }
  if (cart && !dance && !wild) { al = ar = -.95; zl = .1; zr = -.1; }
  to(u.lL, 'x', leg); to(u.lR, 'x', -leg); to(u.aL, 'x', al); to(u.aR, 'x', ar); to(u.aL, 'z', zl); to(u.aR, 'z', zr); to(u.up, 'z', tilt); to(u.up, 'y', twist); u.up.position.y += (y - u.up.position.y) * .5;
  to(u.head, 'x', -up); to(u.head, 'y', moving ? 0 : Math.sin(t * .7 + ph * 3) * .35);
}
export function light(scene, renderer) { const p = new T.PMREMGenerator(renderer); scene.environment = p.fromScene(new T.RoomEnvironment(), .04).texture; p.dispose(); }
// ---------- Porträts für Lobby, Handy und Ergebnis ----------
let snap; const shots = new Map();
export function portrait(look) {
  if (shots.has(look)) return shots.get(look);
  if (!snap) { const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(300, 330, false); r.toneMapping = T.ACESFilmicToneMapping; const s = new T.Scene(), c = new T.PerspectiveCamera(24, 300 / 330, .1, 30); light(s, r); s.environmentIntensity = .42; const d = new T.DirectionalLight(0xfff1dd, 2.1); d.position.set(-2, 4, 4); const e = new T.DirectionalLight(0x9fc4ff, 1.6); e.position.set(3, 3, -3); s.add(d, e); c.position.set(0, 1.95, 4); c.lookAt(0, 1.63, 0); snap = { r, s, c }; }
  const p = person(look); p.rotation.y = .28; snap.s.add(p); snap.r.render(snap.s, snap.c); const u = snap.r.domElement.toDataURL('image/png'); snap.s.remove(p); shots.set(look, u); return u;
}
export const sticker = (av, cls = '') => `<img class="sticker ${cls}" alt="" src="${portrait(lookId(av ?? { o: 0, f: 0 }))}">`;
