/* Život v bytech a na schodech: kdy se byt postaví, co v něm svítí, závěsy, obrazovky, rybky, kyvadla a vláčky;
   sousedé, kteří chodí po bytě i po schodech, jdou otevřít, posadí se k hráči a zase odejdou. Rozhoduje sousede.js, tady se jen kreslí a chodí. */
(function () {
'use strict';
const D = window.Dum, H = 2.8, PI = Math.PI, H2 = PI / 2, X = {}, cl = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ease = k => k * k * (3 - 2 * k), hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = h * 31 + s.charCodeAt(i) >>> 0; return h; };
let W, T3, K, P, N, cas = 0;
const tma = S => { const h = Sim.hour(S); return h < 7.6 || h >= 16.2; };
/* byt, do kterého je právě vidět otevřenými dveřmi z podesty */
function hled(q) { if (!q || q.z !== 'schody') return null; for (const s of 'WSE') { const id = q.i + s, d = D.dv['b:' + id]; if (d && d.o > .02 && D.byt[id]) return id; } return null; }
X.kde = () => D.tu && D.tu.z === 'byt' && D.tu.byt !== '6E' && D.byt[D.tu.byt] ? D.tu.byt : D.hled;
/* co v bytě svítí: lampy podle proudu a denní doby, svíčky podle toho, co kdo zapálil */
X.lampa = (S, r, on) => on && (r.lampy === undefined ? tma(S) : r.lampy);
D.sviti = (S, P, on, f) => { const id = X.kde(), L = []; if (X.sv.on) L.push([X.sv.x, X.sv.y, X.sv.z, '#fff0c8', .7, 6]); if (X.div) L.push([0, 7.35, -5.5, '#ffb45e', 1.25 * f, 7]); if (kl && kl.f > 0 && kl.r.k && A[kl.r.k] && A[kl.r.k].vis && !on && tma(S)) { const a = A[kl.r.k], g = svic && svic.visible ? svic.position : null; L.push(g ? [g.x + (P.x - g.x) * .06, g.y + .2, g.z + (P.z - g.z) * .06, '#ffab5a', .75 * f, 5.5] : [a.x + (P.x - a.x) * .25, a.y + 1.25, a.z + (P.z - a.z) * .25, '#ffab5a', .6 * f, 5]); } if (!id) return L; const r = D.byt[id], sg = r.q.sg, Y = r.q.y; if (X.lampa(S, r, on)) for (const l of r.lam) L.push([l[0] * sg, l[1] + Y - .05, l[2], '#ffdcaa', .95 * l[3], 7.5]); for (const s of r.sv) if (s.lit) L.push([s.x * sg, s.y + Y + .04, s.z, s.c, s.i * (s.typ === 'led' ? 1 : f), s.d]); return L; };
X.sv = { on: false, x: 0, y: 0, z: 0 };
/* divadlo na schodech: tři svíčky na zábradlí mezipodesty */
let div = null; function divadlo(S, on) { if (on && !div) { div = [[-.55, .02, -5.75], [0, .02, -5.82], [.55, .02, -5.75]].map(([x, y, z]) => { const g = new T3.Group(); g.add(K.mesh(K.merge([[K.CY, '#efe6cf', 0, .07, 0, 0, 0, 0, .05, .14, .05]]), 'stairs')); const f = K.glow('#ffc25a', new T3.SphereGeometry(.018, 8, 8), 0, .17, 0); f.scale.y = 1.8; g.add(f); g.position.set(x, 7 + y, z); W.scene.add(g); return g; }); } if (div) for (const g of div) g.visible = on; X.div = on; }
D.svetlaBytu = (S, id, on, sag) => { const r = D.byt[id], o = { lampy: null, svice: null, svice2: null }; if (!r) return o; if (X.lampa(S, r, on)) { const k = r.lam.length ? .85 : 0; o.lampy = [.7 * k * sag, .57 * k * sag, .4 * k * sag]; } let a = 0, b = 0, led = 0; for (const s of r.sv) if (s.lit) { if (s.typ === 'led') led += .7; else if (s.z < -1) b += .3 * s.i; else a += .38 * s.i; } a = Math.min(a, .9); b = Math.min(b, .7); if (a || led) o.svice = [a + led * .9, a * .34 + led * .85, a * .06 + led * .8]; if (b) o.svice2 = [b, b * .34, b * .06]; return o; };
D.poStavbe = r => { W = World; T3 = THREE; r.zap = r.q.zap || []; r.kyv = r.q.kyv || []; for (const m of r.zap) m.visible = false; for (const s of r.sv) { s.lit = 0; s.g.visible = false; } for (const k of ['kyv', 'ryby']) for (const e of r.q[k] || []) e.g.matrixAutoUpdate = true; if (r.q.vlaky) for (const L of r.q.vlaky.L) for (const g of L.g) g.matrixAutoUpdate = true; r.zz = r.zav.map(() => null); };
D.poZbourani = id => { for (const k in A) if (A[k].u === 'b:' + id) { A[k].u = ''; skryt(A[k]); } if (X.sed && X.sed.b === id) X.sed = null; };

/* ================== kudy se dá v bytě projít ==================
   mřížka po deseti centimetrech v souřadnicích nepřevráceného bytu: 0 plno, 1 volno, 2 volno a dojde se tam ode dveří */
const ST = .1;
function mriz(r) {
  if (r.G) return r.G; const q = r.q, S = q.byt[1] === 'S', RR = S ? D.byty.RS : D.byty.RE, ox = S ? -3.1 : 3, oz = S ? 1.4 : -6, nx = S ? 63 : 91, nz = S ? 47 : 121, B = new Uint8Array(nx * nz), sg = q.sg, DC = new Set(q.dvere.map(d => d.c)), R0 = .17, G = { B, ox, oz, nx, nz };
  const plocha = (x0, z0, x1, z1, v) => { const a = Math.max(0, Math.ceil((x0 - ox) / ST)), b = Math.min(nx - 1, Math.floor((x1 - ox) / ST)), c = Math.max(0, Math.ceil((z0 - oz) / ST)), d = Math.min(nz - 1, Math.floor((z1 - oz) / ST)); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) B[j * nx + i] = v; };
  for (const k in RR) { const R = RR[k]; plocha(R.x0 - .2, R.z0 - .2, R.x1 + .2, R.z1 + .2, 1); }
  for (const c of q.cols) { if (DC.has(c) || c.y0 - q.y > 1.5 || c.y1 - q.y < .25) continue; const x0 = sg > 0 ? c.x0 : -c.x1, x1 = sg > 0 ? c.x1 : -c.x0; plocha(x0 - R0, c.z0 - R0, x1 + R0, c.z1 + R0, 0); }
  const v = q.vyr, F = [], put = (i, j) => { if (i < 0 || j < 0 || i >= nx || j >= nz) return; const k = j * nx + i; if (B[k] === 1) { B[k] = 2; F.push(k); } }; put(Math.round((v.x - ox) / ST), Math.round((v.z - oz) / ST)); for (let h = 0; h < F.length; h++) { const k = F[h], i = k % nx, j = k / nx | 0; put(i + 1, j); put(i - 1, j); put(i, j + 1); put(i, j - 1); }
  return r.G = G;
}
/* nejbližší dostupné políčko k bodu; min = jak daleko aspoň */
function blizko(G, x, z, min) { let b = -1, m = 1e9; for (let k = 0; k < G.B.length; k++) if (G.B[k] === 2) { const dx = G.ox + (k % G.nx) * ST - x, dz = G.oz + (k / G.nx | 0) * ST - z, d = dx * dx + dz * dz; if (d < m && (!min || d >= min * min)) { m = d; b = k; } } return b; }
const bod = (G, k) => [G.ox + (k % G.nx) * ST, G.oz + (k / G.nx | 0) * ST];
function volno(G, a, b) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .05); for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; if (G.B[Math.round((z - G.oz) / ST) * G.nx + Math.round((x - G.ox) / ST)] !== 2) return false; } return true; }
function cesta(r, x0, z0, x1, z1) {
  const G = mriz(r), a = blizko(G, x0, z0), b = blizko(G, x1, z1); if (a < 0 || b < 0) return [[x1, z1]]; if (a === b) return [bod(G, b)]; const nx = G.nx, O = new Int32Array(G.B.length).fill(-1), F = [b]; O[b] = b;
  for (let h = 0; h < F.length && O[a] < 0; h++) { const k = F[h], i = k % nx; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const i2 = i + di, k2 = k + di + dj * nx; if (i2 < 0 || i2 >= nx || k2 < 0 || k2 >= O.length || O[k2] >= 0 || G.B[k2] !== 2) continue; if (di && dj && (G.B[k + di] !== 2 || G.B[k + dj * nx] !== 2)) continue; O[k2] = k; F.push(k2); } }
  if (O[a] < 0) return [bod(G, b)]; const L = []; for (let k = a; ; k = O[k]) { L.push(bod(G, k)); if (k === b) break; } const R = []; let i = 0; while (i < L.length - 1) { let j = Math.min(L.length - 1, i + 60); while (j > i + 1 && !volno(G, L[i], L[j])) j--; R.push(L[j]); i = j; } return R;
}

