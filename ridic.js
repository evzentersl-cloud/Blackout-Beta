/* Posádka auta: řidič i spolujezdci sedí na sedadlech, ruce drží věnec volantu, řadí a tahají ruční brzdu, nohy mačkají pedály.
   Z místa řidiče se kreslí stejné tělo bez hlavy a s podrobnými rukama. Kostru dopočítává jednoduchá inverzní kinematika. */
(function () {
'use strict';
const T3 = THREE, V3 = T3.Vector3, Qt = T3.Quaternion, PI = Math.PI, X = {}, E = new T3.Euler(), cl = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), v3 = (x, y, z) => new V3(x, y, z);
let K = null, G = null;
/* ---------- kostra ---------- */
const BONES = ['Hips', 'Abdomen', 'Torso', 'Chest', 'Neck', 'Head', 'ShoulderL', 'UpperArmL', 'LowerArmL', 'HandL', 'ShoulderR', 'UpperArmR', 'LowerArmR', 'HandR', 'UpperLegL', 'LowerLegL', 'FootL', 'UpperLegR', 'LowerLegR', 'FootR'];
const q1 = new Qt(), q2 = new Qt(), a1 = v3(), a2 = v3(), a3 = v3(), a4 = v3(), X1 = v3(), Y1 = v3(), Z1 = v3(), M4 = new T3.Matrix4(), W1 = v3();
function rig(g) { if (g.ik) return g.ik; const r = g.rig, k = g.ik = { r, P: r.bones.map(() => v3()), o: r.bones.map(b => b.position.clone()) }; k.o[r.idx.Hips].copy(r.hip); for (const s of ['L', 'R']) k['g' + s] = People.grip(r, s); return k; }
/* natažení kosti jen do délky: paže v pohledu z očí dosáhne na volant a přitom neztloustne */
const Sa = new T3.Matrix4(), Sb = new T3.Matrix4(), Ta = new T3.Matrix4(), one = v3(1, 1, 1), stretch = (m, u, k) => { const a = k - 1; return m.set(1 + a * u.x * u.x, a * u.x * u.y, a * u.x * u.z, 0, a * u.y * u.x, 1 + a * u.y * u.y, a * u.y * u.z, 0, a * u.z * u.x, a * u.z * u.y, 1 + a * u.z * u.z, 0, 0, 0, 0, 1); };
function longer(k, S, as, hs) {
  const B = k.r.bones, I = k.r.idx, L = ['UpperArm' + S, 'LowerArm' + S, 'Hand' + S].map(n => I[n]), u1 = k.o[L[1]].clone().normalize(), u2 = k.o[L[2]].clone().normalize(), m = L.map(i => B[i]); for (const b of m) { b.matrixAutoUpdate = as === 1; b.matrixWorldNeedsUpdate = true; }
  if (as === 1) { m[2].scale.setScalar(hs); return; }
  m[0].matrix.compose(m[0].position, m[0].quaternion, one).multiply(stretch(Sa, u1, as)); m[1].matrix.copy(stretch(Sb, u1, 1 / as)).multiply(Ta.compose(a1.copy(k.o[L[1]]).multiplyScalar(as), m[1].quaternion, one)).multiply(stretch(Sa, u2, as)); m[2].matrix.copy(stretch(Sb, u2, 1 / as)).multiply(Ta.compose(a1.copy(k.o[L[2]]).multiplyScalar(as), m[2].quaternion, a2.set(hs, hs, hs)));
}
const basis = (q, x, y, z) => q.setFromRotationMatrix(M4.makeBasis(x, y, z));
/* osa vložená do otočení: kolik se kost kroutí kolem vlastní délky */
const twist = q => 2 * Math.atan2(q.x, q.w), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
/* p: hip [x, y, z], hips, abd, tor, chest, neck, head [náklon, otočení, úklon], sh (vysunutí ramen), aL/aR { w, F, N, pole, c, th, i }, lL/lR { a, pole, f }, arm (měřítko paží), hs (měřítko dlaně) */
X.solve = (g, p) => {
  const k = rig(g), r = k.r, I = r.idx, d = r.d, B = r.bones, P = k.P, rot = (n, a) => d[I[n]].setFromEuler(E.set(a[0], a[1] || 0, a[2] || 0, 'YXZ')), at = n => { const i = I[n], q = r.pa[i]; return P[i].copy(k.o[i]).applyQuaternion(q1.copy(d[q]).multiply(r.rest[q])).add(P[q]); };
  rot('Hips', p.hips); rot('Abdomen', p.abd); rot('Torso', p.tor); rot('Chest', p.chest); rot('Neck', p.neck); rot('Head', p.head); P[I.Hips].set(p.hip[0], p.hip[1], p.hip[2]); at('Abdomen'); at('Torso'); at('Chest'); at('Neck'); at('Head');
  const as = p.arm || 1; for (const S of ['L', 'R']) {
    const s = S === 'L' ? r.left : -r.left, t = p['a' + S], iu = I['UpperArm' + S], il = I['LowerArm' + S], ih = I['Hand' + S], is = I['Shoulder' + S]; d[is].copy(d[I.Chest]).multiply(q2.setFromEuler(E.set(0, -s * (p.sh || 0), s * (p.up || 0), 'YXZ'))); at('Shoulder' + S); const O = at('UpperArm' + S), l1 = k.o[il].length() * as, l2 = k.o[ih].length() * as;
    /* loket */ const D = a1.copy(t.w).sub(O); let L = D.length(); D.divideScalar(L); L = cl(L, Math.abs(l1 - l2) + .02, (l1 + l2) * .995); const a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(1e-6, l1 * l1 - a * a)), pl = a2.copy(t.pole); pl.addScaledVector(D, -pl.dot(D)).normalize(); const el = a3.copy(O).addScaledVector(D, a).addScaledVector(pl, h), wr = W1.copy(O).addScaledVector(D, L);
    const d1 = a4.copy(el).sub(O).normalize(), d2 = a1.copy(wr).sub(el).normalize(); X1.copy(d1).multiplyScalar(s); Z1.copy(d2).addScaledVector(d1, -d2.dot(d1)).normalize(); Y1.crossVectors(Z1, X1); basis(d[iu], X1, Y1, Z1);
    X1.copy(d2).multiplyScalar(s); Z1.crossVectors(X1, Y1); basis(d[il], X1, Y1, Z1); /* dlaň */ const F = X1.copy(t.F).normalize(), N = a2.copy(t.N); N.addScaledVector(F, -N.dot(F)).normalize(); if (s > 0) Z1.crossVectors(N, F); else Z1.crossVectors(F, N); F.multiplyScalar(s); Y1.copy(N).negate(); basis(d[ih], X1, Y1, Z1);
    /* předloktí se kroutí napůl za dlaní */ const tw = wrap(twist(q1.copy(d[il]).invert().multiply(d[ih]))); d[il].multiply(q2.setFromAxisAngle(a2.set(1, 0, 0), cl(tw, -2.2, 2.2) * .55)); d[iu].multiply(q2.setFromAxisAngle(a2.set(1, 0, 0), cl(tw, -2.2, 2.2) * .12));
    k['g' + S](t.c, t.th, t.i);
    /* noha */ const u = p['l' + S], jl = I['LowerLeg' + S], jf = I['Foot' + S], ju = I['UpperLeg' + S], H = at('UpperLeg' + S), m1 = k.o[jl].length(), m2 = k.o[jf].length(), dd = a1.copy(u.a).sub(H); let l = dd.length(); dd.divideScalar(l); l = cl(l, .12, (m1 + m2) * .998); const b = (m1 * m1 - m2 * m2 + l * l) / (2 * l), e = Math.sqrt(Math.max(1e-6, m1 * m1 - b * b)), kp = a2.copy(u.pole); kp.addScaledVector(dd, -kp.dot(dd)).normalize(); const kn = a3.copy(H).addScaledVector(dd, b).addScaledVector(kp, e), an = W1.copy(H).addScaledVector(dd, l);
    d1.copy(kn).sub(H).normalize(); Y1.copy(d1).negate(); Z1.copy(kp).addScaledVector(d1, -kp.dot(d1)).normalize(); X1.crossVectors(Y1, Z1); basis(d[ju], X1, Y1, Z1); Y1.copy(kn).sub(an).normalize(); Z1.crossVectors(X1, Y1); basis(d[jl], X1, Y1, Z1); rot('Foot' + S, u.f);
  }
  for (const n of BONES) { const i = I[n], q = r.pa[i]; if (q < 0) B[i].quaternion.copy(d[i]).multiply(r.rest[i]); else B[i].quaternion.copy(q1.copy(r.rest[q]).invert()).multiply(q2.copy(d[q]).invert()).multiply(d[i]).multiply(r.rest[i]); } B[I.Hips].position.set(p.hip[0], p.hip[1], p.hip[2]); for (const S of ['L', 'R']) longer(k, S, as, p.hs || 1);
};
/* ---------- sedadla ve vozovce auta (x, výška kyčlí, z) ---------- */
X.SEAT = { me: [-.37, .545, .02], p1: [.37, .545, .06], r1: [-.4, .6, .80], r2: [.4, .6, .80], r3: [0, .61, .80] };
/* převod z auta do těla: postava sedí čelem dopředu, tedy proti ose z auta */
const inBody = (o, x0, h, x, y, z) => o.set(-(x - x0) / h, y / h, -z / h), dirBody = (o, x, y, z) => o.set(-x, y, -z);
const hand = () => ({ w: v3(), F: v3(), N: v3(), pole: v3(), c: .9, th: .6, i: undefined }), leg = () => ({ a: v3(), pole: v3(), f: [0, 0, 0] });
const frame = () => ({ hip: [0, 0, 0], hips: [0, 0, 0], abd: [0, 0, 0], tor: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], sh: 0, up: 0, arm: 1, hs: 1, aL: hand(), aR: hand(), lL: leg(), lR: leg() });
/* ---------- páky: ruční brzda se zvedá, řadicí páka se naklání podle zařazeného stupně ---------- */
const GATE = { '-1': [.02, .024], 0: [0, 0], 1: [-.02, -.024], 2: [-.02, .024], 3: [0, -.024], 4: [0, .024], 5: [.02, -.024] }, lev = { m: null, hb: -1, gx: 9, gz: 9, x: 0, z: 0, h: 0 };
function findLevers() {
  lev.m = []; for (const m of Auto.X.skins || []) { if (m.cls !== 'tex:i6' || !m.geometry.index) continue; const a = m.geometry.attributes.position, I = m.geometry.index.array, id = new Map(), pa = [], nd = new Int32Array(a.count).fill(-1), f = i => { while (pa[i] !== i) i = pa[i] = pa[pa[i]]; return i; }, inn = v => a.getY(v) > .43 && a.getY(v) < .68 && Math.abs(a.getX(v)) < .09 && a.getZ(v) > -.45 && a.getZ(v) < .01;
    const node = v => { if (nd[v] < 0) { const k = [a.getX(v), a.getY(v), a.getZ(v)].map(q => Math.round(q * 2e3)).join(); let q = id.get(k); if (q === undefined) { q = pa.length; pa.push(q); id.set(k, q); } nd[v] = q; } return nd[v]; };
    for (let i = 0; i < I.length; i += 3) if (inn(I[i]) && inn(I[i + 1]) && inn(I[i + 2])) { const x = f(node(I[i])); pa[f(node(I[i + 1]))] = x; pa[f(node(I[i + 2]))] = f(x); }
    const C = new Map(); for (let v = 0; v < a.count; v++) if (nd[v] >= 0) { const r = f(nd[v]); let c = C.get(r); if (!c) C.set(r, c = { v: [], y: -9, z: 9 }); c.v.push(v); c.y = Math.max(c.y, a.getY(v)); c.z = Math.min(c.z, a.getZ(v)); }
    for (const c of C.values()) { const k = c.y > .62 && c.z < -.4 ? 'g' : c.z < -.28 && c.z > -.32 && c.y < .54 ? 'h' : null; if (k) lev.m.push({ a, k, v: c.v, p: c.v.map(q => [a.getX(q), a.getY(q), a.getZ(q)]) }); } }
}
function levers(V, dt) {
  if (!lev.m) { if (!Auto.X.skins || !Auto.X.skins.length) return; findLevers(); } const g = GATE[V.gear] || GATE[0], t = V.shift > .12 ? [0, 0] : g, k = Math.min(1, dt * 16); lev.x += (t[0] - lev.x) * k; lev.z += (t[1] - lev.z) * k; lev.h += (cl(V.hb || 0, 0, 1) - lev.h) * Math.min(1, dt * 14);
  if (Math.abs(lev.h - lev.hb) > .004) { lev.hb = lev.h; const w = lev.h * .42, c = Math.cos(w), s = Math.sin(w); for (const m of lev.m) if (m.k === 'h') { m.v.forEach((v, i) => { const [x, y, z] = m.p[i], dy = y - .468, dz = z + .05; m.a.setXYZ(v, x, .468 + dy * c - dz * s, -.05 + dy * s + dz * c); }); m.a.needsUpdate = true; } }
  if (Math.abs(lev.x - lev.gx) + Math.abs(lev.z - lev.gz) > .0006) { lev.gx = lev.x; lev.gz = lev.z; for (const m of lev.m) if (m.k === 'g') { m.v.forEach((v, i) => { const [x, y, z] = m.p[i], q = ease(cl((y - .485) / .14, 0, 1)); m.a.setXYZ(v, x + lev.x * q, y, z + lev.z * q); }); m.a.needsUpdate = true; } }
}
/* ---------- bezpečnostní pás: spočítá se jednou podle těla, napne se přes hrudník ---------- */
let beltM = null; const sv = v3();
function belt(g, side, anchor, buckle, low) {
  /* side: 1 = přes levé rameno (řidič), -1 = přes pravé (spolujezdec); vše v souřadnicích těla */
  const m = g.mesh, geo = m.geometry, n = geo.attributes.position.count, I = geo.index.array, Q = new Float32Array(n * 3); g.updateWorldMatrix(true, false); g.updateMatrixWorld(true); m.skeleton.update(); for (let i = 0; i < n; i++) { sv.fromBufferAttribute(geo.attributes.position, i); m.boneTransform(i, sv); Q[i * 3] = sv.x; Q[i * 3 + 1] = sv.y; Q[i * 3 + 2] = sv.z; }
  const k = rig(g), I2 = k.r.idx, J = q => k.P[I2[q]], shl = J('UpperArm' + (side > 0 ? 'L' : 'R')), hip = k.P[I2.Hips], sum = (re, min) => { const o = new Set(); k.r.bones.forEach((b, i) => { if (re.test(b.name)) o.add(i); }); const SI = geo.attributes.skinIndex.array, SW = geo.attributes.skinWeight.array, w = geo.attributes.skinWeight.normalized ? 255 : 1; return v => { let t = 0; for (let q = 0; q < 4; q++) if (o.has(SI[v * 4 + q])) t += SW[v * 4 + q] / w; return t > min; }; }, core = sum(/^(Hips|Abdomen|Torso|Chest|Neck)$/, .8), upper = sum(/^(Chest|Neck|Shoulder[LR])$/, .6);
  /* paprsky: zepředu (u, v = x, y, hledá se z) přes hrudník a shora (u, v = x, z, hledá se y) přes rameno; každý bod se měří na třech místech šířky pásu */
  const N = 12, M = 4, pts = []; for (let i = 0; i < N; i++) { const t = i / (N - 1), x = mix(shl.x * .56, hip.x - side * .14, t), y = mix(shl.y + .02, hip.y + (low || .12), t); for (const w of [0, -1, 1]) pts.push([1, 2, x + side * w * .019, y - w * .013, -9]); } for (let i = 0; i < M; i++) { const t = i / (M - 1), x = mix(shl.x * .6, shl.x * .78, t), z = mix(shl.z + .07, shl.z - .07, t); for (const w of [0, -1, 1]) pts.push([2, 1, x + side * w * .022, z, -9]); }
  for (let i = 0; i < I.length; i += 3) { const f0 = core(I[i]) && core(I[i + 1]) && core(I[i + 2]), f1 = upper(I[i]) && upper(I[i + 1]) && upper(I[i + 2]); if (!f0 && !f1) continue; const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; for (const p of pts) { if (!(p[0] === 1 ? f0 : f1)) continue; const V = p[0], W = p[1], u0 = p[2], v0 = p[3]; if (Q[a] < u0 && Q[b] < u0 && Q[c] < u0 || Q[a] > u0 && Q[b] > u0 && Q[c] > u0 || Q[a + V] < v0 && Q[b + V] < v0 && Q[c + V] < v0 || Q[a + V] > v0 && Q[b + V] > v0 && Q[c + V] > v0) continue; const d = (Q[b + V] - Q[c + V]) * (Q[a] - Q[c]) + (Q[c] - Q[b]) * (Q[a + V] - Q[c + V]); if (Math.abs(d) < 1e-9) continue; const u = ((Q[b + V] - Q[c + V]) * (u0 - Q[c]) + (Q[c] - Q[b]) * (v0 - Q[c + V])) / d, w = ((Q[c + V] - Q[a + V]) * (u0 - Q[c]) + (Q[a] - Q[c]) * (v0 - Q[c + V])) / d; if (u < 0 || w < 0 || u + w > 1) continue; p[4] = Math.max(p[4], u * Q[a + W] + w * Q[b + W] + (1 - u - w) * Q[c + W]); } }
  const hit = [], top = []; for (let i = 0; i < pts.length; i += 3) { const z = Math.max(pts[i][4], pts[i + 1][4], pts[i + 2][4]); if (z > -8) (i < N * 3 ? hit : top).push([pts[i][2], pts[i][3], z]); } if (hit.length < 4) return null; for (let r = 0; r < (low ? 2 : 30); r++) for (let i = 1; i < hit.length - 1; i++) hit[i][2] = low ? (hit[i - 1][2] + hit[i][2] * 2 + hit[i + 1][2]) / 4 : Math.max(hit[i][2], (hit[i - 1][2] + hit[i + 1][2]) / 2);
  const path = [anchor, ...top.reverse().map(p => [p[0], p[2] + .012, p[1]]), ...hit.map(p => [p[0], p[1], p[2] + (low ? -.004 : .014)]), buckle].map(p => v3(...p)), cv = new T3.CatmullRomCurve3(path, false, 'centripetal'), S = 48, P = [], U = [], ix = [], ctr = v3(hip.x, 0, hip.z - .02), out = v3(), tg = v3(), wd = v3();
  for (let i = 0; i <= S; i++) { const p = cv.getPoint(i / S); cv.getTangent(i / S, tg); out.set(p.x - ctr.x, 0, p.z - ctr.z + .08).normalize(); { const up = cl((p.y - shl.y + .02) / .09, 0, 1); if (i < S / 2) out.lerp(sv.set(0, 1, 0), up); } wd.crossVectors(tg, out).normalize().multiplyScalar(.024 / (g.scale.y || 1)); P.push(p.x - wd.x, p.y - wd.y, p.z - wd.z, p.x + wd.x, p.y + wd.y, p.z + wd.z); U.push(0, i, 1, i); if (i < S) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const q = new T3.BufferGeometry(); q.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new T3.Float32BufferAttribute(U, 2)); q.setIndex(ix); q.computeVertexNormals(); beltM = beltM || K.patch(new T3.MeshStandardMaterial({ color: 0x1b1d20, roughness: .7, side: T3.DoubleSide }), 'out'); const me = new T3.Mesh(q, beltM); g.add(me); return me;
}
/* kotvení pásu v autě převedené do těla */
const toBody = (x0, h, c) => [-(c[0] - x0) / h, c[1] / h, -c[2] / h];
/* ---------- řidič ---------- */
let F = null, own = null, b1 = null, b2 = null, who = '', fr = frame(), A = null, off = [0, 0, 0]; const C = v3(), n = v3(), e1 = v3(1, 0, 0), e2 = v3(), RIM = .176;
/* ruce na volantu: th = úhel na věnci (0 = pravá strana, proti směru hodin), off = úhel vůči volantu, k = probíhající přehmat */
const HL = { off: 2.92, th: 2.92, k: 0, nat: 2.92, lo: 1.35, hi: 4.25, up: 1.75, dn: 3.75 }, HR = { off: .22, th: .22, k: 0, nat: .22, lo: -1.1, hi: 1.8, up: 1.4, dn: -.62 }; let still = 0, job = 0, jobK = 0, jobT = 0, look = [0, 0], glance = [0, 0, 3], thr = 0, brk = 0, lap = 0, wasG = 1;
function wheelHands(ang, dt) {
  const da = ang - (A === null ? ang : A); A = ang; still = Math.abs(da) < .002 ? still + dt : 0;
  for (const [h, o] of [[HL, HR], [HR, HL]]) {
    if (h.k > 0) { h.k = Math.min(1, h.k + dt / .2); h.th = mix(h.from, h.to, ease(h.k)); if (h.k >= 1) { h.k = 0; h.off = h.th - ang; } continue; }
    h.th = h.off + ang; const start = to => { h.from = h.th; h.to = to; h.k = .001; }; if (o.k > 0 && h.th > h.lo - .5 && h.th < h.hi + .5) continue;
    if (h.th > h.hi) start(h.lo + .25); else if (h.th < h.lo) start(h.hi - .25); else if (still > .5 && Math.abs(ang) < .6 && Math.abs(h.th - h.nat) > .25) start(h.nat);
  }
}
/* dlaň na věnci v daném úhlu: zápěstí, směr prstů a směr dlaně v souřadnicích auta */
const pt = v3(), rad = v3(), tan = v3(), cF = v3(), cN = v3(), cW = v3();
function onRim(t, h, S, x0, sc, hs) {
  const c = Math.cos(h.th), s = Math.sin(h.th), L = S === 'L' ? 1 : -1; rad.copy(e1).multiplyScalar(c).addScaledVector(e2, s); tan.copy(e1).multiplyScalar(-s).addScaledVector(e2, c).multiplyScalar(-L); pt.copy(C).addScaledVector(n, .02).addScaledVector(rad, RIM);
  const lift = h.k > 0 ? Math.sin(h.k * PI) : 0, b = .5, g = .36; cN.copy(rad).multiplyScalar(-Math.cos(b)).addScaledVector(n, -Math.sin(b)); /* prsty = palec × dlaň (vlevo), dlaň × palec (vpravo) */ if (L > 0) cF.crossVectors(tan, cN); else cF.crossVectors(cN, tan); cF.multiplyScalar(Math.cos(g)).addScaledVector(tan, Math.sin(g));
  cW.copy(pt).addScaledVector(cF, -.094 * hs).addScaledVector(cN, -.028 * hs).addScaledVector(n, lift * .05).addScaledVector(rad, lift * .02); put(t, cW, cF, cN, x0, sc); t.pole.set(-L * -.55, -1, .05); t.c = mix(.98, .45, lift); t.th = mix(.5, .1, lift); t.i = undefined;
}
function put(t, w, f, nn, x0, sc) { inBody(t.w, x0, sc, w.x - off[0], w.y - off[1], w.z - off[2]); dirBody(t.F, f.x, f.y, f.z); dirBody(t.N, nn.x, nn.y, nn.z); }
/* jiné úkoly ruky: řadicí páka, ruční brzda, klíček mezi sedadly, klín */
const alt = hand(), qa = new Qt(), qb = new Qt(), fa = v3(), na = v3();
const JOB = { gear: { w: [.028, .725, -.262], F: [-.22, -.42, -.9], N: [-.12, -.92, .36], c: .62, th: .45 }, hb: { w: [.085, .625, -.14], F: [-.28, -.62, -.72], N: [-.72, -.46, .5], c: .95, th: .35 }, key: { w: [.035, .66, .16], F: [-.1, -.75, -.65], N: [-.9, -.2, .3], c: .7, th: .75 }, lapR: { w: [-.2, .70, -.12], F: [-.35, -.28, -.9], N: [-.1, -.98, .1], c: .35, th: .2 }, lapL: { w: [-.54, .70, -.12], F: [.35, -.28, -.9], N: [.1, -.98, .1], c: .35, th: .2 } };
function toJob(t, j, k, x0, sc, dx, dz) {
  if (k <= 0) return; const e = ease(cl(k, 0, 1)); inBody(alt.w, x0, sc, j.w[0] + (dx || 0) - off[0], j.w[1] - off[1], j.w[2] + (dz || 0) - off[2]); dirBody(alt.F, ...j.F); dirBody(alt.N, ...j.N); t.w.lerp(alt.w, e); t.w.y += Math.sin(e * PI) * .03; fa.copy(t.F).lerp(alt.F, e); na.copy(t.N).lerp(alt.N, e); t.F.copy(fa.lengthSq() > .01 ? fa : alt.F).normalize(); t.N.copy(na.lengthSq() > .01 ? na : alt.N).normalize(); t.c = mix(t.c, j.c, e); t.th = mix(t.th, j.th, e);
}
X.WHO = 'p4';
/* auta bez vlastního vnitřku mají zvenku černá skla; když v nich hráč sedí, sklo zprůhlední a objeví se sedačky a palubní deska */
let sal = null, clear = null, seen = null;
function salon(pk, on) {
  if (seen && (!on || seen !== pk)) { for (const m of seen.dark) m.material = m.m1; seen = null; if (sal) sal.visible = false; } if (!on || seen === pk) return; if (!pk.dark) { pk.dark = []; pk.g.traverse(m => { if (m.cls === 'glass2' || m.cls === 'glass') { m.m1 = m.material; pk.dark.push(m); if (m.cls === 'glass2') pk.empty = true; } }); } seen = pk; if (!pk.dark.length || !Auto.X.body) return;
  clear = clear || K.patch(new T3.MeshStandardMaterial({ color: 0x080c0d, roughness: .05, transparent: true, opacity: .5, depthWrite: false, side: T3.DoubleSide, envMapIntensity: 1.1 }), 'out'); for (const m of pk.dark) { m.material = clear; m.renderOrder = 2; } if (!pk.empty) return;
  if (!sal) { sal = new T3.Group(); for (const m of Auto.X.body.children) if (/^tex:i/.test(m.cls)) { const q = new T3.Mesh(m.geometry, m.material); q.cls = m.cls; q.receiveShadow = true; sal.add(q); } const w = Auto.X.wheel.clone(); sal.wheel = w; sal.add(w); H.add(sal); } const o = OFF[pk.kind]; sal.position.set(o[0] - .37 + .37 * .88, o[1], o[2]); sal.scale.set(.88, .98, .92); sal.visible = true;
}
/* cizí auto zevnitř: kabina z vlastního auta s kapotou v barvě toho cizího */
let H = null, cab = null, cabFor = null, dt0 = 0;
function cabin(host) {
  if (!cab) { if (!Auto.X.body || !Auto.X.wheel) return; cab = new T3.Group(); cab.position.set(.03, .06, -.1); for (const m of Auto.X.body.children) { const q = new T3.Mesh(m.geometry, m.cls === 'glass' ? Auto.X.glI : m.cls === 'mirr' && m.m0 ? m.m0 : m.material); q.cls = m.cls; q.receiveShadow = m.receiveShadow; if (m.cls === 'glass') q.renderOrder = 2; cab.add(q); } if (Auto.X.ruc) for (const m of Auto.X.ruc.children) { const q = new T3.Mesh(m.geometry, m.material); q.receiveShadow = true; cab.add(q); } cab.wheel = Auto.X.wheel.clone(); cab.add(cab.wheel); H.add(cab); }
  if (cabFor !== host) { cabFor = host; let pm = null; host.traverse(m => { if (m.cls === 'paint' && !pm) pm = m.material; }); for (const m of cab.children) if (m.cls === 'paint' && pm) m.material = pm; }
}
/* postava hráče na místě řidiče */
function make(id) {
  if (F && F.parent) F.parent.remove(F); who = id; own = b1 = b2 = null; F = People.make(id, 'out', { dry: true }); F.visible = false; F.rotation.y = PI; const f = F; People.then(() => { f.ready = true; /* pohled vlastníma očima se připraví předem, ať nástup do auta nic nezdrží */ setTimeout(() => { if (F === f && !own) { own = People.own(F, 'out'); own.visible = false; } }, 900); });
}
X.build = kit => { K = kit; C.set(0, 0, 0); H = new T3.Group(); H.ridic = true; H.visible = false; H.rotation.order = 'YXZ'; K.W.scene.add(H); };
/* o kolik je v kterém autě sedadlo jinde než v tom vlastním */
const OFF = X.OFF = { saab: [0, 0, 0], oci: [.03, .06, -.1], octavia2: [.03, -.03, .03], octavia1: [.03, -.02, 0], fabia2: [.03, .02, -.05] }, SC = .92;
/* póza řidiče; first = pohled vlastníma očima */
function drive(S, V, first, dt, time) {
  const f = fr, sc = SC, x0 = -.37, on = S.car.on, sp = Math.abs(V.u), st = cl(V.st * 1.2, -1, 1), b = Math.sin(time * 1.5) * .006, sway = cl(-(V.lay || 0), -7, 7) * .008, nod = cl(-(V.lax || 0), -8, 8) * .008;
  F.scale.setScalar(sc); F.position.set(x0 + off[0], off[1], off[2]);
  /* trup: zvenku přirozené posazení, zevnitř ramena přesně pod očima */
  const hy = first ? .515 : .545, hz = first ? .165 : .02, lean = first ? -.48 : -.2; f.hip[0] = 0; f.hip[1] = hy / sc; f.hip[2] = -hz / sc; f.hips = [lean * 1.15, 0, 0]; f.abd = [lean * 1.1 + b, 0, sway * .4]; f.tor = [lean * .95 + nod * .5, 0, sway * .8]; f.chest = [lean * .5 + b + nod, st * .05, sway]; f.neck = [.06 + nod, look[0] * .4, 0]; f.head = [.03 + look[1], look[0], -sway]; f.sh = first ? .1 : .22; f.up = first ? -.06 : 0; f.arm = first ? 1.42 : 1.03; f.hs = 1 / sc;
  /* nohy: pravá na plynu nebo brzdě, levá na opěrce, při řazení na spojce */
  thr += (cl(V.thr || 0, 0, 1) - thr) * Math.min(1, dt * 9); brk += (cl(V.brk || 0, 0, 1) - brk) * Math.min(1, dt * 11); const cu = V.shift > 0 ? 1 : 0; f.cu = (f.cu || 0) + (cu - (f.cu || 0)) * Math.min(1, dt * 14);
  inBody(f.lR.a, x0, sc, -.215 - brk * .1, .375 + brk * .02, -.69 - Math.max(thr, brk) * .035); f.lR.pole.set(-.22, 1, .3); f.lR.f = [-.72 + Math.max(thr, brk) * .28, -.12, 0]; inBody(f.lL.a, x0, sc, -.55 + f.cu * .06, .375 + f.cu * .03, -.67 - f.cu * .06); f.lL.pole.set(.3, 1, .3); f.lL.f = [-.7 + f.cu * .3, .1, 0];
  /* ruce */
  wheelHands((Auto.X.turn || 0), dt); lap += ((on || sp > .4 ? 0 : 1) - lap) * Math.min(1, dt * 3.5); onRim(f.aL, HL, 'L', x0, sc, 1); onRim(f.aR, HR, 'R', x0, sc, 1);
  const crank = Auto.X.key && Auto.X.key.rotation.y > 1; let want = V.hb > .1 ? 'hb' : crank ? 'key' : V.shift > 0 || V.gear !== wasG ? 'gear' : null; if (V.gear !== wasG) wasG = V.gear; if (want) { if (job !== want && jobK < .05) job = want; if (job === want) jobT = want === 'gear' ? .42 : .12; } jobT = Math.max(0, jobT - dt); jobK = cl(jobK + (jobT > 0 && job ? dt / .17 : -dt / .22), 0, 1); if (jobK === 0) job = 0;
  toJob(f.aL, JOB.lapL, lap, x0, sc); toJob(f.aR, JOB.lapR, lap * (jobK > 0 ? 1 - jobK : 1), x0, sc); if (job) toJob(f.aR, JOB[job], jobK, x0, sc, job === 'gear' ? lev.x : 0, job === 'gear' ? lev.z : 0);
  /* oči: do zatáčky, občas do zrcátka nebo na budíky */
  glance[2] -= dt; if (glance[2] < 0) { const q = Math.random(); if (glance[3]) { glance[0] = glance[1] = 0; glance[3] = 0; glance[2] = 2.5 + Math.random() * 6; } else { glance[3] = 1; glance[2] = .5 + Math.random() * .5; [glance[0], glance[1]] = q < .35 ? [.62, .06] : q < .6 ? [-.6, .02] : q < .8 ? [-.4, -.12] : [0, .3]; } }
  const ly = cl(st * .55 + glance[0] * (sp > 1 || on ? 1 : .6), -.9, .9), lx = glance[1]; look[0] += (ly - look[0]) * Math.min(1, dt * 7); look[1] += (lx - look[1]) * Math.min(1, dt * 7);
  X.solve(F, f);
}
/* ---------- každý snímek ---------- */
let S0 = null;
X.update = (S, dt, time) => {
  S0 = S; if (!K || !window.People || !People.ready) return; const D = Cars.data && Cars.data.C && Cars.data.C.saab; if (!D || !Auto.G) return; G = Auto.G(); if (!C.y) { C.set(...D.sc); n.set(...D.sn); e2.crossVectors(n, e1).normalize(); }
  const id = X.look ? X.look(S) : X.WHO; if (!F || who !== id) make(id); const inn = !!S.car.in; if (!inn || !F.ready) { F.visible = false; H.visible = false; A = null; Gfx.cabin(null); if (seen) salon(seen, false); return; }
  const V = Drive.veh(S), saab = Drive.id(S) === 'saab', first = !Drive.cam, pk = saab ? null : Drive.park[+Drive.id(S).slice(1)], host = saab ? G : pk.g; off = saab ? OFF.saab : first ? OFF.oci : OFF[pk.kind] || OFF.oci; if (F.parent !== H) H.add(F); H.visible = true; H.position.copy(host.position); H.quaternion.copy(host.quaternion); Gfx.cabin({ x: V.x, y: V.y, z: V.z, yaw: V.yaw }); F.visible = Drive.cam !== 1;
  salon(pk || seen, !saab && !first); if (sal && sal.visible) sal.wheel.quaternion.setFromAxisAngle(Auto.X.axis, Auto.X.turn || 0); if (!saab && first) cabin(host); if (cab) { cab.visible = !saab && first; if (cab.visible) { cab.wheel.quaternion.setFromAxisAngle(Auto.X.axis, Auto.X.turn || 0); if ((dt0 -= dt) <= 0) { dt0 = .06; Auto.dials(S); } } }
  if (first && !own) own = People.own(F, 'out'); if (own) own.visible = first; F.mesh.visible = !first; levers(V, dt); if (!F.visible) return; drive(S, V, first, dt, time);
  /* pás */ if (first ? !b2 : !b1) { const b = belt(F, 1, toBody(-.37, SC, [-.74, 1.03, .36]), toBody(-.37, SC, first ? [-.13, .56, .16] : [-.14, .53, .13]), first ? .13 : 0) || new T3.Group(); if (first) b2 = b; else b1 = b; } if (b1) b1.visible = !first; if (b2) b2.visible = first; if (!first) People.express(F, dt, 'idle');
};
/* ---------- spolujezdci: sedí na svých místech, ruce mají v klíně a při řeči se otočí k řidiči ----------
   list: [{ key, who (postava), seat (p1, r1, r2, r3), k (měřítko), talk (mluví s hráčem), mood }] */
