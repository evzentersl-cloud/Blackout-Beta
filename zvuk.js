/* Blackout: zvuk
   nahrávky ze zvuk_data.js (vyrábí tools/sounds.py), prostor kolem hráče, ozvěna místností, motor po otáčkách */
(function () {
'use strict';
const Z = window.Zvuk = { ok: false, gate: 1 }, LEAD = .12, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let AC = null, master = null, wet = null, dry = null, D = null, frame = 0, room = null, count = 0;
const buf = {}, last = {}, live = {}, busy = {}, ear = [0, 0, 0], oz = {}, irs = {}, held = {};

/* ---------- start a dekódování ---------- */
/* nejdřív to, co se ozve hned: kroky, dveře, auto; dlouhé smyčky nakonec */
Z.init = function (ac, m) {
  if (AC || !window.ZVUK) return; AC = ac; master = m; D = Object.assign(window.ZVUK, window.ZVUK_M || {}); Z.D = D; wet = AC.createGain(); dry = AC.createGain(); wet.connect(master); dry.connect(master);
  /* ozvěny všech míst se připraví předem po jedné, ať se na ně při vstupu nečeká */ { const L = Object.keys(ROOM), dal = () => { const k = L.shift(); if (!k || !AC) return; try { ozvena(k); } catch (e) { /* připraví se až na místě */ } setTimeout(dal, 60); }; setTimeout(dal, 250); }
  const q = []; for (const id in D) { buf[id] = []; if (LAZY.test(id)) continue; D[id].d.forEach((s, i) => q.push([id, i, s])); } q.sort((a, b) => !!D[a[0]].l - !!D[b[0]].l || a[2].length - b[2].length); Z.left = q.length;
  const step = () => { const x = q.shift(); if (!x) { Z.ok = true; return; } const [id, i, s] = x; let u; try { const b = atob(s); u = new Uint8Array(b.length); for (let k = 0; k < b.length; k++) u[k] = b.charCodeAt(k); } catch (e) { u = null; } D[id].d[i] = 0; const go = () => { Z.left--; if (Z.left % 6) step(); else setTimeout(step, 4); }; if (!u) return go(); const p = AC.decodeAudioData(u.buffer, b => { buf[id][i] = b; go(); }, () => { Z.bad = (Z.bad || 0) + 1; go(); }); if (p && p.catch) p.catch(() => {}); };
  /* zvuk motorů dorazí, až když hra běží */ Z.pridej = () => { const M = window.ZVUK_M || {}, go = !q.length; for (const id in M) if (!D[id] || D[id] !== M[id]) { D[id] = M[id]; buf[id] = []; if (LAZY.test(id)) continue; M[id].d.forEach((s, i) => { q.push([id, i, s]); Z.left++; }); } if (go && q.length) { step(); step(); } };
  Z.more = L => { const go = !q.length; for (const id of L) if (D[id] && !buf[id].length && D[id].d[0]) { q.push([id, 0, D[id].d[0]]); buf[id].length = 1; Z.left++; } if (go && q.length) step(); }; step(); step(); step();
};
/* kabina cizího auta se rozbalí, až do něj hráč sedne */ const LAZY = /^mot[JK]\d/; Z.need = k => { if (Z.more && buf['mot' + k + '0'] && !buf['mot' + k + '0'].length) Z.more(Array.from({ length: 13 }, (_, i) => 'mot' + k + i)); };
Z.has = id => !!(buf[id] && buf[id].length && buf[id][0]);

/* ---------- posluchač a místnosti ---------- */
Z.ear = function (cam) {
  if (!AC) return; const L = AC.listener, e = cam.matrixWorld.elements; ear[0] = e[12]; ear[1] = e[13]; ear[2] = e[14];
  if (L.positionX) { const t = AC.currentTime, s = (p, v) => { if (!(Math.abs((p.dal === undefined ? 1e9 : p.dal) - v) < .004)) { p.dal = v; p.setTargetAtTime(v, t, .02); } }; if (Math.abs(L.positionX.value - e[12]) + Math.abs(L.positionZ.value - e[14]) > 6) { L.positionX.value = e[12]; L.positionY.value = e[13]; L.positionZ.value = e[14]; } s(L.positionX, e[12]); s(L.positionY, e[13]); s(L.positionZ, e[14]); s(L.forwardX, -e[8]); s(L.forwardY, -e[9]); s(L.forwardZ, -e[10]); s(L.upX, e[4]); s(L.upY, e[5]); s(L.upZ, e[6]); }
  else { L.setPosition(e[12], e[13], e[14]); L.setOrientation(-e[8], -e[9], -e[10], e[4], e[5], e[6]); }
};
/* doznívání v sekundách, jas (0 tlumené, 1 kachličky), hlasitost ozvěny, vzdálenost stěn v metrech */
const ROOM = { byt: [.42, .4, .2, 3.4], prazdny: [.8, .6, .3, 3.4], koup: [.8, .95, .42, 1.8], chodba: [2.1, .6, .5, 3], klubovna: [.55, .42, .24, 4.6], sklep: [1.3, .5, .38, 3], hala: [1.7, .5, .3, 15], obchod: [.75, .5, .24, 6], chalupa: [.36, .3, .18, 3], auto: [.1, .25, .16, .9], venku: [1.5, .3, .2, 42], les: [.9, .15, .1, 20], pole: [.4, .2, .03, 60] };
function impulse(k) {
  if (irs[k]) return irs[k]; const [T, br, , size] = ROOM[k], sr = AC.sampleRate, n = Math.ceil(T * 1.05 * sr), b = AC.createBuffer(2, n, sr), open = size > 18;
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch); let l = 0, s = 7 + ch * 31 + k.length * 13; const R = () => { s = (s * 16807) % 2147483647; return s / 1073741823.5 - 1; };
    const pre = Math.floor(Math.min(.09, size / 343 * 1.1) * sr); for (let i = pre; i < n; i++) { const t = (i - pre) / sr, a = (.22 + br * .6) * Math.exp(-t / T * 2.4) + .03; l += (R() - l) * a; d[i] = l * Math.exp(-6.9 * t / T) * (open ? .25 : 1); }
    /* první odrazy: od stěn, venku od protějších domů */
    const m = open ? 5 : 9; for (let j = 0; j < m; j++) { const t = size / 343 * (open ? 1.3 + j * 1.15 + (R() + 1) * .5 : .7 + j * .42 + (R() + 1) * .22), i0 = Math.floor(t * sr), w = open ? 260 : 26 + (1 - br) * 60 | 0, g = (open ? 1.1 : .9) * Math.exp(-6.9 * t / T * .8) * (j % 2 ? -.8 : 1); for (let q = 0; q < w && i0 + q < n; q++) d[i0 + q] += (open ? R() * .5 : 1) * g * Math.sin(Math.PI * (q + 1) / (w + 1)) * (open ? .5 : 26 / w); }
  }
  return irs[k] = b;
}
function ozvena(k) { if (oz[k]) return oz[k]; const c = AC.createConvolver(), g = AC.createGain(); c.buffer = impulse(k); g.gain.value = 0; c.connect(g).connect(master); return oz[k] = { c, g: g.gain, on: false, t: 0 }; }
Z.room = function (k) {
  if (!AC || k === room || !ROOM[k]) return; const o = ozvena(k), p = room && oz[room], t = AC.currentTime; room = k; if (!o.on) { wet.connect(o.c); o.on = true; } o.g.setTargetAtTime(ROOM[k][2], t, .12);
  if (p) { p.g.setTargetAtTime(0, t, .12); const m = room; setTimeout(() => { if (p.on && oz[room] !== p && m) { try { wet.disconnect(p.c); } catch (e) { /* už je odpojená */ } p.on = false; } }, 1200); } Z.now = k;
};

