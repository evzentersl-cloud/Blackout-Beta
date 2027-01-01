/* Dům: schodiště s okny, chodby, společné místnosti v přízemí a sklep. Stavebnice (Dum.stavba) slouží i bytům v byty.js.
   Rozměry pater, dveří a schodů musí zůstat stejné, opírá se o ně zbytek hry: podesta x -3 až 3, z -1.6 až 1.4, ramena po 1,4 m, patro 2,8 m. */
(function () {
'use strict';
let K, W, T3, H = 2.8; const PI = Math.PI, X = { p: {}, dv: {}, rec: {}, nouz: [], hull: {}, mist: {}, lampy: [] };
const DADO = '#4c8567', LINKA = '#2c5a45', KREM = '#efe6cd', SOKL = '#4a4843', ZAR = '#8d928e', STROP = '#f1ede2', KOV = '#9aa1a3';

/* povrchy, u kterých barva udává výslednou barvu; obrázek sám je tmavý, proto se vyrovná jeho průměr */
const NB = { drevo: [1 / .242, 1 / .103, 1 / .05], omitka: [1 / .275, 1 / .26, 1 / .238] }, NBB = { parquet: [1 / .305, 1 / .128, 1 / .055], lino: [1 / .41, 1 / .276, 1 / .168], paper: [1 / .677, 1 / .557, 1 / .345] };
const SVE = {}, svetla = c => SVE[c] === undefined ? SVE[c] = [1, 3, 5].every(i => parseInt(c.slice(i, i + 2), 16) > 186) : SVE[c];
/* ---------- stavebnice: plochy s texturou ve skutečném měřítku, kvádry, stěny s otvory, překážky a podlahy ---------- */
const LM = {}, leskM = set => LM[set] || (LM[set] = K.patch(new T3.MeshLambertMaterial({ vertexColors: true }), set, { rough: .36 }));
function stavba(set, o) {
  o = o || {}; const B = {}, sg = o.mir ? -1 : 1, Y = o.y || 0, X0 = o.x || 0, q = { set, sg, y: Y, cols: [], surfs: [], spots: [], rec: [], grp: new T3.Group(), mat: [], lesk: [], bm: [], bl: [], vn: [] };
  /* plocha se čtyřmi rohy; n = kam se dívá líc, c = barva nebo barvy rohů */
  q.face = (m, v, n, c) => { if (m === 'drevo' && typeof c === 'string' && svetla(c)) m = 'plain'; const nb = NB[m] || q.byt && NBB[m];
    const b = B[m] || (B[m] = { p: [], n: [], u: [], c: [] }), C = (Array.isArray(c) ? c.map(K.lin) : (z => [z, z, z, z])(K.lin(c || '#ffffff'))).map(z => nb ? { r: z.r * nb[0], g: z.g * nb[1], b: z.b * nb[2] } : z); let P = v.map(p => [p[0] * sg + X0, p[1] + Y, p[2]]), Q = C;
    const a = P[0], e = [P[1][0] - a[0], P[1][1] - a[1], P[1][2] - a[2]], f = [P[2][0] - a[0], P[2][1] - a[1], P[2][2] - a[2]]; let x = e[1] * f[2] - e[2] * f[1], y = e[2] * f[0] - e[0] * f[2], z = e[0] * f[1] - e[1] * f[0];
    if (x * n[0] * sg + y * n[1] + z * n[2] < 0) { P = [P[0], P[3], P[2], P[1]]; Q = [Q[0], Q[3], Q[2], Q[1]]; x = -x; y = -y; z = -z; } const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
    const [sx, sy] = K.TX[m], h = Math.hypot(x, z) || 1, fl = Math.abs(y) > .7;
    for (const i of [0, 1, 2, 0, 2, 3]) { const p = P[i]; b.p.push(p[0], p[1], p[2]); b.n.push(x, y, z); if (fl) b.u.push(p[0] / sx, (y > 0 ? -p[2] : p[2]) / sy); else b.u.push((p[0] * z - p[2] * x) / h / sx, (q.byt ? p[1] - Y : p[1]) / sy); b.c.push(Q[i].r, Q[i].g, Q[i].b); }
  };
  q.col = (x0, y0, z0, x1, y1, z1, wall) => { const c = { x0: (sg > 0 ? x0 : -x1) + X0, y0: y0 + Y, z0, x1: (sg > 0 ? x1 : -x0) + X0, y1: y1 + Y, z1, wall: !!wall, on: true }; q.cols.push(c); return c; };
  q.surf = (x0, z0, x1, z1, y, y2) => { q.surfs.push({ x0: (sg > 0 ? x0 : -x1) + X0, z0, x1: (sg > 0 ? x1 : -x0) + X0, z1, y: y + Y, y2: (y2 === undefined ? y : y2) + Y }); };
  q.zaz = (x0, y0, z0, x1, y1, z1, c) => q.rec.push([(sg > 0 ? x0 : -x1) + X0, y0 + Y, z0, (sg > 0 ? x1 : -x0) + X0, y1 + Y, z1, c || '#c8c0b0']);
  /* o.skip = strany, které nejsou vidět: S N E W T B */
  q.box = (m, x0, y0, z0, x1, y1, z1, o) => {
    o = o || {}; const s = o.skip || '', c = o.c;
    if (!s.includes('S')) q.face(m, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], c); if (!s.includes('N')) q.face(m, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], c);
    if (!s.includes('E')) q.face(m, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], c); if (!s.includes('W')) q.face(m, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], c);
    if (!s.includes('T')) q.face(m, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], c); if (!s.includes('B')) q.face(m, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], c);
    if (o.solid) q.col(x0, y0, z0, x1, y1, z1, o.wall); if (o.zaz) q.zaz(x0, y0, z0, x1, y1, z1, o.c);
  };
  /* líc stěny po vodorovných pruzích: osa 'x' běží podél x v dané z; n = +1 nebo -1; pruhy [od, do, povrch, barva]; otvory [a, b, od, do] */
  q.lic = (axis, at, n, a, b, pruhy, ops, y) => {
    y = y || 0; ops = (ops || []).map(e => [Math.max(a, e[0]), Math.min(b, e[1]), e[2], e[3]]).filter(e => e[1] > e[0]).sort((u, v) => u[0] - v[0]);
    const F = (p, r, lo, hi, m, c) => { if (r - p < .002 || hi - lo < .002) return; if (axis === 'x') q.face(m, [[p, y + lo, at], [r, y + lo, at], [r, y + hi, at], [p, y + hi, at]], [0, 0, n], c); else q.face(m, [[at, y + lo, p], [at, y + lo, r], [at, y + hi, r], [at, y + hi, p]], [n, 0, 0], c); };
    for (const [lo, hi, m, c] of pruhy) { let s = a; for (const [p, r, l, h] of ops) { if (h <= lo || l >= hi) continue; F(s, p, lo, hi, m, c); F(p, r, lo, Math.min(l, hi), m, c); F(p, r, Math.max(h, lo), hi, m, c); s = r; } F(s, b, lo, hi, m, c); }
  };
  /* neviditelné tělo stěny: překážka pro hráče a zápis pro výpočet světla */
  q.zed = (axis, at, th, a, b, y, h, ops, c) => {
    const P = (p, r, lo, hi) => { if (r - p < .01 || hi - lo < .01) return; const e = axis === 'x' ? [p, y + lo, at - th / 2, r, y + hi, at + th / 2] : [at - th / 2, y + lo, p, at + th / 2, y + hi, r]; q.col(...e, true); q.zaz(...e, c); };
    let s = a; for (const [p, r, lo, hi] of (ops || []).slice().sort((u, v) => u[0] - v[0])) { P(s, p, 0, h); P(p, r, 0, lo); P(p, r, hi, h); s = r; } P(s, b, 0, h);
  };
  const zrc = e => { e = e.slice(); e[2] = (e[2] || 0) * sg + X0; e[3] = (e[3] || 0) + Y; if (sg < 0) { e[6] = -(e[6] || 0); e[7] = -(e[7] || 0); if (e[0].userData.abs) e[0] = zrcadlo(e[0]); } return e; };
  q.d = (...p) => { for (const e of p) q.mat.push(zrc(e)); }; q.l = (...p) => { for (const e of p) q.lesk.push(zrc(e)); };
  /* natočený celek slepený do společného tvaru: díly jsou kolem nuly, pak se otočí a posune na místo */
  q.blok = (parts, x, y, z, r, o) => { let g = K.merge(parts); if (sg < 0) g = zrcadlo(g); o = o || {}; if (o.s) g.scale(o.s, o.s, o.s); if (o.rx || o.rz) g.applyMatrix4(new T3.Matrix4().makeRotationFromEuler(new T3.Euler(o.rx || 0, 0, (o.rz || 0) * sg))); g.rotateY((r || 0) * sg); g.translate(x * sg + X0, y + Y, z); (o.lesk ? q.bl : q.bm).push(g); };
  /* nehybná věc z balíku modelů; stejné věci se kreslí najednou */
  q.n = (id, x, y, z, r, s, rx, rz) => { q.vn.push([id, x * sg + X0, y + Y, z, (r || 0) * sg, s || 1, rx || 0, rz || 0]); };
  q.add = (m, x, y, z, r) => { m.position.set(x * sg + X0, y + Y, z); if (r !== undefined) m.rotation.y = r * sg; q.grp.add(m); return m; };
  q.put = (id, x, y, z, r, o) => { const g = Models.make(id, set, o); if (o && o.s) g.scale.setScalar(o.s); return q.add(g, x, y, z, r || 0); };
  q.vec = (id, x, y, z, r, s) => { const g = Items.make(id, set); if (s) g.scale.setScalar(s); return q.add(g, x, y, z, r || 0); };
  q.spot = (id, label, x0, y0, z0, x1, y1, z1, far, o) => { const s = Object.assign({ id, label, x0: (sg > 0 ? x0 : -x1) + X0, y0: y0 + Y, z0, x1: (sg > 0 ? x1 : -x0) + X0, y1: y1 + Y, z1, far: far || 2.3 }, o); q.spots.push(s); return s; };
  q.hotovo = parent => {
    for (const m in B) { const b = B[m], g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new T3.Float32BufferAttribute(b.c, 3)); const e = new T3.Mesh(g, K.mat(m, set)); e.castShadow = o.cast !== false; e.receiveShadow = true; e.userData.zed = 1; q.grp.add(e); delete B[m]; }
    if (q.mat.length || q.bm.length) q.grp.add(K.mesh(slep((q.mat.length ? [K.merge(q.mat)] : []).concat(q.bm)), set)); if (q.lesk.length || q.bl.length) { const e = new T3.Mesh(slep((q.lesk.length ? [K.merge(q.lesk)] : []).concat(q.bl)), leskM(set)); e.castShadow = e.receiveShadow = true; q.grp.add(e); } q.mat = []; q.lesk = []; q.bm = []; q.bl = [];
    if (q.vn.length) { const L = q.vn; q.vn = []; if (X.nacteno) hromada(L, set, q.grp); else X.cekani.then(() => hromada(L, set, q.grp)); } if (parent) parent.add(q.grp); return q;
  };
  /* pevná část domu: překážky a podlahy platí pořád; u bytů se přidávají a odebírají */
  q.natrvalo = () => { W.colliders.push(...q.cols); W.surfaces.push(...q.surfs); W.spots.push(...q.spots); return q; };
  q.pryc = () => { const f = (A, L) => { if (!L.length) return; const s = new Set(L); let n = 0; for (const e of A) if (!s.has(e)) A[n++] = e; A.length = n; }; f(W.colliders, q.cols); f(W.surfaces, q.surfs); f(W.spots, q.spots); if (q.grp.parent) q.grp.parent.remove(q.grp); };
  return q;
}
/* zrcadlový tvar pro západní polovinu domu */
function zrcadlo(g) { const o = new T3.BufferGeometry(); for (const k of ['position', 'normal']) { const a = g.attributes[k].array, b = new Float32Array(a.length); for (let i = 0; i < a.length; i += 9) for (const [s, d] of [[0, 0], [3, 6], [6, 3]]) { b[i + d] = -a[i + s]; b[i + d + 1] = a[i + s + 1]; b[i + d + 2] = a[i + s + 2]; } o.setAttribute(k, new T3.BufferAttribute(b, 3)); } if (g.attributes.color) { const a = g.attributes.color.array, b = new Float32Array(a.length); for (let i = 0; i < a.length; i += 9) for (const [s, d] of [[0, 0], [3, 6], [6, 3]]) { b[i + d] = a[i + s]; b[i + d + 1] = a[i + s + 1]; b[i + d + 2] = a[i + s + 2]; } o.setAttribute('color', new T3.BufferAttribute(b, 3)); } return o; }
/* slepí hotové tvary do jednoho */
function slep(L) { if (L.length === 1) return L[0]; const g = new T3.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { let n = 0; for (const e of L) n += e.attributes[k].array.length; const a = new Float32Array(n); n = 0; for (const e of L) { a.set(e.attributes[k].array, n); n += e.attributes[k].array.length; } g.setAttribute(k, new T3.BufferAttribute(a, 3)); } return g; }
/* věci z balíků: co je vícekrát, kreslí se jedním voláním */
function hromada(L, set, grp) {
  const M = {}, O = new T3.Object3D(); O.rotation.order = 'YXZ'; for (const e of L) (M[e[0]] = M[e[0]] || []).push(e);
  for (const id in M) { const A = M[id], P = Items.partsShelf(id, set); for (const [g, m] of P) { const e = A.length > 1 ? new T3.InstancedMesh(g, m, A.length) : new T3.Mesh(g, m); A.forEach(([, x, y, z, r, s, rx, rz], i) => { O.position.set(x, y, z); O.rotation.set(rx, r, rz); O.scale.setScalar(s); if (A.length > 1) { O.updateMatrix(); e.setMatrixAt(i, O.matrix); } else { e.position.copy(O.position); e.rotation.copy(O.rotation); e.scale.copy(O.scale); } }); e.castShadow = !m.transparent; e.receiveShadow = true; if (m.transparent) e.renderOrder = 2; if (A.length > 1) e.frustumCulled = false; grp.add(e); } }
}
/* plocha daná předpisem f(u, v) = [x, y, z]; hodí se na látky, korby kočárků, vany */
function plocha(nu, nv, f) { const p = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push(...f(i / nu, j / nv)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; ix.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); } const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const o = g.toNonIndexed(); o.userData.abs = 1; return o; }
/* protažení průřezu po dráze (madla, trubky, kabely): body [x, y, z], průřez [[stranou, nahoru], ...] */
function tah(P, prof, zav) {
  const n = P.length, m = prof.length, p = [], ix = [], V = P.map(a => new T3.Vector3(...a)), t = new T3.Vector3(), s = new T3.Vector3(), u = new T3.Vector3(), up = new T3.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) { t.copy(V[Math.min(n - 1, i + 1)]).sub(V[Math.max(0, i - 1)]).normalize(); s.crossVectors(t, up); if (s.lengthSq() < 1e-4) s.set(1, 0, 0); s.normalize(); u.crossVectors(s, t).normalize(); for (const [a, b] of prof) p.push(V[i].x + s.x * a + u.x * b, V[i].y + s.y * a + u.y * b, V[i].z + s.z * a + u.z * b); }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; ix.push(a, b, a + m, b, b + m, a + m); }
  if (zav !== false) for (const [o, r] of [[0, 1], [(n - 1) * m, 0]]) for (let j = 1; j < m - 1; j++) r ? ix.push(o, o + j + 1, o + j) : ix.push(o, o + j, o + j + 1);
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); g.setIndex(ix); const q = g.toNonIndexed(); q.computeVertexNormals(); q.userData.abs = 1; return q;
}
const kruh = (r, n) => Array.from({ length: n || 8 }, (_, i) => [Math.cos(i / (n || 8) * 2 * PI) * r, Math.sin(i / (n || 8) * 2 * PI) * r]), oval = (a, b, n) => Array.from({ length: n || 10 }, (_, i) => { const t = i / (n || 10) * 2 * PI, c = Math.cos(t), s = Math.sin(t); return [Math.sign(c) * Math.pow(Math.abs(c), .7) * a, Math.sign(s) * Math.pow(Math.abs(s), .7) * b]; });

