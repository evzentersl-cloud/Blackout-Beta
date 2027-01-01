/* Rodina ve 3D: kdo kde zrovna je, kudy chodí, kde sedí, spí a na koho se dívá. O všem rozhoduje rodina.js, tady se to jen ukazuje. */
(function () {
'use strict';
const T3 = THREE, X = { liv: 0, fd: 0, lh: 0, seated: [] }, PI = Math.PI, H2 = PI / 2, R = window.Rodina, U = window.Udalosti, cl = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ease = k => k * k * (3 - 2 * k), hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = h * 31 + s.charCodeAt(i) >>> 0; return h; };
let K, W, FY, P = null, Ye = -99;

/* ================== pózy navíc ================== */
const KD = Models.KIND, legs = (c, f) => { for (const q of ['L', 'R']) f(q, q === 'L' ? c.L : -c.L); };
const sedi = c => { legs(c, (q, s) => { c.set3('UpperLeg' + q, -1.46, 0, s * .1); c.set3('LowerLeg' + q, -.06 + (q === 'L' ? .12 : 0), 0, s * .06); c.set3('Foot' + q, 0, s * .12, 0); }); c.set3('Hips', .06, 0, 0); c.set3('Chest', .1 + c.b, c.wv * .04, 0); return -.43 / (c.g.scale.y || 1); };
const podlaha = c => { legs(c, (q, s) => { c.set3('UpperLeg' + q, -1.33, 0, s * .82); c.set3('LowerLeg' + q, q === 'L' ? .45 : .2, 0, -s * 1.32); c.set3('Foot' + q, .3, 0, -s * 1.1); }); return -(c.g.rig.hy - .115); };
Object.assign(KD, {
  floor: c => { const a = c.S(c.t * 1.7 + c.ph), bob = podlaha(c); c.set3('Abdomen', .2, 0, 0); c.set3('Torso', .16, 0, 0); c.set3('Chest', .16 + c.b, a * .06, 0); c.set3('Neck', .22, 0, 0); c.set3('Head', .36 + c.S(c.t * .7) * .05, a * .1, 0); c.arm('L', -.62, .7, .16, .15); c.arm('R', -.74 + a * .12, .5 + c.S(c.t * 2.6) * .14, .14, .1); return { bob, curl: .4 }; },
  floortalk: c => { const a = c.S(c.t * 2.1 + c.ph), bob = podlaha(c); c.set3('Chest', .06 + c.b, 0, 0); c.arm('L', -.3, .7, .16, .4); c.arm('R', -.4 + a * .12, 1.0 + c.S(c.t * 3.3) * .3, .08, .3); c.set3('Head', .02 + c.S(c.t * 2.9) * .06, 0, 0); return { bob }; },
  read: c => { const bob = sedi(c); c.arm('L', -.62, 1.2, .02, .62); c.arm('R', -.62, 1.2 + c.S(c.t * 5) * .02, .02, .62); c.set3('Neck', .22, 0, 0); c.set3('Head', .4, c.wv * .06, 0); return { bob, curl: .5 }; },
  eat: c => { const bob = sedi(c), a = Math.max(0, c.S(c.t * 1.15 + c.ph)); c.arm('L', -.6, .85, .04, .5); c.arm('R', -.62 - a * .12, .85 + a * 1.1, .04, .42); c.set3('Neck', .12, 0, 0); c.set3('Head', .2 - a * .08, c.wv * .2, 0); return { bob, curl: .5 }; },
  cook: c => { const a = c.S(c.t * 2.2 + c.ph), e = c.S(c.t * 2.2 + c.ph + 1.6); c.arm('L', -.5, .95, .02, .3); c.arm('R', -.68 + a * .07, .95 + e * .09, .04 + e * .05, .28); c.set3('Abdomen', .08, 0, 0); c.set3('Chest', .12 + c.b, a * .03, 0); c.set3('Neck', .22, 0, 0); c.set3('Head', .32, c.wv * .1, 0); return { curl: .5 }; },
  cross: c => { c.arm('L', -.3, 1.2, 0, 1.02); c.arm('R', -.36, 1.36, 0, .98); c.set3('Chest', -.02 + c.b, 0, 0); c.set3('Head', .02, c.wv * .2, .05); return { curl: .3 }; },
  hug: c => { c.arm('L', -1.12, .42, .16, .72); c.arm('R', -.95, .6, .16, .8); c.set3('Abdomen', .08, 0, 0); c.set3('Chest', .08 + c.b, 0, 0); c.set3('Neck', .1, .3, 0); c.set3('Head', .1, .5, -.12); return { curl: .25 }; },
  sleep: c => { c.arm('L', .02, .2, .05); c.arm('R', .02, .16, .05); legs(c, (q, s) => { c.set3('UpperLeg' + q, -.04, 0, s * .07); c.set3('LowerLeg' + q, .06, 0, s * .06); c.set3('Foot' + q, .85, s * .2, 0); }); const h = c.ph > 3 ? .3 : -.25; c.set3('Hips', 0); c.set3('Chest', c.b * 1.6, 0, 0); c.set3('Neck', .12, h * .4, 0); c.set3('Head', .1, h, 0); return { bob: 0, curl: .35 }; },
  ill: c => { KD.sleep(c); const j = c.S(c.t * 13 + c.ph) * .012; c.set3('Chest', c.b * 2.4, j, 0); c.set3('Head', .14, .3 + j * 2, 0); return { bob: 0, curl: .4 }; },
  sled: c => { legs(c, (q, s) => { c.set3('UpperLeg' + q, -1.42, 0, s * .12); c.set3('LowerLeg' + q, -1.2, 0, s * .06); c.set3('Foot' + q, -.15, 0, 0); }); c.set3('Hips', -.12, 0, 0); c.set3('Chest', .12 + c.b, c.S(c.t * 1.9) * .06, c.S(c.t * 2.3) * .05); c.arm('L', -.42, .25, .22, .1); c.arm('R', -.42, .25, .22, .1); c.set3('Head', -.04, c.S(c.t * .9) * .25, 0); return { bob: -(c.g.rig.hy - .1), curl: .7 }; },
  chop: c => { const f = (c.t * .42 + c.ph) % 1, u = f < .5 ? ease(f / .5) : f < .6 ? 1 - ease((f - .5) / .1) : 0, a = -.62 - u * 1.9; c.arm('L', a, .32, -.1, .75); c.arm('R', a, .4, -.06, .75); c.set3('Abdomen', .24 - u * .3, 0, 0); c.set3('Torso', .16 - u * .2, 0, 0); c.set3('Chest', .16 - u * .24, 0, 0); c.set3('Head', .22 - u * .12, 0, 0); legs(c, (q, s) => { c.set3('UpperLeg' + q, -.1, 0, s * .16); c.set3('LowerLeg' + q, .12, 0, s * .14); }); return { bob: -.03 - (1 - u) * .03, curl: 1 }; }
});

/* ================== kudy se chodí ================== */
const NET = {
  flat: { n: { h1: [3.72, -.05], h0: [4.9, -.05], hb: [5.32, .95], b0: [5.32, 1.85], b1: [5.18, 2.8], b2: [5.14, 4.4], hw: [5.32, -1.2], w0: [5.32, -2.3], w1: [4.75, -4.2], l0: [6.35, .47], l1: [7.35, .75], l2: [7.45, 2.6], l3: [7.5, 4.6], g1: [8.6, 1.35], g2: [10.3, 1.4], g3: [8.75, 4.05], g4: [10.0, 4.08], k0: [6.9, -.95], k1: [7.05, -2.0], k2: [8.3, -4.45], k3: [9.0, -1.65], k4: [10.2, -4.35] }, e: 'h1 h0,h0 hb,h0 hw,hb b0,b0 b1,b1 b2,hw w0,w0 w1,h0 l0,l0 l1,l1 l2,l2 l3,l1 g1,g1 g2,l2 g1,l2 g3,l3 g3,g3 g4,l1 k0,l0 k0,k0 k1,k1 k2,k1 k3,k2 k4' },
  lhotka: { n: { d0: [-27.1, 415.5], c0: [-27.3, 413.9], t0: [-29.5, 413.6], s0: [-28.9, 411.7], u0: [-25.7, 413.0], o0: [-27.1, 417.3], o1: [-33.0, 417.5], o2: [-25.2, 417.5], o3: [-22.7, 417.1], o4: [-22.7, 413.2] }, e: 'd0 c0,c0 t0,c0 s0,c0 u0,d0 o0,o0 o1,o0 o2,o2 o3,o3 o4,s0 u0' }
};
for (const k in NET) { const N = NET[k]; N.a = {}; for (const i in N.n) N.a[i] = []; for (const q of N.e.split(',')) { const [a, b] = q.split(' '); N.a[a].push(b); N.a[b].push(a); } }
const near = (N, x, z) => { let b = null, m = 1e9; for (const i in N.n) { const d = Math.hypot(N.n[i][0] - x, N.n[i][1] - z); if (d < m) { m = d; b = i; } } return b; };
function route(N, a, b) { const D = { [a]: 0 }, prev = {}, Q = [a]; while (Q.length) { Q.sort((x, y) => D[x] - D[y]); const u = Q.shift(); if (u === b) break; for (const v of N.a[u]) { const d = D[u] + Math.hypot(N.n[u][0] - N.n[v][0], N.n[u][1] - N.n[v][1]); if (D[v] === undefined || d < D[v]) { D[v] = d; prev[v] = u; Q.push(v); } } } const o = [b]; while (o[0] !== a && prev[o[0]]) o.unshift(prev[o[0]]); return o.map(i => N.n[i].slice()); }

/* ================== stanoviště: [x, z, natočení, póza, uzel, výška sedáku nebo lůžka] ================== */
const ST = {
  flat: {
    s1: [9.5, 4.87, PI, 'sit', 'g3', .44], s2: [10.12, 4.87, PI, 'sit', 'g4', .44], s3: [10.74, 4.87, PI, 'sit', 'g4', .44], arm: [11.12, 1.2, -1.8, 'sit', 'g2', .45], c1: [10.1, -1.96, PI, 'sit', 'k3', .47], c2: [10.5, -3.36, 0, 'sit', 'k4', .47], c3: [9.52, -2.74, H2, 'sit', 'k3', .47],
    cook: [8.05, -4.83, PI, 'cook', 'k2'], dish: [9.42, -4.83, PI, 'cook', 'k4'], kst: [7.0, -3.3, H2, 'idle', 'k1'], win: [7.45, 5.42, 0, 'idle', 'l3'], shelf: [6.85, 3.25, -H2, 'idle', 'l2'], mid: [8.2, 1.7, PI, 'idle', 'g1'], toys: [8.05, 3.45, .7, 'floor', 'l2'], tvk: [9.4, 1.85, PI, 'floor', 'g1'], tvk2: [10.35, 1.95, PI - .2, 'floor', 'g2'], draw: [10.1, 3.98, PI, 'floor', 'g4'],
    bed: [4.62, 4.35, H2, 'sit', 'b2', .39], wash: [5.0, -5.05, -H2, 'cook', 'w1'], bath: [4.55, -4.7, -H2, 'cook', 'w1'], hall: [4.4, .1, -H2, 'idle', 'h0'], f1: [9.75, 4.05, PI, 'floor', 'g3'], f2: [10.5, 4.05, PI, 'floor', 'g4'],
    bA: [3.6, 5.5, PI, 'sleep', 'b2', .4], bB: [4.3, 5.5, PI, 'sleep', 'b2', .4], mN: [3.32, 2.66, H2, 'sleep', 'b1', .15], sof: [10.9, 4.86, -H2, 'sleep', 'g4', .49], m1: [6.72, 2.02, H2, 'sleep', 'l1', .15], m2: [6.72, 2.92, H2, 'sleep', 'l2', .15], m3: [6.72, 3.82, H2, 'sleep', 'l2', .15], mK: [6.5, -3.05, H2, 'sleep', 'k1', .15]
  },
  lhotka: {
    t1: [-30.1, 414.3, 0, 'sit', 't0', .48], t2: [-28.76, 414.28, -.3, 'sit', 't0', .48], k1: [-24.76, 412.36, -H2, 'sit', 'u0', .53], k2: [-24.76, 412.98, -H2, 'sit', 'u0', .53], k3: [-24.76, 413.58, -H2, 'sit', 'u0', .53], okno: [-28.0, 411.15, PI, 'idle', 's0'], teplo: [-29.75, 411.35, -H2 - .5, 'cold', 's0'], koberec: [-27.6, 412.7, -1.9, 'floor', 'u0'], koberec2: [-26.9, 413.3, -2.4, 'floor', 'u0'],
    lavice: [-25.2, 416.62, 0, 'sit', 'o2', .44], chop: [-34.2, 417.02, PI, 'chop', 'o1'], hen: [-22.35, 412.6, H2, 'idle', 'o4'], dvur: [-29.6, 417.7, -.4, 'idle', 'o0'],
    kl: [-24.62, 412.12, 0, 'sleep', 'u0', .57], z1: [-28.35, 413.0, H2, 'sleep', 'c0', .15], z2: [-28.6, 411.35, H2, 'sleep', 's0', .15], z3: [-28.35, 412.15, H2, 'sleep', 's0', .15]
  }
};
const LIE = /^(bA|bB|mN|sof|m1|m2|m3|mK|kl|z1|z2|z3)$/;
/* kde kdo rád bývá přes den; střídá se to zhruba po půl hodině */
const DAY = {
  flat: { mark: ['c2', 's1', 'dish', 'shelf', 'arm', 'c1', 'win', 's3'], tomas: ['arm', 'c3', 'win', 'kst', 's3', 'c1', 'cook', 's1'], nela: ['s3', 'bed', 's3', 'win', 'arm', 's2'], bara: ['draw', 's2', 'c1', 'tvk2', 'draw', 'shelf'], jonas: ['toys', 'tvk', 'toys', 's2', 'toys', 'tvk2'], deda: ['arm', 'c1', 'arm', 's1', 'win'], milan: ['c3', 's1', 'win', 'arm', 'kst'], pavel: ['kst', 'c1', 's3', 'win', 'mid', 'arm'], ex: ['c3', 'dish', 'c1', 'mid', 'win'] },
  lhotka: { deda: ['k1', 'lavice', 't1', 'okno', 'k1'], milan: ['t2', 'chop', 'dvur', 'k3', 'chop'], pavel: ['dvur', 't1', 'okno', 'k3', 'chop'], mark: ['okno', 'k2', 't2', 'teplo'], tomas: ['dvur', 'k3', 'chop', 't1'], nela: ['k2', 'okno', 'hen', 'k2'], bara: ['hen', 'koberec', 't2', 'hen'], jonas: ['koberec', 'hen', 'koberec2', 'dvur'], ex: ['t1', 'okno', 'k3'] }
};
const NIGHT = {
  flat: { bara: ['bA', 'm1', 'mN'], jonas: ['bB', 'm2', 'bA'], nela: ['mN', 'm3', 'sof'], mark: ['bA', 'sof', 'm1', 'arm'], tomas: ['bA', 'sof', 'm1', 'arm'], deda: ['sof', 'bB', 'm1', 'arm'], milan: ['m3', 'm2', 'arm'], pavel: ['m2', 'm3', 'arm'], ex: ['mK', 'arm'] },
  lhotka: { deda: ['kl', 'k1'], milan: ['z1', 't1'], pavel: ['z2', 't2'], mark: ['kl', 'k2'], tomas: ['z3', 'k3'], nela: ['z2', 'k2'], bara: ['kl', 'z1', 'k2'], jonas: ['z1', 'z3', 'k1'], ex: ['z3', 'k3'] }
};
const JOB = { napust: 'bath', vareni: 'cook', izol: 'win', hraj: 'mid', drevo: 'chop', slep: 'hen', studna: 'dvur' };
const NOFORT = new Set(['s1', 's2', 's3', 'draw', 'sof', 'g3']);
const PRI = { bara: 1, jonas: 1, nela: 2, deda: 2.5, mark: 3, tomas: 3, milan: 4, pavel: 4, ex: 5 }; /* postel mají nejdřív děti */
const SCALE = { jonas: .82, bara: .98 }, SPEED = { deda: .72, jonas: 1.25, bara: 1.25, nela: 1.12 };
U.MIST.ven = [23.7, 31.0]; U.MIST.klub = [-2.6, 3.6]; U.MIST.deda = [-103.4, 444.6];
const KLUB = [[-2.0, 3.0, -H2, 'idle'], [-3.35, 4.25, PI, 'floor'], [-4.1, 4.3, PI, 'floor'], [-2.1, 4.35, -H2 - .4, 'idle'], [-5.0, 4.6, 2.2, 'cold'], [-1.95, 5.2, -2.4, 'cold']];

/* ================== postavy ================== */
const A = {}, V = new T3.Vector3();
function actor(id) { return A[id] || (A[id] = { id, x: 0, y: -50, z: 0, ry: 0, rx: 0, figs: {}, path: null, key: '', at: false, s: 1, step: 0, v: 0, wait: 0, gz: [0, 0, 0], pl: '', vis: false }); }
function fig(S, a, out) {
  const f = R.fig(S, a.id), k = out && People.info(f + '_v') ? f + '_v' : f; let p = a.figs[k];
  if (!p) { p = a.figs[k] = K.person({ who: k }, 'flat'); p.soft = .45; p.visible = false; p.gaze = [0, 0, 0]; if (SCALE[a.id]) p.scale.setScalar(SCALE[a.id]); W.scene.add(p); }
  if (a.p !== p) { if (a.p) { a.p.visible = false; p.kd = a.p.kd; } a.p = p; a.set = ''; } return p;
}
const setAt = (x, y, z) => { const p = { x, y, z }; if (Mapa.inHouse(p)) return y > FY - .5 && x > 3.05 ? 'flat' : 'stairs'; return Mapa.inside(p) ? 'shop' : 'out'; };
/* výška kyčlí vsedě: dětem nohy visí, dospělí je mají na zemi */
const seatY = (p, h) => p.rig ? h + .1 - (p.rig.hy * p.scale.y - .43) : .02;
const label = (S, id) => R.nm(S, id);
function spotOf(a) { if (!a.sp) { a.sp = K.spot('fam:' + a.id, '', 0, -99, 0, 0, -99, 0, { far: 2.8, when: () => a.vis }); if (!a.sp) { a.sp = W.spots[W.spots.length - 1]; } a.sp.far = 2.8; a.sp.when = () => a.vis; } return a.sp; }

/* ================== kam kdo jde v bytě a na chalupě ================== */
const night = (id, h) => { const d = R.DEF[id].d; return d === 1 ? h > 20.4 || h < 6.9 : d === 2 ? h > 22.7 || h < 7.2 : h > 22.3 || h < 6.4; };
function pick(S, a, q, pl, used, c) {
  const id = a.id, f = S.fam, h = Sim.hour(S), T = ST[pl], mum = pl === 'flat' && S.mam.at === 'flat', ok = k => T[k] && !used.has(k) && !(mum && (k === 's1' || k === 'sof')) && !(S.ins.fort && pl === 'flat' && NOFORT.has(k)) && (S.ins.fort || k !== 'f1' && k !== 'f2') && !(f.room && (k === 'bA' || k === 'bB' || k === 'mN')) && !(!f.room && (k === 'm1' || k === 'm2') && pl === 'flat' && !guestNight(S)), first = l => (l || []).find(ok), slot = Math.floor((S.t + hash(id) % 40) / 36), seat = pl === 'flat' ? ['c1', 'c2', 'c3', 's2', 's1', 's3', 'arm'] : ['t1', 't2', 'k2', 'k3', 'k1'];
  if (q.sick > 0) return first(NIGHT[pl][id]) || first(seat); if (f.ask && f.ask.id === id && f.ask.ev !== 'dedaNasel') return first(DAY[pl][id]);
  if (q.task && JOB[q.task.k] && ok(JOB[q.task.k])) return JOB[q.task.k]; if (night(id, h)) return first(NIGHT[pl][id]) || first(seat);
  if (!c.on && c.d < .12 && pl === 'flat' && S.ins.fort && R.DEF[id].d === 1) return first(['f1', 'f2', 'toys']);
  if (Math.abs(h - 8) < .5 || Math.abs(h - 13) < .5 || Math.abs(h - 19) < .5) { a.meal = 1; return first(seat); } a.meal = 0;
  if (pl === 'lhotka' && (h < 8 || h > 16.6 || S.mam.T < 5)) return first(['k1', 'k2', 'k3', 't1', 't2', 'okno', 'koberec', 'teplo'].sort((x, y) => hash(id + x) - hash(id + y)));
  if (a.slot === slot && a.want && ok(a.want)) return a.want; const L = DAY[pl][id]; a.slot = slot; for (let i = 0; i < L.length; i++) { const k = L[(slot + i) % L.length]; if (ok(k)) return a.want = k; } return a.want = first(seat);
}
const guestNight = S => ['milan', 'pavel', 'deda'].some(i => S.fam.M[i] && S.fam.M[i].loc === 'flat');
/* chodí po uzlech, pak dosedne na místo */
function walk(a, N, T, key, base, dt, sp) {
  const p = a.p, yOf = N === NET.flat ? () => FY + .015 : (x, z) => z > 416.35 || x < -32.3 || x > -23.7 ? Mapa.h(x, z) : Ye;
  const lie = LIE.test(key), sit = T[5] !== undefined && !lie, tx = T[0], tz = T[1], ty = lie ? yOf(tx, tz) + T[5] + .11 : sit ? yOf(tx, tz) + seatY(p, T[5]) : yOf(tx, tz);
  /* lehátko: stojí se u nohou, hlava směřuje do středu lůžka */ const len = (p.tall || 1.7) * p.scale.y, lx = lie ? tx + Math.sin(T[2]) * len : tx, lz = lie ? tz + Math.cos(T[2]) * len * (T[2] === PI ? 1 : 1) : tz;
  if (a.key !== key) { a.key = key; a.at = false; a.s = 0; a.path = route(N, near(N, a.x, a.z), T[4]); if (a.path.length > 1) { const n = a.path[0], m = a.path[1]; if (Math.hypot(m[0] - a.x, m[1] - a.z) < Math.hypot(m[0] - n[0], m[1] - n[1])) a.path.shift(); } if (!lie && !sit) a.path.push([tx, tz]); }
  if (a.at) { a.x = lx; a.y = ty; a.z = lz; if (lie) a.ry = T[2]; else turn(a, T[2], dt); a.rx = lie ? -H2 : 0; return a.meal && sit && base.on !== undefined ? 'eat' : T[3]; }
  if (a.path && a.path.length) {
    const [gx, gz] = a.path[0], dx = gx - a.x, dz = gz - a.z, d = Math.hypot(dx, dz); if (d < .1) { a.path.shift(); if (a.path.length) return 'walk'; a.v = 0; }
    else { /* hráči se vyhne: chvíli počká, a když se nehne, projde kolem */ const px = P.x - a.x, pz = P.z - a.z, pd = Math.hypot(px, pz); if (Math.abs(P.y - a.y) < 1.5 && pd < .75 && (px * dx + pz * dz) / (pd * d || 1) > .35 && a.wait < 1.6) { a.wait += dt; a.v = 0; turn(a, Math.atan2(px, pz), dt); return 'idle'; } if (pd > 1.1) a.wait = 0;
      a.v += (sp - a.v) * Math.min(1, dt * 5); const s = Math.min(d, a.v * dt); a.x += dx / d * s; a.z += dz / d * s; a.y += (yOf(a.x, a.z) - a.y) * Math.min(1, dt * 7); a.rx += (0 - a.rx) * Math.min(1, dt * 6); turn(a, Math.atan2(dx, dz), dt, 7); doors(a, N); return 'walk'; }
  }
  if (!lie && !sit) { turn(a, T[2], dt); if (Math.abs(wrap(T[2] - a.ry)) < .05) { a.at = true; } return T[3]; }
  if (a.s === 0) { a.x0 = a.x; a.y0 = a.y; a.z0 = a.z; a.r0 = a.ry; } a.s = Math.min(1, a.s + dt / (lie ? 1.1 : .7)); const e = ease(a.s); a.x = a.x0 + (lx - a.x0) * e; a.y = a.y0 + (ty - a.y0) * e + (lie ? Math.sin(e * PI) * .12 : 0); a.z = a.z0 + (lz - a.z0) * e; a.ry = a.r0 + wrap(T[2] - a.r0) * Math.min(1, e * 1.4); a.rx = lie ? -H2 * e : 0; if (a.s >= 1) { a.at = true; a.ry = T[2]; } return T[3];
}
const turn = (a, y, dt, k) => { a.ry = wrap(a.ry + wrap(y - a.ry) * Math.min(1, dt * (k || 5))); };
/* dveře se před nimi otevřou */
function doors(a, N) { if (N === NET.flat) { if (Math.hypot(a.x - 6.1, a.z - .47) < .95) X.liv = 1.1; if (Math.hypot(a.x - 3.05, a.z) < .9) X.fd = 1.2; } else if (Math.hypot(a.x + 27.1, a.z - 416.2) < 1.2) X.lh = 1.1; }
function snap(a, N, T, key) { a.key = ''; a.x = N.n[T[4]][0]; a.z = N.n[T[4]][1]; a.y = N === NET.flat ? FY : T[4][0] === 'o' ? Mapa.h(a.x, a.z) : Ye; a.path = null; a.key = key; a.at = true; a.s = 1; a.rx = 0; a.ry = T[2]; if (a.p) a.p.kd = undefined; }

/* ================== chůze za hráčem ================== */
let trail = [], wasCar = false, exit = null;
function trek(S) {
  if (S.car.in) { trail.length = 0; wasCar = true; return; }
  const l = trail[trail.length - 1]; if (wasCar) { wasCar = false; const v = Drive.pos ? Drive.pos(S) : { x: P.x, z: P.z, yaw: 0 }; exit = { x: v.x, z: v.z, yaw: v.yaw || 0, t: 6 }; for (const id in A) A[id].out = 1; }
  if (l && Math.hypot(l[0] - P.x, l[2] - P.z) + Math.abs(l[1] - P.y) > 6) trail.length = 0;
  if (!l || Math.hypot(l[0] - P.x, l[2] - P.z) + Math.abs(l[1] - P.y) * .5 > .32) { trail.push([P.x, P.y, P.z]); if (trail.length > 90) trail.shift(); }
}
/* bod na stopě ve vzdálenosti d za hráčem */
function behind(d) { let x = P.x, y = P.y, z = P.z; for (let i = trail.length - 1; i >= 0; i--) { const q = trail[i], l = Math.hypot(q[0] - x, q[1] - y, q[2] - z); if (l >= d) { const k = d / (l || 1); return [x + (q[0] - x) * k, y + (q[1] - y) * k, z + (q[2] - z) * k, 1]; } d -= l; x = q[0]; y = q[1]; z = q[2]; } return [x, y, z, 0]; }
function follow(S, a, i, dt, c) {
  if (a.out) { /* vystoupí ze svých dveří a auto obejdou zezadu */ a.out = 0; if (exit) { const sx = [1.25, -1.25, 1.25, -1.25][i % 4], sz = [0, .9, 1.0, 1.9][i % 4], co = Math.cos(exit.yaw), si = Math.sin(exit.yaw), w = (x, z) => [exit.x + x * co + z * si, exit.z - x * si + z * co]; [a.x, a.z] = w(sx, sz); a.y = Mapa.h(a.x, a.z); a.via = sx > 0 ? [w(1.3, 2.9), w(-1.3, 2.9)] : null; a.rx = 0; } }
  const sled = S.fam.sane && S.fam.sane.id === a.id, T = behind(sled ? 1.75 : 1.25 + i * .85), side = !sled && T[3] && setAt(T[0], T[1], T[2]) === 'out' ? (i % 2 ? .38 : -.38) : 0, bx = P.x - T[0], bz = P.z - T[2], bl = Math.hypot(bx, bz) || 1; let gx = T[0] + bz / bl * side, gz = T[2] - bx / bl * side, gy = T[1];
  if (!T[3] && trail.length < 3) { /* na začátku se postaví za hráče */ const s = i % 2 ? 1 : -1; gx = P.x; gz = P.z; gy = P.y; hledej: for (const r of [1.05 + i * .3, 1.7 + i * .3, .6]) for (const o of [.5, 1.1, 1.8, 2.5, 3.1, -.5, -1.1, -1.8]) { const y = P.yaw + s * o, x = P.x + Math.sin(y) * r, z = P.z + Math.cos(y) * r; if (!c.blocked(x, z, P.y) && !c.blocked((x + P.x) / 2, (z + P.z) / 2, P.y)) { gx = x; gz = z; break hledej; } } }
  const far = Math.hypot(gx - a.x, gz - a.z); if (far > 11 || Math.abs(gy - a.y) > 3.4 || a.y < -40) { a.x = gx; a.z = gz; a.y = gy; a.via = null; a.v = 0; }
  if (a.via && a.via.length) { const [vx, vz] = a.via[0]; if (Math.hypot(vx - a.x, vz - a.z) < .3) a.via.shift(); else { gx = vx; gz = vz; gy = Mapa.h(vx, vz); } }
  /* v bytě mezi pokoji jen dveřmi */ else if (far > 2.2 && a.y > FY - .5 && P.y > FY - .5 && a.x > 3.1 && P.x > 3.1 && Mapa.inHouse(a)) { const r = route(NET.flat, near(NET.flat, a.x, a.z), near(NET.flat, gx, gz)); let n = r[0]; if (r.length > 1 && Math.hypot(n[0] - a.x, n[1] - a.z) < .35 || r.length > 1 && Math.hypot(r[1][0] - a.x, r[1][1] - a.z) < Math.hypot(r[1][0] - n[0], r[1][1] - n[1])) n = r[1]; gx = n[0]; gz = n[1]; gy = FY; }
  const dx = gx - a.x, dz = gz - a.z, d = Math.hypot(dx, dz), goal = d < .12 ? 0 : cl(d * 2.4, .5, sled ? 5.2 : 4.4); a.v += (goal - a.v) * Math.min(1, dt * 7); const s = Math.min(d, a.v * dt); if (d > .001) { a.x += dx / d * s; a.z += dz / d * s; } a.y += (gy - a.y) * Math.min(1, dt * 9); a.rx = 0; a.key = ''; a.at = false;
  if (sled) { turn(a, Math.atan2(P.x - a.x, P.z - a.z), dt, 4); return 'sled'; }
  if (a.v > .3 && d > .1) { turn(a, Math.atan2(dx, dz), dt, 7); return 'walk'; } a.v = 0; turn(a, Math.atan2(P.x - a.x, P.z - a.z), dt, 3); return S.fam.M[a.id].warm < 55 ? 'cold' : 'idle';
}

/* ================== každý snímek ================== */
let sx = 0, sz = 0;
function hide(a) { if (a.p) a.p.visible = false; a.vis = false; if (a.sp) a.sp.y0 = a.sp.y1 = -99; if (a.bl) a.bl.visible = false; }
X.update = (S, dt, c) => {
  P = c.P; X.seated.length = 0; if (S.car.in && S.mam && S.mam.at === 'car' && Mama3D.ms) X.seated.push(Mama3D.ms); X.liv = Math.max(0, X.liv - dt); X.fd = Math.max(0, X.fd - dt); X.lh = Math.max(0, X.lh - dt); if (!R.on(S) || !window.People || !People.ready) { for (const id in A) hide(A[id]); house(S, c, false); if (!R.on(S)) riders(S, c, dt); return; }
  dt = Math.min(dt, .1); const f = S.fam, L = R.ids(S), used = new Set(), D = Math.hypot(P.x + 28, P.z - 413), flat = Math.abs(P.y - FY) < 3.6 && Math.hypot(P.x - 7, P.z) < 14; trek(S);
  /* objetí trvá pár vteřin */ if (f.hug) { f.hug.t -= dt; if (f.hug.t <= 0) f.hug = null; }
  let wi = 0, ki = 0, ui = 0; L.sort((x, y) => (PRI[x] || 3) - (PRI[y] || 3)); for (const id of L) {
    const q = f.M[id], a = actor(id); let pl = q.loc, see = false, out = true; if (pl === 'flat') { see = flat; out = false; } else if (pl === 'lhotka') { see = D < 75; out = false; } else if (pl === 'with') see = true; else if (pl === 'klub') see = P.y < 3 && Math.hypot(P.x + 3, P.z - 4) < 16; else if (pl === 'ven') see = Math.hypot(P.x - (id === 'deda' ? U.MIST.deda : U.MIST.ven)[0], P.z - (id === 'deda' ? U.MIST.deda : U.MIST.ven)[1]) < 80; else if (pl === 'ukol') see = q.to === 'domu' ? a.vis : q.to === 'tanker' ? Math.hypot(P.x + 5, P.z - 20) < 70 && c.d > .05 : q.to === 'shop' ? Math.hypot(P.x - 12, P.z - 31) < 70 && !c.on : false;
    if (pl === 'with' && Zavej.out.has(id)) { hide(a); a.pl = pl; continue; } if (S.car.in && pl === 'with') { hide(a); a.pl = pl; seatSpot(S, a, id); continue; }
    /* odchod za prací: dojde ke dveřím a zmizí za nimi */ if (pl === 'ukol' && a.pl === 'flat' && a.vis && flat) { a.pl = 'odchod'; a.key = ''; } if (a.pl === 'odchod' && pl === 'ukol') { if (flat && a.vis && a.x > 3.45) { fig(S, a, true); a.key = a.key === 'ven' ? 'ven' : ''; const k = walk(a, NET.flat, [3.4, -.05, -H2, 'idle', 'h1'], 'ven', c, dt, 1.25); if (Math.hypot(a.x - 3.4, a.z + .05) < .25) { X.fd = 1.2; hide(a); a.pl = pl; continue; } show(S, a, k, dt, c, q); continue; } a.pl = pl; }
    if (!see) { hide(a); a.pl = pl; continue; }
    const N = NET[pl], was = a.vis && a.pl !== pl, first = !a.vis; let kind = 'idle'; if (pl === 'flat' && a.pl === 'ukol' && first && a.pl !== '') { /* návrat domů: vejde dveřmi */ a.x = 3.45; a.z = -.05; a.y = FY; a.rx = 0; a.key = ''; a.at = false; X.fd = 1.4; a.pl = pl; a.vis = true; }
    if (pl === 'lhotka') out = a.z > 416.15 || a.x > -23.75 || a.x < -32.25; const p = fig(S, a, out);
    if (f.hug && f.hug.id === id) { const y = P.yaw, r = .25, w = .2; a.x = P.x - Math.sin(y) * r + Math.cos(y) * w; a.z = P.z - Math.cos(y) * r - Math.sin(y) * w; a.y = P.y; a.ry = wrap(y); a.rx = 0; a.key = ''; a.at = false; kind = 'hug'; a.pl = pl; }
    else if (pl === 'flat' || pl === 'lhotka') {
      const key = pick(S, a, q, pl, used, c), T = ST[pl][key], ask = f.ask && f.ask.id === id && !(U.EV[f.ask.ev] || {}).find && (pl === 'flat' ? P.y > FY - .5 && P.x > 3.1 && Mapa.inHouse(P) : S.store === 'mam'); if (key) used.add(key);
      if (first || was && (Math.hypot(a.x - N.n[near(N, a.x, a.z)][0], a.z - N.n[near(N, a.x, a.z)][1]) > 3 || Math.abs(a.y - (pl === 'flat' ? FY : a.y)) > 1)) { if (T) snap(a, N, T, key); a.vis = true; }
      a.pl = pl; const talk = c.menu === 'fam:' + id, fl = a.at && T && T[3] === 'floor', up = a.at && a.rx === 0 && T && T[5] === undefined && !fl;
      if (ask && !(talk && a.at)) { const d = Math.hypot(P.x - a.x, P.z - a.z); if (d < 1.35) { a.key = ''; a.at = false; a.v = 0; turn(a, Math.atan2(P.x - a.x, P.z - a.z), dt); kind = talk ? 'talk' : 'idle'; a.rx = 0; a.y += ((pl === 'flat' ? FY + .015 : Ye) - a.y) * Math.min(1, dt * 7); } else { const e = near(N, P.x, P.z), go = [P.x + (a.x - P.x) / d * 1.1, P.z + (a.z - P.z) / d * 1.1, 0, 'idle', e]; if (d < 2.6 && a.path && a.path.length < 2) { a.path = [[go[0], go[1]]]; } kind = walk(a, N, go, 'k:' + e, c, dt, 1.55); if (a.at) { a.key = ''; a.at = false; } } }
      else if (talk && fl) { turn(a, Math.atan2(P.x - a.x, P.z - a.z), dt, 3.5); kind = 'floortalk'; }
      else if (talk && (up || !a.at && a.s === 0 || a.key === '')) { /* stojící se otočí a poslouchá */ turn(a, Math.atan2(P.x - a.x, P.z - a.z), dt); a.v = 0; kind = 'talk'; }
      else if (T) kind = walk(a, N, T, key, c, dt, SPEED[id] || 1.1); if (talk && a.at) kind = kind === 'floor' ? 'floortalk' : /^(sit|read|eat)$/.test(kind) ? 'sittalk' : LIE.test(a.key) ? kind : 'talk';
      if (a.at && !talk) { if (kind === 'sit' && !a.meal && (id === 'nela' && S.phone && c.on || id === 'mark' && hash(id + a.key) % 2 && c.d + (c.on ? 1 : 0) > .3)) kind = 'read'; if (kind === 'idle') kind = q.mad > S.t || q.rel < 26 ? 'cross' : q.warm < 52 ? 'cold' : 'idle'; if (kind === 'sleep' && q.sick > 0) kind = 'ill'; }
    }
    else if (pl === 'with') { if (first && a.pl !== 'with') { a.y = -50; } a.pl = pl; kind = follow(S, a, wi++, dt, c); if (c.menu === 'fam:' + id && kind !== 'walk' && kind !== 'sled') kind = 'talk'; }
    else {
      a.rx = 0; a.key = ''; let T; if (pl === 'klub') { T = KLUB[ki++ % KLUB.length]; T = [T[0], 0, T[1], T[2], T[3]]; } else if (pl === 'ven') { const m = id === 'deda' ? U.MIST.deda : U.MIST.ven; T = id === 'deda' ? [m[0], Mapa.h(m[0], m[1]) + seatY(p, .46), m[1], -2.6, 'sit'] : [m[0], Mapa.h(m[0], m[1]), m[1], q.w0 || !q.esc ? -1.9 : PI, 'cold']; } else if (q.to === 'tanker') { const n = Math.min(11, Math.ceil(S.tankQ || 0)) + ui++; T = [-10.6 + n * .9 + .4, Mapa.h(-10.6 + n * .9, 20.9), 20.9, -H2, 'cold']; } else if (q.to === 'shop') { const n = Math.min(14, Math.ceil(S.queue || 0)) + ui++; T = [18 - n * .95, Mapa.h(18 - n * .95, 31.5), 31.5, H2, 'cold']; }
      if (T && (pl === 'ukol' || pl === 'ven')) for (let n = 0; n < 4 && Drive.hit(T[0], T[2], T[1] + .3, .45); n++) T[2] += .9;
      if (T) { const talk = c.menu === 'fam:' + id, sit = T[4] === 'sit' || T[4] === 'floor'; a.x = T[0]; a.y = T[1]; a.z = T[2]; if (first) a.ry = T[3]; turn(a, talk && !sit ? Math.atan2(P.x - a.x, P.z - a.z) : T[3], dt); kind = talk ? sit ? T[4] === 'sit' ? 'sittalk' : 'floortalk' : 'talk' : T[4]; }
      else { /* domů jde sám nebo sama: rovnou ke vchodu, z dohledu zmizí */ const gx = .2 - a.x, gz = 7.4 - a.z, d = Math.hypot(gx, gz); if (d < 1 || Math.hypot(P.x - a.x, P.z - a.z) > 55 || S.car.in) { hide(a); a.pl = 'pryč'; continue; } a.v = 1.7; a.x += gx / d * a.v * dt; a.z += gz / d * a.v * dt; a.y = Mapa.h(a.x, a.z); turn(a, Math.atan2(gx, gz), dt); kind = 'walk'; } a.pl = pl;
    }
    show(S, a, kind, dt, c, q);
  }
  for (const id in A) if (!f.M[id]) hide(A[id]); dan(S, c, dt); sled(S, dt); house(S, c, flat); riders(S, c, dt); sx = P.x; sz = P.z;
};
/* postaví postavu na místo, vybere světlo, výraz, pohled a rozhýbe ji */
function show(S, a, kind, dt, c, q) {
  const p = a.p, id = a.id; p.visible = a.vis = true; p.position.set(a.x, a.y, a.z); p.rotation.order = 'YXZ'; p.rotation.set(a.rx, a.ry, 0); const set = setAt(a.x, a.y + .4, a.z); if (a.set !== set && p.mesh) { a.set = set; People.dress(p, set, set !== 'out'); }
  const talk = c.menu === 'fam:' + id, dx = P.x - a.x, dz = P.z - a.z, d = Math.hypot(dx, dz), sleep = kind === 'sleep' && !talk; if (p.face) { p.face.shut = sleep || kind === 'ill' && !talk ? 1 : 0; if (!talk) p.face.mood = sleep ? 0 : q.sick > 0 ? -.35 : q.mad > S.t ? -.6 : q.rel < 28 ? -.35 : q.mind > 62 && q.rel > 55 ? .5 : q.mind < 35 ? -.3 : .08; }
  /* očima sleduje hráče, když je blízko; naštvaní se dívají jinam */ const rel = wrap(Math.atan2(dx, dz) - a.ry), look = !sleep && a.rx === 0 && d < (talk ? 5 : 2.7) && Math.abs(rel) < (talk ? 2.7 : 1.5) && (talk || q.mad <= S.t && (c.time * .23 + hash(id) % 7) % 1 < .62), hy = a.y + (p.rig ? p.rig.hy * p.scale.y * 1.72 : 1.5) - (/sit|read|eat/.test(kind) ? .43 : /floor|sled/.test(kind) ? p.rig ? p.rig.hy * p.scale.y - .1 : .8 : 0), G = a.gz; G[2] += ((look ? 1 : 0) - G[2]) * Math.min(1, dt * 4); if (look) { G[0] += (cl(rel, -1.2, 1.2) - G[0]) * Math.min(1, dt * 7); G[1] += (cl(-Math.atan2(P.y + 1.62 - hy, d), -.6, .5) - G[1]) * Math.min(1, dt * 7); } if (kind === 'hug') G[2] = 0; p.gaze[0] = G[0]; p.gaze[1] = G[1]; p.gaze[2] = G[2];
  if (kind === 'walk') { a.step += a.v * 4.3 * dt * (p.rig ? .95 / (p.rig.hy * p.scale.y) : 1); p.step = a.step; } else p.step = undefined; tool(a, p, kind); c.act(p, kind, a.v); blanket(a, p, kind);
  const s = spotOf(a), y = a.y, w = a.rx ? .5 : .3, low = /sit|read|eat/.test(kind), fl = /floor|sled/.test(kind), t = (p.tall || 1.7) * p.scale.y; s.label = label(S, id); if (a.rx) { const e = .5; const mx = a.x - Math.sin(a.ry) * t * e, mz = a.z - Math.cos(a.ry) * t * e; s.x0 = mx - w * (.6 + .9 * Math.abs(Math.sin(a.ry))); s.x1 = mx + w * (.6 + .9 * Math.abs(Math.sin(a.ry))); s.z0 = mz - w * (.6 + .9 * Math.abs(Math.cos(a.ry))); s.z1 = mz + w * (.6 + .9 * Math.abs(Math.cos(a.ry))); s.y0 = y - .1; s.y1 = y + .3; } else { s.x0 = a.x - w; s.x1 = a.x + w; s.z0 = a.z - w; s.z1 = a.z + w; const sy = low ? a.y + (p.rig ? p.rig.hy * p.scale.y - .43 : .5) : y; s.y0 = low ? sy - .15 : y + (fl ? 0 : t * .3); s.y1 = low ? sy + t * .52 : y + (fl ? t * .56 : t); }
}
/* věci do ruky: telefon, knížka, sekera */
function tool(a, p, kind) {
  if (!p.rig) return; const want = kind === 'read' ? a.id === 'nela' ? 'tel' : 'kniha' : kind === 'chop' ? 'sek' : ''; if (a.tw === want && a.tp === p) return; if (a.tm) a.tm.visible = false; a.tw = want; a.tp = p; a.tm = null; if (!want) return; p.tools = p.tools || {}; let m = p.tools[want];
  if (!m) { const B = p.rig.bones, I = p.rig.idx, s = -p.rig.left; m = p.tools[want] = new T3.Group(); if (want === 'sek') { const x = Items.make('axe2', 'out'); m.add(x); x.position.set(s * .08, -.03, .16); x.rotation.set(0, 0, 0); } else if (want === 'tel') { m.add(K.mesh(K.merge([[K.BX, '#15171a', 0, 0, 0, 0, 0, 0, .072, .01, .15]]), 'flat')); const g = K.glow('#7fa8d8', new T3.PlaneGeometry(.064, .138), 0, .0056, 0); g.rotation.x = -H2; m.add(g); m.position.set(s * .1, -.045, .02); m.rotation.set(0, 0, s * .1); } else { m.add(K.mesh(K.merge([[K.BX, '#7a2f2a', -.075, 0, 0, 0, 0, .12, .15, .012, .21], [K.BX, '#7a2f2a', .075, 0, 0, 0, 0, -.12, .15, .012, .21], [K.BX, '#efe8d4', -.072, .012, 0, 0, 0, .12, .14, .014, .2], [K.BX, '#efe8d4', .072, .012, 0, 0, 0, -.12, .14, .014, .2]]), 'flat')); m.position.set(s * .12, -.05, .08); } B[I.HandR].add(m); }
  m.visible = true; a.tm = m;
}
/* deka přes spáče */
const DEKY = ['#7a3b3f', '#3f5f7a', '#5c6b3f', '#8a6a3a', '#5a4a72', '#3f6b66', '#7a5a4a', '#465066', '#80604f'];
function blanket(a, p, kind) {
  const lie = a.rx < -1.2 && (kind === 'sleep' || kind === 'ill'); if (!lie) { if (a.bl) a.bl.visible = false; return; } if (!a.bl) { a.bl = K.mesh(deka(DEKY[hash(a.id) % DEKY.length]), 'flat'); W.scene.add(a.bl); a.blS = 'flat'; }
  if (a.blS !== a.set) { a.blS = a.set; a.bl.material = K.mesh(a.bl.geometry, a.set).material; } const k = p.scale.y * (p.tall || 1.7) / 1.7, t = (p.tall || 1.7) * p.scale.y, L = t * .8 + .2, e = L / 2 - .2; a.bl.visible = true; a.bl.position.set(a.x - Math.sin(a.ry) * e, a.y - .105, a.z - Math.cos(a.ry) * e); a.bl.rotation.y = a.ry; a.bl.scale.set(.78 + .22 * k, k, L);
}
/* peřina kopíruje tělo: špičky nohou, kolena, břicho a hrudník; nahoře je přeložené prostěradlo */
function deka(c0) {
  const NU = 26, NV = 44, H = [[0, .12], [.055, .3], [.11, .27], [.2, .19], [.36, .19], [.5, .225], [.7, .25], [.86, .26], [1, .24]], hv = v => { for (let i = 1; i < H.length; i++) if (v <= H[i][0]) { const a = H[i - 1], b = H[i], k = ease((v - a[0]) / (b[0] - a[0])); return a[1] + (b[1] - a[1]) * k; } return H[H.length - 1][1]; }, ss = (a, b, x) => { const k = cl((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, pos = [], col = [], idx = [], A1 = K.lin(c0), B1 = K.lin('#e9e4d6'), s0 = c0.charCodeAt(2) + c0.charCodeAt(4);
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
    const v = j / NV, u = i / NU * 2 - 1, au = Math.abs(u), body = 1 - ss(.56, .98, au), fold = v > .9 ? 1 : 0, side = 1 - ss(.94, 1, au), end = ss(0, .03, v) * (1 - ss(.985, 1, v)), quilt = Math.min(Math.abs(((u * 2.6 + v * 4.2) % 1 + 1) % 1 - .5), Math.abs(((u * 2.6 - v * 4.2) % 1 + 1) % 1 - .5));
    const w = Math.sin(v * 13 + u * 3 + s0) * .009 * (1 - body * .4) + Math.sin(u * 9 - v * 7 + s0) * .007, y = (.045 + hv(v) * body + w + (fold ? .02 : Math.min(quilt, .12) * .13)) * side * end + .006;
    pos.push(u * .4 * (1 + Math.sin(v * 8 + s0 + (u > 0 ? 2 : 0)) * .045), y, .5 - v); const st = !fold && Math.abs(((v * 7.5) % 1) - .5) > .42 || !fold && Math.abs((((u + 1) * 2.6) % 1) - .5) > .4 ? 1.35 : 1, c = fold ? B1 : A1, sh = .82 + .18 * side * Math.min(1, body + .55); col.push(c.r * st * sh, c.g * st * sh, c.b * st * sh);
  }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/* Dan u večerky */
let danP = null; function dan(S, c, dt) { const n = S.fam.M.nela, on = n && n.loc === 'ven' && (n.w0 || !n.esc) && A.nela && A.nela.vis; if (!on) { if (danP) danP.visible = false; return; } if (!danP) { danP = K.person({ who: 'p10' }, 'out'); danP.soft = .4; W.scene.add(danP); } const m = U.MIST.ven; danP.visible = true; danP.position.set(m[0] - .86, Mapa.h(m[0] - .86, m[1] - .3), m[1] - .3); const t = c.menu === 'fam:nela'; danP.rotation.y += wrap((t ? Math.atan2(P.x - danP.position.x, P.z - danP.position.z) : 1.2) - danP.rotation.y) * Math.min(1, dt * 4); if (danP.face) danP.face.mood = .2; c.act(danP, t ? 'idle' : (c.time * .11 | 0) % 2 ? 'talk' : 'cold'); }
/* sáňky s dítětem za hráčem a provázek k ruce */
let sm = null, rope = null; function sled(S, dt) {
  const g = S.fam.sane, a = g && A[g.id], on = a && a.vis && a.pl === 'with' && !S.car.in; if (!sm) { if (!on) return; const Q = [], c = '#a8713c'; for (const s of [-1, 1]) Q.push([K.BX, c, s * .17, .05, 0, 0, 0, 0, .035, .05, .95], [K.BX, c, s * .17, .13, .52, -.9, 0, 0, .035, .05, .26], [K.BX, '#8d9396', s * .17, .02, 0, 0, 0, 0, .03, .012, .95], [K.BX, c, s * .17, .14, -.3, 0, 0, 0, .03, .16, .04], [K.BX, c, s * .17, .14, .25, 0, 0, 0, .03, .16, .04]); for (let k = 0; k < 4; k++) Q.push([K.BX, '#c98f52', -.15 + k * .1, .235, -.03, 0, 0, 0, .08, .02, .86]); sm = K.mesh(K.merge(Q), 'out'); rope = K.mesh(K.merge([[K.CY, '#d9d0b8', 0, .5, 0, 0, 0, 0, .012, 1, .012]]), 'out'); W.scene.add(sm, rope); }
  sm.visible = rope.visible = !!on; if (!on) return; const mv = Math.hypot(P.x - sx, P.z - sz); if (mv < 1.5 && mv > .0005) R.sled(S, mv); sm.position.set(a.x, Mapa.h(a.x, a.z) + .01, a.z); sm.rotation.y = a.ry; a.p.position.y = sm.position.y + .25; a.y = sm.position.y; const f0 = V.set(0, .2, .62).applyAxisAngle(new T3.Vector3(0, 1, 0), a.ry).add(sm.position).clone(), h = new T3.Vector3(P.x + Math.cos(P.yaw) * .22, P.y + .78, P.z - Math.sin(P.yaw) * .22), d = h.clone().sub(f0); rope.position.copy(f0); rope.scale.set(1, d.length(), 1); rope.quaternion.setFromUnitVectors(new T3.Vector3(0, 1, 0), d.normalize());
}
/* ---------- v autě ---------- */
const seatOf = (S, i) => { const m = S.mam && S.mam.at === 'car' ? 1 : 0; return ['p1', 'r2', 'r1', 'r3'][i + m] || 'r3'; };
const crew = S => R.ids(S, 'with').sort((a, b) => (R.DEF[a].d ? 1 : 0) - (R.DEF[b].d ? 1 : 0));
function seatSpot(S, a, id) { const s = spotOf(a), i = crew(S).indexOf(id), w = Posadka.where && Posadka.where(seatOf(S, i), V); if (!w) return; s.label = label(S, id); a.vis = true; X.seated.push(s); s.x0 = w.x - .26; s.x1 = w.x + .26; s.z0 = w.z - .26; s.z1 = w.z + .26; s.y0 = w.y - .15; s.y1 = w.y + .5; }
function riders(S, c, dt) {
  if (!window.Posadka || !Posadka.pass) return; const L = []; if (S.car.in) { if (S.mam && S.mam.at === 'car') L.push({ key: 'mama', who: 'mamina_v', seat: 'p1', talk: c.menu === 'mam:mama', mood: S.mam.mood > 55 ? .4 : S.mam.mood < 30 ? -.4 : .05 }); if (R.on(S)) crew(S).forEach((id, i) => { if (Zavej.out.has(id)) return; const q = S.fam.M[id], f = R.fig(S, id); L.push({ key: id, who: People.info(f + '_v') ? f + '_v' : f, seat: seatOf(S, i), k: SCALE[id], talk: c.menu === 'fam:' + id, mood: q.mad > S.t ? -.6 : q.rel > 55 ? .35 : q.rel < 28 ? -.35 : .05 }); }); Vlak3D.riders(S, L, c); } Posadka.pass(L, dt, c.time);
}

/* ================== domácnost: boty, hračky, matrace, zásoby, lístky ================== */
const HB = {};
function paper(w, h, draw, x, y, z, ry, set) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = 4; const m = new T3.Mesh(new T3.PlaneGeometry(.21 * w / 256, .21 * h / 256), K.patch(new T3.MeshStandardMaterial({ map: t, roughness: .9 }), set || 'flat')); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; m.cv = c; m.tx = t; m.dr = draw; W.scene.add(m); return m; }
const pas = (g, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; }, line = (g, a) => { g.beginPath(); a.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };
const obr1 = g => { g.fillStyle = '#fbf7ea'; g.fillRect(0, 0, 256, 192); pas(g, '#3a7ac0', 9); for (let i = 0; i < 9; i++) line(g, [[8 + i * 28, 14 + (i % 3) * 5], [26 + i * 28, 20 + (i % 2) * 7]]); g.fillStyle = '#f2b632'; g.beginPath(); g.arc(212, 42, 21, 0, 7); g.fill(); pas(g, '#f2b632', 5); for (let i = 0; i < 9; i++) line(g, [[212 + Math.cos(i * .7) * 26, 42 + Math.sin(i * .7) * 26], [212 + Math.cos(i * .7) * 39, 42 + Math.sin(i * .7) * 39]]); pas(g, '#b0392e', 6); g.strokeRect(24, 84, 72, 76); line(g, [[16, 86], [60, 44], [104, 86]]); g.strokeRect(50, 122, 20, 38); g.strokeRect(34, 98, 16, 14); pas(g, '#4a9a4a', 7); line(g, [[0, 170], [256, 166]]); for (const [x, h, col] of [[132, 58, '#8a4fa0'], [160, 52, '#2f6fae'], [186, 36, '#c4501a'], [206, 28, '#3f8a4a']]) { pas(g, col, 5); g.beginPath(); g.arc(x, 164 - h, 9, 0, 7); g.stroke(); line(g, [[x, 173 - h], [x, 152]]); line(g, [[x, 152], [x - 8, 168]]); line(g, [[x, 152], [x + 8, 168]]); line(g, [[x - 13, 160 - h / 2 - 8], [x + 13, 158 - h / 2 - 8]]); } };
const obr2 = g => { g.fillStyle = '#f7f3e4'; g.fillRect(0, 0, 256, 192); g.fillStyle = '#4f9a54'; g.beginPath(); g.ellipse(122, 108, 62, 38, -.1, 0, 7); g.fill(); g.beginPath(); g.moveTo(66, 100); g.lineTo(10, 146); g.lineTo(78, 132); g.fill(); g.beginPath(); g.ellipse(190, 62, 30, 20, .1, 0, 7); g.fill(); g.beginPath(); g.moveTo(160, 100); g.lineTo(172, 60); g.lineTo(196, 78); g.lineTo(180, 120); g.fill(); for (const x of [98, 142]) g.fillRect(x, 132, 15, 36); g.fillStyle = '#e8923a'; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(62 + i * 20, 88 - i * 5); g.lineTo(74 + i * 20, 60 - i * 5); g.lineTo(84 + i * 20, 84 - i * 5); g.fill(); } g.fillStyle = '#1c1c1c'; g.beginPath(); g.arc(196, 56, 4, 0, 7); g.fill(); g.font = 'bold 30px "Comic Sans MS", "Segoe Print", cursive'; g.fillStyle = '#b0392e'; g.fillText('REX', 20, 40); };
const planek = g => { g.fillStyle = '#fffbe8'; g.fillRect(0, 0, 256, 340); g.fillStyle = '#b5281f'; g.font = '700 24px Asap, sans-serif'; const en = Lang.cur === 'en'; g.fillText(en ? 'FAMILY PLAN' : 'RODINNÝ PLÁN', 22, 40); g.fillStyle = '#26406a'; g.font = '19px "Segoe Print", "Comic Sans MS", cursive'; (en ? ['1. Meet by the shop', '2. Aunt Jana in Brno', '    knows about us', '3. Water 3 l a day', '    each', '4. Torches in the hall', '5. Nobody goes out', '    without a note'] : ['1. Sraz u večerky', '2. Teta Jana v Brně', '    o nás ví', '3. Voda 3 l na den', '    a člověka', '4. Baterky v předsíni', '5. Nikdo nejde ven', '    bez lístku']).forEach((t, i) => g.fillText(t, 18, 78 + i * 31)); };
const listky = g => { g.fillStyle = '#e9e3cf'; g.fillRect(0, 0, 256, 340); const N = [['#ffe98a', 14, 14], ['#bfe3f2', 132, 26], ['#ffc7b8', 24, 128], ['#d9f0b8', 136, 146], ['#ffe98a', 20, 236]]; for (const [c, x, y] of N) { g.fillStyle = c; g.fillRect(x, y, 104, 92); g.strokeStyle = 'rgba(40,60,110,.75)'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); for (let k = 0; k < 8; k++) g.lineTo(x + 12 + k * 10, y + 28 + i * 20 + Math.sin(k * 2.1 + i + x) * 4); g.stroke(); } } };
X.build = kit => {
  K = X.kit = kit; W = kit.W; FY = kit.FY; Ye = .06; const { BX, CY, SP, CN, mesh, merge } = kit, add = (P2, set) => { const m = mesh(merge(P2), set || 'flat'); m.visible = false; W.scene.add(m); return m; }, RB = Items.rbox;
  /* boty v předsíni: každý má svoje, a když je někdo venku, jeho boty chybějí */
  HB.boty = {}; const B = { mark: ['#5a3a2c', .245], tomas: ['#2c2f33', .29], nela: ['#1d1d22', .245], bara: ['#a8486a', .21], jonas: ['#2f6a9a', .18], ex: ['#6a5a48', .27], deda: ['#4a3b2c', .27], milan: ['#3a3f44', .29], pavel: ['#5a4a30', .29] }; Object.keys(B).forEach((id, i) => { const [c, l] = B[id], z = i < 3 ? .5 + i * .24 : -.62 - (i - 3) * .0, x = i < 3 ? 3.33 : 3.42 + (i - 3) * .19, r = i < 3 ? H2 : PI, P2 = []; for (const s of [-1, 1]) { const ox = r === PI ? s * .045 : 0, oz = r === PI ? 0 : s * .052; P2.push([RB(l * .4, .085, l, .03), c, x + ox, FY + .055, (r === PI ? -.72 : z) + oz, 0, r, 0], [RB(l * .38, .15, l * .46, .035), c, x + ox - (r === PI ? 0 : Math.sin(r) * l * .24), FY + .15, (r === PI ? -.72 : z) + oz - (r === PI ? -l * .24 : 0), 0, r, 0], [BX, '#1a1816', x + ox, FY + .012, (r === PI ? -.72 : z) + oz, 0, r, 0, l * .4, .022, l * .98]); } HB.boty[id] = add(P2); });
  /* hračky na zemi v obýváku */
  { const P2 = [], C = ['#c4392e', '#2f6fae', '#e0a52e', '#3f8a4a']; for (let i = 0; i < 9; i++) P2.push([RB(.06, .06, .06, .006), C[i % 4], 8.45 + Math.sin(i * 2.4) * .27, FY + .032 + (i > 6 ? .06 : 0), 3.78 + Math.cos(i * 1.7) * .22, 0, i * .7, 0]); P2.push([RB(.09, .05, .19, .02), '#c4392e', 7.95, FY + .045, 4.05, 0, .8, 0], [RB(.08, .045, .09, .018), '#20262c', 7.94, FY + .085, 4.04, 0, .8, 0]); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P2.push([CY, '#15171a', 7.95 + a * .034 * Math.cos(.8) + b * .06 * Math.sin(.8), FY + .02, 4.05 - a * .034 * Math.sin(.8) + b * .06 * Math.cos(.8), 0, .8, H2, .036, .016, .036]); HB.hry = add(P2); }
  /* plyšový Rex */ HB.rex = add([[SP, '#4f9a54', 0, .13, 0, .2, 0, 0, .17, .19, .22], [SP, '#8fc48a', 0, .115, .045, .2, 0, 0, .12, .15, .17], [SP, '#4f9a54', 0, .27, .09, 0, 0, 0, .14, .12, .17], [SP, '#4f9a54', 0, .25, .17, 0, 0, 0, .1, .07, .1], [CO(kit), '#4f9a54', 0, .06, -.16, -1.75, 0, 0, .11, .24, .1], ...[-1, 1].flatMap(s => [[SP, '#458a4a', s * .07, .035, .06, 0, 0, 0, .07, .07, .13], [SP, '#458a4a', s * .085, .17, .09, .6, 0, 0, .035, .035, .08], [SP, '#101010', s * .045, .3, .145, 0, 0, 0, .018, .02, .014]]), ...[0, 1, 2, 3, 4].map(i => [CO(kit), '#e8923a', 0, .335 - i * .062 - (i > 2 ? .02 : 0), .05 - i * .055, -.5 - i * .2, 0, 0, .03, .055, .03])]); HB.rex.position.set(8.3, FY + .01, 3.05); HB.rex.rotation.y = 2.4;
  /* pastelky a papíry na stolku */ HB.papir = add([[BX, '#fbf7ea', 9.95, FY + .512, 3.32, 0, .3, 0, .21, .003, .297], [BX, '#f3eee0', 10.28, FY + .511, 3.18, 0, -.5, 0, .297, .002, .21], ...['#c4392e', '#2f6fae', '#e0a52e', '#3f8a4a', '#8a4fa0'].map((c, i) => [CY, c, 10.02 + i * .05, FY + .518, 3.42 + Math.sin(i * 3) * .03, H2, 0, .4 + i * .5, .008, .17, .008])]);
  /* matrace: hlava, délka, barva */
  const mat = (x, z, ry, l, c) => { const co = Math.cos(ry), si = Math.sin(ry), o = (a, b) => [x + a * co + b * si, z - a * si + b * co], m = o(0, l / 2 - .06), p = o(0, .1); return add([[RB(.8, .13, l, .045), '#d9d3c2', m[0], FY + .068, m[1], 0, ry, 0], [RB(.82, .022, l * .99, .01), c, m[0], FY + .135, m[1], 0, ry, 0], [RB(.52, .1, .3, .045), '#efe9da', p[0], FY + .185, p[1], .1, ry, 0]]); };
  const M = ST.flat; HB.mN = mat(M.mN[0] - .06, M.mN[1], H2, 1.68, '#6a5a86'); HB.m1 = mat(M.m1[0] - .06, M.m1[1], H2, 1.86, '#7a5a4a'); HB.m2 = mat(M.m2[0] - .06, M.m2[1], H2, 1.86, '#4a627a'); HB.m3 = mat(M.m3[0] - .06, M.m3[1], H2, 1.86, '#5f6b45'); HB.mK = mat(M.mK[0] - .06, M.mK[1], H2, 1.86, '#6f5a4c');
  /* rodinné zásoby v kuchyni: bedny, kanystry a láhve, ubývají podle toho, kolik toho je */
  const bed = (x, z, w, d, h) => { const P2 = []; for (let i = 0; i < 3; i++) { const y = FY + .05 + i * (h - .04) / 2.6; for (const s of [-1, 1]) P2.push([BX, i % 2 ? '#b98a58' : '#a97c4c', x + s * w / 2, y, z, 0, 0, 0, .014, .085, d], [BX, i % 2 ? '#a97c4c' : '#b98a58', x, y, z + s * d / 2, 0, 0, 0, w, .085, .014]); } for (const a of [-1, 1]) for (const b of [-1, 1]) P2.push([BX, '#8f683e', x + a * (w / 2 - .018), FY + h / 2, z + b * (d / 2 - .018), 0, 0, 0, .024, h, .024]); P2.push([BX, '#8f683e', x, FY + .012, z, 0, 0, 0, w, .02, d]); return P2; };
  HB.bedny = add([...bed(6.36, -2.55, .44, .62, .3), ...bed(6.36, -1.8, .44, .5, .26)]); HB.lah = []; for (let i = 0; i < 12; i++) { const b = Models.make('bottle', 'flat'); b.position.set(6.24 + (i % 3) * .115, FY + .03, -2.78 + (i / 3 | 0) * .155); b.scale.setScalar(.82); b.visible = false; W.scene.add(b); HB.lah.push(b); }
  HB.kan = add([[RB(.17, .33, .25, .035), '#e3e9ea', 6.3, FY + .17, -3.12, 0, .12, 0], [CY, '#2f6fae', 6.3, FY + .355, -3.05, 0, 0, 0, .055, .04, .055], [RB(.03, .03, .13, .012), '#d3dadc', 6.3, FY + .36, -3.16, 0, .12, 0]]);
  HB.jid = []; const J = ['cans', 'jars', 'cans', 'pasta', 'bread', 'cans', 'jars', 'rice', 'cans', 'jars']; J.forEach((k, i) => { let b; try { b = Items.make(k, 'flat'); } catch (e) { return; } b.position.set(6.25 + (i % 2) * .17, FY + .03 + (i > 7 ? .12 : 0), -1.98 + (i / 2 | 0) % 4 * .12); b.rotation.y = i * 1.3; b.visible = false; W.scene.add(b); HB.jid.push(b); });
  kit.spot('fam:zasoba', 'Rodinné zásoby', 6.1, FY, -3.3, 6.62, FY + .6, -1.5); W.spots[W.spots.length - 1].when = S => R.on(S) && (R.ids(S, 'flat').length > 0 || S.fam.voda > 0);
  /* lednice: lístky, plán a kresby */
  const fz = -5.085; HB.plan = paper(256, 340, listky, 11.62, FY + 1.5, fz, 0); HB.o1 = paper(256, 192, obr1, 11.42, FY + 1.28, fz + .001, 0); HB.o2 = paper(256, 192, obr2, 11.63, FY + 1.19, fz + .002, 0); HB.o1.rotation.z = .05; HB.o2.rotation.z = -.07; HB.o1.scale.setScalar(.8); HB.o2.scale.setScalar(.8); HB.plan.scale.setScalar(.95);
  kit.spot('fam:plan', 'Lístky na lednici', 11.3, FY + 1.08, -5.14, 11.88, FY + 1.72, -5.03); W.spots[W.spots.length - 1].when = S => R.on(S) && R.ids(S, 'flat').length > 0;
  /* lístek od Nely */ HB.list = paper(256, 180, g => { g.fillStyle = '#fffbe8'; g.fillRect(0, 0, 256, 180); g.fillStyle = '#5a2a6a'; g.font = '21px "Segoe Print", "Comic Sans MS", cursive'; (Lang.cur === 'en' ? ['don\'t look for me.', 'I\'ll be back', 'when you listen.', 'N.'] : ['nehledej me.', 'vrátím se,', 'až mě budeš', 'poslouchat. N.']).forEach((t, i) => g.fillText(t, 20, 42 + i * 36)); }, 4.2, FY + .6, 4.5, 0); HB.list.rotation.set(-H2, 0, .4); HB.list.scale.setScalar(1.2);
  kit.spot('fam:listek', 'Lístek na posteli', 4.02, FY + .5, 4.36, 4.4, FY + .72, 4.66); W.spots[W.spots.length - 1].when = S => R.on(S) && S.fam.ev.utek && S.fam.ev.utek.st === 'on'; W.spots[W.spots.length - 1].small = true;
  /* lavička u kapličky */ { const m = U.MIST.deda, y = Mapa.h(m[0], m[1]), b = HB.lav = Items.make('w_bench', 'out'); b.scale.set(1.15, .92, 1); b.position.set(m[0], y - .03, m[1]); b.rotation.y = -2.6; W.scene.add(b); const n = mesh(merge([[RB(.34, .035, .3, .016), '#e8eef4', -.46, .515, .03], [RB(.28, .03, .26, .014), '#e8eef4', .47, .512, .04]]), 'out'); n.position.copy(b.position); n.rotation.y = -2.6; HB.lavs = n; W.scene.add(n); K.col(m[0] - .5, y, m[1] - .4, m[0] + .5, y + .5, m[1] + .4); }
};
const CO = kit => kit.CO;
let pk = '';
function house(S, c, flat) {
  const on = R.on(S), f = S.fam, home = on ? R.ids(S, 'flat') : [], is = id => !!(on && f.M[id] && f.M[id].loc === 'flat'), live = id => on && !!f.M[id] && !/^(pryc|hosp)$/.test(f.M[id].loc), kid = live('bara') || live('jonas'), v = flat && on; for (const id in HB.boty) HB.boty[id].visible = v && is(id); HB.hry.visible = v && live('jonas'); HB.rex.visible = v && is('jonas') && !night('jonas', Sim.hour(S)); HB.papir.visible = v && live('bara');
  const g = on && guestNight(S); HB.mN.visible = v && live('nela') && !f.room; HB.m1.visible = v && (!!f.room || g && home.length > 5); HB.m2.visible = v && (!!f.room || g); HB.m3.visible = v && (!!f.room || g); HB.mK.visible = v && is('ex'); HB.bedny.visible = v; HB.kan.visible = v && f.voda > 14; const nl = v ? Math.ceil(cl(f.voda, 0, 18) / 1.5) : 0; HB.lah.forEach((b, i) => { b.visible = i < nl; }); const nj = v ? Math.ceil(cl(f.jid, 0, 20) / 2) : 0; HB.jid.forEach((b, i) => { b.visible = i < nj; });
  HB.plan.visible = v && home.length > 0; HB.o1.visible = v && live('bara'); HB.o2.visible = v && live('jonas'); HB.list.visible = v && !!f.ev.utek && f.ev.utek.st === 'on'; HB.lav.visible = HB.lavs.visible = Math.hypot(P.x - U.MIST.deda[0], P.z - U.MIST.deda[1]) < 160; void kid;
  if (v) { const k = (f.plan ? 1 : 0) + Lang.cur; if (k !== pk) { pk = k; const m = HB.plan, d = f.plan ? planek : listky; d(m.cv.getContext('2d')); m.tx.needsUpdate = true; } }
}
/* body na mapě: kde na někoho čeká rodina */
X.points = S => { if (!R.on(S)) return []; const o = [], n = S.fam.M.nela, d = S.fam.M.deda; if (n && n.loc === 'ven' && S.t > 0 && (!n.esc || S.fam.plan)) o.push({ id: 'nela', n: n.esc ? 'Místo srazu' : 'Nela', i: 'man', c: '#8a4fa0', x: U.MIST.ven[0], z: U.MIST.ven[1] }); if (d && d.loc === 'ven' && d.esc) o.push({ id: 'deda', n: 'Kaplička', i: 'flag', c: '#8a5a2a', x: U.MIST.deda[0], z: U.MIST.deda[1] }); return o; };
/* k menším se hráč při objetí skloní nebo klekne */
X.low = S => { const a = S.fam.hug && A[S.fam.hug.id]; return a && a.p ? cl(1.6 - (a.p.tall || 1.7) * a.p.scale.y * .94, 0, .6) : 0; };
X.dekaG = deka; X.nastroj = tool; X.prikryv = blanket; X.A = A; X.ST = ST; X.NET = NET; X.HB = HB; X.route = route; window.Rodina3D = X;
})();
