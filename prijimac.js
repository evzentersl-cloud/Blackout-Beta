/* Přijímač: ladění rukou, šum mezi stanicemi, řeč a hudba z éteru. Hraje v autě, z rádia na kličku, z magnetofonu, ze sluchátek
   i u sousedů. Co stanice vysílají, řídí vysilani.js; tady je zvuk, stupnice a proužek s titulky. */
(function () {
'use strict';
const X = window.Radio = { hraje: false, q: 0, st: null }; let AC = null, C = null, H = null, M = null, seg = null, cur = null, pil = 0, lis = 0, T = 0, K = null, txt = '', host = null, luz = 0, posl = 0;
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), B = {}, en = () => Lang.cur === 'en', $ = i => document.getElementById(i), tr = s => en() ? Lang.toEn(s) : s, G = S => Vys.get(S);
/* c = { S, P, say, ctx, cam } dodá hra */
X.init = ac => { AC = ac; };

/* ---------- elektronika přijímače ---------- */
function obvod() {
  if (C || !AC || !window.Zvuk || !Zvuk.sbernice) return !!C; C = {}; const g = () => AC.createGain(), f = (t, h, q) => { const b = AC.createBiquadFilter(); b.type = t; b.frequency.value = h; b.Q.value = q; return b; };
  C.in = g(); C.hp = f('highpass', 160, .7); C.lp = f('lowpass', 5200, .7); C.sig = g(); C.sig.gain.value = 0; C.ws = AC.createWaveShaper(); { const c = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; c[i] = Math.tanh(x * 1.5) / Math.tanh(1.5); } C.ws.curve = c; } C.in.connect(C.hp).connect(C.lp).connect(C.ws).connect(C.sig);
  /* šum s praskáním */ const n = AC.sampleRate * 3 | 0, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); let l = 0, c = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; l += (w - l) * .5; if (Math.random() < 9e-5) c = (Math.random() - .5) * 2.4; c *= .93; d[i] = l * .62 + c * .5; }
  C.nz = AC.createBufferSource(); C.nz.buffer = b; C.nz.loop = true; C.nb = f('bandpass', 2100, .35); C.ng = g(); C.ng.gain.value = 0; C.nz.connect(C.nb).connect(C.ng); C.nz.start();
  /* hvízdání při ladění na krátkých vlnách */ C.o = AC.createOscillator(); C.o.type = 'sine'; C.og = g(); C.og.gain.value = 0; C.o.connect(C.og); C.o.start();
  C.out = g(); C.sig.connect(C.out); C.ng.connect(C.out); C.og.connect(C.out); C.dir = Zvuk.sbernice({ dry: true, pan: .12 }); C.pos = Zvuk.sbernice({ at: [0, 0, 0], ref: 1.7 }); C.out.connect(C.dir.g); C.out.connect(C.pos.g); return true;
}
/* hudba stanic má 5 MB, načte se až s prvním zapnutým rádiem nebo televizí */
let hud = null; const hudba = X.hudba = () => hud || (hud = DATA('hudba_data').catch(() => { hud = null; }));
async function pisen(id) { if (B[id]) return B[id]; if (!window.HUDBA) await hudba(); const s = window.HUDBA && HUDBA[id]; if (!s) return null; const u = BAJTY(s); return B[id] = await AC.decodeAudioData(u.buffer); }
X.pisen = pisen;
const ton = (f, t, d, v) => { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.setValueAtTime(v, t + d - .006); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g).connect(C.in); o.start(t); o.stop(t + d + .02); return o; };
function ticho(k) { if (H) { H.stop(k || .04); H = null; } if (M) { M.dead = 1; if (M.s) { M.g.gain.cancelScheduledValues(AC.currentTime); M.g.gain.setTargetAtTime(0, AC.currentTime, k || .05); M.s.stop(AC.currentTime + .4); } M = null; } if (pil) { pil.forEach(o => { try { o.stop(); } catch (e) { /* už skončil */ } }); pil = 0; } }
/* začne úsek vysílání od vteřiny e */
function pust(s, e) {
  ticho(); seg = s; lis = 0; if (!C || AC.state !== 'running') return;
  if (s.r) H = Hlas.rekni(s.lg === 'en' ? '“' + s.t + '”' : '„' + s.t + '“', { hlas: s.v, lg: s.lg, ch: 'radio', vystup: C.in, od: e > .25 ? e : 0, v: .95 });
  else if (s.m) { const m = M = { t0: AC.currentTime - e }; pisen(s.m).then(b => { if (!b || m.dead) return; const n = AC.currentTime, od = n - m.t0; if (od > s.d - .5) return; m.s = AC.createBufferSource(); m.s.buffer = b; m.g = AC.createGain(); const v = (s.v || 1) * .8, k = m.t0 + s.d; m.g.gain.setValueAtTime(0, n); m.g.gain.linearRampToValueAtTime(v, n + (od > .3 ? .12 : .03)); if (s.d < b.duration - 1) { m.g.gain.setValueAtTime(v, Math.max(n + .13, k - 1.6)); m.g.gain.linearRampToValueAtTime(0, k); } m.s.connect(m.g).connect(C.in); m.s.start(n, Math.max(0, od)); m.s.stop(k + .1); }).catch(() => 0); }
  else if (s.pip) { const n = AC.currentTime + .05 - e; pil = []; for (let i = 0; i < 5; i++) if (n + i * .8 > AC.currentTime) pil.push(ton(1000, n + i * .8, .1, .32)); if (n + 4 > AC.currentTime) pil.push(ton(1000, n + 4, .6, .34)); }
  else if (s.kl) ton(1750, AC.currentTime + .02, .12, .2);
}

