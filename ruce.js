/* Ruce hráče v prvním pohledu. Paže se počítá od ramene přes loket k zápěstí, věc leží v dlani podle svého tvaru
   a každý prst se zavírá, dokud se nedotkne jejího povrchu. Pohyby (sáhnout, otevřít, napít se, kopat) jsou krátké cesty zápěstí.

   Soustavy: dlaň počítá v osách (f, t, p) = ke kloubům, k palci, z dlaně ven. Místní osy ruky: −z prsty, +y palec, dlaň pravé ruky −x, levé +x.
   Bez natočení tedy ruka míří dopředu palcem nahoru, jako když ji člověk podává. */
window.Ruce = (() => {
const T3 = THREE, X = {}, V = (x, y, z) => new T3.Vector3(x || 0, y || 0, z || 0), Q = () => new T3.Quaternion(), M4 = () => new T3.Matrix4(), FN = ['Index', 'Middle', 'Ring', 'Pinky'], D = Math.PI / 180;
const cl = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, off = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], perp = (a, d) => unit(off(a, d, -dot(a, d)));
const SKIN = .0235;           /* kůže dlaně nad spojnicí zápěstí a kloubů */
const RF = [.0098, .0088, .0072], RT = [.0125, .0112, .0092];      /* poloměry článků prstů a palce */

/* ---------- tvar ruky: pole čísel, aby se dal plynule prolínat ---------- */
/* [ukazovák 3 ohnutí, prostředník 3, prsteník 3, malík 3, rozevření 4, záprstí palce (f t p), kam se palec zavírá (f t p), 2 ohnutí palce] */
const thumbM = (op, el) => { const c = Math.cos(el * D); return [Math.sin(el * D), c * Math.cos(op * D), c * Math.sin(op * D)]; };
function shape(I, M, R, P, sp, T) { return [...I, ...M, ...R, ...P, ...(sp || [3, -2, -7, -12])].map(x => x * D).concat(thumbM(T[0], T[1]), T[2] || [.45, -.8, .1], [T[3] * D, T[4] * D]); }
const SH = X.SH = {
  rest: shape([20, 30, 16], [27, 36, 20], [33, 40, 22], [37, 42, 24], 0, [38, 26, 0, 14, 14]),
  open: shape([2, 10, 6], [4, 12, 8], [8, 14, 8], [10, 16, 10], [7, 0, -8, -17], [26, 22, 0, 4, 4]),
  flat: shape([-2, 4, 3], [0, 4, 3], [1, 5, 3], [2, 6, 4], [3, -1, -5, -9], [18, 34, 0, 4, 6]),
  fist: shape([80, 98, 58], [84, 102, 60], [88, 102, 58], [90, 98, 56], [0, -2, -4, -6], [72, 34, [.5, -.85, -.1], 34, 46]),
  point: shape([6, 10, 6], [74, 98, 56], [82, 100, 58], [86, 96, 56], [2, -2, -4, -6], [62, 34, [.4, -.9, -.1], 34, 40]),
  hook: shape([42, 74, 44], [46, 78, 46], [50, 80, 46], [54, 78, 44], 0, [44, 22, 0, 16, 16]),
  pinch: shape([48, 44, 22], [54, 46, 24], [62, 62, 36], [68, 66, 38], [2, -2, -6, -10], [58, 34, [.62, -.5, .3], 10, 22]),
  cup: shape([18, 36, 22], [22, 38, 24], [26, 40, 24], [30, 42, 24], [1, -1, -4, -7], [30, 30, 0, 10, 12]),
  spoust: shape([34, 46, 18], [60, 80, 40], [64, 80, 40], [66, 78, 40], [2, -2, -5, -8], [70, 24, [.7, -.6, 0], 20, 26]),
};
const blend = (a, b, k, o) => { o = o || []; for (let i = 0; i < 24; i++) o[i] = a[i] + (b[i] - a[i]) * k; return o; };

/* ---------- paže ---------- */
function Arm(side) { const A = { side, m: side === 'R' ? 1 : -1, G: new T3.Group(), hold: new T3.Group(), p: V(), q: Q(), f: SH.rest.slice(), ready: false }; A.G.visible = false; A.G.add(A.hold); return A; }
/* místní osy ruky z (f, t, p) */
const loc = (A, a, o) => (o || V()).set(-A.m * a[2], a[1], -a[0]);
const basis = (A, a, b, c) => M4().makeBasis(loc(A, a), loc(A, b), loc(A, c)), cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function wear(A, cid) {
  if (A.cid === cid) return; A.cid = cid; A.ready = false; People.then(() => { if (A.cid !== cid) return;
    const r = People.viewArm(cid, A.side), s = A.side, P = k => r.pos[r.idx[k + s]]; if (A.r) A.G.remove(A.r.root); A.r = r; A.G.add(r.root);
    const W = P('Hand'), f = P('Middle1').clone().sub(W).normalize(), t = P('Index1').clone().sub(P('Pinky1')); t.addScaledVector(f, -t.dot(f)).normalize(); const p = V().crossVectors(t, f).multiplyScalar(A.m);
    const C = v => { const q = v.clone().sub(W); return [q.dot(f), q.dot(t), q.dot(p)]; }, c = A.c = { F: {} };
    c.un = Q().setFromRotationMatrix(M4().makeBasis(p.clone().multiplyScalar(-A.m), t, f.clone().negate())).invert();
    for (const F of FN.concat('Thumb')) { const j = [1, 2, 3].map(k => C(P(F + k))).concat([C(r.tips[F])]), d = [0, 1, 2].map(k => off(j[k + 1], j[k], -1)), L = d.map(len), u = d.map(unit);
      c.F[F] = { j: j[0], L, b: [1, 2, 3].map(k => r.bones[r.idx[F + k + s]]), inv: u.map(q => { if (F === 'Thumb') { const B = perp([0, -1, 0], q); return basis(A, q, B, cross3(q, B)).transpose(); } const h = Math.hypot(q[0], q[1]), sg = Math.atan2(q[1], q[0]); return basis(A, q, [-Math.sin(sg), Math.cos(sg), 0], [-q[2] * Math.cos(sg), -q[2] * Math.sin(sg), h]).transpose(); }) }; }
    const U = P('UpperArm'), E = P('LowerArm'); c.u = E.clone().sub(U); c.l = W.clone().sub(E); c.U = U; c.lu = c.u.length(); c.ll = c.l.length(); c.n = V().crossVectors(c.u, c.l).normalize(); c.t = t; const orth = (a, b) => { const y = b.clone().addScaledVector(a, -b.dot(a)).normalize(); return M4().makeBasis(a, y, V().crossVectors(a, y)).transpose(); };
    c.iu = orth(c.u.clone().normalize(), c.n); c.il = orth(c.l.clone().normalize(), c.n); c.it = orth(c.l.clone().normalize(), t); c.rest = ['Shoulder' + s, 'Chest', 'Torso', 'Neck', 'Shoulder' + (s === 'L' ? 'R' : 'L')].map(k => [r.bones[r.idx[k]], r.pos[r.idx[k]].clone().sub(U)]); c.bu = r.bones[r.idx['UpperArm' + s]]; c.bl = r.bones[r.idx['LowerArm' + s]]; c.bh = r.bones[r.idx['Hand' + s]];
    A.ready = true; if (X.onwear) X.onwear(A); });
}
/* směry a klouby jednoho prstu; vrací čtyři body a tři směry v (f, t, p) */
const fdir = (th, sg) => { const c = Math.cos(th); return [c * Math.cos(sg), c * Math.sin(sg), Math.sin(th)]; };
function finger(c, i, a1, a2, a3, sg) { const F = c.F[FN[i]], th = [a1, a1 + a2, a1 + a2 + a3], k = Math.max(0, Math.cos(a1)), s = sg * (.35 + .65 * k), d = th.map(x => fdir(x, s)), j = [F.j]; for (let q = 0; q < 3; q++) j.push(off(j[q], d[q], F.L[q])); return { j, d, th, s }; }
function thumb(c, M, C0, b2, b3) { const F = c.F.Thumb, m = unit(M), C = perp(C0, m), at = a => [m[0] * Math.cos(a) + C[0] * Math.sin(a), m[1] * Math.cos(a) + C[1] * Math.sin(a), m[2] * Math.cos(a) + C[2] * Math.sin(a)], an = [0, b2, b2 + b3], d = an.map(at), n = an.map(a => at(a + Math.PI / 2)), j = [F.j]; for (let q = 0; q < 3; q++) j.push(off(j[q], d[q], F.L[q])); return { j, d, n }; }
const tA = V(), tB = V(), tC = V(), tD = V(), qA = Q(), qB = Q(), qC = Q(), mA = M4(), mB = M4(), S0 = V(), El = V(), ax = V();
const rotTo = (out, x, y, inv) => { const a = tC.copy(x).normalize(), b = tD.copy(y).addScaledVector(a, -tD.dot(a)).normalize(); mA.makeBasis(a, b, V().crossVectors(a, b)).multiply(inv); return out.setFromRotationMatrix(mA); };
/* postaví kosti podle A.p, A.q a A.f */
function bones(A) {
  if (!A.ready) return; const c = A.c, m = A.m, W = A.p;
  /* rameno je pevné vůči hlavě; když je cíl daleko, tělo se natáhne za rukou */
  S0.set(.185 * m, -.255, .075); if (A.sh) S0.copy(A.sh); if (A.lean) S0.add(A.lean); tA.copy(W).sub(S0); let L = tA.length(), lu = c.lu, ll = c.ll; const R = (lu + ll) * .985; if (L > R) { const k = Math.min(1 + (A.str || 0), L / R); lu *= k; ll *= k; if (L > R * k) { S0.addScaledVector(tA, (L - R * k) / L); L = R * k; tA.copy(W).sub(S0); } }
  const u = tA.clone().multiplyScalar(1 / L), pole = V(.55 * m, -1, .12); if (A.pole) pole.set(A.pole[0] * m, A.pole[1], A.pole[2]); pole.addScaledVector(u, -pole.dot(u)).normalize();
  const x = cl((lu * lu - ll * ll + L * L) / (2 * L), -lu, lu), h = Math.sqrt(Math.max(0, lu * lu - x * x)); El.copy(S0).addScaledVector(u, x).addScaledVector(pole, h); const n = V().crossVectors(pole, u).normalize();
  tA.copy(El).sub(S0); rotTo(qA, tA, n, c.iu); c.bu.position.copy(S0); c.bu.quaternion.copy(qA); for (const [b, o] of c.rest) { b.position.copy(o).applyQuaternion(qA).add(S0); b.quaternion.copy(qA); }
  tB.copy(W).sub(El); rotTo(qB, tB, n, c.il); ax.set(0, 1, 0).applyQuaternion(A.q); rotTo(qC, tB, ax, c.it); c.bl.position.copy(El); c.bl.quaternion.copy(qB).slerp(qC, .74);
  c.bh.position.copy(W); c.bh.quaternion.copy(A.q).multiply(c.un);
  const f = A.f, set = (F, o, k, fr) => { const b = F.b[k]; loc(A, o.j[k], b.position).applyQuaternion(A.q).add(W); mB.copy(fr).multiply(F.inv[k]); b.quaternion.setFromRotationMatrix(mB).premultiply(A.q).multiply(c.un); };
  for (let i = 0; i < 4; i++) { const F = c.F[FN[i]], o = finger(c, i, f[i * 3], f[i * 3 + 1], f[i * 3 + 2], f[12 + i]); for (let k = 0; k < 3; k++) set(F, o, k, basis(A, o.d[k], [-Math.sin(o.s), Math.cos(o.s), 0], [-Math.sin(o.th[k]) * Math.cos(o.s), -Math.sin(o.th[k]) * Math.sin(o.s), Math.cos(o.th[k])])); }
  { const F = c.F.Thumb, o = thumb(c, f.slice(16, 19), f.slice(19, 22), f[22], f[23]); for (let k = 0; k < 3; k++) set(F, o, k, basis(A, o.d[k], o.n[k], cross3(o.d[k], o.n[k]))); }
  A.hold.position.copy(W); A.hold.quaternion.copy(A.q); A.el = El.clone();
}

/* ---------- povrch věci jako mračno bodů ---------- */
function cloud(o, n) {
  n = n || 1300; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, T = [], a = V(), b = V(), c = V(); let S = 0; o.updateMatrixWorld(true); const inv = o.matrixWorld.clone().invert(), m = M4();
  o.traverse(q => { if (!q.isMesh || !q.geometry || q.isInstancedMesh || q.userData.soft) return; const P = q.geometry.attributes.position, I = q.geometry.index; if (!P) return; const A = P.array, w = P.itemSize, J = I && I.array, e = m.multiplyMatrices(inv, q.matrixWorld).elements, N = J ? J.length : P.count, st = Math.max(1, Math.floor(N / 3 / 3500)) * 3, B = P.isInterleavedBufferAttribute, at = (i, v) => { if (J) i = J[i]; if (B) return v.fromBufferAttribute(P, i).applyMatrix4(m); const x = A[i * w], y = A[i * w + 1], z = A[i * w + 2]; return v.set(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); }; for (let i = 0; i + 2 < N; i += st) { at(i, a); at(i + 1, b); at(i + 2, c); const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, wx = c.x - a.x, wy = c.y - a.y, wz = c.z - a.z, ar = Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) / 2; if (!(ar > 0)) continue; S += ar; T.push([S, a.x, a.y, a.z, ux, uy, uz, wx, wy, wz]); } });
  const out = new Float32Array(n * 3); if (!T.length) return out; for (let i = 0; i < n; i++) { const r = rnd() * S; let lo = 0, hi = T.length - 1; while (lo < hi) { const k = (lo + hi) >> 1; if (T[k][0] < r) lo = k + 1; else hi = k; } const q = T[lo]; let u = rnd(), w = rnd(); if (u + w > 1) { u = 1 - u; w = 1 - w; } for (let k = 0; k < 3; k++) out[i * 3 + k] = q[1 + k] + q[4 + k] * u + q[7 + k] * w; }
  return out;
}
/* body věci přepočtené do os dlaně (f, t, p); čtvrté číslo je poloměr (u článků prstů) */
function toPalm(A, pts, M) { const n = pts.length / 3, o = [], v = V(); for (let i = 0; i < n; i++) { v.set(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]).applyMatrix4(M); const f = -v.z, t = v.y, p = -A.m * v.x; if (f > -.03 && f < .24 && t > -.16 && t < .16 && p > -.05 && p < .2) o.push([f, t, p, 0]); } return o; }
/* nejmenší vzdálenost úsečky od bodů, záporná znamená průnik */
function gap(P, a, b, r) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l2 = dx * dx + dy * dy + dz * dz || 1e-9; let m = 9; for (const q of P) { const x = q[0] - a[0], y = q[1] - a[1], z = q[2] - a[2], k = cl((x * dx + y * dy + z * dz) / l2, 0, 1), e = Math.hypot(x - dx * k, y - dy * k, z - dz * k) - q[3]; if (e < m) m = e; } return m - r; }
/* zavře prsty, dokud se nedotknou; o.lim = nejvyšší ohnutí, o.from = počáteční */
function close(A, P, o) {
  o = o || {}; const c = A.c, out = (o.base || SH.rest).slice(), lim = o.lim || [88, 104, 62], tips = [];
  for (let i = 0; i < 4; i++) { if (o.skip && o.skip.includes(i)) { tips.push(finger(c, i, out[i * 3], out[i * 3 + 1], out[i * 3 + 2], out[12 + i])); continue; }
    const sg = (o.sp || [3, -2, -7, -12])[i] * D, near = P.filter(q => Math.abs(q[1] - c.F[FN[i]].j[1] - (q[0] - .11) * Math.tan(sg)) < .034), a = [(o.from || -12) * D, 2 * D, 2 * D], fr = [false, false, false]; let o1 = finger(c, i, a[0], a[1], a[2], sg);
    for (let s = 1; s <= 34; s++) { const k = s / 34; let moved = false; for (let q = 0; q < 3; q++) if (!fr[q]) { const n = mix(q ? 2 : (o.from || -12), lim[q] * (o.gain ? o.gain[i] : 1), k) * D; const old = a[q]; a[q] = n; const t = finger(c, i, a[0], a[1], a[2], sg); let hit = -1; for (let e = q; e < 3; e++) if (gap(near, t.j[e], t.j[e + 1], RF[e] - (o.soft === undefined ? .0012 : o.soft)) < 0) { hit = e; break; } if (hit >= 0) { a[q] = old; for (let e = 0; e <= hit; e++) fr[e] = true; } else { o1 = t; moved = true; } } if (!moved) break; }
    out[i * 3] = a[0]; out[i * 3 + 1] = a[1]; out[i * 3 + 2] = a[2]; out[12 + i] = sg; tips.push(o1); }
  /* palec hledá polohu, ve které se polštářkem opře o věc nebo přes prsty */
  if (o.thumb !== false) { const all = P.slice(); if (!o.noover) for (const t of tips) for (let q = 1; q < 3; q++) for (let k = 0; k < 3; k++) { const a = t.j[q], d = t.d[q], L = c.F.Index.L[q]; const pt = off(a, d, L * k / 2); all.push([pt[0], pt[1], pt[2], RF[q] - .001]); }
    const T = o.T || {}, near = all.filter(q => Math.hypot(q[0] - .075, q[1] - .03, q[2] - .035) < .115), op = T.op || [45, 100], el = T.el || [-5, 40], cls = T.C || [[.7, -.6, 0], [.95, -.2, 0], [.35, -.92, 0]], pref = T.pref || [70, 15], few = near.length > 420 ? near.filter((q, i) => q[3] || i % Math.ceil(near.length / 420) === 0) : near; let best = null, bs = 1e9, bu = 0, be = 0;
    const tryT = (C, u, e, P) => { const m = thumbM(u, e); let t = thumb(c, m, C, -8 * D, -6 * D); if (gap(P, t.j[1], t.j[2], RT[1] - .003) < 0 || gap(P, t.j[0], t.j[1], RT[0] - .009) < 0 || gap(P, t.j[2], t.j[3], RT[2] - .002) < 0) return; let b2 = -8, b3 = -6, f2 = false, f3 = false, s2 = 9, s3 = 9; while (s2 > 1 || s3 > 1) { if (!f2) { t = thumb(c, m, C, (b2 + s2) * D, b3 * D); if (b2 + s2 > 62 || gap(P, t.j[1], t.j[2], RT[1] - .0015) < 0 || gap(P, t.j[2], t.j[3], RT[2] - .0015) < 0) { if (s2 > 1.2) s2 /= 3; else f2 = true; } else b2 += s2; } if (!f3) { t = thumb(c, m, C, b2 * D, (b3 + s3) * D); if (b3 + s3 > 74 || gap(P, t.j[2], t.j[3], RT[2] - .0015) < 0) { if (s3 > 1.2) s3 /= 3; else f3 = true; } else b3 += s3; } if (f2 && f3) break; }
      t = thumb(c, m, C, b2 * D, b3 * D); const h = Math.max(0, gap(P, t.j[2], t.j[3], RT[2])), g = Math.max(0, gap(P, t.j[1], t.j[2], RT[1])), pt = off(t.j[3], t.d[2], -.004), lay = Math.max(0, gap(P, pt, off(pt, t.n[2], .004), RT[2])); const sc = h * 260 + g * 60 + lay * 220 + ((u - pref[0]) / 40) ** 2 * .5 + ((e - pref[1]) / 35) ** 2 * .5 + Math.max(0, b3 - 50) * .02 + Math.max(0, b2 - 48) * .02; if (sc < bs) { bs = sc; best = [m, C, b2, b3]; bu = u; be = e; } };
    for (const C of cls) for (let u = op[0]; u <= op[1]; u += 18) for (let e = el[0]; e <= el[1]; e += 15) tryT(C, u, e, few);
    if (best) { const C = best[1], u0 = bu, e0 = be; bs = 1e9; for (const [x, y] of [[0, 0], [8, 0], [-8, 0], [0, 7], [0, -7]]) tryT(C, u0 + x, e0 + y, near); }
    if (best) { for (let k = 0; k < 3; k++) { out[16 + k] = best[0][k]; out[19 + k] = best[1][k]; } out[22] = best[2] * D; out[23] = best[3] * D; } A.ts = bs; }
  return out;
}
/* ---------- jak se která věc drží ---------- */
/* nástroje s rukojetí podél osy z (hlava vpředu): [sklon rukojeti v dlani, vzdálenost úchopu od konce] */
const TOOL = { axe: [24, .1], crowbar: [24, .12], bat: [24, .09], machete: [30, .085], hammer: [26, .075], wrench: [26, .085], cutters: [24, .12], saw: [38, .07], katana: [26, .1], knife: [34, .055], pan: [40, .07], plunger: [22, .1], lens: [34, .055], crutch: [22, .5], stick: [22, .22], antler: [34, .09], uku: [30, .1], h_stet: [34, .05], h_vale: [32, .06], g_trowel: [34, .06], h_screw: [34, .05], scraper: [36, .06], h_wrench: [28, .06] };
/* dlouhé násady na obě ruce: [kde drží pravá od konce násady, o kolik blíž ke konci drží levá, směr hlavy v záběru] */
const TYC = { axe2: [.34, .22], sledge: [.5, .34], spade: [.62, .4], stickh: [.62, .4], spear: [.75, .45, [.1, .32, -.94]], plank: [.55, .36], dplank: [.55, .36], h_broom: [.75, .42] };
/* natočení modelu, aby hlava nástroje mířila dopředu */
const PRE = { lens: [0, Math.PI, 0], torch: [0, Math.PI, 0], mega: [0, Math.PI, 0], shield: [0, Math.PI, 0], h_drill: [0, -Math.PI / 2, 0], h_vale: [-Math.PI / 2, 0, 0], h_detect: [0, Math.PI, 0] };
/* věci, které určují polohu samy: kde v záběru leží (posun, natočení) a kam se která dlaň přiloží (bod, směr palce, kam se tlačí dlaň) */
const POSE = {
  torch: { at: [.17, -.19, -.4], r: [.08, .1, 0], R: { at: [-.017, .027, .03], ax: [0, 0, -1], pn: [-.8, .35, 0], al: 34 }, L: null },
  mega: { at: [.15, -.31, -.42], r: [.12, .06, 0], R: { at: [0, .075, .03], ax: [0, .9, .43], pn: [-.8, 0, -.6], al: 14 } },
  airgun: { at: [.105, -.315, -.3], r: [.07, .035, 0], R: { at: [0, .085, .335], ax: [0, .32, -.95], pn: [-1, 0, 0], al: 46, sh: 'spoust' }, L: { at: [0, .118, .0], ax: [.25, 0, -1], pn: [0, 1, 0], al: 34 } },
  shield: { at: [.13, -.72, -.5], r: [.16, .05, -.04], R: { at: [0, .5, 0], ax: [0, 1, 0], pn: [-.35, 0, -1], al: 8 } },
  h_drill: { at: [.15, -.3, -.42], r: [.16, .06, 0], R: { at: [0, .078, .03], ax: [0, 1, -.18], pn: [-.8, 0, -.6], al: 12, sh: 'spoust' } },
  uku: { at: [.2, -.33, -.46], r: [.1, -.5, 1.1], R: { at: [.06, .1, .025], ax: [.5, .85, 0], pn: [0, 0, -1], al: 10, sh: 'cup' }, L: { at: [0, .37, 0], ax: [0, 1, 0], pn: [.9, 0, -.45], al: 16 } },
  h_detect: { at: [.17, -.83, -.93], r: [0, .7, 0], R: { at: [0, .83, 0], ax: [0, -.53, -.85], pn: [-.25, -.85, .53], al: 14 } },
  binoc: { at: [0, -.21, -.36], r: [0, .5, 0], R: { at: [.062, .03, 0], ax: [0, .55, .83], pn: [-1, 0, 0], al: 10, f: .1 }, L: { at: [-.062, .03, 0], ax: [0, .55, .83], pn: [1, 0, 0], al: 10, f: .1 } },
};
/* věci s uchem nahoře visí v sevřené ruce podél těla */
const UCHO = { jerry: 1, jerryE: 1, toolbox: 1, suitcase: 1, boombox: 1, ext: 1, canw: 1, lantern: 1, h_search: 1, m_vod5: 1, vodap: 1, m_prac: 1 };
const OBE = { stove: 1, blankets: 1, bag: 1, towels: 1, litter: 1, tyre: 1, h_cement: 1, m_plen: 1, m_toal: 1, m_gran: 1, ball: 1, gnome: 1, porcdog: 1, lifej: 1, boots: 1, h_barv: 1, sweetp: 1, d_kettle: 1, d_krab: 1, nadobi: 1, g_tray: 1, chess: 1, d_hrac: 1, d_puzz: 1, h_drat: 1, h_prod: 1, h_kbel: 1, d_mop: 1, g_sane: 1, dart: 1 };
const Hx = V(), Hy = V(), Hz = V();
/* výřez mračna kolem místa úchopu: střed a poloměr */
function slice(P, k, at, w) { let n = 0; const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + k] - at) < w) { n++; for (let q = 0; q < 3; q++) { lo[q] = Math.min(lo[q], P[i + q]); hi[q] = Math.max(hi[q], P[i + q]); } } return n ? { n, lo, hi, c: lo.map((x, q) => (x + hi[q]) / 2), r: hi.map((x, q) => (x - lo[q]) / 2) } : null; }
const euler = (A, r) => Q().setFromEuler(new T3.Euler(r[1], r[0] * A.m, r[2] * A.m, 'YXZ'));
/* posune věc tak, aby se dlaň v daném pásmu dotkla povrchu */
function press(A, P, R, f, t, ref, zone) { const M = M4().makeRotationFromQuaternion(R), v = V(); v.copy(ref).applyMatrix4(M); const dx = [-f - v.z, t - v.y]; let m = 9; for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(M); const ff = -(v.z + dx[0]), tt = v.y + dx[1], pp = -A.m * v.x; if (ff > zone[0] && ff < zone[1] && Math.abs(tt) < zone[2]) m = Math.min(m, pp); } if (m > 8) m = -A.m * V().copy(ref).applyMatrix4(M).x; M.setPosition(-A.m * (SKIN - .0012 - m), dx[1], dx[0]); return M; }
const cache = new Map();
/* druh úchopu podle rozměrů */
function kind(id, b) { if (POSE[id]) return 'poloha'; if (TYC[id]) return 'tyc'; if (TOOL[id]) return 'nastroj'; if (UCHO[id]) return 'ucho'; if (OBE[id]) return 'obe'; const w = b.max.x - b.min.x, h = b.max.y - b.min.y, d = b.max.z - b.min.z, s = [w, h, d].sort((x, y) => x - y); if (s[2] < .075 || s[0] < .024 && s[2] < .19) return 'stisk'; if (Math.min(w, d) <= .098 && h >= .062) return 'valec'; if (s[1] <= .098 && s[2] < .3) return 'lezi'; if (s[2] < .24) return 'dlan'; return 'obe'; }
/* přiloží dlaň k zadanému místu věci: ax = kam ukazuje palec, pn = kam se dlaň opírá (obojí v osách věci) */
function seat(A, P, s) { const a = (s.al === undefined ? 22 : s.al) * D, h = loc(A, [Math.sin(a), Math.cos(a), 0]), n = loc(A, [0, 0, 1]), x = V(...s.ax).normalize(), y = V(...s.pn); y.addScaledVector(x, -y.dot(x)).normalize(); const to = M4().makeBasis(h, n, V().crossVectors(h, n)), from = M4().makeBasis(x, y, V().crossVectors(x, y)).transpose(); return press(A, P, Q().setFromRotationMatrix(to.multiply(from)), s.f || .094, s.t || 0, V(...s.at), s.zone || [.055, .13, .05]); }
const one = V(1, 1, 1), place = (p, q) => M4().compose(p, q, one);
/* poloha ruky z polohy věci v záběru */
function fromItem(g, I) { place(I.p, I.q).multiply(g.M.clone().invert()).decompose(g.p = V(), g.q = Q(), V()); }
function grip(A, id, o, alone) {
  const key = id + A.side + A.cid + (alone ? 1 : 0) + (o.userData.gk || ''); if (cache.has(key)) return cache.get(key);
  let P = cloud(o); const pre = PRE[id] && Q().setFromEuler(new T3.Euler(...PRE[id])), v = V(), b = new T3.Box3(), sz = V(); for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]); if (pre) { v.applyQuaternion(pre); P[i] = v.x; P[i + 1] = v.y; P[i + 2] = v.z; } b.expandByPoint(v); } b.getSize(sz);
  let k = X.KIND[id] || kind(id, b); if (k === 'obe' && alone) k = 'dlan'; let swap = null; if ((k === 'nastroj' || k === 'tyc') && Math.max(sz.x, sz.y) > sz.z * 1.2) { /* násada položená napříč nebo postavená */ swap = sz.x > sz.y ? Q().setFromAxisAngle(v.set(0, 1, 0), Math.PI / 2) : Q().setFromAxisAngle(v.set(1, 0, 0), Math.PI / 2); b.makeEmpty(); for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyQuaternion(swap); P[i] = v.x; P[i + 1] = v.y; P[i + 2] = v.z; b.expandByPoint(v); } b.getSize(sz); }
  const H = b.max.y - b.min.y, g = { k, P, L: null }, R = Q(), ref = V(); let r, at, opt = {}, zone = [.03, .118, .042], S2 = null;
  const spec = (s, sp) => { g.M = seat(A, P, sp.R); if (sp.R.sh) { opt.base = SH[sp.R.sh]; opt.skip = [0]; } fromItem(g, { p: V(...s.at).setX(s.at[0] * A.m), q: euler(A, s.r) }); if (sp.L && !alone) S2 = sp.L; };
  if (k === 'poloha') { const s = POSE[id], w = A.side === 'L' && s.R ? { R: mirror(s.R) } : s; spec(s, w); }
  else if (k === 'tyc') { const T = TYC[id], z1 = b.max.z - Math.min(T[0], sz.z * .56), z2 = Math.min(z1 + T[1], b.max.z - .06), at1 = z => { const s = slice(P, 2, z, .025); return s ? s.c : [0, H / 2, z]; }, dir = V(...(T[2] || [.4, .72, -.57])).normalize(), q = Q().setFromUnitVectors(v.set(0, 0, -1), dir), p1 = at1(z1), rr = X.AT[id] || [.2, -.185, -.43]; g.dir = dir; if (T[2] && T[2][1] < 0) g.pole = [1, -.2, .2];
    g.M = seat(A, P, { at: [p1[0], p1[1], z1], ax: [0, 0, -1], pn: [-.55, .75, 0], al: 20 }); const I = V(rr[0], rr[1], rr[2]).sub(v.set(p1[0], p1[1], z1).applyQuaternion(q)); fromItem(g, { p: I, q }); if (!alone) { const p2 = at1(z2); S2 = { at: [p2[0], p2[1], z2], ax: [0, 0, -1], pn: T[3] || [.75, -.4, 0], al: 20 }; } }
  else if (k === 'nastroj') { const T = TOOL[id], s = slice(P, 2, b.max.z - T[1], .022) || { c: [0, H / 2, b.max.z - T[1]] }; R.setFromAxisAngle(Hx.set(1, 0, 0), (90 - T[0]) * D); ref.set(s.c[0], s.c[1], b.max.z - T[1]); g.M = press(A, P, R, .094, 0, ref, [.055, .13, .05]); r = [.3, -.16, .1]; at = [.135, -.165, -.4]; }
  else if (k === 'ucho') { /* visí v prstech, dlaň shora a zezadu, předloktí jde zprava */ const s = slice(P, 1, b.max.y - .012, .013), top = s ? s.c : [0, b.max.y, 0], long = s && s.r[2] > s.r[0] * 1.3, at0 = X.AT[id] || [.215, -.16, -.44], I = { q: euler(A, X.R[id] || [long ? 1.9 : .36, -.06, 0]) }, i = I.q.clone().invert(), c = (x, y, z) => V(x * A.m, y, z).applyQuaternion(i).toArray(); if (X.UP[id]) ref.set(0, X.UP[id], 0); else ref.set(top[0], b.max.y - .013, top[2]); g.M = seat(A, P, { at: ref.toArray(), ax: c(-.94, .1, .34), pn: c(-.12, -.9, -.42), al: 4, f: .108, zone: [.095, .122, .04] }); I.p = V(at0[0] * A.m, at0[1], at0[2]).sub(v.copy(ref).applyQuaternion(I.q)); fromItem(g, I); opt.T = { op: [50, 90], pref: [66, 30] }; opt.lim = [92, 104, 60]; g.sway = 1; g.pole = [1, -.3, .1]; }
  else if (k === 'valec' || k === 'lezi') { if (k === 'lezi') { /* ležatá věc: delší osa podél palce */ if (sz.z > sz.x) R.setFromEuler(new T3.Euler(-Math.PI / 2, 0, 0)); else R.setFromEuler(new T3.Euler(0, 0, Math.PI / 2)); ref.set((b.max.x + b.min.x) / 2, (b.max.y + b.min.y) / 2, (b.max.z + b.min.z) / 2); } else { const y = b.min.y + (X.UP[id] || (H > .19 ? Math.min(H * .4, .125) : H * .5)), s = slice(P, 1, y, .03) || { c: [0, y, 0], r: [.03, .03, .03] }; ref.set(s.c[0], y, s.c[2]); const round = Math.abs(s.r[0] - s.r[2]) < .006; R.setFromAxisAngle(Hy.set(0, 1, 0), (round ? -.5 : -.16) * A.m); }
    g.M = press(A, P, R, .087, 0, ref, zone); r = [.5, .1, .1]; at = [.115, -.15 - Math.max(0, H - .16) * .28, -.42]; opt.T = { op: [55, 105], el: [-14, 31], pref: [84, 4] }; }
  else if (k === 'dlan') { R.setFromRotationMatrix(M4().makeBasis(V(0, A.m, 0), V(-A.m, 0, 0), V(0, 0, 1))); ref.set((b.max.x + b.min.x) / 2, b.min.y, (b.max.z + b.min.z) / 2); g.M = press(A, P, R, .105, -.004, ref, [.03, .2, .06]); r = [.42, .16, -1.42]; at = [.1, -.2, -.42]; opt.lim = [70, 80, 50]; opt.T = { op: [15, 80], el: [0, 45], pref: [35, 20] }; }
  else if (k === 'stisk') { const w = [sz.x, sz.y, sz.z], i = w.indexOf(Math.min(...w)), rest = [0, 1, 2].filter(q => q !== i), j = w[rest[0]] >= w[rest[1]] ? rest[0] : rest[1]; const tip = finger(A.c, 0, 46 * D, 46 * D, 24 * D, 0).j[3], th = thumb(A.c, thumbM(58, 34), [.62, -.5, .3], 6 * D, 14 * D).j[3], c = off(tip, off(th, tip, -1), .5); const pa = loc(A, unit(off(tip, th, -1))), up = V(0, .82, -.3).addScaledVector(pa, -pa.dot(V(0, .82, -.3))).normalize(), ey = [V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)]; if (X.FLIP[id]) ey[j].negate(); ey[i].negate(); const from = M4().makeBasis(ey[i], ey[j], V().crossVectors(ey[i], ey[j])), to = M4().makeBasis(pa, up, V().crossVectors(pa, up)); R.setFromRotationMatrix(to.multiply(from.transpose())); const m = M4().makeRotationFromQuaternion(R), cc = b.getCenter(V()); m.setPosition(loc(A, c).addScaledVector(up, w[j] / 2 - Math.min(w[j] * .5, X.HLOUB[id] || .016)).sub(cc.applyMatrix4(m))); g.M = m; r = [.62, .32, .42]; at = [.1, -.125, -.38]; b.getCenter(ref); opt = { from: 14, lim: [74, 62, 34], gain: [1, 1.02, 1.25, 1.3], soft: 0, T: { op: [40, 80], el: [12, 48], pref: [58, 32], C: [[.62, -.5, .3], [.5, -.7, .2], [.75, -.4, .3]] }, noover: 1 }; }
  else { /* obě ruce po stranách, věc před tělem */ const hw = sz.x / 2, hy = b.min.y + Math.min(H * .42, .09), cz = (b.max.z + b.min.z) / 2, cx = (b.max.x + b.min.x) / 2, T = { op: [10, 70], el: [0, 48], pref: [28, 22] }; opt.T = T; const s = X.AT[id] || [0, -.222 - Math.max(0, H - .2) * .25, -.43 - Math.max(0, hw - .12) * .3], side = m => ({ at: [cx + hw * m, hy, cz], ax: [0, .92, .38], pn: [-m, .16, 0], al: 8, f: .1, zone: [.03, .13, .05], T });
    const I = { q: euler(A, X.R[id] || [0, .16, 0]) }; I.p = V(...s).sub(v.set(cx, hy, cz).applyQuaternion(I.q)); g.M = seat(A, P, side(1)); fromItem(g, I); S2 = side(-1); }
  const f = close(A, toPalm(A, P, g.M), Object.assign(opt, X.OPT[id])); g.f = f; g.b = b; g.ref = ref;
  if (r) { at = X.AT[id] || at; g.q = euler(A, X.R[id] || r); g.p = V(at[0] * A.m, at[1], at[2]).sub(V().copy(ref).applyMatrix4(g.M).applyQuaternion(g.q)); }
  g.two = S2; g.R = g.M; const tail = swap ? pre ? swap.multiply(pre) : swap : pre; if (tail) g.M = g.M.clone().multiply(M4().makeRotationFromQuaternion(tail)); cache.set(key, g); return g;
}
const mirror = s => ({ at: [-s.at[0], s.at[1], s.at[2]], ax: [-s.ax[0], s.ax[1], s.ax[2]], pn: [-s.pn[0], s.pn[1], s.pn[2]], al: s.al, sh: s.sh, f: s.f });
/* druhá ruka: poloha vůči první a vlastní sevření */
function second(B, g) { if (g.L && g.L.cid === B.cid) return g.L; const s = g.two, l = { cid: B.cid }, M = seat(B, g.P, s); l.f = close(B, toPalm(B, g.P, M), { T: s.T, base: s.sh && SH[s.sh] }); l.rel = g.R.clone().multiply(M.invert()); return g.L = l; }
Object.assign(X, { grip, second, kind, seat, KIND: { candles: 'valec', cards: 'stisk', h_hrob: 'valec' }, OPT: {}, AT: { lifej: [0, -.36, -.52], g_sane: [0, -.3, -.55], gnome: [0, -.24, -.42], dart: [0, -.22, -.46] }, R: {}, UP: { candles: .05 }, FLIP: { lighter: 1 }, HLOUB: {}, TOOL, TYC, POSE, PRE, UCHO, OBE, cache, euler, press });
/* ---------- ruce ve hře ---------- */
const AR = Arm('R'), AL = Arm('L'), HIDE = { p: [.27, -.62, -.1], r: [.25, .7, .5] };
const st = { cam: null, t: 0, id: null, m: null, g: null, in: 1, from: null, lid: null, lm: null, lg: null, lin: 1, R: null, L: null, tmp: null, lx: 0, ly: 0, yaw: null, pitch: 0, mv: 0, swm: .5, hug: 0, alone: null, fists: 0, big: 0 };
const boxR = new T3.Group(), boxL = new T3.Group(); boxR.matrixAutoUpdate = boxL.matrixAutoUpdate = false; AR.hold.add(boxR); AL.hold.add(boxL);
/* klíčové snímky: [čas, hodnoty…], mezi nimi hladký přechod */
const kf = (k, K) => { if (k <= K[0][0]) return K[0].slice(1); for (let i = 1; i < K.length; i++) if (k <= K[i][0]) { const a = K[i - 1], b = K[i], e = ease((k - a[0]) / (b[0] - a[0])); return a.slice(1).map((x, j) => x + (b[j + 1] - x) * e); } return K[K.length - 1].slice(1); };
const pose = (A, p, r, f, w) => ({ p: V(p[0] * A.m, p[1], p[2]), q: euler(A, r), f: Array.isArray(f) ? f : SH[f || 'rest'], w: w === undefined ? 1 : w });
/* natočení, při kterém prsty míří daným směrem; roll > 0 stáčí dlaň dolů */
const aimQ = (A, d, roll) => { const z = d.clone().normalize().negate(), x = V().crossVectors(V(0, 1, 0), z).normalize(), y = V().crossVectors(z, x); return Q().setFromRotationMatrix(M4().makeBasis(x, y, z)).multiply(Q().setFromAxisAngle(V(0, 0, 1), roll * A.m)); };
const local = v => st.cam.worldToLocal(v.clone());
const shoulder = A => V(.185 * A.m, -.255, .075);
/* kam dosáhne ruka směrem k bodu ve světě: konec prstů nebo dlaň v dosahu paže */
function toward(A, T, back, max) { const S = shoulder(A), d = local(T).sub(S), L = d.length() || 1; d.multiplyScalar(1 / L); return { d, p: S.addScaledVector(d, Math.min(L - back, max || .5)) }; }
const pulse = (k, a, b) => k < a ? ease(k / a) : k > b ? ease((1 - k) / (1 - b)) : 1;
/* pohyby: k = 0…1, o = parametry; vrací polohu ruky v soustavě kamery a váhu */
const ACT = {
  sahni(A, k, o) { const q = toward(A, o.at, .115), w = pulse(k, .42, .58), s = k < .4 ? blend(SH.rest, SH.open, ease(k / .4)) : blend(SH.open, o.shape ? SH[o.shape] : SH.cup, cl((k - .4) / .16, 0, 1)); return { p: q.p.add(V(0, Math.sin(Math.min(1, k * 2) * Math.PI) * .03, 0)), q: aimQ(A, q.d, o.roll === undefined ? .75 : o.roll), f: s, w }; },
  stisk(A, k, o) { const push = k > .4 && k < .6 ? Math.sin((k - .4) / .2 * Math.PI) * .022 : 0, q = toward(A, o.at, .2 - push, .47 + push); return { p: q.p, q: aimQ(A, q.d, .42), f: SH.point, w: pulse(k, .38, .62) }; },
  klika(A, k, o) { const q = toward(A, o.at, .1), t = cl((k - .38) / .26, 0, 1), pull = (o.pull || 0) * ease(cl((k - .5) / .3, 0, 1)); return { p: q.p.addScaledVector(q.d, -pull).add(V(0, -.035 * ease(t), 0)), q: aimQ(A, q.d, 1.15 - (o.turn || .5) * ease(t)), f: k < .3 ? SH.open : blend(SH.open, SH.hook, cl((k - .3) / .12, 0, 1)), w: pulse(k, .34, .72) }; },
  otoc(A, k, o) { const q = toward(A, o.at, .13), t = cl((k - .35) / .35, 0, 1); return { p: q.p, q: aimQ(A, q.d, .9 + Math.sin(t * Math.PI * 2) * .5), f: SH.pinch, w: pulse(k, .3, .74) }; },
  klepat(A, k, o) { const q = toward(A, o.at, .1, .46), t = cl((k - .24) / .5, 0, 1), hit = Math.abs(Math.sin(t * Math.PI * 3)); return { p: q.p.addScaledVector(q.d, -.075 * (1 - hit)).add(V(0, .03, 0)), q: aimQ(A, q.d, -.2).multiply(Q().setFromAxisAngle(V(1, 0, 0), .55 + hit * .42)), f: SH.fist, w: pulse(k, .2, .8) }; },
  hladit(A, k, o) { const q = toward(A, o.at, .13, .52), t = cl((k - .2) / .6, 0, 1); return { p: q.p.add(V(Math.sin(t * Math.PI * 4) * .07 * A.m, 0, 0)), q: aimQ(A, q.d, 1.35), f: SH.cup, w: pulse(k, .18, .82) }; },
  podat(A, k) { const e = Math.sin(cl((k - .15) / .7, 0, 1) * Math.PI); return pose(A, [.07, -.15 + e * .02, -.4 - e * .16], [.22, .2, -1.1], 'cup', pulse(k, .25, .75)); },
  hrat(A, k) { const t = k * 2.6, b = Math.sin(t * 9) * .008; return pose(A, [.105, -.19 + b * .6, -.42 + Math.sin(t * 3) * .02], [.28 + b * 4, .62, 1.35], 'open', pulse(k, .14, .86)); },
  mnout(A, k) { const s = Math.sin(k * 34) * .035 * A.m; return pose(A, [.055, -.2 + s * .3, -.36 + s], [1.05, .25, A.m > 0 ? .25 : -.1], 'flat', pulse(k, .15, .85)); },
  mavat(A, k) { return pose(A, [.23, -.07, -.44], [.15 + Math.sin(k * 24) * .28, 1.25, .1], 'open', pulse(k, .24, .78)); },
  tlacit(A, k) { const e = Math.sin(k * 18) * .012; return pose(A, [.17, -.16, -.47 + e], [.08, .95, .5], 'open', pulse(k, .12, .88)); },
  obejmout(A, k, o) { const b = Math.sin(st.t * 1.7) * .004; return pose(A, [A.m > 0 ? .17 : .13, (A.m > 0 ? -.3 : -.24) + b, -.4], [1.22, .08, A.m > 0 ? .2 : -.1], 'cup', o.w); },
  strazit(A, k, o) { const b = Math.sin(st.t * 3.1 + A.m) * .008; return pose(A, [.155, -.185 + b, A.m > 0 ? -.33 : -.4], [.55, .75, .15], 'fist', o.w); },
  rana(A, k) { const [x, y, z, yaw, pit, rol, w] = kf(k, [[0, .155, -.185, -.33, .55, .75, .15, 1], [.18, .2, -.19, -.24, .3, .8, 0, 1], [.42, .02, -.075, -.62, .2, .1, .9, 1], [.52, .02, -.075, -.62, .2, .1, .9, 1], [1, .155, -.185, -.33, .55, .75, .15, 1]]); return pose(A, [x, y, z], [yaw, pit, rol], 'fist', w); },
  hrabat(A, k) { const c = (k + (A.m > 0 ? 0 : .5)) % 1, [y, z, pit] = kf(c, [[0, -.2, -.42, -.35], [.3, -.31, -.56, -.75], [.62, -.27, -.33, .3], [1, -.2, -.42, -.35]]); return pose(A, [.115, y, z], [.2, pit, 1.05], 'cup', 1); },
  skrabat(A, k, o) { const q = toward(A, o.at, o.back || .17, .52), up = V(0, 1, 0); return { p: q.p.add(V(Math.sin(st.t * 13) * .055, Math.cos(st.t * 6.5) * .03, 0)), q: aimQ(A, q.d, .5 + Math.sin(st.t * 13) * .16), f: null, w: 1, up }; },
  drzet(A, k, o) { const q = toward(A, o.at, .12, .5); q.p.x -= .1; return { p: q.p, q: aimQ(A, q.d, .2), f: SH.flat, w: pulse(k, .1, .9) }; },
  nest(A, k, o) { return { p: V(o.x * A.m + o.cx, o.y, o.z), q: euler(A, [-.06, .02, -.42]), f: SH.cup, w: o.w }; },
};
/* věci, které existují jen na chvíli v ruce */
X.make = id => { if (id === '~lahev') { const g = Models.make('bottle', 'hand', { shadow: false }); g.scale.setScalar(.62); const o = new T3.Group(); o.add(g); return o; } const mk = (g, c, r, e) => new T3.Mesh(g, Gfx.mat(new T3.MeshStandardMaterial(Object.assign({ color: c, roughness: r }, e)), 'hand')), o = new T3.Group();
  if (id === '~karta') { o.add(mk(Items.rbox(.0856, .054, .0014, .0006), 0x2f6fb0, .4)); return o; }
  if (id === '~bankovka') { o.add(mk(new T3.BoxGeometry(.158, .074, .0012), 0xffffff, .85, { map: note() })); return o; }
  if (id === '~sirka') { const s = mk(new T3.BoxGeometry(.0025, .058, .0025), 0xd9bb84, .8); s.position.y = .029; o.add(s); const f = new T3.Sprite(new T3.SpriteMaterial({ map: flameT(), transparent: true, depthWrite: false, fog: false, blending: T3.AdditiveBlending })); f.scale.set(.03, .05, 1); f.position.y = .075; o.add(f); o.fire = f; return o; }
  return id === '~mobil' ? X.phone() : Items.make(id, 'hand'); };