/* ---------- cedulky a papíry ---------- */
const cz = (a, b) => window.Lang && Lang.cur === 'en' ? b : a;
/* papír nebo cedule: plocha w x h metrů, kreslí se do plátna; při změně jazyka se překreslí */
const PAP = [];
function papir(set, w, h, px, draw, o) { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); const g = c.getContext('2d'), t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = 8; const f = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); draw(g, c.width, c.height); t.needsUpdate = true; }; f(); PAP.push(f); const m = new T3.Mesh(new T3.PlaneGeometry(w, h), K.patch(new T3.MeshLambertMaterial(Object.assign({ map: t, transparent: !!(o && o.alfa) }, o && o.dve ? { side: T3.DoubleSide } : null)), set, { rough: o && o.rough || .8 })); m.receiveShadow = true; m.prekresli = f; return m; }
const text = (g, s, x, y, font, c, al) => { g.fillStyle = c || '#222'; g.font = font; g.textAlign = al || 'center'; g.fillText(s, x, y); };
X.jazyk = () => PAP.forEach(f => f());

/* ---------- dveře: křídlo visí na závěsu v počátku, táhne se ve směru x, venkovní strana kouká na +z ---------- */
const tr = (e, x, y, z) => { e = e.slice(); e[2] = (e[2] || 0) + x; e[3] = (e[3] || 0) + y; e[4] = (e[4] || 0) + z; return e; };
const tmav = (c, k) => '#' + new T3.Color(c).multiplyScalar(k).getHexString();
function kridlo(set, typ, c, o) {
  o = o || {}; const w = o.w || .9, h = 2.03, t = .044, q = stavba(set), { BX, CY, SP } = K, u = t / 2;
  const klika = (z, s) => { const x = w - .075; q.l([BX, '#b9bdb9', x, 1.03, z * (u + .004), 0, 0, 0, .042, .24, .008], [CY, '#b9bdb9', x, 1.08, z * (u + .03), PI / 2, 0, 0, .016, .05, .016], [BX, '#c4c8c4', x - .05, 1.08, z * (u + .052), 0, 0, 0, .125, .018, .016], [CY, '#8d8f86', x, .985, z * (u + .009), PI / 2, 0, 0, .02, .008, .02]); if (s) q.l([CY, '#d0d3cf', x, .985, z * (u + .014), PI / 2, 0, 0, .012, .008, .012]); };
  if (typ === 'kazeta') { const d = Models.make('bdoor', set, { tint: c }); d.position.set(w / 2, 0, 0); d.scale.x = w / .9; q.grp.add(d); }
  else if (typ === 'kaz') { q.box('drevo', 0, 0, -u, w, h, u, { c }); for (const z of [1, -1]) for (const [y0, y1] of [[.16, .78], [.9, 1.0], [1.18, 1.88]]) { if (y1 - y0 < .2) continue; const n = 2, sw = (w - .3) / n; for (let i = 0; i < n; i++) { const x0 = .12 + i * (sw + .06), x1 = x0 + sw, a = z > 0 ? u : -u - .004, b = z > 0 ? u + .004 : -u, e = z > 0 ? u : -u - .011, f = z > 0 ? u + .011 : -u, sk = z > 0 ? 'N' : 'S'; q.box('drevo', x0, y0, a, x1, y1, b, { c: tmav(c, .55), skip: sk }); q.box('drevo', x0 + .035, y0 + .035, e, x1 - .035, y1 - .035, f, { c: tmav(c, 1.06), skip: sk }); } } }
  else if (typ === 'koz') { /* čalouněné koženkou, jak se dělaly kvůli hluku */
    q.box('drevo', 0, 0, -u, w, h, u, { c: '#8a6a4a' }); const n = 4, m = 8, P = []; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) P.push([K.POLST, c, .06 + (i + .5) * (w - .12) / n, .07 + (j + .5) * (h - .14) / m, u, 0, 0, 0, (w - .12) / n * 1.02, (h - .14) / m * 1.02, .05]); q.l(...P); for (let i = 1; i < n; i++) for (let j = 1; j < m; j++) q.l([SP, '#c2a35a', .06 + i * (w - .12) / n, .07 + j * (h - .14) / m, u + .006, 0, 0, 0, .018, .018, .01]);
    q.l([BX, '#b99a52', w / 2, .06, u + .008, 0, 0, 0, w - .06, .016, .012], [BX, '#b99a52', w / 2, h - .06, u + .008, 0, 0, 0, w - .06, .016, .012], [BX, '#b99a52', .05, h / 2, u + .008, 0, 0, 0, .016, h - .11, .012], [BX, '#b99a52', w - .05, h / 2, u + .008, 0, 0, 0, .016, h - .11, .012]); }
  else if (typ === 'hladke') { q.box('drevo', 0, 0, -u, w, h, u, { c }); q.l([BX, '#a7aca8', w / 2, .13, u + .002, 0, 0, 0, w - .04, .22, .003]); }
  else if (typ === 'listy') { q.box('drevo', 0, 0, -u, w, h, u, { c }); for (let i = 0; i < 7; i++) q.box('drevo', .05, .2 + i * .25, u, w - .05, .2 + i * .25 + .235, u + .014, { c, skip: 'N' }); }
  else if (typ === 'plech') { q.l([BX, c, w / 2, h / 2, 0, 0, 0, 0, w, h, t], ...[.12, .7, 1.33, h - .1].map(y => [BX, c, w / 2, y, u + .008, 0, 0, 0, w - .03, .05, .016]), ...[.04, w - .04].map(x => [BX, c, x, h / 2, u + .008, 0, 0, 0, .05, h - .02, .016]), ...(o.zaluzie ? Array.from({ length: 7 }, (_, i) => [BX, '#2b2e30', w / 2, 1.5 + i * .045, u + .006, .5, 0, 0, w - .34, .018, .01]) : [])); }
  else if (typ === 'sklo') { const f = .11; q.l([BX, c, w / 2, f, 0, 0, 0, 0, w, f * 2, t], [BX, c, w / 2, h - f / 2, 0, 0, 0, 0, w, f, t], [BX, c, f / 2, h / 2, 0, 0, 0, 0, f, h, t], [BX, c, w - f / 2, h / 2, 0, 0, 0, 0, f, h, t], [BX, c, w / 2, .98, 0, 0, 0, 0, w, .09, t]); const g = new T3.Mesh(new T3.PlaneGeometry(w - f * 2, h - f * 3), X.drat(set)); g.position.set(w / 2, h / 2 + f / 2, 0); q.grp.add(g); }
  else if (typ === 'late') { for (let x = .03; x < w; x += .085) q.d([BX, '#9a7a52', x + .02, 1.0, 0, 0, 0, 0, .052, 1.96, .02]); q.d([BX, '#8a6b46', w / 2, .3, -.03, 0, 0, 0, w, .09, .03], [BX, '#8a6b46', w / 2, 1.7, -.03, 0, 0, 0, w, .09, .03], [BX, '#8a6b46', w / 2, 1.0, -.03, 0, 0, 1.12, 1.58, .07, .025]); }
  else if (typ === 'kryt') { q.l([BX, c, w / 2, h / 2, 0, 0, 0, 0, w, h, .12], ...[.3, 1.0, 1.7].map(y => [BX, c, w / 2, y, .075, 0, 0, 0, w - .1, .07, .04]), [K.TOR, '#b5402e', w - .3, 1.05, .16, 0, 0, 0, .3, .3, .3], ...[0, 1, 2].map(i => [BX, '#b5402e', w - .3, 1.05, .16, 0, 0, i * PI / 3, .28, .02, .02]), [CY, '#777', w - .3, 1.05, .11, PI / 2, 0, 0, .04, .1, .04]); }
  if (typ !== 'late' && typ !== 'kryt') { klika(1, 1); klika(-1); if (o.kukatko) q.l([CY, '#c9b26a', w / 2, 1.52, u + .006, PI / 2, 0, 0, .026, .012, .026], [CY, '#101214', w / 2, 1.52, u + .0125, PI / 2, 0, 0, .014, .002, .014]); for (const y of [.25, 1.8]) q.l([CY, '#a7aaa4', .004, y, u + .006, 0, 0, 0, .018, .11, .018]); }
  if (typ === 'late') q.l([BX, '#9a9d98', w - .06, 1.0, .03, 0, 0, 0, .05, .06, .02], [K.TOR, '#b9bdb9', w - .06, .99, .035, 0, 0, 0, .05, .06, .05]);
  q.hotovo(); q.grp.rotation.order = 'YXZ'; return q.grp;
}
/* zárubeň kolem otvoru a, b (výška 2.05) ve stěně o tloušťce th */
function zaruben(q, axis, at, a, b, th, c, h) { const { BX } = K, m = (a + b) / 2, t = th + .03, z = h || 2.05; c = c || ZAR; if (axis === 'x') q.l([BX, c, a - .028, z / 2 + .02, at, 0, 0, 0, .06, z + .05, t], [BX, c, b + .028, z / 2 + .02, at, 0, 0, 0, .06, z + .05, t], [BX, c, m, z + .03, at, 0, 0, 0, b - a + .116, .06, t]); else q.l([BX, c, at, z / 2 + .02, a - .028, 0, 0, 0, t, z + .05, .06], [BX, c, at, z / 2 + .02, b + .028, 0, 0, 0, t, z + .05, .06], [BX, c, at, z + .03, m, 0, 0, 0, t, .06, b - a + .116]); }
/* zavěsí křídlo do otvoru; kam = na kterou stranu kouká venkovní líc: 'E' 'W' 'N' 'S'. Otevírá se vždy směrem od ní. */
const KAM = { E: [PI / 2, 'z', 1], W: [-PI / 2, 'z', 0], N: [PI, 'x', 1], S: [0, 'x', 0] };
function dvere(q, id, kam, at, a, b, typ, c, o) {
  o = o || {}; /* zrcadlený byt: přepočítá se na skutečné souřadnice */ const zr = q.sg < 0; if (zr) { if (kam === 'N' || kam === 'S') [a, b] = [-b, -a]; else { at = -at; kam = kam === 'E' ? 'W' : 'E'; } } const Qc = (x0, y0, z0, x1, y1, z1, w) => zr ? q.col(-x1, y0, z0, -x0, y1, z1, w) : q.col(x0, y0, z0, x1, y1, z1, w), Qs = (i, l, x0, y0, z0, x1, y1, z1) => zr ? q.spot(i, l, -x1, y0, z0, -x0, y1, z1) : q.spot(i, l, x0, y0, z0, x1, y1, z1);
  const [r, axis, konec] = KAM[kam], g = kridlo(q.set, typ, c, Object.assign({ w: b - a - .006 }, o)), h = konec ? b - .003 : a + .003, d = X.dv[id] = { id, g, r, o: 0, cil: 0, kam, typ, patro: q.y / H, zamek: o.zamek || null, s: q.sg };
  if (axis === 'x') g.position.set(h, q.y, at); else g.position.set(at, q.y, h); g.rotation.y = r; q.grp.add(g); d.c = axis === 'x' ? Qc(a, 0, at - .035, b, 2.05, at + .035, true) : Qc(at - .035, 0, a, at + .035, 2.05, b, true); d.x = axis === 'x' ? (a + b) / 2 : at; d.z = axis === 'x' ? at : (a + b) / 2; d.y = q.y;
  if (o.spot !== null) d.spot = axis === 'x' ? Qs(o.spot || 'dv:' + id, o.label || 'Dveře', a, 0, at - .1, b, 2.03, at + .1) : Qs(o.spot || 'dv:' + id, o.label || 'Dveře', at - .1, 0, a, at + .1, 2.03, b);
  return d;
}