/* ================== kam si kdo doma stoupne, sedne a lehne ================== */
const KONICEK = ['vysilacka', 'koleje', 'hodinar', 'strih', 'kolovrat', 'centrala', 'pocitac', 'kolo', 'panna', 'trubky', 'zavareniny', 'lekarna', 'vitrina', 'knihy'];
const kolem = (r, co) => { const s = r.q.spots.find(e => e.id === 'b:' + r.id + ':' + co); if (!s) return null; const sg = r.q.sg, x = (s.x0 + s.x1) / 2 * sg, z = (s.z0 + s.z1) / 2; return { s, x, z }; };
/* stoupnout si k věci: nejbližší volné místo a čelem k ní */
function uVeci(r, co, poza) { const e = kolem(r, co); if (!e) return null; const G = mriz(r), k = blizko(G, e.x, e.z, .42); if (k < 0) return null; const [x, z] = bod(G, k); return { id: co, x, z, ry: Math.atan2(e.x - x, e.z - z), poza, y: 0 }; }
function sedadlo(r, i, poza) { const s = r.q.sedla[i]; return { id: 's' + i, x: s.x, z: s.z, ry: s.r, poza, h: s.h, px: s.px, pz: s.pz }; }
function misto(S, r, a, co, plno) {
  const k = a.k, q = r.q, L = Sousede.BY[r.id].L, jj = Math.max(0, L.indexOf(k)), Z = q.sedla || [], volne = Z.map((s, i) => i).filter(i => !plno.has('s' + i)), jid = volne.filter(i => Z[i].st === 'jidelna'), poh = volne.filter(i => Z[i].st !== 'jidelna' && Z[i].st !== 'vozik');
  if (k === 'jelinek') { const v = Z.findIndex(s => s.st === 'vozik'); if (v >= 0 && co !== 'spi' && co !== 'lezi') return sedadlo(r, v, co === 'cte' ? 'read' : co === 'ji' ? 'eat' : 'sit'); }
  if (co === 'spi' || co === 'lezi') { const l = (q.luz || [])[jj] || (q.luz || [])[0]; if (l && !plno.has('l' + jj)) return { id: 'l' + jj, x: l.hx, z: l.hz, ry: l.r, poza: co === 'spi' ? 'sleep' : 'ill', h: l.h, lez: 1 }; }
  if (co === 'omdl') { const e = kolem(r, 'gril'), G = mriz(r); if (e) { let b = null; for (let kk = 0; kk < G.B.length; kk += 3) if (G.B[kk] === 2) { const [x, z] = bod(G, kk), d = Math.hypot(x - e.x, z - e.z); if (d > 2.4) continue; for (let u = 0; u < 4; u++) { const ry = u * H2, zx = x + Math.sin(ry) * 1.5, zz = z + Math.cos(ry) * 1.5; if (volno(G, [x, z], [zx, zz]) && (!b || d < b.d)) b = { d, x, z, ry }; } } if (b) return { id: 'zem', x: b.x, z: b.z, ry: b.ry, poza: 'ill', h: -.03, lez: 1, zem: 1 }; } }
  const u = (s, p) => { const m = uVeci(r, s, p); return m && !plno.has(m.id) ? m : null; }; let m = null;
  if (co === 'vari') m = u('sporak', 'cook') || u('kohout', 'cook'); else if (co === 'uklid') m = u(hash(k + Math.floor(S.t / 40)) % 2 ? 'skrinky' : 'kohout', 'cook') || u('skrin', 'cook'); else if (co === 'okno') m = u('zaves', 'idle');
  else if (co === 'stoji') { const G = mriz(r), kk = blizko(G, q.vyr.x + (r.id[1] === 'S' ? 0 : .9), q.vyr.z + (r.id[1] === 'S' ? .5 : .3 * jj)); if (kk >= 0) { const [x, z] = bod(G, kk); m = { id: 'st' + jj, x, z, ry: q.vyr.r, poza: S.t > 0 && S.temp < 14 ? 'cold' : 'idle' }; } }
  else if (co === 'hob') { for (const c of KONICEK) { const e = kolem(r, c); if (!e || plno.has(c)) continue; const i = volne.find(j => Math.hypot(Z[j].x - e.x, Z[j].z - e.z) < 1.25); if (i !== undefined) { m = sedadlo(r, i, 'sit'); break; } m = u(c, 'cook'); if (m) break; } }
  if (m) return m; const jist = co === 'ji', V = jist ? jid.concat(poh) : poh.concat(jid), poza = jist ? 'eat' : co === 'cte' ? 'read' : 'sit';
  /* host sedí: domácí si přisedne k němu */ if (X.sed && X.sed.b === r.id && V.length) { const w = V.slice().sort((i, j) => Math.hypot(Z[i].x - X.sed.lx, Z[i].z - X.sed.lz) - Math.hypot(Z[j].x - X.sed.lx, Z[j].z - X.sed.lz))[0]; return sedadlo(r, w, poza); }
  if (a.mi && V.includes(+a.mi.id.slice(1)) && a.mi.id[0] === 's' && a.mk === co) return sedadlo(r, +a.mi.id.slice(1), poza); if (V.length) { const w = V[jist ? jj % V.length : hash(k + co) % Math.min(V.length, 5)]; return sedadlo(r, w, poza); }
  return u('zaves', 'idle') || { id: 'st', x: q.vyr.x, z: q.vyr.z, ry: q.vyr.r, poza: 'idle' };
}

