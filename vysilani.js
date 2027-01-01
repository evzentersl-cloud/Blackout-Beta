/* Vysílání: co která stanice právě hraje. Program se řídí časem hry, denní dobou a tím, co se stalo; pokračuje, i když ho nikdo neladí.
   Texty jsou ve vys_data.js (vyrábí tools/vysilani.cjs), přijímač a zvuk v prijimac.js. Tady není žádná grafika ani zvuk. */
(function (root) {
'use strict';
const D = root.VYS || (typeof require !== 'undefined' ? require('./vys_data.js') : null), X = {}; let K = null;
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), LG = () => root.Lang && root.Lang.cur === 'en' ? 'en' : 'cs';
X.bind = k => { K = k; }; X.init = S => { G(S); };
/* f kmitočet, b pásmo, q síla signálu; krátké vlny jsou v megahertzech */
const STA = X.STA = {
  pir: { n: 'Hlas noci', f: 88.2, b: 'fm', q: .55 }, roz: { n: 'Rozhlas', f: 94.6, b: 'fm', q: 1 }, reg: { n: 'Rádio Podlesí', f: 98.1, b: 'fm', q: .86 }, aut: { n: 'Hit nonstop', f: 101.7, b: 'fm', q: .8 },
  ham: { n: 'Radioamatéři', f: 3.75, b: 'kv', q: .7 }, cis: { n: 'Neznámá stanice', f: 5.3, b: 'kv', q: .55 }, pol: { n: 'Polskie Fale', f: 6.1, b: 'kv', q: .75 }, nem: { n: 'Radio Mitte', f: 7.2, b: 'kv', q: .85 }, slo: { n: 'Slovenské vlny', f: 9.4, b: 'kv', q: .7 }, sve: { n: 'World Service', f: 11.8, b: 'kv', q: .75 }
};
const PAS = X.PAS = { fm: { n: 'VKV', a: 87.5, b: 108, k: .1, u: 'MHz' }, kv: { n: 'Krátké vlny', a: 3, b: 12, k: .05, u: 'MHz' } };
const HUD = X.HUD = { vltava: ['Bedřich Smetana: Vltava', 55], largo: ['Antonín Dvořák: Largo', 68], ticha: ['Tichá noc', 47], kanon: ['Johann Pachelbel: Kánon', 66], gymno: ['Erik Satie: Gymnopédie', 51], jitro: ['Edvard Grieg: Jitro', 44], ukol: ['Johannes Brahms: Ukolébavka', 37], elis: ['Ludwig van Beethoven: Pro Elišku', 37], polka: ['Podleská polka', 52], valcik: ['Valčík od potoka', 35], trampska: ['Zadní cestou', 40], hit1: ['Neonové město', 49], hit2: ['Páteční disko', 48], hit3: ['Zůstaň do rána', 55], zpravy: ['', 5.4], podlesi: ['', 3.4], automat: ['', 2.8], svetova: ['', 7.2], sousedi: ['', 6.4], cisla: ['', 11.3] };
const G = S => S.rad || (S.rad = { on: 0, f: 94.6, b: 'fm', v: .8, ch: 35, h: {}, vi: {}, st: {} }); X.get = G;
const hour = S => K.hour(S), den = S => K.day(S), off = S => S.t >= 0 && !S.back, MES = S => S.mes || null, D0 = (d, h) => (d - 1) * 1440 + h * 60 - 1062;
/* měsíc: 1 = krátký návrat osmého dne, 2 = dodávka podle plánu */
const mesOn = S => S.mes && off(S) ? S.mes.on || 0 : 0;

/* ---------- kdo zrovna vysílá ---------- */
X.vysila = (S, id) => {
  const h = hour(S), t = S.t, z = !off(S) && t > 0 || mesOn(S) === 1;
  if (id === 'roz') return !(t >= 0 && t < .45);
  if (id === 'reg') return t < 0 || z || t < 97 || t > 2350 && (h >= 7 && h < 9 || h >= 17 && h < 19);
  if (id === 'aut') return t < 0 || z || t < 215;
  if (id === 'pir') return S.flags.pirat !== 3 && off(S) && t > 1560 && (h >= 20 || h < 2 || S.flags.pirat === 2 && h >= 18);
  if (id === 'cis') return off(S) && t > 1500 && h >= 22 && h < 23;
  if (id === 'ham') return t > 100;
  return t < 0 ? 0 : h >= 16 || h < 9;
};
/* síla příjmu 0 až 1; m = { sklep, byt, auto, dalka 0..1, drat } */
X.prijem = (S, id, m) => {
  const s = STA[id]; if (!X.vysila(S, id)) return 0; let q = s.q; m = m || {}; const h = hour(S), noc = cl(h < 12 ? (8.5 - h) / 2 : (h - 16) / 2.5, 0, 1);
  if (s.b === 'fm') { q *= m.sklep ? .22 : m.byt ? .9 : 1; if (id !== 'roz') q *= 1 - .25 * (m.dalka || 0); if (id === 'pir') q *= m.byt ? 1 : .8; }
  else q *= (.3 + .7 * noc) * (m.sklep ? .1 : m.byt ? .72 : 1) * (m.drat ? 1.5 : 1);
  return cl(q, 0, 1);
};
/* co je na daném kmitočtu slyšet: nejsilnější stanice a jak přesně je naladěná */
X.naladit = (S, b, f, m) => { let r = null; const w = b === 'fm' ? .19 : .11; for (const id in STA) { const s = STA[id]; if (s.b !== b) continue; const d = Math.abs(s.f - f); if (d >= w) continue; const p = X.prijem(S, id, m), q = p * (1 - Math.pow(d / w, 1.6)); if (p > .03 && (!r || q > r.q)) r = { id, q, p, d: s.f - f }; } return r; };
X.dalsiStanice = (S, b, f, m, sm) => { const L = Object.keys(STA).filter(i => STA[i].b === b && X.prijem(S, i, m) > .16).map(i => STA[i].f).sort((a, c) => a - c); if (!L.length) return f; const e = PAS[b].k * .6; if (sm < 0) { const q = L.filter(x => x < f - e); return q.length ? q[q.length - 1] : L[L.length - 1]; } const q = L.filter(x => x > f + e); return q.length ? q[0] : L[0]; };

/* ---------- výběr pořadů ---------- */
const CIZ = { en1: 'en', de1: 'de', pl1: 'pl', sk1: 'sk' }, PO = D.P.map(p => ({ st: p[0], typ: p[1], id: p[2], a: p[3], b: p[4], k: p[5], L: p[6] })), BY = {}; for (const p of PO) BY[p.id] = p; X.PO = PO; X.BY = BY;
const slova = (n, d) => Math.max(1.6, n.length / 15) + (d || .35);
/* úsek řeči: v hlas, t co zazní, lg jazyk nahrávky, x co se ukáže */
const rec = (q, p) => { const c = CIZ[q[0]], lg = c || LG(), t = c ? q[1] : lg === 'en' ? q[2] : q[1]; return { r: 1, v: q[0], lg, t, x: c ? LG() === 'en' ? q[2] : q[3] || q[1] : t, o: c && c !== LG() ? 1 : 0, d: slova(t), p: p ? p.id : '' }; };
const hud = (id, d, vol) => ({ m: id, d: Math.min(d || 99, HUD[id][1]), v: vol || 1 }), ticho = d => ({ s: 1, d });
/* co hráč s domem udělal, a rozhlas o tom ví */
const dd = (S, id) => S.deeds.some(q => q.id === id), MESK = { mKamna: S => S.mes.kam === 2, mNoc: S => dd(S, 'm_noc'), mHodina: S => dd(S, 'm_hodina'), mPec: S => dd(S, 'm_pec'), mPorod: S => S.mes.porod > 0, mListky: S => dd(S, 'm_listky'), mLisabon: S => dd(S, 'm_lisabon'), mSklep: S => dd(S, 'm_retez') };
const klic = (S, k) => { const m = S.mam, r = G(S), z = m && root.Mama && root.Mama.need ? !!root.Mama.need(S) : false;
  if (k === 'mama') return r.vzk && S.t > r.vzk + 90 && S.t < r.vzk + 1400; if (k === 'mamaOk' || k === 'mamaZle') return r.vzk && S.t > r.vzk + 700 && m && m.at === 'home' && (k === 'mamaZle') === z;
  if (k[0] === 'm' && MESK[k]) return !!S.mes && MESK[k](S);
  if (k === 'pirObrat') return S.flags.pirat === 2; if (k === 'hamMamaOk' || k === 'hamMamaZle') return S.t > 700 && m && m.at === 'home' && (k === 'hamMamaZle') === z; return false; };
/* zpet=1 po týdnu, zpet=2 po měsíci */
const plati = (S, p) => p.k.klic ? klic(S, p.k.klic) && (!p.b || S.t >= p.a && S.t < p.b) : p.k.zpet ? S.t > 0 && !off(S) && (p.k.zpet === '2') === !!S.mes && (p.k.zpet === '1' || S.t >= p.a && S.t < p.b) : S.t >= p.a && S.t < p.b && (off(S) || S.t < 0) && !(p.id[0] === 'i' && S.flags.pirat === 2);
/* n pořadů daného druhu: co ještě nezaznělo, má přednost, nic se neopakuje dřív než za z minut hry */
function vyber(S, m, st, typ, n, z, od) { const L = PO.filter(p => p.st === st && typ.includes(p.typ) && plati(S, p) && !(m.n[p.id] > S.t - (z || 240))); L.sort((a, b) => (m.n[a.id] === undefined ? -1 : m.n[a.id]) - (m.n[b.id] === undefined ? -1 : m.n[b.id]) || (od ? a.a - b.a : b.a - a.a) || (a.id < b.id ? -1 : 1)); const o = L.slice(0, n); for (const p of o) m.n[p.id] = S.t; return o; }
const cti = p => p.L.map(q => rec(q, p)), konec = (a, p) => { if (a.length) a[a.length - 1].k = p.id; return a; }, blok = p => konec(cti(p), p);
const los = (m, L) => { m.z = (m.z * 48271 + 11) % 2147483647; let id = L[m.z % L.length]; if (id === m.lm && L.length > 1) id = L[(L.indexOf(id) + 1) % L.length]; return m.lm = id; };
/* rozpis dodávek: osm skupin, jak ho čte moderátorka; po naší skupině se to zapíše */
const rozpis = S => { const M = root.Mesic, d = den(S); if (!M || !M.PLAN[d] || d > 25) return []; const o = [rec(['r2', ...D.RO[0]])]; for (let g = 0; g < 8; g++) { o.push(rec(['r2', ...D.SK[M.SKUP[g]]])); for (const [a, b] of M.radek(d, g)) { const q = D.IN[a + '-' + b]; if (q) o.push(rec(['r2', ...q])); } if (g === 2) o[o.length - 1].k = 'rozpis'; } return [...o, rec(['r2', ...D.RO[1]])]; };
/* škola na vlnách: ve všední dny v deset */
const vsedni = d => (d - 1) % 7 < 4 || (d - 1) % 7 === 6;
function roz(S, m) {
  const h = Math.floor(hour(S)), t = S.t, o = [], noc = h >= 22 || h < 5; if (t >= 0 && t < 13) { if (!m.uv) { m.uv = 1; return [ticho(2.2), hud('kanon', 9, .8)]; } const p = vyber(S, m, 'roz', ['zpr'], 1, 30, 1); return p.length ? [...blok(p[0]), hud('kanon', 16, .8)] : [hud('largo', 22, .8)]; }
  if (m.hned) { const n = m.hned; m.hned = 0; m.hr = h; const Z = PO.filter(p => p.st === 'roz' && p.k.h === String(n)); for (const p of Z) m.n[p.id] = S.t; return [{ pip: 1, d: 5.2 }, ...Z.flatMap(blok), hud(n === 4 ? 'vltava' : n === 2 ? 'largo' : 'kanon', n === 4 ? 55 : 20, .9)]; }
  if (S.mes && h === 10 && m.sko !== den(S) && den(S) >= 9 && vsedni(den(S)) && off(S)) { const p = vyber(S, m, 'roz', ['sko'], 1, 1200); m.sko = den(S); m.hr = h; if (p.length) return [{ pip: 1, d: 5.2 }, hud('elis', 9), ...blok(p[0]), hud('elis', 24, .8)]; }
  /* rozpis se čte v šest, ve dvanáct a v osmnáct; když zrovna běžel dlouhý pořad, hned po něm */
  if (S.mes && off(S) && den(S) >= 16 && h % 6 < 2 && h > 5) { const k = den(S) * 4 + Math.floor(h / 6); if (m.roz !== k) { m.roz = k; const R = rozpis(S); if (R.length) return [{ pip: 1, d: 5.2 }, ...R]; } }
  if (m.hr !== h || t >= 13 && !m.prvni && off(S)) {
    m.hr = h; const v = (h + den(S)) % 2 ? 'r1' : 'r2', po = vyber(S, m, 'roz', ['poc'], 1, 300), Z = vyber(S, m, 'roz', ['zpr'], !m.prvni && off(S) ? 3 : 2, 300); if (off(S)) m.prvni = 1;
    if (Z.length || po.length) { o.push({ pip: 1, d: 5.2 }, rec([v, D.HC[h] + ' Rozhlas, zprávy.', D.HE[h] + ' Radio news.']), hud('zpravy', 5.4)); for (const p of Z) o.push(...blok(p)); for (const p of po) o.push(...blok(p)); o.push(ticho(.5)); if (off(S) && t > 40) o.push(...vyber(S, m, 'roz', ['zne'], 1, 60).flatMap(blok)); return o; }
  }
  const d = den(S); if (h >= 18 && h < 21 && m.poh !== d && off(S)) { const p = vyber(S, m, 'roz', ['poh'], 1, 9999); if (p.length) { m.poh = d; return [hud('ukol', 12), ...blok(p[0]), hud('ukol', 20)]; } }
  if (h >= 5 && h < 9 && m.ran !== d && t > 400) { const p = vyber(S, m, 'roz', ['ran'], 1, 2000); if (p.length) { m.ran = d; return [...blok(p[0]), hud('jitro', 34)]; } }
  if (noc) { m.k++; const p = m.k % 2 ? vyber(S, m, 'roz', ['noc'], 1, 420) : []; return [...p.flatMap(blok), hud(los(m, ['gymno', 'largo', 'elis', 'ticha']), 48, .85)]; }
  m.k++; const c = m.k % 4, vz = PO.filter(p => p.k.klic && p.st === 'roz' && plati(S, p) && m.n[p.id] === undefined); if (vz.length) { m.n[vz[0].id] = S.t; return blok(vz[0]); }
  if (!off(S)) return [hud(los(m, ['vltava', 'kanon', 'jitro', 'elis']), 40)];
  const brzy = t < 400, KL = ['vltava', 'kanon', 'largo', 'gymno', 'elis', 'ticha']; let p = c === 1 ? vyber(S, m, 'roz', ['roz'], 1, 1300) : c === 2 ? vyber(S, m, 'roz', ['vzk'], 2, 900) : c === 3 ? vyber(S, m, 'roz', ['zpr'], brzy ? 2 : 1, brzy ? 45 : 170) : []; if (!p.length) p = vyber(S, m, 'roz', ['slu'], 1, 1200); if (!p.length) p = vyber(S, m, 'roz', ['zpr'], 1, brzy ? 45 : 170);
  return [...p.flatMap(blok), hud(los(m, KL), brzy ? 12 : 20, .9)];
}
function reg(S, m) {
  if (S.t > 88 && S.t < 97 && !m.kon) { m.kon = 1; m.n.a_6 = S.t; const L = blok(BY.a_6); L[0].usek = 1; return [...L, { s: 1, d: 900, ven: 1 }]; }
  const p = vyber(S, m, 'reg', ['mlu'], 1, S.t < 97 ? 60 : 380, S.t < 97 && S.t >= 0); m.k++; return [...(m.k % 3 === 1 ? [hud('podlesi')] : []), ...p.flatMap(blok), hud(los(m, ['polka', 'trampska', 'valcik']), S.t < 97 && S.t > 0 ? 20 : 34)];
}
const aut = (S, m) => { const p = m.k++ % 2 ? [] : vyber(S, m, 'aut', ['zne'], 1, 8); return [...(p.length ? [hud('automat')] : []), ...p.flatMap(blok), hud(los(m, ['hit1', 'hit2', 'hit3']))]; };
const pir = (S, m) => { const p = vyber(S, m, 'pir', ['mlu'], 1, 50); return p.length ? [...blok(p[0]), ticho(2.5 + (m.k++ % 3) * 2)] : [ticho(9)]; };
const cizi = (S, m, id) => { const p = vyber(S, m, id, ['cis'], 1, 100); return p.length ? [hud(id === 'sve' ? 'svetova' : 'sousedi'), ...blok(p[0]), hud(['gymno', 'kanon', 'elis'][m.k++ % 3], 16, .8)] : [hud(los(m, ['kanon', 'elis', 'gymno', 'largo']), 30, .8)]; };
const ham = (S, m) => { const p = vyber(S, m, 'ham', ['ham'], 1, 200); return p.length ? [{ kl: 1, d: .25 }, ...blok(p[0]), { kl: 1, d: .25 }, ticho(4 + (m.k++ % 4) * 3)] : [ticho(12)]; };
/* číselná stanice: tři číslice zámku na skříni v krytu */
X.kod = S => { const n = (S.seed0 || S.p && Math.floor(S.p.waterHi * 7919) || 7) >>> 0; return [1 + n % 9, Math.floor(n / 9) % 10, Math.floor(n / 90) % 10]; };
const cis = (S, m) => { const c = X.kod(S), n = i => rec(['rc', D.CC[i], D.CE[i]]), o = [hud('cisla'), ...cti(BY.c_0)]; for (let k = 0; k < 3; k++) { for (const i of c) o.push(n(i)); o.push(ticho(1.1)); } o.push(rec(['rc', 'Konec.', 'End.']), ticho(5)); o[o.length - 2].k = 'cislo'; void m; return o; };
const PRG = { roz, reg, aut, pir, ham, cis, sve: cizi, nem: cizi, pol: cizi, slo: cizi };

/* ---------- běh stanic ---------- */
let RT = {}; X.znovu = () => { RT = {}; }; const st = id => RT[id] || (RT[id] = { q: [], i: 0, e: 0, m: { n: {}, k: 0, hr: -1, z: 7 + id.charCodeAt(0) * 91 + id.charCodeAt(1) } }); X.st = st;
/* posune stanici o dt skutečných vteřin; vrací její stav: q fronta, i úsek, e kolik z něj uběhlo */
/* zlomové okamžiky měsíce přeruší, co se zrovna hraje */
const ZL = [D0(8, 17.7), D0(8, 17.7) + 37, D0(16, 18), D0(29, 22)];
X.krok = (S, id, dt) => { const r = st(id), t = S.t; if (id === 'roz' && S.mes) { let z = 0; for (const x of ZL) if (t >= x) z++; if (r.m.zl === undefined) r.m.zl = z; else if (z > r.m.zl) { r.m.zl = z; if (t - ZL[z - 1] < 20) { r.m.hned = z; r.q = []; r.i = r.e = 0; } } } if (r.t !== undefined && Math.abs(t - r.t) > 25) { r.q = []; r.i = r.e = 0; } r.t = t; for (let g = 0; g < 60; g++) { if (r.i >= r.q.length) { if (r.i && r.q.length) r.e = 0; r.q = PRG[id](S, r.m, id); r.i = 0; r.e = 0; r.c = (r.c || 0) + 1; if (!r.q.length) r.q = [ticho(5)]; } const s = r.q[r.i]; if (r.e + dt < s.d) { r.e += dt; return r; } dt -= s.d - r.e; r.e = 0; r.i++; } return r; };

/* zprávy hned: když hráč požádá souseda, ať pustí rádio, nečeká se na celou hodinu */
X.hned = S => { const r = st('roz'), Z = vyber(S, r.m, 'roz', ['zpr'], 2, 200); if (!Z.length) Z.push(...vyber(S, r.m, 'roz', ['zpr'], 2, 10)); r.m.prvni = 1; r.q = [...Z.flatMap(blok), ...vyber(S, r.m, 'roz', ['poc'], 1, 100).flatMap(blok), hud('kanon', 14, .9)]; r.i = 0; r.e = 0; r.t = S.t; return Z.map(p => p.id); };

/* ---------- co si z toho hráč odnese ---------- */
const VI = X.VI = {
  linky: 'Rozhlas: tísňové linky jen kvůli životu a zdraví.', voda: 'Rozhlas: nahoře přestane téct voda během minut. Napustit vanu a hrnce.', hotovost: 'Rozhlas: obchody berou jen hotovost.', kontakt: 'Rozhlas: kontaktní místo poznám podle hasičů, stanu a agregátu.', signal: 'Rozhlas: vysílače drží jen na baterie. Domluvit se s rodinou, dokud síť jde.',
  cisterna: 'Rozhlas: cisterna jezdí na sídliště každý den dopoledne a stojí do sedmi večer.', tyden: 'Rozhlas: oprava potrvá asi týden.', zachod: 'Rozhlas: do záchodu pytel a stelivo, pitnou vodou nesplachovat.', soused: 'Rozhlas: zaklepat na lidi, kteří bydlí sami. Voda, teplo, léky.', co: 'Rozhlas: gril, vařič ani centrála nepatří dovnitř. Bolest hlavy znamená jít hned ven.',
  vanice: 'Rozhlas: v pátek nad ránem přijde vánice. Vodu, dřevo a léky si zajistit do čtvrtka večer.', fama: 'Rozhlas: voda z cisteren je v pořádku, řidič ukáže rozbor.', teplo: 'Rozhlas: všichni do jedné místnosti, utěsnit dveře, víc tenkých vrstev.', pravidla: 'Rozhlas: před návratem proudu vypnout sporák, bojler a topení. Nechat jedno světlo.', obleva: 'Rozhlas: přijde obleva, ledovka a prasklé trubky. Najít hlavní uzávěr vody.', dnes: 'Rozhlas: proud se může vrátit dnes večer.',
  podruhe: 'Rozhlas: síť spadla podruhé, shořely dva transformátory. Počítat s týdny, ne se dny.', tydny: 'Rozhlas: spočítat jídlo, léky, svíčky a dřevo. Rozdělit na lidi a dny.', ruce: 'Rozhlas: největší hrozbou druhého týdne jsou špinavé ruce. U každého záchodu voda a mýdlo.', listky: 'Rozhlas: jídlo na lístky, výdejny 9 až 12 a 14 až 17. Ztracený lístek vymění jen jednou.', utociste: 'Rozhlas: školy s vlastní kotelnou jsou útočiště. Teplo, lehátko, polévka, lékař.', topeni: 'Rozhlas: před mrazem vypustit topení, jinak ho led roztrhne.',
  mraz: 'Rozhlas: v mrazu nezůstávat v bytě sám. Dvacet lidí hřeje jako velký přímotop.', vesty: 'Rozhlas: přednostní připojení neexistuje. Chtít průkaz a zavolat sousedy.', hlasic: 'Rozhlas: kamna potřebují rouru ven a hlásič oxidu uhelnatého.', omrzliny: 'Rozhlas: omrzliny netřít. Kdo se přestal klepat a je zmatený, potřebuje hned lékaře.', trafo: 'Rozhlas: v Bavorsku mají náhradní transformátor. Váží dvě stě tun.', noc: 'Rozhlas: dnes v osm večer zaklepat na všechny dveře v domě.', chripka: 'Rozhlas: nemocné oddělit, vlastní hrnek, větrat dvakrát denně pět minut.',
  skupiny: 'Rozhlas: proud po skupinách, dvě hodiny denně. Rozpis čtou v šest, ve dvanáct a v osmnáct.', kilowatt: 'Rozhlas: jeden kilowatt na byt. Konvice bere dva, přímotop taky.', trafo2: 'Rozhlas: transformátor je na cestě. Říkají mu Božena.', les: 'Rozhlas: padlé stromy s modrým pruhem se smějí odvézt. Nikdy nechodit sám.', cerny: 'Rozhlas: přídělové lístky pod rukou jsou kradené.', unava: 'Rozhlas: ve třetím týdnu pomáhá řád. Jedna práce, jeden rozhovor, jedna radost.', trafo3: 'Rozhlas: Božena přejela hranici.', posta: 'Rozhlas: vojáci roznášejí dopisy. Známka není potřeba.',
  sklepv: 'Rozhlas: před oblevou zvednout věci ve sklepě ze země. Do vody jen s vypnutým jističem.', uzaver: 'Rozhlas: praskla trubka? Uzávěr, jistič a teprve potom hadr.', trafo4: 'Rozhlas: Božena je dvanáct kilometrů od rozvodny.', odpad: 'Rozhlas: popeláři zase jezdí.', voda2: 'Rozhlas: vodu z kohoutku nechat chvíli téct a převařovat.', soused2: 'Rozhlas: na souseda, který bere moc proudu, nejdřív zaklepat a zeptat se proč.', trafo5: 'Rozhlas: Božena stojí na místě, teď ji plní olejem.', odskodne: 'Rozhlas: odškodné za dny pod deset stupňů. Formulář je na výdejně.', trafo6: 'Rozhlas: Božena dostala poprvé napětí.', zitra: 'Rozhlas: zítra v deset večer se nemá zhasnout. Předtím vypnout sporák, topení a pračku.',
  mrazr: 'Lékař v rozhlase: dokud se člověk klepe, tělo topí. Suché oblečení, sladký čaj a druhý člověk pod deku.', proc2: 'Rozhlas: za dvě hodiny vychladne lednice, nabije se telefon a uvaří se na celý den.', voda3: 'Rozhlas: z deseti litrů sněhu je litr vody.', kamna2: 'Rozhlas: ke kamnům kbelík písku, metr místa a někdo, kdo nespí.', hodina: 'Rozhlas: v hodinách proudu nejdřív teplá voda do termosek, potom nabíječky, polévka a prádlo.', hranice2: 'Rádio Podlesí: padlé stromy u zadní silnice jsou povolené, jen s modrým pruhem.',
  sk1: 'Škola na vlnách: síť je kolo pro dva. Kdo vyrábí, šlape, kdo spotřebovává, brzdí.', sk2: 'Škola na vlnách: jeden kilowatt je deset lidí na kole, rychlovarná konvice dvacet.', sk3: 'Škola na vlnách: nahoru vodu tlačí čerpadlo, a to bez proudu spí.', sk4: 'Škola na vlnách: svetr nehřeje, drží vzduch. Dva tenké jsou lepší než jeden tlustý.', sk5: 'Škola na vlnách: z deseti hrnků vody je jedenáct hrnků ledu, proto praskají trubky.', sk6: 'Škola na vlnách: kdo to říká, odkud to ví a co by měl z toho, kdyby lhal?', sk7: 'Škola na vlnách: přídělový lístek je slib, že zbude i na toho, kdo přijde pozdě.', sk8: 'Škola na vlnách: nejkratší stín ukazuje v poledne na sever.', sk9: 'Škola na vlnách: hádka bývá únava, která si vzala cizí slova.', ska: 'Škola na vlnách: domácí úkol je napsat si, co jsme se za ten měsíc naučili.',
  lednice: 'Rozhlas: zavřená lednice vydrží čtyři hodiny, plný mrazák dva dny.', ostrov: 'Rozhlas: síť se skládá po malých ostrovech, proto to trvá.', podlesi: 'Rádio Podlesí 98,1 vysílá ráno od sedmi do devíti a večer od pěti do sedmi.', pramen: 'Rádio Podlesí: u zadní silnice kolem lesa je studánka, teče i v mrazu.', hranice: 'Rádio Podlesí: u zadní silnice je složené dřevo. Zapsat se do sešitu v plechovce.', pirat: 'Na 88,2 mluví v noci někdo, kdo si říká Hlas noci. Žádný zdroj neuvádí.'
};
X.slyseno = (S, id) => {
  if (!K || S.end) return; const r = G(S), nov = r.h[id] === undefined; r.h[id] = Math.round(S.t); const p = BY[id];
  if (id === 'cislo') { if (nov) { K.note(S, 'Na krátkých vlnách čte někdo číslice: ' + X.kod(S).join(', ') + '. Pořád dokola.'); K.say(S, 'Číslice jsem si zapsal(a). K čemu asi jsou?', ''); S.flags.cislo = 1; } return; }
  if (id === 'rozpis') { const M = root.Mesic, q = M && (M.PLAN[den(S)] || []); if (q && r.rozD !== den(S)) { r.rozD = den(S); K.note(S, 'Rozhlas: naše skupina C má dnes proud ' + q.map(([a, b]) => 'od ' + a + ' do ' + b).join(' a ') + ' hodin.'); if (S.mes && !S.mes.znaR) S.mes.znaR = 1; } return; }
  if (!p) return; const zp = p.typ === 'zpr' || p.typ === 'poc'; if (zp && p.st === 'roz' && !(S.t - (r.un || -99) < 45)) { r.un = S.t; K.heardNews(S); K.use(S, 'radio', 1); S.fear = Math.max(0, S.fear - .5); }
  if (!nov) return; if (p.st === 'pir' && !p.k.klic) { S.fear = Math.min(100, S.fear + 1.5); S.P.mind = cl(S.P.mind - 2, 0, 100); } else if (p.typ === 'vzk' || p.typ === 'sko' || p.typ === 'poh' || p.typ === 'ran' || p.typ === 'noc' || p.typ === 'roz') S.P.mind = cl(S.P.mind + 3, 0, 100);
  if (p.k.k && VI[p.k.k] && !r.vi[p.k.k]) { r.vi[p.k.k] = Math.round(S.t); K.note(S, VI[p.k.k]); if (root.Objev && root.Objev.rada && (p.k.k === 'pramen' || p.k.k === 'hranice')) root.Objev.rada(S, p.k.k); }
  if (p.k.klic === 'mama') K.say(S, 'To byl náš vzkaz! Řekli ho do celé republiky.', ''); if (p.k.klic === 'mamaOk') { S.P.mind = cl(S.P.mind + 12, 0, 100); K.note(S, 'Máma odpověděla přes rozhlas: má teplo i vodu.'); S.flags.mumReply = 1; } if (p.k.klic === 'mamaZle') { K.note(S, 'Máma odpověděla přes rozhlas: dochází jí dřevo a voda.'); S.flags.mumReply = 1; }
  if (p.typ === 'sko' && root.Rodina && root.Rodina.on(S)) { const d = root.Rodina.kids(S, 'flat'); if (d.length) { for (const i of d) { root.Rodina.bump(S, i, 3); S.fam.M[i].mind = cl(S.fam.M[i].mind + 9, 0, 100); } K.say(S, d.length > 1 ? 'Děti si z rádia zapisují úkol. Dobrovolně. To se ještě nestalo.' : 'Z rádia zněla škola a u nás v pokoji bylo slyšet, jak někdo píše.', 'ud'); } }
  if (p.typ === 'poh' && root.Rodina && root.Rodina.on(S)) { const d = root.Rodina.kids(S, 'flat'); if (d.length) { for (const i of d) { root.Rodina.bump(S, i, 4); S.fam.M[i].mind = cl(S.fam.M[i].mind + 12, 0, 100); } K.say(S, d.length > 1 ? 'Děti poslouchaly pohádku bez hnutí. Teď už skoro spí.' : 'Pohádka dohrála a v bytě je najednou klid. Teď už se skoro spí.', 'ud'); } }
};
X.zna = (S, k) => { const r = G(S); return r.vi[k] !== undefined; };
/* zprávy nahlas z auta s otevřenými dveřmi: n lidí poslouchá, zní řeč z Rozhlasu */
X.verejne = (S, dt, n) => { const r = G(S); if (!off(S) || !n) return false; r.ver = (r.verD === den(S) ? r.ver || 0 : 0) + dt; r.verD = den(S); if (r.ver < 24 || r.verH === den(S)) return false; r.verH = den(S); r.verN = (r.verN || 0) + 1; S.fear = Math.max(0, S.fear - 6); S.trust = cl(S.trust + 3, 0, 100); if (S.hs) S.hs.mood = cl(S.hs.mood + 6, 0, 100); if (r.verN === 1) K.deed(S, 'nahlas', 'Pustil(a) jsi zprávy z auta nahlas pro celý dvůr.', 10); K.use(S, 'autoradio', 1); K.say(S, 'Lidé stojí kolem otevřených dveří auta a poslouchají. Nikdo nemluví, jen někdo zesílí límec.', 'ud'); return true; };
/* ---------- televize: co běží podle hodin a co si z ní dům odnese ---------- */
const TVT = ['zpr', 'hok', 'pvy'], TVZ = ['t_zn', 't_zh', 't_zp'], TVL = PO.filter(p => p.st === 'tv').sort((a, c) => a.a - c.a), TVC = {}; X.hodina = S => hour(S);
const tvR = X.tvP = id => { const l = LG(), c = TVC[id + l]; if (c) return c; const p = BY[id]; return TVC[id + l] = { id, typ: p.typ, L: p.L.map(q => Object.assign(rec(q, p), { pic: q[3] })) }; };
X.tvPred = (S, ch) => { let r = null; for (const p of TVL) if (p.typ === TVT[ch] && !p.k.zpet && (!r || S.t >= p.a)) r = p; return tvR(r.id); }; 
/* co běží doma na kanálu ch, když jde proud: po návratu smyčka, v hodinách proudu poslední večerní zprávy */
X.tvId = (S, ch) => { const on = mesOn(S); if (on === 1) return ['tm8', 'thm8', 'tpm8'][ch]; if (on === 2) { if (ch === 1) return 'thm'; let r = ch ? 'tpm1' : 'tv_f0'; for (const p of TVL) if ((ch ? p.typ === 'pvy' && p.k.mes === '2' : p.typ === 'vec' && p.a > 10080) && S.t >= p.a) r = p.id; return r; } return (S.mes ? ['t_zn2', 't_zh2', 't_zp2'] : TVZ)[ch]; };
X.tvPo = (S, ch) => tvR(X.tvId(S, ch));
/* večerní zprávy v klubovně: od třetího dne, když na dvoře běží centrála, od sedmi do půl deváté pořád dokola; z = o kolik hodin dřív */
X.vecerId = (S, z) => { if (S.gen !== 'out' || !S.meet.held || !off(S)) return null; const h = hour(S); if (h < 19 - (z || 0) || h >= 20.5) return null; for (const p of TVL) if (p.typ === 'vec' && S.t + (z || 0) * 60 >= p.a && S.t < p.b) return p.id; return null; };
const TVI = { tv_a: [['podruhe', 'tydny'], 'Televize: síť spadla podruhé. Spočítat jídlo, léky a svíčky.'], tv_b: [['listky', 'topeni', 'ruce'], 'Televize: vypustit topení, než udeří mráz. U každého záchodu voda a mýdlo.'], tv_c: [['mraz', 'vesty'], 'Televize: v mrazu nezůstávat sám. Přednostní připojení je podvod.'], tv_d: [['noc'], 'Televize: v osm večer zaklepat na všechny dveře v domě.'], tv_e: [['skupiny', 'kilowatt', 'hodina'], 'Televize: zítra půjde proud po skupinách, dvě hodiny. Napsat si pořadí na papír.'], tv_f0: [['hodina'], 'Televize: v hodinách proudu nejdřív teplá voda, potom nabíječky, potom vaření.'], tv_f: [['trafo2'], 'Televize: transformátor Božena je na cestě.'], tv_g: [['unava', 'cerny'], 'Televize: ve třetím týdnu pomáhá řád.'], tv_h: [['sklepv', 'uzaver'], 'Televize: do zatopeného sklepa jen s vypnutým jističem.'], tv_i: [['soused2'], 'Televize: na souseda, který bere moc proudu, nejdřív zaklepat a zeptat se.'], tv_j: [['odskodne'], 'Televize: formulář na odškodné má jednu stránku. Psát pravdu.'], tv_k: [['zitra'], 'Televize: v úterý v deset večer se nemá zhasnout.'], tv_3: [['vanice', 'ostrov', 'co'], 'Televize: síť se skládá po malých ostrovech. Zítra nad ránem přijde vánice.'], tv_4: [['fama', 'teplo'], 'Televize: nikam nejezdit, voda z cisteren je v pořádku, spát všichni v jedné místnosti.'], tv_5: [['pravidla'], 'Televize: před návratem proudu vypnout sporák, bojler a topení. Nechat jedno světlo.'], tv_6: [['obleva'], 'Televize: najít hlavní uzávěr vody. Zítra přijde obleva a ledovka.'], tv_7: [['dnes'], 'Televize: připojují se poslední sídliště. Zítra může být proud i tady.'] };
X.divak = (S, id) => { const r = G(S); r.tv = r.tv || {}; if (r.tv[id]) return; r.tv[id] = Math.round(S.t); const n = Object.keys(r.tv).length, I = TVI[id]; S.fear = Math.max(0, S.fear - 9); S.trust = cl(S.trust + 3, 0, 100); S.P.mind = cl(S.P.mind + 7, 0, 100); if (S.hs) S.hs.mood = cl(S.hs.mood + 7, 0, 100); K.heardNews(S); K.use(S, 'telklub', 1); if (I) { for (const k of I[0]) if (r.vi[k] === undefined) r.vi[k] = Math.round(S.t); K.note(S, I[1]); } if (n === 1) K.deed(S, 'telklub', 'Díval(a) ses se sousedy v klubovně na zprávy.', 8); K.say(S, n === 1 ? 'Znělka dohraje a chvíli je ticho. Pak začnou všichni mluvit najednou.' : 'Zprávy skončily. Někdo zatleská a nikdo se tomu nesměje.', 'ud'); };
/* v půl sedmé se to rozkřikne po domě */
X.tick = S => { const id = X.vecerId(S, .6); if (!id) return; const r = G(S); if (r.tvD === id) return; const prv = !r.tvD; r.tvD = id; if (prv) K.note(S, 'Každý večer v sedm pouštějí v klubovně zprávy. Televizi živí centrála ze dvora.'); K.say(S, prv ? 'Kučera natáhl kabel od centrály až do klubovny. V sedm tam pustí televizi na zprávy.' : 'Za chvíli je sedm. V klubovně se rovnají židle před televizi.', 'ud'); };
X.cil = (S, add) => { const id = X.vecerId(S, .6); if (id) add('tv', 'Podívej se v klubovně v přízemí na zprávy, začínají v 19:00', !!(G(S).tv && G(S).tv[id])); };
/* zámek skříně v krytu: tři číslice, které čte Neznámá stanice */
X.zamek = (S, o, dej) => { const q = G(S), z = q.zam || [0, 0, 0], ot = q.zamO; if (ot) return { title: 'Skříň s číselným zámkem', text: 'Prázdná. Na dně zůstal lístek: „Kdo poslouchá, ten najde. Doplňte, prosím.“', opts: S.inv.batteries > 1 && !q.zamD ? [o('Vrátit dovnitř dvě baterie', () => { S.inv.batteries -= 2; q.zamD = 1; S.trust = cl(S.trust + 3, 0, 100); K.sfx(S, 'take'); K.say(S, 'Příště to možná bude potřebovat někdo jiný.'); })] : [] };
  return { title: 'Skříň s číselným zámkem', text: 'Vojensky zelená skříň a tři kolečka s číslicemi: ' + z.join(' ') + '.' + (S.flags.cislo ? ' V zápisníku máš číslice z krátkých vln: ' + X.kod(S).join(', ') + '.' : ' Zkoušet tisíc možností by trvalo celou noc.'), opts: [...['První', 'Druhé', 'Třetí'].map((n, i) => o(n + ' kolečko', () => { z[i] = (z[i] + 1) % 10; q.zam = z; K.sfx(S, 'click'); })), o('Zatáhnout za páku', () => { if (z.join() !== X.kod(S).join()) { K.sfx(S, 'bonk'); K.say(S, 'Páka se ani nehne.', 'no'); return; } q.zamO = 1; K.sfx(S, 'unlock'); dej(S, 'batteries', 4); dej(S, 'cans', 3); dej(S, 'blankets', 1); dej(S, 'h_celo', 1); K.use(S, 'cislovka', 1); K.say(S, 'Zámek povolí. Uvnitř jsou baterie, konzervy, deka a čelovka, všechno pečlivě zabalené v novinách.', 'good'); })] }; };
X.ITEMS = { telklub: { h: 'Televize v klubovně', r: 'Jedna centrála uživí televizi pro celý dům. Zprávy se líp snášejí společně.', w: v => 5 + v * 2, g: v => v > 1 ? 'Na večerní zprávy ses v klubovně díval(a) ' + Math.round(v) + 'krát.' : 'Zprávy ses v klubovně díval(a) se sousedy.' }, autoradio: { h: 'Autorádio', r: 'Auto umí hrát nahlas i bez zásuvky. Otevřené dveře a zprávy v celou hodinu uklidní celý dvůr.', w: v => 6 + v * 2, g: v => v > 1 ? 'Zprávy z tvého auta slyšel celý dvůr, celkem ' + Math.round(v) + 'krát.' : 'Zprávy z tvého auta slyšel celý dvůr.' }, cislovka: { h: 'Krátké vlny', r: 'Na krátkých vlnách je v noci slyšet půl Evropy. Stačí rádio na kličku a kus drátu.', w: () => 8, g: () => 'Tajemné číslice otevřely skříň v krytu.' } };
X.ACH = [
  { id: 'ladic', p: 15, h: 'Lovec stanic', x: 'Nalaď sedm různých stanic.', c: S => S.rad && Object.keys(S.rad.st).length >= 7 },
  { id: 'nahlas', p: 15, h: 'Zprávy pro celý dvůr', x: 'Pusť zprávy z auta s otevřenými dveřmi, ať je slyší i ostatní.', c: S => S.rad && S.rad.verN > 0 },
  { id: 'cislovka', p: 25, h: 'Stanice, která neexistuje', x: 'Najdi, k čemu jsou číslice z krátkých vln.', c: S => !!(S.rad && S.rad.zamO) },
  { id: 'posluchac', p: 10, h: 'Všechno mám z rozhlasu', x: 'Zapiš si z vysílání deset užitečných rad.', c: S => S.rad && Object.keys(S.rad.vi).length >= 10 },
  { id: 'divak', p: 20, h: 'Celý dům u jedné obrazovky', x: 'Podívej se v klubovně třikrát na večerní zprávy.', c: S => !!(S.rad && S.rad.tv && Object.keys(S.rad.tv).length >= 3) },
  { id: 'skolavl', p: 20, h: 'Dvanáct let po škole', x: 'V měsíční variantě poslouchej pět hodin školy na vlnách, ve všední dny v deset.', c: S => !!(S.mes && S.rad && Object.keys(S.rad.h).filter(k => /^sk[1-9a]$/.test(k)).length >= 5) },
  { id: 'hlasnoci', p: 20, h: 'Hlas noci zmoudřel', x: 'Přesvědč nočního vysílače, aby místo fám četl užitečné věci.', c: S => S.flags.pirat === 2 }
];
root.Vys = X; if (typeof module !== 'undefined') module.exports = X;
})(typeof window !== 'undefined' ? window : globalThis);
