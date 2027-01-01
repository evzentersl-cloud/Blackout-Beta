/* Týden: vztahy, komunita, denní plán domu, zbytečné riziko a příběh od třetího dne.
   Napojuje se na sim.js přes bind(); stav drží v S, stejně jako zbytek simulace. */
(function (root) {
'use strict';
let K; const W = { bind(k) { K = k; } };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const n0 = v => String(Math.round(v)), n1 = v => (Math.round(v * 10) / 10).toString().replace('.', ',');
const NAMES = { me: 'Ty', tereza: 'Tereza', martin: 'Martin', hana: 'Hana', kucera: 'Kučera', tuan: 'Tuan', radek: 'Radek', house: 'Další sousedé' };
const at = (d, h) => (d - 1) * 1440 + h * 60 - K.START;

W.init = S => Object.assign(S, {
  rel: { vlasta: 30, tereza: 20, martin: 30, hana: 30, kucera: 30, tuan: 35, radek: 25 }, seen: {}, prom: [], risk: [], safe: [], dec: [], days: [],
  hs: null, plan: null, tired: {}, org: { plans: 0, slots: 0, fit: 0, over: 0, met: 0, needs: 0, crises: 0 }, box: { cans: 0, candles: 0, batteries: 0, blankets: 0 }, given: 0, taken: 0, ev: {}, hay: 0, cat: null
});

/* ---------- vztahy a sliby ---------- */
const rel = W.rel = (S, who, d) => { if (S.rel && who in S.rel) S.rel[who] = clamp(S.rel[who] + d, 0, 100); };
const all = (S, d) => { for (const k in S.rel) rel(S, k, d); };
const DEED = { vlasta: ['vlasta', 25], vwater: ['vlasta', 12], pantry: ['vlasta', 15], calm: ['tereza', 20], lift: ['tereza', 15], nurse: ['tereza', 18], baby: ['martin', 22], warn: ['martin', 10], burn: ['martin', 18], guest: ['martin', 22], shop: ['tuan', 30], watch: ['kucera', 18], gate: ['radek', 35] };
W.deedRel = (S, id) => { const q = DEED[id]; if (q) { rel(S, q[0], q[1]); if (q[0] === 'martin') rel(S, 'hana', q[1]); } };
function promise(S, id, who, text, due) { S.prom.push({ id, who, text, due, st: 0 }); K.note(S, 'Slib: ' + text); }
const owed = (S, id) => S.prom.find(p => p.id === id && !p.st);
function keep(S, id) { const p = owed(S, id); if (!p) return; p.st = 1; rel(S, p.who, 15); S.trust = clamp(S.trust + 3, 0, 100); }
/* rozhodnutí s následkem; ok: 1 dobré, 0 neutrální, -1 špatné */
function choice(S, h, x, ok) { S.dec.push({ d: K.dayStr(S), h, x, ok }); }
function avoided(S, text) { S.safe.push(text); }
const known = S => ({ vlasta: S.vlasta.met, tereza: S.tereza.met, martin: S.martin.met || S.martin.asked, hana: S.martin.fed || S.martin.burn > 0 || S.guest === 'in', kucera: S.kucera.met, tuan: !!S.bought || S.shopRow === 'calm' || S.shopRow === 'mob', radek: S.flags.gate === 'in' });

/* ---------- denní plán domu ---------- */
const NEEDS = [['water', 'Voda'], ['food', 'Jídlo'], ['heat', 'Teplo'], ['health', 'Zdraví'], ['safe', 'Bezpečí'], ['mood', 'Nálada']];
const TASKS = [
  { id: 'water', need: 'water', h: 'Nošení vody do pater', x: 'Od cisterny ke dveřím těch, kdo nemůžou po schodech.', best: ['martin', 'radek'], t: 100, place: 'outside' },
  { id: 'kitchen', need: 'food', h: 'Společná kuchyň na dvoře', x: 'Jeden kotel spotřebuje míň paliva než dvacet vařičů.', best: ['tuan', 'hana'], t: 120, place: 'outside' },
  { id: 'warm', need: 'heat', h: 'Teplá klubovna v přízemí', x: 'Utěsnit okna, snést koberce a matrace, být pohromadě.', best: ['kucera'], t: 90, place: 'building' },
  { id: 'care', need: 'health', h: 'Obchůzka nemocných a starých', x: 'Zaklepat na každé dveře. Léky, zima, samota.', best: ['tereza'], t: 90, place: 'building' },
  { id: 'clean', need: 'health', h: 'Odpadky a suché záchody', x: 'Svázat pytle, umýt kliky, rozdat mýdlo.', best: ['hana', 'tereza'], t: 60, place: 'building' },
  { id: 'watch', need: 'safe', h: 'Hlídka u vchodu ve dvojicích', x: 'Dva lidé, dvě hodiny, potom střídání.', best: ['kucera', 'radek'], t: 120, place: 'building' },
  { id: 'kids', need: 'mood', h: 'Program pro děti', x: 'Když se smějí děti, vydrží i dospělí.', best: ['hana', 'martin'], t: 90, place: 'building' },
  { id: 'info', need: 'mood', h: 'Zprávy na nástěnku', x: 'Jednou denně ověřené zprávy. Fámy nemají kde růst.', best: ['radek', 'kucera'], t: 60, place: 'outside' }
];
/* v měsíční variantě přibudou práce, které první týden nikdo nepotřeboval */
const TASKSM = [
  { id: 'drevo', need: 'heat', h: 'Dřevo pro kamna v klubovně', x: 'Palety, větve, starý nábytek. Kamna spálí šedesát kilo za den.', best: ['radek', 'martin'], t: 150, place: 'outside', c: S => S.mes.kam === 2 },
  { id: 'opravy', need: 'safe', h: 'Opravy po domě', x: 'Kapající trubky, rozbité okno na schodech, namrzlý vchod.', best: ['kucera'], t: 90, place: 'building', c: S => K.day(S) >= 11 }
];
const tasks = W.tasks = S => S.mes && K.day(S) >= 9 ? TASKS.concat(TASKSM.filter(t => t.c(S))) : TASKS;
function people(S) {
  const r = S.rel, L = [['me', 1, 'Zastaneš všechno, ale stojí tě to čas a síly.']];
  if (S.tereza.met) L.push(['tereza', r.tereza >= 25, 'Zdravotní sestra.']);
  if (S.martin.met || S.martin.asked) L.push(['martin', r.martin >= 25, 'Silné ruce, trpělivý s dětmi.']);
  if (S.martin.fed || S.martin.burn > 0 || S.guest === 'in' || S.guest === 'helped') L.push(['hana', r.hana >= 25, 'Učitelka z mateřské školy, dobře vaří.']);
  L.push(['kucera', r.kucera >= 20, 'Kutil s rádiem, zná celý dům.']);
  if (S.shopRow !== 'mob') L.push(['tuan', r.tuan >= 45, 'Vaří pro padesát lidí a má kotel.']);
  if (S.flags.gate === 'in') L.push(['radek', r.radek >= 20, 'Řidič sanitky, má vysílačku a je zvyklý na služby.']);
  L.push(['house', S.trust >= 50, 'Přidají se, když dům drží pohromadě.']);
  return L.map(([id, ok, x]) => ({ id, h: NAMES[id], x, ok: !!ok, tired: (S.tired[id] || 0) >= 2, why: ok ? '' : id === 'house' ? 'Soudržnost domu je zatím nízká.' : 'Zatím ti nevěří natolik, aby se přidal(a).' }));
}
const fits = (t, who) => t.best.includes(who);
const planned = S => S.plan && S.plan.d === K.day(S);
const canPlan = S => !!S.hs && K.nouze(S) && !planned(S) && K.hour(S) >= 6 && K.hour(S) < 19;
W.start = S => { if (S.hs) return; S.hs = { water: 55, food: 55, heat: 55, health: 60, safe: 50, mood: 45 }; if (S.flags.watch) S.hs.safe += 15; if (S.tereza.help) S.hs.health += 15; S.hsDay = K.day(S); K.note(S, 'Dům má klubovnu v přízemí a každý den si na nástěnce rozdělí práci.'); };
const gainOf = (t, p) => Math.round((p.id === 'me' ? 26 : p.id === 'house' ? 18 : 21) * (fits(t, p.id) ? 1.45 : 1) * (p.tired ? .55 : 1));
/* odhad potřeb domu po splnění plánu */
function predict(S, a) { const H = Object.assign({}, S.hs), P = people(S); for (const t of tasks(S)) { const p = P.find(q => q.id === a[t.id]); if (p && p.ok) H[t.need] = clamp(H[t.need] + gainOf(t, p), 0, 100); } return H; }
/* a = { úkol: kdo }; co kdo zvládne, záleží na tom, co umí a jestli si odpočinul */
function commit(S, a) {
  const out = [], worked = {}, P = people(S);
  S.org.plans++; let mine = null;
  for (const t of tasks(S)) { const who = a[t.id]; if (!who || worked[who]) continue; const p = P.find(q => q.id === who); if (!p || !p.ok) continue; worked[who] = 1;
    const f = fits(t, who), v = gainOf(t, p); S.hs[t.need] = clamp(S.hs[t.need] + v, 0, 100); S.org.slots++; if (f || who === 'me') S.org.fit++;
    if (p.tired) { S.org.over++; rel(S, who, -7); } else rel(S, who, f ? 5 : 2); if (t.id === 'drevo') S.mes.drevo += who === 'me' ? 34 : 28; if (t.id === 'kitchen') S.kit = K.day(S); if (t.id === 'warm') S.clubOn = K.day(S); if (who === 'me') mine = t; out.push({ t, who, v, f, tired: p.tired }); }
  for (const p of P) S.tired[p.id] = worked[p.id] ? (S.tired[p.id] || 0) + 1 : 0;
  S.plan = { d: K.day(S), a: Object.assign({}, a) }; S.trust = clamp(S.trust + out.length, 0, 100); S.fear = Math.max(0, S.fear - out.length * 2);
  const low = Object.values(S.hs).filter(v => v < 40).length; S.org.needs += 6; S.org.met += 6 - low;
  K.note(S, 'Plán dne: ' + out.map(q => NAMES[q.who] + ', ' + q.t.h.toLowerCase()).join('; ') + '.');
  const ticho = S.mes && S.mes.ticho, worn = out.filter(q => q.tired); if (worn.length && !ticho) K.say(S, NAMES[worn[0].who] + ': „Už třetí den v kuse. Potřebuju si taky sednout.“');
  if (mine) work(S, mine); else if (!ticho) K.say(S, 'Práce je rozdělená. Dnes ti zbyl čas na sebe a na ostatní.');
  return out;
}
const WORK = {
  water: S => { S.w.bottles = 9; S.P.energy -= 14; K.say(S, 'Dvacet kanystrů, osm pater, jedna řada rukou na schodech. Tvoje láhve jsou taky plné.'); },
  kitchen: S => { S.P.food = clamp(S.P.food + 45, 0, 100); S.P.warm = clamp(S.P.warm + 25, 0, 100); K.say(S, 'Naběračka v ruce a fronta, která se usmívá. Najíš se jako poslední, ale dosyta.'); },
  warm: S => { S.P.warm = clamp(S.P.warm + 25, 0, 100); K.say(S, 'Koberce na zdi, matrace na zem, deka do dveří. Kočárkárna hřeje dechem dvaceti lidí.'); },
  care: S => { S.P.mind = clamp(S.P.mind + 6, 0, 100); K.say(S, 'Třicet dveří. Za většinou je dobře, za třemi čekali, jestli někdo přijde.'); },
  clean: S => { S.P.hyg = clamp(S.P.hyg + 20, 0, 100); K.say(S, 'Není to práce, o které se vypráví. Bez ní by dům do dvou dnů onemocněl.'); },
  watch: S => { S.P.mind = clamp(S.P.mind + 4, 0, 100); K.say(S, 'Dvě hodiny ve dvou u vchodu. Nic se nestalo, a přesně o to jde.'); },
  kids: S => { S.P.mind = clamp(S.P.mind + 16, 0, 100); K.say(S, 'Dostihy s kočárky, divadlo z ponožek. Na hodinu nikdo nemyslel na lednici.'); },
  info: S => { K.heardNews(S); K.use(S, 'radio', 1); K.say(S, K.news(S), 'radio'); },
  drevo: S => { K.use(S, 'drevod', 34); S.P.energy -= 10; K.say(S, 'Dvě palety, rozlámaná skříň a sáňky, které drhnou o beton. Třicet čtyři kilo na hromadu.'); },
  opravy: S => { S.P.energy -= 6; K.say(S, 'Lepenka do okna, drát na zábradlí, sůl na schody. Dům vypadá jako po bitvě, ale drží.'); }
};
function work(S, t) { K.spend(S, t.t, { place: t.place, lit: true, moving: t.id === 'water' }); if (S.end) return; WORK[t.id](S); }

/* nový den: potřeby domu klesnou, a co klesne moc, to se ozve */
/* totéž v dlouhém výpadku: když se o dům nikdo nestará, vrací se to pokaždé jinak */
const C2 = {
  water: [['Ve třetím patře rozpouštějí sníh ze dvora a pijí ho nepřevařený. Do večera zvrací půlka patra.', S => { S.trust -= 4; S.P.health -= 6; }], ['Hydrant u garáží zamrzl a kbelíky jsou prázdné. Jedna rodina sbalila tašky a šla do školy.', S => { S.trust -= 4; S.houses.filter(h => !h.left && h.home).slice(0, 1).forEach(h => { h.left = true; h.home = false; }); }]],
  food: [['Někdo si ve frontě vzal příděl za sousedku a zapřel to. Do hodiny o tom ví celý dům.', S => { S.fear += 8; S.trust -= 6; }], ['Ve čtvrtém patře vaří třetí den tutéž kost. Děti už nechodí po schodech, šetří síly.', S => { S.trust -= 3; S.P.mind -= 8; }]],
  heat: [['V noci praskla ve druhém patře láhev s horkou vodou a paní Malá se opařila. Sanitka nejede.', S => { S.fear += 5; S.P.mind -= 6; }], ['Pan z pátého patra nechtěl budit sousedy a ráno nemluvil souvisle. Odnesli ho k doktorovi do školy na dveřích.', S => { S.trust -= 5; S.fear += 6; }]],
  health: [['Kašel je slyšet přes tři patra. Na chodbě se nikdo nezdraví rukou a děti mají zákaz návštěv.', S => { S.P.health -= 8; }], ['V domě jsou vši. Ve frontě na příděl si od vás lidé odstupují.', S => { S.trust -= 3; S.P.hyg = Math.max(5, S.P.hyg - 25); }]],
  safe: [['V noci někdo vypáčil dveře ke kolům. Zmizely tři sudy na dešťovku a pila.', S => { S.fear += 9; S.trust -= 4; rel(S, 'kucera', -4); }], ['Vedle ve vchodě vzali někomu lístky přímo na schodech. U vás se od té doby zamyká i ve dne.', S => { S.fear += 12; }]],
  mood: [['Dva sousedé se pohádali o místo u kamen tak, že museli zasáhnout další tři.', S => { all(S, -4); S.P.mind -= 7; }], ['Na schodech už se nikdo nezastavuje. Každý jen projde a zavře za sebou.', S => { all(S, -3); S.P.mind -= 9; S.trust -= 4; }]]
};
function newDay(S) {
  const d = K.day(S), H = S.hs; if (!H) return; const was = S.plan && S.plan.d === d - 1, cold = d === 4 || d === 5 || d >= 12 && d <= 17;
  S.days.push({ d: d - 1, planned: was, min: Math.round(Math.min(...Object.values(H))), avg: Math.round(Object.values(H).reduce((a, b) => a + b) / 6) });
  for (const [k] of NEEDS) H[k] -= k === 'heat' ? (cold ? 42 : 28) : k === 'mood' ? (d === 5 ? 42 : 28) : k === 'health' ? 30 : 32;
  if (S.mes && d >= 10) { for (const [k] of NEEDS) H[k] += k === 'food' || k === 'health' ? 12 : 8; if (S.mes.lis) H.food += 6; }
  if (!was) { for (const k in S.tired) S.tired[k] = 0; if (S.trust > 45) for (const [k] of NEEDS) H[k] += 10; }
  for (const [k] of NEEDS) H[k] = clamp(H[k], 0, 100);
  const C = { water: ['Na patrech došla voda. Dvě rodiny šly raději k příbuzným.', () => { S.trust -= 6; S.houses.filter(h => !h.left && h.home).slice(0, 2).forEach(h => { h.left = true; h.home = false; }); }],
    food: ['Lidé si začali zamykat i spíže. Nikdo nemluví o tom, co komu zbylo.', () => { S.fear += 10; S.trust -= 4; }],
    heat: ['Starý pán z druhého patra prochladl a odvezli ho hasiči.', () => { S.trust -= 5; S.fear += 5; }],
    health: ['Domem prošla střevní viróza.', () => { S.P.health -= 10; S.P.water = Math.max(10, S.P.water - 15); }],
    safe: ['V noci se někdo dostal do sklepů. Chybí pneumatiky a nářadí.', () => { S.fear += 10; S.trust -= 4; rel(S, 'kucera', -4); }],
    mood: ['Na chodbě se křičelo kvůli hlasitému rádiu. Lidé jsou na dně.', () => { all(S, -5); S.P.mind -= 8; }] };
  const kr = S.mes && d >= 9 ? S.mes.kr || (S.mes.kr = {}) : null;
  for (const [k] of NEEDS) if (H[k] < 16) { if (kr) { if (kr[k] && d - kr[k][0] < 4) { H[k] = 20; continue; } const n = kr[k] ? kr[k][1] : 0; if (n > 1) { H[k] = 30; continue; } const [x, f] = C2[k][n % 2]; kr[k] = [d, n + 1]; S.org.crises++; K.note(S, x); K.say(S, x, 'bad'); f(S); H[k] = 26; break; } S.org.crises++; K.note(S, C[k][0]); K.say(S, C[k][0], 'bad'); C[k][1](); H[k] = 24; break; }
}

/* ---------- příběh od třetího dne ---------- */
const helped = (S, id, text, v) => K.deed(S, id, text, v);
const EV = W.EV = {
  lead: { d: 3, h0: 8.5, h1: 13, who: 'kucera', when: S => !S.meet.held, title: 'Jiří Kučera', text: () => '„Dole stojí půlka domu a nikdo neví, co dál. Rádio mluví o týdnu. Ty znáš lidi odshora dolů. Svoláš to?“',
    o: S => [['Sejít dolů a svolat všechny hned', () => { S.meet.called = S.meet.held = true; S.meet.at = S.t; K.spend(S, 50, { place: 'building', lit: true }); helped(S, 'meet', 'Dal(a) jsi dohromady dům: hlídky, voda a seznam těch, kdo potřebují pomoc.', 18); W.start(S); choice(S, 'Schůze domu', 'Vzal(a) jsi to do rukou, když nikdo nevěděl co dál.', 1); K.say(S, 'Za hodinu má každé patro jednoho člověka, na kterého se dá zaklepat. Rozpis visí na nástěnce.'); }],
      ['Ať to vezme někdo jiný', () => { S.meet.other = 1; S.trust -= 5; rel(S, 'kucera', -6); choice(S, 'Schůze domu', 'Nechal(a) jsi to na jiných. Dům se domlouval po patrech a každý jinak.', -1); K.say(S, 'Kučera pokrčí rameny. „Tak to nějak zkusíme. Kdyby ses rozmyslel(a), nástěnka je dole.“'); }]],
    miss: S => { S.meet.other = 1; } },
  gen: { d: 3, h0: 13, h1: 18, who: 'kucera', title: 'Jiří Kučera', text: () => '„Ve sklepě jsem našel starou centrálu, a běží! Dám ji do sklepní chodby, ať ji nikdo neukradne. Nabijeme telefony a svítilny celému domu. Pomůžeš mi?“',
    o: S => [['Ano, ale ven: aspoň šest metrů od oken a dveří', () => { S.gen = 'out'; S.flags.genOut = 1; K.spend(S, 40, { place: 'outside' }); avoided(S, 'Centrála stála venku, daleko od oken.'); helped(S, 'gen', 'Centrála běžela venku, daleko od oken, a nabíjela celý dům.', 12); rel(S, 'kucera', 12); if (S.hs) S.hs.safe = clamp(S.hs.safe + 10, 0, 100); choice(S, 'Centrála', 'Prodlužovačkou z parkoviště nabíjel celý dům a nikdo se neotrávil.', 1); K.say(S, 'Centrála vrčí u popelnic, přikrytá stříškou. V klubovně je nabíjecí místo.'); }],
      ['Do sklepa, a necháme otevřené dveře', () => { S.gen = 'gone'; S.bad.push('Centrála ve sklepě přiotrávila tři lidi oxidem uhelnatým.'); K.risk(S, 'gen', 'Souhlasil(a) jsi s centrálou ve sklepě.', 7); S.trust -= 10; rel(S, 'kucera', -18); S.P.health -= 10; S.P.mind -= 15; choice(S, 'Centrála', 'Otevřené dveře nestačily. Tři lidi odvezli s otravou oxidem uhelnatým.', -1); K.sfx(S, 'siren'); K.say(S, 'Za hodinu bolí hlava půlku přízemí. Hasiči vyvádějí tři lidi na vzduch. Oxid uhelnatý není cítit.', 'bad'); }],
      ['Radši ji vůbec nezapínat', () => { S.gen = 'no'; rel(S, 'kucera', -5); avoided(S, 'Centrálu jste radši nespustili.'); choice(S, 'Centrála', 'Bezpečné, ale dům zůstal bez nabíjení.', 0); K.say(S, 'Kučera ji zklamaně odveze zpátky.', 'ud'); }]],
    miss: S => { S.gen = 'no'; } },
  sit: { d: 3, h0: 18, h1: 21.5, who: 'martin', title: 'Martin Dvořák', text: () => '„Zítra od devíti jdu s hasiči pro umělé mléko, Hana bude u babičky ve druhém. Pohlídal(a) bys dopoledne Elišku?“',
    o: S => [['Slíbit, že přijdeš zítra mezi devátou a jednou', () => { promise(S, 'sit', 'martin', 'v pátek mezi 9. a 13. hodinou pohlídat Elišku u Dvořáků.', at(4, 13)); rel(S, 'martin', 4); K.say(S, 'Martin si oddechl. „Vážně díky. Spoléhám na tebe.“'); }],
      ['Říct rovnou, že to nestihneš', () => { rel(S, 'martin', -2); K.say(S, 'Martin: „Dobře, že to říkáš teď. Zeptám se Terezy.“'); }]] },
  rumor: { d: 4, h0: 13.5, h1: 17, who: 'martin', title: 'Martin Dvořák', text: () => '„Ve frontě říkali, že je voda v cisterně otrávená a že z města jdou rabovat. Mám to vyřídit na všechna patra?“',
    o: S => [...(K.vys && K.vys.zna(S, 'fama') ? [['Říct mu, co o tom hlásil rozhlas', () => { K.heardNews(S); avoided(S, 'Fámu jsi zastavil(a) dřív, než se rozšířila.'); helped(S, 'rumor', 'Vyvrátil(a) jsi fámu o otrávené vodě zprávou z rozhlasu.', 10); if (S.hs) S.hs.mood = clamp(S.hs.mood + 12, 0, 100); choice(S, 'Fáma o vodě', 'Rozhlas řekl, že voda je v pořádku. Lidé pili dál.', 1); K.say(S, 'Martin si oddechne: „Tak to napíšu na nástěnku slovo od slova. A s časem, kdy to říkali.“'); }]] : []), ['Počkat a ověřit to u hasičů', () => { K.spend(S, 30, { place: 'outside' }); K.heardNews(S); avoided(S, 'Fámu jsi ověřil(a), než se rozšířila.'); helped(S, 'rumor', 'Ověřil(a) jsi fámu o otrávené vodě a na nástěnku dal(a) pravdu.', 8); if (S.hs) S.hs.mood = clamp(S.hs.mood + 10, 0, 100); choice(S, 'Fáma o vodě', 'Hasiči ukázali rozbor. Voda byla v pořádku a lidé pili dál.', 1); K.say(S, 'Hasička ukáže papír s rozborem: „Kontrolovaná, dnes ráno.“ Přepisuješ to na nástěnku.'); }],
      ['Radši všechny varovat hned', () => { S.fear += 18; S.trust -= 8; if (S.hs) { S.hs.water -= 20; S.hs.mood -= 12; } K.risk(S, 'rumor', 'Rozšířil(a) jsi neověřenou zprávu.', 3); choice(S, 'Fáma o vodě', 'Lidé vylili dobrou vodu. Byla to jen fáma.', -1); K.say(S, 'Do večera vylili sousedé do sněhu sto litrů dobré vody. Rozhlas fámu vyvrátil.', 'bad'); }],
      ['Mávnout nad tím rukou', () => { S.fear += 7; choice(S, 'Fáma o vodě', 'Fáma obešla dům i bez tebe.', 0); K.say(S, 'Martin odejde. Ve třetím už o tom mluví taky.', 'ud'); }]] },
  meds: { d: 4, h0: 9, h1: 13, who: 'tereza', when: S => !(S.dum && S.dum.f.leky > 2), title: 'Tereza', text: () => '„Panu Novotnému z druhého došly prášky na srdce. Lékárna u nemocnice vydává, ale jsou to tři kilometry a venku je vánice.“',
    o: S => [['Předat recept hasičům, jezdí tam čtyřkolkou', () => { K.spend(S, 25, { place: 'outside' }); avoided(S, 'Do vánice jsi nešel (nešla) sám ani sama.'); helped(S, 'meds', 'Zařídil(a) jsi přes hasiče léky pro pana Novotného.', 12); rel(S, 'tereza', 14); choice(S, 'Léky ve vánici', 'Recept odvezli hasiči. Za tři hodiny byly prášky doma.', 1); K.say(S, 'Hasička recept vyfotí i zapíše. „Do tří hodin je máte. Nikdo sám pěšky, prosím.“'); }],
      ['Počkat, až vítr poleví, a jít ve dvou', () => { K.spend(S, 210, { place: 'outside', moving: true }); S.P.energy -= 15; helped(S, 'meds', 'Ve dvou jste vánicí donesli léky panu Novotnému.', 10); rel(S, 'tereza', 12); choice(S, 'Léky ve vánici', 'Ve dvou, s reflexní vestou a s tím, že dům ví kudy jdete. Vyšlo to.', 1); K.say(S, 'Tři hodiny závějemi. Tereza ví kudy jdete a kdy máte být zpátky.'); }],
      ['Vyrazit hned a sám nebo sama', () => { K.spend(S, 240, { place: 'outside', moving: true }); K.risk(S, 'storm', 'Vyrazil(a) jsi ve vánici na tři kilometry bez doprovodu.', 5); S.P.warm = Math.max(12, S.P.warm - 45); S.P.energy -= 30; S.P.health -= 12; helped(S, 'meds', 'Donesl(a) jsi léky panu Novotnému.', 6); choice(S, 'Léky ve vánici', 'Léky jsi donesl(a), ale málem jsi zůstal(a) v závěji.', -1); K.say(S, 'Dvakrát ztratíš cestu a necítíš prsty. Tereza je rozzlobená: „Mohli jsme hledat dva.“', 'bad'); }]],
    miss: S => { rel(S, 'tereza', -6); } },
  grill: { d: 4, h0: 18, h1: 22, who: 'tereza', when: S => !(S.dum && S.dum.os.mala.m === 'pryc'), title: 'Tereza', text: () => '„Ve druhém je z bytu cítit dřevěné uhlí. Paní Malá si dala do obýváku gril, aby se ohřála. Neotvírá mi a mně se motá hlava.“',
    o: S => [['Běžet dolů a dostat ji odtud', () => { const f = S.dum && S.dum.f; if (f) f.grilT = S.t; rel(S, 'tereza', 4); K.note(S, 'Druhé patro, dveře uprostřed: gril v obýváku. Nejdřív okna, pak gril na sníh a paní Malou ven na vzduch.'); K.say(S, 'Druhé patro, dveře uprostřed. Tereza volá za tebou: „Nejdřív okna! A sám ani sama tam nezůstávej!“', 'dul'); }],
      ['Doběhnout pro hasiče a do bytu nechodit', () => { K.spend(S, 25, { place: 'outside' }); avoided(S, 'Do zamořeného bytu šli hasiči s dýchacími přístroji.'); helped(S, 'grill', 'Přivedl(a) jsi hasiče k bytu, kde hořel gril.', 12); rel(S, 'tereza', 8); S.flags.mala = 1; choice(S, 'Gril v obýváku', 'Hasiči s maskami ji vynesli živou.', 1); K.say(S, 'Dva hasiči s maskami, tři minuty. Paní Malá bude v pořádku.'); }],
      ['Je to její byt', () => { S.trust -= 8; rel(S, 'tereza', -22); S.P.mind -= 14; S.bad.push('Paní Malá se přiotrávila grilem v obýváku. Věděl(a) jsi o tom.'); choice(S, 'Gril v obýváku', 'Našli ji ráno v bezvědomí. Přežila.', -1); K.say(S, 'Ráno ji hasiči vynášejí v bezvědomí. Tereza se na tebe nepodívá.', 'bad'); }]],
    miss: S => { rel(S, 'tereza', -6); } },
  hoard: { d: 5, h0: 9, h1: 13, who: 'kucera', title: 'Jiří Kučera', text: () => '„Pan Beran z prvního má v koupelně šedesát kanystrů vody a skříň konzerv. A my počítáme lžíce! Vyvěsíme to na nástěnku, ať to všichni vědí.“',
    o: S => [['Zajít za ním v klidu a zeptat se, čeho se bojí', () => { K.spend(S, 35, { place: 'building', lit: true }); helped(S, 'hoard', 'Pan Beran se po rozhovoru s tebou podělil o zásoby.', 14); rel(S, 'kucera', 4); if (S.hs) { S.hs.water = clamp(S.hs.water + 25, 0, 100); S.hs.food = clamp(S.hs.food + 20, 0, 100); } S.w.bottles = 9; choice(S, 'Zásoby pana Berana', 'Zeptal(a) ses, čeho se bojí. Druhý den otevřel spíž sám.', 1); K.say(S, '„Jako kluk jsem zažil hlad,“ řekne po chvíli. Odpoledne stojí před klubovnou dvacet kanystrů a bedna fazolí.'); }],
      ['Vyvěsit jeho jméno na nástěnku', () => { S.trust -= 9; S.fear += 8; rel(S, 'kucera', 6); if (S.hs) { S.hs.water += 8; S.hs.mood -= 18; } choice(S, 'Zásoby pana Berana', 'Zamkl se a do konce týdne nevyšel. Lidé začali počítat i cizí nákupy.', -1); K.say(S, 'Na dveřích pana Berana je do večera nápis. Nikdo se k němu nehlásí.', 'bad'); }],
      ['Nech ho, je to jeho', () => { rel(S, 'kucera', -4); choice(S, 'Zásoby pana Berana', 'Zásoby zůstaly za zavřenými dveřmi.', 0); K.say(S, 'Kučera zabručí a jde nosit vodu.'); }]] },
  fight: { d: 5, h0: 15, h1: 20, who: 'martin', title: 'Martin Dvořák', text: S => '„Kučera mi vzal z klubovny plynovou kartuši! Byla podepsaná. Viděl jsem ji u něj. Řekni mu, že je zloděj, nebo mu to řeknu já.“' + (S.org.plans > 1 ? '\n\nNa nástěnce visí rozpis i seznam půjčených věcí.' : ''),
    o: S => [...(S.org.plans > 1 ? [['Podívat se s ním do seznamu půjčených věcí', () => { K.spend(S, 15, { place: 'building', lit: true }); helped(S, 'peace', 'Spor o kartuši vyřešil seznam půjčených věcí.', 12); rel(S, 'martin', 10); rel(S, 'kucera', 12); choice(S, 'Hádka o kartuši', 'Seznam ukázal, že si ji půjčila kuchyň. Za čtvrt hodiny bylo po hádce.', 1); K.say(S, '„Kartuše Dvořák, půjčeno do kuchyně, pátek 11:20.“ Martin zrudne a jde se Kučerovi omluvit.'); }]] : []),
      ['Posadit je oba ke stolu a každého nechat domluvit', () => { K.spend(S, 60, { place: 'building', lit: true }); helped(S, 'peace', 'Usmířil(a) jsi Martina s panem Kučerou.', 12); rel(S, 'martin', 9); rel(S, 'kucera', 9); if (S.hs) S.hs.mood = clamp(S.hs.mood + 8, 0, 100); choice(S, 'Hádka o kartuši', 'Nejdřív křičeli, pak přiznali, že čtvrtou noc nespali.', 1); K.say(S, 'Kartuši si omylem vzala kuchyň. Oba jsou hlavně nevyspalí. Nakonec si podají ruku.'); }],
      ['Dát za pravdu Martinovi', () => { rel(S, 'martin', 12); rel(S, 'hana', 6); rel(S, 'kucera', -30); S.trust -= 6; choice(S, 'Hádka o kartuši', 'Kučera nic neukradl. Den s nikým nemluvil a rádio zmlklo.', -1); K.say(S, 'Kučera beze slova zavře dveře. Večer se kartuše najde v kuchyni.', 'bad'); }],
      ['Ať si to vyřídí mezi sebou', () => { rel(S, 'martin', -9); rel(S, 'kucera', -9); S.trust -= 5; if (S.hs) S.hs.mood -= 12; choice(S, 'Hádka o kartuši', 'Vyřídili. Od té doby chodí každý jindy.', -1); K.say(S, 'Z klubovny je slyšet křik. Děti jdou domů.', 'bad'); }]],
    miss: S => { rel(S, 'martin', -6); rel(S, 'kucera', -6); } },
  tired: { d: 6, h0: 8, h1: 12, who: 'tereza', when: S => S.tereza.met, title: 'Tereza', text: S => (S.tired.tereza || 0) >= 2 ? '„Promiň. Ruce se mi třesou a dvakrát jsem spletla lék. Spala jsem asi tři hodiny.“' : '„Dneska jsem poprvé spala šest hodin. To, že se střídáme, je to nejchytřejší, co tady máme. Dneska bych ale potřebovala volno.“',
    o: S => [['Poslat ji spát a vzít obchůzku za ni', () => { K.spend(S, 80, { place: 'building', lit: true }); S.tired.tereza = 0; if (S.hs) S.hs.health = clamp(S.hs.health + 14, 0, 100); helped(S, 'rest', 'Vzal(a) jsi za Terezu službu, aby se vyspala.', 10); rel(S, 'tereza', 16); avoided(S, 'Unavená sestra nerozdávala léky.'); choice(S, 'Vyčerpaná Tereza', 'Vyspala se a vydržela až do konce.', 1); K.say(S, 'Tereza ti dá sešit s dávkami a návodem, co hlídat. Spí, ještě než zavřeš dveře.'); }],
      ['Poprosit ji, ať to ještě den vydrží', () => { rel(S, 'tereza', -14); S.org.over++; K.risk(S, 'tired', 'Nechal(a) jsi vyčerpanou sestru rozdávat léky.', 4); if (S.hs) S.hs.health -= 15; choice(S, 'Vyčerpaná Tereza', 'Odpoledne omdlela na schodech.', -1); K.say(S, 'Odpoledne ji Kučera najde sedět na schodech. Omdlela. Teď potřebuje pomoc ona.', 'bad'); }]] },
  party: { d: 6, h0: 14, h1: 18, who: 'martin', title: 'Martin a Hana Dvořákovi', text: () => '„Elišce je dneska rok. Dort nebude, ale… nechceš přijít? Děti z domu chtějí průvod se světýlky.“',
    o: S => [['Uspořádat v klubovně oslavu pro celý dům', () => { K.spend(S, 100, { place: 'building', lit: true }); S.party = K.day(S); if (S.inv.candles >= 1) S.inv.candles--; S.P.mind = clamp(S.P.mind + 28, 0, 100); S.P.food = clamp(S.P.food + 10, 0, 100); all(S, 7); if (S.hs) S.hs.mood = clamp(S.hs.mood + 30, 0, 100); helped(S, 'party', 'První narozeniny Elišky slavil v klubovně celý dům.', 14); choice(S, 'Narozeniny', 'Dort ze sušenek, jedna svíčka a třicet lidí, kteří se před týdnem nezdravili.', 1); K.say(S, 'Dort ze sušenek a marmelády, jedna svíčka pod dohledem. Zpívá i pan Beran.'); }],
      ['Popřát a zůstat doma', () => { choice(S, 'Narozeniny', 'Popřál(a) jsi mezi dveřmi.', 0); K.say(S, 'Zdola je slyšet zpěv. Hana ti později nechá u dveří kousek dortu.', 'ud'); }]] },
  pipe: { d: 7, h0: 9, h1: 14, who: 'kucera', title: 'Jiří Kučera', text: () => '„Obleva! Ve sklepě povolila zamrzlá trubka a teče nám tam poslední voda z domovního rozvodu. Hadici nemám, záplaty taky ne. Co s tím?“',
    o: S => [['Zavřít hlavní uzávěr a trubku stáhnout duší z kola', () => { K.spend(S, 45, { place: 'building' }); K.use(S, 'tube', 1); S.flags.tube = 1; helped(S, 'pipe', 'Prasklou trubku jsi opravil(a) kusem duše z kola.', 12); rel(S, 'kucera', 14); if (S.hs) S.hs.water = clamp(S.hs.water + 12, 0, 100); choice(S, 'Prasklá trubka', 'Uzávěr, kus duše a dvě hadicové spony. Drželo to až do příjezdu instalatéra.', 1); K.say(S, 'Kus gumy, dvě spony, dotáhnout. Kučera zavýskne: „To bys měl(a) učit!“'); }],
      ['Podstavit kbelíky a zavřít uzávěr', () => { K.spend(S, 40, { place: 'building' }); rel(S, 'kucera', 5); choice(S, 'Prasklá trubka', 'Voda se zachránila do kbelíků, trubka čekala na instalatéra.', 0); K.say(S, 'Čtyři kbelíky užitkové vody na splachování. Aspoň něco.'); }],
      ['To je práce pro správce', () => { rel(S, 'kucera', -8); if (S.hs) { S.hs.water -= 15; S.hs.safe -= 8; } choice(S, 'Prasklá trubka', 'Do večera stálo ve sklepě dvacet centimetrů vody.', -1); K.say(S, 'Správce se nedovoláš. Do večera je sklep pod vodou.', 'bad'); }]] },
  leave: { d: 7, h0: 17, h1: 21, who: 'martin', title: 'Martin Dvořák', text: () => '„Už to nevydržíme. Hana balí, pojedeme k mým rodičům. Osmdesát kilometrů. Venku je ledovka, ale co když to už nikdy nenaskočí?“',
    o: S => [['Říct mu, co hlásí rádio, a nabídnout jim místo u sebe', () => { const ok = S.rel.martin >= 45 || S.trust >= 55; K.spend(S, 25, { place: 'building', lit: true }); if (ok) { avoided(S, 'Dvořákovi nejeli v noci po ledovce.'); helped(S, 'stay', 'Přesvědčil(a) jsi Dvořákovy, aby nejeli v noci po ledovce.', 12); rel(S, 'hana', 10); rel(S, 'martin', 10); choice(S, 'Noční odjezd', 'Zůstali. Věřili ti, protože tě za ten týden poznali.', 1); K.say(S, 'Martin dlouho mlčí. „Dobře. Do zítřka. Protože to říkáš ty.“'); } else { S.flags.gone = 1; choice(S, 'Noční odjezd', 'Neznali tě dost na to, aby ti věřili. Odjeli a skončili v příkopu, naštěstí bez zranění.', 0); K.say(S, 'Martin zavrtí hlavou. „Promiň, ale já tě skoro neznám.“ Za chvíli startují.'); } }],
      ['Pomoct jim naložit auto', () => { S.flags.gone = 1; K.risk(S, 'ice', 'Pomohl(a) jsi rodině s miminkem vyjet v noci na ledovku.', 4); S.P.mind -= 8; choice(S, 'Noční odjezd', 'Skončili v příkopu. Dvě hodiny čekali v zimě na pomoc.', -1); K.say(S, 'Koncová světla zmizí v mlze. Ráno hasiči říkají, že je vytáhli z příkopu. Všichni jsou v pořádku.', 'bad'); }]] },
  last: { d: 8, h0: 8, h1: 12, who: 'tereza', title: 'Tereza', text: () => '„Hasiči říkají, že naše čtvrť je dneska na řadě. Co uděláme, až to naskočí? Když zapneme všichni všechno, spadne to znovu.“',
    o: S => [['Domluvit s patry pořadí, co se zapne nejdřív', () => { K.spend(S, 45, { place: 'building', lit: true }); S.flags.order = 1; helped(S, 'order', 'Dům měl plán i na návrat proudu: nejdřív telefony a čerpadlo, spotřebiče postupně.', 10); if (!S.flags.brk) { S.flags.brk = 1; K.use(S, 'brk', 1); } avoided(S, 'Po návratu proudu nezapnul celý dům všechno najednou.'); choice(S, 'Návrat proudu', 'Každé patro mělo svou chvíli. Jistič domu to vydržel.', 1); K.say(S, 'Nejdřív telefony, světlo na chodbě a čerpadlo na vodu. Pračky až zítra. Doma vypínáš zásuvky.'); }],
      ['Hlavně ať to naskočí', () => { choice(S, 'Návrat proudu', 'Každý zapnul, co chtěl.', 0); K.say(S, 'Tereza se usměje. „To si přejeme všichni.“'); }]] }
};
const TITLE = { tereza: 'Tereza', martin: 'Martin', kucera: 'Kučera' };
W.visit = S => { const e = EV[S.kev], id = S.kev, done = () => { S.knock = null; S.kev = null; S.ev[id] = 2; };
  if (e.who === 'tereza') S.tereza.met = true; if (e.who === 'martin') S.martin.met = true; if (e.who === 'kucera') S.kucera.met = true;
  return { title: e.title, text: e.text(S), opts: e.o(S).map(([l, fn, off]) => K.o(l, () => { done(); fn(); }, off)) }; };
W.missed = S => { const e = EV[S.kev]; if (!e) return false; S.ev[S.kev] = 3; if (e.miss) e.miss(S); rel(S, e.who, -3); const n = TITLE[e.who] || e.title; K.note(S, n + (/ a /.test(n) ? ' u tebe klepali' : /á$|^Tereza$/.test(n) ? ' u tebe klepala' : ' u tebe klepal') + ', ale nikdo neotevřel.'); return true; };

W.minute = (S, dt, env) => {
  const T = S.t, d = K.day(S), h = K.hour(S), on = !K.nouze(S);
  if (on && !S.back) return;
  if (S.back) { if (!S.flags.normal) back(S); return; }
  if (S.hs && S.hsDay !== d && h >= 5) { S.hsDay = d; newDay(S); }
  for (const p of S.prom) if (!p.st && T > p.due) { p.st = -1; rel(S, p.who, -20); S.trust -= 4; K.note(S, 'Nesplněný slib: ' + p.text); K.say(S, 'Slib zůstal nesplněný: ' + p.text, 'bad'); }
  if (!S.knock && !S.kq.length && d >= 3) for (const id in EV) { const e = EV[id]; if (S.ev[id] || e.d !== d || h < e.h0 || e.mes && !S.mes) continue; if (e.when && !e.when(S)) { if (h > e.h1) S.ev[id] = 3; continue; } if (h > e.h1) { S.ev[id] = 3; if (e.miss) e.miss(S); continue; } if (!env.home && env.place !== 'flat') continue; if (h > 21.5) continue; S.ev[id] = 1; K.door(S, e.who, id); break; }
  K.once(S, 'storm', d === 4 && h >= 6, () => { K.note(S, 'Přišla vánice a silný mráz.'); K.say(S, 'Za oknem není vidět protější dům. Přišla vánice.', 'dul'); K.fact(S, 'week'); });
  K.once(S, 'thaw', d === 6 && h >= 12, () => { K.note(S, 'Obleva. Ze střech padá sníh a chodníky namrzají.'); K.say(S, 'Venku kape ze střech. Obleva, a pod sněhem led.', 'ud'); });
  /* zásobování večerky: dvakrát za týden přijede dodávka */
  for (const q of [3, 5, 7]) K.once(S, 'stock' + q, d === q && h >= 8, () => { if (S.shopRow === 'mob') return; const s = S.shop; s.water += 40; s.bread += 40; s.cans += 30; s.candles += 12; s.batteries += 8; s.gas += 3; s.litter += 4; K.note(S, 'Do večerky přijela dodávka. Lidí je hodně, zboží málo.'); });
  if (env.place === 'outside' && (h > 23 || h < 5) && T > 600) K.once(S, 'nw' + d, true, () => { K.risk(S, 'night', 'Chodil(a) jsi venku v noci bez doprovodu.', 1.5); });
  if (env.place === 'outside' && env.moving && K.sden(S) >= 6 && !S.flags.grit) K.once(S, 'slip', K.rnd(S) < .03 * dt, () => { S.P.health -= 9; S.bad.push('Uklouzl(a) jsi na neposypané ledovce před vchodem.'); K.say(S, 'Nohy ti ujely na ledu před vchodem. Bolí to. Posypat by to chtělo.', 'bad'); K.sfx(S, 'bang'); });
  if (S.hay > 0 && T > S.hayT + 1440) { S.hay = 0; K.say(S, 'Rýže v peřině už zkysla. Bylo potřeba ji sníst do druhého dne.', 'ud'); }
  if (S.cat === 'home' && T > S.catFed + 2880 && !S.flags.catHungry) { S.flags.catHungry = 1; rel(S, 'vlasta', -10); S.P.mind -= 5; K.say(S, 'Micka mňouká u prázdné misky. Už druhý den.', 'dul'); }
};
/* proud je zpátky: poslední klidná kapitola, hráč ji ukončí sám */
function back(S) {
  S.flags.normal = 1; S.knock = null; S.kev = null; S.kq.length = 0; const H = S.hs; if (H) S.days.push({ d: K.day(S), planned: S.plan && S.plan.d === K.day(S), min: Math.round(Math.min(...Object.values(H))), avg: Math.round(Object.values(H).reduce((a, b) => a + b) / 6) });
  for (const p of S.prom) if (!p.st) p.st = 1; S.lift.st = 'ok'; S.shopRow = S.shopRow === 'mob' ? 'mob' : S.shopRow; Object.assign(S.shop, { water: 60, bread: 40, cans: 60, candles: 20, batteries: 20, gas: 6, litter: 9 });
  S.phone.msgs.push({ h: K.timeStr(S), from: 'Máma', text: S.mes ? 'Nezhaslo! Sedíme tu se Zdenou, koukáme na žárovku a brečíme. Zavolej.' : 'Svítí nám to! Vám taky? Zavolej, až budeš moct.' });
  if (S.mes) return; K.say(S, 'Lednice vrčí, na chodbě se svítí a z celého sídliště je slyšet potlesk. Je to pryč.', 'good'); K.say(S, 'Projdi se, zavolej mámě, sejdi za sousedy do klubovny. Týden ukončíš na gauči.', 'tip');
}

/* ---------- nabídky: nové věci a místa ---------- */
W.boardText = S => !K.nouze(S) ? 'Přes rozpis služeb někdo napsal velkým písmem: DĚKUJEME.' : !S.hs ? 'Rozpis služeb.' : (planned(S) ? 'Dnešní práce je rozdělená.' : 'Dnešní rozpis je prázdný.') + ' Soudržnost domu ' + n0(Math.min(100, S.trust)) + ' %.';
const today = (S, id) => { const k = id + K.day(S); if (S.flags[k]) return true; S.flags[k] = 1; return false; };
const did = (S, id) => !!S.flags[id + K.day(S)];
const up = (S, k, v) => { if (S.hs) S.hs[k] = clamp(S.hs[k] + v, 0, 100); };
W.menu = (S, id, m) => {
  const on = !K.nouze(S), I = S.inv, F = S.flags, h = K.hour(S), d = K.day(S), add = (l, fn, off) => m.opts.push(K.o(l, fn, off)), top = (l, fn, off) => m.opts.unshift(K.o(l, fn, off)), T = S.t;
  if (m.opts.length === 0 && S.knock && id === 'flatDoor') return m;
  switch (id) {
    case 'board':
      if (!S.hs && !on && S.meet.other && !S.meet.held) top('Nabídnout, že povedeš rozpis domu', () => { S.meet.held = S.meet.called = true; S.meet.at = T; K.spend(S, 40, { place: 'building' }); K.deed(S, 'meet', 'Dal(a) jsi dohromady dům: hlídky, voda a seznam těch, kdo potřebují pomoc.', 14); W.start(S); K.say(S, 'Radši pozdě. Každé patro má jednoho člověka a klubovna v přízemí se otevírá.'); });
      if (canPlan(S)) top('Naplánovat den domu', () => { S.out.push({ k: 'plan' }); });
      if (S.hs && !on) {
        if (I.chalk && !F.chalk) add('Zavést křídové značky na dveřích', () => { F.chalk = 1; K.spend(S, 25, { place: 'building' }); K.use(S, 'chalk', 1); up(S, 'health', 16); S.trust += 3; K.say(S, 'Fajfka: jsme v pořádku. Kolečko: potřebujeme pomoc. Obchůzka trvá místo hodiny deset minut.'); });
        if (I.xmas && !F.xmas) add('Rozvěsit po schodišti vánoční řetěz na baterie', () => { I.batteries--; F.xmas = 1; K.spend(S, 20, { place: 'building' }); K.use(S, 'xmas', 1); up(S, 'safe', 14); up(S, 'mood', 14); S.trust += 3; K.say(S, 'Barevná světýlka od přízemí nahoru. Nikdo už nepadá ze schodů a děti počítají žárovky.'); }, I.batteries < 1);
        if (F.genOut && I.sheet && !F.sheet2) add('Vyvěsit z balkonu prostěradlo s časy vody a polévky', () => { F.sheet2 = F.sheet = 1; K.use(S, 'sheet', 1); up(S, 'mood', 8); up(S, 'water', 6); K.say(S, 'Čte to i vedlejší vchod. Lidé chodí na čas a fronty jsou kratší.'); });
      } break;
    case 'closet': if (F.closet && !I.xmas && !F.box) add('Vzít krabici s vánočním řetězem a bublinkovou fólií', () => { F.box = 1; I.xmas = 1; I.bubble = 1; K.sfx(S, 'take'); K.say(S, 'Řetěz na baterie svítí i bez zásuvky. Fólie drží teplo, stačí ji přilepit na okno.'); }); break;
    case 'window': if (!on) { if (I.bubble && !S.ins.bub) add('Přilepit na okno bublinkovou fólii', () => { S.ins.bub = 1; S.vent = false; K.use(S, 'bub', 1); K.spend(S, 10); K.say(S, 'Vzduch v bublinkách izoluje a světlo projde dál.'); }, !I.tape);
        if (I.shade && !S.ins.shade) add('Dát do okna na noc sluneční clonu z auta', () => { S.ins.shade = 1; K.use(S, 'shade', 1); K.say(S, 'V létě chrání auto před horkem, teď odráží teplo zpátky do bytu.'); }); } break;
    case 'car': if (F.trunk && !I.shade && !S.ins.shade) add('Vzít sluneční clonu z předního skla', () => { I.shade = 1; K.sfx(S, 'take'); K.say(S, 'Stříbrná fólie odráží teplo oběma směry.'); }); break;
    case 'bed': if (!I.sheet) add('Vzít staré prostěradlo', () => { I.sheet = 1; K.sfx(S, 'take'); K.say(S, 'Velká bílá plocha. S fixem je z ní dopis, který přečte celé sídliště.'); });
      if (S.hay > 0) add('Sníst porci teplé rýže z peřiny (' + S.hay + ')', () => { S.hay--; K.gain(S, 'hay', 1); K.spend(S, 8); S.P.food = clamp(S.P.food + 26, 0, 100); S.P.warm = clamp(S.P.warm + 8, 0, 100); K.say(S, 'Měkká a pořád teplá. Peřina vaří zadarmo.'); }); break;
    case 'planter': if (!on && I.sheet && !F.sheet && S.vlasta.st === 'home' && S.vlasta.met && S.vlasta.eta == null) add('Vyvěsit prostěradlo KYSLÍK, 6. PATRO a podsvítit ho baterkou', () => { F.sheet = 1; K.use(S, 'sheet', 1); S.vlasta.eta = T + K.between(S, 60, 110); K.note(S, 'Z balkonu visí nápis KYSLÍK, 6. PATRO.'); K.say(S, 'Bílý obdélník svítí do tmy. Projíždějící hasiči zablikají majáky: vidí to.'); }, !(S.torchOn || K.daylight(S) > .3));
      if (!on && !S.meet.held && d >= 2 && h > 8 && h < 20) add('Svolat dům: bušit vařečkou do poklice', () => { K.use(S, 'gong', 1); S.meet.called = true; S.meet.at = T + 25; S.meet.missed = false; K.sfx(S, 'gong'); K.note(S, 'Svolal(a) jsi dům poklicí. Lidé se scházejí v přízemí.'); K.say(S, 'Je to slyšet přes celý blok. Okna se otevírají. „Za půl hodiny dole u nástěnky!“'); }); break;
    case 'shelf': if (!I.chalk) add('Vzít krabičku barevných kříd', () => { I.chalk = 1; K.sfx(S, 'take'); K.say(S, 'Zbyly po dětech minulých nájemníků. Křídou se dá psát i na dveře.'); }); break;
    case 'lowCab': if (!F.rum) add('Vzít láhev rumu', () => { F.rum = 1; I.rum = 1; K.sfx(S, 'take'); }); if (I.rum) add('Zahřát se panákem', () => { I.rum -= .25; if (I.rum < .2) I.rum = 0; K.use(S, 'rumd', 1); K.risk(S, 'rum', 'Zahříval(a) ses alkoholem.', 2); S.P.mind = clamp(S.P.mind + 4, 0, 100); S.P.warm -= 14; K.say(S, 'V obličeji je ti teplo, ale tělo ho právě ztrácí. Alkohol v zimě klame.', 'bad'); }, on); break;
    case 'sled': m.title = 'Sáňky na balkoně'; if (!I.sled) add('Vzít sáňky', () => { I.sled = 1; K.sfx(S, 'take'); K.say(S, 'Barel vody váží šedesát kilo. Na sněhu ho utáhne jeden člověk.'); }); else m.text = 'Sáňky máš dole u vchodu.'; break;
    case 'tanker': if (I.sled && S.hs) add('Přivézt na sáňkách barel vody pro dům', () => { today(S, 'sled'); K.spend(S, 30, { place: 'outside', moving: true }); K.use(S, 'sled', 1); up(S, 'water', 18); S.trust += 2; S.P.energy -= 4; K.say(S, 'Šedesát litrů na jeden zátah. U klubovny už čekají s hrnci.'); }, did(S, 'sled') || d >= 7);
      if (I.sled && d >= 7 && S.hs) m.text += ' Sníh roztál, sáňky už nejedou.'; break;
    case 'entrance': if (!on) { if (S.st.empt >= 2 && !F.alarm) add('Natáhnout ke dveřím šňůru s prázdnými plechovkami', () => { F.alarm = 1; K.use(S, 'alarm', 1); up(S, 'safe', 14); K.sfx(S, 'cans'); K.say(S, 'Kdo otevře, zacinká. Hlídka může sedět v teple.'); });
        if (I.litter && d >= 4 && !F.grit) add('Posypat náledí kočičím stelivem', () => { I.litter--; F.grit = 1; K.use(S, 'litter', 1); K.spend(S, 8, { place: 'outside' }); up(S, 'safe', 8); avoided(S, 'Posypaný chodník: nikdo si nezlomil nohu.'); K.say(S, 'Drží to i v mrazu, kdy sůl přestává fungovat, a pytel už tu byl.'); }); } break;
    case 'shop': if (!K.shopOpen(S)) break; if (on) { m.text = 'Pan Tuan svítí všemi zářivkami. „Karty zase jedou. Ale vám dám kávu tak.“'; }
      if (S.shopRow === 'on') break; const buy = (k, l, price, g) => add(l + ' (' + Math.floor(S.shop[k]) + ')', () => K.buy(S, k, price, g), S.shop[k] < 1);
      buy('gas', 'Plynová kartuše za 160 Kč', 160, 'gas'); buy('litter', 'Kočičí stelivo za 45 Kč', 45, 'litter');
      if (!on && d >= 3 && S.shopRow !== 'mob') { if (owed(S, 'debt')) top('Splnit slib: pomoct s vykládkou', () => { keep(S, 'debt'); K.spend(S, 60, { place: 'outside', moving: true }); S.P.energy -= 8; choice(S, 'Dluh u Tuana', 'Vzal(a) jsi na dluh a dluh jsi odpracoval(a).', 1); K.say(S, 'Čtyřicet beden. Tuan: „Vám budu věřit i bez papíru.“'); }, !K.shopOpen(S));
        else if (!S.prom.some(p => p.id === 'debt')) add('Vzít dvě konzervy a vodu na dluh', () => { I.cans += 2; S.w.bottles = Math.min(9, S.w.bottles + 1.5); promise(S, 'debt', 'tuan', 'do zítřejšího večera pomoct Tuanovi s vykládkou.', at(d + 1, 16)); K.say(S, 'Tuan zapíše jméno do sešitu. „Zítra vykládám. Přijdete?“'); }, S.rel.tuan < 30); }
      break;
    case 'kucera': if (S.knock || S.t < 0) break; if (on) { m.text = '„Vidíš to? Svítí i na chodbě! Tranzistorák si ale nechám na baterky.“'; m.opts.length = 0; break; } if (S.t > 1440) {
        const p = owed(S, 'bat'); if (p || !S.prom.some(q => q.id === 'bat')) add(p ? 'Splnit slib: dát mu baterie do rádia' : 'Dát mu sadu baterií do rádia', () => { I.batteries--; if (p) keep(S, 'bat'); else { S.prom.push({ id: 'bat', st: 2 }); rel(S, 'kucera', 14); } F.radioFed = 1; up(S, 'mood', 12); K.say(S, 'Rádio zesílí. Kučera pustí hlasitost na celou chodbu.'); }, I.batteries < 1);
        if (!S.prom.some(q => q.id === 'bat')) add('Slíbit mu baterie do zítřka', () => { promise(S, 'bat', 'kucera', 'do zítřejšího večera sehnat Kučerovi baterie do rádia.', at(d + 1, 20)); rel(S, 'kucera', 3); K.say(S, 'Kučera: „Na tebe je spoleh, viď? Bez rádia jsme slepí.“'); });
        if (I.rum) add('Vyměnit rum za dvě sady baterií', () => { I.rum = 0; I.batteries += 2; K.use(S, 'rum', 1); rel(S, 'kucera', 6); K.say(S, 'Kučera láhev uloží: „Na oslavu, až to naskočí.“ Dvě sady baterií jsou tvoje.'); });
        chat(S, 'kucera', add, ['„Čtyřicet let tu opravuju výtah. Lidi jsem potkával jen mezi patry.“', '„Víš, co je na tom nejlepší? Že mi zase někdo klepe na dveře.“', '„Žena by měla radost. Vždycky chtěla, ať se s někým seznámím.“']);
      } break;
    case 'martin': if (S.knock || S.t < 0) break; if (F.gone) { m.title = 'Dvořákovi'; m.text = 'Prázdný byt. Na dveřích je lístek: „Jeli jsme k našim.“'; m.opts.length = 0; break; } if (on) { m.text = '„Eliška kouká na lampičku jako na zázrak. Přijďte v neděli na oběd. Vážně.“'; m.opts.length = 0; break; }
      if (owed(S, 'sit')) top('Splnit slib: pohlídat Elišku', () => { keep(S, 'sit'); K.spend(S, 100, { place: 'building', lit: true }); S.P.mind = clamp(S.P.mind + 12, 0, 100); K.deed(S, 'sit', 'Pohlídal(a) jsi Elišku, jak jsi slíbil(a).', 8); choice(S, 'Slib Dvořákovým', 'Přišel (přišla) jsi, jak jsi slíbil(a).', 1); K.say(S, 'Eliška ti usnula na rameni. Martin se vrátil se dvěma plechovkami mléka.'); }, !(d === 4 && h >= 8.5 && h < 13));
      if (S.t > 1440) chat(S, 'martin', add, ['„Eliška se naučila říkat tma.“', '„Před týdnem jsem nevěděl, jak se jmenuješ. Divný, co?“', '„Až to skončí, koupím vařič, vodu a pořádnou deku. Slibuju.“']); break;
    case 'vlasta': if (S.vlasta.st !== 'home' && !S.cat && F.catHeard !== 2) { F.catHeard = 1; add('Vzít k sobě kočku Micku', () => { F.catHeard = 2; S.cat = 'home'; S.catFed = S.t; K.use(S, 'cat', 0); promise(S, 'cat', 'vlasta', 'starat se o Micku, než se paní Horáková vrátí.', 1e9); K.say(S, 'Micka se ti schová pod bundu. Osm stupňů v bytě jí nevadí, samota ano.'); }); m.text += ' Pod postelí svítí dvě oči.'; } break;
    case 'cat': m.title = 'Micka'; m.text = S.t > S.catFed + 1440 ? 'Sedí u prázdné misky a kouká na tebe.' : 'Přede. Je to malé topení se srstí.'; if (!did(S, 'catp')) add('Vzít si ji na klín', () => { today(S, 'catp'); K.spend(S, 25); K.gain(S, 'cat', 6); S.P.warm = clamp(S.P.warm + 12, 0, 100); S.P.mind = clamp(S.P.mind + 9, 0, 100); K.say(S, 'Třicet osm stupňů, čtyři kila. Hřeje a uklidňuje zároveň.'); });
      add('Nakrmit ji z konzervy', () => { I.cans--; S.st.empt++; S.catFed = S.t; F.catHungry = 0; S.P.food = clamp(S.P.food + 12, 0, 100); K.say(S, 'Půlka pro Micku, půlka pro tebe.'); }, I.cans < 1 || S.t < S.catFed + 600); break;
    case 'bike': m.title = 'Kolo v klubovně'; m.text = F.tube ? 'Bez jedné duše. Leží teď na trubce ve sklepě.' : 'Na předním kole je staré dynamo s lampou.'; if (!on) add('Šlapat na místě a svítit dynamem', () => { today(S, 'bike'); K.spend(S, 25, { place: 'building', lit: true, moving: true }); K.use(S, 'bike', 1); S.P.warm = clamp(S.P.warm + 18, 0, 100); S.P.energy -= 5; up(S, 'mood', 7); K.say(S, 'Světlo, a ještě tě to zahřálo. Děti už stojí frontu.'); }, did(S, 'bike') || S.P.energy < 15); break;
    case 'crate': m.title = 'Bedna Vezmi a dej'; m.text = 'Přepravka od mléka jako obchod bez peněz. Je v ní: konzervy ' + S.box.cans + ', svíčky ' + S.box.candles + ', baterie ' + S.box.batteries + ', deky ' + S.box.blankets + '.'; if (!on) {
        const give = (k, l, need, v) => add('Dát: ' + l, () => { I[k]--; S.box[k]++; S.given++; K.use(S, 'box', 1); up(S, need, v); S.trust += 2; if (S.given === 3) K.deed(S, 'box', 'Bedna Vezmi a dej fungovala díky tobě pro celý dům.', 8); K.say(S, 'Do večera je to pryč a v bedně leží něco jiného.'); }, I[k] < 1);
        give('cans', 'konzervu', 'food', 6); give('candles', 'svíčku', 'mood', 3); give('batteries', 'sadu baterií', 'safe', 5); give('blankets', 'deku', 'heat', 6);
        const take = (k, l) => S.box[k] > 0 && add('Vzít: ' + l, () => { S.box[k]--; I[k]++; S.taken++; if (S.taken > S.given + 1) { S.trust -= 3; K.say(S, 'Bereš víc, než dáváš. Někdo si toho všiml.'); } else K.say(S, 'Od toho tu ta bedna je.'); });
        take('cans', 'konzervu'); take('candles', 'svíčku'); take('batteries', 'baterie'); take('blankets', 'deku'); } break;
    case 'clubDoor': m.title = 'Kočárkárna'; m.text = 'Zamčeno. Na dveřích visí cedulka: Klíč má pan Kučera.'; break;
    case 'club': club(S, m, add); break;
    case 'contact': if (S.kit === d && !did(S, 'ate') && h > 10.5 && h < 19) top('Dát si polévku ze společné kuchyně', () => { today(S, 'ate'); K.spend(S, 25, { place: 'outside', lit: true }); K.use(S, 'soup', 1); S.P.food = clamp(S.P.food + 38, 0, 100); S.P.warm = clamp(S.P.warm + 20, 0, 100); S.P.mind = clamp(S.P.mind + 6, 0, 100); K.say(S, 'Horká čočka, chleba a místo na lavici mezi sousedy.'); }); break;
    case 'sofa': if (S.back) top(S.mes ? 'Ukončit měsíc a podívat se na vyhodnocení' : 'Ukončit týden a podívat se na vyhodnocení', () => { S.done = 1; K.spend(S, 1); }); break;
  }
  return m;
};
function chat(S, who, add, lines) { if (S.seen[who] === K.day(S)) return; add('Zeptat se, jak se drží', () => { S.seen[who] = K.day(S); S.knock = null; K.spend(S, 12, { place: 'building', lit: true }); rel(S, who, 6); if (who === 'martin') rel(S, 'hana', 5); S.P.mind = clamp(S.P.mind + 4, 0, 100); const n = S.flags['ch_' + who] = (S.flags['ch_' + who] || 0) + 1; K.say(S, lines[(n - 1) % lines.length]); }); }
function club(S, m, add) {
  const d = K.day(S), h = K.hour(S), on = !K.nouze(S), H = S.hs || { heat: 50 }, warm = H.heat > 35, F = S.flags; m.title = 'Klubovna';
  if (on) { m.text = 'Někdo rozsvítil a všichni mžourají. Podáváte si ruce, někteří se objímají. Rozpis služeb si nechá Eliška na památku.'; add(S.mes ? 'Rozloučit se s tímhle měsícem a podívat se na vyhodnocení' : 'Rozloučit se s týdnem a podívat se na vyhodnocení', () => { S.flags.bye = 1; S.done = 1; K.spend(S, 1); }); return; }
  m.text = warm ? 'Koberce na zdech, matrace, dvacet lidí. Je tu tepleji než v kterémkoli bytě.' : 'Sedí tu pár lidí v bundách. Potřebovalo by to utěsnit.';
  if (S.party === d) m.text = 'Na zdi visí papírové vločky a na stole dort ze sušenek.';
  add('Přisednout si a chvíli být s ostatními', () => { S.flags['cl' + d] = 1; K.spend(S, 45, { place: 'building', lit: true }); S.P.warm = clamp(S.P.warm + (warm ? 24 : 8), 0, 100); S.P.mind = clamp(S.P.mind + 12, 0, 100); all(S, 2); K.use(S, 'clubu', 1); K.say(S, ['Někdo vypráví, jak v devadesátém sedmém spali na střeše. Čas běží rychleji.', 'Pan Beran učí děti mariáš. Hraje se o sušenky.', 'Hodinu nikdo nemluví o elektřině. Jen o tom, kdo kde vyrůstal.'][d % 3]); }, !!F['cl' + d]);
  if (S.gen === 'out') add('Nabít telefon a baterku z centrály', () => { today(S, 'gen'); S.phone.bat = Math.min(100, S.phone.bat + 70); S.inv.torchBat = S.inv.torch ? 100 : 0; S.laptop = Math.min(100, S.laptop + 30); K.spend(S, 40, { place: 'building', lit: true }); K.use(S, 'genu', 1); K.say(S, 'Prodlužovačka vede oknem na parkoviště. Dvanáct telefonů v jedné rozdvojce.'); }, did(S, 'gen'));
  if ((S.vlasta.talk || 0) > 0 && !F.tale) add('Vyprávět dětem, jak paní Horáková spojovala hovory', () => { F.tale = 1; K.spend(S, 30, { place: 'building', lit: true }); up(S, 'mood', 12); S.trust += 2; K.say(S, 'Děti spojují provázky mezi hrníčky. Celý večer se ozývá: „Ústředna, koho vám dám?“'); });
  if (S.inv.cards && !F.cardsC) add('Půjčit klubovně hrací karty', () => { F.cardsC = 1; K.gain(S, 'cards', 10); up(S, 'mood', 10); S.trust += 2; K.say(S, 'Do večera je z nich turnaj. Vrátí se ohmatané, ale všechny.'); });
  if (S.tereza.met) chat(S, 'tereza', add, ['Tereza: „Měla jsem hlad po obyčejném rozhovoru. Díky.“', 'Tereza: „Ve výtahu jsem si slíbila, že budu znát sousedy jménem. Už jich mám osmnáct.“', 'Tereza: „Nejvíc lidem chybí, že se jich někdo zeptá.“']);
  if (F.gate === 'in') chat(S, 'radek', add, ['Radek: „Kluk říká, že je to nejlepší tábor v životě.“', 'Radek: „V práci vidím lidi v nejhorší chvíli. Tady je vidím v té druhé.“']);
}
W.cook = (S, boil, can) => S.inv.rice > 0 ? [K.o('Přivést k varu rýži a dovařit ji v peřině', () => { S.inv.rice--; const k = S.w.pot >= 1 ? 'pot' : 'bottles'; S.w[k] -= 1; boil(S, () => { S.hay = 3; S.hayT = S.t; K.use(S, 'hay', 0); K.say(S, 'Pět minut varu, poklice, deka a peřina. Za hodinu jsou tři porce hotové bez dalšího plynu.'); }); }, !can || S.hay > 0 || Math.max(S.w.pot, S.w.bottles) < 1 || !(S.flags.duvet || S.inv.blankets > 0))] : [];
W.phone = S => K.nouze(S) ? [K.o(S.flags.blamp ? 'Sundat telefon zpod láhve' : 'Postavit telefon pod láhev s vodou jako lampu', () => { S.flags.blamp = S.flags.blamp ? 0 : 1; S.phone.light = !!S.flags.blamp; S.torchOn = false; if (S.flags.blamp) K.use(S, 'blamp', 0); K.say(S, S.flags.blamp ? 'Voda v láhvi rozptýlí ostrý kužel do celého pokoje.' : 'Láhev je zase jen láhev.'); })] : [];

/* ---------- úkoly, body, úspěchy ---------- */
W.goals = (S, c, add) => {
  if (c === 10) { add('mumc', 'Zavolej mámě', S.flags.mumBack); add('byes', S.mes ? 'Sejdi za sousedy do klubovny, nebo si sedni na gauč a měsíc ukonči' : 'Sejdi za sousedy do klubovny, nebo si sedni na gauč a týden ukonči', false); return; }
  for (const p of S.prom) if (!p.st && p.due < 1e8) add('p' + p.id, 'Slib: ' + p.text, false);
  if (!S.hs) add('lead', 'Dům potřebuje domluvu. Svolej ho u nástěnky v přízemí.', false);
  else { const lo = NEEDS.slice().sort((a, b) => S.hs[a[0]] - S.hs[b[0]])[0]; add('plan', 'Naplánuj dnešní práci na nástěnce v přízemí', planned(S)); if (S.hs[lo[0]] < 45) add('need', 'Domu nejvíc chybí: ' + lo[1].toLowerCase(), false); add('club', 'Zastav se v klubovně za sousedy', S.flags['cl' + K.day(S)]); if (S.kit === K.day(S)) add('eat', 'Na dvoře se vaří. Dej si polévku.', did(S, 'ate')); }
  if (c === 7) add('warm7', 'Přidej další vrstvu izolace: fólie, clona, noviny', S.ins.bub || S.ins.shade || S.flags.newsShoes);
  if (c === 9 && !S.flags.grit) add('grit', 'Před vchodem je led. Posyp ho.', false);
};
W.points = S => S.org.plans * 10 + S.safe.length * 5 + S.prom.filter(p => p.st === 1 && p.due).length * 10;
W.REUSE = ['bub', 'shade', 'blamp', 'hay', 'gong', 'sheet', 'chalk', 'sled', 'bike', 'tube', 'litter', 'xmas', 'alarm', 'box', 'cat', 'rum'];
const avgRel = S => { const k = known(S), l = Object.keys(k).filter(q => k[q]); return l.length ? l.reduce((a, q) => a + S.rel[q], 0) / l.length : 0; };
W.ACH = [
  { id: 'plan1', p: 15, h: 'Rozpis na nástěnce', x: 'Naplánuj první den celého domu.', c: S => S.org.plans >= 1 },
  { id: 'plan4', p: 40, h: 'Správce bez smlouvy', x: 'Naplánuj aspoň čtyři dny.', c: S => S.org.plans >= 4 },
  { id: 'fit', p: 25, h: 'Každý na svém místě', x: 'Dej osmkrát práci tomu, kdo ji umí nejlíp.', c: S => S.org.fit >= 8 && S.org.over === 0 },
  { id: 'word', p: 25, h: 'Slovo platí', x: 'Splň dva sliby a žádný neporuš.', c: S => S.prom.filter(p => p.st === 1 && p.due < 1e8).length >= 2 && !S.prom.some(p => p.st < 0) },
  { id: 'friends', p: 40, h: 'Znáš je jménem', x: 'Měj pevný vztah s pěti sousedy.', c: S => { const k = known(S); return Object.keys(k).filter(q => k[q] && S.rel[q] >= 65).length >= 5; } },
  { id: 'peace', p: 25, h: 'Oba dva ke stolu', x: 'Urovnej spor mezi sousedy.', c: S => S.deeds.some(d => d.id === 'peace') },
  { id: 'cog', p: 25, h: 'Neviditelný plyn', x: 'Zabraň otravě z centrály nebo grilu.', c: S => S.gen === 'out' || S.deeds.some(d => d.id === 'grill') },
  { id: 'lights', p: 15, h: 'Vánoce v lednu', x: 'Rozsviť schodiště vánočním řetězem.', c: S => S.flags.xmas },
  { id: 'hay', p: 15, h: 'Peřina vaří', x: 'Dovař jídlo v peřině bez plynu.', c: S => S.u.hay && S.u.hay.v > 0 },
  { id: 'party', p: 25, h: 'Jedna svíčka na dortu', x: 'Oslavte s domem Eliščiny narozeniny.', c: S => S.party },
  { id: 'careful', p: 40, h: 'Bez zbytečného rizika', x: 'Dočkej se proudu, čtyřikrát se vyhni nebezpečí a sám ani sama žádné nevytvoř.', c: S => S.back && !S.risk.length && S.safe.length >= 4 }
];
W.ITEMS = {
  bub: { h: 'Bublinková fólie na okně', g: () => 'Izolovala okno v kuchyni a světlo propustila.', w: v => 6 + v * .1, r: 'Schovej fólii z balíků. Na sklo ji přichytí voda nebo páska.' },
  shade: { h: 'Sluneční clona z auta', g: () => 'Odrážela teplo zpátky do bytu.', w: v => 5 + v * .1, r: 'Lesklá clona nebo záchranná fólie v okně pomůže v zimě i v létě.' },
  blamp: { h: 'Láhev s vodou jako lampa', g: v => 'Telefon pod láhví osvětlil pokoj na ' + n1(v) + ' h.', w: v => 6 + v * 4, r: 'Svítící telefon postav pod průhlednou láhev s vodou. Světlo se rozptýlí.' },
  hay: { h: 'Hrnec v peřině', g: v => v > 0 ? 'Dovařil ' + n0(v) + ' porce bez dalšího plynu.' : 'Rýže se dovařila, ale zůstala nesnědená.', w: v => 5 + v * 6, r: 'Přiveď k varu, pět minut povař a zabal hrnec do dek. Maso před jídlem znovu provař.' },
  gong: { h: 'Poklice a vařečka', g: () => 'Svolaly celý dům za půl hodiny.', w: () => 12, r: 'Domluvte si v domě zvuk, který znamená: sejdeme se dole.' },
  sheet: { h: 'Prostěradlo s nápisem', g: () => 'Řeklo celému sídlišti, co telefon nemohl.', w: () => 14, r: 'Velký nápis v okně nebo na balkoně funguje i bez signálu.' },
  chalk: { h: 'Křída na dveřích', g: () => 'Zkrátila obchůzku domu z hodiny na deset minut.', w: () => 10, r: 'Jednoduchá značka na dveřích ukáže, kdo je v pořádku a kdo potřebuje pomoc.' },
  sled: { h: 'Sáňky na vodu', g: v => 'Přivezly domu ' + n0(v * 60) + ' l vody.', w: v => 8 + v * 4, r: 'Sáňky, kočárek nebo taška na kolečkách ušetří záda.' },
  bike: { h: 'Kolo s dynamem', g: v => n0(v) + 'krát svítilo a hřálo zároveň.', w: v => 4 + v * 4, r: 'Dynamo svítí bez baterií a šlapání zahřeje.' },
  tube: { h: 'Duše z kola na trubce', g: () => 'Zastavila vodu z prasklé trubky.', w: () => 18, r: 'Zjisti, kde je hlavní uzávěr vody. Guma a dvě hadicové spony trubku dočasně utěsní.' },
  litter: { h: 'Kočičí stelivo', g: v => 'Posloužilo ' + n0(v) + 'krát: do suchého záchodu nebo na led.', w: v => 6 + v * 3, r: 'Jeden pytel steliva: suchý záchod, náledí i rozlitý olej.' },
  xmas: { h: 'Vánoční řetěz na baterie', g: () => 'Rozsvítil celé schodiště.', w: () => 14, r: 'LED řetěz na baterie svítí desítky hodin a nehrozí od něj požár jako od svíček.' },
  alarm: { h: 'Plechovky na šňůře', g: () => 'Hlídaly vchod místo lidí.', w: () => 10, r: 'Prázdné plechovky ohlásí každého, kdo otevře dveře.' },
  box: { h: 'Bedna Vezmi a dej', g: v => 'Dal(a) jsi do ní ' + n0(v) + ' věcí.', w: v => 5 + v * 4, r: 'Společná bedna v domě přesune přebytky tam, kde chybí.' },
  cat: { h: 'Micka jako termofor', g: () => 'Hřála, uklidňovala a paní Horáková o ni neměla strach.', w: v => 7 + v * .1, r: 'Mysli i na zvířata: krmivo na týden, přepravka, voda.' },
  rum: { h: 'Rum na výměnu', g: () => 'Vyměnil(a) jsi ho za dvě sady baterií.', w: () => 9, r: 'V zásobách mívá cenu to, co se dá vyměnit. Na zahřátí se alkohol nehodí.' },
  clubu: { h: 'Společná klubovna', g: v => n0(v) + 'krát ses zahřál(a) mezi lidmi.', w: v => 8 + v * 4, r: 'Najděte v domě jednu místnost, kde se v nouzi sejdete.' },
  genu: { h: 'Centrála na dvoře', g: v => n0(v) + 'krát nabila telefon i svítilny.', w: v => 8 + v * 4, r: 'Centrála patří jen ven, aspoň šest metrů od oken a dveří. Ani otevřená garáž nestačí.' },
  rumd: { bad: 1, h: 'Alkohol na zahřátí', g: () => 'Tělo po něm teplo ztrácí rychleji.', r: 'V zimě pij horký čaj. Alkohol jen klame.' }
};

/* ---------- závěr ---------- */
W.areas = S => {
  const k = known(S), l = Object.keys(k).filter(q => k[q]), kept = S.prom.filter(p => p.st === 1 && p.due && p.due < 1e8).length, broke = S.prom.filter(p => p.st < 0).length, best = l.slice().sort((a, b) => S.rel[b] - S.rel[a])[0];
  const joint = [S.meet.held, S.u.soup, S.u.clubu, S.party, S.given > 2, S.deeds.some(d => d.id === 'hoard'), S.guest === 'in' || S.guest === 'helped', S.flags.gate === 'in' || S.flags.gate === 'fire'].filter(Boolean).length, left = S.houses.filter(h => h.left).length;
  const can = Math.max(1, K.day(S) - 2), g = S.org, w = S.risk.reduce((a, r) => a + r.w, 0) * 5 + (S.end && S.end.kind === 'collapse' ? 25 : 0);
  const DN = { vlasta: 'paní Horáková', tereza: 'Tereza', martin: 'Martin', hana: 'Hana', kucera: 'pan Kučera', tuan: 'pan Tuan', radek: 'Radek' };
  return [
    { h: 'Vztahy', v: (avgRel(S) - 20) * 1.28 * Math.min(1, .55 + l.length * .09) + kept * 3 - broke * 9, x: (best ? 'Nejblíž ti je ' + DN[best] + '. ' : 'Nikoho z domu jsi nepoznal(a). ') + 'Splněné sliby: ' + kept + ', porušené: ' + broke + '.' },
    { h: 'Komunita', v: S.trust * .5 + joint * 7.5 - left * 1.2, x: 'Společných věcí, které jste rozjeli: ' + joint + ' z 8. Domácností, které odjely: ' + left + '.' },
    { h: 'Organizace', v: (g.plans ? 50 * Math.min(1, g.plans / Math.min(5, can)) + 25 * (g.slots ? g.fit / g.slots : 0) + 25 * (g.needs ? g.met / g.needs : 0) : S.meet.held ? 15 : 0) - g.crises * 7 - g.over * 4, x: g.plans ? 'Naplánovaných dnů: ' + g.plans + '. Práce pro toho pravého: ' + g.fit + ' z ' + g.slots + '.' : 'Dům neměl společný plán.' },
    { h: 'Vyhýbání se riziku', v: 76 + Math.min(24, S.safe.length * 5) - w, x: S.risk.length ? 'Riskoval(a) jsi: ' + S.risk.length + '. Nebezpečí, kterým ses vyhnul(a): ' + S.safe.length + '.' : 'Zbytečně jsi neriskoval(a). Nebezpečí, kterým ses vyhnul(a): ' + S.safe.length + '.' }
  ].map(a => { a.v = clamp(a.v, 0, 100); return a; });
};
W.report = S => ({ days: S.days, dec: S.dec, risk: S.risk.map(r => ({ x: r.text, n: r.n })), safe: S.safe, rel: Object.keys(S.rel).filter(q => known(S)[q]).map(q => ({ h: { vlasta: 'Paní Horáková', kucera: 'Pan Kučera', tuan: 'Pan Tuan' }[q] || NAMES[q], v: Math.round(S.rel[q]) })), prom: S.prom.filter(p => p.due && p.text).map(p => ({ x: p.text, st: p.st })) });
W.epilogues = (S, add) => {
  if (S.kucera.met) add('Pan Kučera', S.deeds.some(d => d.id === 'peace') ? 'S Martinem dávají dohromady společenskou místnost. Klubovna má zůstat napořád.' : S.rel.kucera < 25 ? 'Výtah opravil a dveře zase zavřel.' : 'Každé první úterý zkouší rádio i centrálu. Venku, šest metrů od oken.', S.rel.kucera >= 25);
  if (S.flags.mala) add('Paní Malá', 'Gril darovala domu na letní slavnost. Na dvůr.', true);
  if (S.cat) add('Micka', S.flags.catHungry ? 'Vrátila se k paní Horákové o něco hubenější.' : 'Vrátila se k paní Horákové, ale na návštěvu chodí přes balkon.', !S.flags.catHungry);
  add('Ty', S.back ? 'Ve středu ráno jel výtah a káva z konvice byla za tři minuty. V práci se všichni ptali, jaké to bylo. A na schodech tě pozdravilo ' + n0(Math.max(1, S.trust / 6)) + ' lidí.' : 'Dům se o tebe postaral. Příště začni u sebe: voda, teplo, spánek.', !!S.back);
};
W.people = people; W.TASKS = TASKS; W.NEEDS = NEEDS; W.NAMES = NAMES; W.commit = commit; W.predict = predict; W.canPlan = canPlan; W.planned = planned; W.fits = fits; W.known = known; W.at = at;
if (typeof module !== 'undefined') module.exports = W; else root.Week = W;
})(typeof window !== 'undefined' ? window : globalThis);