/* ================== postavy ==================
   u = kde postava je: 'b:4W' v bytě, 's' na schodech, 'p' na podestě, 'v' venku, 'c' klubovna, 'k' sklep, 't' divadlo, '' nikde */
const A = X.A = {};
const osoba = k => A[k] || (A[k] = { k, id: 'os:' + k, x: 0, y: -60, z: 0, ry: 0, rx: 0, figs: {}, wp: null, u: '', v: 0, step: 0, gz: [0, 0, 0], s: 1, vis: false, set: '' });
function figura(a, venku) {
  const o = Sousede.OS[a.k], J = venku ? [o.v, o.m] : [o.m, o.v]; let id = J.find(j => People.info(j)) || 'p0', p = a.figs[id]; if (!p) { p = a.figs[id] = K.person({ who: id }, 'flat'); p.soft = .45; p.visible = false; p.gaze = [0, 0, 0]; W.scene.add(p); } if (a.p !== p) { if (a.p) a.p.visible = false; a.p = p; a.set = ''; } return p;
}
const sedY = (p, h) => p.rig ? h + .1 - (p.rig.hy * p.scale.y - .43) : .02;
function mistoOslov(a) { if (!a.sp) { a.sp = { id: a.id, label: '', x0: 0, y0: -99, z0: 0, x1: 0, y1: -99, z1: 0, far: 2.8, when: () => a.vis }; W.spots.push(a.sp); } return a.sp; }
function skryt(a) { if (a.p) a.p.visible = false; a.vis = false; if (a.sp) a.sp.y0 = a.sp.y1 = -99; if (a.bl) a.bl.visible = false; if (a.svet) a.svet.visible = false; }
const toc = (a, y, dt, k) => { a.ry = wrap(a.ry + wrap(y - a.ry) * Math.min(1, dt * (k || 5))); };
/* jde po bodech ve světě; vrátí true, když došel */
function jdi(a, dt, sp, stat) {
  const L = a.wp; if (!L || !L.length) { a.v = 0; return true; } const [gx, gy, gz] = L[0], dx = gx - a.x, dz = gz - a.z, d = Math.hypot(dx, dz); if (d < .07) { L.shift(); if (!L.length) { a.v = 0; return true; } return false; }
  /* hráči se vyhne: chvíli počká, a když se nehne, projde kolem */ const px = P.x - a.x, pz = P.z - a.z, pd = Math.hypot(px, pz); if (!X.sed && Math.abs(P.y - a.y) < 1.4 && pd < .8 && (px * dx + pz * dz) / (pd * d || 1) > .3 && (a.ck || 0) < 1.5) { a.ck = (a.ck || 0) + dt; a.v = 0; toc(a, Math.atan2(px, pz), dt); a.st = 1; return false; } if (pd > 1.2) a.ck = 0; a.st = 0;
  a.v += (sp - a.v) * Math.min(1, dt * 5); const s = Math.min(d, a.v * dt); a.x += dx / d * s; a.z += dz / d * s; a.y += (gy - a.y) * Math.min(1, dt * 7); a.rx += (0 - a.rx) * Math.min(1, dt * 6); toc(a, Math.atan2(dx, dz), dt, 7); return false;
}
const RYCH = k => { const o = Sousede.OS[k]; return o.d === 'senior' || o.d === 'doma' ? .78 : o.d === 'dite' ? 1.2 : 1.05; };

/* ---------- domovní dveře ---------- */
const drz = {}; const dv = b => D.dv['b:' + b], otevri = (b, m) => { const d = dv(b); if (!d) return; d.mira = m === undefined ? 1 : m; drz[b] = cas; if (!d.cil) D.cvak('b:' + b, 1); };
const pred = b => { const y = +b[0] * H; return b[1] === 'W' ? [-2.35, y, -.05] : b[1] === 'E' ? [2.35, y, -.05] : [0, y, .75]; }, zaDv = b => { const y = +b[0] * H; return b[1] === 'W' ? [-3.62, y, -.05] : b[1] === 'E' ? [3.62, y, -.05] : [0, y, 1.98]; };
function dvereBytu(S, dt) {
  for (const b in Sousede.BY) { const d = dv(b); if (!d) continue; const tu = D.tu && D.tu.byt === b, hrac = Math.abs(P.y - d.y) < 1.5 ? Math.hypot(P.x - d.x, P.z - d.z) : 9; if (d.spot) d.spot.label = tu ? d.cil ? 'Zavřít dveře' : 'Otevřít dveře' : d.cil && !kl ? 'Zavřít dveře' : 'Zaklepat'; if (!d.cil) continue;
    if (hrac < 1.25 || kl && kl.b === b && kl.f < 3) drz[b] = cas; for (const k in A) { const a = A[k]; if (a.vis && a.wp && Math.abs(a.y - d.y) < 1 && Math.hypot(a.x - d.x, a.z - d.z) < 1.15) drz[b] = cas; } if (cas - (drz[b] || 0) > 1.0) { D.cvak('b:' + b, 0); } }
}
/* dveře uvnitř bytu se před domácími otevřou */
function dvereUvnitr(r, a) { for (const d of r.q.dvere) if (!d.cil && Math.hypot(a.x - d.x, a.z - d.z) < .95) D.cvak(d.id, 1); }

/* ================== klepání ==================
   f: 0 čeká se za dveřmi, 1 dveře se otevírají, 2 mluví se, 3 domluveno */
