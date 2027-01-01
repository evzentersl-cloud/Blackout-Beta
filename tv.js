/* Televize: co zrovna běží, zvuk a obrazovky v bytě, v klubovně i u sousedů. Obraz kreslí studio.js, program a texty drží vysilani.js. */
(function () {
'use strict';
const X = {}, cl = (v, a, b) => Math.max(a, Math.min(b, v)), DRUH = ['zpr', 'hok', 'pvy'], ZN = 5.4; let K, T3, AC = null, C = null, led = null, T = 0, nx = 0, A = null, b = null, h = null, nac = 0, zap = 0, hz = 0, dT = 0, prv = null, chl = 1, dav = 0, ud = 0, bru = 0, vitr = 0, H0 = null, BYT = null;
const en = () => window.Lang && Lang.cur === 'en', pam = {}, now = () => AC.currentTime;

/* ---------- obrazovky ---------- */
/* at místo, n kam se dívá, ref jak daleko je slyšet */
const OB = X.OB = []; let mat = null;
X.obrazovka = o => { OB.push(o); if (mat) o.m.material = mat; o.m.visible = false; return o; };
X.build = kit => {
  K = kit; T3 = K.T3; const m = K.W.tv; K.W.powered.splice(K.W.powered.indexOf(m), 1); BYT = X.obrazovka({ id: 'byt', m, at: [10.3, K.FY + 1.1, -.6], n: [0, 1], ref: 2 });
  led = K.glow('#ff2a20', new T3.BoxGeometry(.012, .008, .006), 10.86, K.FY + .755, -.634); K.W.scene.add(led);
};
/* obraz, lidé a fotografie se načtou s první zapnutou televizí */
function priprav() { if (nac) return; nac = 1; Studio.init(K, Gfx.R()); mat = new T3.MeshBasicMaterial({ map: Studio.tex, color: new T3.Color(1.08, 1.08, 1.08) }); for (const o of OB) o.m.material = mat; Studio.nacti(); if (window.Radio) Radio.hudba(); }
/* obrazovka u sousedů se staví s bytem */
const cizi = m => m.userData.tv || (m.updateMatrixWorld(true), m.userData.tv = (p => ({ id: 's', m, at: [p.x, p.y, p.z], n: (d => [d.x, d.z])(new T3.Vector3(0, 0, 1).applyQuaternion(m.getWorldQuaternion(new T3.Quaternion()))), ref: 1.6 }))(m.getWorldPosition(new T3.Vector3())));
/* která televize je nejblíž a co na ní běží */
function najdi(S, c) {
  const L = [], vec = !c.on && Vys.vecerId(S); if (c.on && S.tv.on) L.push([BYT, S.tv.ch % 3]); for (const o of OB) if (o !== BYT && (c.on || vec && o.id === 'klub')) L.push([o, c.on ? 0 : 3]); if (c.on && window.Dum && Dum.byt) for (const k in Dum.byt) { const q = Dum.byt[k].q; if (q && q.tvz && q.tvz.visible) { if (mat && q.tvz.material !== mat) q.tvz.material = mat; L.push([cizi(q.tvz), k.charCodeAt(0) % 3]); } }
  let r = null, m = 19; for (const [o, ch] of L) { const d = Math.hypot(o.at[0] - c.P.x, (o.at[1] - c.P.y - 1.5) * 2.5, o.at[2] - c.P.z); if (d < m) { m = d; r = { o, ch, d }; } } if (!r && c.mode === 'title' && c.on && S.tv.on) r = { o: BYT, ch: 0, d: 3 }; return r;
}

/* ---------- co běží ---------- */
/* osa pořadu: znělka, věty, přestávka a znovu */
function osa(p, kind, zn, od) { const Q = [...(zn ? [{ op: 1, d: ZN, zn }] : []), ...p.L, { pz: 1, d: zn ? 7 : 3 }], o = { key: p.id, kind, Q, i: 0, u: 0, vec: kind === 'vec' ? p.id : 0, sl: 0 }; let s = 0; for (const q of Q) s += q.d; let z = (od || 0) % s; while (z > Q[o.i].d && o.i < Q.length - 1) z -= Q[o.i++].d; o.u = z > .8 ? z : 0; return o; }
function porad(S, ch, titul) {
  if (titul) return { key: 'titul', kind: 'zpr', Q: [0, 1, 2, 3].flatMap(i => Vys.tvP('t_n' + (i + 1)).L), i: 0, u: 0 };
  if (ch === 3) { const p = Vys.tvP(Vys.vecerId(S)); return pam[p.id + en()] || (pam[p.id + en()] = osa(p, 'vec', 'zprtv', Math.max(0, (Vys.hodina(S) - 19) * 60 / Math.max(.1, dT)))); }
  if (S.t < 0) { const p = Vys.tvPred(S, ch); return { key: p.id, kind: DRUH[ch], Q: p.L, i: 0, u: 0, jen: 1 }; }
  const p = Vys.tvPo(S, ch), kp = 'd' + p.id + en(); return pam[kp] || (pam[kp] = osa(p, DRUH[ch], [' zprtv', '', 'pocasi'][ch].trim(), 0));
}
const klic = (S, ch) => ch === 3 ? Vys.vecerId(S) : S.t < 0 ? Vys.tvPred(S, ch).id : Vys.tvId(S, ch);

/* ---------- zvuk ---------- */
function obvod() {
  if (C || !AC || !window.Zvuk || !Zvuk.sbernice) return !!C; const g = v => { const q = AC.createGain(); q.gain.value = v; return q; }, f = (t, fr, q) => { const z = AC.createBiquadFilter(); z.type = t; z.frequency.value = fr; z.Q.value = q; return z; }; C = { in: g(1), hp: f('highpass', 130, .7), lp: f('lowpass', 8200, .6), pos: Zvuk.sbernice({ at: [0, 0, 0], ref: 2 }) }; C.in.connect(C.hp).connect(C.lp).connect(C.pos.g);
  const n = AC.sampleRate * 2.7 | 0, B = AC.createBuffer(1, n, AC.sampleRate), d = B.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; C.B = B; const sum = (t, fr, q) => { const s = AC.createBufferSource(), z = f(t, fr, q), v = g(0); s.buffer = B; s.loop = true; s.connect(z).connect(v).connect(C.in); s.start(); return v.gain; }; C.dav = sum('bandpass', 640, .55); C.dav2 = sum('bandpass', 1250, .8); C.sum = sum('highpass', 1600, .4); return true;
}
const set = (p, v, k) => p.setTargetAtTime(v, now(), k || .08), sy = (type, f0, t, d, v, f1) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.linearRampToValueAtTime(f1, t + d * .6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .03); g.gain.setValueAtTime(v, t + d * .75); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g).connect(C.in); o.start(t); o.stop(t + d + .03); };
const brusle = v => { const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), t = now(), d = .09 + Math.random() * .16; s.buffer = C.B; f.type = 'bandpass'; f.frequency.value = 3600 + Math.random() * 2600; f.Q.value = 1.1; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .3); g.gain.linearRampToValueAtTime(0, t + d); s.connect(f).connect(g).connect(C.in); s.start(t, Math.random() * 2); s.stop(t + d + .02); };
function ticho() { if (h) { h.stop(.04); h = null; } if (H0) { H0.dead = 1; if (H0.s) { H0.g.gain.cancelScheduledValues(now()); H0.g.gain.setTargetAtTime(0, now(), .06); H0.s.stop(now() + .4); } H0 = null; } }
function znelka(id, od) { const m = H0 = { t0: now() - od }; Radio.pisen(id).then(B => { if (!B || m.dead) return; const z = now() - m.t0; if (z > B.duration - .3) return; m.s = AC.createBufferSource(); m.s.buffer = B; m.g = AC.createGain(); m.g.gain.setValueAtTime(0, now()); m.g.gain.linearRampToValueAtTime(.24, now() + .04); m.s.connect(m.g).connect(C.in); m.s.start(now(), Math.max(0, z)); }).catch(() => 0); }
/* pustí zvuk k tomu, co právě začíná nebo už běží */
function pust(q) {
  if (b.zk === q) return; b.zk = q; ticho(); hz = 0; if (q.op) { if (b.u < ZN - 1) znelka(q.zn, b.u); return; }
  if (q.v && b.u < q.d - .6) h = Hlas.rekni(q.lg === 'en' ? '“' + q.t + '”' : '„' + q.t + '“', { hlas: q.v, lg: q.lg, ch: 'tv', vystup: C.in, od: b.u > .3 ? b.u : 0, v: .9, cid: [Studio.KDO[q.v]] });
}
/* co je slyšet v pozadí: vítr, lidé, hala */
function pozadi(q, bad, dt) {
  const pic = (q.pic || '').replace('zive:', ''), zv = /^zive:/.test(q.pic || ''), t = Studio.TIT[pic] || {}, hok = b.kind === 'hok', vnitrek = /schody|telocvicna|obchod|nemocnice|kamna|klubovna|pekarna|trida|dispecink/.test(pic), vi = hok || q.op || q.pz ? 0 : t.s ? .5 : zv && !vnitrek ? .32 : 0; vitr += (vi - vitr) * Math.min(1, dt * 4); const o = { vystup: C.in, tc: .1 };
  if (vitr > .01) Zvuk.hum('tvv', 'vitr', vitr, Object.assign({ lp: 5200, r: 1.12 }, o)); if (zv && /obchod|telocvicna|cisterna|nemocnice|dalnice|vydejna|bozena|pytle|trida|kamna|dispecink|ulice/.test(pic)) Zvuk.hum('tvl', 'lidi', .34, Object.assign({ lp: 3800 }, o)); set(C.sum, bad * .22, .012);
  let e = 0; if (hok) { const hr = /^(hra|gol)/.test(pic), px = Studio.puk ? Math.abs(Studio.puk()) : 0, gol = pic === 'gol' && b.u > 2.3; e = gol ? 1 : hr ? .26 + cl((px - 13) / 11, 0, 1) * .42 : { sero: .34, casomira: .46, cekani: .2, tma: .14 }[pic] || .2; if (gol && !b.trub) { b.trub = 1; for (const f of [155.6, 233.1, 311.1]) sy('sawtooth', f, now() + .1, 2.3, .11); } if (pic !== 'gol') b.trub = 0;
    if (hr && (ud -= dt) < 0) { ud = .45 + Math.random() * 1.7; Zvuk.play(Math.random() < .18 ? 'bus' : 'pD', { vystup: C.in, v: .34 + Math.random() * .3, r: 1.45 + Math.random() * .4 }); } if (hr && (bru -= dt) < 0) { bru = .16 + Math.random() * .4; brusle(.05 + Math.random() * .05); } if (pic === 'casomira' && Math.random() < dt * 1.5) { const f = 1700 + Math.random() * 900; sy('sine', f, now(), .35 + Math.random() * .5, .025, f * 1.35); } }
  dav += (e - dav) * Math.min(1, dt * (e > dav ? 5 : .9)); if (hok || dav > .01) { set(C.dav, dav * .5 * (.88 + .12 * Math.sin(T * 1.7) * Math.sin(T * .53)), .15); set(C.dav2, dav * dav * .3, .15); if (dav > .03) { Zvuk.hum('tvd', 'lidi', .5 + dav * .5, Object.assign({ r: 1.08, lp: 5200 }, o)); Zvuk.hum('tvd2', 'lidi', .35 + dav * .5, Object.assign({ r: .87, lp: 4200, off: 9 }, o)); } } else { set(C.dav, 0); set(C.dav2, 0); }
}

