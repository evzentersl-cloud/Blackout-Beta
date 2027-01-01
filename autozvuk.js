/* Zvuk auta, ve kterém hráč sedí nebo ho má poblízku: motor podle skutečných otáček a zátěže z fyziky, turbo, převody, každé kolo na svém povrchu, pérování, brzdy, vítr, věci v kufru a chladnoucí plech. */
(function () {
'use strict';
const X = {}, cl = (v, a, b) => v < a ? a : v > b ? b : v, sst = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
/* druh motoru: uvnitř, venku, turbo a zuby převodovky (převod se slyší hlavně na jedničku a na zpátečku) */
const ENG = { saab: ['I', 'O', 1, 1], octavia2: ['J', 'N', .55, 1], octavia1: ['K', 'P', 0, 1.06], fabia2: ['K', 'P', 0, 1.12] }, TEETH = [0, 13, 19, 26, 31, 35];
let M = null, W = null; const fresh = () => ({ ld: 0, gear: 1, hb: 0, run: false, abs: 0, stone: 1, fan: 0, bo: 0, was: 0, zv: [0, 0, 0, 0], hit: [0, 0, 0, 0], rl: 0, crk: 1, tick: 3, heat: 0, cold: 0, belt: 0, rpm: 0, sq: 0, wet: 0, veh: '' });
X.reset = () => { W = null; };
/* o = { S, dt, V, cur, me, id, inn, run, crank, bat, rpm, gas, on, dist, near, drv, warm, fpc, cold, load, jolt } */
X.update = o => {
  if (!Zvuk.D) return; const { dt, V, cur, inn, run, on, drv } = o, H = Zvuk.hum; if (!W || W.veh !== o.id) { const m = W && W.fan; W = fresh(); W.veh = o.id; W.fan = m || 0; W.gear = V.gear; W.run = run; if (M) M.off(); } if (!M) M = new Zvuk.Motor(); const E = ENG[o.kind] || ENG.saab; M.use(E[0], E[1]);
  const f = Drive.fwd(cur.yaw), g = Drive.rgt(cur.yaw), cy = inn ? V.y : Mapa.h(cur.x, cur.z), pt = (l, s, h) => [cur.x + f[0] * l + g[0] * s, cy + h, cur.z + f[1] * l + g[1] * s], at = pt(1.5, 0, .6), rear = pt(-1.9, -.4, .3), pan = drv ? {} : { at, ref: 3.4 }, vol = on * (inn ? 1 : o.near ? 1 : 0), q = V.q || {}, a = Math.abs(V.u);
  const P = (id, v, r, x) => Zvuk.play(id, Object.assign({ v: v * on, r }, x));
  /* ---- motor ---- */
  const th = run ? inn ? cl(q.th || 0, 0, 1) : .1 : 0, tq = th * (E[2] ? .5 + .5 * (q.bo || 0) : 1); W.ld += (tq - W.ld) * Math.min(1, dt * (tq > W.ld ? 16 : 12)); W.cold = run ? Math.max(0, W.cold - dt / 14) : W.cold;
  const idle = run && o.rpm < 1300 ? Math.sin(o.t * 9) * 12 + Math.sin(o.t * 23.7) * 7 : 0, r = o.rpm + idle, live = run || r > 240; M.set(r * E[3], run ? Math.max(W.ld, .1) : .05, live && drv ? vol : 0, live && !drv ? vol * (inn ? 2.1 : 1.3) : 0, rear);
  H('start', 'start', o.crank > 0 && o.crank < 9 ? vol : 0, Object.assign({ r: o.crank > .5 ? (o.bat < 50 ? .74 : .92) : 1.12, lp: drv ? 1900 : 9000 }, drv ? {} : { at }));
  if (run && !W.run) { Zvuk.play('aCh', Object.assign({ v: vol, lp: drv ? 1600 : 12000 }, pan)); if (o.cold) { W.cold = 1; if (vol && Math.random() < .55) P('rem', .8 * (drv ? .8 : 1), 1, Object.assign({ t: .5, lp: drv ? 3200 : 12000 }, pan)); } }
  if (!run && W.run && vol) { Zvuk.play(drv ? 'aSI' : 'aSt', Object.assign({ v: vol }, pan)); W.heat = Math.max(W.heat, o.warm > .35 ? 150 : 0); } W.run = run; if (run) W.heat = 0;
  /* horký výfuk po zhasnutí cvaká, jak chladne */ if (W.heat > 0) { W.heat -= dt; if ((W.tick -= dt) <= 0) { W.tick = (.5 + Math.random() * 1.6) * (1 + (150 - W.heat) / 34); if (o.near) Zvuk.play('tep', { v: on * (.5 + Math.random() * .6), at: pt(1.2, .2, .4), ref: 1.1, lp: drv ? 2600 : 14000 }); } }
  /* sání a turbo: hvízdání roste s tlakem, po ubrání plynu tlak uteče ventilem */
  H('asn', 'sani', live && inn ? vol * W.ld * W.ld * (.1 + .9 * sst(1100, 5200, r)) * (drv ? .42 : .3) : 0, Object.assign({ r: .55 + r / 5200, lp: drv ? 2200 : 7000 }, pan));
  if (E[2]) { const bo = run && inn ? q.bo || 0 : 0; W.bo += (bo - W.bo) * Math.min(1, dt * 7); H('atr', 'trb', vol * E[2] * W.bo * W.bo * (drv ? .34 : .3), Object.assign({ r: .62 + .95 * Math.pow(W.bo, .7) + r / 26000, lp: drv ? 7000 : 14000 }, pan)); if (W.was > .4 && th < .12 && bo > .12) { P('bov', E[2] * (.35 + W.was * .65) * (drv ? 1 : .8), .92 + .2 * W.was, Object.assign({ lp: drv ? 3000 : 11000 }, pan)); W.was = 0; } else if (th > .3) W.was = Math.max(W.was - dt, bo); else W.was = Math.max(0, W.was - dt * 3); }
  /* ozubení */ { const gr = V.gear < 0, w1 = q.we ? q.we / 6.283 : 0, z = gr ? 12 : TEETH[V.gear] || 0, fr = gr ? Math.abs(V.w[0].om + V.w[1].om) / 2 * V.sp.fin * 3.4 / 6.283 * z : w1 * z * (V.shift > 0 ? 0 : 1), k = gr ? .85 : [0, .2, .13, .06, .035, .03][V.gear] || 0; H('apr', 'whi', inn && fr > 40 ? vol * k * Math.min(1, fr / 260) * (.45 + .55 * Math.min(1, Math.abs(q.Tc || 0) / 130)) * (drv ? 1 : .5) : 0, Object.assign({ r: cl(fr / 400, .1, 6), lp: drv ? 2600 : 6000, tc: .03 }, pan)); }
  /* ---- kola: každé jede po svém povrchu ---- */
  const go = inn ? on : 0, Q = { hard: 0, wet: 0, snow: 0, ice: 0, grit: 0, deep: 0, sH: 0, sS: 0, sL: 0 }, L = { hard: 0, wet: 0, snow: 0, ice: 0, grit: 0, deep: 0, sH: 0, sS: 0, sL: 0 }; let sl = 0, thump = 0;
  for (let i = 0; i < 4; i++) {
    const w = V.w[i], s = w.s.n, side = i % 2 ? 1 : -1, n = cl((w.n || 3500) / 3600, 0, 1.8) / 4, ro = Math.max(Math.abs(w.om) * V.sp.R, w.sk > .3 ? 0 : a), put = (k, v) => { Q[k] += v; L[k] += v * side; }; if (!inn) continue; const m = Math.min(1, ro / 1.2) * n;
    if (s === 'street' || s === 'dry') { put('hard', m); if (s === 'street') put('wet', m); } else if (s === 'grit') { put('grit', m); put('hard', m * .4); } else if (s === 'packed') put('snow', m); else if (s === 'ice') { put('ice', m); put('snow', m * .12); } else put('deep', m);
    const k = w.sk * Math.min(1, w.sl / 2.5) * n; if (k > .004) put(s === 'street' || s === 'dry' || s === 'grit' ? 'sH' : s === 'ice' ? 'sL' : 'sS', k); sl = Math.max(sl, w.sl * w.sk);
    /* pérování: rázy z díry nebo z obrubníku, kamínky v podběhu */ const zv = w.cv || 0, dz = Math.abs(zv - W.zv[i]); W.zv[i] = zv; W.hit[i] = Math.max(0, W.hit[i] - dt); const h = Math.max(Math.abs(zv) - .34, (Math.abs(w.c || 0) - .075) * 6) + dz * .15; if (h > .12 && W.hit[i] <= 0 && a > .6) { W.hit[i] = .17; thump = Math.max(thump, h); Zvuk.play('per', Object.assign({ v: on * cl(h * 1.1, .1, 1) * (drv ? .8 : .6), r: (i < 2 ? 1 : .88) * (.94 + Math.random() * .12), lp: drv ? 900 : 3000 }, drv ? { pan: side * .5 } : { at: [w.x, cy + .3, w.zz], ref: 2 })); }
  }
  const J = (key, id, k, v, r, x) => { const p = Q[k] > .001 ? cl(L[k] / Q[k], -1, 1) * .55 : 0; H(key, id, go * Q[k] * v, Object.assign({ r }, drv ? {} : { at: pt(0, p * .7, .2), ref: 3.4 }, x)); }, lp = (i, u) => drv ? i : u;
  J('kSl', 'silS', 'hard', .1 + a / 21, .7 + a * .016, { lp: lp(820 + a * 32, 5000) }); J('kMo', 'pnM', 'wet', .03 + a / 24, .75 + a * .012, { lp: lp(1500 + a * 70, 13000) }); J('kPo', 'pnG', 'grit', .12 + a / 14, .55 + a * .035, { lp: lp(1700, 9000) });
  /* po sněhu pomalu křupe po kouskách, rychle šustí */ J('kSn', 'pnS', 'snow', 1.15 * sst(.2, 1.6, a) * (1 - sst(5, 11, a)), .62 + a * .075, { lp: lp(1500, 8000) }); J('kSr', 'snih', 'snow', Math.min(1, .1 + a / 15) * sst(2.5, 9, a), .5 + Math.min(1.1, a * .045), { lp: lp(1250 + a * 50, 8000) });
  J('kLe', 'pnL', 'ice', .25 + a / 16, .7 + a * .02, { lp: lp(2400, 9000) }); J('kHl', 'pnH', 'deep', .3 + a / 9, .6 + Math.min(.9, a * .05), { lp: lp(900, 4500) }); J('kPd', 'podv', 'snow', drv ? a / 26 : 0, .6 + a * .025, { lp: 260 });
  J('sHa', 'smyk', 'sH', Math.min(1, a / 5 + V.slip / 8), .84 + Math.min(.32, sl * .02), { lp: lp(3200, 12000) }); J('sSn', 'skS', 'sS', 2.1 * Math.min(1, .15 + sl / 6), .66 + Math.min(.6, sl * .045), { lp: lp(1700, 6500) }); J('sLe', 'skL', 'sL', 1.3 * Math.min(1, .1 + sl / 7), .7 + Math.min(.7, sl * .05), { lp: lp(2600, 9000) });
  if (go && a > 5 && (Q.grit > .05 || Q.snow > .1) && (W.stone -= dt * a / 11 * (Q.grit > .05 ? 6 : 1)) <= 0) { W.stone = .3 + Math.random() * 1.7; Zvuk.play('kam', Object.assign({ v: on * (.12 + Math.random() * .4) * (Q.grit > .05 ? 1 : .5), lp: drv ? 2400 : 8000 }, drv ? { pan: Math.random() - .5 } : { at: pt(0, 0, .2), ref: 2 })); }
  /* věci v kufru a karoserie */ if (inn && thump > .22) { if (o.load > 2 && Math.random() < .7) Zvuk.play('hrk', Object.assign({ v: on * cl(thump * .9, .15, .8), t: .03, lp: drv ? 1900 : 1200 }, drv ? {} : { at: pt(-1.6, 0, .6), ref: 1.6 })); if (Math.random() < .4) P('vrA', cl(thump, .2, .7), 1, Object.assign({ t: .05 }, drv ? { pan: Math.random() - .5 } : { at, ref: 1.4 })); }
  if (inn && drv) { const d = Math.abs(V.rr || 0) + Math.abs(V.pp || 0) * .8; if ((W.crk -= dt) <= 0 && d > .16) { W.crk = 1.2 + Math.random() * 3; P('vrA', cl(d, .15, .6), .9 + Math.random() * .2, { pan: Math.random() - .5 }); } }
  /* brzdy: ABS drncá v pedálu, studené kotouče před zastavením kvílí */ if (inn && V.abs > 0 && a > 1.4 && (W.abs -= dt) <= 0) { W.abs = .075; P('cvak', 1.35, .46 + Math.random() * .08, { lp: 620 }); }
  { const want = inn && V.brk > .12 && V.brk < .8 && a > .25 && a < 3.4 && !V.lock ? W.sq || (W.sq = Math.random() < .35 ? .4 + Math.random() * .6 : .001) : (a > 6 ? W.sq = 0 : 0, 0); H('abz', 'brs', want > .01 ? go * want * (.35 + .65 * Math.sin(Math.min(1, a / 3.4) * 3.14)) * (drv ? .5 : 1) : 0, Object.assign({ r: .93 + a * .025, lp: drv ? 3400 : 14000 }, pan)); }
  /* řazení a ruční brzda */ if (inn) { if (V.gear !== W.gear) { P('aR', drv ? .8 : .3, 1, drv ? {} : pan); if (W.gear > 0 && V.gear > 0 && a > 3) P('per', .16, 1.5, { t: .24, lp: 500 }); } const hb = V.hb > .5 ? 1 : V.hb < .1 ? 0 : W.hb; if (hb !== W.hb) { P(hb ? 'aRB' : 'aRU', drv ? .9 : .3); W.hb = hb; } } W.gear = V.gear;
  /* vítr kolem kabiny a při smyku ze strany */ H('vzd', 'vitr', inn ? on * Math.min(1.1, a * a * .0015 + Math.abs(V.v || 0) * .012) : 0, { r: 1.2 + a * .012, lp: drv ? 640 + a * 34 : 5000, tc: .2 });
  /* topení */ const need = run && inn ? o.me ? .3 + .7 * Math.min(1, (o.fpc || 0) * 1.6) : .3 : 0; W.fan += (need - W.fan) * Math.min(1, dt * 1.1); H('fuk', 'fuk', drv ? on * W.fan * .75 : 0, { r: .72 + W.fan * .4, tc: .15 });
};
X.off = () => { if (M) M.off(); };
window.AutoZvuk = X;
})();