let kl = null; X.kl = () => kl;
X.zaklepat = (S, b, sp, g) => {
  const d = dv(b); if (!d) return; if (D.tu && D.tu.byt === b || d.cil && d.o > .25 && !kl) { if (d.cil) { drz[b] = -9; D.cvak('b:' + b, 0); } else otevri(b); return; } if (kl && kl.b === b && kl.f < 3) return;
  const r = Sousede.klepat(S, b); kl = { b, r, t: 0, f: 0, sp, g, kr: 0 }; g.klep && g.klep();
};
function klep(S, dt, c) {
  if (!kl) return; kl.t += dt; const { b, r } = kl, d = dv(b), y = d.y, za = zaDv(b), dal = Math.hypot(P.x - d.x, P.z - d.z) > 3 || Math.abs(P.y - y) > 1.6;
  if (kl.f === 0) {
    if (dal) { kl = null; return; } if (r.k && kl.t > .25 && !kl.st) { kl.st = 1; if (r.j === 'otevre' || r.j === 'retez') { D.byty.postav(b); const a = osoba(r.k), R = D.byt[b]; if (R) { a.u = 'b:' + b; a.b = b; if (!a.vis) { const G = mriz(R), kk = blizko(G, R.q.vyr.x, R.q.vyr.z, 1.7), w = bod(G, kk < 0 ? 0 : kk); a.x = (kk < 0 ? R.q.vyr.x : w[0]) * R.q.sg; a.z = kk < 0 ? R.q.vyr.z : w[1]; a.y = y; a.rx = 0; a.mi = null; } } } }
    /* kroky za dveřmi */ if (r.k && kl.t > r.za - 1.7 + kl.kr * .42 && kl.kr < 4) { kl.kr++; if (window.Zvuk) Zvuk.step('D', false, { at: [za[0] + (za[0] > 0 ? 1 : -1) * (1.5 - kl.kr * .35) * (b[1] === 'S' ? 0 : 1), y, za[2] + (b[1] === 'S' ? 1.5 - kl.kr * .35 : 0)], v: .9 }); }
    if (kl.t < r.za) return; if (!r.k) { const g = kl.g, m = window.Osudy && Osudy.zavreno(S, b); if (m) g.nab('byt:' + b, kl.sp); else g.say(r.x, ''); kl = null; return; }
    if (r.j !== 'pres') { c.play('unlock'); otevri(b, r.j === 'retez' ? .21 : 1); } kl.f = 1; kl.t = 0; return;
  }
  if (kl.f === 1) { if (kl.t < (r.j === 'pres' ? .1 : .55)) return; kl.g.nab('byt:' + b, kl.sp); kl.f = 2; kl.t = 0; return; }
  if (kl.f === 2) { if (c.menu === 'byt:' + b) return; if (kl.t < .3) return; kl.f = 3; kl.t = 0; if (kl.dal) drz[b] = cas; else { drz[b] = cas - .4; } return; }
  /* pozvaný host: dveře na něj chvíli počkají */ if (kl.dal) { if (D.tu && D.tu.byt === b || kl.t > 16 || dal) kl = null; else drz[b] = cas; } else if (kl.t > 1.2) kl = null;
}
/* domácí jde ke dveřím, stojí v nich, nebo ustoupil */
/* na řetízku stojí u škvíry, aby mu bylo vidět do tváře */
const uRetezu = r => { const v = r.q.vyr, s = r.id[1]; return s === 'S' ? { id: 'ret', x: v.x - .4, z: v.z - .16, ry: v.r, poza: 'idle' } : { id: 'ret', x: v.x - .16, z: v.z + (s === 'E' ? .47 : -.47), ry: v.r, poza: 'idle' }; };
const uDveri = k => kl && kl.r.k === k && kl.r.j !== 'pres' && kl.f < 3;

/* ================== v bytě ================== */
function vByte(S, a, r, dt, c, plno, uv) {
  const q = r.q, sg = q.sg, p = figura(a, 0), cil = !uDveri(a.k) ? null : kl.r.j === 'retez' ? uRetezu(r) : { id: 'vyr', x: q.vyr.x, z: q.vyr.z, ry: q.vyr.r, poza: 'idle' }, co = Sousede.co(S, a.k); let m = cil || misto(S, r, a, X.sed && X.sed.b === r.id && (co === 'spi' || co === 'uklid') ? 'sedi' : co, plno); plno.add(m.id);
  const lez = m.lez, sed = m.h !== undefined && !lez, len = (p.tall || 1.7) * p.scale.y, wx = m.x * sg, wz = m.z, wr = m.ry * sg, Y = q.y + .015, tx = lez ? wx + Math.sin(wr) * len : wx, tz = lez ? wz + Math.cos(wr) * len : wz, ty = lez ? Y + m.h + .11 : sed ? Y + sedY(p, m.h) : Y; let kind = m.poza;
  const klic = m.id + '|' + r.id; if (a.klic !== klic) { const prv = a.klic === undefined || !a.klic || !a.klic.endsWith('|' + r.id) || uv; a.klic = klic; a.mi = m; a.mk = co; a.at = false; a.s = 0; if (prv && !cil && !a.jde) { a.x = tx; a.y = ty; a.z = tz; a.ry = wr; a.rx = lez ? -H2 : 0; a.at = true; a.s = 1; a.wp = null; } else { if (a.rx) { a.rx = 0; const G = mriz(r), kk = blizko(G, a.x * sg, a.z); if (kk >= 0) { const w = bod(G, kk); a.x = w[0] * sg; a.z = w[1]; } a.y = Y; } const gx = m.px !== undefined ? m.px : m.x, gz = m.pz !== undefined ? m.pz : m.z; a.wp = cesta(r, a.x * sg, a.z, gx, gz).map(w => [w[0] * sg, Y, w[1]]); if (!sed && !lez) a.wp.push([wx, Y, wz]); } }
  a.jde = 0;
  if (!a.at) { if (a.wp && a.wp.length) { dvereUvnitr(r, a); jdi(a, dt, RYCH(a.k) * (cil ? 1.15 : .85)); return ukaz(S, a, a.st ? 'idle' : 'walk', dt, c, 'flat'); }
    if (!sed && !lez) { toc(a, wr, dt); a.y += (Y - a.y) * Math.min(1, dt * 6); if (Math.abs(wrap(wr - a.ry)) < .06) a.at = true; return ukaz(S, a, kind === 'cook' ? 'idle' : kind, dt, c, 'flat'); }
    if (a.s === 0) { a.x0 = a.x; a.y0 = a.y; a.z0 = a.z; a.r0 = a.ry; } a.s = Math.min(1, a.s + dt / (lez ? 1.2 : .75)); const e = ease(a.s); a.x = a.x0 + (tx - a.x0) * e; a.y = a.y0 + (ty - a.y0) * e + (lez ? Math.sin(e * PI) * .12 : 0); a.z = a.z0 + (tz - a.z0) * e; a.ry = a.r0 + wrap(wr - a.r0) * Math.min(1, e * 1.4); a.rx = lez ? -H2 * e : 0; if (a.s >= 1) a.at = true; return ukaz(S, a, kind, dt, c, 'flat'); }
  a.x = tx; a.z = tz; a.y = ty; a.rx = lez ? -H2 : 0; const mluvi = c.menu === a.id || cil && kl.f === 2; if (lez) a.ry = wr; else if (mluvi && !sed) toc(a, Math.atan2(P.x - a.x, P.z - a.z), dt); else toc(a, wr, dt);
  if (mluvi) kind = sed ? 'sittalk' : lez ? 'ill' : 'talk'; ukaz(S, a, kind, dt, c, 'flat');
}

