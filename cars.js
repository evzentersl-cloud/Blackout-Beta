/* Auta: skutečné modely z cars3d.js (Octavia první a druhé generace, Fabia druhé generace), bez loga výrobce. */
(function () {
'use strict';
let K, T3, BUF = null; const D = window.CARS3D, PI = Math.PI, M = {}, X = { wait: [], ready: false, keep: { value: 1 } }, geos = {};
const arr = (i, T) => { const [o, n] = D.A[i]; return new T(BUF, o, n / T.BYTES_PER_ELEMENT); };
X.load = (async () => { BUF = await BIN(D.Z); for (let i = 0, t = performance.now(); i < X.wait.length; i++) { X.wait[i](); if (performance.now() - t > 14) { await new Promise(r => setTimeout(r, 0)); t = performance.now(); } } X.ready = true; X.wait = []; })();
/* geometrie jedné třídy materiálu */
function geo(e) {
  const k = e.join(); if (geos[k]) return geos[k]; const g = new T3.BufferGeometry(), n = e[0], P = arr(e[1], Int16Array), p = new Float32Array(n * 3); for (let i = 0; i < p.length; i++) p[i] = P[i] / 10000; g.setAttribute('position', new T3.BufferAttribute(p, 3)); { const N = arr(e[2], Int8Array), q = new Float32Array(n * 3); for (let i = 0; i < n; i++) { q[i * 3] = N[i * 4] / 127; q[i * 3 + 1] = N[i * 4 + 1] / 127; q[i * 3 + 2] = N[i * 4 + 2] / 127; } g.setAttribute('normal', new T3.BufferAttribute(q, 3)); }
  if (e[3] >= 0) { const len = D.A[e[3]][1] / n; if (len === 3) { const C = arr(e[3], Uint8Array), c = new Float32Array(n * 3); for (let i = 0; i < c.length; i++) c[i] = Math.pow(C[i] / 255, 2.2); g.setAttribute('color', new T3.BufferAttribute(c, 3)); } else { const U = arr(e[3], Int16Array), u = new Float32Array(n * 2); for (let i = 0; i < u.length; i++) u[i] = U[i] / 8192; g.setAttribute('uv', new T3.BufferAttribute(u, 2)); } }
  const I = D.A[e[4]][1]; g.setIndex(new T3.BufferAttribute(n > 65535 ? arr(e[4], Uint32Array) : arr(e[4], Uint16Array), 1)); void I; g.computeBoundingSphere(); g.computeBoundingBox(); return geos[k] = g;
}
const paint = (color, dirt) => { const k = 'p' + color + dirt; return M[k] || (M[k] = K.patch(new T3.MeshPhysicalMaterial({ color: K.lin(color), metalness: .45, roughness: .42, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1.15 }), 'out', { fx: 'car', dirt: dirt === undefined ? 1 : dirt, keep: dirt === .7 ? X.keep : null })); };
const texs = {}; function tex(k) { if (!texs[k]) { texs[k] = K.photo(D.T[k], true); } return texs[k]; }
/* cls = třída materiálu z tools/cars.py; ins = díly interiéru bez špíny */
X.mat = (cls, color, dirt) => {
  if (cls === 'paint') return paint(color, dirt); const k = cls + (dirt || 0); if (M[k]) return M[k]; const S = o => new T3.MeshStandardMaterial(o), car = { fx: 'car', dirt: .6 }; let m;
  if (cls === 'trim') m = K.patch(S({ vertexColors: true, roughness: .72 }), 'out', car); else if (cls === 'gloss') m = K.patch(S({ vertexColors: true, roughness: .16 }), 'out', car); else if (cls === 'metal') m = K.patch(S({ vertexColors: true, roughness: .24, metalness: .95 }), 'out', { fx: 'car', dirt: .45 }); else if (cls === 'mirr') m = K.patch(S({ color: 0xb9c0c4, roughness: .05, metalness: 1 }), 'out');
  else if (cls === 'glass') m = K.patch(S({ color: 0x0b1113, roughness: .04, transparent: true, opacity: .5, depthWrite: false, side: T3.DoubleSide, envMapIntensity: 1.2 }), 'out', { fx: 'car', dirt: .1 }); else if (cls === 'glass2') m = K.patch(S({ color: 0x070b0c, roughness: .05, envMapIntensity: 1.1 }), 'out', { fx: 'car', dirt: .15 });
  else if (cls === 'lampc') m = K.patch(S({ color: 0xc9d2d6, roughness: .05, transparent: true, opacity: .28, depthWrite: false, envMapIntensity: 1.5 }), 'out', { fx: 'car', dirt: .3 }); else if (cls === 'lampr') m = K.patch(S({ vertexColors: true, roughness: .12, envMapIntensity: 1.1 }), 'out', { fx: 'car', dirt: .3 });
  else { const t = cls.slice(4), g = t === 'e1g'; m = K.patch(S({ map: tex(g ? 'e1' : t), roughness: g ? .08 : t[0] === 'e' ? .5 : t === 'i3' ? .25 : t === 'i8' ? .3 : .72, metalness: t === 'e2' ? .35 : 0, transparent: false }), 'out', t[0] === 'e' ? { fx: 'car', dirt: .4 } : {}); }
  return M[k] = m;
};
/* jeden kus auta s vlastnostmi podle třídy materiálu */
const piece = X.mesh = (c, g, color, dirt) => { const m = new T3.Mesh(g, X.mat(c, color, dirt)); m.cls = c; m.castShadow = !/^glass$|lampc/.test(c); m.receiveShadow = !/glass|lamp/.test(c); m.matrixAutoUpdate = false; if (/^glass$|lampc/.test(c)) m.renderOrder = 2; return m; };
X.part = (set, color, dirt) => { const g = new T3.Group(); for (const c in set) g.add(piece(c, geo(set[c]), color, dirt)); return g; };
/* slepí díly stejného materiálu do jednoho */
X.join = L => {
  if (L.length === 1) return L[0]; const g = new T3.BufferGeometry(); let n = 0, ni = 0; for (const q of L) { n += q.attributes.position.count; ni += q.index.count; }
  for (const k in L[0].attributes) { const w = L[0].attributes[k].itemSize, a = new Float32Array(n * w); let o = 0; for (const q of L) { const b = q.attributes[k]; if (b) a.set(b.array, o); o += q.attributes.position.count * w; } g.setAttribute(k, new T3.BufferAttribute(a, w)); }
  const I = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let o = 0, b = 0; for (const q of L) { const A = q.index.array; for (let i = 0; i < A.length; i++) I[o++] = A[i] + b; b += q.attributes.position.count; } g.setIndex(new T3.BufferAttribute(I, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
};
X.then = f => X.ready ? f() : X.wait.push(f);
/* značky: vymyšlené, stejná grafika jako české */
let pn = 0; const PL = {};
function plate(txt) { return PL[txt] || (PL[txt] = (() => { const t = K.canvasTex(512, 112, g => { g.fillStyle = '#ecece4'; g.fillRect(0, 0, 512, 112); g.strokeStyle = '#26282a'; g.lineWidth = 5; g.strokeRect(5, 5, 502, 102); g.fillStyle = '#1f4fa0'; g.fillRect(8, 8, 42, 96); g.fillStyle = '#f3d23c'; for (let i = 0; i < 12; i++) g.fillRect(27 + Math.cos(i * .5236) * 12, 34 + Math.sin(i * .5236) * 12, 4, 4); g.fillStyle = '#fff'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.fillText('CZ', 29, 92); g.fillStyle = '#1b1d1f'; g.font = 'bold 86px "DejaVu Sans Condensed","Arial Narrow",sans-serif'; g.fillText(txt, 284, 88, 430); }); t.magFilter = T3.LinearFilter; return K.patch(new T3.MeshStandardMaterial({ map: t, roughness: .45 }), 'out', { fx: 'car', dirt: .5 }); })()); }
/* umístění značek [přední y, z, sklon, zadní y, z, sklon] */
const PLT = { octavia2: [.36, -2.29, 0, .80, 2.235, 0], octavia1: [.42, -2.27, 0, .80, 2.19, 0], fabia2: [.505, -2.16, 0, .845, 2.10, 0] }; X.PLT = PLT;
/* auto v dálce a jeho stín: všechny díly slepené do jednoho tvaru, barvy jsou ve vrcholech */
const FC = { glass: [.012, .016, .018], glass2: [.01, .013, .014], lampc: [.55, .6, .62] }, fars = {}; let farM = null;
function far(kind, color) {
  const key = kind + color; if (fars[key]) return fars[key]; const A = window.AUTA && AUTA[kind]; if (A) { /* hotový tvar z tools/auta_dal.js: čtvrté číslo barvy říká, že je to lak */
    const u = BAJTY(A.p), Q = new Int16Array(u.buffer, u.byteOffset, A.n * 3), S = BAJTY(A.o), B = BAJTY(A.c), J = BAJTY(A.i), lk = K.lin(color), p = new Float32Array(A.n * 3), m = new Float32Array(A.n * 3), b = new Float32Array(A.n * 3); for (let i = 0; i < A.n; i++) for (let j = 0; j < 3; j++) { p[i * 3 + j] = Q[i * 3 + j] / 10000; b[i * 3 + j] = B[i * 4 + 3] ? [lk.r, lk.g, lk.b][j] : Math.pow(B[i * 4 + j] / 255, 2.2); }
    const T = new Int8Array(S.buffer, S.byteOffset, A.n * 4); for (let i = 0; i < A.n; i++) for (let j = 0; j < 3; j++) m[i * 3 + j] = T[i * 4 + j] / 127; const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(p, 3)); g.setAttribute('normal', new T3.BufferAttribute(m, 3)); g.setAttribute('color', new T3.BufferAttribute(b, 3)); g.setIndex(new T3.BufferAttribute(new Uint16Array(J.buffer, J.byteOffset, J.length / 2), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return fars[key] = g; }
  const c = D.C[kind], P = [], N = [], C = [], I = [], pc = K.lin(color), M4 = new T3.Matrix4(), v = new T3.Vector3(), one = new T3.Vector3(1, 1, 1);
  const add = (set, m) => { for (const cls in set) { const full = geo(set[cls]), g = Lod.low(full), p = g.attributes.position, n = g.attributes.normal, q = g.attributes.color, ix = g.index, map = new Map(); for (let i = 0; i < ix.count; i++) { const a = ix.getX(i); let b = map.get(a); if (b === undefined) { b = P.length / 3; map.set(a, b); v.fromBufferAttribute(p, a).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, a).transformDirection(m); N.push(v.x, v.y, v.z); if (cls === 'paint') C.push(pc.r, pc.g, pc.b); else if (q) C.push(q.getX(a), q.getY(a), q.getZ(a)); else C.push(...(FC[cls] || [.035, .035, .037])); } I.push(b); } } };
  add(c.lo, M4.identity()); for (const a of c.ax) for (const s of [-1, 1]) add(c.wl, M4.compose(new T3.Vector3(a[0] * s, a[1], a[2]), new T3.Quaternion().setFromAxisAngle(new T3.Vector3(0, 1, 0), s < 0 ? PI : 0), one));
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeBoundingSphere(); g.computeBoundingBox(); return fars[key] = g;
}
const dalM = () => farM = farM || K.patch(new T3.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .2 }), 'out', { fx: 'car', dirt: .8 });
/* celé auto jako jeden jednoduchý tvar */ X.dal = (kind, color) => new T3.Mesh(far(kind, color), dalM()); X.dalG = far;
/* roll = kola se točí zvlášť */
function make(kind, color, roll) {
  const c = D.C[kind], g = new T3.Group(); g.wheels = []; g.kind = kind; g.len = c.L; g.wid = c.W; const L = new T3.LOD(); g.add(L); const no = pn++, txt = (no * 37 % 9 + 1) + 'ABEPSTU'[no * 5 % 7] + (no * 7 % 10) + ' ' + String(1200 + no * 1373 % 8700).padStart(4, '0');
  const hubs = lv => { const h = []; c.ax.forEach((a, i) => { for (const s of [-1, 1]) { const w = new T3.Group(); w.position.set(a[0] * s, a[1], a[2]); if (s < 0) w.rotation.y = PI; const r = new T3.Group(); r.sg = s; r.rotation.x = i * 1.7 + s; w.add(r); lv.add(w); h.push(r); g.wheels.push(r); } }); return h; };
  const hi = new T3.Group(), lo = new T3.Group(), fr = new T3.Group(), hh = hubs(hi), hl = hubs(lo); L.addLevel(hi, 0); L.addLevel(lo, 10); L.addLevel(fr, 22); void roll;
  X.then(() => { hi.add(X.part(c.hi, color)); lo.add(X.part(c.lo, color)); hh.forEach(r => r.add(X.part(c.w, color))); hl.forEach(r => r.add(X.part(c.wl, color)));
    const q = PLT[kind]; if (q) { const G2 = new T3.BoxGeometry(.52, .11, .012), f = new T3.Mesh(G2, plate(txt)), r = new T3.Mesh(G2, plate(txt)); f.position.set(0, q[0], q[1]); f.rotation.set(q[2], PI, 0, 'YXZ'); r.position.set(0, q[3], q[4]); r.rotation.x = q[5]; hi.add(f, r); }
    /* zblízka vrhá stín skutečná karoserie, zdálky jediný slepený tvar */ hi.traverse(m => { m.userData.sLv = 1; }); lo.traverse(m => { m.castShadow = false; }); const fm = new T3.Mesh(far(kind, color), dalM()); fm.castShadow = fm.receiveShadow = true; fm.userData.sBy = hi; fr.add(fm); Lod.proxy.push({ m: fr }); });
  return g;
}
const FLEET = [['octavia2', '#8d9499'], ['fabia2', '#1f4a8c'], ['octavia1', '#14294a'], ['fabia2', '#b8bfc2'], ['octavia2', '#17382a'], ['fabia2', '#e4e4de'], ['fabia2', '#8e1218'], ['octavia1', '#7d8489'], ['octavia2', '#dfe2e0'], ['fabia2', '#2f6b4c'], ['octavia1', '#7a1016']];
/* světla aut v provozu: záře sedí přímo v lampě a sílí podle toho, jestli jede proti tobě; v noci leží před autem skvrna světla na silnici */
const LP = { fabia2: [.58, .69, -1.81, .64, .88, 1.8], octavia1: [.59, .63, -2.1, .62, .83, 2.09], octavia2: [.6, .66, -2.09, .59, .86, 2.1] }; let LT = null;
function lights(c) {
  const gr = (st, w, h) => { const t = K.canvasTex(w || 128, h || 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [a, s] of st) q.addColorStop(a, s); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }); t.magFilter = T3.LinearFilter; return t; };
  LT = LT || { w: gr([[0, 'rgba(255,255,255,1)'], [.07, 'rgba(255,252,240,.9)'], [.16, 'rgba(255,244,218,.34)'], [.4, 'rgba(255,238,205,.09)'], [.75, 'rgba(255,235,200,.015)'], [1, 'rgba(255,235,200,0)']]), r: gr([[0, 'rgba(255,190,170,.95)'], [.12, 'rgba(255,90,60,.6)'], [.35, 'rgba(255,50,30,.14)'], [1, 'rgba(255,40,20,0)']]),
    p: (() => { const t = K.canvasTex(96, 192, g => { const im = g.createImageData(96, 192), e = (x, s) => Math.exp(-x * x / (2 * s * s)); for (let j = 0; j < 192; j++) for (let i = 0; i < 96; i++) { const u = (i - 47.5) / 48, v = 1 - j / 191, w = .14 + v * .3; let a = 0; for (const o of [-.16, .16]) a += e(u - o * (1 + v), w) * (e(v - .2, .13) * .75 + e(v - .42, .22) * .4); a *= Math.min(1, v * 9) * Math.min(1, (1 - v) * 3) * Math.max(0, 1 - Math.pow(Math.abs(u), 5)); const k = (j * 96 + i) * 4; im.data[k] = 255; im.data[k + 1] = 240; im.data[k + 2] = 212; im.data[k + 3] = 255 * Math.min(1, a); } g.putImageData(im, 0, 0); }); t.magFilter = T3.LinearFilter; return t; })() };
  const q = LP[c.kind] || [.6, .67, -c.len / 2 + .08, .62, .8, c.len / 2 - .08], mt = (map, color) => ({ map, color, transparent: true, opacity: 0, blending: T3.AdditiveBlending, depthWrite: false, fog: false }), sp = (t, col, x, y, z) => { const o = new T3.Sprite(new T3.SpriteMaterial(mt(t, col))); o.visible = false; o.at = [x, y, z]; o.renderOrder = 4; c.add(o); return o; };
  c.lf = [-1, 1].map(s => sp(LT.w, 0xffffff, s * q[0], q[1], q[2])); c.lr = [-1, 1].map(s => sp(LT.r, 0xff3a22, s * q[3], q[4], q[5])); const m = c.pool = new T3.Mesh(new T3.PlaneGeometry(9, 19), new T3.MeshBasicMaterial(Object.assign(mt(LT.p, 0xffffff), { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }))); m.rotation.x = -PI / 2; m.position.set(0, .02, q[2] - 9.4); m.visible = false; c.add(m); return c;
}
function shine(c, n, cam) {
  if (!c.lf) return; const dx = cam.x - c.position.x, dz = cam.z - c.position.z, d = Math.hypot(dx, dz) || 1, a = c.rotation.y, co = Math.cos(a), si = Math.sin(a), lx = (dx * co - dz * si) / d, lz = (dx * si + dz * co) / d, ss = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, f = ss((-lz - .08) / .75), r = ss((lz - .05) / .6), far = 1 + Math.min(3, d / 60);
  for (const [L, k, s0, s1, o0, o1] of [[c.lf, f, .42, 1.25, .5, 1], [c.lr, r, .26, .62, .3, .85]]) for (const o of L) { const v = k * (o0 + (o1 - o0) * n); o.visible = v > .02; if (!o.visible) continue; o.material.opacity = v; o.scale.setScalar((s0 + (s1 - s0) * n) * (.6 + .4 * k) * far); const ex = lx * d - o.at[0], ey = cam.y - c.position.y - o.at[1], ez = lz * d - o.at[2], el = Math.hypot(ex, ey, ez) || 1, e = Math.min(.3, el * .1) / el; o.position.set(o.at[0] + ex * e, o.at[1] + ey * e, o.at[2] + ez * e); }
  c.pool.visible = n > .1 && d < 170; if (c.pool.visible) c.pool.material.opacity = .62 * n;
}
window.Cars = Object.assign(X, { lights, shine, init(k) { K = k; T3 = K.T3; }, make, geo, fleet: (i, roll) => { const f = FLEET[i % FLEET.length]; return make(f[0], f[1], roll); }, data: D });
})();
