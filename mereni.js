/* Měření plynulosti: kolik času zabrala která část snímku, kdy se hra zdržela a co to způsobilo.
   Běží pořád, proto dělá jen to nejnutnější. Co s tím tester uvidí (F3, F4, F6, F8 a zkouška výkonu), je v tester.js. */
(function () {
'use strict';
const ted = () => performance.now(), SEK = ['jine', 'pravidla', 'lide', 'auta', 'dum', 'svet', 'stavba', 'zvuk', 'texty', 'zrcatka', 'stiny', 'obraz', 'efekty', 'nahravani'], C = {}; SEK.forEach((k, i) => { C[k] = i; });
/* N = kolik posledních snímků se pamatuje; od KRES dál jde o kreslení, tam se umí měřit i čas grafické karty */
const n = SEK.length, KRES = C.zrcatka, ng = n - KRES, N = 900, A = new Float64Array(n), Z = [], F = () => new Float32Array(N);
const X = { SEK, C, KRES, N, n, ng, fr: -1, RAW: F(), CPU: F(), GPU: F().fill(-1), OBR: F(), TVA: F(), PRG: new Uint8Array(N), SE: new Float32Array(N * n), GS: new Float32Array(N * ng), typ: 16.7, LOG: [], SEC: [], MI: {}, LO: [], chyby: [], volani: 0, troj: 0, hz: 1e3, usek: '', gUmi: null, gOn: false, start: {} };

/* ---------- části snímku ---------- */
/* zac(k) začne část k, kon() se vrátí k té předchozí; čas vnořené části se té vnější nepočítá */
let cur = 0, tc = 0, i = 0, pl = false;
X.zac = k => { const t = ted(); A[cur] += t - tc; Z.push(cur); cur = k; tc = t; if (X.gOn && k >= KRES) kartaZac(k - KRES); };
X.kon = () => { const t = ted(); A[cur] += t - tc; cur = Z.pop() || 0; tc = t; if (X.gOn) { if (cur >= KRES) kartaZac(cur - KRES); else kartaKon(); } };
/* raw = kolik milisekund uplynulo od začátku minulého snímku, hraje = jestli se má nový snímek počítat */
X.zacni = (raw, hraje) => {
  if (pl) uzavri(raw); X.fr++; i = X.fr % N; A.fill(0); Z.length = 0; cur = 0; X.RAW[i] = X.CPU[i] = 0; X.GPU[i] = -1; X.GS.fill(0, i * ng, i * ng + ng); pl = hraje; tc = ted(); X.od = tc;
};
let obr0 = 0, tva0 = 0, prg0 = 0;
X.konci = () => {
  const t = ted(); A[cur] += t - tc; tc = t; kartaKon(); let s = 0; for (let k = 0; k < n; k++) { X.SE[i * n + k] = A[k]; s += A[k]; } X.CPU[i] = s; if (CEK.length) kartaPtej();
  const D = window.Dopredu, st = D && D.stat, pr = Gfx.R().info.programs.length; if (st) { const o = st.mb, v = st.mbT || 0; X.OBR[i] = o - obr0; X.TVA[i] = v - tva0; obr0 = o; tva0 = v; } X.PRG[i] = Math.min(255, Math.max(0, pr - prg0)); prg0 = pr;
};
/* pod oponou a v nabídkách se nic nepočítá */
X.vynech = () => { pl = false; kartaKon(); };

/* ---------- čas grafické karty ---------- */
/* Prohlížeč ho prozradí o pár snímků později. Ptá se, jen když je panel otevřený nebo běží zkouška výkonu. */
let EXT = null, gl = null, akt = false; const CEK = [], VOL = [];
X.karta = on => {
  if (on && X.gUmi === null) { gl = Gfx.R().getContext(); EXT = gl.getExtension('EXT_disjoint_timer_query_webgl2'); X.gUmi = !!EXT && gl.getQuery(EXT.TIME_ELAPSED_EXT, EXT.QUERY_COUNTER_BITS_EXT) > 0; }
  if (!on) kartaKon(); X.gOn = on && X.gUmi === true;
};
function kartaZac(k) { if (akt) gl.endQuery(EXT.TIME_ELAPSED_EXT); if (CEK.length > 160) { akt = false; return; } const q = VOL.pop() || gl.createQuery(); gl.beginQuery(EXT.TIME_ELAPSED_EXT, q); akt = true; CEK.push({ q, k, f: X.fr }); }
function kartaKon() { if (akt) { gl.endQuery(EXT.TIME_ELAPSED_EXT); akt = false; } }
function kartaPtej() {
  if (!gl.getQueryParameter(CEK[0].q, gl.QUERY_RESULT_AVAILABLE)) return; const zle = gl.getParameter(EXT.GPU_DISJOINT_EXT);
  while (CEK.length && gl.getQueryParameter(CEK[0].q, gl.QUERY_RESULT_AVAILABLE)) { const c = CEK.shift(), ms = gl.getQueryParameter(c.q, gl.QUERY_RESULT) / 1e6; VOL.push(c.q); if (zle || X.fr - c.f >= N || ms > 4000) continue; const j = c.f % N; X.GPU[j] = Math.max(0, X.GPU[j]) + ms; X.GS[j * ng + c.k] += ms; }
}

/* ---------- kde hráč je ---------- */
X.misto = () => { /* zkouška výkonu si místa pojmenuje sama */ if (X.usek) return X.usek; const g = window.__g, S = g && g.S; if (!S) return ''; if (S.car && S.car.in) return 'jizda'; const K = Mista.K; return K === 'byt' || K === 'dum' || K === 'mama' ? K : K === 'obch' ? 'obchod' : S.away ? 'venkov' : 'ulice'; };
/* paměť hry v MB. Prohlížeč, který ji nehlásí přesně, vrací pořád stejné číslo */
let p0 = 0, stejne = 0; X.pamet = () => { const m = performance.memory; return m ? m.usedJSHeapSize / 1e6 : 0; }; X.presna = () => p0 > 0 && stejne < 12;

/* ---------- uzavření snímku ---------- */
let stm = 0, stn = 0, stc = 0, stg = 0, stgn = 0, sts = 0; const SR = [];
function uzavri(raw) {
  X.RAW[i] = raw; if (raw > 5000) return; const cpu = X.CPU[i], k = X.misto();
  /* podle místa: kolik snímků, čas, rozložení po půl milisekundě a nejdelší snímek */
  const m = X.MI[k] || (X.MI[k] = { n: 0, t: 0, c: 0, g: 0, gn: 0, max: 0, H: new Uint32Array(400) }); m.n++; m.t += raw; m.c += cpu; m.H[Math.min(399, raw * 2 | 0)]++; if (raw > m.max) m.max = raw; const j = (X.fr - 4 + N) % N; if (X.fr > 4 && X.GPU[j] >= 0) { m.g += X.GPU[j]; m.gn++; stg += X.GPU[j]; stgn++; }
  SR.push(raw); if (SR.length === 30) { SR.sort((a, b) => a - b); X.typ = X.typ * .4 + SR[15] * .6; /* nejkratší obvyklý snímek prozradí, kolikrát za vteřinu kreslí obrazovka */ if (SR[15] > 3.5) X.hz = Math.min(X.hz, SR[15]); SR.length = 0; }
  stn++; sts += raw; stc += cpu; if (raw > stm) stm = raw;
  if (raw > 45 && raw > X.typ * 1.8) zasek(raw, cpu, k);
  if (sts > 1000) { const P = window.__g.P, h = X.pamet(), D = Dopredu.stat; if (h === p0) stejne++; else stejne = 0; p0 = h; X.SEC.push({ t: Math.round(X.od), f: Math.round(stn * 1000 / sts), m: Math.round(stm), c: r1(stc / stn), g: stgn ? r1(stg / stgn) : -1, h: Math.round(h), k: Math.round(D.karta + D.tvary), mi: k, x: Math.round(P.x), y: Math.round(P.y), z: Math.round(P.z), q: Gfx.q, r: Gfx.mer }); if (X.SEC.length > 900) X.SEC.shift(); stm = stn = stc = stg = stgn = sts = 0; }
}
const r1 = v => Math.round(v * 10) / 10;
/* zásek: snímek trval skoro dvakrát déle, než je teď obvyklé; zapíše se všechno, z čeho se pozná proč */
function zasek(raw, cpu, mi) {
  const P = window.__g.P, h = X.pamet(); X.LOG.push({ k: 'zasek', t: X.od, h: Date.now(), f: X.fr, raw: r1(raw), cpu: r1(cpu), s: Array.from(X.SE.subarray(i * n, i * n + n), r1), o: r1(X.OBR[i]), v: r1(X.TVA[i]), p: X.PRG[i], m: Math.round(h - p0), mi, x: r1(P.x), y: r1(P.y), z: r1(P.z), yaw: r1(P.yaw), d: X.volani, r: Math.round(X.troj) }); if (X.LOG.length > 300) X.LOG.shift();
}
/* jiná událost, která se hodí vidět mezi záseky: změna kvality, opona, chyba */
X.zapis = (k, o) => { X.LOG.push(Object.assign({ k, t: ted(), h: Date.now() }, o)); if (X.LOG.length > 300) X.LOG.shift(); };
X.karty = e => { const j = e.f % N; return X.fr - e.f < N && X.fr >= e.f ? Math.max(X.GPU[j], X.fr > e.f ? X.GPU[(j + 1) % N] : -1) : -1; };
X.nuluj = () => { X.MI = {}; X.LOG.length = X.SEC.length = 0; };

/* ---------- proč se hra zdržela ---------- */
/* Skripty mimo hlavní smyčku (rozbalování dat, ukládání) hlásí prohlížeč sám. */
try { new PerformanceObserver(l => { for (const e of l.getEntries()) { X.LO.push({ s: e.startTime, d: e.duration, L: (e.scripts || []).filter(q => q.duration > 4 && !/FrameRequestCallback/.test(q.invoker || q.name)).map(q => [(q.sourceFunctionName || q.invoker || q.name || '') + '', (q.sourceURL || '').split('/').pop().split('?')[0], Math.round(q.duration)]), st: e.styleAndLayoutStart ? e.startTime + e.duration - e.styleAndLayoutStart : 0 }); if (X.LO.length > 80) X.LO.shift(); } }).observe({ type: 'long-animation-frame', buffered: true }); } catch (e) { /* starší prohlížeč: důvod bude jen z měření hry */ }
const NAZ = { jine: 'hra', pravidla: 'pravidla hry', lide: 'lidé', auta: 'auta a fyzika', dum: 'dům a věci', svet: 'krajina', stavba: 'stavba obchodu', zvuk: 'zvuk', texty: 'texty a mapka', zrcatka: 'zrcátka', stiny: 'stíny', obraz: 'kreslení scény', efekty: 'efekty obrazu', nahravani: 'nahrávání do karty' }; X.NAZ = NAZ;
/* seznam [důvod, milisekundy], největší první */
X.duvody = e => {
  const L = [], mimo = e.raw - e.cpu; e.s.forEach((v, k) => { if (v > e.raw * .18 && v > 6) L.push([SEK[k] === 'obraz' && e.p ? 'příprava programů pro kartu' : (SEK[k] === 'obraz' || SEK[k] === 'nahravani' || SEK[k] === 'stiny') && e.o + e.v > 1 ? 'nahrávání do karty' : NAZ[SEK[k]], v]); });
  if (e.m < -40 && e.cpu > e.raw * .4) L.push(['úklid paměti', Math.max(5, e.cpu * .5)]);
  if (mimo > e.raw * .35) { const g = e.g >= 0 ? e.g : X.karty(e); let jine = null; for (const q of X.LO) if (q.s < e.t + e.raw && q.s + q.d > e.t) { for (const a of q.L) if (!jine || a[2] > jine[2]) jine = a; if (q.st > mimo * .5 && (!jine || q.st > jine[2])) jine = ['', '', q.st, 1]; }
    if (g > e.raw * .6) L.push(['grafická karta', g]); else if (jine && jine[2] > mimo * .3) L.push([jine[3] ? 'texty a mapka' : /index|inflate|DATA/.test(jine[1] + jine[0]) ? 'rozbalování dat' : 'jiný skript hry: ' + (jine[0] || jine[1]), jine[2]]); else L.push([g >= 0 ? 'prohlížeč nebo jiný program' : 'grafická karta nebo prohlížeč', mimo]); }
  return L.sort((a, b) => b[1] - a[1]);
};

/* ---------- chyby ---------- */
const chyba = (t, s) => { if (/ResizeObserver/.test(t)) return; const a = X.chyby.find(q => q.t === t); if (a) { a.n++; return; } X.chyby.push({ h: Date.now(), t: String(t).slice(0, 300), s: String(s || '').slice(0, 900), n: 1 }); if (X.chyby.length > 40) X.chyby.shift(); };
addEventListener('error', e => { if (e.message) chyba(e.message, e.error && e.error.stack || e.filename + ':' + e.lineno); }); addEventListener('unhandledrejection', e => { const r = e.reason; chyba(r && r.message || String(r), r && r.stack); });
{ const c = console.error; console.error = (...a) => { try { const e = a.find(q => q instanceof Error); chyba(a.map(q => q instanceof Error ? q.message : String(q)).join(' '), e && e.stack); } catch (x) { /* hlavně nic nerozbít */ } c.apply(console, a); }; }

/* ---------- kdo kolik času bere ---------- */
/* funkce, které hra volá každý snímek, se obalí měřením; seznam je podle částí */
const TAB = { pravidla: 'Sim.step', lide: 'Life.update Mama3D.update Rodina3D.update Vlak3D.update Vlak3D.seated Mesic3D.update Bozena3D.update People.breath Skola.update Sousede3D.update', auta: 'Drive.update Drive.models Auto.update Kufr.update Posadka.update Stopy.update Kam.car Kam.mix', dum: 'Dum.update Dum.odrazy Dum.lampyTu Extras.update Things.update TV.update Radio.update Ruce.update', svet: 'Mapa.update Snih.update Zavej3D.update Pumpa.update Prodejny.update', stavba: 'Interier.krok', zvuk: 'Zvuk.tick Hlas.tick Music.update AutoZvuk.update', texty: 'Zpravy.update Mapka.update Objev.update Udaje.update', obraz: 'Lod.update', nahravani: 'Dopredu.update' };
X.obal = () => { for (const s in TAB) for (const c of TAB[s].split(' ')) { const [o, f] = c.split('.'), O = window[o]; if (!O || typeof O[f] !== 'function' || O[f].bez) continue; const g = O[f], k = C[s], w = function (...a) { X.zac(k); try { return g.apply(this, a); } finally { X.kon(); } }; Object.assign(w, g); w.bez = g; O[f] = w; } };
window.Mereni = X;
})();