/* ================== schody, podesta, hala ================== */
const KROKY = { v: [[0, 0, -1.2], [0, 0, 1], [0, 0, 5.1], [0, 0, 6.7], [-1.2, 0, 9.2], [-6, 0, 12.4]], c: () => { const d = D.dv.klub, w = D.dv.chW; return [[0, 0, -1.2], [-1.6, 0, w ? w.z : .4], [-3.4, 0, w ? w.z : .4], [d ? d.x : -4.4, 0, w ? w.z : .4], [d ? d.x : -4.4, 0, d ? d.z - .25 : 1.2]]; } };
const usek = z => (typeof KROKY[z] === 'function' ? KROKY[z]() : KROKY[z]).map(w => w.slice());
const kam = (a, o) => o.m === 'doma' ? 'b:' + Sousede.OS[a.k].b : o.m.startsWith('nav:') ? 'b:' + o.m.slice(4) : { jde: 's', podesta: 'p', voda: 'v', ven: 'v', klub: 'c', sklep: 'k', divadlo: 't' }[o.m] || '';
const vidP = i => D.vid && D.vid.has('p' + i), vidim = (S, a, o, u) => { if (!u) return false; if (u[0] === 'b') return X.kde() === u.slice(2) || D.byt[u.slice(2)] && D.vid && D.vid.has('b' + u.slice(2)); if (u === 's') { const y = o.h * H; return vidP(cl(Math.round(o.h), -1, 7)) && Math.abs(y - P.y) < 5.2 && Math.hypot(P.x, P.z) < 14; } if (u === 'p') return vidP(Sousede.OS[a.k].p) && Math.abs(Sousede.OS[a.k].p * H - P.y) < 5; if (u === 't') return vidP(3) && Math.abs(7.7 - P.y) < 6; if (u === 'k') return D.tu && D.tu.i === -1; return false; };
const PODM = [[-1.95, -.75, .9], [1.9, -.85, -.9], [-1.1, .75, 2.4], [1.25, .7, -2.5], [.1, -.35, 0]];
/* diváci sedí na schodech nad mezipodestou, Eva hraje dole pod nimi */
const DIV = [[-.95, .22], [-.45, .3], [-.95, .5], [-.45, .56], [-.95, .76], [-.45, .82], [-.7, 1.0]]; let divN = 0;
const mimo = (S, k) => Sousede.st(S).os[k];
function vDome(S, a, o, dt, c) {
  const k = a.k, w = kam(a, o), y0 = Sousede.OS[k].p * H, dom = Sousede.OS[k].b; let jde = false;
  if (a.u !== w) { /* z místa na místo: jen když je to vidět, jinak se tam prostě objeví */
    const bv = a.vis && a.u && Math.abs(a.y - P.y) < 4.6; let L = null;
    if (bv && !a.prech) {
      const zB = a.u[0] === 'b' ? a.u.slice(2) : null, doB = w[0] === 'b' ? w.slice(2) : null, L1 = []; if (zB) { const r = D.byt[zB]; if (r) for (const q of cesta(r, a.x * r.q.sg, a.z, r.q.vyr.x, r.q.vyr.z)) L1.push([q[0] * r.q.sg, r.q.y, q[1]]); L1.push(zaDv(zB), pred(zB)); if (w === 's' || w === 'v' || w === 'c' || w === 'k' || w === 't') L1.push([0, +zB[0] * H, -1.2]); L = L1; }
      if (a.u === 's' || a.u === 'p') { L = L1; const i = Math.round(o.h) * H; if (doB) L.push(pred(doB), zaDv(doB)); else if (w === 'v' || w === 'c') L.push(...usek(w)); else if (w === 'p') ; else if (a.u === 'p') L.push([0, i, -1.2]); }
      if (a.u === 'p' && doB) L = [pred(doB), zaDv(doB)]; if ((a.u === 'v' || a.u === 'c') && w === 's') L = usek(a.u).reverse(); if (L && L.length) { a.prech = { w, L }; a.wp = L; if (a.rx) a.rx = 0; a.klic = ''; }
    }
    if (!a.prech) { a.u = vidim(S, a, o, w) || w[0] === 'b' ? w : ''; a.klic = ''; a.wp = null; a.at = false; if (w === 'v' || w === 'c') a.u = w; }
  }
  if (a.prech) { /* na schodech a v bytě se jde po nohou, dveře se otevřou předem */
    o.vis = S.t; for (const b of [a.u[0] === 'b' ? a.u.slice(2) : null, a.prech.w[0] === 'b' ? a.prech.w.slice(2) : null]) if (b) { const d = dv(b), l = Math.hypot(a.x - d.x, a.z - d.z); if (l < 1.25 && Math.abs(a.y - d.y) < 1) { if (!D.byt[b]) D.byty.postav(b); otevri(b); } const r = D.byt[b]; if (r && l < 6 && Math.abs(a.y - d.y) < 1) dvereUvnitr(r, a); } for (const id of ['chW', 'chE']) { const d = D.dv[id]; if (d && a.y < 1 && !d.cil && Math.hypot(a.x - d.x, a.z - d.z) < 1.1) D.cvak(id, 1); }
    if (a.z > 5 && a.y < 1) X.vstup = 1; const hot = jdi(a, dt, RYCH(k)); const venku = a.prech.w === 'v' || a.u === 'v'; figura(a, venku || a.prech.w === 's' && /^(voda|ven)$/.test(o.z || '')); if (a.y < 1.2 && a.z > 6.4) a.y = Mapa.h(a.x, a.z); ukaz(S, a, a.st ? 'idle' : 'walk', dt, c, a.y < 1 && a.z > 6.1 ? 'out' : Math.abs(a.x) > 3.05 && a.y > 1.5 || a.z > 1.45 && a.y > 1.5 ? 'flat' : 'stairs'); if (hot) { a.u = a.prech.w; a.prech = null; a.wp = null; a.jde = 1; a.klic = a.u[0] === 'b' ? 'x|' + a.u.slice(2) : ''; } return; }
  if (a.u === 's') { if (!vidim(S, a, o, 's')) return skryt(a); const h = o.h, c2 = o.z ? Sousede.patro(o.z, k) : h, up = c2 >= h, q = W.stairPos(h), s = up ? .17 : -.17, x = q[0] + (Math.abs(q[2] + 5.1) < .3 ? 0 : s * (q[0] < 0 ? -1 : 1) * .9), px = P.x - a.x, pz = P.z - a.z, pd = Math.hypot(px, pz), mluvi = c.menu === a.id, stoj = mluvi || pd < .85 && Math.abs(P.y - a.y) < 1.1 && (a.ck = (a.ck || 0) + dt) < 2.2; if (pd > 1.3) a.ck = 0; if (stoj) o.vis = S.t;
    figura(a, /^(voda|ven)$/.test(o.z || '') || /^(voda|ven)$/.test(o.byl || '')); const ox = a.x, oz = a.z; if (!a.vis || Math.abs(a.y - q[1]) > 2) { a.x = x; a.y = q[1]; a.z = q[2]; a.ry = q[3] + (up ? 0 : PI); } else { const kk = Math.min(1, dt * 6); a.x += (x - a.x) * kk; a.z += (q[2] - a.z) * kk; a.y += (q[1] - a.y) * kk; } a.rx = 0; const v = Math.hypot(a.x - ox, a.z - oz) / Math.max(.001, dt); a.v += (Math.min(1.4, v) - a.v) * Math.min(1, dt * 5); if (stoj) toc(a, Math.atan2(px, pz), dt, 5); else toc(a, q[3] + (up ? 0 : PI), dt, 6); pozdrav(S, a, pd, c); ukaz(S, a, mluvi ? 'talk' : stoj || a.v < .12 ? 'idle' : 'walk', dt, c, 'stairs'); return; }
  if (a.u === 'p') { if (!vidim(S, a, o, 'p')) return skryt(a); const L = Object.keys(Sousede.OS).filter(j => Sousede.OS[j].p === Sousede.OS[k].p), m = PODM[L.indexOf(k) % 5]; figura(a, 0); if (!a.vis) { a.x = m[0]; a.z = m[1]; a.ry = m[2]; } else { const dx = m[0] - a.x, dz = m[1] - a.z, d = Math.hypot(dx, dz); if (d > .08) { const s = Math.min(d, .9 * dt); a.x += dx / d * s; a.z += dz / d * s; toc(a, Math.atan2(dx, dz), dt, 6); jde = true; a.v = .9; } } a.y = y0; a.rx = 0; const pd = Math.hypot(P.x - a.x, P.z - a.z), ml = c.menu === a.id; if (!jde) toc(a, pd < 2.4 && Math.abs(P.y - a.y) < 1 ? Math.atan2(P.x - a.x, P.z - a.z) : Math.atan2(-a.x, .1 - a.z), dt, 3); if (ml) o.vis = S.t; pozdrav(S, a, pd, c); ukaz(S, a, jde ? 'walk' : ml || (cas * .13 + hash(k) % 5 | 0) % 3 === 0 ? 'talk' : 'cold', dt, c, 'stairs'); return; }
  if (a.u === 't') { if (!vidim(S, a, o, 't')) return skryt(a); figura(a, 0); const y = 2 * H + H / 2; if (k === 'p9/0') { a.x = Math.sin(cas * .35) * .35; a.y = y; a.z = -5.25; toc(a, .25 + Math.sin(cas * .3) * .5, dt, 3); a.rx = 0; return ukaz(S, a, 'talk', dt, c, 'stairs'); } const m = DIV[divN++ % DIV.length], t = m[1]; a.x = m[0]; a.z = -4.5 + 2.85 * t; a.ry = PI; a.rx = 0; const p = a.p; a.y = y + 1.4 * t + sedY(p, .17); return ukaz(S, a, c.menu === a.id ? 'sittalk' : 'sit', dt, c, 'stairs'); }
  if (a.u === 'k') { const d = D.dv['sk:' + dom]; if (!d || !vidim(S, a, o, 'k')) return skryt(a); figura(a, 0); const n = d.g.rotation.y, sx = d.kam === 'N' || d.kam === 'S' ? 0 : d.x > 0 ? -.55 : .55, z = d.z + (d.z > .4 ? -.65 : .65); a.x = d.x + sx; a.z = d.kam === 'E' || d.kam === 'W' ? d.z : z; a.y = -H; a.rx = 0; toc(a, Math.atan2(d.x - a.x, d.z - a.z), dt, 4); if (c.menu === a.id) o.vis = S.t; return ukaz(S, a, c.menu === a.id ? 'talk' : 'cook', dt, c, 'stairs'); }
  skryt(a);
}
/* na schodech se zdraví ten, kdo k tobě má nějaký vztah; jednou za den */
const pozd = {}; function pozdrav(S, a, d, c) { if (d > 1.9 || Math.abs(P.y - a.y) > 1.3 || c.menu || !Sousede.pozdrav) return; const n = a.k + Sim.day(S); if (pozd[n]) return; pozd[n] = 1; const x = Sousede.pozdrav(S, a.k); if (x) c.say(x, '', { w: a.k, n: Sousede.jm(a.k) }); }

