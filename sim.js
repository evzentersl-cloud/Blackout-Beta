/* Simulace blackoutu. Nezávisí na grafice: stav S je čistý JSON, čas S.t jsou minuty od výpadku.
   Údaje označené v FACTS jako "odhad" jsou herní rozpětí, ne oficiální čísla. */
(function (root) {
'use strict';
if (typeof module !== 'undefined') root = { Week: require('./week.js'), Street: require('./street.js'), More: require('./more.js'), Trh: require('./trh.js'), Pumpa: require('./pumpa.js'), Mama: require('./mama.js'), Talk: require('./rozhovor.js'), Rodina: require('./rodina.js'), Zavej: require('./zavej.js'), Vlak: require('./vlak.js'), Objev: require('./objev.js'), Sousede: require('./sousede.js'), Vys: require('./vysilani.js'), Mesic: require('./mesic.js') }; if (typeof module !== 'undefined') { globalThis.Objev = root.Objev; globalThis.Talk = root.Talk; globalThis.Pumpa = root.Pumpa; globalThis.Mama = root.Mama; globalThis.Rodina = root.Rodina; globalThis.Zavej = root.Zavej; globalThis.Vlak = root.Vlak; globalThis.Sousede = root.Sousede; globalThis.Vys = root.Vys; }
const api = { week: root.Week, street: root.Street, more: root.More, trh: root.Trh, pumpa: root.Pumpa, mama: root.Mama, talk: root.Talk, fam: root.Rodina, zav: root.Zavej, vl: root.Vlak, ob: root.Objev, sou: root.Sousede, vys: root.Vys, mes: root.Mesic };             // week.js: druhá půlka týdne, komunita, plán dne
api.more.attach(api.street); api.trh.attach(api.street, api.more); api.pumpa.attach(api.street, api.trh); api.mama.attach(api.street, api.trh); api.talk.attach(api); api.fam.attach(api.street); api.zav.attach(api.street); api.vl.attach(api.street, api.trh); api.ob.attach(api.street); api.sou.attach(api); api.street.refresh(); Object.assign(api.week.ITEMS, api.street.ITEMS, api.more.ITEMS, api.trh.ITEMS, api.mama.ITEMS, api.talk.ITEMS, api.fam.ITEMS, api.zav.ITEMS, api.ob.ITEMS, api.sou.ITEMS, api.vys.ITEMS, api.mes.ITEMS);
const START = 17 * 60 + 42;                 // výpadek v 17:42
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rnd(S) { S.seed = (S.seed * 1664525 + 1013904223) >>> 0; return S.seed / 4294967296; }
const between = (S, a, b) => a + rnd(S) * (b - a);

const FACTS = [
  { id: 'power', t: 'Okamžitě', h: 'Světla, výtah, karty, semafory', x: 'Krizport popisuje první fázi hned po výpadku: nejde osvětlení, výtahy, semafory, bankomaty, platby kartou ani většina čerpacích stanic.', src: 'doloženo' },
  { id: 'waterHi', t: '15 až 35 minut', h: 'Voda v horních patrech', x: 'Do vyšších pater panelákům tlačí vodu čerpadla na proud. Jak rychle tlak spadne, záleží na domě. Přesný čas ve hře je odhad.', src: 'odhad' },
  { id: 'waterLow', t: '8 až 15 hodin', h: 'Voda v přízemí', x: 'Dole ještě teče voda samospádem z vodojemu, dokud se nevyprázdní. Krizport řadí výpadek pitné vody do druhé fáze, tedy řádově hodiny. Přesný čas ve hře je odhad.', src: 'odhad' },
  { id: 'signal', t: '2 až 6 hodin', h: 'Mobilní signál', x: 'Vysílače drží na bateriích jen omezenou dobu. Nejdřív se síť přetíží, pak ztichne. Přesný čas ve hře je odhad.', src: 'odhad' },
  { id: 'fridge', t: '4 hodiny', h: 'Lednice', x: 'Zavřená lednice udrží chlad asi 4 hodiny, plný mrazák 48 hodin a poloprázdný 24 (FDA). V zimě pomůže balkon.', src: 'doloženo' },
  { id: 'heat', t: 'Hodiny až dny', h: 'Teplo', x: 'Topení stojí, protože čerpadla potřebují proud. Zateplený panelák chladne pomalu. Rychlost chladnutí ve hře je odhad.', src: 'odhad' },
  { id: 'people', t: 'První den', h: 'Lidé si spíš pomáhají', x: 'Při výpadku ve Španělsku a Portugalsku v dubnu 2025 lidé uvázli ve výtazích, obchody braly jen hotovost a rychle došel chléb, mléko a voda. Sousedé se ale scházeli na ulici a zprávy poslouchali z autorádií.', src: 'doloženo' },
  { id: 'supply', t: 'Druhý až třetí den', h: 'Zásobování a pořádek', x: 'Řádově po desítkách hodin vázne zásobování potravinami, léky a palivem a může se zhoršit veřejný pořádek (Krizport). Proto se doporučuje zásoba na 3 dny.', src: 'doloženo' },
  { id: 'week', t: 'Čtvrtý den a dál', h: 'Rozhodují sousedé', x: 'Výzkum po živelních pohromách (D. Aldrich) ukazuje, že přežití a obnova závisí hlavně na vazbách mezi sousedy. Pomoc zvenku přichází později.', src: 'doloženo' }
];

function create(seed) {
  const S = { v: 3, seed: (seed || 1) >>> 0, t: -12, out: [], log: [], deeds: [], bad: [], known: {}, flags: {},
    P: { water: 78, food: 70, warm: 80, energy: 82, mind: 80, health: 100, wc: 25, hyg: 80 },
    inv: { torch: 0, torchBat: 60, candles: 0, matches: 0, cash: 0, coat: 0, stove: 0, gas: 0, bag: 0, cans: 0, bread: 0, batteries: 0, radio: 0, blankets: 0, towels: 0, bags: 0, news: 0, savo: 0, tape: 0, thermos: 0, aid: 0, cards: 0, card: 0, jars: 0, rice: 0, xmas: 0, bubble: 0, shade: 0, sheet: 0, chalk: 0, sled: 0, litter: 0, rum: 0 },
    phone: { bat: 58, msgs: [], light: false, air: false }, torchOn: false,
    w: { bottles: 1.5, pot: 0, bath: 0, bucket: 0, basin: 0 }, carry: { bottles: false, bucket: false },
    tap: { k: false, b: false, low: false }, tank: 1, fridge: { meals: 4, warm: 0, out: false },
    candle: { living: 0, kitchen: 0 }, vent: false, balk: false, door: false, locked: false, co: 0,
    temp: 21.5, fuel: 35, car: { on: false }, tv: { on: true, ch: 0 },
    shop: { water: 90, bread: 45, candles: 30, batteries: 24, cans: 120, gas: 5, litter: 9 }, queue: 0, tankQ: 0,
    fear: 18, trust: 25, end: null,
    u: {}, st: { thirst: 0, cold: 0, dark: 0, hunger: 0, dirty: 0, drunk: 0, flushed: 0, dryWc: 0, climbed: 0, minTemp: 21.5, calls: 0, failed: 0, waste: 0, empt: 0 }, tBest: 21.5, tNone: 21.5,
    ins: { curt: 0, gap: 0, pass: 0, fort: 0, card: 0, bub: 0, shade: 0 }, layers: 0, livDoor: true, laptop: 84, solar: { have: 0, inside: 0, ch: 35 }, hot: 0, stoveOut: false, kq: [], kev: null,
    tereza: { met: false }, guest: null, soup: null, shopRow: null, mes: null };
  S.p = { waterHi: between(S, 15, 35), waterLow: between(S, 480, 900), bts: between(S, 130, 350),
    blue: rnd(S) < .5, surge: rnd(S) < .5, contact: between(S, 150, 215), tanker: between(S, 840, 1080), back: between(S, 163 * 60, 170 * 60), ox: 480 };
  S.vlasta = { st: 'home', ox: S.p.ox, eta: null, met: false, water: 2 };
  S.lift = { st: 'stuck', eta: between(S, 260, 380), calm: 0 };
  S.martin = { met: false, asked: false, fed: 0, water: 4 };
  S.kucera = { met: false };
  S.meet = { called: false, held: false };
  S.houses = [];
  for (let f = 1; f < 8; f++) for (let k = 0; k < 3; k++) {
    if ((f === 6 && k !== 1) || (f === 5 && k === 0) || (f === 4 && k === 0)) continue;
    S.houses.push({ f, k, n: 1 + Math.floor(rnd(S) * 4), water: between(S, 1, 9), food: between(S, 1, 5), fear: between(S, 5, 35), candle: rnd(S) < .7, relatives: rnd(S) < .3, home: rnd(S) < .85 });
  }
  if (api.week) api.week.init(S);
  api.street.init(S); api.more.init(S); api.trh.init(S); api.pumpa.init(S); api.mama.init(S); api.talk.init(S); api.fam.init(S); api.vl.init(S); api.ob.init(S); api.sou.init(S); api.vys.init(S);
  return S;
}

const clock = S => { const m = START + S.t; return ((m % 1440) + 1440) % 1440; };
const hour = S => clock(S) / 60;
const day = S => Math.floor((START + S.t) / 1440) + 1;
function timeStr(S) { const c = Math.floor(clock(S)); return Math.floor(c / 60) + ':' + String(c % 60).padStart(2, '0'); }
const DAYS = ['úterý', 'středa', 'čtvrtek', 'pátek', 'sobota', 'neděle', 'pondělí'];
const dayStr = S => DAYS[(day(S) - 1) % 7];
/* power = teče právě teď proud do domu; nouze = výpadek ještě neskončil, i když podle plánu na dvě hodiny svítí */
const power = S => S.t < 0 || !!S.back || !!(S.mes && S.mes.on), nouze = S => S.t >= 0 && !S.back, sden = S => S.mes ? api.mes.sden(S, day(S)) : day(S);
/* proud v celém městě; dodávka po skupinách rozsvítí jen náš blok */
const mesto = S => power(S) && (!S.mes || !!S.back || S.t < 0 || S.mes.on === 1 || day(S) >= 26);
function daylight(S) { const h = hour(S); const up = clamp((h - 7.2) / 1.3, 0, 1), dn = clamp((17.0 - h) / 1.3, 0, 1); return Math.min(up, dn); }
/* denní průměr venku: čtvrtý den přijde vánice, šestý den obleva */
const COLD = [-4, -4, -6, -11, -8, -3, 1, 1, 2];
function meanTemp(S, den) { const L = S.mes ? api.mes.COLD : COLD, d = clamp(den === undefined ? (START + S.t) / 1440 : den - .5, 0, L.length - 1.01), i = Math.floor(d); return L[i] + (L[i + 1] - L[i]) * (d - i); }
/* závěj za autem: vánice čtvrtý den ji nafouká, dokud ji někdo neodhrne */
const exhaustBlocked = S => !!S.car.vyf || (sden(S) === 4 && hour(S) > 5 || sden(S) === 5) && nouze(S) && S.car.dug !== day(S);
const outTemp = S => meanTemp(S) + 3 * Math.cos((hour(S) - 14) / 24 * Math.PI * 2);
/* průtok vody 0..1 */
function flowHi(S) { if (power(S)) return 1; return clamp((S.p.waterHi - S.t) / (S.p.waterHi * .55), 0, 1); }
function flowLow(S) { if (power(S)) return 1; return clamp((S.p.waterLow - S.t) / (S.p.waterLow * .4), 0, 1); }
/* čárky signálu 0..4 */
function signal(S) { if (power(S)) return nouze(S) ? 2 : 4; if (S.t > S.p.bts) return 0; return S.t > S.p.bts * .75 ? 1 : S.t > 40 ? 2 : 3; }
const callChance = S => power(S) ? 1 : signal(S) === 0 ? 0 : S.t < 5 ? .75 : S.t < 60 ? .35 : .5;
const shopOpen = S => { const h = hour(S); if (S.shopRow === 'mob' && !S.back) return false; return !nouze(S) ? true : S.t < 170 || (h >= 8 && h < 16); };
const tankerHere = S => nouze(S) && S.t > S.p.tanker && hour(S) >= 7.5 && hour(S) < (S.mes && day(S) > 8 ? 17 : 19);
const contactHere = S => nouze(S) && S.t > S.p.contact;

function say(S, text, kind, o) { S.out.push(o ? { k: 'say', text, kind: kind || '', o } : { k: 'say', text, kind: kind || '' }); }
function sfx(S, id) { S.out.push({ k: 'sfx', id }); }
function note(S, text) { S.log.push({ d: dayStr(S), h: timeStr(S), text }); }
function wake(S) { S.out.push({ k: 'wake' }); }
function fact(S, id) { if (!S.known[id]) { S.known[id] = 1; const f = FACTS.find(f => f.id === id); S.out.push({ k: 'fact', h: f.h }); } }
function deed(S, id, text, trust) { if (S.deeds.some(d => d.id === id)) return; S.deeds.push({ id, text }); S.trust = clamp(S.trust + (trust || 8) * .7, 0, 100); if (api.week) api.week.deedRel(S, id); S.P.mind = clamp(S.P.mind + 8, 0, 100); note(S, text); }
/* zbytečné riziko: každý druh se píše jednou, opakování zvyšuje váhu */
function risk(S, id, text, w) { const q = S.risk.find(r => r.id === id); if (q) { q.n++; q.w = Math.min(w * 2, q.w + w * .5); } else S.risk.push({ id, text, w, n: 1, t: Math.round(S.t) }); }
function once(S, id, cond, fn) { if (!S.flags[id] && cond) { S.flags[id] = 1; fn(); } }
function msg(S, from, text) { if (signal(S) > 0 && !S.phone.air) { S.phone.msgs.push({ h: timeStr(S), from, text }); sfx(S, 'msg'); S.out.push({ k: 'sms', from, text }); } }

const NEWS = [
  [0, 'Rozhlas: „Výpadek zasáhl většinu území. Příčina se zjišťuje. Zůstaňte doma, nevolejte na tísňové linky kvůli informacím.“'],
  [180, 'Rozhlas: „Hasiči vyprošťují lidi z výtahů. Napusťte si vodu, dokud teče. V obcích vznikají kontaktní místa.“'],
  [600, 'Rozhlas: „Obnova sítě postupuje po ostrovech. Mobilní síť na většině míst nefunguje. Ráno vyjedou cisterny s vodou.“'],
  [1100, 'Rozhlas: „Poškozená vedení se opravují. Obnova domácností potrvá přibližně týden. Domluvte se se sousedy, co kdo má a co kdo umí.“'],
  [2000, 'Rozhlas: „Pomozte sousedům, kteří nemohou po schodech. Zásobování obchodů je omezené. Svíčky nenechávejte bez dozoru.“'],
  [3000, 'Rozhlas: „Meteorologové varují před vánicí a silným mrazem. Nevyjíždějte. Nespouštějte uvnitř grily ani centrály, přibývá otrav oxidem uhelnatým.“'],
  [4300, 'Rozhlas: „Voda z cisteren je kontrolovaná a nezávadná. Nešiřte neověřené zprávy.“'],
  [5800, 'Rozhlas: „Vánice ustala. Nemocnice a vodárny už mají proud. Další na řadě jsou města.“'],
  [7300, 'Rozhlas: „Přichází obleva, silnice pokrývá ledovka. Hlídejte zamrzlé trubky. Kdo nemusí, ať nevyjíždí.“'],
  [8700, 'Rozhlas: „Proud se vrací po jednotlivých okresech. Po obnovení nezapínejte najednou všechny spotřebiče.“']
];
function news(S) { let n = NEWS[0][1]; for (const [t, x] of NEWS) if (S.t >= t) n = x; return n; }
/* stopa: co hráč použil a kolik mu to dalo; z toho vzniká závěrečné vyhodnocení */
function use(S, id, v) { const u = S.u[id] || (S.u[id] = { n: 0, v: 0, t: Math.round(S.t) }); u.n++; u.v += v || 0; }
function gain(S, id, v) { const u = S.u[id] || (S.u[id] = { n: 1, v: 0, t: Math.round(S.t) }); u.v += v; }
function door(S, id, ev) { S.kq.push([id, ev]); }
function heardNews(S) { S.P.mind = clamp(S.P.mind + 5, 0, 100); S.flags.news = S.t; if (S.t > 180) S.known.supply = S.known.supply || 0; }

/* ---------- krok simulace ---------- */
function step(S, dt, env) {
  if (S.end) return;
  while (dt > 0) { const d = Math.min(1, dt); minute(S, d, env || {}); dt -= d; if (S.end) return; }
}
function minute(S, dt, env) {
  const P = S.P, before = S.t; S.t += dt; api.more.before(S); if (S.mes) api.mes.tik(S, dt, env);
  const T = S.t, on = power(S), kr = nouze(S);
  if (before < 0 && T >= 0) {
    sfx(S, 'blackout'); S.out.push({ k: 'blackout' }); wake(S); note(S, 'Vypadl proud. Celé sídliště zhaslo.'); fact(S, 'power');
  }
  if (!S.back && T >= S.p.back) {
    S.back = true; S.backAt = T; if (S.mes) api.mes.navrat(S); else { S.out.push({ k: 'powerback' }); sfx(S, 'back'); wake(S);
    note(S, 'Proud je zpátky. Bez elektřiny to trvalo ' + Math.round(T / 60) + ' hodin.'); }
  }
  if ((S.mes ? S.mes.on === 1 : S.back) && S.p.surge && !S.flags.brk) once(S, 'surged', true, () => { S.bad.push('Při návratu proudu přišla přepěťová špička a odešla lednice. Zásuvky zůstaly zapnuté.'); say(S, 'V kuchyni to prsklo. Lednice po přepětí nejde.', 'bad'); });
  if (S.back && (S.done || T > S.backAt + (S.mes ? 1320 : 300))) { progress(S); S.end = { kind: 'win' }; return; }

  if (!S.knock && S.kq.length) { const [id, ev] = S.kq.shift(); S.knock = id; S.kev = ev; S.knockT = T; sfx(S, 'knock'); wake(S); say(S, 'Někdo klepe na dveře bytu.', 'dul'); }
  /* tekoucí voda */
  const hi = flowHi(S);
  if (S.tap.k) { const add = 9 * hi * dt; const b = Math.min(add, 9 - S.w.bottles); S.w.bottles += b; S.w.pot = Math.min(5, S.w.pot + add - b); if (S.w.pot >= 5) { S.tap.k = false; say(S, 'Láhve i hrnec jsou plné.'); } }
  if (S.tap.b) { S.w.bath = Math.min(120, S.w.bath + 12 * hi * dt); if (!S.carry.bucket && S.w.bath > 5) S.w.bucket = 10; if (S.w.bath >= 120) { S.tap.b = false; say(S, 'Vana je plná.', 'ud'); } }
  if (!on) {
    once(S, 'weak', hi < .6, () => { if (S.tap.k || S.tap.b) say(S, 'Voda teče čím dál slaběji.', 'ud'); });
    once(S, 'dry', hi <= 0, () => { S.tap.k = S.tap.b = false; sfx(S, 'tapdry'); say(S, 'V trubkách to zahučelo. V šestém patře přestala téct voda.', 'dul'); note(S, 'V šestém patře přestala téct voda.'); fact(S, 'waterHi'); });
    once(S, 'dryLow', flowLow(S) <= 0, () => { note(S, 'Voda neteče ani v přízemí.'); fact(S, 'waterLow'); S.fear += 8; });
    once(S, 'nosig', signal(S) === 0, () => { if (S.phone.bat > 0) say(S, 'Telefon hlásí: Žádná síť.', 'dul'); note(S, 'Mobilní síť zmizela.'); fact(S, 'signal'); S.fear += 10; });
    once(S, 'fr', T > 240 && !S.fridge.out, () => { fact(S, 'fridge'); });
    once(S, 'cold', S.temp < 17, () => { say(S, 'V bytě je znatelná zima. Topení je ledové.', 'dul'); note(S, 'Byt vychladl pod 17 °C.'); fact(S, 'heat'); });
    once(S, 'sms1', T > 3, () => msg(S, 'Máma', 'Nejde mi tu proud, tobě taky ne? Jsi v pořádku?'));
    once(S, 'sms2', T > 25, () => msg(S, 'Petr z práce', 'Prý je to po celé republice. Semafory nejdou, stojím v koloně.'));
    once(S, 'liftn', T > 1.6, () => { sfx(S, 'bang'); say(S, 'Z chodby je slyšet bouchání a tlumené volání.', 'dul'); });
    once(S, 'contact', T > S.p.contact, () => { note(S, 'Hasiči postavili před domem kontaktní místo.'); if (env.place !== 'outside') say(S, 'Zvenku je slyšet megafon: „Kontaktní místo je na parkovišti.“'); sfx(S, 'mega'); S.fear -= 4; });
    once(S, 'tank', tankerHere(S), () => { note(S, 'Na parkoviště přijela cisterna s vodou.'); say(S, 'Pod okny zastavil těžký vůz. Přijela cisterna s vodou.', 'dul'); sfx(S, 'truck'); wake(S); S.fear -= 6; });
  }

  /* sousedka na kyslíku */
  const V = S.vlasta;
  if (V.st === 'home' && kr) {
    V.ox -= dt;
    if (V.eta != null && T >= V.eta) { V.st = 'saved'; deed(S, 'vlasta', 'Paní Horáková odjela sanitkou včas díky tvé pomoci.', 18); say(S, 'Záchranáři snášejí paní Horákovou po schodech.', 'ud'); sfx(S, 'siren'); wake(S); }
    else if (V.ox <= 0) { V.st = 'late'; S.bad.push('Paní Horákové došel kyslík. Našla ji až dcera a odvezli ji ve vážném stavu.'); note(S, 'Paní Horákovou odvezli ve vážném stavu.'); S.P.mind -= 20; S.trust -= 8; say(S, 'Na chodbě je rozruch. Paní Horákovou odvážejí ve vážném stavu.', 'ud'); wake(S); }
    once(S, 'vknock', T > 75 && !V.met, () => { door(S, 'vlasta', null); });
  }
  /* výtah */
  if (S.lift.st === 'stuck' && kr && T >= S.lift.eta) { S.lift.st = 'free'; note(S, 'Hasiči vyprostili Terezu z výtahu.'); if (S.flags.liftHelp) deed(S, 'lift', 'Tereza se z výtahu dostala dřív, protože sis o pomoc řekl(a).', 10); say(S, 'Hasiči ručně sjeli s výtahem ke dveřím. Tereza je venku.', 'ud'); }
  /* rodina s miminkem */
  once(S, 'mknock', T > 1080 && kr && hour(S) > 8 && hour(S) < 20, () => { S.martin.asked = true; door(S, 'martin', null); });
  if (kr) story(S);
  api.week.minute(S, dt, env); api.street.minute(S, dt, env);
  if (S.knock && T - S.knockT > (T > 2000 ? 150 : 90)) { missed(S); S.knock = null; S.kev = null; }
  /* schůze domu */
  if (S.meet.called && !S.meet.held && T >= S.meet.at + 90) S.meet.missed = true;
  /* druhá noc: otevřený vchod */
  once(S, 'thief', T > 1440 + 480 && kr, () => {
    if (!S.locked && S.trust < 55) { S.bad.push('V noci někdo vykradl sklepy. Vchod zůstal odemčený.'); note(S, 'Někdo v noci vykradl sklepy.'); S.fear += 12; S.trust -= 5; say(S, 'Zdola se ozvala rána a rychlé kroky.', 'ud'); sfx(S, 'bang'); wake(S); }
    else note(S, S.locked ? 'V noci někdo zkoušel vchod. Bylo zamčeno.' : 'V noci drželi sousedé hlídku u vchodu.');
  });
  /* požár od svíčky */
  if (env.sleeping && (S.candle.living > 0 || S.candle.kitchen > 0) && T - (S.flags.cr || -999) > 300) { S.flags.cr = T; risk(S, 'candle', 'Usnul(a) jsi s hořící svíčkou.', 4); }
  if (env.sleeping && (S.candle.living > 0 || S.candle.kitchen > 0) && rnd(S) < .004 * dt * (S.flags.pozar ? .15 : 1)) {
    S.candle.living = S.candle.kitchen = 0; P.health -= 18; P.mind -= 20; S.bad.push('Od svíčky bez dozoru začala hořet záclona.'); note(S, 'Od svíčky chytla záclona. Stihl(a) jsi ji udusit.'); say(S, 'Kouř! Od svíčky chytla záclona. Plameny se podařilo udusit dekou.', 'bad'); sfx(S, 'fire'); wake(S);
  }

  /* spotřeba */
  const plug = S.car.on && env.place === 'car' && S.car.usb;
  if (S.phone.bat > 0 && !plug) { S.phone.bat -= dt / 60 * ((S.phone.air ? .35 : .9 + (signal(S) === 0 ? 1.6 : 0)) + (S.phone.light ? 13 : 0)); if (S.phone.bat <= 0) { S.phone.bat = 0; S.phone.light = false; say(S, 'Telefon se vybil.', 'dul'); } }
  if (S.car.on) {
    if (plug) { const b0 = S.phone.bat; S.phone.bat = Math.min(100, b0 + dt * (S.flags.nabi ? 1.7 : .9)); if (!S.u.car) use(S, 'car', 0); gain(S, 'car', S.phone.bat - b0); }
    const fv = S.veh && S.veh !== 'saab' && S.vs && S.vs[S.veh]; if (fv) fv.fuel -= dt / 60 * .9; else S.fuel -= dt / 60 * .9; if ((fv ? fv.fuel : S.fuel) <= 0) { if (fv) fv.fuel = 0; else S.fuel = 0; S.car.on = false; say(S, 'Motor zakašlal a zhasl. Nádrž je prázdná.', 'dul'); }
    /* zasněžený výfuk tlačí zplodiny do kabiny */
    if (env.place === 'car' && exhaustBlocked(S)) { S.car.co = (S.car.co || 0) + dt; if (S.car.co > 8) { P.health -= dt * .5; if (!S.car.warn) { S.car.warn = 1; risk(S, 'exhaust', 'Topil(a) jsi v autě se zasněženým výfukem.', 5); say(S, 'Bolí tě hlava a je ti špatně. Výfuk je pod sněhem a zplodiny jdou dovnitř. Vypni motor a ven!', 'bad'); } } } else S.car.co = 0;
  }
  if (S.torchOn) { gain(S, 'torch', dt / 60); S.inv.torchBat -= dt / 60 * (S.flags.celovka ? 5 : 9) * (S.flags.kontakt ? .74 : 1); if (S.inv.torchBat <= 0) { S.inv.torchBat = 0; S.torchOn = false; say(S, 'Baterka dohasla.', 'dul'); } }
  for (const c in S.candle) if (S.candle[c] > 0) { S.candle[c] = Math.max(0, S.candle[c] - dt); if (daylight(S) < .3 && env.place === 'flat' && !env.sleeping) gain(S, { led: 'h_luce', hrob: 'm_hrob', sol: 'g_sola' }[c] || 'candles', dt / 60); if (!S.candle[c] && c !== 'sol') say(S, c === 'led' ? 'Kempingová lampa dosvítila. Chce nové baterie.' : c === 'hrob' ? 'Svíce ve skle dohořela.' : 'Svíčka dohořela.', 'ud'); }
  if (!on) { if (!S.fridge.out) S.fridge.warm += dt * (S.fridge.wrap ? .55 : 1); }

  /* teplota bytu */
  const o = outTemp(S); const I0 = S.ins, open = S.vent || S.balk, LK = 76 * 60, eq = S.mes ? Math.max(o + 9, .4 * o + 6) : o + 9, leak = open ? 6 * 60 : LK * (1 + .14 * I0.curt + .1 * I0.gap + .1 * I0.pass + .08 * I0.bub + .06 * I0.shade + .1 * (I0.zav || 0) + .07 * (I0.rug || 0));
  /* sousední byty, slunce a hmota domu drží nevytápěný byt asi o 9 stupňů nad venkem; herní odhad */
  if (S.mes) api.mes.teplo(S, dt); if (!kr) S.temp += (21.5 - S.temp) * dt / 300; else { S.temp += ((open ? o + 2 : eq + 1.2 * (I0.curt + I0.gap + I0.pass) / 3 + .5 * I0.bub + .4 * I0.shade + api.trh.heat(S) + api.fam.heat(S)) - S.temp) * dt / leak; S.tBest += (eq + 2.1 - S.tBest) * dt / (LK * 1.48); S.tNone += ((open ? o + 2 : eq) - S.tNone) * dt / (open ? 6 * 60 : LK); }
  S.st.minTemp = Math.min(S.st.minTemp, S.temp);
  if (S.solar.have) { if (!S.solar.inside) S.solar.ch = Math.min(100, S.solar.ch + dt * daylight(S) * .16); else if (daylight(S) < .3 && !on) { S.solar.ch = Math.max(0, S.solar.ch - dt * .2); if (S.solar.ch > 0) gain(S, 'solar', dt / 60); } }
  if (S.hot > 0) S.hot = Math.max(0, S.hot - dt);

  /* tělo */
  if (S.flags.filled && env.home) { if (S.flags.filled >= 15 && !on) S.flags.mule = 1; S.flags.filled = 0; }
  if (drinkable(S) > 7) S.flags.hadWater = 1;
  const place = env.place || 'flat', jinak = S.mes ? api.mes.vzduch(S, env) : null, air = jinak !== null ? jinak : place === 'flat' ? S.temp : place === 'building' ? (env.store || S.store) === 'vlak' && S.vl ? S.vl.T : (env.store || S.store) === 'mam' && S.mam ? S.mam.T : S.temp - 4 : place === 'car' ? (S.car.on ? 19 : 2) : o;
  const nest = place === 'flat' && !on && (env.room === 'living' || S.fortSleep) ? [['curt', I0.curt * 1.4], ['gap', I0.gap * 1.2], ['pass', I0.pass * 1.2], ['fort', I0.fort && S.fortSleep ? 5 : 0], ['card', I0.card && env.sleeping ? 1.6 : 0], ['bub', I0.bub * .6], ['shade', I0.shade * .4], ['cat', S.cat === 'home' && T < (S.catFed || 0) + 2880 ? 1.5 : 0]] : [];
  let snug = 0; for (const [k, v] of nest) if (v) { snug += v; gain(S, k, v * dt / 60); }
  if (!env.sleeping) S.fortSleep = false;
  if (!on) { if (S.coatOn) gain(S, 'coat', 9 * dt / 60); if (S.layers) gain(S, 'layers', 5 * dt / 60); if (S.inv.bag && env.sleeping) gain(S, 'bag', 8 * dt / 60); if (S.flags.newsShoes) gain(S, 'news', 2 * dt / 60); if (S.hot > 0) gain(S, 'hotb', 5 * dt / 60); }
  const cloth = snug + (S.coatOn ? 9 : 0) + S.layers * 5 + (S.flags.newsShoes ? 2 : 0) + (S.hot > 0 ? 5 : 0) + (env.sleeping ? 6 + (S.inv.bag ? 8 : 0) : 0) + (env.moving ? 3 : 0);
  const target = clamp((air + cloth - 2) * 5, 0, 100);
  P.warm += (target - P.warm) * dt / (target < P.warm ? 110 : 35);
  P.hyg = clamp(P.hyg - dt * 100 / (52 * 60), 0, 100); P.water -= dt * 100 / (46 * 60); P.food -= dt * 100 / (60 * 60);
  if (env.sleeping) P.energy += dt * 100 / (8 * 60); else P.energy -= dt * 100 / (20 * 60) * (env.moving ? 1.4 : .85);
  if (env.climb) P.energy -= env.climb * .22 * (1 + load(S) / 14);
  P.wc = Math.min(100, P.wc + dt * 100 / (9 * 60));
  const dark = !on && daylight(S) < .3 && !env.lit && !(place === 'flat' && (S.solar.inside && S.solar.ch > 0 || S.phone.light && S.flags.blamp));
  if (S.phone.light && S.flags.blamp && place === 'flat' && daylight(S) < .3 && !on) gain(S, 'blamp', dt / 60);
  if (!on) { const q = S.st, h = dt / 60; if (P.water < 25) q.thirst += h; if (P.warm < 55) q.cold += h; if (dark && !env.sleeping) q.dark += h; if (P.food < 20) q.hunger += h; if (P.hyg < 25) q.dirty += h; }
  if (P.hyg < 12 && T > 600) once(S, 'sick', true, () => { P.health -= 14; P.water = Math.max(8, P.water - 22); S.bad.push('Špinavé ruce ti přinesly žaludeční potíže.'); note(S, 'Je ti špatně od žaludku. Ruce sis dlouho nemyl(a).'); say(S, 'Svírá se ti žaludek. Tohle bude od špinavých rukou.', 'bad'); wake(S); });
  P.mind += dt / 60 * (dark && !env.sleeping ? -3.2 : .4) + (P.wc >= 100 ? -dt / 60 * 6 : 0) - (S.fear > 60 ? dt / 60 * .7 : 0);
  let hurt = 0; if (P.water < 15) hurt += 1.8; if (P.food < 5) hurt += .6; if (P.warm < 15) hurt += 5; if (P.energy < 3) hurt += .8; if (P.mind < 5) hurt += .4;
  P.health += dt / 60 * (hurt ? -hurt : 1); api.more.minute(S, dt, env); api.trh.minute(S, dt, env); api.pumpa.minute(S, dt, env); api.mama.minute(S, dt, env); api.talk.minute(S, dt, env); api.fam.minute(S, dt, env); api.vl.minute(S, dt, env); api.ob.minute(S); api.sou.minute(S, dt, env); api.vys.tick(S);
  for (const k of ['water', 'food', 'warm', 'energy', 'mind', 'health', 'hyg']) P[k] = clamp(P[k], 0, 100);
  for (const [k, lim, tx] of [['water', 25, 'Máš velkou žízeň.'], ['warm', 30, 'Třeseš se zimou. Obleč se nebo se zahřej.'], ['energy', 15, 'Sotva stojíš na nohou. Potřebuješ spát.'], ['food', 15, 'Kručí ti v břiše.'], ['hyg', 25, 'Ruce máš špinavé. Umyj se, třeba vodou z vany.']]) {
    if (P[k] < lim && !S.flags['w' + k]) { S.flags['w' + k] = 1; say(S, tx, 'bad'); wake(S); } else if (P[k] > lim + 15) S.flags['w' + k] = 0;
  }
  if (P.wc > 85 && !S.flags.wwc) { S.flags.wwc = 1; say(S, 'Potřebuješ na záchod.', 'dul'); }
  if (P.health <= 0 && !S.flags.rescued) { S.flags.rescued = 1; for (const [k, v] of [['water', 60], ['food', 50], ['warm', 60], ['energy', 55], ['mind', 45], ['health', 45], ['hyg', 40]]) P[k] = Math.max(P[k], v); S.bad.push('Zkolaboval(a) jsi. Zachránili tě sousedé.'); note(S, 'Zkolaboval(a) jsi. Sousedé tě našli a postarali se o tebe.'); say(S, 'Probouzíš se pod dekou. Někdo ti drží hrnek u pusy: „Měl(a) jste nás zavolat dřív.“ Podruhé už to nemusí vyjít.', 'bad'); wake(S); }
  if (P.health <= 0) { S.end = { kind: 'collapse' }; note(S, 'Tělo to nevydrželo. Našli tě sousedé.'); return; }

  progress(S);
  if (kr && Math.floor(T / 10) !== Math.floor(before / 10)) society(S);
}
const load = S => (S.carry.bottles ? S.w.bottles + .5 : 0) + (S.carry.bucket ? S.w.bucket + .5 : 0) + api.street.load(S);

/* ---------- ostatní lidé, krok 10 minut ---------- */
function society(S) {
  const night = hour(S) > 22 || hour(S) < 6.5, H = S.houses; let sum = 0, homes = 0, shoppers = 0, water = 0;
  for (const h of H) {
    if (h.left) continue;
    if (!h.home) { if (S.t < 200 && rnd(S) < .1) h.home = true; continue; }
    homes++;
    const cool = Math.max(0, 17 - S.temp) * .02;
    h.fear += (signal(S) === 0 ? .3 : .08) + (h.water < h.n ? .5 : 0) + cool + (S.fear - h.fear) * .02 - S.trust * .004 - h.fear * .004;
    h.water -= h.n * 1.8 / 144; h.food -= h.n * .25 / 144 * 4 / h.n;
    const flow = h.f >= 4 ? flowHi(S) : flowLow(S);
    if (flow > .1 && h.water < h.n * 6 && rnd(S) < .25 + h.fear / 200) h.water += 6;
    if (!night && h.water < h.n * 2 && (tankerHere(S) || (h.f < 4 ? 0 : flowLow(S) > 0 && rnd(S) < .3))) { water++; if (rnd(S) < .4) h.water += 10; }
    if (!night && shopOpen(S) && rnd(S) < .06 + h.fear / 400) { shoppers++; h.food += .5; }
    if (h.relatives && S.t > 700 && h.fear > 45 && rnd(S) < .012 && !night) { h.left = true; h.home = false; say(S, 'Další rodina z domu balí auto a odjíždí k příbuzným.', 'ud'); note(S, 'Rodina z ' + h.f + '. patra odjela k příbuzným.'); }
    if (h.water < 0) h.water = 0; h.fear = clamp(h.fear, 0, 100); sum += h.fear;
  }
  S.fear = clamp(S.fear * .7 + (homes ? sum / homes : 40) * .3 + (S.shop.bread <= 0 && S.shop.water <= 0 ? .3 : 0), 0, 100);
  const sh = S.shop, q = shopOpen(S) ? Math.round(clamp(3 + S.fear / 9 + shoppers + (S.t < 170 ? 3 : 0), 0, 14)) : 0; S.queue = q;
  if (q) { sh.water = Math.max(0, sh.water - q * .55); sh.bread = Math.max(0, sh.bread - q * .35); sh.candles = Math.max(0, sh.candles - q * .28); sh.batteries = Math.max(0, sh.batteries - q * .2); sh.cans = Math.max(0, sh.cans - q * .3); }
  once(S, 'sold', sh.water <= 0 && sh.bread <= 0, () => { note(S, 'Ve večerce došla voda i pečivo.'); fact(S, 'people'); S.fear += 5; });
  S.tankQ = tankerHere(S) ? Math.round(clamp(3 + water + S.fear / 12, 2, 12)) : 0;
  once(S, 'share', S.trust > 60 && S.t > 1300, () => { S.inv.cans += 2; S.inv.candles += 2; say(S, 'U dveří leží taška od sousedů: dvě konzervy a svíčky.', 'ud'); note(S, 'Sousedé ti nechali u dveří konzervy a svíčky.'); });
}

/* ---------- akce ---------- */
const o = (l, fn, off) => ({ l, fn, off });
function spend(S, m, env) { step(S, m, Object.assign({ place: 'flat', lit: true }, env)); }
function drink(S) {
  const w = S.w; const k = w.bottles >= .5 ? 'bottles' : w.pot >= .5 ? 'pot' : null; if (!k) return say(S, 'Nemáš žádnou pitnou vodu.', 'no');
  w[k] -= .5; S.st.drunk += .5; gain(S, 'bottles', .5); S.P.water = clamp(S.P.water + 13, 0, 100); sfx(S, 'drink'); say(S, 'Vypil(a) jsi půl litru. Zbývá ' + (w.bottles + w.pot).toFixed(1).replace('.', ',') + ' l pitné vody.');
}
const drinkable = S => S.w.bottles + S.w.pot;
function call(S, who) {
  if (S.phone.air) { S.phone.air = false; }
  if (S.phone.bat <= 0) return say(S, 'Telefon je vybitý.', 'no');
  if (signal(S) === 0) return say(S, 'Žádná síť. Nedovoláš se ani na tísňovou linku.', 'no');
  spend(S, 2); if (S.end) return; S.st.calls++;
  if (rnd(S) > callChance(S)) { S.st.failed++; sfx(S, 'busy'); return say(S, 'Síť je přetížená, hovor se nespojil. Zkus to znovu.', 'no'); }
  if (who === 'mum') { S.flags.mum = 1; if (S.back) { S.flags.mumBack = 1; S.P.mind = clamp(S.P.mind + 10, 0, 100); return say(S, 'Máma: „Tak jsme to zvládli. Přijeď o víkendu a povídej mi o těch sousedech.“'); } S.P.mind = clamp(S.P.mind + 10, 0, 100); return say(S, 'Máma: „Hlavně že jsi v pořádku. Mám kamna a studnu, jen s tou rukou nic nenaštípu. Kdybys mohl(a), přijeď.“'); }
  if (who === '155') { S.vlasta.eta = S.t + between(S, 45, 95); note(S, 'Záchranka ví o paní Horákové.'); return say(S, 'Dispečink: „Rozumím, pacientka na kyslíku, šesté patro bez výtahu. Posádka vyrazí, jakmile to půjde.“'); }
  if (who === '150') { S.flags.liftHelp = 1; S.lift.eta = Math.min(S.lift.eta, S.t + between(S, 50, 110)); note(S, 'Hasiči vědí o výtahu.'); return say(S, 'Dispečink: „Výtahů máme desítky. Mluvte s ní, ať neotvírá dveře. Přijedeme.“'); }
}
function buy(S, k, price, inv) {
  if (S.shop[k] < 1) return say(S, 'Pan Tuan krčí rameny: „To už došlo.“');
  if (S.inv.cash < price) return say(S, 'Nemáš dost hotovosti. Karty neberou.', 'no');
  S.inv.cash -= price; gain(S, 'cash', price); S.bought = S.bought || {}; S.bought[k] = (S.bought[k] || 0) + 1; S.shop[k]--; sfx(S, 'coin');
  if (inv === 'water') S.w.bottles = Math.min(9, S.w.bottles + 1.5), S.carry.bottles = true; else if (inv === 'bat') S.inv.batteries++; else if (inv === 'gas') S.inv.gas += 8; else if (inv === 'litter') S.inv.litter += 5; else S.inv[inv]++;
  say(S, 'Koupeno. Zbývá ti ' + S.inv.cash + ' Kč.');
}
function boil(S, fn) {
  if (S.flags.seno && (S.senoN = (S.senoN || 0) + 1) % 2 === 0) use(S, 'seno', 1); else S.inv.gas--; spend(S, 8); if (S.end) return; use(S, 'stove', 1); if (S.stoveOut) { S.flags.aired = (S.flags.aired || 0) + 1; use(S, 'balcCook', 1); } else if (!S.vent && S.flags.codet) { S.vent = true; use(S, 'codet', 0); sfx(S, 'gong'); say(S, 'Hlásič oxidu uhelnatého se rozeřval. Okno letí dokořán, vaříš dál na čerstvém vzduchu.', 'bad'); } else if (!S.vent) { S.co++; risk(S, 'co', 'Vařil(a) jsi na plynu v zavřené kuchyni.', 4); if (S.co >= 2) { S.P.health -= 15; S.co = 0; S.bad.push('Vařič v zavřené kuchyni ti způsobil otravu oxidem uhelnatým.'); say(S, 'Bolí tě hlava a točí se ti svět. V zavřené kuchyni se hromadí oxid uhelnatý. Otevři okno!', 'bad'); return; } } else S.flags.aired = (S.flags.aired || 0) + 1; S.flags.cooked = 1; fn();
}
const canCook = S => S.inv.stove && S.inv.gas > 0 && (S.inv.matches || S.inv.lighter);

/* co jde uvařit; stejné v kuchyni i na balkoně */
function cookOpts(S) {
  const I = S.inv, W = S.w, q = [];
  q.push(o('Uvařit čaj', () => { const k = W.pot >= .5 ? 'pot' : 'bottles'; W[k] -= .5; boil(S, () => { S.P.warm = clamp(S.P.warm + 18, 0, 100); S.P.water = clamp(S.P.water + 12, 0, 100); S.P.mind = clamp(S.P.mind + 8, 0, 100); say(S, 'Horký čaj. Hned je líp.'); }); }, !canCook(S) || drinkable(S) < .5));
  q.push(o('Ohřát konzervu', () => { I.cans--; S.st.empt++; boil(S, () => { S.P.food = clamp(S.P.food + 30, 0, 100); S.P.warm = clamp(S.P.warm + 10, 0, 100); S.P.mind = clamp(S.P.mind + 5, 0, 100); say(S, 'Teplé jídlo po dlouhé době.'); }); }, !canCook(S) || I.cans < 1));
  q.push(o('Převařit 3 l vody z vany', () => { W.bath -= 3; gain(S, 'tub', 3); boil(S, () => { W.pot = Math.min(5, W.pot + 3); say(S, 'Převařená voda je v hrnci.'); }); }, !canCook(S) || W.bath < 3 || W.pot > 4));
  q.push(...api.week.cook(S, boil, canCook(S)), ...api.street.cook(S, boil, canCook(S)));
  if (I.thermos) q.push(o('Uvařit litr čaje do termosky', () => { const k = W.pot >= 1 ? 'pot' : 'bottles'; W[k] -= 1; boil(S, () => { S.tea = 4; use(S, 'thermos', 0); say(S, 'Termoska je plná horkého čaje. Čtyři hrnky na jedno vaření.'); }); }, !canCook(S) || Math.max(W.pot, W.bottles) < 1 || S.tea > 0));
  q.push(o('Ohřát vodu do láhve k nohám', () => { W.bath >= 1 ? W.bath-- : W.bottles--; boil(S, () => { S.hot = 240; use(S, 'hotb', 0); say(S, 'Teplá, ne vroucí voda v láhvi zabalené do ponožky. Hřeje čtyři hodiny.'); }); }, !canCook(S) || (W.bath < 1 && W.bottles < 1) || S.hot > 60));
  if (S.flags.savedFood && S.fridge.meals > 0) q.push(o('Ohřát porci z balkonu', () => { S.fridge.meals--; boil(S, () => { S.P.food = clamp(S.P.food + 32, 0, 100); S.P.warm = clamp(S.P.warm + 10, 0, 100); gain(S, 'balcony', 1); say(S, 'Večeře zachráněná mrazem. A teplá.'); }); }, !canCook(S)));
  return q;
}
/* vrací {title, text, opts} pro objekt; svět je kreslí v menu */
const OWN = /^(till|fam|nab|pumpa|ves|vlak|atm|kosik|vozik|kufr|kf|stojan|nadrz|stetka|kavovar|mam)/, NIC = () => ({ title: '', text: '', opts: [] });
function menu(S, id) {
  if (api.sou.JE.test(id)) { const m = api.sou.menu(S, id, k => api.more.menu(S, k, api.street.menu(S, k, api.week.menu(S, k, menu0(S, k))))); return m && m.person ? api.talk.wrap(S, id, m) : m && S.mes ? api.mes.menu(S, id, m) : m; }
  if (id.startsWith('skola:')) return api.mes.skola(S, id.slice(6)) || NIC(); if (id === 'kamnaK') return api.mes.kamnaMenu(S) || NIC(); if (id.startsWith('boz:')) return api.mes.boz(S, id) || NIC(); if (id === 'rozpis') { if (S.mes) { S.mes.planv = 1; S.out.push({ k: 'planproudu' }); } return NIC(); } if (id.startsWith('fam:')) return api.fam.menu(S, id); if (id.startsWith('zav:')) return api.talk.wrap(S, id, api.zav.menu(S, id)); if (/^(ob|mapa):/.test(id)) return api.ob.menu(S, id); if (id.startsWith('vlk:')) return api.talk.wrap(S, id, api.vl.menu(S, id)); if (id.startsWith('mam:')) return api.talk.wrap(S, id, api.mama.menu(S, id) || NIC()); if (id === 'host') return api.talk.wrap(S, id, api.mama.guest(S)); if (id.startsWith('mess')) { api.mama.mess(S); return NIC(); }
  const m = api.trh.menu(S, id, OWN.test(id) ? null : api.more.menu(S, id, api.street.menu(S, id, api.week.menu(S, id, menu0(S, id))))); if (!m) return m;
  if (id === 'flatDoor') api.mama.door(S, m); if (id === 'car') api.mama.car(S, m); if (id === 'contact') { api.mama.rx(S, m, 'contact'); api.fam.rx(S, m, 'contact'); api.vl.contact(S, m); api.sou.kontakt(S, m); if (S.mes) api.mes.kontakt(S, m); } if (id === 'ves' && m.opts.length) api.mama.zdena(S, m); if (S.mes) api.mes.menu(S, id, m); return api.talk.wrap(S, id, m);
}
function menu0(S, id) {
  const on = power(S), kr = nouze(S), I = S.inv, W = S.w, V = S.vlasta; let title = '', text = '', opts = [];
  switch (id) {
    case 'tapK': title = 'Kuchyňský kohoutek'; text = 'Láhve ' + W.bottles.toFixed(1).replace('.', ',') + ' z 9 l, hrnec ' + W.pot.toFixed(1).replace('.', ',') + ' z 5 l.';
      if (!S.carry.bottles) opts.push(o(S.tap.k ? 'Zavřít vodu' : 'Napouštět láhve a hrnec', () => { if (flowHi(S) <= 0) { S.flags.triedTap = 1; return say(S, 'Kohoutek jen zasyčel. Nic.'); } S.tap.k = !S.tap.k; if (S.tap.k) say(S, flowHi(S) < 1 ? 'Teče, ale slabě.' : 'Voda teče.'); }));
      opts.push(o('Napít se', () => { if (flowHi(S) > .05) { S.P.water = clamp(S.P.water + 13, 0, 100); sfx(S, 'drink'); S.st.drunk += .5; say(S, 'Napil(a) ses z kohoutku.'); } else drink(S); }));
      opts.push(S.carry.bottles ? o('Odložit batoh s láhvemi', () => { S.carry.bottles = false; }) : o('Vzít batoh s láhvemi', () => { S.carry.bottles = true; S.tap.k = false; say(S, 'Láhve máš v batohu. Naplnit je můžeš v přízemí nebo u cisterny.', 'no'); }));
      break;
    case 'tapB': title = 'Vana'; text = 'Ve vaně je ' + Math.round(W.bath) + ' z 120 l. Hodí se na splachování a mytí, k pití jen převařená.';
      opts.push(o(S.tap.b ? 'Zavřít vodu' : 'Napouštět vanu', () => { if (flowHi(S) <= 0) return say(S, 'Z baterie jen zabublalo.'); S.tap.b = !S.tap.b; }));
      opts.push(S.carry.bucket ? o('Odložit kbelík', () => { S.carry.bucket = false; }) : o('Vzít kbelík', () => { S.carry.bucket = true; say(S, 'Neseš kbelík. Je v něm ' + Math.round(W.bucket) + ' l.'); }));
      if (S.carry.bucket && W.bucket > 0) opts.push(o('Vylít kbelík do vany', () => { W.bath = Math.min(120, W.bath + W.bucket); W.bucket = 0; sfx(S, 'drink'); }));
      break;
    case 'wc': { title = 'Záchod'; const useIt = t => { S.P.wc = 0; S.P.hyg = clamp(S.P.hyg - 12, 0, 100); S.flags.wwc = 0; sfx(S, 'flush'); say(S, t); };
      if (flowHi(S) > .1) opts.push(o('Použít a spláchnout', () => useIt('Spláchnuto. Nádržka se zatím plní.')));
      else {
        text = S.tank ? 'V nádržce je voda na poslední spláchnutí.' : 'Nádržka je prázdná.';
        opts.push(o('Použít, poslední spláchnutí', () => { S.tank = 0; useIt('To bylo poslední spláchnutí z nádržky.'); }, !S.tank));
        opts.push(o('Použít a spláchnout 6 l z vany', () => { W.bath -= 6; S.st.flushed += 6; gain(S, 'tub', 6); useIt('Kbelík vody z vany funguje stejně dobře.'); }, W.bath < 6));
        opts.push(o('Suchý záchod: pytel a natrhané noviny (pytlů: ' + I.bags + ')', () => { I.bags--; S.st.dryWc++; gain(S, 'bags', 6); if (I.news) gain(S, 'news', 0); const lit = I.litter > 0; if (lit) { I.litter--; use(S, 'litter', 1); } S.P.mind -= I.news || lit ? 0 : 3; useIt(lit ? 'Stelivo pro kočky vsáklo všechno i zápach.' : I.news ? 'Noviny nasákly, pytel zavázat a je to. Šest litrů vody zůstalo.' : 'Funguje to, jen to páchne. Chtělo by to něco savého, třeba noviny.'); }, I.bags < 1));
      }
      opts.push(o('Nadzvednout víko nádržky', () => { S.flags.tankSeen = 1; say(S, !S.tank ? 'Nádržka je prázdná.' : S.p.blue ? 'Na okraji visí modrý čisticí blok. Tahle voda se pít nedá, jen spláchnout.' : 'Čistá voda bez bloku. Asi šest litrů, které nikdo nečeká.'); }));
      if (S.flags.tankSeen && S.tank && !S.p.blue) opts.push(o('Nabrat čistou vodu z nádržky do hrnce', () => { const v = Math.min(5, 5 - W.pot); W.pot += v; S.tank = 0; use(S, 'tank', v); sfx(S, 'drink'); say(S, 'Pět litrů do hrnce. Z nádržky ano, z mísy nikdy.'); }, W.pot > 4 || flowHi(S) > .1));
      break; }
    case 'fridge': title = 'Lednice'; { const bad = kr && S.fridge.warm > 300 && !S.fridge.out;
      text = S.fridge.out ? 'Prázdná. Jídlo je na balkoně v mrazu.' : bad ? 'Jídlo je teplé už moc dlouho a divně voní.' : on ? 'Čtyři porce jídla, které se rychle kazí.' : 'Uvnitř je ještě chladno. Zbývá porcí: ' + S.fridge.meals + '. Každé otevření pouští chlad ven.';
      opts.push(o('Sníst něco z lednice', () => { S.fridge.meals--; S.fridge.warm += 15; spend(S, 10); if (bad) { risk(S, 'food', 'Jedl(a) jsi zkažené jídlo.', 3); S.P.health -= 14; S.P.food += 8; S.bad.push('Zkažené jídlo z lednice ti udělalo zle.'); say(S, 'To nebyl dobrý nápad. Je ti zle.', 'bad'); } else { S.P.food = clamp(S.P.food + 24, 0, 100); say(S, 'Nejdřív sníst to, co se zkazí. Dobře.'); } }, S.fridge.meals < 1 || S.fridge.out));
      opts.push(o('Přenést jídlo na mrazivý balkon', () => { S.fridge.out = true; spend(S, 5); S.flags.savedFood = 1; use(S, 'balcony', 0); say(S, 'Na balkoně mrzne. Jídlo tam vydrží.'); fact(S, 'fridge'); }, S.fridge.out || S.fridge.meals < 1 || on || bad));
      if (!on && !S.fridge.wrap && !S.fridge.out) opts.push(o('Zabalit lednici do deky', () => { I.blankets--; S.fridge.wrap = 1; use(S, 'wrap', 1); say(S, 'Deka drží chlad uvnitř stejně dobře, jako drží teplo u tebe.'); }, I.blankets < 1)); }
      break;
    case 'balcFood': title = 'Bedna na balkoně'; text = 'Zbývá porcí: ' + S.fridge.meals + '.'; opts.push(o('Sníst studenou porci', () => { S.fridge.meals--; gain(S, 'balcony', 1); spend(S, 8); S.P.food = clamp(S.P.food + 24, 0, 100); say(S, 'Studené, ale v pořádku.'); }, S.fridge.meals < 1 || !S.fridge.out));
      if (!S.fridge.out) text = 'Prázdná bedna. Venku mrzne, je to vlastně lednice zdarma.';
      if (I.stove) { if (S.stoveOut) { text += ' Vařič stojí na bedně, plynu je na ' + I.gas + ' vaření.'; opts.push(...cookOpts(S)); } opts.push(o(S.stoveOut ? 'Vrátit vařič do kuchyně' : 'Postavit vařič sem, na čerstvý vzduch', () => { S.stoveOut = !S.stoveOut; sfx(S, 'take'); })); } break;
    case 'cupboard': title = 'Kuchyňská skříňka'; text = S.flags.cup ? 'Konzervy: ' + I.cans + ', pečivo: ' + I.bread + '.' : 'Svíčky, zápalky a tři konzervy.';
      if (!S.flags.cup) opts.push(o('Vzít svíčky, zápalky a konzervy', () => { S.flags.cup = 1; I.candles += 4; I.matches = 1; I.cans += 3; I.bread += 1; I.rice = 3; sfx(S, 'take'); say(S, 'Máš 4 svíčky, zápalky, 3 konzervy, chleba a rýži.'); }));
      else { if (I.jars) opts.push(o('Otevřít zavařeninu (' + I.jars + ')', () => { I.jars--; spend(S, 8); S.P.food = clamp(S.P.food + 20, 0, 100); S.P.mind = clamp(S.P.mind + 4, 0, 100); say(S, 'Švestky, léto 2024. Sladké a trochu smutné.'); })); opts.push(o('Sníst konzervu studenou', () => { I.cans--; S.st.empt++; spend(S, 10); S.P.food = clamp(S.P.food + 22, 0, 100); }, I.cans < 1)); opts.push(o('Sníst chleba', () => { I.bread--; spend(S, 5); S.P.food = clamp(S.P.food + 16, 0, 100); }, I.bread < 1)); }
      break;
    case 'stove': title = 'Sporák'; text = on ? 'Sporák je elektrický.' : S.stoveOut ? 'Elektrický sporák nejde. Vařič máš na balkoně.' : I.stove ? 'Elektrický sporák nejde. Kartuše vystačí na ' + I.gas + ' vaření. ' + (S.vent ? 'Okno je otevřené.' : 'Okno je zavřené.') : 'Elektrický sporák nejde. Někde bys měl(a) mít plynový vařič.';
      if (I.stove && !S.stoveOut) { opts.push(...cookOpts(S)); opts.push(o('Přenést vařič na balkon', () => { S.stoveOut = true; sfx(S, 'take'); say(S, 'Vařič stojí na bedně na balkoně. Venku se zplodiny nehromadí.'); }));
      }
      if (!on) opts.push(o('Zkusit zapnout sporák', () => { use(S, 'deadStove'); say(S, 'Otočíš knoflíkem a nic. Bez proudu je to jen odkládací plocha.'); }));
      break;
    case 'window': title = 'Okno v kuchyni'; opts.push(o(S.vent ? 'Zavřít okno' : 'Otevřít okno', () => { S.vent = !S.vent; sfx(S, 'door'); say(S, S.vent ? 'Větráš. Byt rychleji chladne.' : 'Okno je zavřené.'); })); break;
    case 'drawer': title = 'Šuplík v předsíni'; text = S.flags.drawer ? (I.batteries ? 'Náhradní baterie: ' + I.batteries + '.' : 'Zbyly tu jen staré účtenky.') : 'Mezi účtenkami leží baterka a obálka s hotovostí.';
      if (!S.flags.drawer) opts.push(o('Vzít baterku a hotovost', () => { S.flags.drawer = 1; I.torch = 1; I.cash += 640; sfx(S, 'take'); say(S, 'Máš baterku (klávesa F) a 640 Kč.'); }));
      if (S.flags.drawer && I.batteries) opts.push(o('Vyměnit baterie v baterce', () => { I.batteries--; I.torchBat = 100; if (S.flags.remote) gain(S, 'remote', 11); say(S, 'Baterka zase svítí naplno.'); })); break;
    case 'closet': title = 'Skříň v předsíni'; text = S.flags.closet ? '' : 'Bunda, spacák a krabice s kempingovým vařičem.';
      if (!S.flags.closet) opts.push(o('Vzít vařič a spacák', () => { S.flags.closet = 1; I.stove = 1; I.gas = 8; I.bag = 1; sfx(S, 'take'); say(S, 'Vařič s kartuší je na lince v kuchyni, spacák na posteli.'); }));
      opts.push(o(S.coatOn ? 'Svléknout bundu' : 'Obléknout bundu', () => { S.coatOn = !S.coatOn; sfx(S, 'take'); })); break;
    case 'candleL': case 'candleK': { const c = id === 'candleL' ? 'living' : 'kitchen'; title = 'Svícen';
      opts.push(S.candle[c] > 0 ? o('Sfouknout svíčku', () => { S.candle[c] = 0; I.candles += .5; say(S, 'Zhasnuto. Půlka svíčky ještě zbyla.'); }) : o('Zapálit svíčku (máš ' + Math.floor(I.candles) + ')', () => { I.candles--; S.candle[c] = 240; sfx(S, 'match'); }, I.candles < 1 || !I.matches)); break; }
    case 'bed': title = 'Postel'; text = (S.candle.living > 0 || S.candle.kitchen > 0) ? 'V bytě hoří svíčka.' : ''; opts.push(o('Jít spát', () => { S.out.push({ k: 'sleep' }); }, S.P.energy > 92 || S.t < 5)); if (!S.flags.duvet) opts.push(o('Vzít peřinu', () => { S.flags.duvet = 1; I.blankets++; sfx(S, 'take'); say(S, 'Peřina. Dá se s ní zavěsit průchod, zabalit lednice nebo postavit bunkr.'); })); break;
    case 'sofa': title = 'Gauč'; opts.push(o('Posedět a počkat', () => { S.out.push({ k: 'wait' }); }, S.t < 1));
      text = S.ins.fort ? 'Přes stolek a gauč visí deka. Uvnitř je o pár stupňů líp.' : 'Dvě deky přes gauč a stolek a máš malý prostor, který vyhřeješ vlastním tělem.';
      if (!S.ins.fort) opts.push(o('Postavit bunkr z gauče a dek (dek: ' + I.blankets + ')', () => { I.blankets -= 2; S.ins.fort = 1; use(S, 'fort', 0); spend(S, 10); S.P.mind = clamp(S.P.mind + 6, 0, 100); say(S, 'Bunkr stojí. Malý prostor se zahřeje mnohem snáz než celý byt.'); }, I.blankets < 2));
      else { opts.push(o('Spát v bunkru', () => { S.fortSleep = true; S.out.push({ k: 'sleep' }); }, S.P.energy > 92 || S.t < 5)); if (!S.ins.card) opts.push(o('Podložit spaní kartony', () => { I.card = 0; S.ins.card = 1; use(S, 'card', 0); say(S, 'Karton pod zády. Zima od podlahy je pryč.'); }, !I.card)); }
      if (I.cards) opts.push(o('Zahrát si karty', () => { spend(S, 30); S.P.mind = clamp(S.P.mind + 9, 0, 100); gain(S, 'cards', 9); say(S, 'Pasiáns při svíčce. Hlava si odpočinula.'); }, S.t < 1)); break;
    case 'breaker': title = 'Jističe'; text = on ? 'Všechno v pořádku.' : 'Všechny jističe jsou nahozené. Není to jen tvůj byt.'; if (!on) { S.flags.outage = 1; opts.push(o(S.flags.brk ? 'Zapnout okruh zásuvek' : 'Vypnout okruh zásuvek, světla nechat', () => { S.flags.brk = S.flags.brk ? 0 : 1; if (S.flags.brk) use(S, 'brk', 1); sfx(S, 'take'); say(S, S.flags.brk ? 'Spotřebiče jsou odpojené. Přepětí při návratu proudu jim neublíží.' : 'Zásuvky jsou zpátky na síti.'); })); } break;
    case 'tv': { const t = S.tv, CH = ['Zprávy', 'Hokej', 'Počasí'], tune = c => { t.on = true; t.ch = c; S.flags.tv = 1; sfx(S, 'click'); }; title = 'Televize'; text = !on ? 'Černá obrazovka. Router vedle ní taky nesvítí.' : t.on ? 'Běží program: ' + CH[t.ch] : 'Svítí jen červená kontrolka.';
      if (!on) opts.push(o('Zkusit zapnout', () => { use(S, 'tv'); say(S, 'Černé zrcadlo za třicet tisíc.'); }));
      else { if (!t.on) opts.push(o('Zapnout televizi', () => tune(t.ch))); CH.forEach((h, i) => { if (t.on && i !== t.ch) opts.push(o('Přepnout na: ' + h, () => tune(i))); }); if (t.on) opts.push(o(t.v === 0 ? 'Zapnout zvuk' : 'Ztlumit zvuk', () => { t.v = t.v === 0 ? 1 : 0; sfx(S, 'click'); }), o('Vypnout televizi', () => { t.on = false; sfx(S, 'click'); })); }
      if (!S.flags.remote) opts.push(o('Vyndat baterie z ovladače', () => { S.flags.remote = 1; I.batteries++; use(S, 'remote', 0); sfx(S, 'take'); say(S, 'Dvě tužkové baterie. V ovladači teď k ničemu, v baterce poslouží.'); })); } break;
    case 'flatDoor': title = 'Dveře bytu';
      if (S.knock) return npc(S, S.knock, true);
      opts.push(o(S.door ? 'Zavřít' : 'Otevřít', () => { S.door = !S.door; sfx(S, 'door'); })); break;
    case 'balkDoor': title = 'Balkonové dveře'; opts.push(o(S.balk ? 'Zavřít' : 'Otevřít', () => { S.balk = !S.balk; sfx(S, 'door'); })); break;
    case 'lift': title = 'Výtah'; if (on && kr && day(S) < 27) text = 'Stojí v přízemí s otevřenými dveřmi a vypnutým jističem. Aby se v něm nikdo nezasekl, až zase zhasne.'; else if (on) text = 'Výtah jede někde mezi patry.'; else if (S.lift.st === 'free') text = 'Kabina stojí prázdná a potmě.'; else {
      text = S.lift.calm ? 'Tereza: „Jsem tu. Mám strach, ale dýchám. Ví už o mně někdo?“' : 'Zevnitř: „Haló? Je tam někdo? Uvízla jsem mezi třetím a čtvrtým!“';
      opts.push(o('Mluvit s ní a uklidnit ji', () => { S.lift.calm++; spend(S, 6, { place: 'building' }); if (S.lift.calm === 1) deed(S, 'calm', 'Uklidnil(a) jsi Terezu uvězněnou ve výtahu.', 5); say(S, 'Tereza: „Díky. Vzduchu je tu dost, jen je tu tma.“'); }));
      opts.push(o('Zkusit vypáčit dveře', () => { use(S, 'pry'); risk(S, 'pry', 'Zkoušel(a) jsi vypáčit dveře výtahu.', 2); say(S, 'Kabina stojí mezi patry. Bez hasičů nebo servisu hrozí pád do šachty. Necháváš to být.'); })); } break;
    case 'basin': title = 'Umyvadlo'; { const fl = flowHi(S) > .1, wash = (v, from, l) => { S.P.hyg = clamp(S.P.hyg + v, 0, 100); if (from) { W[from] -= l; gain(S, from === 'bath' ? 'tub' : from, l); } use(S, 'wash', 1); sfx(S, 'drink'); say(S, v > 50 ? 'Čisté ruce. Za pár hodin to bude luxus.' : 'Stačí trocha vody a mýdlo.'); };
      text = (fl ? 'Voda teče.' : 'Kohoutek jen syčí.') + (W.basin > .5 ? ' V umyvadle stojí ' + Math.round(W.basin) + ' l.' : '');
      if (fl) { opts.push(o('Umýt si ruce a obličej', () => wash(70))); opts.push(o('Zašpuntovat a napustit do plna', () => { spend(S, 1); W.basin = 9; use(S, 'basin', 0); sfx(S, 'drink'); say(S, 'Devět litrů navíc. Každá nádoba se počítá.'); }, W.basin >= 9)); }
      else { opts.push(o('Umýt se vodou z umyvadla (1 l)', () => wash(48, 'basin', 1), W.basin < 1)); opts.push(o('Umýt se vodou z vany (2 l)', () => wash(48, 'bath', 2), W.bath < 2)); opts.push(o('Umýt si ruce z láhve (0,5 l)', () => wash(34, 'bottles', .5), W.bottles < .5)); }
      if (!S.flags.mirror) opts.push(o('Sundat malé zrcadlo a dát ho za svíčku', () => { S.flags.mirror = 1; use(S, 'mirror', 1); sfx(S, 'take'); say(S, 'Zrcadlo je na stolku v obýváku. Jedna svíčka teď svítí skoro jako dvě.'); }));
      if (I.savo) opts.push(o('Otřít kliky a záchod Savem', () => { I.savo--; S.P.hyg = clamp(S.P.hyg + 26, 0, 100); use(S, 'savo', 1); say(S, 'Otřeno. Bez splachování se choroby šíří nejvíc rukama.'); })); break; }
    case 'washer': title = 'Pračka'; text = on ? 'Doprala. Uvnitř jsou čisté ručníky a deka.' : 'Bez proudu jen plechová skříňka.';
      if (!S.flags.washer) opts.push(o('Vyndat ručníky a deku', () => { S.flags.washer = 1; I.towels += 2; I.blankets++; sfx(S, 'take'); say(S, 'Ručníky utěsní škvíry pod dveřmi, deka zahřeje.'); }));
      if (!on) opts.push(o('Zkusit ji spustit', () => { use(S, 'washer'); say(S, 'Ani neblikne.'); })); break;
    case 'towel': title = 'Ručník'; if (S.flags.towel) text = 'Prázdný věšák.'; else opts.push(o('Vzít ručník', () => { S.flags.towel = 1; I.towels++; sfx(S, 'take'); })); break;
    case 'sinkCab': title = 'Skříňka pod dřezem'; text = S.flags.sinkCab ? 'Pytle: ' + I.bags + '. Zbytek jsou hadry a houbičky.' : 'Pytle na odpadky, lepicí páska a Savo.';
      if (!S.flags.sinkCab) opts.push(o('Vzít pytle, pásku a Savo', () => { S.flags.sinkCab = 1; I.bags += 12; I.tape = 1; I.savo = 3; sfx(S, 'take'); say(S, 'Pytel v míse je suchý záchod. Páska udrží deku v průchodu.'); })); break;
    case 'lowCab': title = 'Spodní skříňka'; text = I.thermos ? (S.tea > 0 ? 'V termosce zbývá hrnků: ' + S.tea + '.' : 'Termoska je prázdná.') : 'Vzadu za mísami stojí stará termoska.';
      if (!I.thermos) opts.push(o('Vzít termosku', () => { I.thermos = 1; sfx(S, 'take'); say(S, 'Jedno vaření, teplé pití na půl dne.'); }));
      if (S.tea > 0) opts.push(o('Nalít si hrnek z termosky', () => { S.tea--; S.st.drunk += .25; S.P.warm = clamp(S.P.warm + 13, 0, 100); S.P.water = clamp(S.P.water + 7, 0, 100); S.P.mind = clamp(S.P.mind + 4, 0, 100); gain(S, 'thermos', 1); sfx(S, 'drink'); say(S, 'Pořád horký. Bez jediné kapky plynu navíc.'); })); break;
    case 'kettle': title = 'Rychlovarná konvice'; text = on ? 'Za tři minuty vaří.' : 'Bez zásuvky je to jen džbán.';
      if (on && S.t < 0) opts.push(o('Uvařit vodu do termosky', () => { S.tea = 4; use(S, 'thermos', 0); sfx(S, 'drink'); say(S, 'Čtyři hrnky horkého čaje do zásoby. Šikovné.'); }, !I.thermos || S.tea > 0));
      else if (!on) opts.push(o('Zapnout konvici', () => { use(S, 'kettle'); say(S, 'Cvak. A nic.'); })); break;
    case 'lamp': title = 'Stojací lampa'; text = S.flags.lampOn ? 'Vypínač je zapnutý. Až se rozsvítí, poznáš, že je proud zpátky.' : ''; if (!on) { opts.push(o('Cvaknout vypínačem', () => { use(S, 'lamp'); say(S, 'Zvyk je silnější než rozum.'); })); if (!S.flags.lampOn) opts.push(o('Nechat vypínač zapnutý jako hlásku', () => { S.flags.lampOn = 1; use(S, 'signalLamp', 1); say(S, 'Jedna lampa zapnutá, ostatní spotřebiče radši odpojit.'); })); } break;
    case 'laptop': title = 'Notebook'; text = 'Baterie ' + Math.round(S.laptop) + ' %. ' + (on ? 'Pošta a tabulky.' : 'Internet nejde, ale je to velká baterie.');
      if (!on) { opts.push(o('Nabít telefon z notebooku', () => { const d = Math.min(100 - S.phone.bat, S.laptop * .9, 45); S.phone.bat += d; S.laptop -= d / .9; use(S, 'laptop', d); spend(S, 20); say(S, 'Telefon má ' + Math.round(S.phone.bat) + ' %. Notebook je powerbanka, kterou má doma skoro každý.'); }, S.laptop < 5 || S.phone.bat > 95)); opts.push(o('Pustit si stažený film', () => { S.laptop -= 40; use(S, 'film', 1); spend(S, 100); S.P.mind = clamp(S.P.mind + 14, 0, 100); say(S, 'Dvě hodiny normálního života. A čtyřicet procent baterie pryč.'); }, S.laptop < 40)); } break;
    case 'shelf': title = 'Knihovna'; text = 'Romány, atlas, karty a dole štos starých novin.';
      opts.push(o('Číst si při světle', () => { spend(S, 40); S.P.mind = clamp(S.P.mind + 9, 0, 100); gain(S, 'book', 9); say(S, 'Knížka nepotřebuje zásuvku.'); }, S.t < 1 || (daylight(S) < .3 && !on && !S.candle.living && !S.torchOn && !(S.solar.inside && S.solar.ch > 0))));
      if (!I.news) opts.push(o('Vzít staré noviny', () => { I.news = 1; sfx(S, 'take'); say(S, 'Noviny sají, hřejí a dají se i číst.'); })); else if (!S.flags.newsShoes) opts.push(o('Vycpat si boty a bundu novinami', () => { S.flags.newsShoes = 1; use(S, 'news', 0); say(S, 'Šustí to, ale vzduch mezi vrstvami papíru hřeje.'); }));
      if (!I.cards) opts.push(o('Vzít hrací karty', () => { I.cards = 1; sfx(S, 'take'); }));
      if (!S.flags.aidBook) opts.push(o('Prolistovat příručku první pomoci', () => { S.flags.aidBook = 1; spend(S, 15); use(S, 'aidBook', 1); say(S, 'Popáleninu chladit vodou, ránu stlačit. Internet teď nikdo nevytáhne.'); })); break;
    case 'curt': title = 'Závěsy v obýváku'; opts.push(o(S.ins.curt ? 'Roztáhnout závěsy' : 'Zatáhnout závěsy', () => { S.ins.curt = S.ins.curt ? 0 : 1; if (S.ins.curt) use(S, 'curt', 0); sfx(S, 'take'); say(S, S.ins.curt ? 'Oknem utíká nejvíc tepla. Teď o něco míň.' : 'Ve dne pouští slunce dovnitř.'); })); break;
    case 'livDoor': title = 'Dveře do předsíně'; text = S.ins.gap ? 'Dole je v škvíře srolovaný ručník.' : S.livDoor ? 'Otevřené. Teplo z obýváku se rozlézá po celém bytě.' : 'Pode dveřmi táhne.';
      opts.push(o(S.livDoor ? 'Zavřít dveře' : 'Otevřít dveře', () => { S.livDoor = !S.livDoor; if (S.livDoor && S.ins.gap) { S.ins.gap = 0; I.towels++; } sfx(S, 'door'); }));
      if (!S.livDoor && !S.ins.gap) opts.push(o('Utěsnit škvíru ručníkem (ručníků: ' + I.towels + ')', () => { I.towels--; S.ins.gap = 1; use(S, 'gap', 0); say(S, 'Netáhne. Vytápět jednu místnost je snazší než celý byt.'); }, I.towels < 1)); break;
    case 'pass': title = 'Průchod do kuchyně'; if (S.ins.pass) opts.push(o('Sundat deku', () => { S.ins.pass = 0; I.blankets++; })); else opts.push(o('Zavěsit do průchodu deku (dek: ' + I.blankets + ')', () => { I.blankets--; S.ins.pass = 1; use(S, 'pass', 0); say(S, 'Deka drží na pásce. Obývák je teď samostatný teplý ostrov.'); }, I.blankets < 1 || !I.tape)); if (!S.ins.pass && !I.tape) text = 'Deka by tu držela na lepicí pásce.'; break;
    case 'plant': title = 'Květina v květináči'; text = 'Na internetu prý z květináče a čajových svíček dělají topení.';
      if (!on) opts.push(o('Vyzkoušet topení z květináče a tří svíček', () => { I.candles -= 3; use(S, 'pot'); risk(S, 'pot', 'Topil(a) jsi svíčkami v květináči.', 3); spend(S, 40); S.temp += .1; S.P.mind -= 4; if (rnd(S) < .35) { S.P.health -= 8; S.bad.push('Topení z květináče se převrhlo a popálilo tě.'); say(S, 'Květináč praskl a rozlil hořící vosk. Pálí to!', 'bad'); sfx(S, 'fire'); } else say(S, 'Teploměr se skoro nehnul a tři svíčky jsou pryč. Hasiči před tím varují oprávněně.'); }, I.candles < 3 || !I.matches)); break;
    case 'radiator': title = 'Radiátor'; text = on && !kr ? 'Příjemně hřeje.' : S.t < 90 ? 'Ještě vlažný. Rychle chladne.' : 'Ledový. Oběhové čerpadlo v domě stojí.';
      if (!on) opts.push(o('Upustit z něj vodu', () => { use(S, 'radW'); say(S, 'Vytekl hrnek černé břečky. Topná voda má přísady, pít se nesmí.'); })); break;
    case 'wardrobe': title = 'Skříň v ložnici'; text = S.layers ? 'Máš na sobě tričko, mikinu a svetr.' : 'Svetry, vlněné ponožky, čepice a dvě deky.';
      opts.push(o(S.layers ? 'Svléknout vrstvy' : 'Obléct se do vrstev', () => { S.layers = S.layers ? 0 : 1; if (S.layers) use(S, 'layers', 0); sfx(S, 'take'); say(S, S.layers ? 'Víc tenkých vrstev hřeje líp než jedna tlustá.' : 'Je ti volněji.'); }));
      if (!S.flags.wardrobe) opts.push(o('Vzít dvě deky', () => { S.flags.wardrobe = 1; I.blankets += 2; sfx(S, 'take'); say(S, 'Máš dek: ' + I.blankets + '.'); })); break;
    case 'nstand': title = 'Noční stolek'; text = S.flags.nstand ? 'Zbyl tu jen prach.' : 'Lékárnička a drátová sluchátka.'; if (!S.flags.nstand) opts.push(o('Vzít lékárničku a sluchátka', () => { S.flags.nstand = 1; I.aid = 1; S.flags.phones = 1; sfx(S, 'take'); say(S, 'Drát sluchátek slouží telefonu jako anténa. Zkus v něm FM rádio.'); })); break;
    case 'planter': title = 'Truhlík na balkoně'; text = !S.solar.have ? 'Mezi suchými muškáty je zapíchnutá solární lampička.' : (S.solar.inside ? 'Lampička je v obýváku' : 'Lampička se tu nabíjí') + ', baterie ' + Math.round(S.solar.ch) + ' %.';
      opts.push(o(S.solar.inside ? 'Vrátit lampičku na denní světlo' : 'Vzít solární lampičku do obýváku', () => { S.solar.have = 1; S.solar.inside = S.solar.inside ? 0 : 1; use(S, 'solar', 0); sfx(S, 'take'); say(S, S.solar.inside ? 'Svítí na stolku. Bez ohně a bez baterií.' : 'Přes den se nabije, i když je zataženo.'); }));
      if (S.carry.bucket) opts.push(o('Nabrat do kbelíku sníh', () => { spend(S, 6); W.bucket = Math.min(10, W.bucket + 1.2); use(S, 'snow', 0); say(S, 'Z plného kbelíku sněhu je sotva litr vody, a ještě musí roztát v teple.'); }, W.bucket > 9)); break;
    case 'mail': title = 'Poštovní schránky'; text = S.flags.leaflet ? 'Příručku už máš.' : 'Z tvé schránky kouká příručka „72 hodin“, co vláda poslala do každé domácnosti.';
      if (!S.flags.leaflet) opts.push(o('Přečíst si příručku', () => { S.flags.leaflet = 1; spend(S, 8, { place: 'building' }); S.P.mind = clamp(S.P.mind + 8, 0, 100); use(S, 'leaflet', 1); note(S, 'Příručka 72 hodin: voda aspoň 2 litry na osobu a den, trvanlivé jídlo, hotovost, rádio, svítilna, léky na týden.'); say(S, '„Aspoň dva litry vody na osobu a den. Hotovost. Rádio na baterie.“ Leželo to tu měsíce.'); })); break;
    case 'bins': title = 'Kontejner na papír'; text = I.card || S.ins.card ? 'Kartony už máš.' : 'Navrchu leží velké čisté kartony.'; if (!I.card && !S.ins.card) opts.push(o('Vzít kartony', () => { I.card = 1; sfx(S, 'take'); say(S, 'Karton pod spacákem izoluje líp než drahý koberec.'); })); break;
    case 'vlasta': case 'martin': case 'kucera': return npc(S, id, false);
    case 'stranger': title = 'Cizí byt'; text = 'Klepeš. Nikdo neotvírá, ale za dveřmi se něco pohnulo.'; break;
    case 'board': title = 'Nástěnka v přízemí'; text = S.meet.held ? api.week.boardText(S) : S.meet.called ? 'Tvůj lístek: „Sejdeme se tady v 10:00. Kdo co má a kdo co potřebuje.“' : 'Vyúčtování tepla, ztracená kočka a volné místo na lístek.';
      if (!S.meet.called && !on) opts.push(o('Vyvěsit pozvánku na schůzi domu', () => { S.meet.called = true; const h = hour(S); S.meet.at = S.t + ((10 - h + 24) % 24) * 60; if (S.meet.at - S.t < 60) S.meet.at += 1440; note(S, 'Svolal(a) jsi schůzi domu na 10:00.'); say(S, 'Schůze bude v 10:00 tady v přízemí.', 'ud'); }));
      if (S.meet.called && !S.meet.held && Math.abs(S.t - S.meet.at) < 90) opts.push(o('Zahájit schůzi', () => { S.meet.held = true; spend(S, 40, { place: 'building' }); S.fear = Math.max(0, S.fear - 18); for (const h of S.houses) h.fear *= .6; deed(S, 'meet', 'Dal(a) jsi dohromady dům: hlídky, voda a seznam těch, kdo potřebují pomoc.', 20); api.week.start(S); say(S, 'Přišlo patnáct lidí. Místnost vlevo v přízemí bude společná teplá klubovna a každý den si tady rozdělíte práci.'); }));
      if (S.meet.missed && !S.meet.held) opts.push(o('Přepsat termín na zítřek', () => { S.meet.called = false; S.meet.missed = false; })); break;
    case 'tapLow': title = 'Kohoutek v přízemí'; text = flowLow(S) > 0 ? (on ? 'Teče normálně.' : 'Tady dole voda ještě teče samospádem.') : 'Suchý.';
      opts.push(o('Naplnit, co neseš', () => { spend(S, 4, { place: 'building' }); if (S.carry.bottles) W.bottles = 9; if (S.carry.bucket) W.bucket = 10; S.flags.carried = 1; S.flags.filled = load(S); sfx(S, 'drink'); say(S, 'Plno. Teď s tím nahoru, ' + Math.round(load(S)) + ' kg do šestého patra.'); }, flowLow(S) <= 0 || !(S.carry.bottles || S.carry.bucket)));
      if (!S.carry.bottles && !S.carry.bucket) text += ' Nemáš do čeho nabrat.'; break;
    case 'entrance': title = 'Vchod'; text = on ? '' : 'Elektrický zámek nefunguje, dveře se dají zamknout jen klíčem.';
      opts.push(o(S.locked ? 'Odemknout' : 'Zamknout vchod', () => { S.locked = !S.locked; sfx(S, 'door'); say(S, S.locked ? 'Zamčeno. Sousedé mají klíče.' : 'Odemčeno.'); }, on)); break;
    case 'car': { const q = S.car; title = 'Tvoje auto'; text = 'V nádrži ' + S.fuel.toFixed(0) + ' l.' + (q.on ? ' Motor běží.' : ''); if (q.on && q.in) text += ' Telefon má ' + Math.round(S.phone.bat) + ' %.'; if (exhaustBlocked(S)) text += ' Výfuk je zavátý sněhem.';
      if (!q.in) opts.push(o('Nasednout', () => { q.in = true; }));
      else { opts.push(o(q.on ? 'Vypnout motor' : 'Nastartovat', () => { q.on = !q.on; if (q.on) q.lights = true; }, !q.on && S.fuel <= 0)); opts.push(o('Rádio', () => { if (root.Radio) root.Radio.chci = 'auto'; else { q.radio = !q.radio; heardNews(S); use(S, 'radio', 1); } })); opts.push(o(q.lights ? 'Zhasnout světla' : 'Rozsvítit světla', () => { q.lights = !q.lights; sfx(S, 'click'); })); opts.push(o('Zatroubit', () => { sfx(S, 'honk'); }));
        if (q.on) opts.push(o('Půl hodiny v autě topit a nabíjet', () => { q.usb = 1; spend(S, 30, { place: 'car' }); say(S, 'Telefon má ' + Math.round(S.phone.bat) + ' %. Trochu ses zahřál(a).'); })); opts.push(o('Vystoupit', () => { q.in = false; })); return { title, text, opts }; }
      if (q.on) opts.push(o('Vypnout motor', () => { q.on = q.lights = false; }));
      if (exhaustBlocked(S)) opts.push(o('Odhrnout sníh od výfuku', () => { q.dug = day(S); q.vyf = 0; if (root.Snih) root.Snih.exhaust(S); spend(S, 5, { place: 'outside' }); if (!q.warn) S.safe.push('Odhrnul(a) jsi sníh od výfuku, než jsi v autě topil(a).'); sfx(S, 'take'); say(S, 'Výfuk je volný. Zplodiny půjdou ven, ne do kabiny.'); })); }
      if (!S.flags.trunk) opts.push(o('Prohledat kufr', () => { S.flags.trunk = 1; I.blankets++; I.aid = 1; I.scraper = (I.scraper || 0) + 1; use(S, 'trunk', 1); sfx(S, 'take'); say(S, 'Deka, lékárnička a škrabka na led. Povinná výbava se hodí i doma.'); })); break;
    case 'shop': title = 'Večerka pana Tuana'; if (!shopOpen(S)) { text = 'Zavřeno. Na dveřích visí papír: „Ráno od 8. Jen hotovost.“'; break; }
      text = 'Pan Tuan prodává u dveří s čelovkou. „Jen hotovost. Každému kousek.“ Máš ' + I.cash + ' Kč. Lidí ve frontě: ' + S.queue + '.';
      if (S.t - (S.served || -99) > 25) opts.push(o('Vystát frontu', () => { spend(S, 4 + S.queue * 3, { place: 'outside' }); S.served = S.t; say(S, 'Konečně jsi na řadě.'); }));
      if (S.shopRow === 'on') { text = 'Fronta křičí na pana Tuana, že schovává vodu a zdražuje. Jeden muž buší do pultu.'; opts.unshift(o('Postavit se vedle něj a navrhnout příděl', () => { S.shopRow = 'calm'; spend(S, 15, { place: 'outside' }); S.fear -= 8; deed(S, 'shop', 'Zabránil(a) jsi rvačce ve večerce. Zavedl se příděl na osobu.', 10); S.w.bottles = Math.min(9, S.w.bottles + 1.5); say(S, 'Lidé se zklidnili. Tuan ti podává láhev: „Tohle ti nezapomenu.“'); }), o('Přidat se k nátlaku a vzít si vodu', () => { S.shopRow = 'mob'; risk(S, 'mob', 'Přidal(a) ses k davu ve večerce.', 5); api.week.rel(S, 'tuan', -60); S.w.bottles = Math.min(9, S.w.bottles + 4.5); S.trust -= 22; S.fear += 10; S.P.mind -= 10; S.shop.water = 0; S.bad.push('Přidal(a) ses k davu, který vzal zboží ve večerce.'); note(S, 'Dav vyraboval večerku. Byl(a) jsi u toho.'); say(S, 'Tuan stojí stranou a mlčí. Další den už neotevře.'); }), o('Nechat to být', () => { S.shopRow = 'left'; S.fear += 5; S.shop.water *= .3; say(S, 'Odcházíš. Za rohem slyšíš tříštit se sklo.'); })); }
      else { opts.push(o('Voda 1,5 l za 25 Kč (' + Math.floor(S.shop.water) + ')', () => buy(S, 'water', 25, 'water'), S.shop.water < 1 || W.bottles > 8)); opts.push(o('Chleba za 50 Kč (' + Math.floor(S.shop.bread) + ')', () => buy(S, 'bread', 50, 'bread'), S.shop.bread < 1)); opts.push(o('Konzerva za 60 Kč (' + Math.floor(S.shop.cans) + ')', () => buy(S, 'cans', 60, 'cans'), S.shop.cans < 1)); opts.push(o('Svíčka za 30 Kč (' + Math.floor(S.shop.candles) + ')', () => buy(S, 'candles', 30, 'candles'), S.shop.candles < 1)); opts.push(o('Baterie za 90 Kč (' + Math.floor(S.shop.batteries) + ')', () => buy(S, 'batteries', 90, 'bat'), S.shop.batteries < 1)); }
      break;
    case 'tanker': title = 'Cisterna'; text = 'Ve frontě čeká ' + S.tankQ + ' lidí. Voda je zdarma, do vlastních nádob.';
      opts.push(o('Vystát frontu a napustit', () => { spend(S, 6 + S.tankQ * 3, { place: 'outside' }); if (S.carry.bottles) W.bottles = 9; if (S.carry.bucket) W.bucket = 10; S.flags.carried = 1; S.flags.filled = load(S); sfx(S, 'drink'); say(S, 'Máš plno. Čeká tě šest pater.'); }, !(S.carry.bottles || S.carry.bucket)));
      if (!S.carry.bottles && !S.carry.bucket) text += ' Nemáš s sebou láhve ani kbelík.'; break;
    case 'contact': title = 'Kontaktní místo'; text = 'Hasička u stolku: „Mám vysílačku. Potřebuje někdo pomoc?“';
      if (V.st === 'home' && V.met && V.eta == null) opts.push(o('Nahlásit paní Horákovou na kyslíku', () => { V.eta = S.t + between(S, 25, 50); note(S, 'Hasiči vědí o paní Horákové.'); say(S, 'Hasička mluví do vysílačky: „Šesté patro, kyslík, nosítka.“'); }));
      if (S.lift.st === 'stuck' && !S.flags.liftHelp) opts.push(o('Nahlásit člověka ve výtahu', () => { S.flags.liftHelp = 1; S.lift.eta = Math.min(S.lift.eta, S.t + between(S, 20, 45)); say(S, 'Hasička: „Posílám kluky, jsou o dva vchody vedle.“'); }));
      if (!S.flags.mumRadio && signal(S) === 0) opts.push(o('Poslat mámě vzkaz přes hasiče', () => { S.flags.mumRadio = S.t; S.P.mind = clamp(S.P.mind + 6, 0, 100); note(S, 'Hasiči předají vzkaz do máminy vesnice.'); say(S, 'Hasička si píše: „Jméno, vesnice, že jste v pořádku. Odpověď čekejte nejdřív zítra.“'); }));
      if (S.rad && !S.rad.vzk && S.t > 170 && S.mam && S.mam.at === 'home') opts.push(o('Poslat mámě vzkaz přes rozhlas', () => { S.rad.vzk = S.t; S.P.mind = clamp(S.P.mind + 6, 0, 100); note(S, 'Rozhlas přečte náš vzkaz mámě. Mít zapnuté rádio, 94,6.'); say(S, 'Hasička píše jméno a vesnici: „Vysílačkou to jde do rozhlasu. Zítra to přečtou mezi zprávami, tak mějte zapnuto.“'); }));
      if (S.flags.mumRadio && !S.flags.mumReply) opts.push(o('Zeptat se na odpověď od mámy', () => { if (S.t - S.flags.mumRadio < 720) return say(S, 'Hasička listuje sešitem: „Zatím nic. Přijďte později.“'); S.flags.mumReply = 1; S.P.mind = clamp(S.P.mind + 25, 0, 100); note(S, 'Máma je v pořádku.'); say(S, api.mama.need(S) ? 'Hasička čte z papírku: „Žiju a mám tě ráda. Dřeva a vody ubývá, ale paní Zdena se staví. Máma.“' : 'Hasička čte z papírku: „Mám teplo i vodu a nic mi nechybí. Drž se a pozdravuj sousedy. Máma.“'); }));
      if (S.soup === 'on') opts.unshift(o('Přidat se ke společné polévce', () => { S.soup = 'ate'; const g = S.fridge.meals > 0 ? (S.fridge.meals--, 1) : I.cans > 0 ? (I.cans--, 1) : 0; spend(S, 50, { place: 'outside', lit: true }); S.P.food = clamp(S.P.food + 40, 0, 100); S.P.warm = clamp(S.P.warm + 25, 0, 100); S.P.mind = clamp(S.P.mind + 18, 0, 100); S.fear -= 10; use(S, 'soup', 1); if (g) deed(S, 'soup', 'Přispěl(a) jsi do společné polévky na parkovišti.', 8); say(S, g ? 'Do kotle padá, co by se zkazilo. Dvacet lidí u ohně a poprvé někdo zpívá.' : 'Nemáš co přidat, stejně ti nalijí. Dvacet lidí u ohně a poprvé někdo zpívá.'); }));
      opts.push(o('Zeptat se na novinky', () => { use(S, 'radio', 1); spend(S, 5, { place: 'outside' }); heardNews(S); say(S, news(S).replace('Rozhlas', 'Hasička'), 'radio'); })); break;
  }
  return { title, text, opts };
}
function npc(S, id, atDoor) {
  let title = '', text = '', opts = []; const V = S.vlasta, M = S.martin, I = S.inv; if (atDoor && S.kev) return visit(S, id); S.knock = atDoor ? S.knock : null;
  const met = () => { S.knock = null; };
  if (id === 'vlasta') { title = 'Vlasta Horáková, 78 let';
    if (power(S) && S.t < 0) return { title: 'Paní Horáková', text: 'Za dveřmi hučí její kyslíkový přístroj a hraje televize.', opts };
    if (V.st !== 'home') { if (V.st === 'saved' && S.flags.vkey && !S.flags.pantry) { opts.push(o('Vzít zavařeniny a rozdělit je po domě', () => { S.flags.pantry = 'share'; I.jars += 2; S.fear -= 8; for (const h of S.houses) h.food += 1; deed(S, 'pantry', 'Zavařeniny paní Horákové jsi rozdělil(a) mezi sousedy.', 12); use(S, 'jars', 2); say(S, 'Dvě sklenice sis nechal(a), dvanáct putuje po patrech.'); }), o('Vzít si všechno', () => { S.flags.pantry = 'keep'; I.jars += 8; S.trust -= 8; use(S, 'jars', 8); say(S, 'Osm sklenic pod postelí. Nikdo o tom neví. Zatím.'); })); return { title: 'Byt paní Horákové', text: 'Klíč pasuje. Ve spíži stojí řada zavařenin s datem a jejím písmem.', opts }; }
      return { title: 'Byt paní Horákové', text: V.st === 'saved' ? 'Prázdno. Na dveřích je lístek od záchranářů.' : 'Prázdno a ticho.', opts }; }
    V.met = true; const h = Math.max(0, V.ox / 60);
    text = V.eta != null ? '„Že prý pro mě přijedou? Děkuju vám. Vydržím.“' : '„Ten můj kyslík nejede. Mám jen lahev, na nějakých ' + (h >= 1 ? h.toFixed(0) + ' h' : 'pár minut') + '. A po schodech nesejdu.“';
    if (V.eta == null) { opts.push(o('Zavolat 155 (baterie ' + Math.round(S.phone.bat) + ' %)', () => { met(); call(S, '155'); }, S.phone.bat <= 0)); opts.push(o('Slíbit, že pomoc seženeš', () => { met(); note(S, 'Paní Horáková potřebuje kyslík. Pomůže 155 nebo kontaktní místo hasičů.'); say(S, 'Když nejde telefon, pomůžou hasiči na kontaktním místě před domem.', 'tip'); })); }
    if (!(V.talk > 2)) opts.push(o('Posedět s ní a poslechnout si ji', () => { met(); V.talk = (V.talk || 0) + 1; spend(S, 15, { place: 'building', lit: true }); S.P.mind = clamp(S.P.mind + 6, 0, 100); S.trust = clamp(S.trust + 2, 0, 100); say(S, V.talk === 1 ? '„Čtyřicet let jsem spojovala hovory na ústředně. V osmašedesátém taky všechno ztichlo. Přežili jsme to, protože jsme se znali.“' : V.talk === 2 ? '„Ve spíži mám zavařeniny. Kdyby mě odvezli, vemte si klíč pod rohožkou. Ať se to nezkazí.“' : '„Dýchám pomalu, jak mě učili. Povídejte něco vy.“'); if (V.talk === 2) { S.flags.vkey = 1; note(S, 'Paní Horáková ti nechala klíč pod rohožkou.'); } }));
    opts.push(o('Dát jí 1,5 l vody', () => { met(); S.w.bottles -= 1.5; V.water += 1.5; deed(S, 'vwater', 'Přinesl(a) jsi paní Horákové vodu.', 6); say(S, '„Vy jste zlatý člověk.“'); }, S.w.bottles < 1.5 || S.deeds.some(d => d.id === 'vwater')));
  } else if (id === 'martin') { title = 'Martin Dvořák, táta od miminka';
    if (S.t < 0) return { title: 'Dvořákovi', text: 'Za dveřmi brečí miminko.', opts };
    M.met = true; const ask = S.t > 300 || M.asked;
    text = M.fed ? '„Malá spí. Zachránili jste nám den.“' : ask ? '„Nemáme na čem ohřát vodu na mlíko a malá pláče. Nemáš vařič?“' : '„Taky nic? Prý to je po celém městě. Snad to do večera nahodí.“';
    if (ask && !M.fed) opts.push(o('Ohřát litr vody na vařiči', () => { met(); if (S.w.bottles >= 1) S.w.bottles--; else S.w.pot--; I.gas--; spend(S, 15); M.fed = 1; S.phone.bat = Math.min(100, S.phone.bat + 45); deed(S, 'baby', 'Ohřál(a) jsi vodu na mléko pro miminko Dvořákových.', 12); say(S, 'Martin: „Díky! Na oplátku ti dobiju telefon z powerbanky.“'); }, !canCook(S) || drinkable(S) < 1));
    opts.push(o('Poradit, ať si napustí vodu', () => { met(); deed(S, 'warn', 'Včas jsi varoval(a) sousedy, že přestane téct voda.', 6); for (const h of S.houses) if (h.f > 3) h.water += 6; say(S, 'Martin: „Dobrej nápad, řeknu to i vedle.“'); }, flowHi(S) <= 0));
  } else { title = 'Jiří Kučera, domovní kutil';
    if (S.t < 0) return { title: 'Pan Kučera', text: 'Za dveřmi vrčí vrtačka.', opts };
    S.kucera.met = true; text = '„Tranzistorák po tátovi. Na čtyři tužkovky a hraje pořád. Pojď si poslechnout.“';
    opts.push(o('Poslechnout si zprávy', () => { if (root.Radio) { root.Radio.hostem(S, 'kucera', 90); say(S, 'Kučera otočí kolečkem. „Pojď blíž, ať něco slyšíš.“', '', { w: 'kucera' }); } else { spend(S, 10, { place: 'building' }); heardNews(S); use(S, 'radio', 1); say(S, news(S), 'radio'); } }));
    opts.push(o('Domluvit se na hlídání vchodu', () => { S.flags.watch = 1; deed(S, 'watch', 'S panem Kučerou hlídáte vchod.', 12); S.locked = true; say(S, 'Kučera: „Vchod zamknu. Kdo nemá klíč, ať bouchá.“'); }, !!S.flags.watch));
  }
  if (I.cards && id === 'martin' && S.t > 300 && !S.flags.cardsM) opts.push(o('Zahrát si s ním karty', () => { S.flags.cardsM = 1; met(); spend(S, 40, { place: 'building', lit: true }); S.P.mind = clamp(S.P.mind + 14, 0, 100); S.trust = clamp(S.trust + 5, 0, 100); gain(S, 'cards', 14); say(S, 'Martin se poprvé za celý den směje. Eliška spí.'); }));
  if (atDoor) opts.push(o('Zavřít dveře', () => { met(); S.trust -= 3; }));
  return { title, text, opts };
}
/* ---------- příběh: návštěvy a rozhodnutí ---------- */
function story(S) {
  const T = S.t, h = hour(S), awake = h > 7.5 && h < 21.5;
  if (S.lift.st === 'free' && awake) once(S, 'evT', T > S.lift.eta + 60, () => door(S, 'tereza', 'thanks'));
  if (awake) once(S, 'evBurn', T > 1500 && S.martin.met, () => door(S, 'martin', 'burn'));
  once(S, 'evCold', T > 1440 && h > 19 && h < 22 && S.temp < 17.5, () => door(S, 'martin', 'cold'));
  once(S, 'evGate', T > 1440 + 240 && (h > 21 || h < 3), () => door(S, 'kucera', 'gate'));
  once(S, 'evRow', T > 900 && h > 9 && h < 15 && S.fear > 25, () => { S.shopRow = 'on'; note(S, 'Ve večerce to vře. Lidé se hádají o vodu.'); say(S, 'Z ulice je slyšet křik. U večerky se lidé hádají o vodu.', 'ud'); });
  if (S.shopRow === 'on' && h > 16.5) { S.shopRow = 'left'; S.fear += 5; note(S, 'Hádka u večerky skončila rozbitou výlohou.'); }
  once(S, 'evSoup', S.meet.held && T > S.meet.at + 200 && h > 14 && h < 19, () => { S.soup = 'on'; note(S, 'Na parkovišti se vaří společná polévka z rozmrazených zásob.'); say(S, 'Zvenku voní jídlo. Na parkovišti vaří společnou polévku.', 'ud'); wake(S); });
  if (S.soup === 'on' && h > 20) S.soup = 'over';
}
function missed(S) {
  if (api.week.missed(S)) return;
  if (S.kev === 'burn') { S.trust -= 6; api.week.rel(S, 'martin', -8); note(S, 'Martin u tebe klepal, ale nikdo neotevřel. Pomohli jim jinde.'); }
  if (S.kev === 'cold') { S.guest = 'missed'; api.week.rel(S, 'martin', -8); note(S, 'Dvořákovi strávili noc v ledovém bytě.'); }
  if (S.kev === 'gate') { S.flags.gate = 'none'; note(S, 'Pan Kučera rozhodl o cizincích u vchodu bez tebe.'); }
}
function visit(S, id) {
  if (api.week.EV[S.kev]) return api.week.visit(S);
  const ev = S.kev, I = S.inv, opts = []; let title = '', text = ''; const done = () => { S.knock = null; S.kev = null; };
  if (ev === 'thanks') { title = 'Tereza, dívka z výtahu'; S.tereza.met = true;
    text = S.lift.calm ? '„To jste byl(a) vy, ten hlas za dveřmi. Pět hodin potmě a jen ten hlas. Jsem zdravotní sestra. Kdyby něco, bydlím ve třetím.“' : '„Vy bydlíte v šestém? Bouchala jsem tam hodiny. Jsem zdravotní sestra, bydlím ve třetím.“';
    opts.push(o('Poprosit ji, ať kouká na lidi v domě', () => { done(); S.tereza.help = 1; deed(S, 'nurse', 'Tereza obchází dům a kontroluje staré a nemocné.', 10); S.fear -= 6; if (S.vlasta.st === 'home') { S.vlasta.ox += 120; say(S, 'Tereza: „Paní Horákovou naučím dýchat úsporně. Dvě hodiny navíc jí to dá. Ale sanitku potřebuje.“'); } else say(S, 'Tereza: „Začnu odshora. A myjte si ruce, teď víc než jindy.“'); }));
    opts.push(o('Uvařit jí čaj', () => { done(); if (S.tea > 0) { S.tea--; gain(S, 'thermos', 1); } S.P.mind = clamp(S.P.mind + 10, 0, 100); S.trust = clamp(S.trust + 6, 0, 100); S.tereza.tea = 1; say(S, 'Drží hrnek oběma rukama. „Bála jsem se, že na mě zapomněli.“'); }, !(S.tea > 0)));
  } else if (ev === 'burn') { title = 'Martin Dvořák'; text = '„Žena si při vaření polila ruku. Nemáš něco na popáleniny? Internet nejde a já nevím, co dělat.“';
    opts.push(o('Chladit vodou a zavázat z lékárničky', () => { done(); W1(S, 2); use(S, 'aid', 1); S.martin.burn = 1; deed(S, 'burn', 'Ošetřil(a) jsi popáleninu Martinovy ženy.', 12); say(S, 'Vlažná tekoucí voda, sterilní krytí, žádné máslo. Martin si oddechl.'); }, !I.aid || (S.w.bath < 2 && S.w.bottles < 2)));
    opts.push(o('Poslat pro Terezu do třetího', () => { done(); S.martin.burn = 1; deed(S, 'burn', 'Dohodil(a) jsi Dvořákovým zdravotní sestru Terezu.', 10); say(S, 'Tereza je u nich za dvě minuty. Znát sousedy je nejlepší lékárnička.'); }, !S.tereza.met));
    opts.push(o('Poradit potřít máslem', () => { done(); use(S, 'butter'); api.week.rel(S, 'martin', -15); S.martin.burn = -1; S.trust -= 6; S.bad.push('Poradil(a) jsi dát na popáleninu máslo. Rána se zanítila.'); say(S, 'Martin běží domů. Tahle rada koluje po generace a škodí.'); }));
  } else if (ev === 'cold') { title = 'Martin s Eliškou v náručí'; text = '„U nás je třináct a malá má ledové ruce. Nemohli bychom přespat u vás? Kde je víc lidí, tam je víc tepla.“';
    opts.push(o('Pustit je k sobě do obýváku', () => { done(); S.guest = 'in'; S.temp += .8; S.P.mind = clamp(S.P.mind + 12, 0, 100); S.w.bottles = Math.max(0, S.w.bottles - 1); use(S, 'guests', 1); deed(S, 'guest', 'Dvořákovi přespali u tebe v obýváku.', 16); say(S, 'Čtyři lidé v jedné místnosti. Eliška usíná první.'); }));
    opts.push(o('Dát jim dvě deky a poradit bunkr', () => { done(); I.blankets -= 2; S.guest = 'helped'; deed(S, 'guest', 'Dvořákovým jsi půjčil(a) deky a naučil(a) je postavit bunkr.', 9); say(S, 'Martin: „Bunkr z gauče. To by mě nenapadlo.“'); }, I.blankets < 2));
    opts.push(o('Odmítnout', () => { done(); S.guest = 'no'; S.trust -= 12; api.week.rel(S, 'martin', -28); S.P.mind -= 8; note(S, 'Odmítl(a) jsi Dvořákovy s miminkem.'); say(S, 'Martin přikývne a odejde. Za zdí je dlouho slyšet pláč.'); }));
  } else { title = 'Jiří Kučera'; text = '„Dole u vchodu stojí chlap s klukem. Cizí. Prý jim došel benzin a kluk je promrzlý. Půlka domu je nechce pustit. Co říkáš ty?“';
    opts.push(o('Pustit je do haly a dát jim deku', () => { done(); if (I.blankets > 0) I.blankets--; S.flags.gate = 'in'; S.fear += 3; deed(S, 'gate', 'Pustil(a) jsi do domu promrzlého muže se synem.', 12); say(S, 'Kluk usnul na dece pod schránkami. Muž je řidič záchranky, zítra vám to vrátí.'); if (S.vlasta.st === 'home') S.vlasta.eta = S.vlasta.eta || S.t + 60; }));
    opts.push(o('Doprovodit je k hasičům', () => { done(); spend(S, 20, { place: 'outside' }); S.flags.gate = 'fire'; deed(S, 'gate', 'Dovedl(a) jsi promrzlého muže se synem na kontaktní místo.', 8); say(S, 'Hasiči mají vyhřívaný stan. Kontaktní místo je tu přesně pro tohle.'); }));
    opts.push(o('Nikoho nepouštět', () => { done(); S.flags.gate = 'no'; S.trust -= 4; S.P.mind -= 10; S.locked = true; note(S, 'Muž s klukem odešli do tmy.'); say(S, 'Kučera zamkne. Oknem vidíš dvě postavy, jak mizí ve sněhu.'); }));
  }
  return { title, text, opts };
}
function W1(S, l) { if (S.w.bath >= l) { S.w.bath -= l; gain(S, 'tub', l); } else S.w.bottles -= l; }
/* jak to dopadlo s ostatními */
function epilogues(S) {
  const E = [], add = (h, x, ok) => E.push({ h, x, ok }); const V = S.vlasta;
  add('Paní Horáková', V.st === 'saved' ? (S.flags.pantry === 'share' ? 'Vrátila se za týden. Prázdné sklenice od zavařenin našla umyté přede dveřmi, každou od jiného souseda.' : S.flags.pantry === 'keep' ? 'Vrátila se za týden. Do spíže se podívala jen jednou a nic neřekla.' : 'Vrátila se za týden. Dcera jí koupila druhou kyslíkovou lahev a seznam sousedů na ledničku.') : V.st === 'late' ? 'V nemocnici strávila dva měsíce. Do šestého patra už se nevrátila.' : 'Kyslík jí vystačil jen o chlup. Od té doby má na dveřích napsáno, co dělat, když nejde proud.', V.st === 'saved');
  add('Tereza', S.tereza.help ? 'Sousedé jí na schodech říkají sestřičko. Výtahem už nejezdí.' : S.lift.calm ? 'Pamatuje si tvůj hlas. Na schodech tě pozná i potmě.' : 'Ve výtahu strávila hodiny sama. Odstěhovala se na jaře.', S.tereza.help || S.lift.calm);
  if (S.martin.met || S.martin.asked) add('Dvořákovi', S.guest === 'in' ? 'Eliška má u tebe v obýváku svoji deku. Martin koupil vařič a powerbanku.' : S.guest === 'no' ? 'Zdraví, ale nezastaví se.' : S.martin.fed ? 'Martin ti přinesl bábovku a vlastní plynový vařič, prý napůl.' : 'Zvládli to u příbuzných. Vařič si koupili hned první týden.', S.guest === 'in' || S.guest === 'helped' || S.martin.fed);
  if (S.flags.gate) add('Muž s klukem', S.flags.gate === 'in' ? 'Přivezl domu bednu jablek a nabídl kurz první pomoci.' : S.flags.gate === 'fire' ? 'Hasiči je ráno odvezli domů. Kluk mává na každé červené auto.' : 'Nikdo neví, kde tu noc strávili.', S.flags.gate === 'in' || S.flags.gate === 'fire');
  if (S.shopRow) add('Pan Tuan', S.shopRow === 'calm' ? 'Na pultu má ceduli: Děkuji sousedům. Pro tebe je káva zdarma.' : S.shopRow === 'mob' ? 'Večerku zavřel. Pro rohlíky se teď chodí dvacet minut.' : 'Výlohu má novou. Hotovost si pamatuje, a kdo se ho zastal, taky.', S.shopRow === 'calm');
  add('Dům', S.meet.held ? 'Schůze už zůstala. V přízemí visí seznam, kdo má vařič, kdo rádio a kdo potřebuje pomoc.' : S.deeds.length > 4 ? 'Lidé se na chodbě začali zdravit jménem.' : 'Za měsíc zase každý znal jen svoje dveře.', S.meet.held);
  api.street.epilogues(S, add); api.more.epilogues(S, add); api.week.epilogues(S, add); api.fam.epilogues(S, add); api.vl.epilogues(S, add); api.sou.epilogues(S, add); if (S.mes) api.mes.epilogues(S, add);
  if (S.mam && S.mam.at === 'hosp') add('Máma', 'Z nemocnice ji pustili za deset dní. Říká, že to nic nebylo. Na Vánoce už přijela vlakem a zůstala do jara.', false); else if (S.mam && S.mam.seen) add('Máma', S.mam.radio ? 'Vysílačku má na poličce vedle hodin. Každou neděli v šest řekne: „Slyším tě dobře, přepínám.“' : S.u.mamwood ? 'Sádru jí sundali v únoru. Dřevo, které jsi naštípal(a), dotopila až na Velikonoce.' : 'Domluvili jste si, kde se sejdete, kdyby zase ztichly telefony.', S.mam.hp > 40); else if (S.flags.mumReply) add('Máma', 'Vzkaz od hasičů má schovaný v kuchyni za hodinami. Domluvili jste si, kde se sejdete, kdyby zase ztichly telefony.', true);
  return E;
}
/* ---------- příběh: kapitoly a úkoly ---------- */
const CH = [
  { id: 'c0', h: 'Obyčejný večer', x: 'Úterý, šesté patro. Venku mrzne, topení hřeje a v televizi běží zprávy.' },
  { id: 'c1', h: 'Tma', x: 'Najednou je ticho. Lednice nevrčí, sídliště zmizelo. Voda ještě teče. Zatím.' },
  { id: 'c2', h: 'Dům', x: 'Za zdí žijí lidé, které znáš jen z výtahu. Někdo z nich v něm teď uvízl.' },
  { id: 'c3', h: 'Ticho v telefonu', x: 'Síť zmizela. Poslední zpráva od mámy je pár hodin stará a nevíš, jak na tom je.' },
  { id: 'c4', h: 'Fronty', x: 'Ráno po první noci. Lidé vyšli ven, protože doma jim došla voda.' },
  { id: 'c5', h: 'Zima', x: 'Druhá noc. Byt chladne a nikdo neví, kdy to skončí. Teď záleží na domě.' },
  { id: 'c6', h: 'Domovní rada', x: 'V rádiu mluví o týdnu. Sám ani sama to nikdo nevydrží. Dům se musí domluvit.' },
  { id: 'c7', h: 'Vánice', x: 'Pátek. Jedenáct pod nulou a sníh vodorovně. Dnes se počítá každý kousek tepla.' },
  { id: 'c8', h: 'Ponorka', x: 'Sobota. Všichni jsou unavení a stačí málo. Teď se ukáže, co vydrží vztahy.' },
  { id: 'c9', h: 'Nový rytmus', x: 'Lidé vědí, kdo co umí. Z cizích dveří jsou jména.' },
  { id: 'c10', h: 'Světlo', x: 'Něco cvaklo. Lednice se rozvrčela a výtah se rozjel. Život se vrací do normálu.' }, ...api.mes.CH
];
function chapter(S) { if (S.t < 0) return 0; if (S.mes) { const k = api.mes.kapitola(S); if (k > 0) return k; } if (S.back) return 10; const d = day(S), hd = hour(S); if (d > 6 || d === 6 && hd >= 7) return 9; if (d > 5 || d === 5 && hd >= 7) return 8; if (d > 4 || d === 4 && hd >= 7) return 7; if (d > 3 || d === 3 && hd >= 7) return 6; if (S.t > 1440) return 5; if (S.t > 780) return 4; if (signal(S) === 0) return 3; if (S.t > S.p.waterHi) return 2; return 1; }
function goals(S) {
  const g = [], I = S.inv, k = chapter(S), c = k === 17 ? 10 : k > 10 ? 9 : k, add = (id, text, done) => g.push({ id, text, done: !!done }); if (S.mes) api.mes.cile(S, add);
  if (c === 0) { add('tv', 'Podívej se v obýváku na televizní zprávy', S.flags.tv); add('look', 'Porozhlédni se po bytě. Která věc by pomohla, kdyby teď zhaslo?', false); return g; }
  if (c === 1) { add('torch', 'Najdi baterku. Měla by být v předsíni.', I.torch); add('water', 'Napusť vodu, dokud teče: láhve, hrnec i vanu', S.w.bath > 30 && drinkable(S) > 8); add('breaker', 'Zjisti, jestli je to jen u tebe', S.flags.outage); }
  if (c === 2) { add('warm', 'Připrav jednu teplou místnost: závěsy, dveře, deky', S.ins.curt && (S.ins.gap || S.ins.pass || S.ins.fort)); add('lift', 'Někdo buší ve výtahu. Zjisti, kdo to je.', S.lift.calm); add('vl', 'Podívej se na paní Horákovou naproti', S.vlasta.met); add('mum', 'Zavolej mámě, dokud je signál', S.flags.mum); }
  if (c >= 2 && c < 10 && S.vlasta.met && S.vlasta.st === 'home') add('ox', S.vlasta.eta == null ? 'Sežeň pomoc paní Horákové: 155, nebo hasiči před domem' : 'Pomoc pro paní Horákovou je na cestě', false);
  if (c === 3) { add('msg', 'Pošli mámě vzkaz přes hasiče na parkovišti', S.flags.mumRadio); add('cook', 'Uvař si něco teplého. Pozor na větrání.', S.flags.cooked); add('news', 'Sežeň zprávy: autorádio nebo pan Kučera', S.flags.news); }
  if (c === 4) { if (S.shopRow === 'on') add('row', 'U večerky se lidé hádají o vodu. Zasáhneš?', false); if (S.soup === 'on') add('soup', 'Na parkovišti se vaří společná polévka', false); add('carry', 'Dones si vodu z přízemí nebo od cisterny', S.flags.carried); add('meet', 'Svolej dům na schůzi přes nástěnku v přízemí', S.meet.held); add('baby', 'Dvořákovi mají doma miminko. Zeptej se, co potřebují.', S.martin.fed); }
  if (c === 5) { if (S.soup === 'on') add('soup', 'Na parkovišti se vaří společná polévka', false); add('nest', 'Postav si na noc bunkr z gauče a dek', S.ins.fort); add('lock', 'Zabezpeč vchod na noc', S.locked || S.flags.watch); add('reply', 'Zeptej se hasičů, jestli se ozvala máma', S.flags.mumReply); add('hold', 'Rádio mluví o týdnu. Připrav se na něj.', false); }
  if (c >= 6) api.week.goals(S, c, add);
  api.street.goals(S, c, add); api.more.goals(S, c, add); api.trh.goals(S, c, add); api.pumpa.goals(S, c, add); api.fam.goals(S, c, add); api.mama.goals(S, c, add); api.sou.goals(S, c, add); api.vys.cil(S, add);
  return g;
}
/* ---------- úspěchy ---------- */
const REUSE = [...api.week.REUSE, ...api.sou.REUSE, ...api.street.REUSE, ...api.more.REUSE, 'tub', 'basin', 'mirror', 'tank', 'bags', 'news', 'curt', 'gap', 'pass', 'fort', 'card', 'laptop', 'remote', 'solar', 'balcony', 'wrap', 'balcCook', 'hotb', 'thermos', 'signalLamp', 'trunk', 'car'];
const ACH = [
  { id: 'light', p: 10, h: 'Budiž světlo', x: 'Najdi baterku do 5 minut od výpadku.', c: S => S.t >= 0 && S.t < 5 && S.inv.torch && S.flags.drawer },
  { id: 'tub', p: 20, h: 'Vodník', x: 'Měj napuštěnou vanu aspoň do poloviny, než přestane téct voda.', c: S => S.t > 0 && S.w.bath >= 60 && S.t < S.p.waterHi + 5 },
  { id: 'freezer', p: 15, h: 'Lednice za oknem', x: 'Zachraň jídlo přenesením na mrazivý balkon.', c: S => S.fridge.out },
  { id: 'mum', p: 10, h: 'Hlavně volej', x: 'Dovolej se mámě, než zmizí síť.', c: S => S.flags.mum && S.t > 0 },
  { id: 'news', p: 10, h: 'Na vlnách', x: 'Poslechni si zprávy z rádia bez elektřiny.', c: S => S.flags.news > 0 },
  { id: 'liftg', p: 20, h: 'Mezi patry', x: 'Zařiď Tereze pomoc hasičů.', c: S => S.flags.liftHelp && S.lift.st === 'free' },
  { id: 'oxy', p: 40, h: 'Dech domu', x: 'Sežeň včas pomoc paní Horákové.', c: S => S.vlasta.st === 'saved' },
  { id: 'baby', p: 25, h: 'Mlíko pro malou', x: 'Pomoz rodině Dvořákových s teplou vodou.', c: S => S.martin.fed },
  { id: 'air', p: 15, h: 'Čerstvý vzduch', x: 'Uvař třikrát na vařiči s otevřeným oknem.', c: S => S.flags.aired >= 3 },
  { id: 'mule', p: 20, h: 'Šest pater pěšky', x: 'Vynes do bytu aspoň 15 litrů vody najednou.', c: S => S.flags.mule },
  { id: 'meet', p: 35, h: 'Předseda nečekaně zvolený', x: 'Uspořádej schůzi domu.', c: S => S.meet.held },
  { id: 'reply', p: 25, h: 'Vzkaz z vesnice', x: 'Získej přes hasiče odpověď od mámy.', c: S => S.flags.mumReply },
  { id: 'nest', p: 15, h: 'Bunkr jako zamlada', x: 'Postav bunkr z gauče a dek a utěsni obývák.', c: S => S.ins.fort && S.ins.curt && (S.ins.gap || S.ins.pass) },
  { id: 'macg', p: 30, h: 'Druhý život věcí', x: 'Použij aspoň osm běžných věcí k něčemu jinému, než k čemu jsou.', c: S => REUSE.filter(k => S.u[k]).length >= 8 },
  { id: 'dry', p: 10, h: 'Bez kapky', x: 'Zvládni záchod bez vody.', c: S => S.st.dryWc > 0 },
  { id: 'sun', p: 15, h: 'Muškátové světlo', x: 'Posviť si v noci solární lampičkou z balkonu.', c: S => S.u.solar && S.u.solar.v > .5 },
  { id: 'calmer', p: 25, h: 'Každému kousek', x: 'Zabraň rvačce ve večerce.', c: S => S.shopRow === 'calm' },
  { id: 'roof', p: 25, h: 'Místo u tepla', x: 'Pomoz v noci někomu, komu je zima.', c: S => S.guest === 'in' || S.guest === 'helped' || S.flags.gate === 'in' },
  { id: 'soup', p: 20, h: 'Společný kotel', x: 'Dej si se sousedy polévku na parkovišti.', c: S => S.soup === 'ate' },
  ...api.week.ACH, ...api.street.ACH, ...api.more.ACH, ...api.trh.ACH, ...api.pumpa.ACH, ...api.mama.ACH, ...api.talk.ACH, ...api.fam.ACH, ...api.zav.ACH, ...api.vl.ACH, ...api.ob.ACH, ...api.sou.ACH, ...api.vys.ACH, ...api.mes.ACH.map(a => Object.assign({ mes: 1 }, a)),
  { id: 'win', p: 50, h: 'Rozednění', x: 'Vydrž až do návratu proudu.', c: S => S.back },
  { id: 'clean', p: 50, h: 'Bez jediné chyby', x: 'Dočkej se proudu bez vážné chyby.', c: S => S.back && !S.bad.length && !S.risk.length }
];
function score(S) { return ACH.filter(a => S.ach && S.ach[a.id]).reduce((n, a) => n + a.p, 0) + S.deeds.length * 5 + api.week.points(S); }
function progress(S) {
  S.ach = S.ach || {}; const c = chapter(S);
  if (S.ch !== c) { S.ch = c; S.out.push({ k: 'chapter', h: CH[c].h, x: CH[c].x, n: api.mes.cislo(c) }); if (c) note(S, 'Kapitola: ' + CH[c].h); }
  for (const a of ACH) if (!S.ach[a.id] && a.c(S)) { S.ach[a.id] = 1; S.out.push({ k: 'ach', h: a.h, p: a.p }); }
  api.more.after(S, score(S));
}
/* ---------- závěrečné vyhodnocení ----------
   ITEMS: h = název, g = co to hráči dalo (v = naměřená hodnota), r = co si z toho vzít domů, w = váha pro řazení, bad = plýtvání nebo slepá ulička,
   m = kdy to hráči chybělo, a proč by to pomohlo. */
const n1 = v => (Math.round(v * 10) / 10).toString().replace('.', ','), n0 = v => String(Math.round(v));
const ITEMS = {
  ...api.week.ITEMS,
  tub: { h: 'Napuštěná vana', g: v => 'Dala ti ' + n0(v) + ' l na splachování, mytí a převaření.', w: v => v * 1.2, r: 'Jakmile zhasne, napusť vanu. V horních patrech je na to jen pár desítek minut.',
    m: S => S.w.bath < 1 && !S.u.tub && (S.st.dirty > 2 || S.st.thirst > 1 || S.st.flushed < 1), mx: S => 'Než přestala téct voda, stihla by se naplnit asi na ' + n0(Math.min(120, 12 * S.p.waterHi * .7)) + ' l.' },
  bottles: { h: 'Láhve s pitnou vodou', g: v => 'Vypil(a) jsi z nich ' + n1(v) + ' l.', w: v => v * 7, r: 'Měj doma aspoň 2 litry pitné vody na osobu a den, na tři dny.',
    m: S => S.st.thirst > .5, mx: S => 'Žízeň tě trápila ' + n1(S.st.thirst) + ' h. Šest litrů navíc by to vyřešilo.' },
  tank: { h: 'Nádržka záchodu', g: v => 'Nabral(a) jsi z ní ' + n0(v) + ' l čisté vody.', w: v => v * 5, r: 'Voda z nádržky, ne z mísy, je nouzová zásoba. Jen pokud v ní není čisticí blok.',
    m: S => !S.p.blue && S.st.thirst > .5, mx: () => 'V nádržce bylo asi 6 l čisté vody bez čisticího bloku.' },
  basin: { h: 'Zašpuntované umyvadlo', g: v => v > 0 ? 'Umyl(a) ses z něj ' + n0(v) + 'krát, i když voda netekla.' : 'Zásoba devíti litrů pro jistotu.', w: v => 4 + v * 5, r: 'Napustit se dá i umyvadlo, dřez, hrnce a kbelík.' },
  torch: { h: 'Baterka', g: v => 'Svítila ti ' + n1(v) + ' h.', w: v => v * 6, r: 'Dej svítilnu na jedno stálé místo a jednou za půl roku zkontroluj baterie.',
    m: S => !S.flags.drawer, mx: S => 'Celou dobu ležela v šuplíku v předsíni. Potmě jsi byl(a) ' + n1(S.st.dark) + ' h.' },
  candles: { h: 'Svíčky', g: v => 'Osvětlily ti ' + n1(v) + ' h večera.', w: v => v * 3, r: 'Svíčky jen pod dozorem a nikdy při spaní. Bezpečnější je svítilna.' },
  solar: { h: 'Solární lampička z balkonu', g: v => 'Svítila v obýváku ' + n1(v) + ' h bez ohně a bez baterií.', w: v => 6 + v * 5, r: 'Zahradní solární světýlko se přes den nabije venku a v noci poslouží doma.',
    m: S => S.st.dark > 3, mx: S => 'Potmě jsi byl(a) ' + n1(S.st.dark) + ' h. Lampička z truhlíku by svítila každou noc.' },
  mirror: { h: 'Zrcadlo za svíčkou', g: () => 'Světla ze stejné svíčky bylo v místnosti víc.', w: () => 8, r: 'Zrcadlo nebo alobal za svíčkou odrazí světlo tam, kde ho potřebuješ.' },
  remote: { h: 'Baterie z ovladače', g: v => v > 0 ? 'Baterka na ně svítila dalších ' + n0(v) + ' h.' : 'Vzal(a) jsi je, ale nakonec nebyly potřeba.', w: v => 3 + v * 2, r: 'Tužkové baterie najdeš v ovladačích, hodinách i hračkách. Kup si svítilnu na stejný typ.' },
  curt: { h: 'Zatažené závěsy', g: v => 'Držely v obýváku teplo.' , w: v => 5 + v * .7, r: 'V noci zatáhni závěsy, ve dne je roztáhni na sluneční straně.', m: S => S.st.cold > 1 || S.st.minTemp < 15, mx: S => heatTip(S) },
  gap: { h: 'Ručník pode dveřmi', g: () => 'Zastavil průvan z předsíně.', w: v => 5 + v * .7, r: 'Vyber jednu místnost, zavři dveře a škvíru dole utěsni ručníkem.', m: S => S.st.minTemp < 15 && !S.u.fort, mx: S => heatTip(S) },
  pass: { h: 'Deka v průchodu', g: () => 'Oddělila teplý obývák od studené kuchyně.', w: v => 5 + v * .7, r: 'Průchod bez dveří zavěs dekou na lepicí pásku nebo hřebíky.' },
  fort: { h: 'Bunkr z gauče a dek', g: v => v > 0 ? 'Prospal(a) jsi v něm noc. Uvnitř bylo asi o pět stupňů tepleji než v bytě.' : 'Postavil(a) jsi ho, ale nespal(a) v něm.', w: v => 14 + v * .5, r: 'Malý prostor vyhřeješ vlastním tělem. Poslouží i stan postavený v obýváku.', m: S => S.st.cold > 1, mx: S => 'Zima tě trápila ' + n1(S.st.cold) + ' h. V bunkru z dek bývá o několik stupňů víc.' },
  card: { h: 'Kartony pod spaním', g: () => 'Odstínily zimu od podlahy.', w: v => 4 + v, r: 'Karton, noviny nebo karimatka pod tělem zabrání, aby teplo utíkalo do podlahy.' },
  layers: { h: 'Více vrstev oblečení', g: v => 'Hřály tě ' + n0(v / 5) + ' h.', w: v => 5 + v * .25, r: 'Víc tenkých vrstev, čepice a suché ponožky. Obleč se dřív, než ti začne být zima.', m: S => S.st.cold > .5, mx: () => 'Svetry a vlněné ponožky zůstaly ve skříni v ložnici.' },
  coat: { h: 'Zimní bunda', g: v => 'Hřála tě ' + n0(v / 9) + ' h.', w: v => 3 + v * .12, r: 'V zimě patří teplé oblečení na dosah, i když doma topíš.' },
  bag: { h: 'Spacák', g: v => 'Spal(a) jsi v něm ' + n0(v / 8) + ' h.', w: v => 4 + v * .5, r: 'Spacák do nízkých teplot nahradí topení na celou noc.' },
  hotb: { h: 'Teplá láhev k nohám', g: v => 'Hřála ' + n0(v / 5) + ' h na jedno ohřátí.', w: v => 6 + v * .8, r: 'Do láhve jen teplou vodu, ne vroucí, a zabal ji do ponožky.' },
  news: { h: 'Staré noviny', g: () => 'Izolovaly boty a savě posloužily na záchodě.', w: v => 6 + v * .2, r: 'Štos novin izoluje, saje a dá se s ním zatopit. Nevyhazuj úplně všechny.' },
  stove: { h: 'Plynový vařič', g: v => 'Vařil(a) jsi na něm ' + n0(v) + 'krát.', w: v => v * 6, r: 'Pořiď vařič a náhradní kartuše. Používej ho venku nebo na balkoně, uvnitř hrozí otrava oxidem uhelnatým.', m: S => !S.flags.closet, mx: () => 'Vařič s plynem ležel celou dobu ve skříni v předsíni.' },
  balcCook: { h: 'Vaření na balkoně', g: v => n0(v) + 'krát bez rizika otravy zplodinami.', w: v => 6 + v * 5, r: 'Vařič patří na čerstvý vzduch. Zápach, který by tě varoval, oxid uhelnatý nemá.', m: S => S.bad.some(b => b.includes('uhelnat')), mx: () => 'Zplodiny v kuchyni tě přiotrávily. Na balkoně by se nehromadily.' },
  thermos: { h: 'Termoska', g: v => v > 0 ? n0(v) + ' horkých hrnků bez dalšího plynu.' : 'Naplněná, ale zbyla nedopitá.', w: v => 3 + v * 6, r: 'Jedno vaření do termosky ušetří tři další. Naplň ji, dokud jde proud.', m: S => S.u.stove && S.inv.gas < 2, mx: () => 'Plyn ti docházel. S termoskou stačí čtvrtina vaření.' },
  balcony: { h: 'Balkon místo lednice', g: v => v > 0 ? 'Zachránil ' + n0(v) + ' porcí jídla.' : 'Jídlo se nezkazilo.', w: v => 8 + v * 6, r: 'Zavřená lednice drží chlad asi 4 hodiny. V mrazu přenes jídlo ven, v létě sněz nejdřív to, co se kazí.', m: S => !S.fridge.out && S.fridge.meals > 0 && S.t > 400, mx: S => 'V lednici se zkazilo ' + n0(S.fridge.meals) + ' porcí. Venku přitom mrzlo.' },
  wrap: { h: 'Zabalená lednice', g: () => 'Deka zpomalila oteplování skoro na polovinu.', w: () => 7, r: 'Izolace funguje oběma směry. Hlavně lednici zbytečně neotvírej.' },
  bags: { h: 'Pytel jako suchý záchod', g: v => 'Ušetřil ' + n0(v) + ' l vody.', w: v => 4 + v, r: 'Dva pytle do sebe, nahoru stelivo nebo natrhané noviny. Zavázat, uklidit, umýt ruce.', m: S => !S.st.dryWc && S.w.bath < 6 && S.t > 600, mx: () => 'Bez vody na spláchnutí stačí pytel v míse a něco savého.' },
  wash: { h: 'Mytí rukou', g: v => 'Umyl(a) ses ' + n0(v) + 'krát.', w: v => 4 + v * 3, r: 'Bez splachování se nemoci šíří rukama. Stačí půl litru vody a mýdlo.', m: S => S.st.dirty > 3 || S.flags.sick, mx: S => 'Se špinavýma rukama jsi fungoval(a) ' + n0(S.st.dirty) + ' h' + (S.flags.sick ? ' a onemocněl(a) jsi.' : '.') },
  savo: { h: 'Savo na kliky a záchod', g: () => 'Udrželo byt čistý i bez splachování.', w: v => 4 + v * 3, r: 'Dezinfekce patří do zásob. Nikdy ji nemíchej s jinými čističi.' },
  radio: { h: 'Zprávy z rádia', g: v => n0(v) + 'krát jsi věděl(a), co se děje.', w: v => 6 + v * 5, r: 'Pořiď rádio na baterie nebo na kličku. Funguje i to v autě.', m: S => !S.flags.news, mx: () => 'Celou dobu jsi nevěděl(a), jak dlouho to potrvá. Autorádio stálo na parkovišti.' },
  fm: { h: 'FM rádio v telefonu', g: v => n0(v) + 'krát zprávy i bez mobilní sítě.', w: v => 6 + v * 5, r: 'Některé telefony chytí FM, když do nich zapojíš drátová sluchátka. Vyzkoušej to dnes.' },
  laptop: { h: 'Notebook jako powerbanka', g: v => 'Dobil telefon o ' + n0(v) + ' %.', w: v => 4 + v * .4, r: 'Nabitý notebook přes USB dobije telefon i dvakrát. Powerbanka je ještě lepší.', m: S => S.phone.bat <= 0, mx: () => 'Telefon se ti vybil. Notebook na stolku měl v baterii dost na dvě nabití.' },
  car: { h: 'Auto jako nabíječka', g: v => 'Přidalo telefonu ' + n0(v) + ' %.', w: v => 4 + v * .35, r: 'V autě měj nabíječku a aspoň půl nádrže. Motor nikdy nenechávej běžet v garáži.' },
  air: { h: 'Režim letadlo', g: () => 'Telefon neplýtval baterií na hledání sítě.', w: () => 9, r: 'Když síť zmizí, telefon ji marně hledá a rychle se vybije.', m: S => S.phone.bat <= 0, mx: () => 'Po výpadku sítě se telefon vybíjel hledáním signálu.' },
  sms: { h: 'SMS místo volání', g: () => 'Prošla i přetíženou sítí.', w: () => 10, r: 'V přetížené síti SMS projde spíš než hovor a nezabírá místo tísňovým linkám.', m: S => S.st.failed > 2 && !S.flags.mum, mx: S => 'Hovor se nespojil ' + n0(S.st.failed) + 'krát. SMS potřebuje jen vteřinu volné sítě.' },
  cash: { h: 'Hotovost', g: v => 'Koupil(a) jsi za ni věci za ' + n0(v) + ' Kč, karty nešly.', w: v => 4 + v * .06, r: 'Měj doma drobné bankovky na několik dní.', m: S => !S.flags.drawer, mx: () => 'V šuplíku leželo 640 Kč. Kartou se zaplatit nedalo.' },
  aid: { h: 'Lékárnička', g: () => 'Ošetřil(a) jsi s ní popáleninu.', w: () => 14, r: 'Zkontroluj expiraci a doplň léky na týden. Autolékárnička poslouží i doma.' },
  leaflet: { h: 'Příručka 72 hodin', g: () => 'Věděl(a) jsi, na co se zaměřit.', w: () => 7, r: 'Přečti si ji předem na 72h.gov.cz.' },
  brk: { h: 'Vypnuté zásuvky', g: () => 'Přepětí při návratu proudu spotřebičům neublížilo.', w: () => 9, r: 'Odpoj spotřebiče a nech zapnutou jen jednu lampu, podle které poznáš, že je proud zpátky.', m: S => S.flags.surged, mx: () => 'Přepětí ti zničilo lednici. Stačilo vypnout jeden jistič.' },
  signalLamp: { h: 'Zapnutá lampa jako hláska', g: () => 'Oznámila návrat proudu.', w: () => 4, r: 'Jedna zapnutá lampa stačí. Zbytek odpojit.' },
  trunk: { h: 'Výbava z kufru auta', g: () => 'Deka a lékárnička navíc.', w: () => 7, r: 'Podívej se dnes, co všechno vozíš v autě.' },
  cards: { h: 'Hrací karty', g: () => 'Udržely dobrou náladu.', w: v => v * .5, r: 'Hra bez zásuvky uklidní děti i dospělé.' },
  book: { h: 'Knihy', g: () => 'Zabavily tě bez elektřiny.', w: v => v * .5, r: 'Papír nepotřebuje nabít.' },
  jars: { h: 'Zavařeniny', g: () => 'Trvanlivé jídlo bez lednice.', w: v => 4 + v, r: 'Zásoba, kterou normálně jíš a průběžně doplňuješ, se nezkazí.' },
  soup: { h: 'Společné vaření', g: () => 'Teplé jídlo z toho, co by se jinak zkazilo.', w: () => 14, r: 'Rozmrazené zásoby celého domu nakrmí víc lidí než tajné zásoby jednoho.' },
  guests: { h: 'Více lidí v jedné místnosti', g: () => 'Obývák se zahřál o necelý stupeň a nikdo nebyl sám.', w: () => 10, r: 'Domluv se se sousedy, u koho se sejdete, když přestane hřát topení.' },
  aidBook: { h: 'Příručka první pomoci', g: () => 'Rady byly po ruce i bez internetu.', w: () => 5, r: 'Důležité návody měj vytištěné.' },
  /* slepé uličky */
  tv: { bad: 1, h: 'Televize', g: () => 'Bez proudu nezapne. K užitku byly jen baterie z ovladače.', r: 'Zprávy hledej v rádiu na baterie.' },
  deadStove: { bad: 1, h: 'Elektrický sporák', g: () => 'Bez proudu jen odkládací plocha.', r: 'Kdo vaří jen na elektřině, potřebuje náhradu.' },
  kettle: { bad: 1, h: 'Rychlovarná konvice', g: () => 'Bez zásuvky neuvaří ani hrnek.', r: 'Obyčejný hrnec na vařič zastane totéž.' },
  washer: { bad: 1, h: 'Pračka', g: () => 'Nespustila se. Cenné bylo jen prádlo uvnitř.', r: 'Pár dní bez praní nevadí, šetři vodu.' },
  lamp: { bad: 1, h: 'Cvakání vypínačem', g: () => 'Zvyk. Světlo to nepřineslo.', r: 'Prvních pět minut věnuj vodě a svítilně.' },
  pry: { bad: 1, h: 'Páčení výtahu', g: () => 'Nebezpečné a zbytečné.', r: 'Mluvit s člověkem uvnitř a zavolat 150 nebo 112. Nikdy nepáčit.' },
  pot: { bad: 1, h: 'Topení z květináče', g: () => 'Spálilo tři svíčky a místnost neohřálo.', r: 'Stejné svíčky dají stejné teplo i bez květináče. Hasiči před tím varují kvůli požárům.' },
  radW: { bad: 1, h: 'Voda z radiátoru', g: () => 'Nepitná břečka s přísadami.', r: 'Topná voda se nepije ani převařená.' },
  snow: { bad: 1, h: 'Nošení sněhu', g: () => 'Kbelík sněhu je sotva litr vody.', r: 'Sníh se hodí na splachování, ale stojí tě teplo i síly.' },
  butter: { bad: 1, h: 'Máslo na popáleninu', g: () => 'Uškodilo.', r: 'Popáleninu chlaď vlažnou tekoucí vodou a sterilně zakryj.' },
  film: { bad: 1, h: 'Film na notebooku', g: () => 'Příjemné, ale za cenu jednoho nabití telefonu.', r: 'Baterii nejdřív na spojení a světlo, potom na zábavu.' }
};
function heatTip(S) { return 'V bytě kleslo až na ' + n1(S.st.minTemp) + ' °C. Se závěsy, zavřenými dveřmi a utěsněnou škvírou by na konci bylo ' + n1(Math.max(S.tBest, S.temp)) + ' °C místo ' + n1(S.temp) + ' °C.'; }
/* {areas, nums, good, waste, miss, home} pro závěrečnou obrazovku */
function evaluate(S) {
  const q = S.st, hrs = Math.max(1, S.t / 60), pc = v => Math.round(clamp(v, 0, 100)), good = [], waste = [], miss = [], home = [];
  for (const id in S.u) { const d = ITEMS[id], u = S.u[id]; if (!d || id === 'candles' && u.v < .2) continue; if (d.bad) waste.push({ id, h: d.h, x: d.g(u.v), r: d.r, k: u.n }); else good.push({ id, h: d.h, x: d.g(u.v), r: d.r, k: d.w(u.v) + (REUSE.includes(id) ? 6 : 0), re: REUSE.includes(id) }); }
  good.sort((a, b) => b.k - a.k); const weak = good.filter(g => g.k < 10.5); 
  for (const g of weak) if (['remote', 'candles', 'thermos'].includes(g.id)) { waste.push(g); good.splice(good.indexOf(g), 1); }
  if (S.st.failed > 2) waste.push({ id: 'calls', h: 'Opakované vytáčení', x: 'Hovor se nespojil ' + n0(S.st.failed) + 'krát.', r: 'Pošli SMS a linku nech volnou pro tísňová volání.' });
  if (S.inv.candles > 7) waste.push({ id: 'cx', h: 'Zásoba svíček', x: 'Zbylo ti jich ' + n0(S.inv.candles) + '.', r: 'Peníze by lépe posloužily na vodu nebo baterie.' });
  if (S.bought && S.bought.batteries && S.inv.batteries > 1) waste.push({ id: 'bx', h: 'Koupené baterie', x: 'Nepoužité zbyly ' + n0(S.inv.batteries) + ' sady.', r: 'Nejdřív spočítej, co už doma v přístrojích máš.' });
  const seen = {}; for (const id in ITEMS) { const d = ITEMS[id]; if (!d.m || S.u[id] && !['bottles', 'torch', 'cash'].includes(id) || !d.m(S)) continue; const x = d.mx(S); if (seen[x]) continue; seen[x] = 1; miss.push({ id, h: d.h, x, r: d.r }); }
  const A = (h, v, x) => ({ h, v: pc(v), x });
  const areas = [
    A('Voda', 100 - q.thirst * 5 - (S.u.tub || S.w.bath > 20 ? 0 : 22), q.thirst < .5 ? 'Žízeň tě nepotrápila.' : 'Žízeň: ' + n1(q.thirst) + ' h.'),
    A('Teplo', 100 - q.cold * 3.5 - Math.max(0, 9 - q.minTemp) * 3 - (S.u.curt || S.u.gap || S.u.fort ? 0 : 12), 'Nejnižší teplota v bytě ' + n1(q.minTemp) + ' °C.'),
    A('Světlo', 100 - q.dark * 1.6 - (S.flags.drawer ? 0 : 15), 'Potmě a vzhůru ' + n1(q.dark) + ' h.'),
    A('Jídlo', 100 - q.hunger * 3 - (S.fridge.out || S.fridge.meals < 1 ? 0 : S.fridge.meals * 8) - (S.u.stove ? 0 : 12), S.fridge.out || S.fridge.meals < 1 ? 'Nic se nezkazilo.' : 'V lednici se zkazily porce: ' + S.fridge.meals + '.'),
    A('Hygiena', 100 - q.dirty * 3 - (S.flags.sick ? 20 : 0), S.flags.sick ? 'Onemocněl(a) jsi ze špinavých rukou.' : 'Splachování: ' + n0(q.flushed) + ' l, suchý záchod ' + n0(q.dryWc) + 'krát.'),
    A('Informace', (S.flags.news ? 45 : 0) + (S.flags.mum || S.flags.mumReply ? 30 : 0) + (S.flags.leaflet ? 10 : 0) + (S.phone.bat > 0 ? 15 : 0), S.flags.news ? 'Zprávy jsi měl(a) i bez internetu.' : 'Žádné zprávy zvenku.')
  ], social = [...api.fam.areas(S), ...api.week.areas(S)].map(a => A(a.h, a.v, a.x));
  const avg = l => l.reduce((a, b) => a + b.v, 0) / l.length, total = Math.round((avg(areas) + avg(social)) / 2);
  for (const x of [...miss, ...good.filter(g => ['tub', 'curt', 'fort', 'radio', 'cash', 'thermos', 'bags', 'balcCook'].includes(g.id))]) { if (home.length >= 5) break; if (!home.some(h => h.x === x.r)) home.push({ h: x.h, x: x.r }); }
  for (const id of ['bottles', 'torch', 'radio', 'cash', 'stove']) { if (home.length >= 6) break; if (!home.some(h => h.x === ITEMS[id].r)) home.push({ h: ITEMS[id].h, x: ITEMS[id].r }); }
  return { areas, social, total, week: api.week.report(S), good: good.filter(g => !api.week.ITEMS[g.id]).slice(0, 7).concat(good.filter(g => api.week.ITEMS[g.id]).slice(0, 7)), waste, miss: miss.slice(0, 8), home, reuse: REUSE.filter(k => S.u[k]).length, reuseAll: REUSE.length,
    nums: [['Bez proudu', n1(hrs / 24) + ' dnů'], ['Vypito', n1(q.drunk) + ' l'], ['Vystoupáno', n0(q.climbed) + ' m'], ['Nejnižší teplota doma', n1(q.minTemp) + ' °C'], ['Věcí s druhým využitím', REUSE.filter(k => S.u[k]).length + ' z ' + REUSE.length]] };
}
function phoneMenu(S) { const m = phone0(S); api.mama.phone(S, m); api.fam.phone(S, m); return m; }
function phone0(S) {
  if (S.phone.bat <= 0) return { title: 'Telefon', text: 'Vybitý.', opts: [] };
  const last = S.phone.msgs.slice(-3).map(m => m.h + ' ' + m.from + ': ' + m.text).join('\n');
  const s = signal(S);
  return { title: 'Telefon, ' + Math.round(S.phone.bat) + ' %, ' + (s ? 'signál ' + s + ' ze 4' : 'žádná síť'), text: last || 'Žádné nové zprávy.', opts: [
    o('Zavolat mámě', () => call(S, 'mum')),
    ...(!S.flags.mum && s ? [o('Poslat mámě SMS', () => { S.phone.air = false; spend(S, 1); if (rnd(S) < .85) { S.flags.mum = 1; use(S, 'sms', 1); S.P.mind = clamp(S.P.mind + 8, 0, 100); msg(S, 'Máma', 'Jsem v pořádku, topím v kamnech. Dřeva je nasekaného tak na den. Šetři baterku!'); } else say(S, 'Zpráva čeká na odeslání. Zkus to za chvíli.', 'no'); })] : []),
    ...(S.flags.phones ? [o('Naladit FM rádio přes sluchátka', () => { use(S, 'fm', 1); if (root.Radio) { root.Radio.zap(S, 'phone', true); root.Radio.chci = 'phone'; } else { S.phone.bat -= 1; heardNews(S); say(S, news(S), 'radio'); } })] : []),
    ...api.week.phone(S),
    o(S.phone.air ? 'Vypnout režim letadlo' : 'Zapnout režim letadlo', () => { S.phone.air = !S.phone.air; if (S.phone.air) use(S, 'air', 1); say(S, S.phone.air ? 'Telefon přestal hledat síť. Baterie vydrží několikrát déle.' : 'Telefon zase hledá síť.'); }),
    ...(S.vlasta.met && S.vlasta.st === 'home' && S.vlasta.eta == null && nouze(S) ? [o('155: sousedka na kyslíku', () => call(S, '155'))] : []),
    ...(S.lift.st === 'stuck' && S.t > 1.6 && !S.flags.liftHelp ? [o('150: člověk ve výtahu', () => call(S, '150'))] : [])
  ] };
}
Object.assign(api, { create, step, buy, menu, phoneMenu, FACTS, ACH, CH, goals, score, evaluate, epilogues, REUSE, ITEMS, chapter, timeStr, dayStr, day, hour, daylight, outTemp, exhaustBlocked, power, mesto, nouze, sden, meanTemp, signal, flowHi, flowLow, shopOpen, tankerHere, contactHere, load, drink, clamp });
const pick = (S, a) => a[Math.min(a.length - 1, rnd(S) * a.length | 0)];
for (const m of [api.week, api.street, api.more, api.trh, api.pumpa, api.mama, api.talk, api.fam, api.zav, api.vl, api.ob, api.sou, api.vys, api.mes]) m.bind(Object.assign({ pick, msg, rel: api.week.rel, say, sfx, note, wake, fact, deed, once, use, gain, door, risk, spend, o, rnd, between, heardNews, news, drinkable, START }, api));
if (typeof module !== 'undefined') module.exports = api; else root.Sim = api;
})(typeof window !== 'undefined' ? window : globalThis);
