/* Co hráč zná z okolí. Od začátku sídliště, obchody a cestu k mámě; zbytek přibývá chůzí, jízdou a radou od lidí,
   nebo naráz podle papírové mapy, která leží někde v bytě.
   Horní půlka jsou pravidla bez grafiky, dolní půlka mapa v bytě a bílá místa na papíře. */
(function (root) {
'use strict';
const X = {}; let K, M; const cl = (v, a, b) => Math.max(a, Math.min(b, v));
const B = X.B = { x: -430, z: -262, w: 1400, h: 790 }, C = 20, NX = 70, NZ = 40, N = NX * NZ;
X.attach = m => { M = m; }; X.bind = k => { K = k; }; X.init = S => { get(S); };
/* g = známá políčka po dvaceti metrech, p = papírová mapa, k = známá místa, t = rady od lidí, w = projeté kusy zadní silnice */
const get = X.get = S => S.mp || (S.mp = { g: '', p: 0, k: {}, t: {}, w: 0 });
const TIPS = [
  { k: 'vlak', x: '„U závor na jih od křižovatky stojí osobák. Svítilo v něm jedno světlo a za oknem se někdo hýbal.“', r: 'Na mapě přibyl vlak u závor.' },
  { k: 'zapad', x: '„Do Lhotky se dá i zadem, kolem lesa na západ. Je to delší, ale kolona tam nestojí. Jen to nikdo neposypal.“', r: 'Na mapě přibyla zadní silnice do Lhotky.' },
  { k: 'studna', x: '„U té zadní silnice je studánka. Teče i v mrazu a elektřinu nepotřebuje. Jen tu vodu radši převařte.“', r: 'Na mapě přibyla studánka u lesa.' },
  { k: 'drevo', x: '„Lesáci mají u zadní silnice složené dřevo. Prý si o polomy stačí říct, ty hranice jsou ale jejich.“', r: 'Na mapě přibylo dřevo u lesa.' }
];
const zna = (S, k) => { const m = get(S); return !!(m.k[k] || m.t[k] || k === 'vlak' && S.vl && S.vl.seen); };
X.ITEMS = {
  pramen: { h: 'Studánka u lesa', g: v => 'Nabral(a) sis z ní ' + Math.round(v) + ' l vody.', w: v => 4 + Math.min(10, v * .4), r: 'Zjisti si, kde je v okolí pramen nebo ruční pumpa, a vodu z nich převař.' },
  hranice: { h: 'Dřevo z lesa', g: v => 'Odvezl(a) sis ' + Math.round(v) + ' náručí.', w: v => 5 + v * 2, r: 'Kdo má kamna, ať má i zásobu suchého dřeva pod střechou.' }
};
X.zna = zna;
/* co by člověk poradil: první věc, kterou hráč ještě neví */
X.next = S => TIPS.find(q => !zna(S, q.k)) || null;
X.tip = S => { const q = X.next(S); if (!q) return; const m = get(S); m.t[q.k] = 1; if (q.k !== 'zapad') m.k[q.k] = 1; K.say(S, q.r, 'good'); };
/* rada z rozhlasu: pramen nebo dřevo se zakreslí do mapy */
X.rada = (S, k) => { const j = k === 'pramen' ? 'studna' : 'drevo'; if (zna(S, j)) return; const m = get(S); m.t[j] = m.k[j] = 1; K.say(S, TIPS.find(q => q.k === j).r, 'good'); };
X.found = (S, k, t) => { const m = get(S); if (m.k[k]) return false; m.k[k] = 1; if (t) K.say(S, t, 'good'); return true; };
X.take = S => { const m = get(S); if (m.p) return; m.p = 1; m.byt = 1; M.put(S, 'mapa', 1); K.use(S, 'mapa', 1); K.sfx(S, 'take'); K.say(S, 'Stará automapa okresu. Jsou na ní i silnice, kterými nejezdíš, a baterku nepotřebuje.', 'good'); S.out.push({ k: 'mapa' }); };
/* studánka a hranice dřeva u zadní silnice */
X.menu = (S, id) => {
  if (id === 'mapa:byt') { X.take(S); return { title: '', text: '', opts: [] }; } const O = [], m = get(S), out = { place: 'outside', moving: true };
  if (id === 'ob:pramen') {
    const v = S.big && S.big.id === 'voda20' && !S.big.full;
    if (v) O.push(K.o('Naplnit kanystr, 20 l', () => { S.big.full = 1; K.use(S, 'pramen', 20); K.spend(S, 5, out); K.sfx(S, 'splash'); K.say(S, 'Dvacet litrů, dvacet jedna kilo. K autu je to pár kroků.'); }));
    O.push(K.o(S.carry.bottles ? 'Naplnit láhve, ' + String(Math.round((9 - S.w.bottles) * 10) / 10).replace('.', ',') + ' l' : 'Naplnit láhve (nemáš je s sebou)', () => { K.use(S, 'pramen', 9 - S.w.bottles); S.w.bottles = 9; S.raw = 1; K.spend(S, 4, out); K.sfx(S, 'splash'); K.say(S, 'Devět litrů ledové vody. Před pitím ji deset minut povař.'); }, !S.carry.bottles || S.w.bottles > 8.9));
    if (S.carry.bucket) O.push(K.o('Naplnit kbelík, 10 l', () => { S.w.bucket = 10; K.use(S, 'pramen', 10); K.spend(S, 2, out); K.sfx(S, 'splash'); }, S.w.bucket > 9.5));
    O.push(K.o('Napít se z plecháčku', () => { S.P.water = cl(S.P.water + 34, 0, 100); K.use(S, 'pramen', 1); K.sfx(S, 'drink'); K.risk(S, 'pramen', 'Pil(a) jsi nepřevařenou vodu z pramene, který nikdo nekontroluje.', 2); K.say(S, 'Studená, až brní zuby. Cedule radí vodu převařit.'); }), K.o('Umýt si ruce a obličej', () => { S.P.hyg = cl(S.P.hyg + 40, 0, 100); K.sfx(S, 'splash'); }));
    return { title: 'Studánka', text: 'Voda vytéká ze skály stejně jako před sto lety. Na ceduli stojí: Voda není pravidelně kontrolovaná.', opts: O };
  }
  if (id === 'ob:drevo') {
    const n = m.hr === undefined ? 7 : m.hr, vem = f => () => { if (S.big) return K.say(S, 'V náruči už něco neseš.', 'no'); m.hr = n - 1; S.big = { id: 'polena', box: 0 }; S.br = Math.PI / 2; K.spend(S, 2, out); K.sfx(S, 'brick'); f(); };
    O.push(K.o('Zapsat se do sešitu a vzít náruč polen', vem(() => { K.use(S, 'hranice', 1); K.deed(S, 'hranice', 'Zapsal(a) ses u lesního dřeva a vzal(a) jen tolik, kolik uneseš.', 4); K.say(S, 'V sešitu je sedm jmen. Poslední psal někdo, kdo topí třem sousedkám.'); }), n < 1), K.o('Vzít náruč polen bez zápisu', vem(() => { K.use(S, 'hranice', 1); K.deed(S, 'hranicek', 'Vzal(a) jsi dřevo z lesa a nikomu o tom neřekl(a).', -3); K.say(S, 'Deset polen, devět kilo. Nikdo se nedíval.'); }), n < 1));
    return { title: 'Dřevo u lesa', text: (n < 1 ? 'Zbyla jen kůra a stopy.' : 'Suchá polena pod sněhem, asi ' + n + ' náručí.') + ' V plechovce pod víkem je sešit: Kdo bere v nouzi, ať se zapíše.', opts: O };
  }
  return { title: '', text: '', opts: [] };
};
X.minute = S => {
  const m = get(S); if (!m.p && (S.inv.mapa > 0 || S.pk.mapa > 0)) m.p = 1;
  if (S.t > 75 && S.t < 1200 && K.nouze(S) && !zna(S, 'vlak')) { m.k.vlak = 1; K.say(S, S.place === 'outside' ? 'Kolemjdoucí volá na souseda: „U závor stojí osobák a v něm lidi!“ Na mapě přibyl nový bod.' : 'Z chodby slyšíš souseda: „U závor stojí osobák a v něm lidi!“ Na mapě přibyl nový bod.'); }
};
X.ACH = [
  { id: 'mapa', p: 10, h: 'Papír nepotřebuje signál', x: 'Najdi doma papírovou mapu.', c: S => !!(S.mp && S.mp.byt) },
  { id: 'zadem', p: 15, h: 'Zadem přes les', x: 'Projeď celou zadní silnici do Lhotky.', c: S => !!(S.mp && S.mp.w === 4095) }
];
root.Objev = X; if (typeof module !== 'undefined') { module.exports = X; }
if (typeof document === 'undefined') return;

/* ---------- co je odkryté ---------- */
const bits = new Uint8Array(N), zc = [0, 0, NX - 1, NZ - 1] /* které čtverce se od posledního malování změnily */; let cur = null, ver = 1, tm = 0, west = null; const hs = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
const cell = (x, z) => { const i = Math.floor((x - B.x) / C), j = Math.floor((z - B.z) / C); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i; };
function mark(x, z, r) { let n = 0; const i0 = Math.max(0, Math.floor((x - r - B.x) / C)), i1 = Math.min(NX - 1, Math.floor((x + r - B.x) / C)), j0 = Math.max(0, Math.floor((z - r - B.z) / C)), j1 = Math.min(NZ - 1, Math.floor((z + r - B.z) / C)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * NX + i; if (bits[k]) continue; const d = Math.hypot(B.x + (i + .5) * C - x, B.z + (j + .5) * C - z); if (d < r * (.86 + .28 * hs(i, j))) { bits[k] = 1; n++; if (i < zc[0]) zc[0] = i; if (j < zc[1]) zc[1] = j; if (i > zc[2]) zc[2] = i; if (j > zc[3]) zc[3] = j; } } return n; }
const pack = () => { let s = ''; for (let i = 0; i < N; i += 4) s += (bits[i] | bits[i + 1] << 1 | bits[i + 2] << 2 | bits[i + 3] << 3).toString(16); return s; };
const road = (id, f, r) => { const p = Mapa.PATHS.find(q => q.id === id); if (p) p.s.forEach((a, i) => { if (!(i % 3) && f(a, i / p.s.length)) mark(a[0], a[1], r); }); };
/* odkud se začíná: kde hráč bydlí, kam jezdí nakupovat a kudy jezdí k mámě */
function start() {
  mark(-10, 5, 118); mark(55, 20, 82); mark(-70, 20, 70); road('hlavni', a => a[0] > -125, 44); road('zona', () => true, 46); for (const [x, z, r] of [[420, 50, 74], [360, 155, 82], [780, -110, 124], [860, -60, 96], [-28, 415, 74], [-105, 432, 58]]) mark(x, z, r);
  const p = Mapa.PATHS.find(q => q.id === 'okres'), e = p.s.findIndex(a => a[0] < -60 && a[1] > 400); p.s.forEach((a, i) => { if (i <= e && !(i % 3)) mark(a[0], a[1], 40); });
}
function load(S) { cur = S; bits.fill(0); zc[0] = zc[1] = 0; zc[2] = NX - 1; zc[3] = NZ - 1; const g = get(S).g; if (g && g.length === N / 4) for (let i = 0; i < g.length; i++) { const v = parseInt(g[i], 16) || 0; for (let k = 0; k < 4; k++) bits[i * 4 + k] = v >> k & 1; } else { start(); S.mp.g = pack(); } if (S.mp.t.zapad) zapad(); ver++; }
function zapad() { const p = Mapa.PATHS.find(q => q.id === 'okres'), e = p.s.findIndex(a => a[0] < -60 && a[1] > 400); let n = 0; p.s.forEach((a, i) => { if (i >= e && !(i % 3)) n += mark(a[0], a[1], 30); }); return n; }
/* zadní silnice rozdělená na dvanáct kusů */
const westS = () => { if (west) return west; const p = Mapa.PATHS.find(q => q.id === 'okres'), e = p.s.findIndex(a => a[0] < -130 && a[1] > 400), l = p.s.slice(e); west = []; for (let i = 0; i < 12; i++) west.push(l[Math.floor((i + .5) * l.length / 12)]); return west; };
X.known = (S, x, z) => { if (cur !== S) load(S); if (S.mp.p) return true; const k = cell(x, z); return k < 0 || !!bits[k]; };
X.pct = S => { if (cur !== S) load(S); let n = 0; for (let i = 0; i < N; i++) n += bits[i]; return Math.min(100, Math.round(n / N * 100)); };

/* ---------- bílá místa na papíře ---------- */
let fog = null, fv = -1, SK = null, SN = null; const FW = 350, FH = 198;
X.fog = S => {
  if (cur !== S) load(S); if (S.mp.p) return null; if (fv === ver) return fog; fv = ver;
  if (!fog) { fog = document.createElement('canvas'); fog.width = FW; fog.height = FH; SK = new Float32Array(FW * FH); SN = new Float32Array(FW * FH); for (let y = 0, q = 0; y < FH; y++) for (let x = 0; x < FW; x++, q++) { SK[q] = (hs(x >> 1, y >> 1) - .5) * .16 + (hs(x >> 3, y >> 3) - .5) * .22; SN[q] = (hs(x, y) - .5) * 5 + (((x * 4 | 0) % 140 < 4 || (y * 4 | 0) % 198 < 4) ? -7 : 0); } }
  const g = fog.getContext('2d'), at = (i, j) => bits[cl(j, 0, NZ - 1) * NX + cl(i, 0, NX - 1)], s = B.w / FW, m = C / s, x0 = Math.max(0, Math.floor((zc[0] - .5) * m) - 1), y0 = Math.max(0, Math.floor((zc[1] - .5) * m) - 1), x1 = Math.min(FW, Math.ceil((zc[2] + 1.5) * m) + 1), y1 = Math.min(FH, Math.ceil((zc[3] + 1.5) * m) + 1); zc[0] = zc[1] = 1e9; zc[2] = zc[3] = -1; if (x1 <= x0 || y1 <= y0) return fog; const im = g.createImageData(x1 - x0, y1 - y0), d = im.data; let q = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++, q += 4) {
    const p = y * FW + x, u = x * s / C - .5, v = y * s / C - .5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j; let k = (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
    k += SK[p]; const o = cl((.62 - k) / .22, 0, 1), e = Math.exp(-(((k - .42) / .13) ** 2)) * .5, n = SN[p];
    d[q] = 239 - e * 46 + n; d[q + 1] = 232 - e * 58 + n; d[q + 2] = 212 - e * 82 + n; d[q + 3] = o * 255;
  }
  g.putImageData(im, x0, y0); return fog;
};
/* papírová mapa má přehyby */
let fold = null; X.folds = () => { if (fold) return fold; fold = document.createElement('canvas'); fold.width = 700; fold.height = 395; const g = fold.getContext('2d'), st = (x, y, w, h, v) => { const q = v ? g.createLinearGradient(x, 0, x + w, 0) : g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, 'rgba(90,70,40,0)'); q.addColorStop(.47, 'rgba(90,70,40,.20)'); q.addColorStop(.5, 'rgba(255,252,240,.55)'); q.addColorStop(.56, 'rgba(255,252,240,.18)'); q.addColorStop(1, 'rgba(255,252,240,0)'); g.fillStyle = q; g.fillRect(x, y, w, h); }; for (let i = 1; i < 8; i++) st(i * 87.5 - 7, 0, 14, 395, 1); for (let j = 1; j < 3; j++) st(0, j * 131.7 - 7, 700, 14, 0); return fold; };

/* ---------- mapa v bytě ---------- */
let mesh = null, spot = null; const FY = 16.8;
/* kde může ležet: [x, výška nad podlahou, z, otočení, sklon]; v každé hře jinde */
const BYT = X.BYT = [[5.63, .262, 1.15, .1, 0], [6.27, .148, 2.22, .5, 0], [6.3, 1.995, 4.12, .25, 0]];
X.build = (kit, MP) => {
  X.mista(kit, MP);
  const T3 = kit.T3 || THREE, tx = kit.canvasTex(220, 460, g => {
    g.fillStyle = '#e9b52c'; g.fillRect(0, 0, 220, 460); g.fillStyle = '#c3272b'; g.fillRect(0, 0, 220, 118); g.fillStyle = '#fff'; g.font = '800 33px "Source Sans 3",sans-serif'; g.textAlign = 'center'; g.fillText('AUTOMAPA', 110, 54); g.font = '600 20px "Source Sans 3",sans-serif'; g.fillText('okres a okolí', 110, 88);
    g.fillStyle = '#f3ecd4'; g.fillRect(16, 134, 188, 226); g.save(); g.beginPath(); g.rect(16, 134, 188, 226); g.clip(); g.fillStyle = '#c3d8a0'; for (const [x, y, r] of [[40, 170, 44], [180, 330, 62], [60, 340, 38], [190, 160, 30]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.strokeStyle = '#7fb4d8'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 260); g.bezierCurveTo(70, 200, 120, 330, 230, 240); g.stroke(); for (const [c, w] of [['#8a4a1a', 13], ['#f0913f', 8]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(20, 380); g.bezierCurveTo(60, 260, 150, 290, 200, 120); g.stroke(); } g.strokeStyle = '#8a7a4a'; g.lineWidth = 4; g.beginPath(); g.moveTo(10, 190); g.lineTo(120, 232); g.lineTo(214, 300); g.stroke(); g.restore();
    g.fillStyle = '#3a2f1c'; g.font = '700 24px "Source Sans 3",sans-serif'; g.fillText('1 : 25 000', 110, 398); g.font = '600 15px "Source Sans 3",sans-serif'; g.fillText('Kartografie Jehla', 110, 432); g.strokeStyle = 'rgba(60,40,20,.35)'; g.lineWidth = 2; g.strokeRect(3, 3, 214, 454); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(108, 0, 3, 460);
  }), m = kit.patch ? kit.patch(new T3.MeshLambertMaterial({ map: tx }), 'flat') : new T3.MeshLambertMaterial({ map: tx }), side = kit.canvasTex(64, 32, g => { g.fillStyle = '#e8e0c8'; g.fillRect(0, 0, 64, 32); g.fillStyle = 'rgba(90,80,60,.45)'; for (let i = 0; i < 6; i++) g.fillRect(0, 3 + i * 5, 64, 1.6); }), ms = kit.patch ? kit.patch(new T3.MeshLambertMaterial({ map: side }), 'flat') : new T3.MeshLambertMaterial({ map: side });
  mesh = new T3.Mesh(new T3.BoxGeometry(.11, .014, .23), [ms, ms, m, ms, ms, ms]); mesh.name = 'mapa'; mesh.castShadow = true; mesh.visible = false; kit.put ? kit.W.scene.add(mesh) : 0; spot = { id: 'mapa:byt', label: 'Složená mapa', x0: 0, y0: -99, z0: 0, x1: 0, y1: -99, z1: 0, small: 1, far: 1.9, own: 1 }; kit.W.spots.push(spot);
};
const place = S => BYT[Math.abs(S.mp.m === undefined ? (S.mp.m = Math.floor(Math.random() * 997)) : S.mp.m) % BYT.length];

/* ---------- místa u zadní silnice ---------- */
const PR = X.PR = [-331, 272], HR = X.HR = [-281.5, 345, -.757]; let G = null, jet = null, jt = null, rings = [], logs = [], wt = 0;
X.mista = (K3, MP) => {
  const T3 = K3.T3 || THREE, { BX, CY, SP, CN, mesh, merge, W } = K3, RB = Items.rbox, H2 = Math.PI / 2; let sd = 7; const R = () => (sd = sd * 48271 % 2147483647) / 2147483647, en = window.Lang && Lang.cur === 'en'; G = new T3.Group(); W.scene.add(G);
  const add = (L, p, sh) => { const m = mesh(merge(L), 'out'); m.castShadow = sh !== 0; m.receiveShadow = true; p.add(m); return m; }, C2 = new T3.CylinderGeometry(.5, .5, 1, 14), desk = (w, h, f) => { const t = K3.canvasTex(512, Math.round(512 * h / w), f), m = new T3.Mesh(new T3.PlaneGeometry(w, h), K3.patch(new T3.MeshLambertMaterial({ map: t }), 'out')); return m; };
  /* ušlapaná cesta od silnice */ const cesta = (x0, z0, x1, z1, w) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .7), L = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / L, nz = (x1 - x0) / L; let p = null; for (let i = 0; i <= n; i++) { const k = i / n, o = Math.sin(i * 1.3) * .12, a = w * (.8 + .3 * R()) / 2, x = x0 + (x1 - x0) * k + nx * o, z = z0 + (z1 - z0) * k + nz * o, q = [-1, 1].map(s => { const u = x + nx * a * s, v = z + nz * a * s; return [u, MP.h(u, v) + .035, v]; }); if (p) MP.quad('snow', p[1], p[0], q[0], q[1], i % 2 ? '#c4cbd4' : '#bcc4ce', { s: 1.4, xz: 1 }); p = q; } };
  /* studánka: kamenná zídka, trubka, koryto, stříška */ { const [x, z] = PR, y = MP.h(x, z) - .06, g = new T3.Group(); g.position.set(x, y, z); g.rotation.y = -H2 - .08; G.add(g); X.gp = g;
    const S1 = [], st = ['#8d8a83', '#7c7a75', '#9a958a', '#6f6e6b', '#a29d92']; for (let r = 0, yy = 0; r < 6; r++) { const h = .2 + R() * .06; for (let a = -1.35 + (r % 2) * -.12; a < 1.35;) { const w = .3 + R() * .32, e = Math.min(w, 1.42 - a); if (e > .12) S1.push([RB(e - .015, h - .012, .44 + R() * .1, .035), st[R() * 5 | 0], a + e / 2, yy + h / 2, -.42 + R() * .04, (R() - .5) * .05, (R() - .5) * .08, (R() - .5) * .04]); a += w; } yy += h - .004; }
    S1.push([RB(1.7, .16, .16, .04), '#85827b', 0, .42, .62], [RB(1.7, .5, .1, .03), '#7d7a74', 0, .2, .64], [RB(.12, .5, .86, .04), '#85827b', -.82, .24, .22], [RB(.12, .5, .86, .04), '#85827b', .82, .24, .22], [BX, '#2c3a40', 0, .3, .22, 0, 0, 0, 1.6, .02, .8]); add(S1, g);
    const tr = '#6b4a30', D = []; for (const s of [-1, 1]) for (const zz of [-.55, .85]) D.push([BX, tr, s * 1.3, 1.1, zz, 0, 0, 0, .11, 2.3, .11]); D.push([BX, tr, 0, 2.2, -.55, 0, 0, 0, 2.9, .11, .09], [BX, tr, 0, 2.2, .85, 0, 0, 0, 2.9, .11, .09]); for (const s of [-1, 1]) D.push([BX, tr, s * 1.3, 2.5, .15, 0, 0, 0, .09, .6, .09], [BX, tr, s * 1.3, 2.26, .15, 0, 0, 0, .09, .09, 1.5]); D.push([BX, tr, 0, 2.8, .15, 0, 0, 0, 3.1, .1, .1]);
    const A = .62; for (const s of [-1, 1]) for (let i = 0; i < 11; i++) D.push([BX, ['#7a5a3e', '#6d4f36', '#86644a'][i % 3], -1.5 + i * .3, 2.5, .15 + s * .56, s * A, 0, 0, .29, .03, 1.42]); D.push([CY, '#5a5f63', 0, .86, -.02, H2, 0, 0, .062, .5, .062], [CY, '#5a5f63', 0, .86, .235, H2, 0, 0, .074, .03, .074]); add(D, g);
    const N = []; for (const s of [-1, 1]) N.push([RB(3.22, .15, 1.34, .06), '#eef3f8', 0, 2.6, .15 + s * .55, s * A, 0, 0]); N.push([RB(3.24, .14, .4, .06), '#f3f6fa', 0, 2.93, .15], [RB(1.72, .07, .17, .03), '#f1f5fa', 0, .53, .63]); for (let i = 0; i < 7; i++) N.push([SP, '#edf2f7', -1.3 + i * .43, .02, -.86 + R() * .1, 0, 0, 0, .7, .3, .5]); add(N, g);
    const ic = new T3.Mesh(merge(Array.from({ length: 26 }, (_, i) => { const l = .08 + R() * .2, f = i % 2 ? 1 : -1; return [CN, '#cfe2ee', -1.5 + R() * 3, 2.08 - l / 2, .15 + f * 1.13, Math.PI, 0, 0, .022, l, .022]; }).concat(Array.from({ length: 9 }, (_, i) => { const l = .07 + R() * .15; return [CN, '#d5e6f0', -.75 + i * .19, .36 - l / 2 + .07, .705, Math.PI, 0, 0, .03, l, .03]; }))), K3.patch(new T3.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .72 }), 'out')); g.add(ic);
    const wat = new T3.Mesh(new T3.PlaneGeometry(1.56, .78), K3.patch(new T3.MeshStandardMaterial({ color: '#1d2f36', roughness: .08, metalness: .2 }), 'out')); wat.rotation.x = -H2; wat.position.set(0, .325, .22); g.add(wat);
    jt = K3.canvasTex(32, 128, c => { c.clearRect(0, 0, 32, 128); for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(' + (R() > .5 ? '255,255,255' : '190,215,230') + ',' + (.25 + R() * .5) + ')'; c.fillRect(R() * 32, R() * 128, 1 + R() * 3, 8 + R() * 34); } }); jt.wrapS = jt.wrapT = T3.RepeatWrapping; const cu = new T3.CatmullRomCurve3([[.86, .25], [.83, .29], [.74, .335], [.58, .37], [.33, .395]].map(q => new T3.Vector3(0, q[0], q[1]))); jet = new T3.Mesh(new T3.TubeGeometry(cu, 14, .021, 8), K3.patch(new T3.MeshLambertMaterial({ map: jt, color: '#e8f3fa', transparent: true, opacity: .85, depthWrite: false }), 'out')); g.add(jet);
    for (let i = 0; i < 3; i++) { const r = new T3.Mesh(new T3.RingGeometry(.86, 1, 28), new T3.MeshBasicMaterial({ color: '#b9d2de', transparent: true, opacity: 0, depthWrite: false })); r.rotation.x = -H2; r.position.set(0, .331, .395); g.add(r); rings.push(r); }
    const cu2 = new T3.Mesh(merge([[C2, '#dfe5e6', .5, .8, -.12, 0, 0, 0, .085, .085, .085], [C2, '#2d5a88', .5, .835, -.12, 0, 0, 0, .089, .012, .089], [C2, '#30383c', .5, .84, -.12, 0, 0, 0, .074, .008, .074], [BX, '#5a5f63', .5, .9, -.17, 0, 0, 0, .012, .1, .05]]), K3.patch(new T3.MeshLambertMaterial({ vertexColors: true }), 'out')); g.add(cu2);
    const c = desk(1.05, .5, q => { q.fillStyle = '#5b4028'; q.fillRect(0, 0, 512, 244); for (let i = 0; i < 40; i++) { q.fillStyle = 'rgba(30,18,8,' + R() * .16 + ')'; q.fillRect(0, R() * 244, 512, 1 + R() * 3); } q.strokeStyle = '#2f2012'; q.lineWidth = 10; q.strokeRect(5, 5, 502, 234); q.fillStyle = '#f0e2bd'; q.textAlign = 'center'; q.font = '800 58px "Source Sans 3",sans-serif'; q.fillText(en ? 'FOREST SPRING' : 'STUDÁNKA', 256, 98); q.font = '600 27px "Source Sans 3",sans-serif'; q.fillText(en ? 'Water is not tested regularly.' : 'Voda není pravidelně', 256, 156); q.fillText(en ? 'Boil it before drinking.' : 'kontrolovaná. Převařte ji.', 256, 194); }); c.position.set(0, 1.62, -.485); g.add(c); add([[BX, '#4a3320', 0, 1.62, -.52, 0, 0, 0, 1.1, .55, .05]], g);
    for (const [a, b] of [[-.45, -1.42], [-.45, -.7], [-.45, 0], [-.45, .7], [-.45, 1.42], [.35, -.6], [.35, 0], [.35, .6]]) { const cx = x - a, cz = z + b; MP.col(cx - .36, y - 1, cz - .38, cx + .36, y + (a < 0 ? 1.3 : .5), cz + .38, true); }
    W.spots.push({ id: 'ob:pramen', label: 'Studánka', x0: x - 1.05, y0: y, z0: z - 1.3, x1: x + .8, y1: y + 1.9, z1: z + 1.3, far: 2.9, own: 1 }); MP.lot(x - 9.5, z - 5, x - .6, z + 5); cesta(x - 9, z - 1.2, x - 1.2, z, 2.6); cesta(x - 2.2, z - 1.6, x - 1.6, z + 1.7, 1.7); X.jet = [x - .35, y + .5, z]; }
  /* hranice dřeva: kulatina mezi kůly, sníh navrchu, plechovka se sešitem */ { const [x, z, ry] = HR, y = MP.h(x, z) - .08, g = new T3.Group(); g.position.set(x, y, z); g.rotation.y = ry; G.add(g); X.gh = g; const bk = ['#6a5238', '#5b4630', '#77604a', '#8a7b6c', '#5f4c3a']; const rad = []; for (let r = 0; r < 7; r++) { const P = [], n = 16 - (r % 2); for (let i = 0; i < n; i++) { const q = .115 + (R() - .5) * .03, px = -1.95 + (r % 2 ? .125 : 0) + i * .252, py = .14 + r * .212, l = 1 + (R() - .5) * .07, zz = (R() - .5) * .07, t = R() * 6; P.push([C2, bk[R() * 5 | 0], px, py, zz, H2, t, 0, q * 2, l, q * 2]); for (const s of [-1, 1]) P.push([C2, ['#d9b98a', '#cfa974', '#e0c49a'][R() * 3 | 0], px, py, zz + s * (l / 2 + .001), H2, 0, 0, q * 1.84, .004, q * 1.84], [C2, '#b98d58', px + .008, py - .006, zz + s * (l / 2 + .003), H2, 0, 0, q * .9, .004, q * .9], [C2, '#a87a46', px + .008, py - .006, zz + s * (l / 2 + .005), H2, 0, 0, q * .3, .004, q * .3]); if (R() > .6) P.push([BX, '#3d2f22', px, py, zz + (l / 2 + .006), 0, 0, t, q * 1.6, .006, .003]); } rad.push(add(P, g)); }
    logs = rad; X.sn = add(Array.from({ length: 9 }, (_, i) => [RB(.56, .17 + R() * .05, 1.12 + R() * .06, .07), i % 2 ? '#eef3f8' : '#f3f6fa', -1.86 + i * .465, .09, 0, 0, (R() - .5) * .08, (R() - .5) * .05]), g); X.sn.position.y = 7 * .212 + .02;
    add([-1, 1].flatMap(s => [[CY, '#7a6248', s * 2.14, .95, .3, 0, 0, s * .03, .1, 2.1, .1], [CY, '#7a6248', s * 2.14, .95, -.3, 0, 0, s * .03, .1, 2.1, .1], [SP, '#f1f5fa', s * 2.17, 2.0, .3, 0, 0, 0, .14, .1, .14], [SP, '#f1f5fa', s * 2.17, 2.0, -.3, 0, 0, 0, .14, .1, .14]]).concat([[BX, '#6b4a30', 2.75, .8, .5, 0, 0, 0, .08, 1.7, .08], [BX, '#6b4a30', 2.75, 1.36, .56, 0, 0, 0, .56, .42, .04], [BX, '#eef3f8', 2.75, 1.6, .56, 0, 0, 0, .6, .07, .14], [C2, '#3f7a4a', 2.75, .92, .64, 0, 0, 0, .14, .2, .14], [C2, '#c9cdd0', 2.75, 1.03, .64, 0, 0, 0, .148, .02, .148], [BX, '#6b4a30', 2.75, .8, .6, 0, 0, 0, .24, .03, .2]]), g);
    const c = desk(.52, .38, q => { q.fillStyle = '#f2efe2'; q.fillRect(0, 0, 512, 374); q.fillStyle = '#2f6a3c'; q.fillRect(0, 0, 512, 92); q.fillStyle = '#fff'; q.textAlign = 'center'; q.font = '800 54px "Source Sans 3",sans-serif'; q.fillText(en ? 'FOREST WOOD' : 'LESNÍ DŘEVO', 256, 64); q.fillStyle = '#26241d'; q.font = '600 40px "Source Sans 3",sans-serif'; (en ? ['In an emergency take', 'an armful and sign', 'the notebook below.'] : ['V nouzi si vezmi', 'náruč a zapiš se', 'do sešitu dole.']).forEach((l, i) => q.fillText(l, 256, 158 + i * 66)); }); c.position.set(2.75, 1.36, .583); g.add(c);
    const co = Math.cos(ry), si = Math.sin(ry), at = (a, b) => [x + a * co + b * si, z - a * si + b * co]; for (let i = -5; i <= 5; i++) for (const b of [-.28, .28]) { const [u, v] = at(i * .4, b); MP.col(u - .26, y - 1, v - .26, u + .26, y + 1.6, v + .26, true); } { const [u, v] = at(2.75, .5); MP.col(u - .1, y - 1, v - .1, u + .1, y + 1.7, v + .1, true); }
    W.spots.push({ id: 'ob:drevo', label: 'Dřevo u lesa', x0: x - 1.9, y0: y, z0: z - 1.9, x1: x + 1.9, y1: y + 1.9, z1: z + 1.9, far: 3.4, own: 1 }); { const [a, b] = at(0, 1.2), [c2, d2] = at(-.3, 7.2), [e, f] = at(-2.4, 1.15), [i2, j2] = at(3.1, 1.15); cesta(c2, d2, a, b, 3); cesta(e, f, i2, j2, 1.7); MP.lot(Math.min(e, c2, i2) - .5, Math.min(f, d2, j2) - .5, Math.max(e, i2, a) + .2, Math.max(d2, f, b)); } }
  G.traverse(o => { if (o.isMesh) { o.matrixAutoUpdate = o === jet || rings.includes(o) || o === X.sn; o.updateMatrix(); } });
};

/* ---------- každý snímek ---------- */
const MISTA = [['vlak', 340, 220, 120, 'Na mapě přibyl vlak u závor.'], ['studna', PR[0], PR[1], 34, 'Na mapě přibyla studánka u lesa.'], ['drevo', HR[0], HR[1], 34, 'Na mapě přibylo dřevo u lesa.'], ['skola', 102, 50, 34, 'Na mapě přibyla škola v Lipové.']]; X.MISTA = MISTA;
function mista(S, P, dt) {
  if (!G) return; const v = S.car.in ? Drive.veh(S) : P, a = Math.hypot(v.x - PR[0], v.z - PR[1]), b = Math.hypot(v.x - HR[0], v.z - HR[1]); X.gp.visible = a < 210; X.gh.visible = b < 210; const n = S.mp.hr === undefined ? 7 : S.mp.hr; logs.forEach((m, i) => { m.visible = i < n; }); X.sn.position.y = n * .212 + .02;
  if (a < 34) { wt += dt; jt.offset.y = -(wt * 2.6 % 1); jet.scale.x = 1 + Math.sin(wt * 31) * .07; rings.forEach((r, i) => { const k = (wt * .9 + i / 3) % 1; r.scale.setScalar(.03 + k * .3); r.material.opacity = (1 - k) * .55; }); if (window.Zvuk) Zvuk.hold('pramen', 'kohS', .3, .55, { at: X.jet, ref: 1.6, r: .82 }); }
}
X.update = (S, P, dt, c) => {
  if (cur !== S) load(S);
  if (mesh) { const on = !S.mp.p; if (mesh.visible !== on || spot.for !== S) { spot.for = S; mesh.visible = on; if (on) { const q = place(S); mesh.position.set(q[0], FY + q[1] + .007, q[2]); mesh.rotation.set(0, q[3], q[4]); mesh.updateMatrixWorld(true); Object.assign(spot, { x0: q[0] - .1, x1: q[0] + .1, y0: FY + q[1] - .02, y1: FY + q[1] + .06, z0: q[2] - .13, z1: q[2] + .13 }); } else spot.y0 = spot.y1 = -99; } }
  mista(S, P, dt); if ((tm -= dt) > 0) return; tm = .35; if (!c.play) return;
  const v = S.car.in ? Drive.veh(S) : null, x = v ? v.x : P.x, z = v ? v.z : P.z, d = c.day, high = !v && P.y > 12 && c.outside, r = high ? 60 + 110 * d : v ? 40 + 38 * d : 26 + 22 * d; if (!v && !c.outside) return;
  let n = mark(x, z, r); if (S.mp.t.zapad && !S.mp.zp) { S.mp.zp = 1; n += zapad(); }
  if (n) { ver++; S.mp.g = pack(); if (!S.mp.p && !S.mp.nove && S.t > -5) { S.mp.nove = 1; c.say('Tudy ještě neznáš cestu. Mapa se odkrývá, jak jedeš a chodíš.'); } }
  westS().forEach((a, i) => { if (Math.hypot(a[0] - x, a[1] - z) < 26) S.mp.w |= 1 << i; });
  for (const [k, a, b, rr, t] of MISTA) if (!S.mp.k[k] && Math.hypot(a - x, b - z) < rr) { if (k === 'vlak' && S.vl && S.vl.bus > 1) continue; X.found(S, k, t); }
};
})(typeof window !== 'undefined' ? window : globalThis);
