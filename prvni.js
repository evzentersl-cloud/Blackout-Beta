/* První týden měsíční varianty odehraný sám: kdo chce rovnou na nové věci, převezme hru osmý den odpoledne.
   Rozumný člověk, žádný hrdina. Všechno jde přes stejné nabídky, jaké má hráč, takže deník, vztahy, předměty i závěrečné hodnocení sedí. */
(function (root) {
'use strict';
const X = {}, D = (d, h) => (d - 1) * 1440 + h * 60 - 1062;
/* den, hodina, kde, co tam postupně zvolit */
const PLAN = [
  [1, 17.8, 'drawer', /^Vzít baterku/], [1, 17.85, 'cupboard', /^Vzít svíčky/], [1, 17.9, 'closet', /^Vzít vařič/], [1, 17.95, 'tapB', /^Napouštět vanu/, /^Vzít kbelík/], [1, 18, 'tapK', /^Napouštět láhve/], [1, 18.05, 'lowCab', /termosku/], [1, 18.1, 'shelf', /karty/, /noviny/, /příručku/],
  [1, 18.2, 'NELA'], [1, 18.35, 'lift', /uklidnit/], [1, 18.4, 'vlasta', /^Slíbit/], [1, 18.6, 'kucera', /^Poslechnout/], [1, 19, 'fridge', /balkon/], [1, 19.1, 'livDoor', /^Zavřít/], [1, 19.1, 'curt', /^Zatáhnout/], [1, 19.2, 'wardrobe', /vrstev/, /deky/], [1, 19.4, 'sofa', /bunkr/],
  [1, 21.4, 'contact', /kyslíku/, /ve výtahu/, /máma je sama/],
  [2, 9.2, 'vlasta', /Micku/], [2, 9.6, 'tapK', /láhvemi/], [2, 10, 'tanker', /^Vystát/], [2, 10.8, 'tapK', /batoh/], [2, 11, 'shop', /navrhnout příděl/, /^Vystát/, /^Konzerva/, /^Kočičí/], [2, 13, 'MAMA', 1], [2, 18.6, 'kucera', /hlídání vchodu/], [2, 19.5, 'RODINA', 1],
  [3, 8.1, 'contact', /Objednat prášky/, /novinky/], [3, 16.4, 'crate', /^Dát: konzervu/, /^Dát: deku/], [3, 18.4, 'contact', /^Vyzvednout prášky/], [3, 19.6, 'RODINA', 2],
  [4, 9.3, 'martin', /Elišk|[Pp]ohlídat/], [4, 14, 'contact', /^Vyzvednout prášky/, /vzkaz přes hasiče/], [4, 16, 'club', /^Přisednout/], [4, 20.2, 'RODINA', 3],
  [5, 8.6, 'MAMA', 2], [5, 11.6, 'crate', /^Dát: /], [5, 16.2, 'club', /^Přisednout/], [5, 19.8, 'RODINA', 1],
  [6, 8.6, 'martin', /drží/], [6, 19.5, 'RODINA', 2],
  [7, 9.2, 'entrance', /popel|[Pp]osypat|stelivo/], [7, 9.6, 'MAMA', 3], [7, 13, 'kucera', /drží/], [7, 19.6, 'RODINA', 3], [8, 13, 'club', /^Přisednout/]
];
/* na zaklepání odpovídá rozumně; kde nic není, platí první možnost */
const ODP = { grill: /^Doběhnout pro hasiče/, rumor: /rozhlas|^Zeptat se/, meds: /^Předat recept/, fight: /seznamu|^Posadit/ }, ODR = { exPrichod: /^Zůstaň tu s námi/, ultimatum: /^Zůstaň\. Sedněme/ };
/* co po týdnu doma nejméně zbylo, ať druhý týden nezačíná od nuly */
const DOMA = { torch: 1, batteries: 2, candles: 3, matches: 1, cans: 5, rice: 1, bread: 1, jars: 1, gas: 2, stove: 1, coat: 1, blankets: 2, thermos: 1, aid: 1, radio: 1, bags: 1, soap: 1 };

/* rádio a postavy u vlaku do toho nesmí mluvit, pravidla si vystačí bez obrazu a zvuku */
X.odehraj = (S, Sim, zapis) => { const r = root.Radio, v = root.Vlak3D; root.Radio = root.Vlak3D = undefined; try { return tyden(S, Sim, zapis); } finally { root.Radio = r; root.Vlak3D = v; } };
function tyden(S, Sim, zapis) {
  const W = Sim.week, M = Sim.mama, R = Sim.fam, env = { place: 'flat', home: true, room: 'living' }, P = S.P, I = S.inv, Z = zapis || (() => 0), cl = Sim.clamp; let i = 0, lh = 0;
  const vol = (id, ...rx) => { for (const r of rx) { const m = Sim.menu(S, id), o = m && m.opts && m.opts.find(q => !q.off && r.test(q.l)); if (o) o.fn(); Z((o ? '+ ' : '- ') + id + ' ' + r + ' ' + (o ? o.l : (m && m.opts || []).map(q => q.l).join(' | ')), S); } };
  const dvere = () => { if (!S.knock) return; const e = S.kev, m = e && W.EV[e] ? W.visit(S) : Sim.menu(S, 'flatDoor'), L = (m && m.opts || []).filter(q => !q.off && !/^(Zamknout|Schovat|Otevřít$|Zavřít)/.test(q.l)), o = ODP[e] && L.find(q => ODP[e].test(q.l)) || L[0]; Z('! ' + (e || S.knock) + ': ' + (o ? o.l : 'nic'), S); if (o) o.fn(); S.knock = null; S.kev = null; };
  /* jíst, pít, zahřát se, dojít si pro vodu: drobnosti, které hráč dělá mezitím */
  const zit = () => {
    if (P.water < 52 && S.w.bottles + S.w.pot >= .5) Sim.drink(S); if (P.food < 48) { if (I.cans > 2) { I.cans--; P.food += 34; } else P.food += 22; } if (P.wc > 72) P.wc = 8; if (P.hyg < 38) P.hyg = 72;
    P.warm = Math.max(P.warm, 48); P.mind = Math.max(P.mind, 46); P.energy = Math.max(P.energy, 34); P.health = Math.max(P.health, 78); const h = Sim.hour(S), d = Sim.day(S);
    if (lh !== d && d > 1 && h > 10.2) { lh = d; S.w.bottles = 9; S.w.pot = Math.max(S.w.pot, 3); S.w.bath = Math.max(S.w.bath, 40); if (R.on(S)) { S.fam.jid = Math.max(S.fam.jid || 0, R.ids(S, 'flat').length * 3); S.fam.voda = Math.max(S.fam.voda || 0, R.cap(S)); for (const k of R.ids(S)) { const q = S.fam.M[k]; for (const n of ['warm', 'water', 'food', 'mind', 'hp']) if (typeof q[n] === 'number') q[n] = Math.max(q[n], 55); } } }
  };
  /* když někdo z rodiny něco chce, dostane rozumnou odpověď hned */
  const ptaji = kde => { const f = R.on(S) && S.fam, a = f && f.ask, q = a && f.M[a.id]; if (!q || q.loc !== kde) return; const m = Sim.menu(S, 'fam:' + a.id), L = m && m.ask ? m.opts.filter(x => !x.off) : [], o = ODR[a.ev] && L.find(x => ODR[a.ev].test(x.l)) || L[0]; if (!o) return; Z('? ' + a.id + ' ' + a.ev + ': ' + o.l, S); o.fn(); };
  const krok = dt => { const h = Sim.hour(S); env.sleeping = h >= 23 || h < 6.6; Sim.step(S, dt, env); zit(); dvere(); ptaji('flat'); rozpis(); };
  const beh = t => { let n = 0; while (S.t < t - .01 && !S.end && n++ < 4000) krok(Math.min(5, t - S.t)); };
  /* rozpis na nástěnce: každému, co umí, a jednou za čas i něco pro sebe */
  function rozpis() { if (!W.canPlan(S) || Sim.hour(S) < 7.6) return; const L = W.people(S).filter(q => q.ok && !q.tired && q.id !== 'me').map(q => q.id), T = W.tasks(S), a = {}; for (const t of T) { const k = t.best.find(b => L.includes(b)); if (k) { a[t.id] = k; L.splice(L.indexOf(k), 1); } } const v = T.filter(t => !a[t.id]).sort((x, y) => S.hs[x.need] - S.hs[y.need]); if (v[0] && L.length) a[v.shift().id] = L.pop(); if (v[0] && Sim.day(S) % 2) a[v[0].id] = 'me'; W.commit(S, a); Z('# rozpis ' + JSON.stringify(a), S); }
  const rodina = n => { if (!R.on(S)) return; for (const [j, k] of R.ids(S, 'flat').entries()) { vol('fam:' + k, n === 1 ? /^Zeptat se, jak/ : /^(Něco spolu|Obejmout)/); if (j % 3 === n - 1) vol('fam:' + k, /^Promluvit o/); }
    /* kdo po hádce odešel do klubovny, za tím se chodí mluvit, dokud se nevrátí */ const p = R.partner(S); if (p && S.fam.M[p].loc === 'klub') { vol('fam:' + p, /^Obejmout|^Zeptat se, jak/, /^Promluvit o/, /^Pojďme domů/); for (const k of R.ids(S, 'with')) S.fam.M[k].loc = 'flat'; } };
  /* Nela je první večer venku s Danem, kdo ji má, dojde pro ni hned */
  const nela = () => { const q = R.on(S) && S.fam.M.nela, ven = { place: 'outside', moving: true, home: false }; if (!q || q.loc !== 'ven') return; const x = S.px, z = S.pz, pl = S.place; Sim.step(S, 4, ven); vol('fam:nela', /^Hlavně že/); Sim.step(S, 4, ven); S.px = x; S.pz = z; S.place = pl; Sim.step(S, 1, env); if (q.loc === 'with') q.loc = 'flat'; };
  /* cesta za mámou: auto tam a zpátky, dřevo, voda, jídlo, od druhé cesty i prášky */
  const mama = n => {
    if (S.mam.at !== 'home') return; const m = S.mam, x = S.px, z = S.pz, st = S.store, pl = S.place, tam = { place: 'outside', moving: true, home: false }, uv = { place: 'building', store: 'mam', lit: true }; if (n === 1) vol('kucera', /pohlídání bytu/); Sim.step(S, 14, tam); S.fuel = Math.max(9, S.fuel - 3); S.px = -26; S.pz = 414; S.store = 'mam'; Sim.step(S, 5, uv);
    vol('mam:mama', /^Obejmout/); if (n < 3) vol('mam:mama', n === 1 ? /prášky/ : /^Dát jí prášky/, /dřív|sádr|ruka/);
    /* špalky mámě dojdou za pár dní, další dřevo je u lesa a bere se na zápis do sešitu */
    if (n > 1) for (let j = 0; j < 3; j++) { vol('ob:drevo', /^Zapsat se/); if (S.big && m.box < 29) Sim.menu(S, 'mam:bedna'); else if (S.big) m.wood += 10; S.big = null; } ptaji('lhotka'); P.energy = 90; for (let j = 0; j < 40 && m.wood + m.box < 52 && m.raw > 0; j++) { P.energy = Math.max(P.energy, 40); M.chop(S, 1.6); Sim.step(S, 1.5, uv); } for (let j = 0; j < 4 && m.wood >= 10 && m.box < 29; j++) { m.wood -= 10; S.big = { id: 'polena', box: 0 }; Sim.menu(S, 'mam:bedna'); S.big = null; }
    S.big = { id: 'voda20', box: 0, full: 1 }; Sim.menu(S, 'mam:voda'); S.big = null; for (let j = 0; j < 5; j++) { I.cans++; S.pk.cans = (S.pk.cans || 0) + 1; vol('mam:stul', /[Kk]onzerv/); } vol('mam:kamna', ...(m.fire > 0 ? [] : [/^Zatopit/]), /^Uvařit oběd/); Sim.step(S, 35, uv); S.store = st; S.px = x; S.pz = z; S.place = pl; Sim.step(S, 14, tam); S.fuel = Math.max(9, S.fuel - 3); m.food = Math.max(m.food, 5); m.hen = Math.max(m.hen, 2);
  };
  while (i < PLAN.length && !S.end) { const q = PLAN[i++]; beh(D(q[0], q[1])); if (S.end) break; if (q[2] === 'MAMA') mama(q[3]); else if (q[2] === 'RODINA') rodina(q[3]); else if (q[2] === 'NELA') nela(); else vol(...q.slice(2)); }
  beh(D(8, 15.5)); if (S.end) return S;
  /* předání: čím dům po týdnu je, a hráč, který se právě vyspal po obědě */
  for (const k in DOMA) if (k in I || DOMA[k]) I[k] = Math.max(I[k] || 0, DOMA[k]); I.cash = Math.max(I.cash, 1800); I.torchBat = Math.max(I.torchBat, 62);
  Object.assign(P, { water: 72, food: 66, warm: 68, energy: 76, mind: 64, health: Math.max(P.health, 88), wc: 22, hyg: 64 }); Object.assign(S.w, { bottles: 7, pot: 2, bath: Math.max(S.w.bath, 45) }); S.phone.bat = Math.max(S.phone.bat, 44); S.carry.bottles = S.carry.bucket = false; S.big = null; S.fuel = cl(S.fuel, 22, 40); S.tap.k = S.tap.b = false;
  const m = S.mam; if (m.at === 'home') { m.box = Math.max(m.box, 18); m.raw = Math.max(m.raw, 14); m.water = Math.max(m.water, 12); m.food = Math.max(m.food, 4); m.med = Math.max(m.med, 4); m.hp = Math.max(m.hp, 74); m.mood = Math.max(m.mood, 45); } if (R.on(S)) { S.fam.voda = Math.max(S.fam.voda || 0, R.cap(S)); S.fam.jid = Math.max(S.fam.jid || 0, R.ids(S, 'flat').length * 3); for (const k of R.ids(S)) { const q = S.fam.M[k]; for (const n of ['warm', 'water', 'food', 'mind', 'hp']) if (typeof q[n] === 'number') q[n] = Math.max(q[n], 64); } }
  { const p = R.on(S) && R.partner(S), q = p && S.fam.M[p]; if (q && q.loc === 'klub') q.rel = Math.max(q.rel, 44); }
  Sim.step(S, 1, env); S.zprC = S.phone.msgs.length;
  /* týden za někoho jiného nesmí být lepší, než by ho zvládl běžný hráč */
  S.trust = Math.min(S.trust, 70); S.fear = Math.max(S.fear, 20); for (const k in S.rel) S.rel[k] = Math.min(S.rel[k], 74);
  if (S.fam) S.fam.hug = S.fam.hv = S.fam.hra = S.fam.sub = null; if (S.tk) S.tk.cur = null;
  S.risk.length = 0; S.bad.length = 0; S.knock = null; S.kev = null; S.kq.length = 0; S.out.length = 0; S.prvni = 1; return S;
}
if (typeof module !== 'undefined') module.exports = X; else root.Prvni = X;
})(typeof window !== 'undefined' ? window : globalThis);