/* potmě otevírá se svíčkou v ruce */
Models.KIND.svice = c => { c.arm('R', -.42, 1.12, .02, .34); c.arm('L', -.06, .3, .08, .1); c.set3('Chest', c.b, 0, 0); c.set3('Head', .03, c.wv * .12, 0); return { curl: .6 }; };
Models.KIND.svicetalk = c => { const a = c.S(c.t * 2.1 + c.ph); c.arm('R', -.42, 1.12, .02, .34); c.arm('L', -.16 + a * .1, .7 + Math.max(0, c.S(c.t * 1.1 + c.ph)) * .7, .1, .3); c.set3('Chest', c.b, 0, 0); c.set3('Head', .03 + c.S(c.t * 2.9) * .05, c.S(c.t * .8) * .1, 0); return { curl: .6 }; };
let svic = null, V3 = null;
function svicka(p) {
  if (!svic) { V3 = new T3.Vector3(); svic = new T3.Group(); svic.add(K.mesh(K.merge([[K.CY, '#c9cdd0', 0, .004, 0, 0, 0, 0, .1, .008, .1], [K.TOR, '#c9cdd0', 0, .01, 0, H2, 0, 0, .1, .1, .1], [K.CY, '#f0e7cd', 0, .058, 0, 0, 0, 0, .026, .1, .026], [K.CY, '#2a2320', 0, .113, 0, 0, 0, 0, .003, .012, .003]]), 'flat')); const f = K.glow('#ffd27a', new T3.SphereGeometry(.0085, 8, 8), 0, .131, 0); f.scale.y = 2.1; svic.add(f); svic.plamen = f; W.scene.add(svic); }
  p.updateMatrixWorld(true); p.rig.bones[p.rig.idx.HandR].getWorldPosition(V3); const s = Math.sin(p.rotation.y), k = Math.cos(p.rotation.y); svic.position.set(V3.x + s * .07, V3.y - .01, V3.z + k * .07); svic.plamen.scale.y = 2.1 + Math.sin(cas * 11) * .22; svic.visible = true; svic.kdy = cas;
}