/* ---------- jeden snímek obrazu ---------- */
const V = {}, videt = (o, cam) => { if (!cam) return false; if (!V.a) { V.a = new T3.Vector3(); V.b = new T3.Vector3(); } const v = V.a.set(o.at[0] - cam.position.x, o.at[1] - cam.position.y, o.at[2] - cam.position.z), d = v.length(); if (d > 17 || -(v.x * o.n[0] + v.z * o.n[1]) < 0) return false; return d < 1.2 || v.dot(cam.getWorldDirection(V.b)) / d > .42; };
const SK = ['DOM ', ' HOS'], hodiny = S => { const m = Math.floor(((Vys.hodina(S) % 24) + 24) % 24 * 60); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
function skore(S, q) { const po = S.t >= 0, i = b.Q.indexOf(q), s = !po ? '2 : 1' : q.pic === 'hra31' || q.pic === 'gol' && b.u > 2.4 || q.pz ? '3 : 1' : '2 : 1', c = !po ? q.pic === 'hra' ? 252 - b.u : 238 : q.pic === 'hra31' || q.pz ? 48 - b.u : q.pic === 'gol' ? 171 - Math.min(b.u, 2.4) : 238 - b.u - i * 11, m = Math.max(0, Math.floor(c)); return [(en() ? 'HOME ' : SK[0]) + s + (en() ? ' AWAY' : SK[1]), !po && q.pic !== 'hra' && q.pic !== 'sero' ? '' : Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0')]; }
function snimek(S, ch, dt, bad, dim, zrn) {
  const q = b.Q[b.i], r = q.v ? q : b.Q.find(x => x.v), i = b.Q.indexOf(q); if (q.v) b.pic = q.pic;
  Studio.draw({ kind: b.kind, pic: q.v ? q.pic : b.kind === 'hok' ? S.t < 0 ? 'hra' : 'hra31' : b.kind === 'pvy' ? r.pic : 'studio', who: r.v, u: b.u, d: q.d, mluvi: !!q.v && (h ? h.bezi() && !h.ceka : b.u < q.d - .3), time: T, dt, S, hod: hodiny(S), ch: ch === 3 ? 0 : ch, alarm: b.kind === 'zpr' && (b.key === 't_n5' || b.key === 't_n6'), bad, dim, zrn, op: q.op ? cl(b.u / ZN, .001, 1) : q.pz && b.kind !== 'hok' ? .985 : 0, cc: q.v && (Hlas.mod !== 1 || b.zk === q && !h) ? q.x : '', prvni: !!q.v && !b.Q.slice(0, i).some(x => x.v === q.v) && !/^t_n[45]$/.test(b.key), back: S.t >= 0, skore: b.kind === 'hok' ? skore(S, q) : null, gol: b.u > 2.4 && b.u < 6.5 });
}

/* ---------- každý snímek hry; vrací text, který se má ukázat jako titulek ---------- */
X.update = (S, dt, c) => {
  T += dt; AC = c.AC; if (prv !== null && dt > .001) { const v = (S.t - prv) / dt; if (v > 0 && v < 4) dT += (v - dT) * .05; } prv = S.t; const titul = c.mode === 'title'; if ((zap -= dt) < 0) { zap = .2; A = najdi(S, c); } const byt = c.on && S.tv.on; BYT.m.visible = byt; led.visible = c.on && !S.tv.on; const ve = !c.on && Vys.vecerId(S); for (const o of OB) if (o !== BYT) o.m.visible = c.on || !!ve; X.klub = ve ? 1 : 0;
  if (A && (A.ch === 3 ? !ve : !c.on || A.o === BYT && !S.tv.on)) A = null; if (A && A.o === BYT && c.on && !titul) A.ch = S.tv.ch % 3;
  if (!A || !window.Studio) { if (b || X.hraje) { if (AC && C) { ticho(); Zvuk.tlum(C.pos, 0); } b = null; X.hraje = false; dav = vitr = 0; } return ''; } if (!nac) { priprav(); chl = 0; }
  const ch = A.ch, k = titul ? 'titul' : klic(S, ch), o = A.o, P = c.P; let tx = '', novy = false;
  /* po přepnutí jazyka začne pořad znovu */ if (b && b.lg !== en()) { if (AC && C) ticho(); b = null; }
  /* nový pořad: rozmluvená věta se smí dopovědět */
  if (!b || b.key !== k || b.o !== o) { const pryc = b && b.jen && h && !h.ceka && h.bezi() && b.o === o && b.ch === ch && S.t < -.4 && h.dur - h.cas() < 3; if (!pryc) { const n = porad(S, ch, titul); if (b && (b.ch !== ch || b.o !== o) || !b) chl = 0; if (AC && C) ticho(); if (n.kdy !== undefined && !titul) { let z = Math.min(400, T - n.kdy) + n.u; while (z > n.Q[n.i].d + .4) { z -= n.Q[n.i].d + .4; n.i = (n.i + 1) % n.Q.length; } n.u = z; } b = n; b.lg = en(); b.o = o; b.ch = ch; b.zk = null; novy = true; } }
  const at = o.at, d = Math.hypot(at[0] - P.x, at[1] - P.y - 1.5, at[2] - P.z), hl = c.active && !titul && AC && AC.state === 'running' ? (S.tv.v === undefined || o !== BYT ? 1 : S.tv.v) * (o.id === 's' ? .5 : 1) : 0, sl = hl > 0 && d < 17 && obvod(); X.hraje = sl;
  /* posun v čase */
  let q = b.Q[b.i]; if (c.active || titul) { let w = dt; if (h && !h.dead) { if (h.ceka) { if ((hz += dt) < 1.6) w = 0; } else { q.d = h.dur + .12; b.u = Math.max(b.u, h.cas() - dt); } } b.u += w; if (sl && b.lis !== undefined) b.lis += dt; if (!b.jen && b.u > q.d + (q.v ? .38 : 0)) { if (q.v && b.lis > q.d * .5) b.sl++; b.lis = 0; if (b.vec && b.i === b.Q.length - 2 && b.sl >= (b.Q.length - 2) * .6) Vys.divak(S, b.vec); b.i = (b.i + 1) % b.Q.length; if (!b.i) b.sl = 0; b.u = 0; b.zk = null; q = b.Q[b.i]; novy = true; } if (b.lis === undefined) b.lis = 0; b.kdy = T; }
  /* první úkol: chvíli se dívat */ if (o === BYT && S.t < 0 && c.active && d < 5 && !S.flags.tv && videt(o, c.cam) && (X.div = (X.div || 0) + dt) > 5) S.flags.tv = 1;
  /* kolísání sítě před výpadkem */ const z = S.t < 0 && S.t > -3.6 ? (S.t + 3.6) / 3.6 : 0, bu = z > 0 && Math.sin(T * 3.1) + Math.sin(T * 7.7) > 1.5 - z * 1.7, bad = titul ? 0 : bu ? .25 + z * .7 : z * .05; chl = Math.min(1, chl + dt * (ch === 3 ? .5 : 2.6));
  if (sl) { const mluvi = Hlas.CH.lidi ? .42 : 1; Zvuk.tlum(C.pos, hl * mluvi * (bu && Math.sin(T * 41) > .3 ? .35 : 1), at); pust(q); pozadi(q, bad, dt); } else if (C) { if (h || H0) { ticho(); b.zk = null; } Zvuk.tlum(C.pos, 0); dav = vitr = 0; }
  if (novy && q.v && sl && d > 3.4 && d < 12 && (Hlas.mod !== 1 || !h)) tx = q.x;
  if ((nx -= dt) <= 0 && videt(o, c.cam)) { const kr = [.1, .1, .062, .042][Gfx.q] || .062; nx = Math.max(0, Math.min(kr, nx + kr)); snimek(S, ch, Math.max(kr, dt), bad, cl(chl * 1.6 - .5, 0, 1) * (bu ? 1 - z * .3 : 1), ch === 3 ? cl(1 - chl * 1.3, 0, 1) : 0); X.kr = (X.kr || 0) + 1; }
  return tx;
};
/* světlo, které obrazovka vrhá do tmavé místnosti: [x, y, z, barva, síla, dosah] */
const BAR = { op: '#5f8dff', zive: '#c4d2e6', pvy: '#9cc8ff', hok: '#dbe8ff', st: '#a8bfff' }; let sv = 0, svb = null;
X.svetlo = dt => {
  if (!A || !b || !X.klub) { sv = 0; return null; } const q = b.Q[b.i], pic = b.pic || '', k = q.op ? 'op' : /^zive:/.test(pic) ? 'zive' : b.kind === 'hok' ? 'hok' : b.kind === 'pvy' ? 'pvy' : 'st', c = /tma|vypadek/.test(pic) ? .3 : k === 'zive' ? .8 : 1; svb = svb || new T3.Color(); if (!sv) svb.set(BAR[k]); else svb.lerp(BAR['_' + k] || (BAR['_' + k] = new T3.Color(BAR[k])), Math.min(1, dt * 9));
  sv += (c * chl - sv) * Math.min(1, dt * 12) + 1e-5; const o = A.o; return [o.at[0] + o.n[0] * .75, o.at[1] + .1, o.at[2] + o.n[1] * .75, svb, sv * (.62 + Math.sin(T * 5.3) * .03 + Math.sin(T * 13.7) * .025), 6.5];
};
X.svitiTo = s => !!(A && b) && /televize$/i.test(s.label);
X.hush = () => { if (AC && C) ticho(); };
X.co = () => b && { key: b.key, i: b.i, u: b.u, d: b.Q[b.i].d, ch: b.ch, o: b.o.id, h: !!h, sl: b.sl, lis: b.lis }; X.b = () => b; window.TV = X;
})();