/* ---------- odkud to hraje ---------- */
const DEV = X.DEV = { auto: { n: 'Autorádio', kv: 0 }, radio: { n: 'Rádio na kličku', kv: 1 }, boombox: { n: 'Magnetofon', kv: 1 }, phone: { n: 'Rádio v telefonu', kv: 0 } };
const drop = (S, id) => (S.drops || []).find(d => d.id === id), nese = (S, id) => S.pk[id] > 0, doma = (S, id) => (S.inv[id] || 0) > (S.pk[id] || 0), MISTO = { radio: [11.28, .69, -.62, -.12], boombox: [9.33, .69, -.62, .1] };
const domaAt = id => { const m = MISTO[id]; return [m[0], K.W.FY + m[1], m[2]]; };
/* přístroje, které má hráč teď po ruce */
X.pristroje = (S, P) => {
  const L = [], u = d => d && Math.hypot(d.x - P.x, d.z - P.z) < 3 && Math.abs(d.y - P.y) < 2.2; if (S.car.in) L.push('auto');
  else for (const id of ['radio', 'boombox']) if (nese(S, id) || u(drop(S, id)) || doma(S, id) && K.place === 'flat') L.push(id);
  if (S.flags.phones && S.phone.bat > 0) L.push('phone'); if (!S.car.in && S.car.radio && Math.hypot(S.car.x - P.x, S.car.z - P.z) < 4) L.push('auto'); return L;
};
const sviti = (S, id) => id === 'auto' ? !!S.car.radio : G(S).on === id;
const energie = (S, id) => id === 'radio' ? G(S).ch > 0 : id === 'boombox' ? !!S.flags.boom && (G(S).bb === undefined || G(S).bb > 0) : id === 'phone' ? S.phone.bat > 0 : true;
/* co je zrovna slyšet a odkud: [přístroj, místo nebo null] */
function zdroj(S, P) {
  if (host && host.t > 0) return ['host', host.at]; if (S.car.in && S.car.radio) return ['auto', null]; const r = G(S);
  if (r.on && energie(S, r.on)) { if (r.on === 'phone') return ['phone', null]; if (nese(S, r.on)) return [r.on, null]; const d = drop(S, r.on); if (d) return [r.on, [d.x, d.y + .1, d.z]]; if (doma(S, r.on)) return [r.on, domaAt(r.on)]; r.on = 0; return null; }
  if (S.car.radio && !S.car.in) { const c = Drive.rec(S, 'saab'); return ['auto', [c.x, 1, c.z]]; } return null;
}
X.misto = (S, P) => { const p = K.place; return { sklep: P.y < -1.4 ? 1 : 0, byt: !S.car.in && p !== 'outside' && p !== 'car' ? 1 : 0, auto: S.car.in ? 1 : 0, dalka: cl((Math.hypot(P.x, P.z) - 150) / 900, 0, 1), drat: G(S).drat && p === 'flat' ? 1 : 0 }; };
/* rádio někoho jiného: hraje chvíli z daného místa, začne zprávami */
X.hostem = (S, id, sec) => { const s = K.W.spots.find(q => q.id === id && q.y0 > -5), P = K.P, at = s ? [(s.x0 + s.x1) / 2, Math.min(s.y1, s.y0 + 1.1), (s.z0 + s.z1) / 2] : [P.x - Math.sin(P.yaw), P.y + 1, P.z - Math.cos(P.yaw)]; host = { at, t: sec || 60 }; G(S).on = 0; Vys.hned(S); };
/* rádio, které zůstalo doma, stojí na skříňce vedle televize */
const DM = {}; let spd = null;
function vByte(S) {
  const W = K.W; if (!spd) { spd = { id: 'prij', label: 'Rádio', x0: 0, y0: -9, z0: 0, x1: 0, y1: -9, z1: 0, far: 2.6, small: 1, when: () => spd.on }; W.spots.push(spd); } let n = 0;
  for (const id in MISTO) { const on = doma(S, id) && K.P.y > 14; let m = DM[id]; if (on && !m) { m = DM[id] = Items.make(id, 'flat'); const q = MISTO[id]; m.position.set(q[0], W.FY + q[1], q[2]); m.rotation.y = q[3]; W.scene.add(m); } if (m) m.visible = on; if (on && !n) { const q = MISTO[id]; n = 1; X.domaDev = id; spd.label = DEV[id].n; Object.assign(spd, { x0: q[0] - .17, x1: q[0] + .17, y0: W.FY + q[1] - .02, y1: W.FY + q[1] + .3, z0: q[2] - .1, z1: q[2] + .12 }); } } if (!n) spd.y0 = spd.y1 = -9; spd.on = !!n;
}
/* otevřené dveře a rádio nahlas: kdo jde kolem, zastaví se a poslouchá */
function posluchaci(S, dt) { if (!S.car.dok) return; if (S.car.in ? Drive.kmh(S) > 3 : !S.car.radio && Math.hypot(Drive.rec(S, 'saab').x - K.P.x, Drive.rec(S, 'saab').z - K.P.z) > 30) { S.car.dok = 0; return; } if (!S.car.radio || X.st !== 'roz' || X.q < .4) return; const c = Drive.rec(S, 'saab'); let n = 0; for (const p of K.W.walkers) if (p.visible && !p.gone && Math.hypot(p.position.x - c.x, p.position.z - c.z) < 11) { p.wait = Math.max(p.wait || 0, 1.5); n++; } if (seg && seg.r) Vys.verejne(S, dt, n); }