let nT = null, fT = null; const tex = (w, h, d, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; d(c.getContext('2d')); const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; return t; };
/* smyšlená bankovka, žádná podoba skutečných peněz */
const note = () => nT || (nT = tex(256, 120, g => { const a = g.createLinearGradient(0, 0, 256, 120); a.addColorStop(0, '#9cb58d'); a.addColorStop(.5, '#d8d2ae'); a.addColorStop(1, '#8aa796'); g.fillStyle = a; g.fillRect(0, 0, 256, 120); g.strokeStyle = '#4e6b52'; g.lineWidth = 1; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(196, 60, 6 + i * 2.1, 0, 7); g.stroke(); } g.lineWidth = 3; g.strokeRect(6, 6, 244, 108); g.fillStyle = '#35503c'; g.font = '700 46px Asap, sans-serif'; g.fillText('500', 18, 58); g.font = '15px Asap, sans-serif'; g.fillText('pět set korun', 20, 96); }));
const flameT = () => fT || (fT = tex(64, 96, g => { const a = g.createRadialGradient(32, 62, 2, 32, 58, 34); a.addColorStop(0, '#fff6cf'); a.addColorStop(.35, '#ffc04a'); a.addColorStop(.7, 'rgba(255,110,20,.45)'); a.addColorStop(1, 'rgba(255,60,0,0)'); g.fillStyle = a; g.beginPath(); g.moveTo(32, 0); g.quadraticCurveTo(62, 58, 32, 94); g.quadraticCurveTo(2, 58, 32, 0); g.fill(); }));
/* telefon s kresleným displejem; stránku plní hra */
let ph = null; X.phone = () => { if (ph) return ph; ph = new T3.Group(); const mt = (c, r) => Gfx.mat(new T3.MeshStandardMaterial({ color: c, roughness: r, metalness: .1 }), 'hand'); ph.add(new T3.Mesh(Items.rbox(.0745, .154, .0088, .0085), mt(0x101216, .32))); const lens = new T3.Mesh(Items.rbox(.021, .042, .0022, .006), mt(0x050608, .15)); lens.position.set(.02, .046, -.0052); ph.add(lens); const cv = document.createElement('canvas'); cv.width = 288; cv.height = 600; ph.cv = cv; ph.tex = new T3.CanvasTexture(cv); ph.tex.encoding = T3.sRGBEncoding; ph.tex.anisotropy = 4; const s = new T3.Mesh(new T3.PlaneGeometry(.0695, .148), new T3.MeshBasicMaterial({ map: ph.tex, fog: false, toneMapped: false })); s.position.z = .00455; s.userData.soft = 1; ph.add(s); ph.scr = s; return ph; };
POSE['~mobil'] = { at: [.115, -.125, -.37], r: [.2, -.3, .1], R: { at: [.004, -.012, 0], ax: [0, 1, 0], pn: [0, 0, 1], al: 12, f: .1, zone: [.05, .15, .05] } };
POSE.nozN = POSE.nozD = { at: [.15, -.13, -.42], r: [.06, .02, 0], R: { at: [0, -.075, .078], ax: [0, .88, -.48], pn: [-.85, 0, -.55], al: 14, sh: 'spoust' } };
TYC['spade:kop'] = [.12, -.3, [-.3, -.26, -.9], [.3, .95, 0]]; X.AT['spade:kop'] = [.25, -.19, -.26]; X.KIND['~lahev'] = 'valec'; X.UP['~lahev'] = .1; X.UP.boombox = .237; X.HLOUB['~sirka'] = .008; X.HLOUB['~bankovka'] = .03;
/* pohyb celé věci (i s oběma rukama) kolem bodu před tělem */
function turn(o, A, piv, r, d) { const q = euler(A, r), c = V(piv[0] * A.m, piv[1], piv[2]); o.p.sub(c).applyQuaternion(q).add(c).add(tA.set(d[0] * A.m, d[1], d[2])); o.q.premultiply(q); }
const DIG = [[0, .06, .56, -.1, -.55, -.5, .08], [.16, -.02, .05, -.04, 0, 0, 0], [.34, -.1, -.14, -.22, 0, 0, 0], [.42, -.1, -.16, -.22, 0, 0, 0], [.68, .03, .6, -.02, .1, 0, -.03], [.82, .03, .64, .02, .22, 0, -.05], [1, .06, .56, -.1, -.55, -.5, .08]];
/* sníh na lopatě */
function snow(w) { if (!w) { if (st.sn) st.sn.visible = false; return; } if (!st.m) return; if (!st.sn) { const G = new T3.IcosahedronGeometry(1, 4), P = G.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = 1 + .16 * Math.sin(x * 5.1 + z * 3.3) * Math.cos(z * 4.7 - y * 2.9) + .07 * Math.sin(x * 13 + 1) * Math.sin(z * 11 + y * 9); P.setXYZ(i, x * r, Math.max(-.25, y) * r, z * r); } G.computeVertexNormals(); st.sn = new T3.Mesh(G, new T3.MeshStandardMaterial({ color: 0xf3f7fb, roughness: .92 })); st.sn.userData.soft = 1; } if (st.sn.parent !== st.m) { /* list je na tom konci, který je širší */
    st.sn.removeFromParent(); const P = cloud(st.m), n = P.length / 3, lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], P[i * 3 + k]); hi[k] = Math.max(hi[k], P[i * 3 + k]); } const L = [0, 1, 2].sort((a, b) => hi[b] - lo[b] - hi[a] + lo[a])[0], O = [0, 1, 2].filter(k => k !== L), len = hi[L] - lo[L];
    const end = s => { const c = [0, 0, 0], a = [9, 9, 9], b = [-9, -9, -9]; let m = 0; for (let i = 0; i < n; i++) if ((s > 0 ? hi[L] - P[i * 3 + L] : P[i * 3 + L] - lo[L]) < len * .24) { m++; for (let k = 0; k < 3; k++) { c[k] += P[i * 3 + k]; a[k] = Math.min(a[k], P[i * 3 + k]); b[k] = Math.max(b[k], P[i * 3 + k]); } } return { c: c.map(x => x / Math.max(1, m)), r: b.map((x, k) => x - a[k]) }; }, e1 = end(1), e2 = end(-1), e = Math.max(...O.map(k => e1.r[k])) > Math.max(...O.map(k => e2.r[k])) ? e1 : e2, N = e.r[O[0]] < e.r[O[1]] ? O[0] : O[1], W = O[0] === N ? O[1] : O[0];
    const nn = V().setComponent(N, 1); st.m.updateMatrixWorld(true); st.cam.updateMatrixWorld(true); const up = nn.clone().transformDirection(st.m.matrixWorld).applyQuaternion(st.cam.getWorldQuaternion(Q()).invert()).y < 0 ? -1 : 1, z = V().setComponent(L, 1), y = nn.multiplyScalar(up), x = V().crossVectors(y, z); st.sn.quaternion.setFromRotationMatrix(M4().makeBasis(x, y, z)); st.sn.position.set(...e.c).addScaledVector(y, .012); st.snS = [e.r[W] * .56, len * .16]; st.m.add(st.sn); } st.sn.visible = true; st.sn.scale.set(st.snS[0] * w, .1 * w, st.snS[1] * w); }
