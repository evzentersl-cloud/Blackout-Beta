/* Schodiště: podesty, ramena se zábradlím, okna na mezipatrech, výtah, dveře bytů a všechno, co na chodbě visí a stojí. */
(function () {
'use strict';
const D = window.Dum, PI = Math.PI; let K, W, T3, H, C;
/* byty: kdo tam bydlí, co je na jmenovce, jaké má dveře a rohožku */
const BYTY = D.BYTY = {
  '1W': { p: 1, s: 'W', kdo: 'beran', jm: 'BERAN', st: 'kov', dv: ['hladke', '#7a5a3c'], ro: ['#3a3f3a', ''] }, '1S': { p: 1, s: 'S', kdo: 'eva', jm: 'E. Nováčková', st: 'rucne', dv: ['hladke', '#a8785a'], ro: ['#7a3350', 'AHOJ'] }, '1E': { p: 1, s: 'E', kdo: 'zeman', jm: 'ZEMANOVI', st: 'bily', dv: ['kazeta', '#c9a78c'], ro: ['#a63a2a', ''] },
  '2W': { p: 2, s: 'W', kdo: 'novotni', jm: 'Novotný', st: 'mosaz', dv: ['koz', '#6e2a24'], ro: ['#6a4a34', ''] }, '2S': { p: 2, s: 'S', kdo: 'mala', jm: 'Malá', st: 'mosaz', dv: ['koz', '#4d4a35'], ro: ['#5c6b4a', ''] }, '2E': { p: 2, s: 'E', kdo: 'kovarova', jm: 'R. Kovářová', st: 'mosaz', dv: ['listy', '#a3764a'], ro: ['#8a4a55', ''] },
  '3W': { p: 3, s: 'W', kdo: 'tereza', jm: 'T. Hájková', st: 'bily', dv: ['hladke', '#e6dfd2'], ro: ['#3f6b73', ''] }, '3S': { p: 3, s: 'S', kdo: 'prokop', jm: 'A. PROKOP', st: 'mosaz', dv: ['kazeta', '#9a7a62'], ro: ['#4a3a30', ''] }, '3E': { p: 3, s: 'E', kdo: 'sedlak', jm: 'Ing. Sedlák', st: 'kov', dv: ['hladke', '#c2935f'], ro: ['#55585c', ''] },
  '4W': { p: 4, s: 'W', kdo: 'kucera', jm: 'KUČERA', st: 'kov', dv: ['listy', '#8a6440'], ro: ['#4a4f52', ''] }, '4S': { p: 4, s: 'S', kdo: 'filip', jm: 'Souček', st: 'rucne', dv: ['hladke', '#b98a5e'], ro: ['#22262c', '01101'] }, '4E': { p: 4, s: 'E', kdo: 'kralova', jm: 'Králová', st: 'mosaz', dv: ['koz', '#2f4a63'], ro: ['#8c5a7a', ''] },
  '5W': { p: 5, s: 'W', kdo: 'dvorak', jm: 'DVOŘÁKOVI', st: 'bily', dv: ['kazeta', '#d9c0a4'], ro: ['#c08a3a', ''] }, '5S': { p: 5, s: 'S', kdo: 'adamcova', jm: 'Adamcová', st: 'rucne', dv: ['hladke', '#d0a355'], ro: ['#b98a2e', ''] }, '5E': { p: 5, s: 'E', kdo: 'vlckova', jm: 'VLČKOVI', st: 'mosaz', dv: ['koz', '#5a3a2a'], ro: ['#7a6a4a', ''] },
  '6W': { p: 6, s: 'W', kdo: 'vlasta', jm: 'V. Horáková', st: 'mosaz', dv: ['listy', '#9c6f45'], ro: ['#7d3b34', ''] }, '6S': { p: 6, s: 'S', kdo: 'horova', jm: 'M. HOROVÁ', st: 'bily', dv: ['hladke', '#cfae86'], ro: ['#2f6f4a', 'START'] }, '6E': { p: 6, s: 'E', kdo: 'ja', jm: '', st: 'bily', dv: null, ro: ['#6b4438', ''] },
  '7W': { p: 7, s: 'W', kdo: 'jelinek', jm: 'K. JELÍNEK', st: 'kov', dv: ['hladke', '#8f7a66'], ro: null }, '7S': { p: 7, s: 'S', kdo: 'maly', jm: 'B. Malý', st: 'kov', dv: ['kazeta', '#a98a70'], ro: ['#3f5a6e', ''] }, '7E': { p: 7, s: 'E', kdo: 'ines', jm: 'Apartmán 7', st: 'bily', dv: ['hladke', '#ded2bd'], ro: ['#c9a24a', 'WELCOME'] }
};
const RT = .375, RR = .175; /* stupeň */

/* pruhy nátěru podél šikmého ramene: z a výška na obou koncích */
function sikmo(q, x, n, za, ya, zb, yb, P) { for (const [lo, hi, m, c] of P) q.face(m, [[x, ya + lo, za], [x, yb + lo, zb], [x, yb + hi, zb], [x, ya + hi, za]], [n, 0, 0], c); }
function rameno(q, x0, x1, z, y, s) {
  const { BX } = K, vn = x0 > 0 ? x0 : x1, nv = x0 > 0 ? -1 : 1;
  for (let k = 0; k < 8; k++) { const za = z + s * k * RT, zb = za + s * RT, ya = y + k * RR, yb = ya + RR, zp = za - s * .024;
    q.face('terrazzo', [[x0, ya, za], [x1, ya, za], [x1, yb - .036, za], [x0, yb - .036, za]], [0, 0, -s], '#b4ada0'); q.box('terrazzo', x0, yb - .036, Math.min(zp, zb), x1, yb, Math.max(zp, zb), { c: '#eae4d8', skip: (s < 0 ? 'N' : 'S') + (x0 > 0 ? 'E' : 'W') });
    q.face('paint', [[vn, ya - .17, za], [vn, yb - .17, zb], [vn, yb - .036, zb], [vn, yb - .036, za]], [nv, 0, 0], '#c9c1b0'); q.d([BX, '#43413e', (x0 + x1) / 2, yb + .0008, za + s * .022, 0, 0, 0, x1 - x0 - .1, .0022, .028]);
    q.zaz(x0, yb - .2, Math.min(za, zb), x1, yb, Math.max(za, zb), '#b3aa9c'); }
  q.face('strop', [[x0, y - .17, z], [x1, y - .17, z], [x1, y + 1.23, z + s * 3], [x0, y + 1.23, z + s * 3]], [0, -1, 0], C.STROP);
}
/* zábradlí jednoho patra: tyče, spodní pásek a madlo se stočením na mezipatře i na podestě */
const mad = z => 1.075 + (-1.6 - z) / RT * RR;
function zabradli(q, i) {
  const { BX } = K, P = [], B = '#7f8a88'; for (const [sx, a] of [[1, 0], [-1, 1.4]]) for (let k = 0; k < 24; k++) { const t = .0625 + k * .125, z = sx > 0 ? -1.6 - t : -4.6 + t, r = a + t / RT * RR; P.push([BX, B, sx * .047, r + .5, z, 0, 0, 0, .013, 1.075, .013]); }
  q.l(...P); const O = D.oval(.024, .017, 10), L = [[-.006, -.02], [.006, -.02], [.006, .02], [-.006, .02]], up = (z, d) => mad(z) + d, dn = (z, d) => 1.4 + 1.075 + (z + 4.6) / RT * RR + d, x = .047;
  const oblouk = (z0, y0, y1, s) => Array.from({ length: 7 }, (_, k) => { const a = k / 6 * PI; return [Math.cos(a) * x, y0 + (y1 - y0) * k / 6, z0 + s * Math.sin(a) * .06]; });
  const draha = d => [[x, up(-1.6, d) - .03, -1.57], [x, up(-1.7, d), -1.7], [x, up(-4.5, d), -4.5], ...oblouk(-4.62, up(-4.6, d), dn(-4.6, d), -1), [-x, dn(-4.5, d), -4.5], [-x, dn(-1.7, d), -1.7], ...(i < 6 ? oblouk(-1.58, dn(-1.6, d), H + up(-1.6, d) - .03, 1).map(p => [-p[0], p[1], p[2]]).reverse().map((p, k, A) => A[A.length - 1 - k]).map(p => [p[0], p[1], p[2]]) : [[-x, dn(-1.6, d) - .02, -1.58]])];
  q.l([D.tah(draha(0), O), '#5b2a22', 0, 0, 0, 0, 0, 0, 1, 1, 1], [D.tah(draha(-.94), L), B, 0, 0, 0, 0, 0, 0, 1, 1, 1]);
}
/* okno na mezipatře: dvě křídla, parapet, radiátor pod ním */
function okno(q, i) {
  const { BX, CY } = K, c = '#e9e4d6', z = -6.045, y0 = 2.45, y1 = 3.78, w = .85, B = (x, y, a, b, d) => q.l([BX, c, x, y, z, 0, 0, 0, a, b, d || .06]);
  B(0, y0 + .03, w * 2, .06, .09); B(0, y1 - .03, w * 2, .06, .09); B(-w + .03, (y0 + y1) / 2, .06, y1 - y0, .09); B(w - .03, (y0 + y1) / 2, .06, y1 - y0, .09); B(0, (y0 + y1) / 2, .07, y1 - y0, .08);
  for (const s of [-1, 1]) { const m = s * .425; B(m, y0 + .1, .76, .07, .05); B(m, y1 - .1, .76, .07, .05); B(m - .345, (y0 + y1) / 2, .065, 1.2, .05); B(m + .345, (y0 + y1) / 2, .065, 1.2, .05); q.l([BX, '#a9aca6', s * .075, y0 + .55, z + .035, 0, 0, 0, .022, .12, .022]); }
  { const g = new T3.Mesh(new T3.PlaneGeometry(1.6, 1.22), D.sklo('stairs')); g.renderOrder = 3; q.add(g, 0, (y0 + y1) / 2, z); }
  /* ostění a parapet */ const T = '#ece6d6'; q.face('paint', [[-w, y0, -5.93], [-w, y0, -6.2], [-w, y1, -6.2], [-w, y1, -5.93]], [1, 0, 0], T); q.face('paint', [[w, y0, -5.93], [w, y0, -6.2], [w, y1, -6.2], [w, y1, -5.93]], [-1, 0, 0], T); q.face('paint', [[-w, y1, -5.93], [w, y1, -5.93], [w, y1, -6.2], [-w, y1, -6.2]], [0, -1, 0], T);
  q.l([BX, '#dcd6c6', 0, y0 - .012, -5.93, 0, 0, 0, w * 2 + .12, .035, .26]); q.col(-w, y0, -6.12, w, y1, -5.98, true);
  /* litinový radiátor */ if (i % 2 === 0) { for (let k = 0; k < 13; k++) q.l([BX, '#e3ddcd', -.6 + k * .1, 1.93, -5.84, 0, 0, 0, .075, .62, .1], [CY, '#e3ddcd', -.6 + k * .1, 2.24, -5.84, PI / 2, 0, 0, .075, .1, .06]); q.d([CY, '#cfc8b6', .74, 2.0, -5.84, 0, 0, PI / 2, .028, .22, .028], [CY, '#cfc8b6', .86, 2.55, -5.84, 0, 0, 0, .028, 2.28, .028], [BX, '#b8b2a2', -.62, 1.62, -5.9, 0, 0, 0, .03, .4, .06], [BX, '#b8b2a2', .62, 1.62, -5.9, 0, 0, 0, .03, .4, .06]); q.col(-.7, 1.4, -5.93, .9, 2.3, -5.76); }
  else q.d([CY, '#cfc8b6', .86, 2.55, -5.84, 0, 0, 0, .028, 2.28, .028]);
}
const pruhy = (h, lo) => [[lo || 0, (lo || 0) + .1, 'emajl', C.SOKL], [(lo || 0) + .1, 1.5 + (lo || 0), 'emajl', C.DADO], [1.5 + (lo || 0), 1.525 + (lo || 0), 'plain', C.LINKA], [1.525 + (lo || 0), h, 'paint', C.KREM]];
const SIK = [[-.02, .27, 'emajl', '#4a4843'], [.27, 1.5, 'emajl', '#4c8567'], [1.5, 1.525, 'plain', '#2c5a45']];
D.pruhy = pruhy;

/* výtah: rám, dvoje křídla, okénka, přivolávač, směrovka a štítek */
function vytah(q, i) {
  const { BX, CY } = K, R = '#76807f', L = '#a8b1b2', z = -1.53; q.l([BX, R, -2.79, 1.09, z + .025, 0, 0, 0, .08, 2.18, .09], [BX, R, -1.71, 1.09, z + .025, 0, 0, 0, .08, 2.18, .09], [BX, R, -2.25, 2.15, z + .025, 0, 0, 0, 1.16, .1, .09], [BX, '#5d6564', -2.25, .012, z + .05, 0, 0, 0, 1.02, .024, .1]);
  for (const [a, b] of [[-2.75, -2.253], [-2.247, -1.75]]) { const m = (a + b) / 2; q.l([BX, L, m, 1.055, z + .012, 0, 0, 0, b - a, 2.09, .024], [BX, '#96a0a1', m, .56, z + .027, 0, 0, 0, b - a - .1, .86, .008], [BX, '#c0c7c7', m, 1.02, z + .028, 0, 0, 0, b - a - .02, .03, .012], [BX, '#5f6868', m, 1.52, z + .026, 0, 0, 0, .19, .62, .014], [BX, '#1a2024', m, 1.52, z + .031, 0, 0, 0, .14, .57, .01]); }
  q.l([BX, '#d3d8d6', -1.55, 1.18, z + .012, 0, 0, 0, .1, .26, .022], [CY, '#3a4144', -1.55, 1.13, z + .027, PI / 2, 0, 0, .046, .014, .046], [CY, '#8d9290', -1.55, 1.13, z + .024, PI / 2, 0, 0, .06, .01, .06], [BX, '#22282a', -2.25, 2.27, z + .02, 0, 0, 0, .34, .1, .03]);
  const n = K.glow('#ff5a3c', new T3.PlaneGeometry(.03, .03), -1.55, 1.24 + q.y, z + .027); q.grp.add(n); W.powered.push(n); q.spot('lift', 'Výtah', -2.75, 0, -1.6, -1.5, 2.1, -1.42);
  const s = D.papir('stairs', .2, .13, 256, (g, w, h) => { g.fillStyle = '#e8e6da'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a5281f'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10); D.text(g, D.cz('VÝTAH', 'LIFT'), w / 2, 58, 'bold 50px sans-serif', '#a5281f'); D.text(g, D.cz('4 osoby / 320 kg', '4 persons / 320 kg'), w / 2, 98, '26px sans-serif'); D.text(g, D.cz('Při požáru nepoužívat', 'Do not use in fire'), w / 2, 134, '22px sans-serif'); }); q.add(s, -1.55, 1.52, z + .006);
}
/* stropní svítidlo: mléčné sklo je vidět pořád, svítí jen pod proudem */
function svitidlo(q, x, y, z, r) { const { CY } = K; r = r || .17; D.lampy.push({ x: x * q.sg, y: y + q.y, z, r }); q.l([CY, '#d9d6ca', x, y - .015, z, 0, 0, 0, r * 2.1, .03, r * 2.1]); const g = new T3.SphereGeometry(r, 18, 8, 0, 2 * PI, PI / 2, PI / 2), m = new T3.Mesh(g, D.mleko = D.mleko || K.patch(new T3.MeshLambertMaterial({ color: 0xe8e6dc }), 'stairs', { rough: .25 })); m.scale.y = .55; q.add(m, x, y - .03, z); const l = K.glow('#fff1cf', g, 0, 0, 0); l.scale.set(1.012, .56, 1.012); q.add(l, x, y - .03, z); W.powered.push(l); return l; }
D.svitidlo = svitidlo;
/* zelené nouzové světlo: baterie vydrží asi hodinu */
function nouzove(q, x, y, z, r) { const { BX } = K; const g = new T3.Group(); g.add(new T3.Mesh(K.merge([[BX, '#dfe1da', 0, 0, .025, 0, 0, 0, .34, .17, .05]]), D.lesk('stairs'))); const t = K.canvasTex(128, 64, g => { g.fillStyle = '#0c7a3c'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#eafff0'; g.beginPath(); g.arc(50, 14, 6, 0, 7); g.fill(); g.lineWidth = 7; g.strokeStyle = '#eafff0'; g.lineCap = 'round'; g.beginPath(); g.moveTo(50, 22); g.lineTo(46, 38); g.lineTo(58, 48); g.lineTo(56, 60); g.moveTo(46, 38); g.lineTo(38, 50); g.lineTo(28, 52); g.moveTo(48, 26); g.lineTo(62, 32); g.moveTo(48, 26); g.lineTo(38, 36); g.stroke(); g.strokeRect(82, 8, 26, 50); }); const l = new T3.Mesh(new T3.PlaneGeometry(.3, .14), new T3.MeshBasicMaterial({ map: t })), f = new T3.Mesh(l.geometry, K.patch(new T3.MeshLambertMaterial({ map: t }), 'stairs')); l.position.z = .0525; f.position.z = .0515; g.add(l, f); q.add(g, x, y, z, r); D.nouz.push(l); }

function patro(i) {
  const y = i * H, q = D.p[i] = D.stavba('stairs', { y }), { BX, CY } = K, sk = i < 0, hp = 2.6, F = C.STROP;
  /* podesta */ const mf = sk ? 'concrete' : 'terrazzo'; q.face(mf, [[-3, 0, 1.4], [3, 0, 1.4], [3, 0, -1.6], [-3, 0, -1.6]], [0, 1, 0], sk ? '#a9a79e' : '#ffffff'); q.surf(-3, -1.6, 3, 1.4, 0); q.zaz(-3, -.2, -1.6, 3, 0, 1.4, sk ? '#8c8a82' : '#a39a8c');
  if (!sk) { q.face('strop', [[-3, -.2, -1.6], [3, -.2, -1.6], [3, -.2, 1.4], [-3, -.2, 1.4]], [0, -1, 0], F); q.face('terrazzo', [[-1.4, -.2, -1.6], [1.4, -.2, -1.6], [1.4, 0, -1.6], [-1.4, 0, -1.6]], [0, 0, -1], '#c9c2b4'); }
  if (i === 7) { q.face('strop', [[-3, hp, -1.6], [3, hp, -1.6], [3, hp, 1.4], [-3, hp, 1.4]], [0, -1, 0], F); q.zaz(-3, hp, -6, 3, hp + .2, 1.4, '#e8e4d8'); }
  /* ramena a mezipodesta */
  if (i < 7) {
    rameno(q, .08, 1.4, -1.6, 0, -1); rameno(q, -1.4, -.08, -4.6, 1.4, 1); q.box('terrazzo', -1.4, 1.2, -6, 1.4, 1.4, -4.6, { skip: 'NEWB' }); q.face('strop', [[-1.4, 1.2, -6], [1.4, 1.2, -6], [1.4, 1.2, -4.6], [-1.4, 1.2, -4.6]], [0, -1, 0], F); q.zaz(-1.4, 1.2, -6, 1.4, 1.4, -4.6, '#a39a8c');
    q.surf(-1.4, -6, 1.4, -4.6, 1.4); q.surf(0, -4.6, 1.4, -1.6, 1.4, 0); q.surf(-1.4, -4.6, 0, -1.6, 1.4, H); zabradli(q, i);
    /* stěny kolem ramen */ const vrch = i === 6 ? 5.4 : 0; sikmo(q, 1.33, -1, -1.6, 0, -4.6, 1.4, SIK); sikmo(q, -1.33, 1, -4.6, 1.4, -1.6, 2.8, SIK); if (vrch) { q.face('paint', [[1.33, 1.525, -1.6], [1.33, 2.925, -4.6], [1.33, vrch, -4.6], [1.33, vrch, -1.6]], [-1, 0, 0], C.KREM); q.face('paint', [[-1.33, 2.925, -4.6], [-1.33, 4.325, -1.6], [-1.33, vrch, -1.6], [-1.33, vrch, -4.6]], [1, 0, 0], C.KREM); q.face('strop', [[-1.4, vrch, -6], [1.4, vrch, -6], [1.4, vrch, -1.6], [-1.4, vrch, -1.6]], [0, -1, 0], F); } else { sikmo(q, 1.33, -1, -1.6, 0, -4.6, 1.4, [[1.525, 2.63, 'paint', C.KREM]]); sikmo(q, -1.33, 1, -4.6, 1.4, -1.6, 2.8, [[1.525, 2.63, 'paint', C.KREM]]); }
    const P = pruhy(vrch || 4.0, 1.4); q.lic('z', 1.33, -1, -5.93, -4.6, P); q.lic('z', -1.33, 1, -5.93, -4.6, P); q.lic('x', -5.93, 1, -1.33, 1.33, P, sk ? [] : [[-.85, .85, 2.45, 3.78]]); if (!sk) okno(q, i);
    if (sk) { /* kout pod schody ve sklepě */ q.face('concrete', [[-1.4, 0, -1.6], [1.4, 0, -1.6], [1.4, 0, -6], [-1.4, 0, -6]], [0, 1, 0], '#8f8d85'); q.surf(-1.4, -3.5, 0, -1.6, 0); q.lic('x', -5.93, 1, -1.33, 1.33, [[0, 1.2, 'concrete', '#a7a49a']]); q.face('concrete', [[-1.33, 0, -4.6], [-1.33, 0, -1.6], [-1.33, 2.63, -1.6], [-1.33, 1.23, -4.6]], [1, 0, 0], '#b3b0a5'); q.lic('z', -1.33, 1, -5.93, -4.6, [[0, 1.2, 'concrete', '#a7a49a']]); q.lic('z', 1.33, -1, -5.93, -1.9, [[0, 1.2, 'concrete', '#a7a49a']]); q.col(-1.4, 0, -4.7, 0, 1.3, -3.5); }
  } else { /* konec zábradlí nahoře */ const B = '#7f8a88', P = []; for (let k = 0; k < 11; k++) P.push([BX, B, .1 + k * .12, .5, -1.57, 0, 0, 0, .013, 1.0, .013]); q.l(...P, [D.tah([[-.047, 1.07, -1.6], [-.02, 1.055, -1.575], [.1, 1.05, -1.57], [1.33, 1.05, -1.57]], D.oval(.024, .017, 10)), '#5b2a22', 0, 0, 0, 0, 0, 0, 1, 1, 1], [BX, B, .68, .1, -1.57, 0, 0, 0, 1.3, .04, .012]); q.col(0, 0, -1.66, 1.4, 2, -1.54); }
  /* těla stěn */ const Z = '#a8ad98'; q.zed('z', -1.4, .14, -6, -1.6, 0, H, [], Z); q.zed('z', 1.4, .14, -6, -1.6, 0, H, [], Z); q.zed('x', -1.6, .14, -3, -1.4, 0, H, [], Z); q.zed('x', -1.6, .14, 1.4, 3, 0, H, [], Z); if (i < 7) { q.col(-1.4, 0, -6.1, 1.4, H, -5.95, true); if (!sk) { q.zaz(-1.4, .98, -6.12, 1.4, 2.45, -5.93, Z); q.zaz(-1.4, 2.45, -6.12, -.85, 3.78, -5.93, Z); q.zaz(.85, 2.45, -6.12, 1.4, 3.78, -5.93, Z); } }
  const dw = [[-.5, .4, 0, 2.05]], ds = i === 0 ? [[-1.2, 1.2, 0, 2.3]] : [[-.45, .45, 0, 2.05]]; q.zed('z', -3, .14, -1.6, 1.4, 0, H, dw, Z); q.zed('z', 3, .08, -1.6, 1.4, 0, H, dw, Z); q.zed('x', 1.4, .14, -3, 3, 0, H, ds, Z);
  /* líc stěn podesty */ const P = sk ? [[0, 1.5, 'emajl', '#8f9a94'], [1.5, 1.52, 'plain', '#5b6560'], [1.52, hp, 'concrete', '#c9c5b8']] : pruhy(hp); q.lic('z', -2.93, 1, -1.53, 1.33, P, dw); q.lic('z', 2.96, -1, -1.53, 1.33, P, dw); q.lic('x', 1.33, -1, -2.93, 2.96, P, ds); q.lic('x', -1.53, 1, -2.93, -1.33, P); q.lic('x', -1.53, 1, 1.33, 2.96, P); for (const s of [-1, 1]) q.lic('z', s * 1.33, -s, -1.602, -1.528, P);
  /* práh pod dveřmi */ for (const [x0, z0, x1, z1] of [[-3.1, -.5, -2.93, .4], [2.96, -.5, 3.1, .4]].concat(i ? [[-.45, 1.33, .45, 1.5]] : [])) q.box('drevo', x0, 0, z0, x1, .012, z1, { c: '#8f6b48', skip: 'B' });
  zaruben(q, i);
  svitidlo(q, 0, hp, 0); if (i < 7 && i >= 0) svitidlo(q, 0, i === 6 ? 5.4 : 4.0, -5.3, .13);
  vytah(q, i); if (!sk) podrobnosti(q, i);
  q.natrvalo().hotovo(W.scene); for (const id in BYTY) if (BYTY[id].p === i) q.grp.traverse(() => {});
}
function zaruben(q, i) {
  D.zaruben(q, 'z', -3, -.5, .4, .14); D.zaruben(q, 'z', 3, -.5, .4, .1); if (i) D.zaruben(q, 'x', 1.4, -.45, .45, .14);
  if (i > 0) for (const id of [i + 'W', i + 'S', i + 'E']) { const b = BYTY[id]; if (!b.dv) continue; const kam = b.s === 'W' ? 'E' : b.s === 'E' ? 'W' : 'N', old = { '6W': 'vlasta', '5W': 'martin', '4W': 'kucera' }[id]; const d = D.dvere(q, 'b:' + id, kam, b.s === 'W' ? -3.02 : b.s === 'E' ? 3.02 : 1.42, b.s === 'S' ? -.45 : -.5, b.s === 'S' ? .45 : .4, b.dv[0], b.dv[1], { kukatko: 1, spot: old || 'byt:' + id, label: 'Zaklepat' }); d.byt = id; b.dvere = d; }
}
/* jmenovka u dveří */
const PIS = { kov: ['#c9cdca', '#1d2022', 'bold 34px sans-serif'], mosaz: ['#c9a552', '#3a2a10', 'italic 38px Georgia,serif'], bily: ['#f4f2ea', '#23282c', '34px sans-serif'], rucne: ['#f6efd6', '#2a3f7a', 'italic 40px "Segoe Print","Comic Sans MS",cursive'] };
function jmenovka(b) { const [bg, fg, f] = PIS[b.st]; return D.papir('stairs', .15, .05, 256, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); if (b.st !== 'rucne') { g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8); } let s = b.jm; if (b.kdo === 'ines') s = D.cz('Apartmán 7', 'Apartment 7'); g.font = f; const m = g.measureText(s).width, k = Math.min(1, (w - 24) / m); g.save(); g.translate(w / 2, h * .64); g.scale(k, 1); D.text(g, s, 0, 0, f, fg); g.restore(); }, { rough: b.st === 'mosaz' || b.st === 'kov' ? .35 : .7 }); }
function podrobnosti(q, i) {
  const { BX, CY, SP } = K;
  /* číslo patra */ { const m = D.papir('stairs', .5, .5, 128, (g, w) => { D.text(g, i ? String(i) : D.cz('P', 'G'), w / 2, w * .82, 'bold ' + w * .84 + 'px sans-serif', '#7c2f28'); }, { alfa: 1 }); q.add(m, 2.3, 1.98, -1.522); }
  /* jmenovky, zvonky, vypínače, rohožky */
  if (i) for (const s of ['W', 'S', 'E']) { const id = i + s, b = BYTY[id]; const R = s === 'W' ? PI / 2 : s === 'E' ? -PI / 2 : PI, at = (u, v, h, m, r) => s === 'W' ? q.add(m, -2.93 + v, h, -.05 - u, R + (r || 0)) : s === 'E' ? q.add(m, 2.96 - v, h, -.05 + u, R + (r || 0)) : q.add(m, -u, h, 1.33 - v, R + (r || 0)), L = (c, u, v, h, a, bb, d) => s === 'W' ? q.l([BX, c, -2.93 + v, h, -.05 - u, 0, 0, 0, d, bb, a]) : s === 'E' ? q.l([BX, c, 2.96 - v, h, -.05 + u, 0, 0, 0, d, bb, a]) : q.l([BX, c, -u, h, 1.33 - v, 0, 0, 0, a, bb, d]);
    if (b.jm) at(.62, .006, 1.52, jmenovka(b)); L('#ece8dc', .62, .008, 1.38, .06, .09, .016); L('#8f3a30', .62, .018, 1.38, .022, .022, .008); L('#ece8dc', -.66, .007, 1.14, .08, .08, .014); L('#f7f5ec', -.66, .017, 1.14, .05, .055, .008);
    if (b.ro) { const [c, t] = b.ro, m = D.papir('stairs', .62, .38, 256, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let k = 0; k < 2600; k++) { g.fillStyle = 'rgba(' + (k % 2 ? '0,0,0' : '255,255,255') + ',' + (k * 7 % 13) / 90 + ')'; g.fillRect(k * 97 % w, k * 61 % h, 2, 4); } g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 10; g.strokeRect(9, 9, w - 18, h - 18); if (t) D.text(g, t === 'AHOJ' ? D.cz('AHOJ', 'HELLO') : t, w / 2, h * .62, 'bold 50px sans-serif', 'rgba(245,238,215,.85)'); }, { rough: .95 }); m.rotation.order = 'YXZ'; if (s === 'W') q.add(m, -2.55, .013, -.05, PI / 2); else if (s === 'E') q.add(m, 2.58, .013, -.05, -PI / 2); else q.add(m, 0, .013, .98, PI); m.rotation.x = -PI / 2; q.l([BX, '#2a2622', m.position.x, .006, m.position.z, 0, s === 'S' ? 0 : PI / 2, 0, .64, .012, .4]); b.rohoz = m; } }
  /* skříň s elektroměry a hydrant nebo hasicí přístroj */
  if (i) { const x = 1.95, z = 1.33; q.l([BX, '#b7bcb4', x, 1.12, z - .045, 0, 0, 0, 1.0, 1.24, .09], [BX, '#a9aea6', x - .245, 1.12, z - .094, 0, 0, 0, .47, 1.16, .01], [BX, '#a9aea6', x + .245, 1.12, z - .094, 0, 0, 0, .47, 1.16, .01], [CY, '#5c615c', x + .03, 1.12, z - .1, PI / 2, 0, 0, .03, .014, .03], ...[0, 1, 2, 3].flatMap(k => [-1, 1].map(s => [BX, '#6d726c', x + s * .245, .7 + k * .03, z - .1, 0, 0, 0, .26, .01, .004]))); const m = D.papir('stairs', .16, .16, 96, (g, w) => { g.fillStyle = '#f0c52e'; g.beginPath(); g.moveTo(w / 2, 6); g.lineTo(w - 5, w - 10); g.lineTo(5, w - 10); g.fill(); g.strokeStyle = '#1b1b1b'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#1b1b1b'; g.beginPath(); g.moveTo(w * .56, w * .3); g.lineTo(w * .4, w * .6); g.lineTo(w * .5, w * .6); g.lineTo(w * .44, w * .84); g.lineTo(w * .62, w * .52); g.lineTo(w * .51, w * .52); g.fill(); }, { alfa: 1 }); q.add(m, x - .245, 1.42, z - .1005, PI); q.spot('elmer', 'Skříň s elektroměry', x - .5, .5, z - .1, x + .5, 1.74, z + .02); q.col(x - .5, .4, z - .1, x + .5, 1.75, z);
    if (i % 2) { const hx = 1.72; q.l([BX, '#c43a2c', hx, 1.05, -1.47, 0, 0, 0, .56, .56, .12], [BX, '#d8d5c8', hx, 1.05, -1.408, 0, 0, 0, .46, .46, .006], [BX, '#8d8d86', hx + .2, 1.05, -1.4, 0, 0, 0, .03, .09, .02]); const h = D.papir('stairs', .4, .4, 160, (g, w) => { D.text(g, 'HYDRANT', w / 2, w * .3, 'bold 32px sans-serif', '#b5281f'); g.strokeStyle = '#b5281f'; g.lineWidth = 9; g.beginPath(); for (let a = 0; a < 19; a += .2) g.lineTo(w / 2 + Math.cos(a) * a * 2.3, w * .63 + Math.sin(a) * a * 2.3); g.stroke(); }, { alfa: 1 }); q.add(h, hx, 1.05, -1.404); q.spot('hydrant', 'Hydrant', hx - .28, .77, -1.54, hx + .28, 1.33, -1.39); q.col(hx - .28, .7, -1.54, hx + .28, 1.4, -1.4); }
    else { q.l([K.CY, '#8d908a', 1.6, .92, -1.5, PI / 2, 0, 0, .02, .06, .02]); } }
  /* kabelová lišta a krabice */ q.d([BX, '#e2dcc9', -2.905, 2.55, -.1, 0, 0, 0, .04, .03, 2.86], [BX, '#e2dcc9', -2.9, 1.3, -1.5, 0, 0, 0, .05, 2.6, .05], [BX, '#d9d3c0', -2.89, 2.42, -1.44, 0, 0, 0, .07, .18, .16]);
  nouzove(q, 0, 2.36, i ? 1.325 : 1.325, PI);
}
/* venkovní plášť schodišťového jádra a skla oken zvenku */
function plast() {
  const q = D.stavba('out', { cast: false }), f = 'facade'; q.box(f, -1.42, 0, -6.2, -.85, 8 * H, -6.09, { skip: 'BT' }); q.box(f, .85, 0, -6.2, 1.42, 8 * H, -6.09, { skip: 'BT' }); let y = 0; for (let i = 0; i < 7; i++) { q.box(f, -.85, y, -6.2, .85, i * H + 2.45, -6.09, { skip: 'EW' }); y = i * H + 3.78; } q.box(f, -.85, y, -6.2, .85, 8 * H, -6.09, { skip: 'EW' });
  for (let i = 0; i < 7; i++) q.d([K.BX, '#8f9694', 0, i * H + 2.44, -6.24, .12, 0, 0, 1.8, .02, .16]); q.hotovo(W.scene);
  const g = K.merge(Array.from({ length: 7 }, (_, i) => [new T3.PlaneGeometry(1.7, 1.33), '#ffffff', 0, i * H + 3.115, -6.17, 0, PI, 0, 1, 1, 1])), m = new T3.Mesh(g, new T3.MeshBasicMaterial({ color: 0x222a30 })); W.scene.add(m); D.okna = m;
}
/* věci přede dveřmi; čekají na dotažení modelů */
function zabydlet() {
  const V = (i, id, x, z, r, s, y) => D.p[i].vec(id, x, y || 0, z, r || 0, s), M = (i, id, x, y, z, r, s) => D.p[i].put(id, x, y, z, r || 0, { s }), { BX, CY } = K;
  const boty = (i, x, z, r, L) => { const g = new T3.Group(), P = []; L.forEach((c, k) => { for (const s of [-1, 1]) P.push([K.SP, c, k * .27 + s * .055, .05, .03, 0, 0, 0, .09, .1, .25], [BX, c, k * .27 + s * .055, .075, -.05, 0, 0, 0, .08, .11, .1], [BX, '#1b1b1c', k * .27 + s * .055, .008, .02, 0, 0, 0, .088, .018, .26]); }); const m = K.mesh(K.merge(P), 'stairs'); D.p[i].add(m, x, 0, z, r); void g; };
  const regal = (i, x, z, r, c) => { D.p[i].add(K.mesh(K.merge([[BX, c, 0, .3, 0, 0, 0, 0, .8, .02, .28], [BX, c, 0, .04, 0, 0, 0, 0, .8, .02, .28], [BX, c, -.4, .28, 0, 0, 0, 0, .02, .56, .28], [BX, c, .4, .28, 0, 0, 0, 0, .02, .56, .28], [BX, c, 0, .56, 0, 0, 0, 0, .84, .025, .3]]), 'stairs'), x, 0, z, r); };
  boty(1, -2.4, 1.18, 0, ['#4a3a2c', '#2b2f33']); V(1, 'd_box', -2.7, -1.2, .2, 1); V(1, 'b_pcr3', 2.7, .85, PI / 2); boty(1, 2.72, .82, -PI / 2, ['#a5432f']); M(1, 'plantM', .85, 0, 1.12, 0);
  regal(2, -2.72, .86, PI / 2, '#8a6a48'); boty(2, -2.72, .98, PI / 2, ['#3b2d24', '#5a4632']); V(2, 'crutch', -2.82, -.78, 0, 1, 0); V(2, 'g_pot1', 2.68, .9, 0, .8); boty(2, .72, 1.14, PI, ['#6a4a5a']);
  boty(3, -2.7, .72, PI / 2, ['#e8e8e4', '#d9dcd9']); V(3, 'd_wclock', -.02, 1.3, PI, 1, 2.0); V(3, 'b_side', 2.72, .88, 0, .8); V(3, 'g_pot2', 2.72, .88, 0, .55, .61); boty(3, 2.7, -1.0, -PI / 2, ['#26282b', '#7a3b30']);
  V(4, 'toolbox', -2.7, .85, PI / 2); boty(4, -2.7, -.95, PI / 2, ['#5a4a30']); V(4, 'b_pcr2', .85, 1.1, .3); M(4, 'plantL', 2.66, 0, 1.0, 0, .8); boty(4, 2.7, -1.0, -PI / 2, ['#7d4a6a', '#22262a']);
  boty(5, -2.7, .76, PI / 2, ['#c98a3a', '#3f6b8a', '#8a3a4a']); V(5, 'boots', .75, 1.1, PI); V(5, 'g_box1', 2.7, .95, PI / 2, .6); boty(5, 2.7, -1.0, -PI / 2, ['#5d4a3a']);
  M(6, 'plantS', -2.72, .62, .9, 0); V(6, 'b_side', -2.72, .9, 0, .8); boty(6, .74, 1.12, PI, ['#e0e2e4', '#d9503a']); V(6, 'ball', 1.02, 1.12, 0, 1);
  boty(7, .74, 1.12, PI, ['#3a4a5a']); V(7, 'plunger', .98, 1.2, 0, 1); V(7, 'suitcase', 2.68, .95, PI / 2, 1);
  for (const i of [2, 4, 6]) V(i, 'ext', 1.6, -1.42, 0, 1, .55);
  /* parapety na mezipatrech */
  M(0, 'plantM', -.4, 2.46, -5.94, 0); M(0, 'cactus', .35, 2.46, -5.92, 0); M(1, 'plantS', .1, 2.46, -5.93, 1); M(2, 'plantM', .3, 2.46, -5.94, 1); M(2, 'plantS', -.45, 2.46, -5.92, 2); M(3, 'cactus', -.3, 2.46, -5.92, 0); M(4, 'plantM', -.1, 2.46, -5.94, 2); M(5, 'plantS', .45, 2.46, -5.92, 0); M(5, 'cactus', -.5, 2.46, -5.92, 1); V(3, 'b_wstool', 1.0, -5.55, .4, .95, 1.4); V(5, 'b_pchair1', -.95, -5.5, 2.4, 1, 1.4);
  D.p[3].add(K.mesh(K.merge([[CY, '#b9c4bd', 0, .05, 0, 0, 0, 0, .085, .1, .085], [CY, '#6a655c', 0, .03, 0, 0, 0, 0, .07, .04, .07], ...[0, 1, 2, 3].map(k => [CY, '#e8e0cc', Math.cos(k) * .02, .09, Math.sin(k * 2) * .02, .3 * k, 0, .4, .008, .05, .008])]), 'stairs'), .35, 2.46, -5.92);
}
D.schody = { build(k) {
  K = k; W = k.W; T3 = k.T3; H = k.H; C = D.C; const lm = {}; D.lesk = set => lm[set] || (lm[set] = K.patch(new T3.MeshLambertMaterial({ vertexColors: true }), set, { rough: .36 }));
  for (let i = -1; i < 8; i++) patro(i); plast(); D.ready = D.cekani.then(() => { zabydlet(); }).catch(e => console.warn('dům', e));
} };
})();