/* zeď mezi hráčem a zdrojem zvuku: hra doplní funkci, vrací [mezní kmitočet, hlasitost] */
Z.wall = null;
function chain(o, b, vol) {
  const g = AC.createGain(); g.gain.value = vol; const h = { g }; let end = g; const w = o.at && Z.wall ? Z.wall(o.at, ear) : null, lp = Math.min(o.lp || 20000, w ? w[0] : 20000); if (w) g.gain.value *= w[1];
  if (lp < 18000 || o.flt) { h.f = AC.createBiquadFilter(); h.f.type = 'lowpass'; h.f.frequency.value = lp; h.f.Q.value = .4; end.connect(h.f); end = h.f; }
  if (o.at) { const p = h.p = AC.createPanner(); p.panningModel = o.hrtf === false ? 'equalpower' : 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = o.ref || 1.6; p.rolloffFactor = o.roll || 1; p.maxDistance = 500; pos(p, o.at); end.connect(p); end = p; }
  else if (o.pan && AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = o.pan; end.connect(p); end = p; }
  end.connect(o.vystup || (o.dry ? dry : wet)); h.end = end; void b; return h;
}
/* mokrá větev má i přímý signál: připojí se na dry přes wet -> master */
function pos(p, a) { if (p.positionX) { p.positionX.value = a[0]; p.positionY.value = a[1]; p.positionZ.value = a[2]; } else p.setPosition(a[0], a[1], a[2]); }