/* ---------- společné materiály ---------- */
function latky() {
  Object.assign(K.TX, { emajl: [2, 2], strop: [2, 2], drevo: [1, 1], omitka: [2.4, 2.4] }); TEXTURES.emajl = TEXTURES.paint; TEXTURES.strop = TEXTURES.paint; TEXTURES.drevo = TEXTURES.wood; TEXTURES.omitka = TEXTURES.concrete; K.ROUGH.drevo = .5; K.ROUGH.emajl = .33; K.ROUGH.terrazzo = .52; K.ROUGH.tile = .3;
  { const g = new T3.SphereGeometry(.62, 7, 5), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); P.setXYZ(i, Math.max(-.5, Math.min(.5, x)), Math.max(-.5, Math.min(.5, y)), Math.max(0, z)); } g.computeVertexNormals(); K.POLST = g; } K.TOR = new T3.TorusGeometry(.5, .06, 7, 20);
  const D = {}; X.drat = set => D[set] || (D[set] = K.patch(new T3.MeshLambertMaterial({ map: K.canvasTex(64, 64, g => { g.fillStyle = 'rgba(190,206,206,.34)'; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(60,66,66,.55)'; g.lineWidth = 1; for (let i = 0; i <= 64; i += 8) { g.beginPath(); g.moveTo(i + .5, 0); g.lineTo(i + .5, 64); g.moveTo(0, i + .5); g.lineTo(64, i + .5); g.stroke(); } }), transparent: true, side: T3.DoubleSide, depthWrite: false }), set, { rough: .2 })); { const m = X.drat('stairs').map; m.repeat.set(3, 7); }
  const S = {}; X.sklo = set => S[set] || (S[set] = K.patch(new T3.MeshLambertMaterial({ color: 0xa8bcc4, transparent: true, opacity: .1, side: T3.DoubleSide, depthWrite: false }), set, { rough: .06 }));
}
window.Dum = Object.assign(X, { stavba, slep, hromada, plocha, tah, kruh, oval, papir, text, cz, kridlo, zaruben, dvere, tr, C: { DADO, LINKA, KREM, SOKL, ZAR, STROP, KOV }, init(k) { K = k; W = k.W; T3 = k.T3; H = k.H; latky(); X.cekani = Promise.all([Items.loadMore(), Items.loadByt()]).then(() => { X.nacteno = true; }); } });
})();