/* kam na velké věci patří ruce: úzkou drží ze stran v nejširším místě, širokou zespodu za přední hranu; vše v osách pohledu, y od spodku věci */
function hold(b) { const m = b.g.children[0], ok = m && has(m); if (ok && st.bigM === m && st.bigR === b.r) return st.bigH; const z1 = b.hd, d = { w: Math.min(b.hw, .34), y: Math.min(.3, b.hh * .8), z: z1 - .06, un: b.hw > .3 }; if (!ok) return d; st.bigM = m; st.bigR = b.r; const P = cloud(b.g), n = P.length / 3, c = Math.cos(b.r || 0), s = Math.sin(b.r || 0), N = 14, L = Array.from({ length: N }, () => [0, 0, -9, 0]); let lo = 9, hi = -9, front = -9; const pt = []; for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], X1 = x * c + z * s, Z1 = z * c - x * s; pt.push([X1, y, Z1]); lo = Math.min(lo, y); hi = Math.max(hi, y); front = Math.max(front, Z1); }
  const top = Math.min(hi - lo, .5), st1 = top / N; for (const [x, y, z] of pt) { const k = Math.floor((y - lo) / st1); if (k >= 0 && k < N && z > front - .34) { const q = L[k]; q[3]++; if (Math.abs(x) > q[0]) { q[0] = Math.abs(x); q[1] = z; } q[2] = Math.max(q[2], z); } }
  let best = null, bs = -9; L.forEach((q, k) => { if (q[3] < 4) return; const e = q[0] - Math.abs((k + .5) / N - .42) * .09; if (e > bs) { bs = e; best = k; } }); if (best === null) return st.bigH = d; const q = L[best], w = q[0]; return st.bigH = w < .31 ? { w, y: lo + (best + .5) * st1, z: Math.min(front - .05, Math.max(front - .24, q[1])), un: false } : { w: .25, y: lo, z: L[0][2] > -8 ? Math.max(L[0][2], front - .1) : front, un: true }; }