/* ---------- jednorázové zvuky ---------- */
/* o: v hlasitost, r rychlost, t zpoždění, at místo ve světě, lp ztlumení, i varianta, dr náhodné rozladění */
Z.play = function (id, o) {
  o = o || {}; const d = D && D[id], b = buf[id]; if (!AC || !d || d.l || !b || !b.length) return null; if ((busy[id] || 0) > 7 || count > 46) return null;
  let i = o.i; if (i === undefined) { i = Math.random() * b.length | 0; if (b.length > 1 && i === last[id]) i = (i + 1) % b.length; last[id] = i; } i %= b.length; if (!b[i]) return null;
  if (o.at) { const q = Math.hypot(o.at[0] - ear[0], o.at[1] - ear[1], o.at[2] - ear[2]); if (d.v * (o.v === undefined ? 1 : o.v) * (o.ref || 1.6) / Math.max(q, 1) < .004) return null; }
  const s = AC.createBufferSource(); s.buffer = b[i]; s.playbackRate.value = (o.r || 1) * (1 + rnd(-.5, .5) * (o.dr === undefined ? .07 : o.dr)); const h = chain(o, b[i], d.v * (o.v === undefined ? 1 : o.v) * (1 + rnd(-.08, .08))); s.connect(h.g); s.start(AC.currentTime + (o.t || 0)); busy[id] = (busy[id] || 0) + 1; count++; s.onended = () => { busy[id]--; count--; h.end.disconnect(); }; h.s = s; h.stop = k => { h.g.gain.setTargetAtTime(0, AC.currentTime, k || .05); s.stop(AC.currentTime + (k || .05) * 5); }; return h;
};
/* řeč: hotová nahrávka na přesný čas; fx tel telefon a vysílačka, radio, mega megafon, tv televize */
const FXP = { tel: [420, 2900, 1.5, 3.2], radio: [170, 4600, 1.15, 1.6], mega: [480, 3300, 1.7, 4.5], tv: [150, 6500, 1, 1.15] };
let krv = {}; const krivka = k => krv[k] || (krv[k] = (() => { const c = new Float32Array(513); for (let i = 0; i < 513; i++) { const x = i / 256 - 1; c[i] = Math.tanh(x * k) / Math.tanh(k); } return c; })());
Z.hlas = function (b, o) {
  if (!AC || !b) return null; const z = o.kdy ? Math.max(0, (AC.currentTime - o.kdy) * (o.r || 1)) : 0; if (z >= b.duration - .02) return null; const s = AC.createBufferSource(); let h; if (o.vystup) { const g = AC.createGain(); g.gain.value = o.v || 1; g.connect(o.vystup); h = { g, end: g }; } else h = chain(o, b, (o.v || 1) * 1.05); s.buffer = b; s.playbackRate.value = o.r || 1; let inp = h.g; const F = FXP[o.fx];
  if (F) { const hp = AC.createBiquadFilter(), lp = AC.createBiquadFilter(), ws = AC.createWaveShaper(), g = AC.createGain(); hp.type = 'highpass'; hp.frequency.value = F[0]; hp.Q.value = .8; lp.type = 'lowpass'; lp.frequency.value = F[1]; lp.Q.value = .9; ws.curve = krivka(F[3]); g.gain.value = F[2]; hp.connect(lp).connect(ws).connect(g).connect(h.g); inp = hp; if (o.fx === 'mega') { const d = AC.createDelay(.6), v = AC.createGain(); d.delayTime.value = .21; v.gain.value = .3; g.connect(d).connect(v).connect(h.g); } }
  s.connect(inp); s.start(Math.max(AC.currentTime, o.kdy || 0), z); s.onended = () => setTimeout(() => h.end.disconnect(), 700); h.s = s; return h;
};
Z.kam = (h, a) => { if (h.p) pos(h.p, a); };
/* stálý výstup pro přijímač: gain na vstupu, hlasitost, tlumení a místo se mění za běhu */
Z.sbernice = o => AC ? chain(Object.assign({ flt: true, hrtf: false }, o), null, 0) : null;
Z.tlum = (h, v, at, lp) => { const t = AC.currentTime; let m = lp || 20000; if (at && h.p) { pos(h.p, at); const w = Z.wall ? Z.wall(at, ear) : null; if (w) { v *= w[1]; m = Math.min(m, w[0]); } } h.g.gain.setTargetAtTime(v, t, .06); h.f.frequency.setTargetAtTime(m, t, .06); };
/* několik zvuků po sobě: [[id, kdy, o], ...] */
Z.seq = function (a) { let ok = false; for (const [id, t, o] of a) if (Z.play(id, Object.assign({ t }, o))) ok = true; return ok; };

/* ---------- smyčky: volají se každý snímek, co se nezavolá, dozní ---------- */
Z.hum = function (key, id, vol, o) {
  if (!AC) return null; let h = live[key]; const d = D && D[id], b = buf[id] && buf[id][0]; o = o || {};
  if (!h || h.id !== id) { if (h) { live[key + '~' + frame] = h; delete live[key]; } if (!d || !b || !(vol > .003)) return null; h = chain(Object.assign({ hrtf: false, flt: true }, o), b, 0); h.g.gain.value = 0; h.id = id; const s = h.s = AC.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = LEAD; s.loopEnd = LEAD + d.l[1]; s.playbackRate.value = o.r || 1; s.connect(h.g); s.start(AC.currentTime, LEAD + (o.off === undefined ? Math.random() * d.l[1] * .98 : o.off)); live[key] = h; h.q = 0; }
  if (!(vol > .003)) return h; h.fr = frame; const t = AC.currentTime, k = o.tc || .06; let v = vol * d.v, lp = o.lp || 20000; if (o.at) { if (h.p) pos(h.p, o.at); if (Z.wall) { const w = Z.wall(o.at, ear); if (w) { v *= w[1]; lp = Math.min(lp, w[0]); } } }
  if (!(Math.abs(h.v - v) <= .0004 + v * .015)) { h.v = v; h.g.gain.setTargetAtTime(v, t, k); } if (o.r && !(Math.abs(h.r - o.r) <= .0015 * o.r)) { h.r = o.r; h.s.playbackRate.setTargetAtTime(o.r, t, k); } if (h.f && !(Math.abs(h.lp - lp) <= lp * .02)) { h.lp = lp; h.f.frequency.setTargetAtTime(lp, t, k); } return h;
};
/* smyčka, která sama skončí po dané době (vrtačka, čerpání, projíždějící cisterna) */
Z.hold = function (key, id, sec, vol, o) { if (!AC) return false; held[key] = { id, t: Math.max(sec, held[key] && held[key].id === id ? held[key].t : 0), vol, o: o || {}, a: held[key] ? held[key].a : 0 }; return Z.has(id); };
Z.drop = function (key) { delete held[key]; };
Z.tick = function (dt) {
  if (!AC) return; for (const k in held) { const h = held[k]; h.t -= dt; h.a = Math.min(1, h.a + dt * (h.o.up || 9)); if (h.t <= 0) { delete held[k]; continue; } Z.hum('_' + k, h.id, h.vol * h.a * Z.gate, h.o); }
  const t = AC.currentTime; for (const k in live) { const h = live[k]; if (h.fr >= frame - 1) { h.q = 0; continue; } if (!h.q) { h.v = 0; h.g.gain.setTargetAtTime(0, t, .09); } h.q += Math.max(dt, .001); if (h.q > .7) { try { h.s.stop(); } catch (e) { /* už stojí */ } h.end.disconnect(); delete live[k]; } } frame++;
};
Z.n = () => Object.keys(live).length + '+' + count;

