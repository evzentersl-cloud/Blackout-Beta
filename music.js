/* Ambientní hudba: skládá se za běhu z dlouhých ploch a řídkých tónů. Nálada se mění podle denní doby, místa a nebezpečí. */
(function () {
'use strict';
let AC = null, N = null, next = 0, bar = 0, mood = '', vol = 1, seed = 7; try { const v = localStorage.getItem('blackout-hudba'); if (v !== null) vol = +v; } catch (e) {}
const R = () => (seed = seed * 48271 % 2147483647) / 2147483647, mt = n => 440 * Math.pow(2, (n - 69) / 12);
/* akordy jako MIDI tóny, sc = z čeho se vybírá melodie, bp = délka taktu, d = hustota tónů */
const M = {
  home: { ch: [[48, 55, 64, 71], [45, 52, 60, 67], [53, 60, 64, 69], [43, 55, 59, 65]], sc: [72, 74, 76, 79, 81, 83], bp: 7, d: .5, cut: 900, pad: .8 },
  night: { ch: [[45, 52, 59, 60], [41, 48, 55, 57], [38, 45, 52, 53], [40, 47, 50, 55]], sc: [69, 71, 72, 76, 79, 81], bp: 9, d: .3, cut: 520, pad: 1 },
  day: { ch: [[50, 57, 60, 64], [46, 53, 57, 62], [48, 55, 58, 62], [43, 50, 58, 62]], sc: [69, 72, 74, 76, 79, 81], bp: 8, d: .4, cut: 800, pad: .85 },
  storm: { ch: [[38, 45, 50, 53], [37, 44, 50, 53], [36, 43, 50, 51], [34, 41, 50, 53]], sc: [62, 65, 69, 70, 74], bp: 10, d: .18, cut: 420, pad: 1.2 },
  fire: { ch: [[50, 57, 62, 66], [55, 59, 62, 67], [47, 54, 62, 66], [45, 52, 57, 64]], sc: [66, 69, 71, 74, 76, 78, 81], bp: 5.5, d: 1, cut: 1000, pad: .6, pl: 1 },
  danger: { ch: [[36, 42, 48], [36, 43, 49], [35, 42, 48], [36, 41, 47]], sc: [60, 61, 66], bp: 2.4, d: .2, cut: 380, pad: 1.1, beat: 1 },
  back: { ch: [[48, 55, 64, 72], [53, 60, 65, 69], [55, 62, 67, 71], [57, 60, 64, 72]], sc: [72, 74, 76, 79, 84, 86], bp: 5, d: .9, cut: 1400, pad: .9, pl: 1 }
};
function init(ac, out) {
  if (N) return; AC = ac; N = { out: AC.createGain() }; N.out.gain.value = 0; N.out.connect(out); N.f = AC.createBiquadFilter(); N.f.type = 'lowpass'; N.f.frequency.value = 600; N.f.Q.value = .4; N.f.connect(N.out);
  /* prostor: dvě křížené ozvěny */
  N.send = AC.createGain(); N.send.gain.value = .5; const a = AC.createDelay(2), b = AC.createDelay(2), fa = AC.createGain(), fb = AC.createGain(), lp = AC.createBiquadFilter(); a.delayTime.value = .47; b.delayTime.value = .71; fa.gain.value = .42; fb.gain.value = .42; lp.type = 'lowpass'; lp.frequency.value = 1900; N.send.connect(a); a.connect(lp).connect(fa).connect(b); b.connect(fb).connect(a); const w = AC.createGain(); w.gain.value = .55; a.connect(w); b.connect(w); w.connect(N.out);
}
function pad(n, t, d, v) { for (const [type, dt, g] of [['triangle', 0, .55], ['sawtooth', 6, .13], ['sawtooth', -7, .13], ['sine', 1200, .06]]) { const o = AC.createOscillator(), q = AC.createGain(); o.type = type; o.frequency.value = mt(n); o.detune.value = dt; q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(v * g, t + d * .38); q.gain.linearRampToValueAtTime(v * g * .8, t + d * .75); q.gain.linearRampToValueAtTime(0, t + d * 1.3); o.connect(q).connect(N.f); o.start(t); o.stop(t + d * 1.32); } }
function key(n, t, v, pl) { const L = pl ? 1.6 : 3.4; for (const [m, g, type] of [[1, 1, pl ? 'triangle' : 'sine'], [2, .28, 'sine'], [3.01, pl ? .14 : .06, 'sine']]) { const o = AC.createOscillator(), q = AC.createGain(); o.type = type; o.frequency.value = mt(n) * m; q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(v * g, t + .012); q.gain.exponentialRampToValueAtTime(.0004, t + L / m); o.connect(q); q.connect(N.out); q.connect(N.send); o.start(t); o.stop(t + L / m + .05); } }
function thump(t, v) { const o = AC.createOscillator(), q = AC.createGain(); o.frequency.setValueAtTime(74, t); o.frequency.exponentialRampToValueAtTime(36, t + .16); q.gain.setValueAtTime(v, t); q.gain.exponentialRampToValueAtTime(.0005, t + .3); o.connect(q).connect(N.out); o.start(t); o.stop(t + .32); }
/* c = { on, danger, fire, storm, back, d, duck, play } */
function update(c) {
  if (!N) return; const want = c.danger ? 'danger' : c.back ? 'back' : c.fire ? 'fire' : c.on ? 'home' : c.storm ? 'storm' : c.d < .3 ? 'night' : 'day', t = AC.currentTime; N.out.gain.setTargetAtTime(vol * (c.duck ? .12 : 1) * (c.play ? 1 : .5) * .62, t, .8);
  if (want !== mood) { if (want === 'danger' || mood === 'danger') next = Math.min(next, t + .1); mood = want; N.f.frequency.setTargetAtTime(M[want].cut, t, 1.2); } if (vol <= 0) return; const m = M[mood]; if (next < t - 2) next = t + .1;
  while (next < t + .5) { const ch = m.ch[(bar >> (m.bp < 4 ? 1 : 0)) % m.ch.length], b = m.bp; ch.forEach((n, i) => pad(n, next + i * .06, b, .052 * m.pad)); if (m.pl) { const seq = [0, 2, 1, 3, 2, 1]; seq.forEach((k, i) => { if (R() < .82) key(ch[k % ch.length] + 12, next + i * b / 6 + R() * .03, .035, 1); }); } const k = m.d * (m.pl ? 3 : 5); for (let i = 0; i < k; i++) if (R() < .75) key(m.sc[R() * m.sc.length | 0], next + R() * b * .9, .03 + R() * .025, m.pl); if (m.beat) for (let i = 0; i < 3; i++) { thump(next + i * b / 3, .34); thump(next + i * b / 3 + .2, .2); } next += b; bar++; }
}
window.Music = { init, update, get vol() { return vol; }, set vol(v) { vol = v; try { localStorage.setItem('blackout-hudba', v); } catch (e) {} }, get mood() { return mood; } };
})();