const PS = {}, KOTVA = { p1: [-1, [.74, 1.03, .36], [.14, .53, .13]], r1: [1, [-.68, 1.06, 1.14], [-.2, .58, .92]], r2: [-1, [.68, 1.06, 1.14], [.2, .58, .92]] };
X.pass = (list, dt, time) => {
  const on = new Set(); if (H && H.visible) for (const q of list) {
    let a = PS[q.key]; if (!a || a.who !== q.who) { if (a) H.remove(a.g); const g = People.make(q.who, 'out', { dry: true }); g.rotation.y = PI; g.visible = false; H.add(g); a = PS[q.key] = { who: q.who, g, f: frame(), lk: [0, 0], gl: [0, 0, 1 + Math.random() * 3], seat: '' }; People.then(() => { a.ready = true; }); }
    if (!a.ready) continue; on.add(q.key); const g = a.g, f = a.f, st = X.SEAT[q.seat] || X.SEAT.r3, back = q.seat[0] === 'r', sc = (q.k || 1) * SC, k = rig(g), I = k.r.idx, m1 = k.o[I.LowerLegL].length() * sc, m2 = k.o[I.FootL].length() * sc, small = m1 + m2 < .74, x0 = st[0], hy = st[1] + (small ? .015 : 0), hz = st[2] + (small ? -.04 : 0), o = back ? [0, 0, 0] : off; g.visible = true; g.scale.setScalar(sc); g.position.set(x0 + o[0], o[1], o[2]);
    const b = Math.sin(time * 1.4 + a.gl[2]) * .007, lean = back ? -.24 : -.22, V = Drive.veh(S0), sway = cl(-(V.lay || 0), -7, 7) * .011, nod = cl(-(V.lax || 0), -8, 8) * .011; f.hip[0] = 0; f.hip[1] = hy / sc; f.hip[2] = -hz / sc; f.hips = [lean * 1.15, 0, 0]; f.abd = [lean * 1.1 + b, 0, sway * .5]; f.tor = [lean * .9 + nod * .6, 0, sway]; f.chest = [lean * .45 + b + nod, 0, sway * 1.2]; f.sh = .12;
    /* oči: k řidiči, když mluví, jinak z okna nebo dopředu */ const to = q.seat === 'p1' ? .95 : q.seat === 'r2' ? .42 : q.seat === 'r1' ? -.3 : .1; a.gl[2] -= dt; if (a.gl[2] < 0) { const r = Math.random(), side = x0 > 0 ? -1 : 1; a.gl = r < .4 ? [side * (.6 + Math.random() * .5), .02, 2 + Math.random() * 5] : r < .55 ? [to, .02, 1 + Math.random() * 2] : r < .7 ? [0, .35, 2 + Math.random() * 3] : [Math.random() * .3 - .15, .04, 2 + Math.random() * 5]; }
    const ty = q.talk ? to : a.gl[0], tx = q.talk ? 0 : a.gl[1]; a.lk[0] += (ty - a.lk[0]) * Math.min(1, dt * 4); a.lk[1] += (tx - a.lk[1]) * Math.min(1, dt * 4); f.neck = [.08 + nod, a.lk[0] * .35, 0]; f.head = [.06 + a.lk[1], a.lk[0], -sway];
    /* nohy na podlaze, dětem visí přes hranu sedáku */ const fy = back ? .33 : .31, ay = small ? hy - m2 * .86 : Math.max(fy + .075, hy - m2 * .92), az = small ? hz - m1 - .05 : hz - (back ? .5 : .68), w = (small ? .06 : .095); for (const [S, s] of [['R', 1], ['L', -1]]) { const l = f['l' + S], t = f['a' + S]; inBody(l.a, x0, sc, x0 + s * w, ay, az); l.pole.set(-s * .12, 1, .35); l.f = [small ? .25 : -.1, -s * .1, 0];
      inBody(t.w, x0, sc, x0 + s * .15 * sc / .92, hy + .15 * sc / .92, hz - .18 * sc / .92); dirBody(t.F, -s * .42, -.25, -.88); dirBody(t.N, -s * .1, -.98, .1); t.pole.set(-s * .5, -1, -.2); t.c = .35; t.th = .2; }
    X.solve(g, f); if (g.face) { g.face.mood = q.mood || 0; if (q.talk && window.__speak) g.face.talk = .25; } People.express(g, dt, 'idle');
    if (a.seat !== q.seat) { a.seat = q.seat; if (a.b) { g.remove(a.b); a.b = null; } const n = KOTVA[q.seat]; if (n) a.b = belt(g, n[0], toBody(x0, sc, n[1]), toBody(x0, sc, n[2]), 0); }
  }
  for (const key in PS) if (!on.has(key)) PS[key].g.visible = false;
};
/* kde ve světě je sedadlo, podle toho se míří na spolujezdce */
X.where = (seat, v) => { if (!H || !H.visible) return null; const s = X.SEAT[seat]; return v.set(s[0], s[1] + .22, s[2]).applyQuaternion(H.quaternion).add(H.position); };
X.F = () => F; X.belt = belt; X.rig = rig; X.JOB = JOB; X.HL = HL; X.HR = HR; window.Posadka = X;
})();
