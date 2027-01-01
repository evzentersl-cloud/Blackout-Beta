/* Provoz domu: kde hráč je, které patro a místnost se kreslí, dveře, světla a odrazy. Co není vidět, z obrazu úplně zmizí a slunce tam zastoupí plná krabice. */
(function () {
'use strict';
const D = window.Dum, H = 2.8, PI = Math.PI; let W, T3; const DM = {}, HL = {}; let vid = new Set(), z0 = null, uk = 0;
/* zóna: { z: 'schody' | 'hala' | 'chE' | 'chW' | místnost | 'byt', i: patro, byt: '4W' }; null = mimo dům */
D.zona = P => {
  const x = P.x, z = P.z, y = P.y; if (!(x > -12.1 && x < 12.1 && z > -6.1 && z < 6.05) || y < -3.4) return null; const i = Math.floor((y + .45) / H);
  if (Math.abs(x) <= 1.45 && z < -1.5 && !(y < -2.2 && z < -1.7 && x < 0)) return { z: 'schody', i: Math.floor((y + .2) / H), s: 1 }; if (Math.abs(x) < 3.03 && z < 1.43) return { z: 'schody', i };
  if (y < -1) return { z: Math.abs(x) < 3 ? 'vym' : x > 0 ? z > .8 ? 'kryt' : 'skE' : 'skW', i: -1 };
  if (y < 1.2) { if (Math.abs(x) < 1.5) return { z: 'hala', i: 0 }; if (z > -.66 && z < 1.46) return { z: x > 0 ? 'chE' : 'chW', i: 0 }; if (x > 0) return { z: z > 0 ? x < 6 ? 'kocar' : 'dilna' : x < 8.95 ? 'sklad' : 'domov', i: 0 }; return { z: z > 0 ? 'klub' : x > -8.95 ? 'pradel' : 'susar', i: 0 }; }
  const b = i + (x > 3.03 ? 'E' : x < -3.03 ? 'W' : 'S'); return { z: 'byt', i, byt: b };
};
const CHOD = { sklad: 'chE', domov: 'chE', kocar: 'chE', dilna: 'chE', pradel: 'chW', susar: 'chW', klub: 'chW' }, DV = { sklad: 'sklad', domov: 'domov', kocar: 'kocar', dilna: 'dilna', pradel: 'pradel', susar: 'susar' };
const otev = id => D.dv[id] && D.dv[id].o > .015, patra = (V, a, b) => { for (let i = Math.max(-1, a); i <= Math.min(7, b); i++) V.add('p' + i); };
/* co je odsud vidět */
function videt(S, P, q, c) {
  const V = new Set(); if (!q) { if (P.z > 5.5 && Math.abs(P.x) < 12 && P.z < 26 && P.y < 4) { V.add('hala'); V.add('p0'); } if (P.y > 3 && P.x > 5.5) ; return V; }
  if (q.z === 'byt') { if (q.byt === '6E') { if (S.door || c.mine || c.fdo) patra(V, q.i - 1, q.i + 1); } else { V.add('b' + q.byt); V.add('p' + q.i); if (otev('b:' + q.byt)) patra(V, q.i - 1, q.i + 1); } }
  else if (q.z === 'schody') { /* schodiště jen o patro nahoru a dolů; z mezipatra je vidět i strop horní chodby a ten patří k dalšímu patru */ patra(V, q.i - 1, q.i + (P.y - q.i * H > .5 ? 2 : 1)); if (q.i === 0 || q.i === -1 && q.s) { V.add('hala'); V.add('chE'); V.add('chW'); V.add('klub'); } if (q.i <= 0) { V.add('vym'); V.add('skE'); V.add('skW'); } for (const s of 'WSE') if (otev('b:' + q.i + s)) V.add('b' + q.i + s); }
  else if (q.i === 0) { patra(V, -1, 1); V.add('hala'); V.add('klub'); if (q.z === 'hala') { V.add('chE'); V.add('chW'); } else { const ch = CHOD[q.z] || q.z; V.add(ch); V.add(q.z); if (otev('chE')) V.add('chE'); if (otev('chW')) V.add('chW'); if (ch === q.z || otev(DV[q.z])) for (const m in CHOD) if (CHOD[m] === ch && (otev(DV[m]) || m === 'klub')) V.add(m); } }
  else { V.add(q.z); patra(V, -1, 0); if (q.z !== 'skW') { V.add('skE'); if (q.z === 'kryt' || q.z === 'skE') V.add('kryt'); } if (q.z === 'vym' || otev('vym')) V.add('vym'); if (otev('skE')) { V.add('skE'); if (q.z === 'schody') V.add('kryt'); } if (otev('skW')) V.add('skW'); }
  if (V.has('skE')) V.add('kryt'); return V;
}
const skup = k => k[0] === 'p' && k.length < 4 ? D.p[+k.slice(1)] : k === 'hala' ? D.hala : k === 'chE' ? D.qE : k === 'chW' ? D.qW : k[0] === 'b' && D.byt[k.slice(1)] ? D.byt[k.slice(1)].q : D.mista[k];
/* všechno, co se do domu přidává a zase z něj mizí */ D.skupiny = () => ['hala', 'chE', 'chW', ...Object.keys(D.mista), ...[-1, 0, 1, 2, 3, 4, 5, 6, 7].map(i => 'p' + i)].map(k => skup(k).grp);
/* plná krabice místo nenačteného bytu nebo zavřené místnosti */
function krabice() {
  const K = (id, x0, y0, z0, x1, y1, z1) => { const m = Stiny.hull(x0, y0, z0, x1, y1, z1); HL[id] = { m, y: m.position.y, on: true }; };
  for (const id in D.BYTY) { if (id === '6E') continue; const b = D.BYTY[id], y = b.p * H, [x0, x1, z0] = b.s === 'E' ? [3.1, 11.95, -6.05] : b.s === 'W' ? [-11.95, -3.1, -6.05] : [-2.98, 2.98, 1.5]; K('b' + id, x0, y - .1, z0, x1, y + H - .1, 6.0); } K('zapad', -23.9, 0, -6.05, -12.1, 8 * H, 6);
  for (const [id, x0, z0, x1, z1] of [['kocar', 1.6, 1.52, 5.95, 5.9], ['dilna', 6.05, 1.52, 11.95, 5.9], ['sklad', 3.12, -5.9, 8.9, -.72], ['domov', 9.02, -5.9, 11.95, -.72], ['klub', -11.95, 1.52, -1.6, 5.9], ['pradel', -8.9, -5.9, -3.12, -.72], ['susar', -11.95, -5.9, -9.02, -.72], ['chE', 3.05, -.58, 11.95, 1.38], ['chW', -11.95, -.58, -3.05, 1.38]]) K(id, x0, .02, z0, x1, 2.68, z1);
}
function plna(id, on) { const h = HL[id]; if (!h || h.on === on) return; h.on = on; h.m.position.y = on ? h.y : -500; h.m.updateMatrixWorld(true); }
D.start = () => { W = World; T3 = THREE; krabice(); for (const id in D.dv) if (id.startsWith('sk:')) D.dv[id].zamek = id; D.byt = D.byt || {}; for (const k of ['hala', 'chE', 'chW', ...Object.keys(D.mista), ...[-1, 0, 1, 2, 3, 4, 5, 6, 7].map(i => 'p' + i)]) { const q = skup(k); q.grp.traverse(o => { o.matrixAutoUpdate = false; o.updateMatrix(); }); for (const id in D.dv) if (D.dv[id].g.parent === q.grp) D.dv[id].g.matrixAutoUpdate = true; if (q.grp.parent) q.grp.parent.remove(q.grp); } };

/* ---------- dveře ---------- */
const ZAM = { sklad: 1, domov: 1, kryt: 1, vym: 1, klub2: 1 };
D.zamceno = (S, id) => { const d = S.dum || (S.dum = {}); d.zam = d.zam || Object.assign({}, ZAM); if (id.startsWith('sk:')) return id !== 'sk:6E' && !d.zam['o' + id]; return !!d.zam[id]; };
D.odemkni = (S, id, v) => { D.zamceno(S, id); if (v) S.dum.zam[id] = 1; else delete S.dum.zam[id]; };
D.cvak = (id, cil) => { const d = D.dv[id]; if (!d || d.cil === cil) return; d.cil = cil; d.t = 0; if (window.Zvuk) { const at = [d.x, d.y + 1, d.z], kov = d.typ === 'plech' || d.typ === 'kryt', o = { at, v: d.typ === 'late' ? .5 : .8 }; if (kov) { Zvuk.play('plech', Object.assign({ r: cil ? 1.1 : .85 }, o)); if (d.typ === 'kryt') Zvuk.play('vrz', { at, v: .7, r: .7 }); } else Zvuk.play(cil ? 'dvO' : 'dvZ', o); } };
/* E na dveřích chodby: otevřít nebo zavřít; zamčené nic neudělají a vrátí se false, aby se ukázala nabídka */
D.klik = (S, id) => { const d = D.dv[id]; if (!d) return true; if (!d.cil && d.zamek && D.zamceno(S, d.zamek)) return false; D.cvak(id, d.cil ? 0 : 1); return true; };
function dvere(S, dt, c) {
  const P = c.P; for (const id in D.dv) { const d = D.dv[id]; if (id === 'klub') { d.o = Math.abs(d.g.rotation.y - d.r) / 1.4; continue; } const kr = Math.abs(P.y - d.y) < 1.2 ? Math.hypot(P.x - d.x, P.z - d.z) : 9;
    if (d.cil && !d.drz) { d.t = (d.t || 0) + dt; if (d.t > 9 && kr > 2.6 && !d.byt && d.typ !== 'late') D.cvak(id, 0); }
    if (!d.cil && d.o < .02 && !d.g.userData.v) { d.o = 0; continue; } const kam = d.r + (d.cil ? 1.4 * (d.mira || 1) : kr < .5 && d.o > .2 ? 1.4 : 0) * (d.sm || 1); c.swing(d.g, kam, d.typ === 'kryt' ? 3 : 6); d.o = Math.abs(d.g.rotation.y - d.r) / 1.4; d.c.on = d.o < .4; if (c.shove && d.typ !== 'late') c.shove(d.g, [1, 0], .86); }
}

/* ---------- hlavní krok ---------- */
D.update = (S, dt, c) => {
  if (D.lng !== Lang.cur) { if (D.lng) D.jazyk(); D.lng = Lang.cur; }
  const P = c.P, q = D.tu = D.zona(P); if (c.cam) { /* pod zemí nemá smysl kreslit ulici */ const far = q && q.i === -1 && !q.s && q.z !== 'schody' ? 26 : 620; if (c.cam.far !== far) { c.cam.far = far; c.cam.updateProjectionMatrix(); } } if (D.obsluha) D.obsluha(S, dt, c, q); const V = videt(S, P, q, c); for (const k in D.byt) if (D.byt[k].drz) V.add('b' + k);
  for (const k of vid) if (!V.has(k)) { const g = skup(k); if (g && g.grp.parent) g.grp.parent.remove(g.grp); plna(k, true); } for (const k of V) { const g = skup(k); if (g && !g.grp.parent) { g.grp.userData.sk = k; W.scene.add(g.grp); g.grp.updateMatrixWorld(true); } if (g) plna(k, false); } vid = V; D.vid = V;
  /* postavené byty jen na patře, kde hráč je; když odejde, po chvilce se zase uklidí */
  if ((uk += dt) > 1.5) { uk = 0; for (const id in D.byt) { const b = D.byt[id]; if (b.drz || V.has('b' + id) || q && q.i === +id[0]) b.mimo = 0; else if ((b.mimo = (b.mimo || 0) + 1) > 5) { D.byty.zbor(id); break; } } }
  dvere(S, dt, c); const nz = !c.on && S.t >= 0 && S.t < 75 && !S.back; for (const l of D.nouz) l.visible = c.on || nz; if (D.okna) { const e = c.d, k = c.on ? 1 - e * .8 : 0; D.okna.material.color.setRGB(.012 + e * .13 + k * .62, .016 + e * .165 + k * .5, .026 + e * .2 + k * .26); }
};
/* světla kolem hráče na chodbách, ve sklepě a v cizích bytech: [x, y, z, barva, síla, dosah] */
D.lampyTu = (S, P, on, f, sag) => {
  const q = D.tu; if (!q || q.byt === '6E') return null; const L = []; if (on) { const y = q.i * H, m = D.mist[q.z]; for (const l of D.lampy) { let ok; if (q.z === 'schody') ok = Math.abs(l.x) < 1 && l.z < 1 && (l.y > y - .4 || q.s && l.y > y - 1.8) && l.y < y + 4.3 || q.i === 0 && l.x === 0 && l.z > 1 && l.y > 0 && l.y < 3; else if (q.z === 'hala') ok = l.x === 0 && l.y > 0 && l.y < 3; else if (q.z === 'byt') ok = 0; else if (m) ok = l.x > m.x0 && l.x < m.x1 && l.z > m.z0 && l.z < m.z1 && l.y > m.y && l.y < m.y + 3; else ok = q.z[2] === (l.x > 0 ? 'E' : 'W') && l.y < 0 && Math.abs(l.x) > 3 && l.z < .8; if (ok) L.push([l.x, l.y - .16, l.z, '#ffe4b8', (l.r > .15 ? 1.15 : .8) * (sag || 1), l.r > .15 ? 8.5 : 7]); } }
  else if (S.t < 75 && S.t >= 0 && !S.back) for (const i of [q.i]) if (q.z === 'schody' || q.z === 'hala') L.push([0, i * H + 2.3, 1.0, '#5fe08a', .22, 6]);
  if (D.sviti) for (const l of D.sviti(S, P, on, f, q)) L.push(l); if (q.z === 'klub' && !on && window.Club) Club.svetla(S, f, L); L.sort((a, b) => Math.hypot(a[0] - P.x, a[1] - P.y - 1.5, a[2] - P.z) - Math.hypot(b[0] - P.x, b[1] - P.y - 1.5, b[2] - P.z)); return L;
};
/* odrazy: která spočítaná místa zrovna platí */
D.odrazy = (S, P, W1, base, on, sag, d, uvnitr) => {
  const q = D.tu, L = [], ob = W1.obloha, sl = W1.slunce, la = on ? [.95 * sag, .8 * sag, .56 * sag] : null, b2 = base.map(v => v * .8); if (q || uvnitr) { const y = P.y; if (!uvnitr || S.door || q && q.byt !== '6E') L.push({ id: 'schody', at: [0, 0, 0], W: { obloha: ob.map(v => v * 1.25), lampy: la }, base: b2, do: 22.4 });
    if (uvnitr) L.push({ id: 'byt', at: [0, 6 * H, 0], W: W1, base }); if (q && q.byt && q.byt !== '6E' || D.hled) { const id = q && q.byt && q.byt !== '6E' ? q.byt : D.hled, r = D.byt[id]; if (r) { const s = D.svetlaBytu ? D.svetlaBytu(S, id, on, sag) : {}; L.push({ id: id[1] === 'S' ? 'bytS' : 'byt', at: [0, +id[0] * H, 0], W: Object.assign({ obloha: ob, slunce: sl, lampy: la && la.map(v => v * .8) }, s), base, mir: id[1] === 'W' }); } }
    if (q && y < 2.2 && y > -1.6 && !uvnitr) L.push({ id: 'prizemi', at: [0, 0, 0], W: { obloha: ob, slunce: sl, lampy: la }, base: b2 }); else if (q && y <= -1.6) L.push({ id: 'sklep', at: [0, 0, 0], W: { lampy: la }, base: b2.map(v => v * .7) }); }
  Svetlo.sada(L);
};
})();
