/* Sousedé: kdo v domě bydlí, jaký má den, kudy zrovna jde, kdy a komu otevře, koho pustí dál a co se stane, když se na někoho zapomene.
   Čistá pravidla bez grafiky; postavy, dveře a chůzi k nim kreslí sousede3d.js, příběhy bytů má osudy.js, společné místnosti a sklep dole.js. */
(function (root) {
'use strict';
if (typeof module !== 'undefined') { root.Osudy = require('./osudy.js'); root.Dole = require('./dole.js'); }
const X = {}, cl = (v, a, b) => Math.max(a, Math.min(b, v)), hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = h * 31 + s.charCodeAt(i) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return h >>> 0; }, r01 = s => hash(s) % 10007 / 10007;
let K, M, MO, T; const O = () => root.Osudy, Z = () => root.Dole;

/* ---------- kdo kde bydlí ----------
   klíč rozhovoru, postava doma, postava venku, druh dne */
const OS = X.OS = {}, BY = X.BY = {}, bydli = (b, ...L) => { const p = +b[0]; BY[b] = { p, L: L.map(e => e[0]) }; for (const [k, m, v, d, o] of L) OS[k] = Object.assign({ b, p, m, v, d }, o); };
bydli('1W', ['p6/1', 's_beran', 'p6', 'senior']); bydli('1S', ['p9/0', 's_eva', 'p9', 'student']); bydli('1E', ['p8/1', 's_tonda', 'p8', 'dospely'], ['kidA', 's_anicka', 'kidA', 'dite']);
bydli('2W', ['novotna', 's_novotna', 'novotna', 'senior'], ['novotny', 's_novotny', 'novotny', 'senior']); bydli('2S', ['mala', 's_mala', 's_mala_v', 'senior']); bydli('2E', ['kovarova', 's_kovarova', 's_kovarova', 'doma']);
bydli('3W', ['tereza', 'tereza', 'tereza', 'sestra']); bydli('3S', ['p2/0', 's_prokop', 'p2', 'senior']); bydli('3E', ['p11/0', 's_sedlak', 'p11', 'dospely'], ['sedlakova', 's_sedlakova', 's_sedlakova_v', 'dospely']);
bydli('4W', ['kucera', 'kucera', 'kucera', 'dospely']); bydli('4S', ['p4/0', 's_filip', 'p4', 'student']); bydli('4E', ['p3/0', 's_kralova', 'p3', 'senior']);
bydli('5W', ['martin', 'martin', 'martin', 'dospely'], ['hana', 'hana', 'hana', 'doma']); bydli('5S', ['p7/0', 's_adamcova', 'p7', 'senior']); bydli('5E', ['p5/1', 's_vlckova', 'p5', 'dospely']);
bydli('6W', ['vlasta', 'vlasta', 'vlasta', 'doma']); bydli('6S', ['p1/1', 's_misa', 'p1', 'dospely']); bydli('7W', ['jelinek', 's_jelinek', 's_jelinek', 'doma']); bydli('7S', ['p0/0', 's_maly', 'p0', 'dospely']); bydli('7E', ['ines', 's_ines', 's_ines_v', 'dospely'], ['tiago', 's_tiago', 's_tiago_v', 'dospely']);
const ID = X.ID = { vlasta: '6W', martin: '5W', kucera: '4W' };
X.byt = id => ID[id] || (/^byt:/.test(id) ? id.slice(4) : null);
/* kdo je na schodech a dole sám sebou a kdo má jen stejnou tvář */
X.nahrad = (S, k, kde) => { const o = OS[k]; if (!o || !/^p\d/.test(k)) return k; const a = st(S).os[k]; return a && a.m === kde ? k : k.split('/')[0] + '/' + (1 - +k.split('/')[1]); };

/* ---------- stav ----------
   zásoby v litrech a dnech, slabí lidé po schodech pro vodu nesejdou */
const ZAS = { '1W': [95, 30], '1S': [2, 1.5], '1E': [18, 5], '2W': [9, 5], '2S': [4, 4], '2E': [5, 7], '3W': [6, 2.5], '3S': [5, 4], '3E': [12, 6], '4W': [25, 7], '4S': [1.5, 1], '4E': [5, 5], '5W': [6, 2.5], '5S': [6, 6], '5E': [20, 8], '6W': [4, 8], '6S': [5, 3], '7W': [3, 3], '7S': [40, 6], '7E': [1.5, .7] };
const SLABI = X.SLABI = { '2E': ['kovarova', 1], '7W': ['jelinek', 1], '6W': ['vlasta', .7], '2S': ['mala', .45], '5S': ['p7/0', .4], '2W': ['novotny', .4] };
const ZAM = { sklad: 1, domov: 1, kryt: 1, vym: 1, klub2: 1 };
function st(S) { const d = S.dum || (S.dum = {}); if (!d.zam) d.zam = Object.assign({}, ZAM); if (!d.os) { d.os = {}; d.by = {}; d.f = {}; d.h = -1; for (const k in OS) d.os[k] = { m: 'doma', h: OS[k].p }; for (const b in BY) d.by[b] = { vo: ZAS[b][0], ji: ZAS[b][1], bez: 0, n: 0 }; } return d; }
X.st = st; X.by = (S, b) => st(S).by[b]; X.f = S => st(S).f; X.init = S => { st(S); for (const h of S.houses) { const b = h.f + 'WSE'[h.k]; if (BY[b]) h.n = BY[b].L.length + (b === '5W' ? 1 : 0); h.relatives = false; } };
const jm = X.jm = k => MO.who(k)[0], job = X.job = k => MO.who(k)[1], rel = X.rel = (S, k) => T.rel(S, k), pri = X.pri = (S, k, d) => T.bump(S, k, d), mind = X.mind = (S, v) => { S.P.mind = cl(S.P.mind + v, 0, 100); }, trust = X.trust = (S, v) => { S.trust = cl(S.trust + v, 0, 100); }, off = X.off = S => S.t >= 0 && !S.back, dnes = X.dnes = (S, B, k) => { const d = B.dn || (B.dn = {}), n = K.day(S); if (d[k] === n) return true; d[k] = n; return false; }, bylo = X.bylo = (S, B, k) => !!(B.dn && B.dn[k] === K.day(S));
const has = X.has = (S, id, n) => (S.pk[id] || 0) >= (n || 1), dej = X.dej = (S, id, n) => M.put(S, id, n), vem = X.vem = (S, id, n) => M.take(S, id, n);

/* ---------- den obyvatele ----------
   kdy vstává a lehá, kam chodí: místo, od kdy do kdy vyrazí, na jak dlouho, jak často, podmínka */
const DNY = { senior: [6.2, 21, ['nav', 9.6, 11.2, .7, .35], ['klub', 14, 15.4, 2.4, .8, 'klub']], doma: [6.6, 21], dospely: [6.8, 22.6, ['voda', 8, 10.4, .9, .8, 'cis'], ['sklep', 11, 11.9, .35, .3], ['ven', 12.6, 15, 1.1, .55], ['klub', 17, 18.4, 2, .65, 'klub']],
  student: [8.7, 24.4, ['voda', 10, 12.6, .9, .65, 'cis'], ['ven', 14, 15.6, 1.2, .5], ['klub', 17.4, 19, 2.6, .75, 'klub']], sestra: [5.8, 22.4, ['nav', 8, 8.8, .8, 1], ['nav', 10, 10.8, .7, 1], ['ven', 12, 13, 1.6, .7], ['nav', 16, 16.8, .8, 1], ['klub', 18, 19, 1.3, .6, 'klub']], dite: [7.3, 20.6, ['klub', 14.2, 15.4, 2.6, .9, 'klub']] };
/* kdo ke komu chodí na návštěvu */
const NAV = { tereza: ['2E', '7W', '6W', '2S', '5S'], mala: ['2W', '2E'], novotna: ['2S', '2E'], novotny: ['3S'], 'p2/0': ['2W', '6W'], 'p3/0': ['5S', '6W'], 'p7/0': ['4E', '6W'], 'p6/1': ['3S'] };
const plany = {}; function plan(k, d) { const id = k + d; if (plany[id]) return plany[id]; const D = DNY[OS[k].d], L = []; for (let i = 2; i < D.length; i++) { const [m, a, b, t, p, c] = D[i], q = id + i; if (r01(q + 'p') > p) continue; const z = a + (b - a) * r01(q + 'z'); let kam = m; if (m === 'nav') { const N = NAV[k]; if (!N) continue; kam = 'nav:' + N[hash(q + 'n') % N.length]; } L.push([kam, z, z + t * (.8 + .4 * r01(q + 'd')), c]); } return plany[id] = { v: D[0] + r01(id + 'v') * .8, l: D[1] + r01(id + 'l') * .6, L }; }
const spi = X.spi = (S, k) => { const h = K.hour(S), q = plan(k, K.day(S)), y = plan(k, K.day(S) - 1); return S.t >= 0 || h > 5 ? h < q.v && !(y.l > 24 && h < y.l - 24) || h >= q.l : false; };
/* kde by teď chtěl(a) být */
X.chce = (S, k) => {
  const d = st(S), a = d.os[k], h = K.hour(S), o = OS[k]; if (a.pryc) return 'pryc'; if (S.t < 0) return 'doma'; if (k === 'tereza' && S.lift.st === 'stuck') return 'pryc'; if (k === 'vlasta' && S.vlasta.st !== 'home') return 'pryc'; if (o.b === '5W' && (S.guest === 'in' || S.flags.gone)) return 'pryc';
  if (a.s) { if (a.s.do > S.t) return a.s.m; delete a.s; } const v = O().kde(S, k, h); if (v) return v; if (S.back) return 'doma';
  /* první minuty po výpadku: lidé vylezou na chodbu */
  if (S.t > 1.2 && S.t < 17 && r01(k + 'pod' + o.p) < .55 && o.d !== 'doma') return S.t < 1.2 + r01(k + 'kdy') * 5 || S.t > 9 + r01(k + 'dom') * 8 ? 'doma' : 'podesta';
  if (spi(S, k)) return 'doma'; if (d.by[o.b].sl || a.nem) return 'doma'; if (S.t < 200) return 'doma';
  for (const [m, z, e, c] of plan(k, K.day(S)).L) if (h >= z && h < e) { if (c === 'cis' && !K.tankerHere(S) || c === 'klub' && !S.meet.held) continue; if (m === 'ven' && K.day(S) === 4) continue; if (m.startsWith('nav') && d.os[BY[m.slice(4)].L[0]].m !== 'doma') continue; return m; }
  return 'doma';
};
const patro = X.patro = (m, k) => m === 'doma' || m === 'podesta' ? OS[k].p : m === 'sklep' ? -1 : m === 'divadlo' ? 2.75 : m.startsWith('nav:') ? +m[4] : m === 'hrac' ? 6 : 0;
/* krok pohybu po schodech; kdo je v dohledu hráče, toho vede grafika a hlásí se přes a.vis */
function krok(S, dt, env) {
  const d = st(S), v0 = env.rt ? Math.max(.085 * env.rt, .08) : 2.4;
  for (const k in OS) {
    const a = d.os[k]; if (a.vis !== undefined && S.t - a.vis < 1.5 && S.t >= a.vis) continue; const kam = X.chce(S, k); if (a.m === kam) continue; if (kam === 'pryc' && a.m !== 'jde') { a.m = kam; continue; } if (a.m === 'pryc') { a.h = 0; a.m = 'jde'; }
    if (a.m !== 'jde') { a.h = patro(a.m, k); a.m = 'jde'; } a.z = kam; const c = kam === 'pryc' ? 0 : patro(kam, k), v = Math.min(2.4, v0 * (OS[k].d === 'senior' ? .7 : 1)) * dt; if (Math.abs(c - a.h) <= v) { a.h = c; prisel(S, k, kam); } else a.h += Math.sign(c - a.h) * v;
  }
}
const prisel = X.prisel = (S, k, kam) => { const d = st(S), a = d.os[k], z = a.byl; a.m = kam; delete a.z; const B = d.by[OS[k].b]; if (kam === 'doma') { if (z === 'voda') B.vo = Math.max(B.vo, 16); if (z === 'ven') B.ji = Math.max(B.ji, 1.6); } a.byl = kam; if (kam.startsWith('nav:') && off(S)) { const C = d.by[kam.slice(4)], v = k === 'tereza' ? 1 : .5; C.vo += 1.6 * v; C.ji += .4 * v; C.bez = Math.max(0, C.bez - 6 * v); } };
X.doma = (S, b) => S.mes && root.Bozena && root.Bozena.venku(S) ? [] : BY[b].L.filter(k => st(S).os[k].m === 'doma'); X.uvnitr = (S, b) => Object.keys(OS).filter(k => { const m = st(S).os[k].m; return m === 'doma' ? OS[k].b === b : m === 'nav:' + b; });
/* co doma dělá: mění se po půlhodinách */
X.co = (S, k) => {
  const a = st(S).os[k], h = K.hour(S), o = OS[k], sl = Math.floor((S.t + 4000) / 34 + r01(k) * 1), r = r01(k + 's' + sl); if (a.nem) return 'lezi'; const q = O().co(S, k, h); if (q) return q; if (spi(S, k)) return 'spi'; if (st(S).by[o.b].sl) return 'lezi'; if (off(S) && S.t > 1.2 && S.t < 9) return 'stoji';
  if (h > 11.6 && h < 13.1 || h > 18 && h < 19.3) return r < .3 && BY[o.b].L[0] === k ? 'vari' : 'ji'; const tma = h > 16.6 || h < 7.6; if (r < .22) return 'hob'; if (r < .44) return 'cte'; if (r < .55 && !tma) return 'okno'; if (r < .62) return 'uklid'; return 'sedi';
};

/* ---------- co se v bytech děje, když se nikdo nedívá ---------- */
X.sviti = (S, b, n) => { const B = X.by(S, b), v = B.sv && B.sv[n]; if (v !== undefined) return v > S.t; if (!off(S)) return false; const h = K.hour(S); if (h > 7.4 && h < 16.3) return false; const L = X.uvnitr(S, b).filter(k => !spi(S, k) && OS[k].d !== 'dite'); return L.length > 0 && n < (b === '4S' || b === '7E' ? 1 : 2 + hash(b) % 2); };
X.zaves = (S, b, n) => { const B = X.by(S, b), v = B.zav && B.zav[n]; if (v !== undefined) return v; const h = K.hour(S), L = X.uvnitr(S, b); return L.length && (h > 16.8 || h < 7.5) ? 1 : 0; };
const slab = b => SLABI[b];
function hodina(S) {
  const d = st(S), on = !off(S), pl = S.plan && S.plan.d === K.day(S) ? S.plan.a : null, h = K.hour(S);
  for (const b in BY) {
    const B = d.by[b], L = BY[b].L.filter(k => d.os[k].m !== 'pryc'); if (!L.length) continue; const n = L.length + (b === '5W' ? 1 : 0), tece = +b[0] >= 4 ? K.flowHi(S) : K.flowLow(S); if (on || tece > .2) B.vo = Math.max(B.vo, 8); else B.vo = Math.max(0, B.vo - n * 2.2 / 24); if (!on) B.ji = Math.max(0, B.ji - 1 / 24);
    if (S.mes && S.mes.lis && !on && h > 12 && B.lst !== K.day(S)) { B.lst = K.day(S); if (!slab(b) || S.mes.spol || r01(b + K.day(S) + 'l') > .45) { B.ji = Math.max(B.ji, 1.1); B.vo = Math.max(B.vo, slab(b) ? 3 : 6); } }
    const s = slab(b); if (!s) { if (B.vo < .5 && K.tankerHere(S)) B.vo = 6; if (B.ji < .2 && S.t < 4000) B.ji = .6; continue; } if (on) { B.bez = 0; B.sl = 0; continue; }
    /* pomoc z denního plánu domu dojde i ke dveřím slabých */
    if (pl && h > 11 && h < 18 && B.pl !== K.day(S)) { if (pl.water) { B.vo += 5; B.pl = K.day(S); } if (pl.care) { B.bez = Math.max(0, B.bez - 12); B.ji += .7; B.pl = K.day(S); } if (pl.kitchen) B.ji += .6; }
    const mlady = s[1] < 1 && r01(b + K.day(S) + 'p') > s[1]; if (mlady && h > 9 && h < 12 && B.vo < 3) B.vo = 5; if (mlady && B.ji < .4) B.ji = .8;
    const zle = (B.vo < .6 ? 1 : 0) + (B.ji < .15 ? .7 : 0) + (S.temp < 11.5 && !B.dek ? .3 : 0); if (!zle) { B.bez = Math.max(0, B.bez - .5); if (B.sl && B.bez < 6) { B.sl = 0; } continue; } B.bez += zle * (s[1] < .5 ? .6 : 1) * (S.meet.held ? .62 : 1) * (S.tereza.help ? .8 : 1); const k = s[0];
    if (B.bez >= 9 && !B.va) { B.va = 1; B.sl = 1; const kd = (/(ová|á)$/.test(jm(k)) ? 'sousedku ' : 'souseda ') + ({ 2: 'z druhého', 5: 'z pátého', 6: 'ze šestého' }[b[0]] || 'ze sedmého'), co = B.vo < .6 ? 'vodu' : B.ji < .15 ? 'jídlo' : 'teplo'; if (k !== 'vlasta') { K.say(S, 'Tereza volá po schodišti: „Neviděl někdo ' + kd + '? ' + jm(k) + ' potřebuje ' + co + '.“', 'dul'); K.note(S, jm(k) + ' (byt ' + b.replace(/(\d)(\w)/, (_, p, s2) => p + '. patro, ' + SMER[s2]) + ') potřebuje pomoc: ' + co + '.'); } }
    if (B.bez >= 27 && !B.ho) { B.ho = 1; d.os[k].pryc = 'hosp'; d.os[k].m = 'pryc'; S.bad.push(jm(k) + (/(ová|á)$/.test(jm(k)) ? ' skončila' : ' skončil') + ' v nemocnici. Nikdo se u dveří včas nezastavil.'); S.trust = Math.max(0, S.trust - 6); mind(S, -10); K.note(S, 'Hasiči odnesli na nosítkách: ' + jm(k) + '.'); K.say(S, 'Hasiči snášejí po schodech nosítka. Leží na nich ' + jm(k) + '. Nikdo u těch dveří dva dny nezaklepal.', 'bad'); K.sfx(S, 'siren'); }
  }
}
const SMER = X.SMER = { W: 'dveře vlevo', S: 'dveře uprostřed', E: 'dveře vpravo' };
/* pomoc u dveří: voda, jídlo, deka */
X.pomoc = (S, b, co, v) => { const B = X.by(S, b); if (co === 'voda') B.vo += v; else if (co === 'jidlo') B.ji += v; else if (co === 'deka') B.dek = 1; B.bez = Math.max(0, B.bez - 14); if (B.bez < 9) { B.sl = 0; B.va = 0; } B.po = (B.po || 0) + 1; const q = X.f(S); q.pom = (q.pom || 0) + 1; };
X.potrebuji = S => { const L = []; if (!off(S)) return L; for (const b in SLABI) { const B = X.by(S, b), k = SLABI[b][0]; if (st(S).os[k].m === 'pryc') continue; const w = []; if (B.vo < 2) w.push('vodu'); if (B.ji < .5) w.push('jídlo'); if (S.temp < 12.5 && !B.dek) w.push('deku'); if (w.length) L.push({ b, k, w, zle: B.bez >= 9 }); } return L; };

/* ---------- dveře ----------
   jak: nikdo, ticho (spí), pres (mluví přes dveře), retez, otevre; za = za kolik vteřin */
const duvera = (S, k) => rel(S, k) + (S.trust - 25) * .12 - (S.crime || 0) * 5 - Math.max(0, S.fear - 55) * .2;
X.klepat = (S, b) => {
  const d = st(S), B = d.by[b], L = X.uvnitr(S, b).filter(k => OS[k].d !== 'dite' || BY[b].L.length === 1), h = K.hour(S), tut = d.kl && d.kl.b === b && S.t - d.kl.t < 5; d.kl = { b, t: S.t, n: tut ? d.kl.n + 1 : 1 }; d.dv = null;
  if (!L.length) { const dite = X.uvnitr(S, b)[0]; if (dite) return d.dv = { b, k: dite, j: 'pres', za: 2.4 }; const kde = BY[b].L.map(k => d.os[k].m).find(m => m !== 'pryc'); return { b, k: null, j: 'nikdo', za: 3.4, x: S.mes && root.Bozena && root.Bozena.venku(S) ? 'Nikdo neotvírá. Celý dům je venku u silnice.' : kde === 'klub' ? 'Nikdo neotvírá. Na kliku je zastrčený lístek: „Jsem dole v klubovně.“' : kde === 'voda' ? 'Nikdo neotvírá. U dveří chybí kbelík, nejspíš šli pro vodu.' : d.os[BY[b].L[0]].pryc === 'skola' ? 'Nikdo neotvírá. Na dveřích je papír: „Jsme ve škole v Lipové. Květiny prosím nezalévat, stejně zmrzly.“' : d.os[BY[b].L[0]].pryc === 'hosp' ? 'Nikdo neotvírá. Na dveřích je lístek od záchranářů.' : 'Klepeš. Za dveřmi je ticho.' }; }
  const vz = L.filter(k => !spi(S, k)), dom = L.filter(k => OS[k].b === b), k = (vz.filter(q => OS[q].b === b)[0] || vz[0] || dom[0] || L[0]); let kdo = k; if (vz.length > 1 && vz.every(q => OS[q].b === b)) kdo = vz[hash(b + Math.floor(S.t / 45)) % vz.length]; if (B.sl) kdo = dom[0] || k;
  if (!vz.length && !B.sl) { if (d.kl.n < 2) return { b, k: null, j: 'ticho', za: 3.2, x: 'Nic. V tuhle hodinu nejspíš spí.' }; if (!bylo(S, B, 'bud')) { dnes(S, B, 'bud'); pri(S, kdo, -5); } return d.dv = { b, k: kdo, j: duvera(S, kdo) > 40 ? 'retez' : 'pres', za: 4.5, bud: 1 }; }
  const v = duvera(S, kdo), noc = h > 20.5 || h < 7, lim = O().dvere[b] || 0; B.n++; if (S.t < 0 || S.back) return d.dv = { b, k: kdo, j: 'otevre', za: 2.2 };
  const j = B.sl ? 'otevre' : S.crime >= 5 || B.zl && v < 60 ? 'pres' : v + lim < (noc ? 34 : 20) ? 'pres' : v + lim < (noc ? 44 : 30) ? 'retez' : 'otevre'; return d.dv = { b, k: kdo, j, za: B.sl ? 5 : (OS[kdo].d === 'senior' || OS[kdo].d === 'doma' ? 3.2 : 2.1) };
};
/* pustí dál? po setmění a cizího člověka jen výjimečně */
X.pusti = (S, b, k) => { const h = K.hour(S), B = X.by(S, b), v = duvera(S, k) + (O().dvere[b] || 0) + (B.host || 0) * 3; if (B.zl) return false; if (S.t < 0) return v >= 40; if (h > 21.5 || h < 7) return v >= 62; return v >= 33 || B.sl; };
X.pozvan = (S, b) => { const B = X.by(S, b); return B.poz > S.t || !!B.klic || b === '6E'; };
X.pozvi = (S, b, m) => { const B = X.by(S, b); B.poz = S.t + (m || 150); B.host = (B.host || 0) + 1; const q = X.f(S); q.nav = q.nav || {}; if (!q.nav[b]) { q.nav[b] = 1; K.note(S, 'Poprvé jsi na návštěvě: ' + BY[b].L.map(jm).join(' a ') + ', ' + b[0] + '. patro.'); } S.out.push({ k: 'dum', co: 'dal', b }); };

/* ---------- rozhovor u dveří, na schodech a doma ---------- */
const NIC = () => ({ title: '', text: '', opts: [] });
function voda(S, b, k, o) {
  const B = X.by(S, b), w = S.w, chce = off(S) && (B.vo < 4 || SLABI[b] && B.vo < 9); if (chce) o('Dát 1,5 l pitné vody', () => { w.bottles -= 1.5; X.pomoc(S, b, 'voda', 1.5); pri(S, k, 9); trust(S, 1); mind(S, 3); K.sfx(S, 'take'); K.deed(S, 'dv' + b, 'Donesl(a) jsi vodu až ke dveřím: ' + jm(k) + '.', 5); X.rekni(S, k, B.sl ? '„Už jsem ani nedoufal[a].“ Pije pomalu a oběma rukama.' : '„To jste nesl(a) až sem? Děkuju.“'); }, w.bottles < 1.5);
  if (off(S) && (B.ji < 1.2 || SLABI[b] && B.ji < 2.5)) { const j = ['meal', 'bread', 'cans', 'jars', 'sausage', 'm_vano', 'm_tuna'].find(i => has(S, i)); if (j) o('Dát jídlo: ' + M.name(j), () => { vem(S, j); X.pomoc(S, b, 'jidlo', j === 'meal' ? 1 : .8); if (j === 'meal') O().porce(S, b); pri(S, k, 9); trust(S, 1); mind(S, 4); K.sfx(S, 'take'); K.deed(S, 'dj' + b, 'Podělil(a) ses o jídlo: ' + jm(k) + '.', 5); X.rekni(S, k, '„Tohle vám jednou vrátím. A s bábovkou.“'); }); }
  if (off(S) && S.temp < 13.5 && SLABI[b] && !B.dek && has(S, 'blankets')) o('Přinést deku', () => { vem(S, 'blankets'); X.pomoc(S, b, 'deka', 1); pri(S, k, 10); mind(S, 4); K.sfx(S, 'take'); X.rekni(S, k, '„Ta hřeje! Budu se v ní cítit jako kukla.“'); });
}
X.rekni = (S, k, x) => { const c = S.tk && S.tk.cur && S.tk.cur.k === k; if (c) { const q = S.ppl[k]; if (q) q.x = x; } if (!c || !(S.ppl[k])) K.say(S, x); };
/* sestaví rozhovor s obyvatelem: kde = dvere | doma | schody */
X.mluv = (S, k, kde, zaklad) => {
  const o0 = OS[k], b = o0.b, B = X.by(S, b), opts = [], o = (l, fn, x) => opts.push(K.o(l, fn, x)), dv = st(S).dv, bud = kde === 'dvere' && dv && dv.bud; let m = null;
  if (ID[k] && zaklad) { m = zaklad(k); if (!m || !m.title) return NIC(); opts.push(...m.opts); }
  const q = S.ppl[k] || (S.ppl[k] = { n: 0, x: '', d: 0 }), x = O().rozhovor(S, k, b, kde, o, q); if (S.mes && root.Mesic) root.Mesic.hovor(S, k, o);
  if (o0.d !== 'dite' && kde !== 'schody' && b === o0.b) voda(S, b, k, o);
  if (kde === 'dvere' && dv && dv.j === 'otevre' && !bud) { if (X.pozvan(S, b)) o('Jít dál', () => { X.pozvi(S, b, 120); X.konec(S); }); else o('Zeptat se, jestli můžeš dál', () => { if (X.pusti(S, b, k)) { pri(S, k, 2); X.pozvi(S, b); K.say(S, O().hlas(S, b, 'jo', k), ''); X.konec(S); } else { pri(S, k, bylo(S, B, 'pta') ? 0 : 2); dnes(S, B, 'pta'); q.x = O().hlas(S, b, 'ne', k); } }); }
  if (!m) { const t = MO.hovor(S, k); if (kde === 'dvere' && dv && dv.j !== 'otevre') t.opts = t.opts.filter(p => /^Zeptat se, jak|^Povídat|^Zeptat se, co nejvíc|^Dát:/.test(p.l)); if (opts.length > 3) t.opts = t.opts.filter(p => /^Zeptat se, jak|^Povídat|^Zeptat se, co nejvíc|^Dát:|^Zeptat se, co je/.test(p.l)); opts.push(...t.opts); m = { title: t.title, text: t.text }; }
  if (kde === 'doma' && o0.d !== 'dite' && !X.pozvan(S, b) && !S.back) { return { title: m.title, person: 1, who: k, text: O().hlas(S, b, 'ven'), opts: [K.o('Omluvit se a odejít', () => { pri(S, k, 1); X.konec(S); })] }; }
  let tx = q.x || x || m.text; if (kde === 'dvere' && dv && !q.x) { const j = dv.j; tx = bud ? '„Víte, kolik je hodin? Stalo se něco?“ Oči má zalepené spánkem.' : B.sl ? '„To jste vy…“ Opírá se o zárubeň a mluví sotva slyšitelně. „Nezlobte se, nemám ani hrnek vody.“' : j === 'pres' ? O().hlas(S, b, 'pres', k) : j === 'retez' ? O().hlas(S, b, 'retez', k) : x || O().hlas(S, b, 'o', k) || m.text; }
  return { title: m.title, text: tx, opts, person: 1, who: k };
};
X.kontakt = (S, m) => O().kontakt(S, m);
/* ---------- potkání na schodech a posezení ---------- */
const AHOJ = {
  pred: ['„Dobrý den. To je zima, co?“', '„Dobrý večer. Výtah zas skřípe jako rakev.“', '„Dobrý den. Nenesete náhodou i mně poštu?“', '„Dobrý. Zase někdo nechal dole otevřeno.“'],
  tma: ['„Pozor na poslední schod, je vyšší než ostatní.“', '„Sviťte pod nohy, ne do očí. Ale děkuju, že vůbec svítíte.“', '„Kdo je to? Á, to jste vy. Já už poznávám lidi podle kroků.“', '„Držte se zábradlí. Já se ho držím od roku osmdesát.“'],
  den: ['„Dobrý den. Tak kolikátý že je to den?“', '„Sedm pater bez výtahu. Doktor by měl radost.“', '„Dobrý den. U vás taky taková zima?“', '„Slyšel[a] jsem, že dole v klubovně mají teplý čaj.“', '„Zdravím. Hlavně nezastavovat, pak se blbě rozchází.“'],
  voda: ['„Cisterna už stojí venku. Berte všechno, co má víčko.“', '„Voda váží kilo na litr. Do šestého patra aspoň dvě.“', '„Noste radši dva poloprázdné kbelíky než jeden plný. Záda poděkují.“'],
  zle: ['Kouká do země a projde kolem.', '„No jo.“ Víc z toho pozdravu nebude.']
};
X.pozdrav = (S, k) => { const v = rel(S, k), h = K.hour(S), a = st(S).os[k], i = hash(k + K.day(S) + 'ah'), L = v < 16 ? AHOJ.zle : !off(S) ? AHOJ.pred : (a.z === 'voda' || a.byl === 'voda') && K.tankerHere(S) ? AHOJ.voda : h < 7.6 || h > 16.4 ? AHOJ.tma : AHOJ.den; if (!off(S) && S.back) return null; if (v >= 16 && !dnes(S, X.by(S, OS[k].b), 'ah' + k)) pri(S, k, 1); return L[i % L.length]; };
const POSED = ['„Zůstaňte ještě. Ve dvou je tu hned o stupeň tepleji.“', '„Víte, že takhle jsem u stolu s někým neseděl[a] od Vánoc?“', '„Ticho, viďte. Ani lednička nevrčí. Člověk slyší vlastní myšlenky.“', '„Kdyby nešel proud, tak se neznáme. To je na tom to nejdivnější.“', '„Hrajete karty? Příště vezmu balíček. Bez obrazovky mi to docela jde.“'];
X.posezeni = (S, b, k) => { const B = X.by(S, b); if (dnes(S, B, 'pos')) return; pri(S, k, 4); mind(S, off(S) ? 5 : 2); if (off(S)) trust(S, .5); const f = X.f(S); f.pos = (f.pos || 0) + 1; S.out.push({ k: 'mluvi', kdo: k, text: S.t < 0 ? '„Tak vidíte, pět let vedle sebe a sedíme spolu poprvé.“' : POSED[hash(k + K.day(S)) % POSED.length] }); if (f.pos === 3) K.deed(S, 'posed', 'Jen tak sis sedl(a) k sousedům. Třikrát. Nikdo nic nechtěl a všem bylo líp.', 4); };
X.konec = S => { S.out.push({ k: 'close' }); };

/* ---------- nabídky ---------- */
X.JE = /^(byt|os|ven|b|m|koje|dv|rad|elmer|hydrant|sid)(:|$)/;
X.menu = (S, id, zaklad) => {
  const a = id.split(':'), d = st(S);
  if (a[0] === 'byt') { const v = d.dv; if (!v || v.b !== a[1] || !v.k) return O().zavreno(S, a[1]) || NIC(); return X.mluv(S, v.k, 'dvere', zaklad); }
  if (a[0] === 'os') { const k = a.slice(1).join(':'), m = d.os[k].m; return X.mluv(S, k, m === 'doma' || m.startsWith('nav') ? 'doma' : 'schody', zaklad); }
  if (a[0] === 'b') return O().vec(S, a[1], a.slice(2).join(':').split('.')[0], +(id.split('.')[1] || 1) - 1, id, zaklad) || NIC();
  return Z().menu(S, id, zaklad) || NIC();
};
/* přímé činy bez nabídky; vrací true, když je hotovo */
X.primo = (S, id) => { const a = id.split(':'); if (a[0] !== 'b') return Z().primo(S, id); const [co, n] = a[2].split('.'); return O().primo(S, a[1], co, +(n || 1) - 1); };

/* ---------- čas ---------- */
X.minute = (S, dt, env) => {
  const d = st(S); krok(S, dt, env); const h = Math.floor(S.t / 60); if (h !== d.h) { const n = d.h < 0 ? 0 : Math.min(48, h - d.h); d.h = h; for (let i = 0; i < n; i++) hodina(S); }
  for (const b in d.by) { const B = d.by[b]; if (B.poz && B.poz <= S.t && B.poz > S.t - 2 && d.tu === b && !B.klic) { B.poz = 0; if (X.doma(S, b).length) { K.say(S, O().hlas(S, b, 'cas'), 'dul'); B.vyp = S.t; } } }
  /* kdo se vloupal nebo zůstal přes noc, toho vyhodí */
  if (d.tu) { const B = d.by[d.tu]; if (B && !X.pozvan(S, d.tu) && X.doma(S, d.tu).length && S.t >= 0 && !(B.vyp > S.t - 25)) { B.vyp = S.t; pri(S, X.doma(S, d.tu)[0], -6); K.say(S, O().hlas(S, d.tu, 'ven'), 'dul'); } }
  O().minute(S, dt, env); Z().minute(S, dt, env);
};
X.goals = (S, c, add) => { for (const q of X.potrebuji(S).filter(e => e.zle).slice(0, 2)) add('sou' + q.b, jm(q.k) + ' ve ' + q.b[0] + '. patře potřebuje ' + q.w.join(' a '), false); O().goals(S, c, add); Z().goals(S, c, add); };
X.epilogues = (S, add) => { const d = st(S), f = d.f, L = Object.keys(SLABI).filter(b => b !== '6W' && d.by[b].ho); if (L.length) add('Slabší sousedé', L.map(b => jm(SLABI[b][0])).join(', ') + ': domů je pustili až za několik týdnů. Na schodech se od té doby každé ráno klepe.', false); else if ((f.pom || 0) >= 3) add('Slabší sousedé', 'Doma vydrželi všichni. Paní Kovářová tvrdí, že to bylo jako v devětasedmdesátém, jen s hezčími sousedy.', true); O().epilogues(S, add); Z().epilogues(S, add); };
X.attach = a => { M = a.street; MO = a.more; T = a.talk; O().attach(a, X); Z().attach(a, X); X.ITEMS = Object.assign({}, O().ITEMS, Z().ITEMS); X.ACH = [...O().ACH, ...Z().ACH]; X.REUSE = [...O().REUSE, ...Z().REUSE]; };
X.bind = k => { K = k; O().bind(k); Z().bind(k); };
root.Sousede = X; if (typeof module !== 'undefined') module.exports = X;
})(typeof window !== 'undefined' ? window : globalThis);