/* ================== vykreslení jedné postavy ================== */
function ukaz(S, a, kind, dt, c, set) {
  const p = a.p; if (!p) return; p.visible = a.vis = true; p.position.set(a.x, a.y, a.z); p.rotation.order = 'YXZ'; p.rotation.set(a.rx, a.ry, 0); if (a.set !== set && p.mesh) { a.set = set; People.dress(p, set, set !== 'out'); }
  const mluvi = c.menu === a.id || uDveri(a.k) && kl.f === 2, dx = P.x - a.x, dz = P.z - a.z, d = Math.hypot(dx, dz), spi = kind === 'sleep' && !mluvi, v = Sousede.rel(S, a.k); if (p.face) { p.face.shut = spi || kind === 'ill' && !mluvi ? 1 : 0; if (!mluvi) p.face.mood = spi ? 0 : v < 18 ? -.4 : v > 58 ? .45 : .06; }
  /* očima sleduje hráče, když je blízko */ const rel = wrap(Math.atan2(dx, dz) - a.ry), hledi = !spi && Math.abs(a.rx) < .1 && d < (mluvi ? 5 : 2.8) && Math.abs(P.y - a.y) < 2.4 && Math.abs(rel) < (mluvi ? 2.7 : 1.5) && (mluvi || (c.time * .23 + hash(a.k) % 7) % 1 < .62), hy = a.y + (p.rig ? p.rig.hy * p.scale.y * 1.72 : 1.5) - (/sit|read|eat/.test(kind) ? .43 : 0), G = a.gz; G[2] += ((hledi ? 1 : 0) - G[2]) * Math.min(1, dt * 4); if (hledi) { G[0] += (cl(rel, -1.2, 1.2) - G[0]) * Math.min(1, dt * 7); G[1] += (cl(-Math.atan2(P.y + 1.62 - (X.sed ? .5 : 0) - hy, d), -.6, .5) - G[1]) * Math.min(1, dt * 7); } p.gaze[0] = G[0]; p.gaze[1] = G[1]; p.gaze[2] = G[2];
  if (kind === 'walk') { a.step += a.v * 4.3 * dt * (p.rig ? .95 / (p.rig.hy * p.scale.y) : 1); p.step = a.step; } else p.step = undefined; const sv = uDveri(a.k) && kl.f > 0 && !c.on && tma(S) && p.rig && (kind === 'idle' || kind === 'talk'); if (sv) kind = kind === 'talk' ? 'svicetalk' : 'svice'; Rodina3D.nastroj(a, p, kind); c.act(p, kind, a.v); if (sv) svicka(p); Rodina3D.prikryv(a, p, a.mi && a.mi.zem ? 'x' : kind);
  const s = mistoOslov(a), y = a.y, t = (p.tall || 1.7) * p.scale.y, low = /sit|read|eat/.test(kind); s.label = Sousede.jm(a.k); if (Math.abs(a.rx) > .8) { const e = .5, w = .5, sx = Math.abs(Math.sin(a.ry)), sz = Math.abs(Math.cos(a.ry)), mx = a.x - Math.sin(a.ry) * t * e, mz = a.z - Math.cos(a.ry) * t * e; s.x0 = mx - w * (.6 + .9 * sx); s.x1 = mx + w * (.6 + .9 * sx); s.z0 = mz - w * (.6 + .9 * sz); s.z1 = mz + w * (.6 + .9 * sz); s.y0 = y - .1; s.y1 = y + .3; } else { const sy = low ? a.y + (p.rig ? p.rig.hy * p.scale.y - .43 : .5) : y; s.x0 = a.x - .3; s.x1 = a.x + .3; s.z0 = a.z - .3; s.z1 = a.z + .3; s.y0 = low ? sy - .15 : y + t * .3; s.y1 = low ? sy + t * .52 : y + t; }
  if (uDveri(a.k) || kl && kl.r.k === a.k && kl.f < 3) { s.y0 = s.y1 = -99; }
}

/* ================== věci v bytě podle pravidel ================== */
function veci(S, r, dt, on) {
  const b = r.id, B = Sousede.by(S, b), ryb = r.q.rybyKrok; r.sv.forEach((s, i) => { s.lit = Sousede.sviti(S, b, i) ? 1 : 0; s.g.visible = !!s.lit; }); const L = r.zav; for (let i = 0; i < L.length; i += 2) { const v = Sousede.zaves(S, b, i / 2) ? 1 : 0; for (let j = i; j < Math.min(i + 2, L.length); j++) { const z = L[j]; if (r.zz[j] === null) r.zz[j] = v; r.zz[j] += (v - r.zz[j]) * Math.min(1, dt * 3.2); const k = z.k0 + (z.k1 - z.k0) * r.zz[j]; z.m.scale.x = k * (z.s < 0 ? -1 : 1); } }
  for (const m of r.zap) m.visible = on; for (const k of r.kyv) k.g.rotation.z = Math.sin(cas * k.f) * k.a; if (ryb) r.q.rybyKrok(cas, !B || !B.ryb); if (r.q.vlaky) { if (!r.vl0) { r.vl0 = 1; r.q.vlaky.krok(0, true); } if (!(B && B.st) && (on || B && B.vl > S.t)) r.q.vlaky.krok(dt, true); }
}

/* ================== posezení ================== */
X.sed = null; let nizko = 0;
/* sedne si na nejbližší volné místo té sedačky, na kterou míří */
X.posad = (S, b, n, sp) => { const r = D.byt[b]; if (!r) return; const q = r.q, sg = q.sg, L = (q.sedla || []).map((s, i) => [s, i, sp ? Math.hypot(Math.max(sp.x0 - s.x * sg, 0, s.x * sg - sp.x1), Math.max(sp.z0 - s.z, 0, s.z - sp.z1)) : 0]).filter(e => e[2] < .12 && e[0].st !== 'vozik' && !Object.values(A).some(a => a.vis && a.u === 'b:' + b && a.mi && a.mi.id === 's' + e[1])).sort((x, y) => Math.hypot(x[0].x * sg - P.x, x[0].z - P.z) - Math.hypot(y[0].x * sg - P.x, y[0].z - P.z)); if (!L.length) return false; const s = L[0][0]; X.sed = { b, i: L[0][1], lx: s.x, lz: s.z, x: s.x * sg + Math.sin(s.r * sg) * .08, z: s.z + Math.cos(s.r * sg) * .08, y: q.y, yaw: wrap(s.r * sg + PI), px: s.px * sg, pz: s.pz, h: s.h, t: 0, T: 0 }; return true; };
X.vstan = blocked => { const s = X.sed; if (!s) return; X.sed = null; if (!blocked(s.px, s.pz, s.y)) { P.x = s.px; P.z = s.pz; return; } const r = D.byt[s.b]; if (r) { const G = mriz(r), k = blizko(G, s.px * r.q.sg, s.pz), w = k >= 0 ? bod(G, k) : [r.q.vyr.x, r.q.vyr.z]; P.x = w[0] * r.q.sg; P.z = w[1]; } };
/* o kolik níž je pohled; při dosedání se plynule sníží */
X.low = dt => { const c = X.sed ? 1.62 - (X.sed.h + .74) : 0; nizko += (c - nizko) * Math.min(1, dt * 6); return nizko < .003 ? 0 : nizko; };

