/* Světlo v místnostech. Denní světlo přichází jen okny, odráží se od stěn a podlahy a do koutů ho dojde málo. Stejně tak odrazy lamp a svíček.
   Odrazy jsou předem spočítané (tools/svetlo.cjs) v mřížce bodů, tady se jen namíchají podle denní doby a toho, co zrovna svítí.
   Najednou jich platí několik vedle sebe: schodiště, vlastní byt a cizí byt, nebo schodiště a přízemí. Schodiště je spočítané jednou a opakuje se po patrech. */
(function () {
'use strict';
const T3 = THREE, MAX = 14, N = [10, 5, 10], X = {}, V3 = () => new T3.Vector3(), PATRO = 2.8, U = X.U = { uGT: { value: null }, uGB: { value: Array.from({ length: MAX * 2 }, V3) }, uGN: { value: 0 }, uGS: { value: new T3.Vector2(0, 0) }, uGI: { value: 0 } }, PL = {};
const fl = v => v.toFixed(1), S = [6 * N[0], N[1], N[2] * MAX];
X.head = `uniform highp sampler3D uGT; uniform vec3 uGB[${MAX * 2}]; uniform float uGN; uniform vec2 uGS; uniform float uGI;
/* světelná kostka v místě p pro plochu natočenou směrem n; k = 0 mimo spočítané místnosti. uGS: kolik prvních místností se opakuje po patrech a do jaké výšky */
vec3 giAt(vec3 n, vec3 p, out float k) { p += n * .16; vec3 q = p; if (uGS.x > .5 && abs(p.x) < 3.1 && p.z < 1.48 && p.y > -.1 && p.y < uGS.y) q.y = mod(p.y, ${PATRO}); float best = 1e9; vec3 a = vec3(0.), b = vec3(1.), c = p; float r = 0.;
  for (int i = 0; i < ${MAX}; i++) { if (float(i) >= uGN) break; vec3 u = uGB[i * 2], v = uGB[i * 2 + 1], w = float(i) < uGS.x ? q : p, d = max(max(u - w, w - v), 0.); float e = dot(d, d); if (e < best) { best = e; a = u; b = v; c = w; r = float(i); } }
  k = step(best, .3); if (k < .5) return vec3(0.); vec3 t = clamp((c - a - .1) / (b - a - .2), 0., 1.) * vec3(${N.map(v => fl(v - 1)).join(',')}) + .5, s = 1. / vec3(${S.map(fl).join(',')}), w = n * n; t.z += r * ${fl(N[2])};
  return w.x * textureLod(uGT, vec3(t.x + (n.x > 0. ? 0. : ${fl(N[0])}), t.yz) * s, 0.).rgb + w.y * textureLod(uGT, vec3(t.x + (n.y > 0. ? 2. : 3.) * ${fl(N[0])}, t.yz) * s, 0.).rgb + w.z * textureLod(uGT, vec3(t.x + (n.z > 0. ? 4. : 5.) * ${fl(N[0])}, t.yz) * s, 0.).rgb; }
`;
/* podle obýváku se srovná jas denního světla všude, chodba bez oken pak zůstane tmavá */
const REF = {}; const [nx, ny, nz] = N, ONE = nx * ny * nz;
function load(id) {
  const D = window.SVETLO_DATA && SVETLO_DATA[id]; if (!D) return null; if (id !== 'byt') get('byt'); const nr = D.rooms.length, n = ONE * nr * 6, L = { id, nr, src: {}, box: D.rooms };
  for (const k in D.src) { const s = D.src[k], b = BAJTY(s.d), f = new Float32Array(n * 3), day = k === 'obloha' || k === 'slunce'; for (let i = 0; i < b.length; i++) { const v = b[i] / 255; f[i] = v * v * s.m; }
    if (day) { if (id === 'byt') { let m = 0; for (let i = 0; i < ONE * 18; i++) m += f[i] / ONE / 18; REF[k] = m; } /* oko si na místnost zvykne: rozdíly mezi oknem a koutem zůstanou, jen jsou mírnější než ve skutečnosti */ const m = REF[k] || 1; for (let i = 0; i < f.length; i++) f[i] = Math.pow(f[i] / m, .62); } L.src[k] = f; } return L;
}
const get = id => PL[id] === undefined ? PL[id] = load(id) : PL[id];
const buf = new Uint16Array(S[0] * S[1] * S[2] * 4), tex = U.uGT.value = new T3.Data3DTexture(buf, S[0], S[1], S[2]); tex.format = T3.RGBAFormat; tex.type = T3.HalfFloatType; tex.minFilter = tex.magFilter = T3.LinearFilter; tex.unpackAlignment = 1; tex.needsUpdate = true;
const H = T3.DataUtils.toHalfFloat, KEY = [];
/* zapíše jednu sadu místností od pořadí o; mir = zrcadlený byt na druhé straně chodby */
function zapis(L, o, W, base, mir) {
  const Z = Object.keys(L.src).filter(k => W[k] && W[k][0] + W[k][1] + W[k][2] > .0005).map(k => [L.src[k], W[k]]), F = mir ? [1, 0, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5];
  for (let r = 0; r < L.nr; r++) for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const e = (r * ONE + k * ny * nx + j * nx + (mir ? nx - 1 - i : i)) * 18; for (let m = 0; m < 6; m++) { let c0 = base[0], c1 = base[1], c2 = base[2]; const q = e + F[m] * 3; for (const [f, w] of Z) { c0 += f[q] * w[0]; c1 += f[q + 1] * w[1]; c2 += f[q + 2] * w[2]; } const t = (((o + r) * nz + k) * ny * S[0] + j * S[0] + m * nx + i) * 4; buf[t] = H(Math.min(c0, 60)); buf[t + 1] = H(Math.min(c1, 60)); buf[t + 2] = H(Math.min(c2, 60)); buf[t + 3] = 15360; } }
}
/* sady = [{ id, at: [x, y, z], W: barvy zdrojů { obloha: [r, g, b], ... }, base: nejmenší světlo, aby šlo vůbec něco poznat, mir, do: výška, do které se opakuje po patrech }] */
X.sada = sady => {
  let o = 0, zm = false, op = 0, vr = 0; sady = sady.filter(s => s && get(s.id)); X.at = sady.map(s => s.id).join(); if (!sady.length) { U.uGI.value = 0; return; }
  sady.forEach((s, i) => { const L = get(s.id); if (o + L.nr > MAX) return; const key = s.id + o + (s.mir ? 'z' : '') + Object.keys(L.src).map(k => (s.W[k] || [0, 0, 0]).map(v => Math.round(v * 250)).join()).join('|') + s.base.map(v => Math.round(v * 1000)).join(); if (key !== KEY[i]) { KEY[i] = key; for (let j = i + 1; j < KEY.length; j++) if (j >= sady.length) KEY[j] = ''; zapis(L, o, s.W, s.base, s.mir); zm = true; }
    const a = s.at; L.box.forEach((q, r) => { const x0 = s.mir ? -q[3] : q[0], x1 = s.mir ? -q[0] : q[3]; U.uGB.value[(o + r) * 2].set(x0 + a[0], q[1] + a[1], q[2] + a[2]); U.uGB.value[(o + r) * 2 + 1].set(x1 + a[0], q[4] + a[1], q[5] + a[2]); }); if (s.do) { op = o + L.nr; vr = s.do; } o += L.nr; });
  if (zm) tex.needsUpdate = true; U.uGN.value = o; U.uGS.value.set(op, vr); U.uGI.value = 1;
};
X.set = (id, at, W, base) => X.sada(id ? [{ id, at, W, base }] : []); X.ma = id => !!get(id);
window.Svetlo = X;
})();