/* ---------- každý snímek ---------- */
X.update = (S, dt, c) => {
  T += dt; K = c; const { P } = c, r = G(S); vByte(S); const z = c.quiet ? null : zdroj(S, P); if (host && (host.t -= dt) <= 0 || host && Math.hypot(host.at[0] - P.x, host.at[2] - P.z) > 14) host = null;
  if (!c.quiet) { spotreba(S, dt); posluchaci(S, dt); } let v = 0, at = null, lp = 20000;
  if (z) { at = z[1]; v = (z[0] === 'host' ? .8 : r.v) * (z[0] === 'auto' && !at ? .95 : z[0] === 'phone' ? .7 : .85); if (z[0] === 'auto' && at) { lp = S.car.dok ? 9000 : 700; v *= S.car.dok ? 2.2 : .8; } if (at && Math.hypot(at[0] - P.x, at[1] - P.y - 1.5, at[2] - P.z) > (S.car.dok ? 45 : 22)) v = 0; }
  X.hraje = v > 0; if (!v) { X.st = null; X.q = 0; if (cur || seg) { ticho(); cur = seg = null; posl = T; } if (C) { Zvuk.tlum(C.dir, 0); Zvuk.tlum(C.pos, 0); } titulek(S, null); return; }
  const f = z[0] === 'host' ? 94.6 : r.f, b = z[0] === 'host' ? 'fm' : z[0] === 'auto' || z[0] === 'phone' ? 'fm' : r.b, m = X.misto(S, P); if (z[0] === 'host') m.sklep = 0; const n = Vys.naladit(S, b, b === 'fm' && r.b !== 'fm' && z[0] !== 'host' ? r.ff || 94.6 : f, m); let q = n ? n.q : 0;
  if (n && b === 'kv') q *= .86 + .14 * Math.sin(T * .7) * Math.sin(T * .31 + 1); if (q < .7) q *= .93 + .07 * Math.sin(T * 9) * Math.sin(T * 5.3); const id = n ? n.id : null; X.q = q; X.st = id;
  if (id !== cur) { ticho(); seg = null; if (id) { const p = Vys.st(id); Vys.krok(S, id, p.kdy ? Math.min(900, T - p.kdy) : 0); if (z[0] !== 'host' && q > .3) r.st[id] = 1; } if (cur) Vys.st(cur).kdy = T; cur = id; }
  let u = null; if (id) {
    if (q > .3 && z[0] !== 'host') r.st[id] = 1; const w = H && H.ceka && !H.dead && (luz += dt) < 1.5 ? 0 : dt; if (!H || !H.ceka) luz = 0; const p = Vys.st(id), s0 = seg; if (H && !H.ceka && !H.dead && seg && seg.r) { seg.d = Math.max(.4, H.dur + .22); p.e = Math.max(p.e, H.cas() - dt); }
    Vys.krok(S, id, w); u = p.q[p.i]; if (u !== s0) { if (s0 && s0.k && lis > s0.d * .55) Vys.slyseno(S, s0.k); pust(u, p.e); } if (q > .33 && u.r) lis += dt; Vys.st(id).kdy = T; if (u.ven) q = 0;
  }
  if (obvod()) { const t = AC.currentTime, set = (g, x, k) => g.setTargetAtTime(x, t, k || .05), kv = b === 'kv'; set(C.sig.gain, Math.pow(q, .75) * (kv ? .85 : 1)); set(C.ng.gain, (kv ? .17 : .13) * Math.pow(1 - q, 1.4) + (kv ? .02 : .004)); set(C.lp.frequency, kv ? 2900 : z[0] === 'auto' && !at ? 7600 : 5200); set(C.hp.frequency, kv ? 260 : z[0] === 'auto' ? 90 : 170);
    set(C.og.gain, kv && n && Math.abs(n.d) > .012 ? .035 * n.p : 0, .03); if (kv && n) set(C.o.frequency, 200 + Math.abs(n.d) * 21000 + Math.sin(T * 3) * 6, .03); if (at) { Zvuk.tlum(C.dir, 0); Zvuk.tlum(C.pos, v * 1.25, at, lp); } else { Zvuk.tlum(C.pos, 0); Zvuk.tlum(C.dir, v); } }
  titulek(S, u, id, q, z[0]);
};
/* klička, baterie magnetofonu, telefon a autobaterie */
function spotreba(S, dt) { const r = G(S); if (r.on === 'radio') { r.ch = Math.max(0, r.ch - dt * .2); if (r.ch <= 0) { r.on = 0; K.say('Rádio zesláblo a ztichlo. Chce zatočit kličkou.', 'no'); } } else if (r.on === 'boombox') { r.bb = Math.max(0, (r.bb === undefined ? 100 : r.bb) - dt * .055); if (r.bb <= 0) { r.on = 0; S.flags.boom = 0; r.bb = 100; K.say('Magnetofonu došly baterie.', 'no'); } } else if (r.on === 'phone') { S.phone.bat = Math.max(0, S.phone.bat - dt * .012); if (S.phone.bat <= 0) r.on = 0; } }
/* točení kličkou: dokud se drží tlačítko myši */
X.klika = (S, dt) => { const r = G(S); r.ch = Math.min(100, r.ch + dt * 11); return r.ch; };