/* ---------- motor: smyčky po otáčkách se prolínají, s plynem a bez plynu zní jinak ---------- */
const FT = [80 / 3, 110 / 3, 145 / 3, 65, 260 / 3, 115, 155, 620 / 3];
function mix(f, load) { let i = 0; while (i < 6 && f > FT[i + 1]) i++; const x = clamp(Math.log(f / FT[i]) / Math.log(FT[i + 1] / FT[i]), 0, 1), w = {}, put = (k, g) => { if (k < 3) w[k] = g; else { w[k] = g * Math.pow(load, .7); w[k + 5] = g * Math.pow(1 - load, .7); } }; put(i, Math.pow(1 - x, .7)); put(i + 1, Math.pow(x, .7)); return w; }
const ft = i => FT[i < 8 ? i : i - 5];
/* vlastní auto: všechny smyčky běží společně, aby zážehy seděly na sebe */
/* druhy smyček: I a O SAAB uvnitř a venku, J a N diesel, K a P malý benzinový motor */ Z.Motor = function () { this.k = {}; this.K = ['I', 'O']; };
Z.Motor.prototype = {
  start(kind) { if (this.k[kind]) return this.k[kind]; for (let i = 0; i < 13; i++) if (!Z.has('mot' + kind + i)) return null; const h = chain({ dry: true, flt: true, hrtf: false, at: kind === this.K[1] ? [0, 0, 0] : null, ref: 3 }, null, 0); h.g.gain.value = 0; h.L = []; const t = AC.currentTime + .02; for (let i = 0; i < 13; i++) { const id = 'mot' + kind + i, s = AC.createBufferSource(), g = AC.createGain(); s.buffer = buf[id][0]; s.loop = true; s.loopStart = LEAD; s.loopEnd = LEAD + D[id].l[1]; g.gain.value = 0; s.connect(g).connect(h.g); s.start(t, LEAD); h.L.push({ s, g: g.gain, w: -1 }); } return this.k[kind] = h; },
  stop(kind) { const h = this.k[kind]; if (!h) return; const t = AC.currentTime; h.g.gain.setTargetAtTime(0, t, .05); h.L.forEach(q => q.s.stop(t + .4)); setTimeout(() => h.end.disconnect(), 600); delete this.k[kind]; },
  use(a, b) { if (this.K[0] === a) return; for (const k of this.K) this.stop(k); this.K = [a, b]; Z.need(a); Z.need(b); },
  /* otáčky, plyn 0 až 1, hlasitost uvnitř a venku, místo auta, tlumení */
  set(rpm, load, vi, vo, at, lpo) {
    if (!AC) return; const f = Math.max(9, rpm / 30), t = AC.currentTime, w = mix(f, clamp(load, 0, 1)), x = Math.pow(clamp((f - 24) / 180, 0, 1), .6), lvl = Math.pow(10, (-9 + 12.5 * x + 6 * Math.pow(clamp(load, 0, 1), .8) * (.35 + .65 * x)) / 20); /* volnoběh je tichý, naplno ve vysokých otáčkách řve */
    for (const [kind, v] of [[this.K[0], vi], [this.K[1], vo]]) { const old = this.k[kind]; if (v < .002) { if (old && (old.idle = (old.idle || 0) + 1) > 120) this.stop(kind); else if (old) old.g.gain.setTargetAtTime(0, t, .05); continue; } const h = old || this.start(kind); if (!h) continue; h.idle = 0; let vv = v * lvl * D['mot' + kind + '0'].v, lp = 20000; if (h.p) { pos(h.p, at); const q = Z.wall && Z.wall(at, ear); if (q) { vv *= q[1]; lp = q[0]; } if (lpo) lp = Math.min(lp, lpo); h.f.frequency.setTargetAtTime(lp, t, .05); } h.g.gain.setTargetAtTime(vv, t, .04);
      h.L.forEach((q, i) => { q.s.playbackRate.setTargetAtTime(clamp(f / ft(i), .2, 4), t, .016); const g = w[i] || 0; if (q.w !== g) { q.w = g; q.g.setTargetAtTime(g, t, .035); } }); }
  },
  off() { for (const k of this.K) this.stop(k); }
};
/* Dopplerův posun: jak rychle se zdroj blíží k uchu */ const dop = {}; Z.dop = (key, at) => { const n = performance.now(), d = Math.hypot(at[0] - ear[0], at[1] - ear[1], at[2] - ear[2]), q = dop[key] || (dop[key] = { d, n, v: 0 }), dt = (n - q.n) / 1000; if (dt > .012) { const v = dt < .3 ? clamp((d - q.d) / dt, -60, 60) : 0; q.v += (v - q.v) * Math.min(1, dt * 9); q.d = d; q.n = n; } return 343 / (343 + q.v); };
/* cizí auto: dvě nejbližší smyčky podle otáček; o.m = druh motoru */
Z.auto = function (key, at, rpm, load, vol, o) { const w = mix(Math.max(16, rpm / 30), clamp(load, 0, 1)), m = 'mot' + (o && o.m || 'P'), dp = Z.dop(key, at); for (const i in w) if (w[i] > .05) Z.hum(key + i, m + i, vol * w[i], Object.assign({ at, r: clamp(rpm / 30 / ft(+i), .4, 2.5) * dp, ref: 3, tc: .06, dry: true }, o)); };

