/* Sníh, který drží tvar: koleje, stopa podvozku v závěji, vykopaná díra, hromádky od lopaty a šlápoty.
   Povrch je rozdělený na čtverečky po 12,5 cm. Kreslí se jen změněné kousky v okně kolem hráče a na jejich místě se v terénu udělá výřez. */
(function () {
'use strict';
const T3 = THREE, N = 160, C = .125, HF = N / 2, MAX = 60000, X = {}; let K, mesh, geo, pos, nor, col, uv, idx, tex, S0 = null, dirty = false, wait = 0, ci = 1e6, cj = 1e6, ring = 0, lx = 0, lz = 0, ly = 0, lyaw = 9, seen = new Set(), clrN = '';
const M = new Map(), KY = new Int32Array(MAX).fill(-1), BA = new Float32Array(MAX), HH = new Float32Array(MAX), TI = new Uint8Array(MAX), win = new Int32Array(N * N).fill(-1), F = new Uint8Array(N * N), Y = new Float32Array(N * N), VI = new Int32Array(N * N), MSK = new Uint8Array(N * N);
const key = (i, j) => (i + 8192) << 15 | j + 8192, md = v => (v % N + N) % N, at = (i, j) => md(i) + md(j) * N, hs = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }, sst = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
/* výřez v terénu: uPit = střed okna, půlka jeho strany a převod na obrázek výřezu */
X.U = { uPit: { value: new T3.Vector4(1e6, 1e6, 0, 1 / (N * C)) }, uPitT: { value: null } };
X.head = 'uniform vec4 uPit;uniform sampler2D uPitT;\n'; X.test = 'max(abs(PW.x - uPit.x), abs(PW.z - uPit.y)) < uPit.z && texture2D(uPitT, (PW.xz + ' + (C / 2) + ') * uPit.w).r > .5';
/* barva podle toho, co se tam stalo: 0 nic, 1 kolo, 2 lopata, 3 posyp, 4 bota, 5 podvozek, 6 hromádka */
const TONE = [[1, 1, 1], [.84, .87, .93], [.8, .795, .79], [.4, .345, .28], [.9, .92, .96], [.92, .94, .98], [1.02, 1.02, 1.02]];
X.build = kit => {
  K = kit; const a = K.mat('snow', 'out'), n = N * N; geo = new T3.BufferGeometry(); pos = new Float32Array(n * 3); nor = new Float32Array(n * 3); col = new Float32Array(n * 3); uv = new Float32Array(n * 2); idx = new Uint16Array(n * 6);
  for (const [k, q, s] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2]]) geo.setAttribute(k, new T3.BufferAttribute(q, s).setUsage(T3.DynamicDrawUsage)); geo.setIndex(new T3.BufferAttribute(idx, 1).setUsage(T3.DynamicDrawUsage)); geo.setDrawRange(0, 0);
  const m = Gfx.mat(new T3.MeshLambertMaterial({ map: a.map, normalMap: a.normalMap, normalScale: a.normalScale.clone(), vertexColors: true }), 'out', { rough: 1, env: .4 }); mesh = X.m = new T3.Mesh(geo, m); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.visible = false; mesh.userData.zem = 1; K.W.scene.add(mesh);
  tex = new T3.DataTexture(MSK, N, N, T3.RedFormat, T3.UnsignedByteType); tex.wrapS = tex.wrapT = T3.RepeatWrapping; tex.magFilter = tex.minFilter = T3.LinearFilter; tex.generateMipmaps = false; tex.unpackAlignment = 1; tex.needsUpdate = true; X.U.uPitT.value = tex;
};
const inWin = (i, j) => i >= ci - HF && i < ci + HF && j >= cj - HF && j < cj + HF;
function cell(i, j) {
  const k = key(i, j); let s = M.get(k); if (s !== undefined) return s; s = ring++ % MAX; if (KY[s] >= 0) { const o = KY[s], a = (o >> 15) - 8192, b = (o & 32767) - 8192; M.delete(o); if (inWin(a, b)) win[at(a, b)] = -1; }
  KY[s] = k; BA[s] = HH[s] = Mapa.vis(i * C, j * C); TI[s] = 0; M.set(k, s); if (inWin(i, j)) win[at(i, j)] = s; return s;
}
/* okno jede s hráčem: nové řádky a sloupce se doplní z paměti */
function move(a, b) {
  if (a === ci && b === cj) return; const all = Math.abs(a - ci) >= N || Math.abs(b - cj) >= N, oi = ci, oj = cj; ci = a; cj = b; const put = (i, j) => { const s = M.get(key(i, j)); win[at(i, j)] = s === undefined ? -1 : s; };
  if (all) { for (let j = b - HF; j < b + HF; j++) for (let i = a - HF; i < a + HF; i++) put(i, j); }
  else { const I = a > oi ? [oi + HF, a + HF] : [a - HF, oi - HF], J = b > oj ? [oj + HF, b + HF] : [b - HF, oj - HF]; for (let i = I[0]; i < I[1]; i++) for (let j = b - HF; j < b + HF; j++) put(i, j); for (let j = J[0]; j < J[1]; j++) for (let i = a - HF; i < a + HF; i++) put(i, j); } dirty = true;
}
const press = (i, j, y, t) => { const s = cell(i, j); if (HH[s] > y + .002) { HH[s] = y; TI[s] = t; dirty = true; } else if (t === 3 || t === 1 && TI[s] === 5) { if (TI[s] !== t && HH[s] < BA[s] - .01) { TI[s] = t; dirty = true; } } };
/* kolo: pás od minulé polohy k nové */
function wheel(a, b, w) {
  const dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz, i0 = Math.floor((Math.min(a.x, b.x) - w) / C), i1 = Math.ceil((Math.max(a.x, b.x) + w) / C), j0 = Math.floor((Math.min(a.z, b.z) - w) / C), j1 = Math.ceil((Math.max(a.z, b.z) + w) / C); if (i1 - i0 > 40 || j1 - j0 > 40) return;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = i * C - a.x, z = j * C - a.z, t = l ? Math.max(0, Math.min(1, (x * dx + z * dz) / l)) : 0; if (Math.hypot(x - dx * t, z - dz * t) < w) press(i, j, a.y + (b.y - a.y) * t + .006 * hs(i, j), 1); }
}
/* podvozek: co je výš než břicho auta, to auto stlačí nebo odhrne */
function body(v) {
  const s = Math.sin(v.yaw), c = Math.cos(v.yaw), hw = v.sp.hw + .03, hl = v.sp.hl + .04, ex = Math.abs(c) * hw + Math.abs(s) * hl, ez = Math.abs(s) * hw + Math.abs(c) * hl, sp = Math.sin(v.pt), sr = Math.sin(v.rl);
  for (let j = Math.ceil((v.z - ez) / C); j <= (v.z + ez) / C; j++) for (let i = Math.ceil((v.x - ex) / C); i <= (v.x + ex) / C; i++) { const dx = i * C - v.x, dz = j * C - v.z, a = dx * c - dz * s, b = dx * s + dz * c; if (Math.abs(a) > hw || Math.abs(b) > hl) continue; const e = Math.abs(b) / hl; press(i, j, v.y + .15 + .1 * e * e * e * e - sp * b - sr * a, 5); }
}
/* vykopaná díra až na tvrdou zem, okraj je šikmý */
X.dig = (x, z, r, t) => { const y0 = Mapa.h(x, z) - .035, d0 = Mapa.surface(x, z).dp; if (!d0) return; for (let j = Math.ceil((z - r) / C); j <= (z + r) / C; j++) for (let i = Math.ceil((x - r) / C); i <= (x + r) / C; i++) { const d = Math.hypot(i * C - x, j * C - z) / r; if (d > 1) continue; const s = cell(i, j), y = y0 - .2 * d0 + .03 * hs(i, j) - .01, k = sst(.62, 1, d + (hs(j, i) - .5) * .12); press(i, j, y + (BA[s] - y) * k, t || 2); } };
/* hromádka odhozeného sněhu */
X.pile = (x, z, r, a) => { for (let j = Math.ceil((z - r) / C); j <= (z + r) / C; j++) for (let i = Math.ceil((x - r) / C); i <= (x + r) / C; i++) { const d = Math.hypot(i * C - x, j * C - z) / r; if (d > 1) continue; const s = cell(i, j); if (HH[s] > BA[s] + .5) continue; HH[s] += a * (1 - d * d) * (.55 + .9 * hs(i * 3, j)); TI[s] = 6; dirty = true; } };
/* bota: hluboký sníh drží celou nohu */
X.step = (x, z, yaw, side) => { if (!mesh) return; const q = Mapa.surface(x, z); if (!q.dp) return; const s = Math.sin(yaw), c = Math.cos(yaw), X0 = x + c * side * .13, Z0 = z - s * side * .13, y = Mapa.h(X0, Z0) - .035 - Math.min(.19, .04 + .15 * q.dp); for (let j = Math.floor((Z0 - .3) / C); j <= (Z0 + .3) / C; j++) for (let i = Math.floor((X0 - .3) / C); i <= (X0 + .3) / C; i++) { const dx = i * C - X0, dz = j * C - Z0, a = dx * c - dz * s, b = dx * s + dz * c, d = Math.hypot(a / .13, b / .22); if (d < 1) { const k = cell(i, j); if (HH[k] > BA[k] - .06) press(i, j, y + (BA[k] - y) * d * d * .5, 4); } } };
/* odházená a posypaná místa si pamatuje uložená hra */
function saved(S) { const k = S.clr.length + '/' + (Drive.clrV || 0); if (k === clrN) return; clrN = k; for (const q of S.clr) { if (seen.has(q) || Math.abs(q[0] / C - ci) > HF || Math.abs(q[1] / C - cj) > HF) { if (!seen.has(q)) clrN = ''; continue; } seen.add(q); X.dig(q[0], q[1], q[2], q[3] === 2 ? 3 : 2); } }

