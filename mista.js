/* Místa: byt, dům, obchod, venku. Podle toho, kde hráč stojí, se pozná, co odtud může být vidět.
   Zevnitř se ven kouká jen okny a dveřmi, zvenku stojí v cestě domy. Co vidět být nemůže, to se nekreslí, nepočítá a ani nenahrává do karty. */
(function () {
'use strict';
const X = { on: true, K: 'ven', stat: { okna: 0, domy: 0 } }, H = 2.8;
/* ---------- okna a dveře domu ---------- */
/* [od, do, dole, nahoře, strana]: strana 1 = jih, -1 = sever; výšky od podlahy patra */
const BE = [[3.8, 5.4, .85, 2.3, 1], [7, 7.9, 0, 2.2, 1], [8.1, 10.6, .8, 2.3, 1], [8.5, 10.3, .95, 2.3, -1]], zr = L => L.map(([a, b, l, h, s]) => [-b, -a, l, h, s]), PR = (s, ...x) => x.map(v => [v - .85, v + .85, .88, 2.22, s]);
const BYT = { E: BE, W: zr(BE), S: [[-1.2, 1.2, .85, 2.3, 1]] }, MIST = { kocar: PR(1, 4.5), dilna: PR(1, 7.5, 10.5), klub: PR(1, -4.5, -7.5, -10.5), sklad: PR(-1, 4.5, 7.5), domov: PR(-1, 10.5), pradel: PR(-1, -4.5, -7.5), susar: PR(-1, -10.5), hala: [[-.75, .75, 0, 2.25, 1]] };
/* otvor ve stěně kolmé na osu z (nebo x): p = kde stěna je, s = na kterou stranu se jím kouká */
const naZ = ([a, b, l, h, s], y, z) => ({ z: true, p: z || 6.02 * s, s, a, b, l: l + y, h: h + y }), naX = (p, s, a, b, l, h) => ({ z: false, p, s, a, b, l, h });
const okna = k => k[0] === 'p' && k.length < 4 ? [naZ([-.85, .85, 2.45, 3.78, -1], +k.slice(1) * H, -5.98)] : k[0] === 'b' ? (BYT[k[k.length - 1]] || []).map(o => naZ(o, +k[1] * H)) : (MIST[k] || []).map(o => naZ(o, 0));
const DOMA = okna('b6E'), DVERE = { ven: naX(3.06, -1, -.55, .45, 6 * H - .02, 6 * H + 2.15), dovnitr: naX(3.06, 1, -.55, .45, 6 * H - .02, 6 * H + 2.15) };
/* co je celé uvnitř bytu, z chodby ani zvenku není vidět */
const FL = [2.95, 12.45, 16.4, 20, -6.42, 6.42], vB = (B, x, y, z, a, b, c) => x - a > B[0] && x + a < B[1] && y - b > B[2] && y + b < B[3] && z - c > B[4] && z + c < B[5];
const vDome = (x, y, z) => x > -12.4 && x < 12.4 && z > -6.4 && z < 6.4 && y > -4 && y < 22.6;

/* ---------- pohled oknem ---------- */
/* Z oka přes okraje okna vede jehlan. Uloží se jeho sklony, věc se pak pozná čtyřmi porovnáními. Okno je o kousek větší, než se hráč pohne do dalšího přepočtu. */
let ex = 0, ey = 0, ez = 0, Q = [], V = [], dv = null, cel = null; const M = .28;
function jehlan(o) {
  const h0 = (o.p - (o.z ? ez : ex)) * o.s; if (h0 < -.45) return null; const e = o.z ? ex : ez, u0 = o.a - e, u1 = o.b - e, v0 = o.l - ey, v1 = o.h - ey, h = Math.max(.12, h0), vse = h0 < .3 && u0 < .35 && u1 > -.35 && v0 < .3 && v1 > -.3;
  return { o, z: o.z, s: o.s, h: h0 - .3, vse, a: (u0 - M) / h, b: (u1 + M) / h, l: (v0 - M) / h, t: (v1 + M) / h };
}
const vidiO = (q, x, y, z, a, b, c) => {
  const d = (q.z ? z - ez : x - ex) * q.s, D = q.z ? c : a; if (d + D < q.h) return false; if (q.vse) return true; const u = q.z ? x - ex : z - ez, w = q.z ? a : c, v = y - ey;
  return u - q.a * d + w + Math.abs(q.a) * D >= 0 && q.b * d - u + w + Math.abs(q.b) * D >= 0 && v - q.l * d + b + Math.abs(q.l) * D >= 0 && q.t * d - v + b + Math.abs(q.t) * D >= 0;
};
/* je okno aspoň kouskem v záběru? */
const PV = new Float64Array(16);
function zaber(cam) {
  const p = cam.projectionMatrix.elements, w = cam.matrixWorld.elements; /* otočení kamery je kolmé, inverze je jen překlopení */
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) PV[r * 4 + c] = w[c * 4 + r]; PV[3] = p[0]; PV[7] = p[5];
}
function vZaberu(o) {
  let L = 0, P = 0, D = 0, N = 0, Z = 0; for (let i = 0; i < 4; i++) { const u = (i & 1 ? o.b + .2 : o.a - .2) - (o.z ? ex : ez), v = (i & 2 ? o.h + .2 : o.l - .2) - ey, d = o.p - (o.z ? ez : ex), x = o.z ? u : d, z = o.z ? d : u, cx = PV[0] * x + PV[4] * v + PV[8] * z, cy = PV[1] * x + PV[5] * v + PV[9] * z, cz = -(PV[2] * x + PV[6] * v + PV[10] * z), a = cx * PV[3], b = cy * PV[7]; if (a < -cz) L++; if (a > cz) P++; if (b < -cz) D++; if (b > cz) N++; if (cz < -.3) Z++; }
  return !(L === 4 || P === 4 || D === 4 || N === 4 || Z === 4);
}

/* ---------- domy, za které není vidět ---------- */
let DOMY = null, stin = [];
function domy() { if (DOMY) return DOMY; const W = window.World; if (!W || !W.bloky) return []; DOMY = W.bloky.filter(b => b[4]).map(b => [b[0], b[1], b[2], b[3], b[4]]); DOMY.push([-24, -6.15, 12.3, 6.1, 22.4]); const ST = window.Prodejny && Prodejny.ST; for (const k in ST || {}) { const s = ST[k]; if (!s.glass && !s.stavba) DOMY.push([s.x - s.w / 2, s.z - s.d / 2, s.x + s.w / 2, s.z + s.d / 2, (s.h || 5.2) + .4, 1]); } DOMY.push([114.2, 46, 126, 88, 10.2]); return DOMY; }
function zakryt() {
  stin = []; for (const b of domy()) {
    const [x0, z0, x1, z1, h] = b, fx = ex < x0 ? -1 : ex > x1 ? 1 : 0, fz = ez < z0 ? -1 : ez > z1 ? 1 : 0; if (!fx && !fz || ey > h - .4) continue; const mx = (x0 + x1) / 2 - ex, mz = (z0 + z1) / 2 - ez, l = Math.hypot(mx, mz); if (l > 330) continue;
    let a0 = 0, a1 = 0, A = null, B = null; for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { const u = x - ex, v = z - ez, s = (mx * v - mz * u) / (Math.hypot(u, v) * l); if (!A || s < a0) { a0 = s; A = [u, v]; } if (!B || s > a1) { a1 = s; B = [u, v]; } } if (a1 - a0 < .12) continue;
    const n = ([u, v]) => { const q = Math.hypot(u, v); let nx = -v / q, nz = u / q; if (nx * mx + nz * mz < 0) { nx = -nx; nz = -nz; } return [nx, nz]; }, L = n(A), P = n(B); stin.push({ b, fx, fz, lx: L[0], lz: L[1], px: P[0], pz: P[1], h, w: a1 - a0 });
  }
  stin.sort((a, b) => b.w - a.w); if (stin.length > 7) stin.length = 7;
}
function zaDomem(x, y, z, a, b, c) {
  const u = x - ex, w = z - ez; for (const s of stin) {
    if (u * s.lx + w * s.lz < Math.abs(s.lx) * a + Math.abs(s.lz) * c || u * s.px + w * s.pz < Math.abs(s.px) * a + Math.abs(s.pz) * c) continue; const B = s.b, t = y + b - ey; /* co je v obchodě, je vidět výlohou */ if (B[5] && x > B[0] && x < B[2] && z > B[1] && z < B[3]) continue;
    if (s.fx) { if (s.fx > 0 ? x + a > B[2] - .2 : x - a < B[0] + .2) continue; if (t > 0 && t * Math.abs(ex - (s.fx > 0 ? B[2] : B[0])) > (s.h - ey) * (s.fx > 0 ? ex - x - a : x - a - ex)) continue; }
    if (s.fz) { if (s.fz > 0 ? z + c > B[3] - .2 : z - c < B[1] + .2) continue; if (t > 0 && t * Math.abs(ez - (s.fz > 0 ? B[3] : B[1])) > (s.h - ey) * (s.fz > 0 ? ez - z - c : z - c - ez)) continue; }
    return true;
  }
  return false;
}

/* ---------- kde hráč stojí ---------- */
let O = [], klic = '', maska = -1;
const odemceno = () => { const d = window.World && World.flatDoor; return !!d && Math.abs(d.m.rotation.y) > .02; };
/* seznam oken, kterými je odtud vidět ven, a dveří mezi bytem a chodbou */
function otvory(cam) {
  const q = window.Dum && Dum.tu, r = Lod.room, dvO = odemceno(); let K = 'ven', L = [], D = null; const vid = Dum.vid || new Set();
  if (q && q.byt === '6E') { K = 'byt'; L = DOMA.slice(); if (dvO) { D = DVERE.ven; for (const k of vid) L.push(...okna(k)); } }
  else if (q) { K = 'dum'; for (const k of vid) L.push(...okna(k)); if (dvO && Math.abs(q.i - 6) < 2) { D = DVERE.dovnitr; if (Math.hypot(ex - 3, ez) < 2.6) L.push(...DOMA); } }
  else if (r) { K = 'obch'; L = [{ z: true, p: r.zf, s: r.f, a: r.x0, b: r.x1, l: -.5, h: r.h || 3.4 }]; }
  else if (window.Mama3D && Mama3D.okna && Mama3D.inside(cam.position)) { K = 'mama'; L = Mama3D.okna; }
  X.K = K; dv = D; O = L; cel = r; return K + dvO + (q ? q.z + q.i + q.byt : '') + [...vid].join();
}
/* před kreslením: vrátí true, když se musí znovu projít, co je vidět */
X.pohled = cam => {
  if (!X.on) return false; ex = cam.position.x; ey = cam.position.y; ez = cam.position.z; const k = otvory(cam); let m = 0; if (O.length || dv) { zaber(cam); for (let i = 0; i < O.length && i < 30; i++) if (vZaberu(O[i])) m |= 1 << i; if (dv && vZaberu(dv)) m |= 1 << 30; }
  if (k === klic && m === maska) return false; klic = k; maska = m; return true;
};
/* s každým přepočtem: jehlany oken, která jsou v záběru, a stíny domů */
X.priprav = () => { if (!X.on) return; Q = []; for (let i = 0; i < O.length; i++) if (i > 29 || maska >> i & 1) { const j = jehlan(O[i]); if (j) Q.push(j); } V = dv && maska >> 30 & 1 ? jehlan(dv) : null; zakryt(); X.stat.okna = Q.length; X.stat.domy = stin.length; };
/* Je věc odtud vidět? x, y, z = střed, a, b, c = půlky rozměrů. e.nek = rozměr se nedá spočítat (sníh, kouř, jiskry) */
X.vidi = (o, e, x, y, z, a, b, c) => {
  if (!X.on) return true; const K = X.K; if (e.nek) return K === 'ven' || !o.userData.ven || Q.length > 0; const byt = vB(FL, x, y, z, a, b, c);
  if (K === 'ven') return byt || !zaDomem(x, y, z, a, b, c);
  if (K === 'byt') { if (byt) return true; if (o.userData.sk) return !!V && vidiO(V, x, y, z, a, b, c); if (x < 3.06 + a + .15 && x > -3.2 && vDome(x, y, z) && a < 7) return x + a > 2.95 ? true : !!V && vidiO(V, x, y, z, a, b, c); }
  else if (K === 'dum') { /* dveře vlastního bytu patří i na chodbu */ if (byt) return x + a < 3.32 || !!V && vidiO(V, x, y, z, a, b, c); if (o.userData.sk || vDome(x, y, z) && a < 9 && b < 9) return true; }
  else if (K === 'obch') { if (x + a > cel.x0 && x - a < cel.x1 && z + c > cel.z0 && z - c < cel.z1) return true; }
  else if (K === 'mama') { /* nábytek je v jedné skupině i s věcmi ze dvora, proto stačí, že do světnice zasahuje */ const I = Mama3D.IN; if (x + a > I[0] && x - a < I[2] && z + c > I[1] && z - c < I[3]) return true; }
  for (const q of Q) if (vidiO(q, x, y, z, a, b, c)) return !zaDomem(x, y, z, a, b, c); return false;
};
/* bude věc brzy potřeba? 2 = patří k místu, kde hráč je; 1 = podle vzdálenosti; 0 = teď ne */
X.brzy = (o, e) => {
  if (!X.on) return 1; const x = o.position.x + e.x, y = o.position.y + e.y, z = o.position.z + e.z, K = X.K, byt = vB(FL, x, y, z, e.a || 0, e.b || 0, e.c || 0); if (o.userData.sk) return 2;
  if (K === 'byt') return byt ? 2 : 0; if (byt) return K === 'dum' && Math.abs(Dopredu.here.y - 16.8) < 3.2 ? 1 : 0; if (K === 'dum') return vDome(x, y, z) ? Math.abs(y - Dopredu.here.y) < 4 ? 1 : 0 : Dopredu.here.y < 6 && Dopredu.here.y > -1 ? 1 : 0; return 1;
};
X.znovu = () => { klic = ''; }; X.dbg = () => ({ K: X.K, O, Q, V, stin, maska, klic, DOMY }); window.Mista = X;
})();
