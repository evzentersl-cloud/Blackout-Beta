/* Fyzika jízdy: pneumatiky podle povrchu, pérování každého kola zvlášť, motor s turbem, spojka, převodovka, diferenciál, brzdy s ABS a odpory.
   Řízení hráčem, srážky a zapadnutí jsou v drive.js. Osy: u dopředu, v doprava, r stáčení doleva; kola 0 levé přední, 1 pravé přední, 2 levé zadní, 3 pravé zadní. */
(function (root) {
'use strict';
const X = {}, G = 9.81, PI = Math.PI, cl = (v, a, b) => v < a ? a : v > b ? b : v, sst = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const lin = (C, r) => { if (r <= C[0][0]) return C[0][1]; for (let i = 1; i < C.length; i++) if (r < C[i][0]) { const [x0, y0] = C[i - 1], [x1, y1] = C[i]; return y0 + (y1 - y0) * (r - x0) / (x1 - x0); } return C[C.length - 1][1]; };

/* ---------- pneumatika ----------
   Magic Formula (Pacejka). Pořadí a tvary křivek pro mokro, sníh a led vycházejí ze zveřejněných hodnot (Olofsson, Lundahl, Berntorp, Nielsen: An Investigation of Optimal Vehicle Maneuvers for Different Road Conditions), velikost přilnavosti určuje mapa.
   kx, ky = skluz, při kterém kolo drží nejvíc (podélně, stranou), sx, sy = kolik zbude v úplném smyku, bx, by = strmost začátku křivky, px, py = poměr podélné a boční přilnavosti */
const SURF = X.SURF = {
  dry: { kx: .115, ky: .16, sx: .74, sy: .84, bx: 2.3, by: 2.4, px: 1.14, py: 1 },
  street: { kx: .115, ky: .15, sx: .7, sy: .8, bx: 2.35, by: 2.4, px: 1.1, py: 1 },
  grit: { kx: .16, ky: .17, sx: .84, sy: .86, bx: 2.1, by: 2.2, px: 1.05, py: 1 },
  packed: { kx: .17, ky: .185, sx: .82, sy: .86, bx: 2.1, by: 2.2, px: 1.05, py: 1 },
  ice: { kx: .09, ky: .12, sx: .68, sy: .74, bx: 2.3, by: 2.3, px: 1.03, py: 1 },
  deep: { kx: .32, ky: .3, sx: .94, sy: .94, bx: 1.8, by: 1.8, px: 1.12, py: 1 }
};
/* z vrcholu, strmosti a zbytku ve smyku se dopočítá tvar křivky */
const shape = (sl, k) => { const C = 2 - 2 / PI * Math.asin(sl), b = k / C; return { C, b, E: (b - Math.tan(PI / (2 * C))) / (b - Math.atan(b)) }; }, mf = (o, q) => { const x = o.b * q; return Math.sin(o.C * Math.atan(x - o.E * (x - Math.atan(x)))); };
for (const k in SURF) { const s = SURF[k]; s.X = shape(s.sx, s.bx); s.Y = shape(s.sy, s.by); }
/* síla z podélného a bočního skluzu najednou: obě složky se dělí o jednu přilnavost, v úplném smyku míří proti pohybu kola */
const F = [0, 0, 0]; function tyre(s, mu, N, ka, al, ld) {
  const ky = s.ky * ld, qx = ka / s.kx, qy = al / ky, q = Math.hypot(qx, qy); if (q < 1e-6) { F[0] = F[1] = 0; F[2] = 0; return; }
  const D = mu * N, t = sst(1, 4, q), dx = qx / q, dy = qy / q, l = Math.hypot(ka, al), ex = dx + (ka / l - dx) * t, ey = dy + (al / l - dy) * t; F[0] = D * s.px * mf(s.X, q) * ex; F[1] = D * s.py * mf(s.Y, q) * ey; F[2] = q;
}
X.tyre = (n, mu, N, ka, al) => { tyre(SURF[n], mu, N, ka, al, 1); return F.slice(); };

/* ---------- pérování ---------- */
const MW = 38, KT = 205000, CT = 500, SX = [-1, 1, -1, 1];
/* rovnováha: na čem auto stojí bez nákladu; náklad v kufru pak zadek opravdu stlačí */
X.init = v => { const sp = v.sp, L = sp.a + sp.b, m0 = sp.m + 80 - 4 * MW, f = m0 * G * sp.b / L / 2, r = m0 * G * sp.a / L / 2; v.q = { s0: [f, f, r, r], a: sp.a, b: sp.b, cg: sp.cg, Y: v.y, Yv: 0, we: 0, bo: 0, cp: 0, sf: 1, cut: 0, ft: 1, ds: 0, tm: 0, new: 1 }; for (const w of v.w) Object.assign(w, { z: w.y, zv: 0, g: w.y, c: 0, cv: 0, kp: 0, al: 0, bp: 0, d: 0, fx: 0, fy: 0, n: MW * G + (v.w.indexOf(w) < 2 ? f : r) }); };
const hn = (x, z) => { const a = Math.sin(x * 2.1 + Math.sin(z * 1.7) * 1.3) * Math.sin(z * 2.3 + 1.1), b = Math.sin(x * 5.3 + z * 1.9) * Math.sin(z * 4.7 - x * 1.3); return a * .62 + b * .38; }, BUMP = { dry: .003, street: .0035, grit: .006, packed: .0085, ice: .004, deep: .02 };
/* výška země pod koly pro tento snímek: hrbolky, propadnutí do sněhu, zahrabání */
X.floor = (v, sink, dt) => { const sp = Math.hypot(v.u, v.v), k = Math.min(1, sp / 3); v.w.forEach((w, i) => { const y = w.y - (w.s.d0 || 0) * .2 - sink * (i < 2 ? .12 : .04) + hn(w.x, w.zz) * (BUMP[w.s.n] || .008) * k; if (v.q.new) { w.g = w.z = w.g1 = y; } w.g0 = w.g; const m = (.35 + sp * .3) * dt; w.g1 = Math.abs(w.y - (w.yo === undefined ? w.y : w.yo)) > .5 ? y : cl(y, w.g - m - .02, w.g + m + .02); w.yo = w.y; }); if (v.q.new) { v.q.new = 0; const g = v.w.map(w => w.g); v.q.Y = (g[0] + g[1]) / 2 * v.q.b / (v.q.a + v.q.b) + (g[2] + g[3]) / 2 * v.q.a / (v.q.a + v.q.b); v.pt = Math.atan((g[0] + g[1] - g[2] - g[3]) / 2 / (v.q.a + v.q.b)); v.rl = -Math.atan((g[1] + g[3] - g[0] - g[2]) / 2 / sp1(v)); } }; const sp1 = v => v.sp.tw;
function springs(v, dt, e) {
  const sp = v.sp, W = v.w, q = v.q, M = v.mass, Ms = M - 4 * MW, t2 = sp.tw / 2; let fx = 0, fyF = 0, fyR = 0; for (let i = 0; i < 4; i++) { fx += W[i].bx || 0; if (i < 2) fyF += W[i].by || 0; else fyR += W[i].by || 0; }
  let Fz = 0, Mp = fx * sp.h, Mr = -(fyF + fyR) * sp.h; const ad = .24 * fx * sp.h / (q.a + q.b) / 2;
  for (let i = 0; i < 4; i++) { const w = W[i], lf = i < 2 ? q.a : -q.b, lx = SX[i] * t2; w.c = w.z - (q.Y + lf * v.pt - lx * v.rl); w.cv = w.zv - (q.Yv + lf * v.pp - lx * v.rr); }
  for (let i = 0; i < 4; i++) {
    const w = W[i], f = i < 2, lf = f ? q.a : -q.b, lx = SX[i] * t2, d = f ? sp.df : sp.dr; let s = q.s0[i] + (f ? sp.kf : sp.kr) * w.c + (w.cv > 0 ? d : d * 1.6) * w.cv + (f ? sp.sf : sp.sr) * (w.c - W[i ^ 1].c); if (w.c > .085) s += 95000 * (w.c - .085); else if (w.c < -.1) s += 60000 * (w.c + .1);
    /* část přenosu váhy jde přímo rameny nápravy, ne pružinami */ s += (f ? -ad : ad) - SX[i] * (f ? fyF * .05 : fyR * .13) / sp.tw; w.s_ = s; Fz += s; Mp += lf * s; Mr -= lx * s;
    const g = w.g0 + (w.g1 - w.g0) * e, gv = (g - w.g) / dt; w.g = g; w.n = Math.max(0, q.s0[i] + MW * G + KT * (g - w.z) + CT * (cl(gv, -4, 4) - w.zv)); w.zv += (w.n - s - MW * G) / MW * dt; w.z += w.zv * dt; if (w.z < g - .06) { w.z = g - .06; w.zv = Math.max(w.zv, 0); }
  }
  q.Yv += (Fz / Ms - G) * dt; q.Y += q.Yv * dt; v.pp += Mp / (M * 1.5) * dt; v.pt += v.pp * dt; v.rr += Mr / (M * .36) * dt; v.rl += v.rr * dt;
}
/* stojící auto bez řidiče: jen se usadí na pružinách */
X.rest = (v, dt) => { const n = Math.max(1, Math.ceil(dt / .005)), h = dt / n; for (const w of v.w) w.bx = w.by = w.fx = w.fy = 0; for (let i = 1; i <= n; i++) springs(v, h, i / n); lims(v); };
const lims = v => { v.pt = cl(v.pt, -.5, .5); v.rl = cl(v.rl, -.5, .5); if (!(Math.abs(v.q.Y) < 1e4)) v.q.new = 1; };

/* ---------- jeden krok ----------
   c = { thr, brk, hb, run, full }. Kola a motor se počítají spolu: spojka přenese jen to, co unese, diferenciál dělí tah napůl, takže kolo na ledu se protočí a druhé netáhne. */
const REV = 3.4, IDLE = 90, uh = [0, 0, 0, 0], A = [0, 0], Bq = [0, 0];
X.step = (v, c, dt, e) => {
  const sp = v.sp, W = v.w, m = v.mass, r = v.rc, q = v.q, a = q.a, b = q.b, L = a + b, au = Math.abs(v.u), R = sp.R, run = c.run, t2 = sp.tw / 2;
  springs(v, dt, e);
  const chain = r.chain ? 1 : r.pas > 0 ? .8 : 0, sink = r.sink || 0, D0 = (W[0].s.dp + W[1].s.dp + W[2].s.dp + W[3].s.dp) / 4;
  /* v hlubokém sněhu auto leží na břiše a kola nesou jen část váhy */ const hang = Math.min(.65, Math.max(0, D0 - .62) * .5 + sink * .5), T0 = Math.tan(v.st), N0 = (sp.m + 80) * G / 4;
  let dr = 0, dpA = 0, ab = 0;
  /* skluz a síla každého kola ještě před změnou otáček */
  for (let i = 0; i < 4; i++) {
    const w = W[i], f = i < 2, s = w.s, ty = SURF[s.n] || SURF.packed, lf = f ? a : -b, lx = SX[i] * t2, N = Math.max(40, w.n * (1 - hang)); dr += s.dr / 4; dpA += s.dp / 4;
    /* vnitřní kolo zatáčí víc než vnější */ let cs = 1, sn = 0; if (f) { const t = T0 / (1 + SX[i] * sp.tw / (2 * L) * T0); cs = 1 / Math.sqrt(1 + t * t); sn = t * cs; } w.cs = cs; w.sn = sn; w.d = f ? Math.asin(sn) : 0;
    const uw = v.u + v.r * lx, vw = v.v - v.r * lf, vx = uw * cs - vw * sn, vy = uw * sn + vw * cs, ci = w.om * R, Vr = Math.max(Math.abs(vx), Math.abs(ci)), lo = Math.max(0, 1 - Vr / 2.4), lsx = .13, lsy = .3; w.vx = vx; w.vy = vy;
    /* gumě chvíli trvá, než se zapře; u stojícího kola drží jako pružina */
    const gx = 1 / (1 + dt * Vr / lsx), gy = 1 / (1 + dt * Vr / lsy); w.kp = (w.kp + dt * (ci - vx) / lsx) * gx; w.al = (w.al - dt * vy / lsy) * gy; { const z = Math.hypot(w.kp / ty.kx, w.al / ty.ky); if (z > 9) { w.kp *= 9 / z; w.al *= 9 / z; } }
    const mu = (chain ? f ? s.n === 'street' ? .52 : Math.min(.64, s.mu * 2.1) * (.4 + .6 * chain) : s.mu * 1.1 : s.mu) * (1.05 - .05 * N / N0), ld = Math.pow(cl(N / N0, .3, 2.2), .3); w.mu = mu; w.ld = ld;
    const kd = .022 * lo, ka = w.kp + kd * (ci - vx), al = w.al - .11 * lo * vy; tyre(ty, mu, N, ka, al, ld); w.fx = F[0]; w.fy = F[1]; w.k = F[2]; w.N = N; uh[i] = Math.max(0, Math.abs(ka) > 1e-5 ? F[0] / ka : 2.3 * mu * N / ty.kx) * (dt / lsx * gx + kd) * R;
    /* brzdy: ABS pustí kolo, které se chce zablokovat, a hned zase přitlačí; ruční brzda na to nehledí */
    const wb = c.brk, lk = sp.abs && wb > .05 && Math.abs(vx) > 1.4 && w.kp * Math.sign(vx) < -ty.kx * 1.25; if (lk) { w.bp = Math.max(0, w.bp - dt * 16); ab = 1; } else w.bp += cl(wb - w.bp, -dt * 25, dt * (sp.abs && Math.abs(vx) > 1.4 && w.bp < wb * .9 ? 4.5 : 14));
  }
  if (sp.abs) W[2].bp = W[3].bp = Math.min(W[2].bp, W[3].bp); if (ab) v.abs = .12; else v.abs = Math.max(0, (v.abs || 0) - dt);
  /* motor */ if (run && !q.ran) q.we = Math.max(q.we, 172); q.ran = run;
  const g0 = v.gear < 0 ? -REV : sp.G[v.gear] || 0, GF = g0 * sp.fin, om = (W[0].om + W[1].om) / 2, wg = om * GF, slip = Math.max(0, Math.max(Math.abs(W[0].om), Math.abs(W[1].om)) * R - Math.max(au, Math.abs(v.u) + Math.abs(v.r) * .75)); v.shift = Math.max(0, v.shift - dt); const open = v.shift > 0 || !v.gear || c.hb > .3 && !c.thr; let Te = 0, th = 0;
  if (run) {
    const rpm = q.we * 9.549, dm = 1 - Math.max(0, (r.dmg || 0) - 45) / 90, dig = W[0].s.dp > 0, free = dig ? c.full ? 11 : 3.4 : c.full ? 4 : .7 + au * .07, want = 1 / (1 + Math.max(0, slip - free) * (dig ? c.full ? .2 : .7 : c.full ? .16 : 1.5));
    /* citlivá noha: plyn se ubírá rychle a vrací pomalu, jinak by auto při rozjezdu cukalo */ q.sf += (want - q.sf) * Math.min(1, dt * (want < q.sf ? 20 : 4)); q.sc = want; th = c.thr * q.sf * (v.gear < 0 ? cl((6.6 - au) / 1.4, 0, 1) : 1); if (v.shift > 0) th = q.ds < 0 ? .55 : 0; /* omezovač otáček */ if (rpm > sp.red + 120) q.cut = .07; q.cut = Math.max(0, q.cut - dt); if (q.cut) th = 0;
    /* turbo se roztáčí výfukem: potřebuje otáčky, plyn a chvíli času */ if (sp.TB) { const tb = th * sst(sp.tb[0], sp.tb[1], rpm), tc = tb > q.bo ? .95 - .62 * sst(1500, 4200, rpm) : .22; q.bo += (tb - q.bo) * Math.min(1, dt / tc); } const Tn = lin(sp.T, rpm), Tm = sp.TB ? Tn + (lin(sp.TB, rpm) - Tn) * q.bo : Tn, dg = 11 + rpm * .0072;
    Te = th * Tm * dm - (1 - th) * dg; q.P = th * Tm * dm * q.we; if (th < .06) Te += cl((IDLE - q.we) * 3.2 + dg, 0, 75);
  } else { Te = q.we > 1 ? -28 : 0; q.P = 0; }
  /* spojka: při rozjezdu prokluzuje, při řazení je vyšlápnutá, jinak drží pevně */
  { const wa = Math.abs(wg), wc = au / R * Math.abs(GF), go = !open && run && (wc > IDLE * 1.12 || wa > IDLE * 1.6 || q.cp > .9 && wa > IDLE * (v.man && v.gear > 1 ? .3 : .92) || v.man && v.gear > 2 && c.thr > .05); q.cp = cl(q.cp + (go ? dt * 6.5 : -dt * 22), 0, 1); }
  const cap = open ? 0 : run ? Math.max(q.cp * q.cp * sp.clu, 2.3 * Math.max(0, q.we - 103) * (q.sc || 1)) : (v.gear && !v.tah ? 14 : 0), Iw = 1.05, et = .92;
  /* přední kola a motor najednou; diferenciál má trochu vlastního tření */
  const Td0 = Math.abs(q.Tc || 0) * Math.abs(GF) * et / 2, df = cl((W[0].om - W[1].om) * 60, -(12 + Td0 * .14), 12 + Td0 * .14);
  for (let i = 0; i < 4; i++) {
    const w = W[i], f = i < 2, dO = R * uh[i], Ai = Iw / dt + dO; let Tb = w.bp * (f ? sp.bf : sp.br * cl(w.n / q.s0[i], .3, 1)); if (!f && c.hb) Tb += c.hb * 1500; Tb += w.N * R * .012; w.Tb = Tb; w.A_ = Ai; w.B_ = Iw / dt * w.om - R * w.fx + dO * w.om + (f ? i ? df : -df : 0); if (f) { const o = (w.B_) / Ai, br = Math.min(Tb / Ai, Math.abs(o)); A[i] = Ai; Bq[i] = w.B_ - Math.sign(o) * br * Ai; }
  }
  let Tc = 0; const e0 = q.we + dt / sp.J * Te; if (cap > 0) { const g1 = GF * GF * et / 4 * (1 / A[0] + 1 / A[1]), G0 = GF / 2 * (Bq[0] / A[0] + Bq[1] / A[1]); Tc = cl((e0 - G0) / (dt / sp.J + g1), -cap, cap); } q.Tc = Tc; q.we = Math.max(0, e0 - dt / sp.J * Tc); v.rpm = q.we * 9.549; const Td = Tc * GF * et / 2;
  let Fx = 0, Fy = 0, Mz = 0, sk = 0, spin = 0, lock = 0;
  for (let i = 0; i < 4; i++) {
    const w = W[i], f = i < 2, lf = f ? a : -b, lx = SX[i] * t2; let o = (w.B_ + (f ? Td : 0)) / w.A_; const br = w.Tb / w.A_; o = Math.abs(o) <= br ? 0 : o - Math.sign(o) * br; o = cl(o, -240, 240);
    /* síla po změně otáček */ const mx = w.mu * w.N * 1.14; let fx = cl(w.fx + uh[i] / R * R * (o - w.om), -mx, mx), fy = w.fy; const h = Math.hypot(fx, fy); if (h > mx) { fx *= mx / h; fy *= mx / h; } w.om = o; w.fx = fx; w.fy = fy;
    const ss = Math.hypot(o * R - w.vx, w.vy); w.sl = ss; const vis = cl((w.k - 1.15) * .8, 0, 1) * Math.min(1, ss / 2.2); w.sk += (vis - w.sk) * Math.min(1, dt * 22); sk = Math.max(sk, w.sk); if (f) spin = Math.max(spin, Math.abs(o) * R - Math.abs(w.vx)); if (Math.abs(o) < .5 && Math.abs(w.vx) > 1) lock = 1;
    const bx = fx * w.cs + fy * w.sn, by = -fx * w.sn + fy * w.cs; w.bx = bx; w.by = by; Fx += bx; Fy += by; Mz += -lf * by + lx * bx; /* kolo v hlubokém sněhu stáčí auto k sobě, ven ze silnice */ if (w.s.dp) Mz -= lx * Math.sign(v.u) * Math.min(1, au) * m * G * .03 * w.s.dp;
  }
  v.side = sk; v.slip = Math.max(0, spin); v.lock = lock; q.th = th;
  /* odpor: valení, vzduch, hluboký sníh a svah */
  const sp0 = Math.hypot(v.u, v.v), snow = dpA > 0 || sink > .02 ? m * G * (.03 + .3 * Math.pow(dpA, 1.25) + Math.max(0, dpA - .62) * .42 + sink * .3) + sp0 * dpA * 260 : 0, res = m * G * Math.max(0, dr - .012) * (dpA ? 0 : 1) + q.tm * G * .02 + snow + sp.cw * sp0 * sp0;
  /* lano nebo lidé, kteří tlačí */ if (v.tah) { const f = [-Math.sin(v.yaw), -Math.cos(v.yaw)], g = [Math.cos(v.yaw), -Math.sin(v.yaw)], p = v.tah[0] * f[0] + v.tah[1] * f[1], s = v.tah[0] * g[0] + v.tah[1] * g[1]; Fx += p; Fy += s; Mz -= v.tah[2] * s; }
  const mx = m + q.tm; v.ax = Fx / mx - G * v.gf; v.ay = Fy / m - G * v.gs; v.lax += (v.ax - v.lax) * Math.min(1, dt * 11); v.lay += (v.ay - v.lay) * Math.min(1, dt * 11);
  const u0 = v.u; v.u += (v.ax - v.v * v.r) * dt; v.v += (v.ay + u0 * v.r) * dt; { const s = Math.hypot(v.u, v.v), k = s > 0 ? Math.max(0, 1 - res / mx * dt / s) : 1; v.u *= k; v.v *= k; } v.r += Mz / (m * 1.72) * dt; v.r *= 1 - dt * (.06 + dpA * 1.1);
  /* stojící auto stojí */
  if (sp0 < .45 && Math.abs(v.r) < .5 && c.thr < .04 && !v.tah) { const k = Math.min(1, dt * 7); v.u -= v.u * k; v.v -= v.v * k; v.r -= v.r * k; if (sp0 < .03) { v.u = v.v = v.r = 0; for (const w of W) w.kp = w.al = 0; } for (const w of W) w.om -= w.om * k; }
  v.yaw += v.r * dt; const sy = Math.sin(v.yaw), cy = Math.cos(v.yaw), vo = v.v + v.r * q.cg, dx = (-sy * v.u + cy * vo) * dt, dz = (-cy * v.u - sy * vo) * dt; v.x += dx; v.z += dz; v.od = (v.od || 0) + Math.hypot(dx, dz); for (const w of W) w.an += w.om * dt;
  /* zahrabání */
  const front = W[0].s.dp + W[1].s.dp; if (front > 0 && au < (v.slip > 3 ? 1.6 : .5) && v.slip > 1.2) r.sink = Math.min(1, sink + dt * .1 * cl(v.slip / 4.4, .4, 1.8)); else if (dpA > .5 && au < .25 && !v.set && !v.tah) { /* auto dojelo a sedlo si */ v.set = 1; r.sink = Math.min(1, Math.max(sink, (dpA - .42) * .55)); } else if (!dpA || au > 1.2) r.sink = Math.max(0, sink - dt * (v.tah ? .35 : .5)); if (au > 1.5) v.set = 0;
  /* řazení */
  const rk = 9.549 * sp.fin * au / R, ru = rk * (sp.G[v.gear] || REV); q.ft += (Math.min(c.thr, th + .12) - q.ft) * Math.min(1, dt * 2.2);
  if (!v.man) { if (v.gear > 0 && v.shift <= 0) { const dn = sp.red * (.2 + q.ft * .17), up = sp.red * (.42 + q.ft * .5); if (v.gear < 5 && q.cp > .9 && v.rpm > up && rk * sp.G[v.gear + 1] > dn * 1.12 && !c.hb) { v.gear++; v.shift = .3; q.ds = 1; } else if (v.gear > 1 && ru < dn && !(c.hb && v.gear < 3)) { v.gear--; v.shift = .24; q.ds = -1; } } }
  else if (run && v.gear > 1 && q.cp > .5 && v.rpm < 430) v.stall = 1;
};
X.end = v => { lims(v); };
/* roztočení motoru po nastartování */
X.fire = (v, on) => { if (v.q) { if (on && v.q.we < 60) v.q.we = 95; } };
root.Fyzika = X; if (typeof module !== 'undefined') module.exports = X;
})(typeof window !== 'undefined' ? window : globalThis);
