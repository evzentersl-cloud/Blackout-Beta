/* Hlasy: namluvené věty postav, rozhlasu a televize.
   Každá postava má vlastní hlas (tabulka V). Nahrávky vyrábí tools/hlasy.py, jeden soubor na hlas a jazyk: hl_cs_mk.js.
   Věta se hledá podle textu na obrazovce, takže stačí změnit text a nahrávku přidělat. Bez nahrávky postava mumlá jako dřív. */
(function (root) {
'use strict';
const X = {};
/* ---------- kdo má jaký hlas ----------
   s rod, m směs základních hlasů, r výška a velikost hrdla, v tempo řeči, t chvění hlasu */
const V = X.V = {
  /* rodina */
  mk: { s: 'w', m: 'F2*.5+F4*.5', r: 1, v: 1.05 }, to: { s: 'm', m: 'M1*.5+M3*.5', r: 1, v: 1.02 }, ne: { s: 'w', m: 'F4*1.4-F1*.4', r: 1.05, v: 1.08 }, ba: { s: 'w', m: 'F2*1.3-F1*.3', r: 1.2, v: 1 }, jo: { s: 'm', m: 'F4*1.2-F1*.2', r: 1.29, v: .96 },
  de: { s: 'm', m: 'M5*.7+M4*.3', r: .98, v: .86, t: .012 }, mi: { s: 'm', m: 'M5*1.3-M1*.3', r: .95, v: .95 }, pa: { s: 'm', m: 'M1*.5+M2*.5', r: 1.02, v: 1.03 }, ex: { s: 'w', m: 'F1*.5+F3*.5', r: 1.03, v: 1.05 }, em: { s: 'm', m: 'M2*.6+M3*.4', r: .98, v: 1 }, ma: { s: 'w', m: 'F3*.5+F5*.5', r: .96, v: .94, t: .006 },
  /* dům */
  vl: { s: 'w', m: 'F5', r: .95, v: .88, t: .011 }, mt: { s: 'm', m: 'M3', r: 1.03, v: 1 }, ha: { s: 'w', m: 'F1', r: 1, v: 1.02 }, ku: { s: 'm', m: 'M2*.5+M5*.5', r: .93, v: .96 }, te: { s: 'w', m: 'F4', r: 1, v: 1.05 }, tu: { s: 'm', m: 'M3*1.2-M5*.2', r: 1.07, v: .94 }, ra: { s: 'm', m: 'M1', r: 1.04, v: 1.07 },
  n1: { s: 'w', m: 'F1*.3+F5*.7', r: 1, v: .86, t: .014 }, n2: { s: 'm', m: 'M4*.6+M2*.4', r: 1.03, v: .87, t: .012 }, be: { s: 'm', m: 'M5', r: .97, v: .97 }, ev: { s: 'w', m: 'F4*.6+F2*.4', r: 1.06, v: 1.1 }, tz: { s: 'm', m: 'M2', r: 1, v: 1.05 }, an: { s: 'w', m: 'F4*1.4-F1*.4', r: 1.21, v: 1 }, tk: { s: 'm', m: 'F2*1.2-F5*.2', r: 1.19, v: 1.06 },
  ml: { s: 'w', m: 'F3', r: .98, v: .89, t: .01 }, kv: { s: 'w', m: 'F5*.6+F2*.4', r: .94, v: .84, t: .016 }, pr: { s: 'm', m: 'M4*1.3-M2*.3', r: 1, v: .89, t: .008 }, se: { s: 'm', m: 'M3*.5+M5*.5', r: 1, v: 1 }, sa: { s: 'w', m: 'F1*.34+F3*.33+F5*.33', r: 1, v: 1 }, fi: { s: 'm', m: 'M3*.6+M1*.4', r: 1.07, v: 1.1 }, kr: { s: 'w', m: 'F3*.6+F1*.4', r: .96, v: .95 }, ad: { s: 'w', m: 'F5*.5+F1*.5', r: .97, v: .92, t: .006 },
  vk: { s: 'w', m: 'F2', r: .95, v: 1.02 }, ms: { s: 'w', m: 'F2*.5+F1*.5', r: 1.04, v: 1.1 }, je: { s: 'm', m: 'M4', r: .96, v: .96 }, bm: { s: 'm', m: 'M1*.3+M5*.7', r: .97, v: 1.02 }, 'in': { s: 'w', m: 'F3*.4+F2*.6', r: 1.03, v: .97 }, ti: { s: 'm', m: 'M2*.4+M4*.6', r: 1.04, v: .98 }, dn: { s: 'm', m: 'M2*.4+M3*.6', r: 1, v: 1.08 }, gm: { s: 'm', m: 'M1*.34+M2*.33+M4*.33', r: 1, v: 1 }, gw: { s: 'w', m: 'F1*.4+F4*.6', r: 1, v: 1.02 },
  /* ulice, vesnice, úřady */
  f1: { s: 'm', m: 'M4', r: 1.02, v: 1.06 }, f2: { s: 'w', m: 'F2', r: .99, v: 1.07 }, zd: { s: 'w', m: 'F5*1.3-F2*.3', r: .97, v: .97 }, st: { s: 'm', m: 'M1*.4+M5*.6', r: .95, v: 1.03 }, mg: { s: 'm', m: 'M2', r: .92, v: 1.05 },
  g1: { s: 'm', m: 'M1*.6+M4*.4', r: 1, v: 1.02 }, g2: { s: 'm', m: 'M3*.7+M2*.3', r: 1, v: 1 }, h1: { s: 'w', m: 'F3*.5+F4*.5', r: 1, v: 1.03 }, h2: { s: 'w', m: 'F1*.7+F5*.3', r: 1, v: 1 },
  /* vlak */
  al: { s: 'w', m: 'F3*.5+F2*.5', r: .97, v: 1.02 }, zb: { s: 'm', m: 'M3*.7+M4*.3', r: 1.03, v: 1.02 }, kt: { s: 'w', m: 'F5*.8+F3*.2', r: .97, v: .9, t: .008 }, lu: { s: 'w', m: 'F4*.8+F3*.2', r: 1.04, v: 1.06 }, mq: { s: 'm', m: 'F2*1.4-F1*.4', r: 1.18, v: 1.02 }, ji: { s: 'w', m: 'F1*.5+F2*.5', r: 1, v: 1.04 }, lb: { s: 'm', m: 'M5*.8+M1*.2', r: .93, v: .88 }, ok: { s: 'w', m: 'F2*.8+F5*.2', r: .98, v: .96 }, fl: { s: 'm', m: 'M1*.7+M3*.3', r: 1.05, v: 1.08 }, du: { s: 'm', m: 'M2*.7+M5*.3', r: .97, v: 1.06 }, kl: { s: 'm', m: 'M4*.7+M5*.3', r: .97, v: .93 },
  /* rozhlas a televize */
  r1: { s: 'm', m: 'M4*.5+M1*.5', r: .97, v: 1 }, r2: { s: 'w', m: 'F1*.6+F2*.4', r: .98, v: 1 }, r3: { s: 'm', m: 'M3*.4+M5*.6', r: 1.02, v: 1.08 }, r4: { s: 'w', m: 'F4*.5+F5*.5', r: 1, v: 1.04 },
  r5: { s: 'm', m: 'M2*.5+M1*.5', r: 1, v: 1.07 }, r6: { s: 'm', m: 'M1*.8+M2*.2', r: .94, v: 1.06 }, rp: { s: 'm', m: 'M3*.4+M2*.6', r: .94, v: .95 }, rh: { s: 'm', m: 'M4*.5+M2*.5', r: 1.02, v: 1.02 }, rc: { s: 'w', m: 'F1*1.2-F2*.2', r: .97, v: .84 },
  x1: { s: 'm', m: 'M4*.4+M5*.3+M1*.3', r: .95, v: 1.02 }, x2: { s: 'w', m: 'F1*.3+F3*.3+F4*.4', r: .97, v: 1 }, x3: { s: 'm', m: 'M5*.4+M2*.6', r: .98, v: .96 }, x4: { s: 'm', m: 'M1*.4+M4*.2+M5*.4', r: .92, v: .97 }, x5: { s: 'w', m: 'F5*.7+F3*.3', r: 1, v: .86, t: .013 }, x6: { s: 'm', m: 'M2*.3+M3*.3+M1*.4', r: .97, v: 1.04 }, x7: { s: 'w', m: 'F5*.4+F3*.3+F2*.3', r: .97, v: .88 },
  /* televize: moderátoři t1 a t2, počasí t3, hokej t4, reportéři t5 a t6 */
  t1: { s: 'w', m: 'F2*.6+F3*.4', r: 1, v: 1.04 }, t2: { s: 'm', m: 'M2*.4+M4*.3+M1*.3', r: .99, v: 1.04 }, t3: { s: 'w', m: 'F4*.7+F1*.3', r: 1.02, v: 1.06 }, t4: { s: 'm', m: 'M3*.7+M1*.3', r: 1.04, v: 1.16 }, t5: { s: 'w', m: 'F3*.5+F2*.5', r: 1.03, v: 1.05 }, t6: { s: 'm', m: 'M1*.6+M5*.4', r: 1.03, v: 1.04 },
  /* měsíc: Věra z Podlesí, učitelka a dvě děti ze školy na vlnách, rotná, ředitelka, lékař, falešný technik */
  r7: { s: 'w', m: 'F3*1.2-F5*.2', r: 1.01, v: 1.06 }, uc: { s: 'w', m: 'F1*.5+F4*.2+F3*.3', r: .97, v: .95 }, z1: { s: 'w', m: 'F4*1.3-F5*.3', r: 1.23, v: 1 }, z2: { s: 'm', m: 'F1*1.2-F5*.2', r: 1.2, v: 1.03 }, vj: { s: 'w', m: 'F1*.8+F3*.2', r: .94, v: 1.03 }, rd: { s: 'w', m: 'F5*.6+F4*.4', r: .93, v: 1 }, dr: { s: 'm', m: 'M1*1.3-M3*.3', r: .95, v: .94 }, vs: { s: 'm', m: 'M3*1.3-M2*.3', r: .99, v: 1.1 },
  en1: { s: 'm', m: 'M5*.5+M4*.5', r: 1, v: .98 }, de1: { s: 'm', m: 'M1*.3+M4*.7', r: 1, v: 1 }, pl1: { s: 'w', m: 'F4*.7+F2*.3', r: 1, v: 1 }, sk1: { s: 'w', m: 'F2*.5+F1*.5', r: .99, v: 1 }
};
/* klíč postavy → hlas; za lomítkem je pořadí člověka se stejnou podobou */
const KDO = X.KDO = {
  mark: 'mk', zena: 'mk', tomas: 'to', muz: 'to', nela: 'ne', bara: 'ba', jonas: 'jo', deda: 'de', milan: 'mi', pavel: 'pa', ex: 'ex', exz: 'ex', exm: 'em', mama: 'ma', mamina: 'ma',
  vlasta: 'vl', martin: 'mt', hana: 'ha', kucera: 'ku', tereza: 'te', tuan: 'tu', radek: 'ra', novotna: 'n1', novotny: 'n2', 'p6/1': 'be', 'p9/0': 'ev', 'p8/1': 'tz', kidA: 'an', kidB: 'tk', mala: 'ml', kovarova: 'kv', 'p2/0': 'pr', 'p11/0': 'se', sedlakova: 'sa', 'p4/0': 'fi', 'p3/0': 'kr', 'p7/0': 'ad', 'p5/1': 'vk', 'p1/1': 'ms', jelinek: 'je', 'p0/0': 'bm', ines: 'in', tiago: 'ti', denis: 'dn', guest: 'gm', guestM: 'gm', guestW: 'gw',
  fire1: 'f1', fire2: 'f2', zdenav: 'zd', standa: 'st', mug: 'mg', hood: 'mg', alena: 'al', zbynek: 'zb', kveta: 'kt', lucie: 'lu', maty: 'mq', jitka: 'ji', lubos: 'lb', oksana: 'ok', filip: 'fl', dusan: 'du', karel: 'kl', eliska: 'gw',
  vojak: 'vj', reditelka: 'rd', doktor: 'dr', vesta: 'vs', predak: 'x4', ridicb: 'x3', ivana: 't5',
  radio: 'r1', radioz: 'r2', region: 'r3', tv: 'r1', tvz: 'r2', hokej: 'r3', pocasi: 'r4', mega: 'f1', dispecink: 'r2', tillm: 'g2', tillz: 'h2', gm: 'g1', gw: 'h1', dan: 'g2'
};
const GEN = { m: ['g1', 'g2'], w: ['h1', 'h2'] }, hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
X.hash = hash; X.GEN = GEN;
/* kolemjdoucí nemají vlastní nahrávky: dostanou jeden ze dvou obecných hlasů a každý trochu jinou výšku */
X.kdo = (k, sex) => { k = String(k || ''); const v = KDO[k] || KDO[k.split('/')[0]]; if (v) return { v, s: V[v].s, r: 1 }; const s = sex === 'w' || sex === 'm' ? sex : null; if (!k || !s) return null; const h = hash(k + 'hlas'), G = GEN[s]; return { v: G[h % G.length], s, r: .93 + (h >>> 4) % 15 / 100 }; };

/* ---------- z textu na obrazovce na kusy řeči ---------- */
/* přímá řeč z textu: v češtině „…“, v angličtině “…” */
X.reci = (s, lg) => { const out = [], re = lg === 'en' ? /“([^”]*)(?:”|$)/g : /„([^“]*)(?:“|$)/g; let m; while (m = re.exec(s)) if (/\p{L}/u.test(m[1])) out.push({ t: m[1].trim(), i: m.index + 1, n: m[1].length }); return out; };
/* věty, krátké se spojí s další, aby zněly přirozeně */
X.kusy = q => {
  const cut = [], re = /([.!?…]+["”“]?|:)\s+/g, out = []; let m, a = 0;
  while (m = re.exec(q)) { const e = m.index + m[0].length, n = q[e] || '', b = q[m.index - 1] || ''; if (m[1] === ':') { if (/^[^.!?…]*[\d(]/.test(q.slice(e))) cut.push(-e); continue; } if (!/[\p{Lu}\d„“"–(]/u.test(n) || /^\.$/.test(m[1]) && (/\d/.test(b) || /(?:^|\s)(?:Dr|Mr|Mrs|Ms|St|č|sv)$/.test(q.slice(0, m.index)))) continue; cut.push(e); }
  for (const c of cut) { const e = Math.abs(c); if (c < 0 || q.slice(a, e).trim().length >= 26) { out.push(q.slice(a, e)); a = e; } }
  const z = q.slice(a); if (z.trim()) { if (out.length && z.trim().length < 16 && !/\d/.test(z)) out[out.length - 1] += z; else out.push(z); } return out;
};
X.norm = s => { const q = s.trim(); return q.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + (/\?["”“]?$/.test(q) ? '?' : ''); };
root.Hlas = X; if (typeof module !== 'undefined') { module.exports = X; return; }

/* ---------- nahrávky: hl_seznam.js ví, co je namluvené (otisky a délky vět), hl_<jazyk>_<hlas>.ogg drží zvuk, věta za větou; hlas může mít víc sad: mk a mk.m ---------- */
const P = {}, CEK = {}, IDX = {}, B = new Map(); let AC = null, K = null; const now = () => AC.currentTime, jaz = () => Lang.cur === 'en' ? 'en' : 'cs', cl = (x, a, b) => Math.max(a, Math.min(b, x));
const bajty = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
/* seznam: pro každý hlas otisky vět ve stejném pořadí jako nahrávky; obráceně z otisku na hlasy */
function idx(lg) { if (IDX[lg]) return IDX[lg]; const S = root.HLASY && root.HLASY[lg]; if (!S) return null; const M = new Map(); for (const p in S) { const v = p.split('.')[0], u = new Uint32Array(bajty(S[p][0]).buffer); for (let i = 0; i < u.length; i++) { const q = M.get(u[i]); if (q) q.push(v, i, p); else M.set(u[i], [v, i, p]); } } return IDX[lg] = M; }
const nacti = X.nacti = (lg, v) => P[lg + v] ? Promise.resolve() : CEK[lg + v] || (CEK[lg + v] = SOUBOR('hl_' + lg + '_' + v + '.ogg', null, true).then(b => { const d = new Uint16Array(bajty(root.HLASY[lg][v][1]).buffer), o = new Uint32Array(d.length + 1); for (let i = 0; i < d.length; i++) o[i + 1] = o[i] + d[i]; P[lg + v] = { o, b: new Uint8Array(b) }; }).catch(e => { setTimeout(() => { delete CEK[lg + v]; }, 9000); throw e; }));
/* kdo stojí poblízku, toho hlas se připraví předem; sada .m jsou věty jen pro hru na měsíc */
X.sady = [''];
X.priprav = (k, sex) => { const w = X.kdo(k, sex), S = root.HLASY && root.HLASY[jaz()]; if (w && S && X.mod === 1) for (const p of X.sady) if (S[w.v + p]) nacti(jaz(), w.v + p).catch(() => {}); };
/* jedna věta: rozbalená nahrávka a průběh hlasitosti po dvaceti milisekundách pro pohyb úst */
async function zvuk(lg, v, i) {
  const id = lg + v + i, z = B.get(id); if (z) { B.delete(id); B.set(id, z); return z; } await nacti(lg, v); const q = P[lg + v], b = await AC.decodeAudioData(q.b.slice(q.o[i], q.o[i + 1]).buffer), d = b.getChannelData(0), n = Math.floor(b.sampleRate * .02), e = new Float32Array(Math.ceil(d.length / n)); let m = 1e-4;
  for (let j = 0; j < e.length; j++) { let a = 0, c = 0; for (let k = j * n; k < d.length && k < (j + 1) * n; k += 3) { a += d[k] * d[k]; c++; } e[j] = Math.sqrt(a / Math.max(1, c)); if (e[j] > m) m = e[j]; } for (let j = 0; j < e.length; j++) e[j] = Math.min(1, e[j] / m * 1.15);
  const r = { b, e }; B.set(id, r); if (B.size > 40) B.delete(B.keys().next().value); return r;
}

/* ---------- co zazní: rozdělí text na řeč a vyprávění a ke každé větě najde nahrávku ---------- */
const VYS = { m: 105, w: 178 };
X.plan = (text, k, sex, lj, hl) => {
  const lg = lj || jaz(), M = idx(lg); if (!M) return null; const w = hl ? { v: hl, s: V[hl].s, r: 1 } : X.kdo(k, sex), L = [], R = X.reci(text, lg); let i = 0, n = 0;
  for (const q of R) {
    if (q.i > i) L.push({ i0: i, i1: q.i, d: (q.i - i) / 62 }); let j = q.i; const raw = text.slice(q.i, q.i + q.n), lead = raw.length - raw.trimStart().length; j += lead;
    for (const c of X.kusy(q.t)) { const g = M.get(hash(X.norm(c))), seg = { i0: j, i1: j + c.length, d: c.trim().length / 24, r: 1 }; j += c.length; if (g) { let v = null, a = 0; if (w) for (let z = 0; z < g.length; z += 3) if (g[z] === w.v) { v = g[z + 2]; a = g[z + 1]; seg.r = w.r; }
      if (!v) { let best = -1; for (let z = 0; z < g.length; z += 3) { const o = V[g[z]], obec = /^[gh]\d$/.test(g[z]), sx = w ? w.s : sex; let sc = (sx ? o.s === sx ? 4 : -9 : 2) + (w && !w.r ? 0 : obec ? 1 : 0) + (hash(g[z] + (k || text)) % 97) / 100; if (!w && !obec) sc += 1.5; if (sc > best) { best = sc; v = g[z + 2]; a = g[z + 1]; } } if (v && w && w.r !== 1) seg.r = w.r; }
      if (v) { seg.v = v; seg.n = a; n++; } } L.push(seg); }
    i = q.i + q.n;
  }
  if (i < text.length) L.push({ i0: i, i1: text.length, d: (text.length - i) / 62 }); return n ? { L, lg, n } : null;
};

/* ---------- přehrávání; na každém kanálu mluví nejvýš jeden ---------- */
/* o: k mluvčí, sex, at místo (pole nebo funkce), fx tel | radio | mega | tv, v hlasitost, ch kanál, kon co po konci */
const CH = X.CH = {};
X.rekni = (text, o) => {
  if (X.mod !== 1 || !AC || AC.state !== 'running') return null; const pl = X.plan(text, o.k, o.sex, o.lg, o.hlas); if (!pl) return null; const ch = o.ch || 'lidi'; if (CH[ch]) CH[ch].stop(.05);
  const h = CH[ch] = { L: pl.L, o, ceka: true, S: [], t0: 0, dur: 0, k: o.k };
  h.stop = f => { if (h.dead) return; h.dead = true; for (const z of h.S) { try { z.g.gain.cancelScheduledValues(now()); z.g.gain.setTargetAtTime(0, now(), f || .04); z.s.stop(now() + (f || .04) * 5); } catch (e) { /* už dozněl */ } } if (CH[ch] === h) delete CH[ch]; };
  h.bezi = () => !h.dead && (h.ceka || now() < h.t0 + h.dur); h.cas = () => h.ceka ? -1 : now() - h.t0;
  /* kolik písmen už má být vidět a jestli se zrovna mluví */
  h.pos = () => { const t = h.cas(); if (t < 0) return 0; for (const s of h.L) if (t < s.t + s.d) return t < s.t ? s.i0 : s.i0 + (s.i1 - s.i0) * cl((t - s.t) / s.d * 1.06 + .03, 0, 1); return 1e9; };
  h.mluvi = () => { const t = h.cas(); for (const s of h.L) if (s.z && t >= s.t && t < s.t + s.d) return s; return null; };
  h.uroven = () => { const s = h.mluvi(); return s ? s.z.e[Math.floor((h.cas() - s.t) * s.r * 50)] || 0 : 0; };
  Promise.all(pl.L.map(s => s.v ? zvuk(pl.lg, s.v, s.n).then(z => { s.z = z; }) : 0)).then(() => {
    if (h.dead) return; let t = 0, last = null; h.t0 = now() + .03 + (o.za || 0) - (o.od || 0);
    for (const s of h.L) { if (s.z) { if (last === 'r') t += .2 + (s.i0 % 5) * .03; s.d = s.z.b.duration / s.r; } s.t = t; if (s.z) { const p = typeof o.at === 'function' ? o.at() : o.at, z = Zvuk.hlas(s.z.b, { at: p || undefined, v: (o.v || 1), r: s.r, kdy: h.t0 + t, fx: o.fx, ref: o.ref, pan: o.pan, lp: o.lp, dry: o.dry, vystup: o.vystup }); if (z) h.S.push(z); last = 'r'; } else last = 't'; t += s.d; }
    h.dur = t; h.ceka = false; X.kde(h);
  }).catch(() => { h.err = true; h.stop(); });
  return h;
};
/* mluvčí chodí, hlas jde s ním */
X.kde = h => { const a = h.o.at; if (typeof a !== 'function') return; const p = a(); if (p) for (const z of h.S) Zvuk.kam(z, p); };
let blT = 0; X.tick = (dt, near) => { for (const c in CH) { const h = CH[c]; if (h.bezi()) X.kde(h); else { h.dead = true; delete CH[c]; if (h.o.kon) h.o.kon(); } } if ((blT -= dt) < 0 && near) { blT = 1.3; for (const [k, s] of near()) X.priprav(k, s); } };
X.mlci = (ch, f) => { for (const c in CH) if (!ch || c === ch) CH[c].stop(f); };
/* kdo zrovna mluví a jak nahlas: pro ústa postavy */
X.usta = cid => { for (const c in CH) { const h = CH[c]; if (h.o.cid && !h.ceka && h.o.cid.includes(cid)) return h.uroven(); } return -1; };
X.init = (ac, kit) => { AC = ac; K = kit; void K; };
/* 1 namluvené hlasy, 3 jen mumlání, 2 čtený hlas počítače, 0 vypnuté */
X.mod = 1; try { const v = localStorage.getItem('blackout-hlas'); if (v !== null) X.mod = +v; } catch (e) { /* bez paměti */ }
X.nastav = v => { X.mod = v; if (v !== 1) X.mlci(); try { localStorage.setItem('blackout-hlas', v); } catch (e) { /* bez paměti */ } };
})(typeof window !== 'undefined' ? window : globalThis);