/* ---------- kroky ---------- */
const SOFT = { D: 1, K: 1 };
Z.step = function (s, run, o) { o = Object.assign({ dr: .12 }, o); const id = (run ? 'b' : 'k') + s; if (!Z.has(id)) return !!Z.play('k' + (Z.has('k' + s) ? s : 'B'), o); if (!o.at) { Z.side = -(Z.side || 1); o.pan = Z.side * .07; } void SOFT; return !!Z.play(id, o); };
Z.land = function (s, v) { return !!(Z.play('d' + (Z.has('d' + s) ? s : 'B'), { v: clamp(v, .2, 1.2) })); };

/* ---------- hlas postavy: hlasivky, čtyři formanty a šum souhlásek, plynule za sebou ---------- */
/* není to řeč, jen melodie, rytmus a barva podle skutečných písmen */
const VOW = { a: [700, 1220, 2600, 3500], e: [530, 1840, 2480, 3400], i: [300, 2250, 3000, 3650], o: [480, 900, 2450, 3300], u: [330, 760, 2350, 3250] }, PLAIN = { á: 'a', é: 'e', ě: 'e', í: 'i', y: 'i', ý: 'i', ó: 'o', ú: 'u', ů: 'u' }, voices = {};
const CONS = [[/[pb]/, 's', 900, .3], [/[tdťď]/, 's', 3900, .4], [/[kgqx]/, 's', 1900, .4], [/[sczSC]/, 'f', 6400, .32], [/[šžčř]/, 'f', 3300, .4], [/[fvw]/, 'f', 1900, .12], [/h/, 'f', 1300, .18], [/[mnň]/, 'n', 280, 0], [/r/, 'r', 0, 0], [/[lj]/, 'l', 0, 0]];
let wave = null, hiss = null;
function mkVoice(k, o) {
  if (!wave) { const n = 40, re = new Float32Array(n), im = new Float32Array(n); for (let i = 1; i < n; i++) { const a = Math.pow(i, -1.15) * (1 + .12 * Math.sin(i * 2.4)); re[i] = a * Math.cos(i * i * .13); im[i] = a * Math.sin(i * i * .13); } wave = AC.createPeriodicWave(re, im); const b = hiss = AC.createBuffer(1, AC.sampleRate, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const v = { o, F: [], G: [] }, src = AC.createOscillator(), vg = AC.createGain(), out = AC.createGain(), nz = AC.createBufferSource(), nf = AC.createBiquadFilter(), ng = AC.createGain(), asp = AC.createGain(); src.setPeriodicWave(wave); src.frequency.value = o.f0; vg.gain.value = 0; out.gain.value = o.vol; nz.buffer = hiss; nz.loop = true; nf.type = 'bandpass'; nf.Q.value = 1.4; ng.gain.value = 0; asp.gain.value = o.br; nz.connect(nf).connect(ng).connect(out); src.connect(vg); nz.connect(asp).connect(vg);
  const lfo = AC.createOscillator(), lg = AC.createGain(); lfo.frequency.value = 5.1 + o.f0 % 1; lg.gain.value = o.f0 * (o.old ? .022 : .009); lfo.connect(lg).connect(src.frequency); lfo.start();
  [[80, 1], [105, .62], [150, .34], [230, .16]].forEach(([bw, g], i) => { const f = AC.createBiquadFilter(), a = AC.createGain(); f.type = 'bandpass'; f.frequency.value = VOW.e[i] * o.k; f.Q.value = VOW.e[i] / bw; a.gain.value = g; vg.connect(f).connect(a).connect(out); v.F.push(f); v.G.push(a.gain); }); { const lo = AC.createBiquadFilter(), a = AC.createGain(); lo.type = 'lowpass'; lo.frequency.value = 260 * o.k; a.gain.value = .22; vg.connect(lo).connect(a).connect(out); }
  if (o.tel) { const h = AC.createBiquadFilter(), l = AC.createBiquadFilter(), w = AC.createWaveShaper(), c = new Float32Array(65); for (let i = 0; i < 65; i++) c[i] = Math.tanh((i / 32 - 1) * 5) * .5; w.curve = c; h.type = 'highpass'; h.frequency.value = 520; l.type = 'lowpass'; l.frequency.value = 2900; out.connect(w).connect(h).connect(l).connect(wet); v.tail = l; } else out.connect(wet); src.start(); nz.start(0, Math.random() * .9); Object.assign(v, { src: src.frequency, vg: vg.gain, nf: nf.frequency, ng: ng.gain, stop() { src.stop(); nz.stop(); lfo.stop(); out.disconnect(); if (v.tail) v.tail.disconnect(); delete voices[k]; } }); return voices[k] = v;
}
/* slabika: text kolem samohlásky, poloha ve větě 0 až 1, otázka */
Z.talk = function (k, o, s, at, up) {
  if (!AC || !wet) return false; for (const q in voices) if (q !== k) voices[q].stop(); const v = voices[k] || mkVoice(k, o), t = AC.currentTime + .012, m = /[aeiouyáéíóúůýě]/i.exec(s); if (!m) return true; clearTimeout(v.end); v.end = setTimeout(() => v.stop(), 900);
  const c = PLAIN[m[0].toLowerCase()] || m[0].toLowerCase(), pre = (s[m.index - 1] || ' ').toLowerCase(), post = s[m.index + 1] || ' ', F = VOW[c], q = CONS.find(x => x[0].test(pre)), long = /[áéíóúůý]/i.test(m[0]) ? 1.35 : 1, d = (.085 + Math.random() * .03) * long; let t0 = t;
  v.src.cancelScheduledValues(t); const f = o.f0 * (1.13 - at * .22 + (Math.random() - .5) * .1 + (up ? .22 : 0)); v.src.setTargetAtTime(f * (Math.random() < .3 ? 1.07 : 1), t, .035); v.src.setTargetAtTime(f * (up ? 1.12 : .95), t + d * .7, .05);
  v.vg.cancelScheduledValues(t); v.ng.cancelScheduledValues(t); const kind = q ? q[1] : '';
  if (kind === 's') { v.vg.setTargetAtTime(.02, t, .008); v.nf.setValueAtTime(q[2], t + .03); v.ng.setValueAtTime(q[3] * o.k, t + .035); v.ng.setTargetAtTime(0, t + .042, .009); t0 = t + .046; }
  else if (kind === 'f') { v.vg.setTargetAtTime(/[zžvwř]/.test(pre) ? .3 : .015, t, .01); v.nf.setValueAtTime(q[2], t); v.ng.setTargetAtTime(q[3], t, .012); v.ng.setTargetAtTime(0, t + .055, .012); t0 = t + .058; }
  else if (kind === 'n') { v.vg.setTargetAtTime(.55, t, .012); v.F[0].frequency.setTargetAtTime(270, t, .01); v.F[1].frequency.setTargetAtTime(1000, t, .012); t0 = t + .05; }
  else if (kind === 'r') { v.vg.setTargetAtTime(.2, t, .005); v.vg.setTargetAtTime(.8, t + .018, .005); v.vg.setTargetAtTime(.2, t + .034, .005); t0 = t + .046; }
  else if (kind === 'l') { v.vg.setTargetAtTime(.6, t, .012); v.F[0].frequency.setTargetAtTime(330 * o.k, t, .012); v.F[1].frequency.setTargetAtTime((pre === 'j' ? 2100 : 1150) * o.k, t, .012); t0 = t + .034; }
  F.forEach((x, i) => v.F[i].frequency.setTargetAtTime(x * o.k * (1 + (Math.random() - .5) * .05), t0, .018)); v.vg.setTargetAtTime(1, t0, .011); if (/[\s.,!?“”]/.test(post)) v.vg.setTargetAtTime(0, t0 + d, .022); else v.vg.setTargetAtTime(.45, t0 + d, .025); v.vg.setTargetAtTime(0, t0 + d + .13, .03); return true;
};
/* hlášení z reproduktoru: rádio, megafon; n slabik */
const SYL = ['do', 'br', 'vá', 'že', 'ní', 'po', 'slu', 'cha', 'či', 'te', 'zů', 'sta', 'ne', 'vo', 'da', 'ro', 'ze', 'na', 'mě', 'stí', 'ho', 'di', 'ny', 'pro', 'sí', 'me'];
let annT = 0; Z.announce = function (n, vol, f0) { clearInterval(annT); let i = 0; annT = setInterval(() => { if (i >= n || !AC) { clearInterval(annT); return; } const w = i % 7 === 6; Z.talk('hlaseni', { f0: f0 || 124, k: 1.02, br: .05, vol: vol || .5, tel: 1 }, SYL[Math.random() * SYL.length | 0] + (w ? '.' : ''), i % 7 / 7, false); i++; }, 178); };
Z.bus = () => wet || master;

/* ---------- předměty podle materiálu ---------- */
const P = Z.play;
/* [které věci, zvednutí a položení, pád, rychlost]; bere se první, které sedí */
const MAT = [[/clock/, 'vN', 'plech', 1.1, 'bud'], [/rum|jar|wine|slivov|glass|jam|mirror|lahev/, 'vS', 'pS', 1], [/gnome|cup|mug|plate|bowl|vase|dish|ceram/, 'vC', 'pC', 1], [/cans|hubcap|thermos|pot$|^pot|kettle|lantern|tin|stove|^gas$|lid|pan$/, 'vN', 'plech', 1], [/axe|hammer|sledge|crowbar|saw|wrench|knife|grate|chain|coin|key|tool|gun|spade|anvil|ladder|h_drill|scraper|shovel/, 'vK', 'pK', 1],
  [/match|pellet|batter|chalk|screw|nail|pill|xmas|cards|lego/, 'vM', 'pQ', 1], [/rice|flour|pasta|coffee|bags|catfood|chips|sand|cement|sugar|litter/, 'vR', 'pR', 1], [/news|map|letter|paper|^note/, 'pap', 'pA', 1], [/book|box|tape|crate|board|carton/, 'vB', 'pB', 1], [/blanket|^bag$|towel|coat|pillow|cloth|curtain|sweater|sleep/, 'vez', 'pL', 1], [/bread|potato|sausage|meal|pigeon|hare|carp|candle|apple|meat|cheese|wax/, 'vez', 'pJ', 1],
  [/brick|stone/, 'vD', 'cih', .8], [/plank|stick|wood|log|pallet|bat|chair|stool|table|guitar|uku|frame|sling|antler/, 'vD', 'pD', 1], [/furn|gen|tv|sofa|bed|heater/, 'vD', 'pT', .8], [/water|bottle|jerry|canister|bucket|toy|radio|remote|phone|torch|h_paint|h_lube|box_p|bidon|spray|savo|aid|vhs|mask|lamp/, 'vP', 'pP', 1]];
const matOf = id => { id = String(id || ''); for (const m of MAT) if (m[0].test(id)) return m; return [0, 'vez', 'pM', 1]; };
Z.mat = id => matOf(id)[2]; Z.floor = null;
/* pád: do sněhu žuchne, na koberci je tlumený, na betonu a na dřevě zazní naplno */
Z.hitGround = function (item, at, v) { const m = matOf(item), f = Z.floor ? Z.floor(at[0], at[2], at[1]) : 'B', q = { at, v: clamp(v, .15, 1.2), ref: 2, r: m[3] }; if (f === 'S') { q.lp = 700; q.v *= .55; P('dS', { at, v: clamp(v * .5, .1, .5), r: 1.25, ref: 2 }); } else if (f === 'K') { q.lp = 1900; q.v *= .7; } else if (f === 'H') { q.lp = 1500; q.v *= .75; } else if (f === 'D' && v > .5) P('kD', { at, v: v * .5, r: .7, ref: 2 }); if (m[4]) P(m[4], { at, v: v * .8, ref: 2, t: .03 }); return !!P(m[2], q); };
/* věc v ruce: zvednutí, výměna, položení */
Z.grab = function (item, o) { const m = matOf(item); if (m[4]) P(m[4], { v: .35 }); return !!P(m[1], Object.assign({ r: m[3], v: 1 }, o)); };
/* co se nese, je slyšet: voda šplouchá, plný batoh při každém druhém kroku vrže */
Z.carry = function (kg, water, run, n) { if (water > .4 && (n % 2 || run)) P('slo', { v: clamp(.3 + water / 14, .3, 1) * (run ? 1.3 : .8), r: clamp(1.25 - water / 40, .75, 1.25), t: .06, pan: n % 4 > 1 ? .12 : -.12 }); if (kg - water > 9 && n % 2 === 0) P('nos', { v: clamp((kg - water) / 22, .4, 1.3) * (run ? 1.4 : 1) }); };

/* ---------- herní události ---------- */
const rep = (id, n, d, o, j) => { let ok = false; for (let i = 0; i < n; i++) if (P(id, Object.assign({ t: i * d + (j ? Math.random() * j : 0) }, o))) ok = true; return ok; };
let lastSkr = 0;
const EV = {
  whoosh: () => P('svih'), thud: () => P('pM', { v: 1.1 }), hit: () => P('ran'), axe: () => P('osek'), split: () => Z.seq([['osek', 0], ['pD', .12, { v: .7 }], ['pD', .24, { v: .5, r: 1.1 }]]), shot: () => P('vzd'), twang: () => P('prak'), flap: () => Z.seq([['kri', 0, { r: 1.3 }], ['svih', .02], ['svih', .13], ['svih', .24], ['svih', .36, { v: .6 }]]), glass: () => P('skl'), brick: () => P('cih'),
  chop: () => rep('osek', 4, .52, 0, .05), spray: () => P('syc'), psst: () => P('syk'), sizzle: () => P('smaz'), eat: () => Z.seq([['pri', 0], ['jist', .12], ['jist', .62], ['pri', 1.05, { v: .7 }], ['jist', 1.2]]), knock: () => P('klep'), bang: () => rep('bus', 4, .42, 0, .1), click: () => P('cvak'), sw: () => P('vyp'),
  cardoor: () => Z.seq([['aDO', 0], ['aDZ', .75]]), dopen: () => P('aDO'), dclose: () => P('aDZ'), hoodo: () => P('aHO'), hoodc: () => P('aHZ'), booto: () => P('aKO'), bootc: () => P('aKZ'), seat: () => P('aSe'), gear: () => P('aR'), hbon: () => P('aRB'), hboff: () => P('aRU'), key: () => P('aKl'), wipe: () => P('ster'),
  crash: () => P('nar'), bonk: () => P('tuk'), drill: () => Z.hold('vrt', 'vrt', .5, 1, { up: 7 }), drillend: () => P('vrtZ'), screw: () => P('srou'), hammer: () => P('klad'), scrape: () => { const n = performance.now(); if (n - lastSkr < 330) return true; lastSkr = n; return P('skr'); }, dig: () => P('lop'), digsoil: () => P('hlin'), sweep: () => rep('smet', 4, .62, 0, .08),
  slide: () => P('suO'), slidec: () => P('suZ'), creak: () => Z.seq([['skO', 0], ['vrz', .05]]), shut: () => P('skZ'), fridge: () => P('leO'), fridgec: () => P('leZ'), door: () => Z.seq([['dvO', 0], ['vrz', .5], ['dvZ', 1.05]]), dooro: () => P('dvO'), doorc: () => P('dvZ'), locked: () => P('lom'), lock: () => P('zam'), unlock: () => P('odm'), glassdoor: () => P('dvS'), autodoor: () => P('posO'), autodoorc: () => P('posZ'), traindoor: () => P('dvV'),
  take: () => { Z.vzal = 1; return P('vez', { v: .8 }); }, wear: () => P('odev'), coin: () => Z.seq([['ban', 0], ['min', .35]]), kasa: () => Z.seq([['pip', 0, { dr: 0 }], ['ban', .35], ['kasa', .8]]), ucet: () => Z.seq([['pap', 0], ['ban', .55], ['min', .95]]), pip: () => P('pip', { dr: 0 }), match: () => P('krab'), drink: () => Z.seq([['lah', 0], ['hlt', .4], ['hlt', 1.0], ['hlt', 1.62]]), flush: () => P('wc'), tapdry: () => P('susi'), tapon: () => P('koO'), tapoff: () => P('koZ'),
  fire: () => Z.seq([['hor', 0], ['prask', .35], ['prask', .8, { v: .7 }]]), gong: () => rep('hrn', 8, .27, 0, .03), cans: () => rep('plech', 5, .11, 0, .06), quack: () => P('kach'), fuel: () => Z.hold('cerp', 'cerp', .5, 1, { up: 6 }), splash: () => P('lit'), plop: () => P('cak'), pump: () => rep('pum', 3, .85), shovel: () => rep('lop', 3, 1.05), saw: () => rep('pila', 5, .52, { dr: .03 }),
  truck: () => Z.hold('nakl', 'nakl', 6, .8, { up: .6, r: 1 }) && P('syc', { t: 5.2, r: .7 }) !== undefined, siren: () => Z.hold('houk', 'houk', 11, .5, { up: .35, lp: 1500 }), ach: () => P('usp', { dr: 0 }), level: () => P('uro', { dr: 0 }), bag: () => P('zip'), bagc: () => P('zipZ'), page: () => P('str'), paper: () => P('pap'), keys: () => P('klic'), snap: () => P('prask'), dog: () => P('pes'), crow: () => P('vra'), bell: () => P('zvon'), nar: () => P('nar'), curtain: () => Z.seq([['zip', 0, { r: .62, v: .5 }], ['svih', .04, { r: .55, v: .5 }]]), blow: () => P('svih', { r: .5, v: .45 }), cough: () => P('kasl'), hurt: () => P('au'), good: () => P('uro', { dr: 0, v: .7 }), ping: () => rep('tuk', 7, .42, 0, .06), kopz: () => P('lop'), zaber: () => Z.seq([['pM', 0, { v: .85 }], ['vrz', .16, { v: .5, r: .8 }]]), slurp: () => P('hlt', { v: .8 }), houkz: () => { truba(); const x = window.Bozena3D && Bozena3D.x; P('truba', x === undefined ? { v: .5 } : { at: [x + .6, 3.4, 27.1], ref: 13, dr: 0 }); return true; } };
/* vzduchová houkačka tahače: tři trubky, které nejdřív naskočí a na konci klesnou */
function truba() { const T = [147, 185, 220], ph = [0, 0, 0], A = Array.from({ length: 16 }, (_, k) => { const h = (k + 1) * 185; return Math.pow(k + 1, -.55) * (.25 + Math.exp(-(((h - 760) / 420) ** 2)) + .6 * Math.exp(-(((h - 1900) / 600) ** 2))); }), N = 2048, tab = new Float32Array(N); let m = 0; for (let i = 0; i < N; i++) { for (let k = 0; k < 16; k++) tab[i] += A[k] * Math.sin((k + 1) * i / N * 6.28318 + k * k * .7); m = Math.max(m, Math.abs(tab[i])); } let t0 = 0; Z.vyrob('truba', .9, 1.9, t => { const dt = t - t0; t0 = t; const n = Math.min(1, t / .07), k = Math.max(0, (t - 1.5) / .4), e = Math.min(1, t / .05) * (1 - k) * (1 - k); let y = 0; for (let j = 0; j < 3; j++) { ph[j] = (ph[j] + T[j] * (.94 + .06 * n - .07 * k) * (1 + .004 * Math.sin(t * 34 + j)) * dt) % 1; y += tab[ph[j] * N | 0] / m; } return Math.tanh(y * .55) * e * .8 + (Math.random() - .5) * .02 * e; }); }
/* true = zvuk se přehrál z nahrávky, jinak ho hra složí postaru */
Z.event = function (id) { if (!AC || !D) return false; const f = EV[id]; return f ? !!f() : false; };
Z.EV = EV; Z.live = live; Z.buf = buf; Z.truba = truba;
/* zvuk spočítaný za běhu: f(čas) vrací výchylku od −1 do 1 */
Z.vyrob = (id, v, sek, f) => { if (!AC || !D || D[id]) return false; const n = Math.round(sek * AC.sampleRate), b = AC.createBuffer(1, n, AC.sampleRate), q = b.getChannelData(0); for (let i = 0; i < n; i++) q[i] = f(i / AC.sampleRate); D[id] = { v, d: [0] }; buf[id] = [b]; return true; };
document.addEventListener('visibilitychange', () => { if (!AC) return; if (document.hidden) AC.suspend(); else AC.resume(); });
})();