/* lůžko pro kobereček: rýha vyhrabaná až na tvrdou zem */
X.bed = (x, z, yaw, l, w) => { const s = Math.sin(yaw), c = Math.cos(yaw), y = Mapa.h(x, z) - .035 - .2 * (Mapa.surface(x, z).dp || 0); for (let j = Math.floor((z - .8) / C); j <= (z + .8) / C; j++) for (let i = Math.floor((x - .8) / C); i <= (x + .8) / C; i++) { const dx = i * C - x, dz = j * C - z, a = dx * c - dz * s, b = dx * s + dz * c; if (Math.abs(a) < w && Math.abs(b) < l) press(i, j, y, 2); } };
/* výška povrchu v místě i s tím, co je vykopané */
X.level = (x, z) => { const s = M.get(key(Math.round(x / C), Math.round(z / C))); return s === undefined ? Mapa.vis(x, z) : HH[s]; };
X.exhaust = S => { const v = Drive.veh(S), f = Drive.fwd(v.yaw), g = Drive.rgt(v.yaw); for (const e of [.1, .55]) Drive.clear(S, v.x - f[0] * (v.sp.hl + e) + g[0] * .4, v.z - f[1] * (v.sp.hl + e) + g[1] * .4, .6, 1); };
const NB = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]], L1 = [], L2 = [], L3 = [];
function rebuild() {
  L1.length = L2.length = L3.length = 0; F.fill(0); MSK.fill(0); let any = 0;
  for (let j = cj - HF + 3; j < cj + HF - 3; j++) { const r = md(j) * N; for (let i = ci - HF + 3; i < ci + HF - 3; i++) { const w = md(i) + r, s = win[w]; if (s >= 0 && Math.abs(HH[s] - BA[s]) > .004) { F[w] = 1; Y[w] = HH[s]; L1.push(i, j, w, s); any = 1; } } }
  mesh.visible = !!any; X.U.uPit.value.z = any ? (HF - 3) * C : 0; if (!any) return;
  /* kolem snížených míst se sníh vyhrne do nízkého lemu, tím se výřez v terénu schová */
  for (let q = 0; q < L1.length; q += 4) { const low = HH[L1[q + 3]] < BA[L1[q + 3]]; for (const [a, b] of NB) { const i = L1[q] + a, j = L1[q + 1] + b, w = at(i, j); if (F[w] === 0 || F[w] === 2 && low) { if (!F[w]) { L2.push(i, j, w, cell(i, j)); F[w] = 2; Y[w] = 0; } if (low) Y[w] = 1; } } }
  for (let q = 0; q < L2.length; q += 4) { const w = L2[q + 2], s = L2[q + 3]; Y[w] = BA[s] + (Y[w] ? .018 + .03 * hs(L2[q], L2[q + 1]) : .002); for (const [a, b] of NB) { const i = L2[q] + a, j = L2[q + 1] + b, e = at(i, j); if (!F[e]) { const c = cell(i, j); F[e] = 3; Y[e] = BA[c] - .014; L3.push(i, j, e, c); } } }
  let n = 0; const all = [L1, L2, L3];
  for (const L of all) for (let q = 0; q < L.length; q += 4) {
    const i = L[q], j = L[q + 1], w = L[q + 2], s = L[q + 3], y = Y[w], a = at(i - 1, j), b = at(i + 1, j), c = at(i, j - 1), d = at(i, j + 1), nx = (F[a] ? Y[a] : y) - (F[b] ? Y[b] : y), nz = (F[c] ? Y[c] : y) - (F[d] ? Y[d] : y), l = 1 / Math.hypot(nx, 2 * C, nz), t = TONE[TI[s]], v = Mapa.tone(i * C, j * C) * (.96 + .06 * hs(i, j)), o = n * 3; VI[w] = n;
    pos[o] = i * C; pos[o + 1] = y; pos[o + 2] = j * C; nor[o] = nx * l; nor[o + 1] = 2 * C * l; nor[o + 2] = nz * l; col[o] = v * .98 * t[0]; col[o + 1] = v * .99 * t[1]; col[o + 2] = v * t[2]; uv[n * 2] = i * C / 4; uv[n * 2 + 1] = -j * C / 4; n++;
    MSK[w] = L === L1 ? Math.max(0, Math.min(255, 127.5 + (BA[s] - y) * 2040)) : L === L2 ? Math.max(0, 127 - (y - BA[s]) * 2040) : 0;
  }
  let e = 0; for (const L of all) for (let q = 0; q < L.length; q += 4) { const i = L[q], j = L[q + 1], a = L[q + 2], b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1); if (!F[b] || !F[c] || !F[d] || F[a] === 3 && F[b] === 3 && F[c] === 3 && F[d] === 3) continue; const A = VI[a], B = VI[b], D = VI[c], G = VI[d]; if (Math.abs(Y[a] - Y[d]) < Math.abs(Y[b] - Y[c])) { idx[e++] = A; idx[e++] = D; idx[e++] = G; idx[e++] = A; idx[e++] = G; idx[e++] = B; } else { idx[e++] = A; idx[e++] = D; idx[e++] = B; idx[e++] = B; idx[e++] = D; idx[e++] = G; } }
  for (const k of ['position', 'normal', 'color', 'uv']) { const g = geo.attributes[k]; g.updateRange.offset = 0; g.updateRange.count = n * g.itemSize; g.needsUpdate = true; } geo.index.updateRange.offset = 0; geo.index.updateRange.count = e; geo.index.needsUpdate = true; geo.setDrawRange(0, e); tex.needsUpdate = true; X.U.uPit.value.x = ci * C; X.U.uPit.value.y = cj * C; X.n = n;
}
X.reset = () => { M.clear(); KY.fill(-1); win.fill(-1); ring = 0; seen = new Set(); clrN = ''; lyaw = 9; dirty = true; for (const w of LW) w.on = 0; };
const LW = [0, 1, 2, 3].map(() => ({ on: 0, x: 0, y: 0, z: 0 }));
X.update = (S, P, dt) => {
  if (!mesh) return; if (S !== S0) { S0 = S; X.reset(); } const v = Drive.veh(S), deep = v.w.some(w => w.s.d0 > 0); let x = P.x, z = P.z;
  if (deep) { const a = v.x - x, b = v.z - z; if (Math.max(Math.abs(a), Math.abs(b)) < 16) { x += Math.sign(a) * Math.max(0, Math.abs(a) - 6); z += Math.sign(b) * Math.max(0, Math.abs(b) - 6); } }
  move(Math.round(x / C), Math.round(z / C)); saved(S);
  if (deep && inWin(Math.round(v.x / C), Math.round(v.z / C))) {
    v.w.forEach((w, i) => { const l = LW[i], q = { x: w.x, y: w.z, z: w.zz }; if (w.s.d0 > 0) { if (!l.on || Math.hypot(l.x - w.x, l.z - w.zz) > 3) Object.assign(l, q); if (!l.on || Math.hypot(l.x - w.x, l.z - w.zz) > .05 || Math.abs(l.y - w.z) > .006) { wheel(l, q, .135); Object.assign(l, q); l.on = 1; } } else l.on = 0; });
    if (Math.abs(v.x - lx) + Math.abs(v.z - lz) > .05 || Math.abs(v.y - ly) > .006 || Math.abs(v.yaw - lyaw) > .01) { lx = v.x; lz = v.z; ly = v.y; lyaw = v.yaw; body(v); }
  } else for (const l of LW) l.on = 0;
  wait -= dt; if (dirty && wait <= 0) { dirty = false; wait = .024; rebuild(); }
};
window.Snih = X;
})();