/* ================== co přišlo z pravidel ================== */
X.udalost = (S, e, g) => {
  if (e.k === 'sed') { X.posad(S, e.b, e.n, g.sp); return; } if (e.k === 'mluvi') { g.say(e.text, '', { w: e.kdo, n: Sousede.jm(e.kdo) }); return; }
  if (e.co === 'dal') { if (kl && kl.b === e.b) kl.dal = 1; } else if (e.co === 'odemkni') { D.byty.postav(e.b); otevri(e.b); drz[e.b] = cas + 5; } else if (e.co === 'cvak') { const d = D.dv[e.id]; if (d) D.cvak(e.id, d.cil ? 0 : 1); } else if (e.co === 'chovat') X.miminko = 9; else if (e.co === 'slapat') X.slape = 6;
};

/* ================== každý snímek ================== */
D.obsluha = (S, dt, c, q) => {
  P = c.P; cas += dt; D.hled = hled(q); X.vstup = 0; X.sv.on = false; if (!window.Sousede || !window.People || !People.ready || !K) return; const st = Sousede.st(S), on = c.on; st.tu = q && q.z === 'byt' && q.byt !== '6E' ? q.byt : null; /* ke dveřím jde domácí ještě za zavřenými dveřmi */ const id = X.kde() || (kl && kl.st && kl.f === 0 && D.byt[kl.b] ? kl.b : null); N = Math.min(dt, .1);
  if (c.mode === 'title') { for (const k in A) skryt(A[k]); return; } kocarek(S, q); klep(S, N, c); if (id && D.byt[id]) veci(S, D.byt[id], N, on);
  const blizk = !!q || Math.abs(P.x) < 16 && P.z > -12 && P.z < 24; if (!blizk) { for (const k in A) if (A[k].vis) skryt(A[k]); dvereBytu(S, N); return; }
  const plno = {}, uv = c.ff; divN = 0; if (X.sed) (plno[X.sed.b] = plno[X.sed.b] || new Set()).add('s' + X.sed.i); let sv = null, sd = 9;
  for (const k in Sousede.OS) {
    const o = st.os[k], a = osoba(k), u = kam(a, o); if (c.mine === true && S.knock === k || c.host === k) { skryt(a); a.u = ''; continue; }
    if (uDveri(k) && D.byt[kl.b]) { a.u = 'b:' + kl.b; a.prech = null; } else if (uv) { a.prech = null; a.u = ''; a.klic = ''; }
    if (!a.prech && a.u === u && u[0] === 'b' || uDveri(k)) { const b = a.u.slice(2), r = D.byt[b]; if (!r || !uDveri(k) && !vidim(S, a, o, a.u)) { skryt(a); a.klic = ''; continue; } vByte(S, a, r, N, c, plno[b] = plno[b] || new Set(), uv); }
    else if (a.prech || vidim(S, a, o, u) || a.vis || u[0] === 'b' && D.byt[u.slice(2)] && D.vid && D.vid.has('b' + u.slice(2)) || (u === 's' && a.u !== 's')) vDome(S, a, o, N, c); else if (a.vis || a.u) { skryt(a); a.u = u; }
    if (a.vis && !on && tma(S) && (a.u === 's' || a.prech) && !Sousede.OS[k].d.startsWith('dit')) { if (!a.svet) { a.svet = K.glow('#fff2c8', new T3.SphereGeometry(.022, 8, 6), 0, 0, 0); W.scene.add(a.svet); } a.svet.visible = true; a.svet.position.set(a.x + Math.sin(a.ry) * .3 + Math.cos(a.ry) * .24, a.y + .95, a.z + Math.cos(a.ry) * .3 - Math.sin(a.ry) * .24); const d = Math.hypot(a.x - P.x, a.y - P.y, a.z - P.z); if (d < sd) { sd = d; sv = a.svet; } } else if (a.svet) a.svet.visible = false;
  }
  if (svic && svic.kdy !== cas) svic.visible = false;
  if (sv) { X.sv.on = true; X.sv.x = sv.position.x; X.sv.y = sv.position.y + .1; X.sv.z = sv.position.z; } W.stairWalker.visible = false; Sousede.vidi = Object.keys(A).filter(k => A[k].vis && Math.hypot(A[k].x - P.x, A[k].z - P.z) < 6 && Math.abs(A[k].y - P.y) < 1.6);
  divadlo(S, A['p9/0'] ? A['p9/0'].vis && A['p9/0'].u === 't' : false); dvereBytu(S, N); miminko(S, N, c);
  /* posezení s domácím u stolu: po chvíli z toho je opravdová návštěva */ if (X.sed) { const s = X.sed; s.t += dt; const u = Object.values(A).find(a => a.vis && a.at && a.mi && a.mi.h !== undefined && Math.hypot(a.x - P.x, a.z - P.z) < 3.4); if (u) { s.T += dt; if (s.T > 14 && !s.hot && !c.menu) { s.hot = 1; if (Sousede.posezeni) Sousede.posezeni(S, s.b, u.k); } } }
};
/* půjčený kočárek jede před hráčem; na schody nejde, počká dole */
const ko = {}; function kocarek(S, q) {
  const f = S.dum && S.dum.f, on = !!(f && f.koc > S.t); if (D.modry) D.modry.visible = !on; const set = q ? 'stairs' : 'out'; if (!on) { for (const s in ko) ko[s].visible = false; return; }
  for (const s of ['stairs', 'out']) if (!ko[s]) { const k = D.stavba(s, { y: 0 }); D.V.kocar(k, 0, 0, 0, '#2f4f6d', { deka: '#d9c39a' }); k.hotovo(); ko[s] = k.grp; k.grp.rotation.order = 'YXZ'; W.scene.add(k.grp); }
  if (!S.car.in && (!q || q.i === 0 && q.z !== 'schody')) { const x = P.x - Math.sin(P.yaw) * .88, z = P.z - Math.cos(P.yaw) * .88; X.koc = [x, q ? 0 : Mapa.h(x, z), z, P.yaw, set]; } const m = X.koc || [2.2, 0, .4, 0, 'stairs']; for (const s in ko) { ko[s].visible = s === m[4]; ko[s].position.set(m[0], m[1], m[2]); ko[s].rotation.y = m[3]; }
}
/* Eliška v postýlce, nebo v náručí */
let mim = null; function miminko(S, dt, c) { const r = D.byt['5W'], on = r && X.kde() === '5W' && Sousede.st(S).os.hana.m === 'doma'; if (!on) { if (mim) mim.visible = false; return; } if (!mim) { if (!People.info('s_eliska')) return; mim = K.person({ who: 's_eliska' }, 'flat'); W.scene.add(mim); } const e = kolem(r, 'postylka'); if (!e) return; const t = mim.tall ? mim.tall * mim.scale.y : .7; mim.visible = true; mim.rotation.order = 'YXZ'; mim.position.set(e.x * r.q.sg, r.q.y + .56, e.z + t / 2); mim.rotation.set(-H2, 0, 0); if (mim.face) mim.face.shut = 1; c.act(mim, 'sleep'); }
X.init = kit => { K = kit; W = kit.W; T3 = kit.T3; if (D.ready) D.ready.then(() => setTimeout(() => People.sousedi(), 600)); };
window.Sousede3D = X;
})();