function mix2(o, a) { if (!a || a.w <= 0) return o; const w = Math.min(1, a.w); o.p.lerp(a.p, w); o.q.slerp(a.q, w); if (a.f) o.f = blend(o.f, a.f, w); return o; }
const has = g => { let n = 0; g.traverse(q => { if (q.isMesh) n = 1; }); return n; };
X.init = cam => { st.cam = cam; cam.add(AR.G, AL.G); };
X.wearAll = cid => { if (AR.cid !== cid) { cache.clear(); st.g = st.lg = null; } wear(AR, cid); wear(AL, cid); };
/* spustit pohyb: side R, L, B (obě) nebo nic = ta ruka, která je volná */
X.go = (n, o, d, side) => { o = o || {}; const run = s => { st[s] = { n, o, t: 0, d: d || .6 }; }; if (side === 'B') { run('R'); run('L'); return 'B'; } const s = side || (st.id && !st.tmp ? st.lid ? 'R' : 'L' : 'R'); run(s); return s; };
X.busy = s => !!(s ? st[s] : st.R || st.L);
/* věc vzatá do ruky přiletí z místa, kde ležela */
X.from = v => { st.from = v ? v.clone() : null; st.fromT = .7; };
/* věc jen na chvíli: napít se, sníst, podat */
X.temp = (id, how, d) => { st.tmp = { id, how, t: 0, d: d || 1.4 }; };
/* místo dlaně ve světě, kam letí sebrané věci */
X.palm = o => { const A = st.L ? AL : AR; if (!A.G.visible || !st.cam) return null; o = o || V(); o.set(-A.m * .05, 0, -.09).applyQuaternion(A.q).add(A.p); return st.cam.localToWorld(o); };
/* svítící konec baterky ve světě */
X.lens = o => { const A = st.lid === 'torch' ? AL : st.id === 'torch' ? AR : null; if (!A || !A.G.visible) return null; o.set(0, .027, .11).applyMatrix4(A === AL ? boxL.matrix : boxR.matrix).applyQuaternion(A.q).add(A.p); return st.cam.localToWorld(o); };
X.item = () => st.m; X.st = st; X.arms = { R: AR, L: AL };
function swap(side, id) { const b = side === 'R' ? boxR : boxL; while (b.children.length) b.remove(b.children[0]); if (!id) return null; const m = X.make(id.split(':')[0]); b.add(m); return m; }
X.update = (dt, s) => {
  if (!st.cam) return; st.t += dt; const P = s.P; let tmp = st.tmp; if (tmp && (tmp.t += dt / tmp.d) >= 1) tmp = st.tmp = null;
  /* setrvačnost pohledu a rytmus chůze */
  if (st.yaw === null || dt <= 0) { st.yaw = P.yaw; st.pitch = P.pitch; } const dy = Math.atan2(Math.sin(P.yaw - st.yaw), Math.cos(P.yaw - st.yaw)), dp = P.pitch - st.pitch; st.yaw = P.yaw; st.pitch = P.pitch; const kl = Math.min(1, dt * 9); st.lx += (cl(dy / Math.max(dt, .004) * .012, -.05, .05) - st.lx) * kl; st.ly += (cl(dp / Math.max(dt, .004) * .012, -.04, .04) - st.ly) * kl; st.mv += ((s.moving ? s.run ? 1.7 : 1 : 0) - st.mv) * Math.min(1, dt * 7);
  const bx = Math.sin(P.bob * 1.85) * .007 * st.mv + st.lx, by = -Math.abs(Math.sin(P.bob * 1.85)) * .009 * st.mv + Math.sin(st.t * 1.5) * .0022 - st.ly - (s.run ? .02 * Math.min(1, st.mv) : 0);
  /* pravá ruka: věc, kterou hráč drží */
  const wk = s.work, id = s.off ? null : tmp ? tmp.id : wk && wk.k === 'dig' && s.id === 'spade' ? 'spade:kop' : s.id, left = s.torch || s.phone || wk && wk.k === 'asm';
  if (id !== st.id) { const same = id && st.id && id.split(':')[0] === st.id.split(':')[0]; st.id = id; st.g = null; if (!same) { st.m = swap('R', id); st.in = 0; if (!(st.fromT > 0)) st.from = null; } } st.fromT = Math.max(0, (st.fromT || 0) - dt);
  if (st.m && (!st.g || st.alone !== !!left && st.g.cid === AR.cid) && AR.ready && has(st.m)) { const p0 = st.m.parent; p0.remove(st.m); st.m.updateMatrixWorld(true); st.g = grip(AR, id, st.m, !!left); st.g.cid = AR.cid; st.alone = !!left; p0.add(st.m); p0.matrix.copy(st.g.M); p0.matrixWorldNeedsUpdate = true; }
  const lid = s.off ? null : s.torch ? 'torch' : s.phone ? '~mobil' : null; if (lid !== st.lid) { st.lid = lid; st.lg = null; st.lin = 0; st.lm = swap('L', lid); } if (st.lm && !st.lg && AL.ready && has(st.lm)) { boxL.remove(st.lm); st.lm.updateMatrixWorld(true); st.lg = grip(AL, lid, st.lm, true); boxL.add(st.lm); boxL.matrix.copy(st.lg.M); boxL.matrixWorldNeedsUpdate = true; }
  if (st.m && st.m.fire) { st.m.fire.scale.set(.028 + Math.sin(st.t * 31) * .003, .05 + Math.sin(st.t * 23) * .005, 1); }
  st.in = Math.min(1, st.in + dt * (st.from ? 2.1 : 3.4)); st.lin = Math.min(1, st.lin + dt * 3.6);
  const g = st.g, o = { p: V(HIDE.p[0], HIDE.p[1], HIDE.p[2]), q: euler(AR, HIDE.r), f: SH.rest.slice() }, l = { p: V(-HIDE.p[0], HIDE.p[1], HIDE.p[2]), q: euler(AL, HIDE.r), f: SH.rest.slice() }; AR.pole = AL.pole = AR.sh = AL.sh = null; AR.str = AL.str = 0; let vr = false, vl = false;
  if (g) { vr = true; const e = ease(st.in); if (e < 1 && st.from) { const w = toward(AR, st.from, .115); o.p.copy(w.p).lerp(g.p, e); o.q.copy(aimQ(AR, w.d, .75)).slerp(g.q, e); } else { o.p.copy(g.p).add(tA.set(.03 * (1 - e), -.3 * (1 - e), .06 * (1 - e))); o.q.copy(g.q); if (e < 1) o.q.premultiply(qA.setFromAxisAngle(ax.set(1, 0, 0), -.6 * (1 - e))); } o.f = g.f; AR.pole = g.pole || null; }
  /* držení se hýbe s prací */
  if (g && s.charge > 0) turn(o, AR, [.2, -.3, -.1], [.1 * s.charge, .75 * s.charge, 0], [.05 * s.charge, .1 * s.charge, .12 * s.charge]);
  if (s.swing > 0) { if (!(st.sw > 0)) { st.swm = Math.max(s.swing, .3); st.fists++; } const k = 1 - cl(s.swing / st.swm, 0, 1); if (g) { const gun = st.id === 'airgun' || st.id === 'sling' || st.id === 'spray' || st.id === 'ext', two = g.k === 'tyc', stab = st.id === 'knife' || st.id === 'spear'; if (gun) { const r = Math.exp(-k * 9); turn(o, AR, [.1, -.3, 0], [0, .1 * r, 0], [0, .006 * r, .05 * r - (st.id === 'spray' || st.id === 'ext' ? .08 * pulse(k, .2, .7) : 0)]); } else if (stab) { const [d, y] = kf(k, [[0, 0, 0], [.25, .1, .03], [.45, -.26, .03], [.6, -.26, .03], [1, 0, 0]]); turn(o, AR, [.1, -.2, -.3], [0, 0, 0], [-.05 * (d < 0 ? 1 : 0), y, d]); } else if (wk && wk.k === 'chop' || two) { const [r, x, y, z] = kf(k, [[0, 0, 0, 0, 0], [.34, .7, -.08, .1, -.02], [.52, -1.05, -.2, .1, -.16], [.64, -1.05, -.2, .1, -.16], [1, 0, 0, 0, 0]]); turn(o, AR, [.12, -.32, -.18], [r < 0 ? -r * .22 : 0, r, 0], [x, y, z]); } else { const [yw, r, x, y, z] = kf(k, [[0, 0, 0, 0, 0, 0], [.28, -.26, .5, .03, .06, .05], [.5, .5, -.78, -.12, .06, -.14], [.62, .5, -.78, -.12, .06, -.14], [1, 0, 0, 0, 0, 0]]); turn(o, AR, [.2, -.3, -.12], [yw, r, 0], [x, y, z]); } } else mix2(st.fists % 2 ? o : l, ACT.rana(st.fists % 2 ? AR : AL, k)), st.fists % 2 ? vr = true : vl = true; } st.sw = s.swing;
  if (wk && g) { if (wk.k === 'dig') { /* zabodnout, nabrat, zvednout a odhodit doprava */ st.dig = Math.min(1, (st.dig || 0) + dt * 4); const [y, p, z, yw, rl, x] = kf(wk.p, DIG).map(n => n * ease(st.dig)); turn(o, AR, [.05, -.3, -.3], [yw, p, rl], [x, y, z]); snow(st.dig > .9 && wk.p > .36 && wk.p < .97 ? Math.min(1, (wk.p - .36) * 12) : 0); } else if (wk.k === 'pour') { st.pr = Math.min(1, (st.pr || 0) + dt * 2.4); } } if (!(wk && wk.k === 'dig')) { st.dig = 0; snow(0); } if (!(wk && wk.k === 'pour')) st.pr = Math.max(0, (st.pr || 0) - dt * 3); if (g && st.pr > 0) { const e = ease(st.pr); turn(o, AR, [.2, -.2, -.44], [.15 * e, -.95 * e, .25 * e], [-.1 * e, .05 * e + Math.sin(st.t * 5) * .003, -.05 * e]); }
  if (tmp) { const k = tmp.t; if (tmp.how === 'pit') { const [x, y, z, r] = kf(k, [[0, 0, 0, 0, 0], [.3, -.075, .075, .15, .95], [.7, -.075, .085, .15, 1.25], [1, 0, -.1, 0, 0]]); o.p.add(tA.set(x, y, z)); turn(o, AR, [o.p.x, o.p.y, o.p.z], [0, r, 0], [0, 0, 0]); } else if (tmp.how === 'jist') { const q = Math.sin(cl(k * 1.15, 0, 1) * Math.PI * 2 - Math.PI / 2) * .5 + .5; o.p.lerp(tA.set(.075, -.165, -.2), ease(q) * .92); turn(o, AR, [o.p.x, o.p.y, o.p.z], [.2 * q, .3 * q, 0], [0, 0, 0]); } else if (tmp.how === 'podat') { const e = Math.sin(cl(k, 0, 1) * Math.PI); o.p.add(tA.set(-.05 * e, .03 * e, -.17 * e)); } if (k > .9) o.p.y -= (k - .9) * 2.2; }
  /* levá ruka: druhá strana věci, baterka nebo telefon */
  const free = !left, pair = g && g.two && free && !tmp && AL.ready; let rel = null; if (pair) { rel = second(AL, g).rel; vl = true; }
  if (st.lg) { vl = true; const e = ease(st.lin); l.p.copy(st.lg.p); l.p.y -= .32 * (1 - e); l.q.copy(st.lg.q); l.f = st.lg.f; }
  /* krátké pohyby */
  for (const S of ['R', 'L']) { const a = st[S], A = S === 'R' ? AR : AL, b = S === 'R' ? o : l; if (a) { a.t += dt / a.d; if (a.t >= 1) { st[S] = null; } else { a.c = ACT[a.n](A, a.t, a.o); if (S === 'R') { vr = true; mix2(b, a.c.f && g ? Object.assign({}, a.c, { f: null }) : a.c); } else vl = true; } } }
  /* trvalé pohyby */
  st.hug += ((s.hug ? 1 : 0) - st.hug) * Math.min(1, dt * 6); if (st.hug < .02 && !s.hug) st.hug = 0; if (st.hug) { mix2(o, ACT.obejmout(AR, 0, { w: ease(st.hug) })); vr = true; AR.pole = [1, -.45, -.25]; } boxR.visible = st.hug < .3;
  st.gd = cl((st.gd || 0) + (s.fight && !g ? dt : -dt) * 4, 0, 1); if (st.gd > 0 && !(s.swing > 0 && st.fists % 2)) { mix2(o, ACT.strazit(AR, 0, { w: st.gd })); vr = true; }
  if (wk && wk.k === 'dig' && !g) { mix2(o, ACT.hrabat(AR, wk.p)); vr = true; } if (wk && wk.k === 'ice') { const c = ACT.skrabat(AR, 0, { at: wk.at, back: g ? .2 : .19 }); if (!g) c.f = SH.flat; mix2(o, c); vr = true; } if (wk && wk.k === 'asm') { const c = toward(AR, wk.at, .24, .44), j = Math.sin(st.t * (st.id === 'h_drill' ? 90 : 9)); mix2(o, { p: c.p.add(V(.02, .02 + (st.id === 'h_drill' ? j * .0012 : 0), 0)), q: st.id === 'h_drill' && g ? g.q.clone() : aimQ(AR, c.d, .4 + (st.id === 'h_drill' ? 0 : j * .5)), f: null, w: 1 }); }
  if (s.big) { st.big = Math.min(1, st.big + dt * 5); const h = hold(s.big), w = ease(st.big), cy = Math.cos(P.yaw), sy = Math.sin(P.yaw), tilt = Q().setFromAxisAngle(V(1, 0, 0), -P.pitch), at = (A, x) => { const z = h.z + (h.un ? .035 : 0), y = h.y - (h.un ? .028 : 0), g = s.big.g.position, p = local(tB.set(g.x + x * cy + z * sy, g.y + y, g.z - x * sy + z * cy)); const q = tilt.clone().multiply(euler(A, h.un ? [.05, .1, -1.42] : [-.06, .02, -.42])); /* dlaň se opře o věc, zápěstí je za ní */ p.add(V(h.un ? 0 : A.m * .024, 0, h.un ? .02 : .085).applyQuaternion(tilt)); return { p, q, f: h.un ? SH.flat : SH.cup, w }; }; mix2(o, at(AR, h.w)); mix2(l, at(AL, -h.w)); /* ramena drží s tělem, ne s pohledem */ for (const A of [AR, AL]) { A.sh = V(.2 * A.m, -.2, .17).applyQuaternion(tilt); A.str = .3; A.pole = V(.62 * A.m, -.8, .3).applyQuaternion(tilt).toArray(); A.pole[0] *= A.m; } vr = vl = true; } else st.big = 0;
  o.p.x += bx; o.p.y += by; AR.p.copy(o.p); AR.q.copy(o.q); AR.f = o.f;
  if (rel) { mA.compose(o.p, o.q, one).multiply(rel); mA.decompose(l.p, l.q, tD); l.f = g.L.f; if (g.k === 'tyc') AL.pole = [.8, -.7, .1]; } else { l.p.x += bx; l.p.y += by * .9; }
  /* klička rádia: levá ruka krouží s ní */ if (wk && wk.k === 'klika' && g && st.m && st.m.klika) { st.kl = (st.kl || 0) + dt * 10.5; const a = st.kl, y = .048 * Math.cos(a), z = .048 * Math.sin(a), k = st.m.klika.position, at = V(k.x - .05, k.y + y * .8, k.z + z * .8).applyMatrix4(boxR.matrix).applyQuaternion(o.q).add(o.p), h = toward(AL, st.cam.localToWorld(at), .118); st.m.klika.rotation.x = a; l.p.copy(h.p); l.q.copy(aimQ(AL, h.d, .85)); l.f = SH.pinch; vl = true; AL.pole = [.8, -.7, .1]; }
  if (st.L && st.L.c) mix2(l, st.lg ? Object.assign({}, st.L.c, { f: null }) : st.L.c); if (st.hug) { mix2(l, ACT.obejmout(AL, 0, { w: ease(st.hug) })); vl = true; AL.pole = [1, -.45, -.25]; } if (st.gd > 0 && !(s.swing > 0 && !(st.fists % 2)) && !st.lg) { mix2(l, ACT.strazit(AL, 0, { w: st.gd })); vl = true; } if (wk && wk.k === 'dig' && !g) { mix2(l, ACT.hrabat(AL, wk.p)); vl = true; } if (wk && wk.k === 'asm') { mix2(l, ACT.drzet(AL, .5, { at: wk.at })); vl = true; } boxL.visible = st.hug < .3;
  AL.p.copy(l.p); AL.q.copy(l.q); AL.f = l.f;
  AR.G.visible = vr && !s.off && AR.ready && (!st.id || !!g || !!st.R || !!s.big); AL.G.visible = vl && !s.off && AL.ready; if (AR.G.visible) bones(AR); if (AL.G.visible) bones(AL);
};
Object.assign(X, { Arm, wear, bones, cloud, toPalm, close, finger, thumb, shape, blend, gap, loc, V, Q, M4, SKIN, RF, RT });
return X;
})();