/* ---------- ovládání ---------- */
const KAZ = f => (Math.round(f * 100) / 100).toFixed(f < 20 ? 2 : 1).replace('.', en() ? '.' : ',');
X.kmitocet = S => { const r = G(S); return (S.car.in ? r.b === 'fm' ? r.f : r.ff || 94.6 : r.f); };
/* co ukazuje displej v palubce */
X.displej = S => { const f = X.kmitocet(S); return 'FM ' + f.toFixed(1); };
function vyber(S, P) { const L = X.pristroje(S, P), r = G(S); return L.includes(X.dev) ? X.dev : X.dev = S.car.in ? 'auto' : L.find(d => sviti(S, d)) || L[0] || null; }
X.dev = null;
X.zap = (S, d, on) => { const r = G(S); if (d === 'auto') { S.car.radio = on === undefined ? !S.car.radio : on; if (S.car.radio) r.on = 0; } else { const w = on === undefined ? r.on !== d : on; if (w && !energie(S, d)) { if (d === 'boombox' && S.inv.batteries > 0) { S.inv.batteries--; S.flags.boom = 1; r.bb = 100; } else { K.say(d === 'radio' ? 'Akumulátor je prázdný. Zatoč kličkou.' : d === 'boombox' ? 'Magnetofon chce baterie.' : 'Telefon je vybitý.', 'no'); return false; } } r.on = w ? d : 0; if (w && S.car.in) S.car.radio = false; } K.play('click'); if (X.zapnuto(S) && DEV[d].kv === 0 && r.b !== 'fm') { r.b = 'fm'; r.f = r.ff || 94.6; } return true; };
X.zapnuto = S => !!(S.car.in && S.car.radio || G(S).on);
X.ladit = (S, k) => { const r = G(S), p = Vys.PAS[r.b]; let f = Math.round((r.f + k * p.k) / p.k) * p.k; if (f > p.b + 1e-6) f = p.a; if (f < p.a - 1e-6) f = p.b; r.f = Math.round(f * 100) / 100; if (r.b === 'fm') r.ff = r.f; K.play('ladi'); };
X.hledat = (S, sm) => { const r = G(S); r.f = Vys.dalsiStanice(S, r.b, r.f, X.misto(S, K.P), sm || 1); if (r.b === 'fm') r.ff = r.f; K.play('click'); };
X.menu = () => {
  const S = K.S(), P = K.P, r = G(S), d = vyber(S, P); if (!d) return { title: '', text: '', opts: [] }; const o = (l, fn, off) => ({ l, fn, off: !!off }), on = sviti(S, d), O = [o(on ? 'Vypnout' : 'Zapnout', () => X.zap(S, d))];
  O.push(o('Najít další stanici', () => X.hledat(S, 1), !on)); if (DEV[d].kv) O.push(o(r.b === 'fm' ? 'Přepnout na krátké vlny' : 'Přepnout na VKV', () => { if (r.b === 'fm') { r.ff = r.f; r.b = 'kv'; r.f = r.fk || 6; } else { r.fk = r.f; r.b = 'fm'; r.f = r.ff || 94.6; } K.play('click'); }, !on)); O.push(o(r.v > .75 ? 'Ztlumit' : 'Zesílit', () => { r.v = r.v > .75 ? .4 : r.v > .5 ? 1 : .7; K.play('click'); }, !on));
  if (d === 'radio') O.push(o('Zatočit kličkou', () => { K.kurblik(); }, r.ch > 97 || !nese(S, d) && K.place !== 'flat')); if (d === 'auto' && K.dvere) O.push(o(S.car.dok ? 'Zavřít dveře auta' : 'Otevřít dveře, ať slyší i ostatní', () => K.dvere(), !on || !S.car.dok && Drive.kmh(S) > 1)); if (d === 'radio' || d === 'boombox') { if (nese(S, d)) O.push(o('Postavit na zem', () => K.poloz(d))); } if (d === 'radio' && r.b === 'kv' && !r.drat && S.inv.h_drat > 0 && K.place === 'flat') O.push(o('Natáhnout po bytě drát jako anténu', () => { Street.take(S, 'h_drat'); r.drat = 1; K.play('take'); K.say('Deset metrů drátu od okna ke skříni. Krátké vlny jsou najednou o dost silnější.', 'good'); }));
  for (const x of X.pristroje(S, P)) if (x !== d) O.push(o(DEV[x].n, () => { X.dev = x; })); for (const i in Vys.STA) { const q = Vys.STA[i]; if (r.st[i] && q.b === r.b && Math.abs(q.f - r.f) > .04 && O.length < 9) O.push(o(tr(q.n) + ' ' + KAZ(q.f), () => { r.f = q.f; if (r.b === 'fm') r.ff = r.f; K.play('click'); }, !on)); }
  return { title: DEV[d].n, radio: 1, dev: d, text: '', opts: O };
};
/* ---------- stupnice ---------- */
X.draw = (E, m, sel, esc) => {
  if (!E.querySelector('#radc')) E.innerHTML = '<canvas id="radc" width="760" height="236"></canvas><p class="hint">Kolečko ladí stanice. Číslo volí. O zavře.</p><ol></ol>'; E.querySelector('ol').innerHTML = m.opts.map((o, i) => `<li><button data-i="${i}" ${o.off ? 'disabled' : ''} class="${i === sel ? 'sel' : ''}"><b>${i + 1}</b><span>${esc(o.l)}</span></button></li>`).join(''); X.stupnice();
};
X.stupnice = () => {
  const c = $('radc'); if (!c || !K) return; const S = K.S(), r = G(S), g = c.getContext('2d'), W = 760, Hh = 236, d = X.dev || 'auto', on = sviti(S, d), p = Vys.PAS[r.b], x0 = 46, x1 = W - 46, px = f => x0 + (f - p.a) / (p.b - p.a) * (x1 - x0), F = (n, b) => { g.font = (b ? '700 ' : '400 ') + n + 'px "Asap",sans-serif'; };
  let k = g.createLinearGradient(0, 0, 0, Hh); k.addColorStop(0, '#221b16'); k.addColorStop(1, '#14100d'); g.fillStyle = k; g.fillRect(0, 0, W, Hh); g.save(); g.beginPath(); g.rect(20, 62, W - 40, 112); g.clip(); if (on) { k = g.createRadialGradient(W / 2, 130, 30, W / 2, 130, 420); k.addColorStop(0, '#f7dfa6'); k.addColorStop(.6, '#dfae5c'); k.addColorStop(1, '#8a5a26'); } else k = '#3a332a'; g.fillStyle = k; g.fillRect(20, 62, W - 40, 112);
  const ink = on ? '#2a1a0c' : '#0f0c09'; g.strokeStyle = g.fillStyle = ink; g.textAlign = 'center'; const st = r.b === 'fm' ? .5 : .25, big = r.b === 'fm' ? 2 : 1; for (let f = Math.ceil(p.a / st) * st; f <= p.b + 1e-6; f += st) { const x = px(f), b = Math.abs(f / big - Math.round(f / big)) < 1e-6; g.lineWidth = b ? 2.6 : 1.3; g.beginPath(); g.moveTo(x, 118); g.lineTo(x, b ? 136 : 127); g.stroke(); if (b) { F(19, 1); g.fillText(String(Math.round(f)), x, 160); } } g.fillRect(x0 - 8, 116, x1 - x0 + 16, 2);
  let i = 0; for (const id in Vys.STA) { const q = Vys.STA[id]; if (q.b !== r.b || !r.st[id]) continue; F(16, 1); const x = px(q.f); g.fillText(tr(q.n), cl(x, 78, W - 78), i++ % 2 ? 84 : 104); g.beginPath(); g.arc(x, 112, 3.4, 0, 7); g.fill(); }
  const nx = px(r.f); g.fillStyle = '#c8261a'; g.fillRect(nx - 2, 64, 4, 108); if (on) { k = g.createLinearGradient(nx - 26, 0, nx + 26, 0); k.addColorStop(0, 'rgba(255,90,40,0)'); k.addColorStop(.5, 'rgba(255,90,40,.32)'); k.addColorStop(1, 'rgba(255,90,40,0)'); g.fillStyle = k; g.fillRect(nx - 26, 64, 52, 108); } g.restore(); g.strokeStyle = '#4a3f34'; g.lineWidth = 3; g.strokeRect(20, 62, W - 40, 112);
  g.textAlign = 'left'; g.fillStyle = '#efe6d6'; F(24, 1); g.fillText(tr(DEV[d].n), 22, 38); g.textAlign = 'right'; F(30, 1); g.fillStyle = on ? '#ffb45e' : '#6f6250'; g.fillText(KAZ(r.f) + ' MHz', W - 22, 40); g.textAlign = 'left'; F(18); g.fillStyle = '#b9ab95'; const nz = !on ? tr('Vypnuto') : X.st && X.q > .3 ? tr(Vys.STA[X.st].n) : X.q > .1 ? tr('Slabý signál') : tr('Šum'); g.fillText(nz, 22, 208);
  for (let j = 0; j < 12; j++) { g.fillStyle = on && X.q * 12 > j ? j > 8 ? '#9fd07c' : j > 4 ? '#e8c45a' : '#e0803c' : '#3a322a'; g.fillRect(W - 22 - (12 - j) * 15, 216 - 8 - j * 1.6, 10, 8 + j * 1.6); } if (d === 'radio' || d === 'boombox') { const z = d === 'radio' ? r.ch / 100 : S.flags.boom ? (r.bb === undefined ? 100 : r.bb) / 100 : 0; g.fillStyle = '#b9ab95'; F(16); g.fillText(tr('Energie'), 300, 208); g.fillStyle = '#3a322a'; g.fillRect(372, 196, 130, 13); g.fillStyle = z < .2 ? '#e0603c' : '#9fd07c'; g.fillRect(372, 196, 130 * z, 13); }
};
/* ---------- proužek s titulky ---------- */
function titulek(S, u, id, q, dev) {
  const e = $('rad'); if (!e) return; let a = '', b = ''; if (dev) { const n = id && q > .28; a = (dev === 'host' ? tr('Rozhlas') : n ? tr(Vys.STA[id].n) : KAZ(dev === 'auto' || dev === 'phone' ? G(S).b === 'fm' ? G(S).f : G(S).ff || 94.6 : G(S).f) + ' MHz'); if (!n) b = X.q > .08 ? tr('Slabý signál. Dolaď stanici kolečkem.') : ''; else if (u && u.m && Vys.HUD[u.m][0]) b = '♪ ' + tr(Vys.HUD[u.m][0]); else if (u && u.r) b = veta(u); }
  const k = a + '|' + b; if (k === txt) return; txt = k; e.hidden = !a; e.firstElementChild.textContent = a; const x = e.lastElementChild; x.textContent = b; x.className = u && u.m ? 'hud' : u && u.o ? 'pre' : '';
}
/* z dlouhého úseku se ukazuje věta, která právě zní */
function veta(u) { if (u.o || u.x.length < 120) return u.x; const L = Hlas.kusy(u.x), e = Vys.st(X.st).e / u.d; let n = 0; for (const c of L) { n += c.length; if (e < n / u.x.length) return c.trim(); } return L[L.length - 1].trim(); }
let zv = 0; X.zivo = dt => { if ((zv += dt) > .11) { zv = 0; X.stupnice(); } };
X.uroven = () => H && !H.dead && !H.ceka ? H.uroven() : 0;
X.kde = () => K ? zdroj(K.S(), K.P) : null;
X.zpravy = () => seg && seg.r && X.q > .4;
})();
