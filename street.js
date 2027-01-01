/* Ulice: batoh s hmotností, věci do ruky, kolemjdoucí, výměny, spory, zbraně, lov, rabování, dřevo a improvizovaná kamna.
   Čistá pravidla bez grafiky; stav drží v S. Obraz k nim je v things.js. */
(function (root) {
'use strict';
let K; const G = { bind(k) { K = k; } }, More = () => K.more;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), n0 = v => String(Math.round(v)), kg = v => (Math.round(v * 10) / 10).toString().replace('.', ',');

/* ---------- věci: h = název, w = kg za kus, v = směnná hodnota, p = do kapsy (nosí se vždy) ----------
   dmg = síla rány, deter = jak odradí, blade = ostří, gun = střílí na dálku (čím), eat = [jídlo, teplo, voda, klid] */
const IT = {
  torch: { h: 'baterka', w: .35, v: 5, p: 1, k: 'nářadí' }, matches: { h: 'sirky', w: .02, v: 1, p: 1, k: 'oheň' }, cards: { h: 'karty', w: .1, v: 1, k: 'zábava' },
  candles: { h: 'svíčka', w: .1, v: 1, k: 'oheň' }, batteries: { h: 'baterie', w: .1, v: 3, k: 'nářadí' }, radio: { h: 'rádio', w: .45, v: 7, k: 'nářadí' }, stove: { h: 'plynový vařič', w: 1.1, v: 8, k: 'oheň' }, gas: { h: 'plyn na jedno vaření', w: .06, v: 1, k: 'oheň' },
  cans: { h: 'konzerva', w: .45, v: 2, k: 'jídlo', eat: [22, 0, 2, 0], dmg: 14 }, bread: { h: 'chleba', w: .8, v: 2, k: 'jídlo', eat: [22, 0, 0, 2] }, jars: { h: 'zavařenina', w: .9, v: 2, k: 'jídlo', eat: [18, 0, 6, 4], dmg: 14 }, rice: { h: 'rýže', w: .5, v: 2, k: 'jídlo' }, rum: { h: 'rum', w: 1, v: 5, k: 'výměna' },
  blankets: { h: 'deka', w: 1.6, v: 4, k: 'teplo' }, bag: { h: 'spacák', w: 1.7, v: 7, k: 'teplo' }, towels: { h: 'ručník', w: .4, v: 1, k: 'teplo' }, thermos: { h: 'termoska', w: .5, v: 4, k: 'teplo' },
  aid: { h: 'lékárnička', w: .6, v: 6, k: 'zdraví' }, savo: { h: 'savo', w: 1.1, v: 2, k: 'zdraví' }, bags: { h: 'pytle na odpad', w: .15, v: 1, k: 'nářadí' }, news: { h: 'staré noviny', w: .3, v: 1, k: 'oheň' }, tape: { h: 'lepicí páska', w: .15, v: 2, k: 'nářadí' }, litter: { h: 'kočičí stelivo', w: 1, v: 1, k: 'nářadí' }, xmas: { h: 'vánoční řetěz', w: .3, v: 3, k: 'nářadí' }, chalk: { h: 'křída', w: .05, v: 1, k: 'nářadí' },
  /* jídlo a suroviny */
  potato: { h: 'brambory', w: 1, v: 2, k: 'jídlo' }, flour: { h: 'mouka', w: 1, v: 2, k: 'jídlo' }, pasta: { h: 'těstoviny', w: .5, v: 2, k: 'jídlo' }, sausage: { h: 'klobása', w: .3, v: 3, k: 'jídlo', eat: [18, 0, -2, 5] }, coffee: { h: 'káva', w: .25, v: 6, k: 'jídlo' }, meal: { h: 'teplá porce v krabičce', w: .5, v: 4, k: 'jídlo', eat: [36, 10, 4, 6] },
  pigeon: { h: 'holub', w: .35, v: 2, k: 'jídlo', raw: 1 }, hare: { h: 'zajíc', w: 3.5, v: 7, k: 'jídlo', raw: 1 }, carp: { h: 'mražený kapr', w: 2.4, v: 5, k: 'jídlo', raw: 1, dmg: 30 }, catfood: { h: 'kočičí kapsičky', w: .4, v: 2, k: 'výměna' },
  /* dřevo a kamna */
  plank: { h: 'prkno', w: 1.3, v: 1, k: 'oheň', dmg: 28, deter: .3 }, dplank: { h: 'podezřelé prkno', w: 1.3, v: 0, k: 'oheň', dmg: 28, deter: .3 }, stick: { h: 'větev', w: .8, v: 0, k: 'oheň', dmg: 18, deter: .2 }, brick: { h: 'cihla', w: 4, v: 1, k: 'nářadí', dmg: 34, deter: .4 }, grate: { h: 'rošt z trouby', w: .8, v: 1, k: 'nářadí' },
  /* díly na kamna do klubovny */
  w_buben: { h: 'buben z pračky', w: 4.6, v: 3, k: 'nářadí', dmg: 20 }, w_roura: { h: 'kouřová roura', w: 2.8, v: 4, k: 'nářadí', dmg: 24 }, w_plech: { h: 'plech na pečení', w: .9, v: 1, k: 'nářadí', dmg: 14 },
  /* zbraně */
  knife: { h: 'kuchyňský nůž', w: .2, v: 3, k: 'zbraň', dmg: 45, deter: .6, blade: 1, arm: 1 }, stickh: { h: 'hokejka', w: .7, v: 4, k: 'zbraň', dmg: 38, deter: .55, arm: 1 }, axe: { h: 'sekera', w: 1.5, v: 8, k: 'zbraň', dmg: 70, deter: .8, blade: 1, arm: 1 }, spray: { h: 'pepřový sprej', w: .08, v: 5, k: 'zbraň', deter: .5, arm: 1 },
  sling: { h: 'prak', w: .2, v: 4, k: 'zbraň', gun: 'stone', dmg: 20, deter: .15, arm: 1 }, airgun: { h: 'vzduchovka', w: 3.1, v: 13, k: 'zbraň', gun: 'pellet', dmg: 26, deter: .75, arm: 1 }, stone: { h: 'kámen', w: .12, v: 0, k: 'zbraň', dmg: 16 }, pellet: { h: 'diabolka', w: .001, v: 0, k: 'zbraň' },
  /* podivnosti na výměnu */
  gnome: { h: 'sádrový trpaslík', w: 3.2, v: 3, k: 'výměna', dmg: 32 }, antler: { h: 'jelení paroží', w: 1.8, v: 4, k: 'výměna', dmg: 26, deter: .3 }, vhs: { h: 'videokazeta s Vetřelcem', w: .25, v: 2, k: 'výměna' }, hubcap: { h: 'poklice z Fabie', w: .7, v: 2, k: 'výměna' }, clock: { h: 'natahovací budík', w: .4, v: 5, k: 'výměna' }, gasmask: { h: 'plynová maska', w: 1.1, v: 5, k: 'výměna' }, porcdog: { h: 'porcelánový pes', w: 1.4, v: 3, k: 'výměna', dmg: 22 }, chess: { h: 'šachy', w: .8, v: 3, k: 'zábava' }, harmonica: { h: 'foukací harmonika', w: .1, v: 4, k: 'zábava' }, cigs: { h: 'cigarety', w: .03, v: 5, k: 'výměna' }
};
G.IT = IT; let NEW = Object.keys(IT); const CAP = 32; G.CAP = CAP; G.refresh = () => { NEW = Object.keys(IT); };
const low = id => IT[id].h, cap1 = s => s[0].toUpperCase() + s.slice(1); G.name = id => cap1(IT[id].h);
const list = q => q.map(([id, n]) => low(id) + (n > 1 ? ' (' + n + ')' : '')).join(', ');

/* ---------- stav ---------- */
const PALS = ['HT', 'blue', 'MB', 'HT', 'none', 'HT'];
G.init = S => {
  for (const id of NEW) if (S.inv[id] === undefined) S.inv[id] = 0;
  const d = { pk: {}, own: null, held: null, drops: null, folk: [], dealt: {}, sold: 0, helpd: 0, crime: 0, agT: 170, mug: null, talked: 0, fights: 0, pals: PALS.map(s => ({ s, st: 0 })), kam: { br: 0, gr: 0, fuel: 0, bad: 0, job: null, uses: 0, meals: 0 }, cooked: {}, binT: {}, cars: {}, smell: 0 };
  for (const k in d) if (S[k] === undefined) S[k] = d[k];
  if (!S.own) S.own = Object.assign({}, S.inv);
  if (!S.drops) { S.did = 0; S.drops = []; for (const [id, x, y, z, r] of START) lay(S, id, x, y, z, r); }
  return S;
};
/* co leží ve světě na začátku */
const F6 = 16.8;
const START = [['knife', 8.72, F6 + .93, -5.4, .5], ['stickh', 5.72, F6 + .02, -.92, 0], ['potato', 10.62, F6 + .02, -5.45, .3], ['potato', 10.95, F6 + .02, -5.3, 1.2], ['flour', 10.32, F6 + .02, -5.5, 0], ['pasta', 10.3, F6 + .02, -5.2, .5],
  ['gnome', -7.7, .02, 7.3, .4], ['hubcap', 1.2, .02, 13.4, 1], ['stone', 4.9, .02, 12.2, 0], ['stone', 5.2, .02, 12.5, 1], ['stone', 4.6, .02, 12.55, 2], ['stone', -6.9, .02, 12.1, 0], ['stone', -7.2, .02, 12.4, 0],
  ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => ['brick', 23.7 + (i % 4) * .29, .02 + (i / 4 | 0) * .075, 11.9 + (i / 4 | 0) * .05, 0]),
  ['stick', -7.4, .03, 11.2, .6], ['stick', 6.6, .03, 12.4, 2.1], ['stick', 17.4, .03, 12.1, 1.1], ['stick', -19.3, .03, 12.3, .2], ['stick', -11.6, .03, 33.2, 1.4], ['stick', 2.6, .03, 35.2, .4], ['stick', 32.3, .03, 37.3, 2.5], ['stick', -25.2, .03, 35.3, 1.7]];
G.F6 = F6; G.lay = lay;
function lay(S, id, x, y, z, r) { const d = { k: ++S.did, id, x, y, z, r: r || 0 }; S.drops.push(d); return d; }

/* ---------- batoh ----------
   S.inv = vše, co je tvoje. S.pk = co z toho neseš. Co přibude doma, zůstane doma; co přibude venku, neseš. */
const flat = S => (S.place || 'flat') === 'flat', on = S => !K.nouze(S);
function sync(S) {
  for (const id of NEW) { const a = S.inv[id] || 0, d = a - (S.own[id] || 0); if (d > 0 && (IT[id].p || !flat(S))) S.pk[id] = (S.pk[id] || 0) + d; else if (d < 0 && !flat(S)) S.pk[id] = Math.max(0, (S.pk[id] || 0) + d); S.pk[id] = Math.min(S.pk[id] || 0, a); S.own[id] = a; }
  if (S.held && !(S.pk[S.held] > 0)) S.held = null;
}
G.sync = sync;
const has = (S, id, n) => (S.pk[id] || 0) >= (n || 1), near = (S, id, n) => (flat(S) ? S.inv[id] : S.pk[id] || 0) >= (n || 1); G.has = has;
/* přidat přímo do batohu, ubrat z batohu */
function put(S, id, n) { n = n || 1; S.inv[id] = (S.inv[id] || 0) + n; S.pk[id] = (S.pk[id] || 0) + n; S.own[id] = S.inv[id]; }
function take(S, id, n) { n = n || 1; S.inv[id] = Math.max(0, S.inv[id] - n); if (flat(S)) S.pk[id] = Math.min(S.pk[id] || 0, S.inv[id]); else S.pk[id] = Math.max(0, (S.pk[id] || 0) - n); S.own[id] = S.inv[id]; if (S.held === id && !S.pk[id]) S.held = null; }
G.put = put; G.take = take;
G.weight = S => NEW.reduce((a, id) => a + (S.pk[id] || 0) * IT[id].w, 0);
const room = (S, id) => G.weight(S) + IT[id].w <= More().cap(S); G.room = room;
G.moveIn = (S, id) => { if (S.inv[id] - (S.pk[id] || 0) < 1) return; if (!room(S, id)) return K.say(S, 'Tohle už neuneseš. Nejdřív něco odlož.', 'no'); S.pk[id] = (S.pk[id] || 0) + 1; K.sfx(S, 'take'); };
G.moveOut = (S, id) => { if (!has(S, id)) return; S.pk[id]--; if (S.held === id && !S.pk[id]) S.held = null; K.sfx(S, 'take'); };
G.hold = (S, id) => { if (id && !has(S, id)) { if (flat(S) && S.inv[id] > 0) { G.moveIn(S, id); if (!has(S, id)) return; } else return; } S.held = S.held === id ? null : id; K.sfx(S, 'take'); };
/* zvednout věc ze země: vezme se rovnou do ruky, když je volná */
G.pick = (S, d) => {
  const id = d.id, i = S.drops.indexOf(d); if (i < 0) return false; if (!room(S, id)) { K.say(S, 'Tohle už neuneseš. Nejdřív něco odlož.', 'no'); return false; }
  S.drops.splice(i, 1); put(S, id); if (!S.held) S.held = id; K.sfx(S, 'take');
  if (id === 'brick' && !S.flags.tipBrick) { S.flags.tipBrick = 1; K.say(S, 'Čtyři kila. Ze šesti cihel by na chodníku před domem byla kamna.'); K.note(S, 'Z cihel a roštu z trouby by šla postavit kamna. Jen venku.'); }
  if (id === 'gnome' && !S.flags.tipGnome) { S.flags.tipGnome = 1; K.say(S, 'Sádrový trpaslík. Tři kila radosti. Někdo ho určitě bude chtít.'); }
  if (id === 'potato' && !S.flags.tipPot) { S.flags.tipPot = 1; K.say(S, 'Brambory. Syrové je nesníš, ale na ohni to bude jiná.', 'no'); }
  return true;
};
G.drop = (S, id, x, y, z, r) => { if (!has(S, id)) return null; S.pk[id]--; S.inv[id]--; S.own[id] = S.inv[id]; if (!S.pk[id] && S.held === id) S.held = null; if (id === 'torch') S.torchOn = false; return lay(S, id, x, y, z, r); };
/* použít věc v ruce mimo boj */
G.useHeld = S => {
  const id = S.held, q = IT[id], P = S.P; if (!q) return false; { const r = More().useHeld(S); if (r) return r; }
  if (q.eat) { take(S, id); const [f, w, v, m] = q.eat; P.food = clamp(P.food + f, 0, 100); P.warm = clamp(P.warm + w, 0, 100); P.water = clamp(P.water + v, 0, 100); P.mind = clamp(P.mind + m, 0, 100); K.sfx(S, 'eat'); K.say(S, id === 'meal' ? 'Pořád teplé. Jídlo z vlastních kamen chutná jinak.' : 'Najedl(a) ses.'); return 'eat'; }
  if (q.raw) { K.say(S, 'Syrové ne. Nejdřív to musí na oheň a úplně propéct.', 'no'); return 'look'; }
  if (id === 'harmonica') { if (S.t - (S.flags.harm || -99) > 60) { S.flags.harm = S.t; P.mind = clamp(P.mind + 6, 0, 100); S.fear -= 1; if (!S.u.harm) K.use(S, 'harm', 0); K.gain(S, 'harm', 1); } K.sfx(S, 'harmonica'); return 'play'; }
  if (id === 'aid') { if (P.health > 92) { K.say(S, 'Nic tě nebolí. Nech ji na horší chvíli.', 'no'); return 'look'; } take(S, 'aid'); P.health = clamp(P.health + 25, 0, 100); K.sfx(S, 'take'); K.say(S, 'Vyčistit, obvázat, zalepit. Hned je to lepší.'); return 'play'; }
  if (id === 'thermos' && S.tea > 0) { S.tea--; P.warm = clamp(P.warm + 16, 0, 100); P.water = clamp(P.water + 8, 0, 100); K.sfx(S, 'drink'); K.say(S, 'Horký čaj z termosky. Zbývá hrnků: ' + S.tea + '.'); return 'eat'; }
  if (id === 'radio') { if (root.Radio) root.Radio.zap(S, 'radio'); else { K.use(S, 'radio', 1); K.heardNews(S); K.say(S, K.news(S), 'radio'); } return 'play'; }
  if (id === 'gasmask') { K.say(S, 'Hadice, gumová vůně a svět za dvěma sklíčky. Proti oxidu uhelnatému nepomůže.'); return 'look'; }
  if (id === 'clock') { K.sfx(S, 'ring'); K.say(S, 'Budík natažený. Je ' + K.timeStr(S) + ' a jede bez proudu.'); return 'play'; }
  if (id === 'gnome') { K.say(S, 'Trpaslík se usmívá. Jako jediný na sídlišti nemá starosti.'); return 'look'; }
  return false;
};

/* ---------- kolemjdoucí ---------- */
const DEALS = [
  { id: 'gnome', w: [['gnome', 1]], g: [['sling', 1], ['stone', 5]], x: '„To je on! Stejný trpaslík, jakého měla babička na zahradě. Dám za něj prak a kapsu kamínků.“' },
  { id: 'vhs', w: [['vhs', 1]], g: [['potato', 3]], x: '„Videorekordér mi teď nejede, ale až to nahodí, chci mít na co koukat. Mám sklep plný brambor.“' },
  { id: 'dog', w: [['porcdog', 1]], g: [['axe', 1]], x: '„Žena chce porcelánového psa. Neptejte se. Sekera mi doma jen překáží, topíme plynem. Teda netopíme.“' },
  { id: 'antler', w: [['antler', 1]], g: [['spray', 1], ['cigs', 1]], x: '„Paroží nad postel. Slíbil jsem ho tchánovi k šedesátinám a výpadek mě nezastaví.“' },
  { id: 'hub', w: [['hubcap', 1]], g: [['sausage', 2]], x: '„Fabii mi chybí jedna poklice. Bez ní do města nejedu. S ní vlastně taky ne, ale bude klid. Dám klobásy.“' },
  { id: 'clock', w: [['clock', 1]], g: [['airgun', 1], ['pellet', 15]], x: '„Moje budíky jsou všechny do zásuvky. Dejte mi jeden natahovací a máte vzduchovku po dědovi.“' },
  { id: 'cat', w: [['catfood', 1]], g: [['carp', 1]], x: '„Můj kocour odmítá kapra. Vyměním celého kapra za kapsičky. Ano, vážně. On si diktuje.“' },
  { id: 'mask', w: [['gasmask', 1]], g: [['coffee', 1], ['candles', 2]], x: '„Sbírám masky. Mám jich jedenáct a chci dvanáct. Káva je ještě z obchodu, voní.“' },
  { id: 'cigs', w: [['cigs', 1]], g: [['porcdog', 1]], x: '„Přestal jsem kouřit v úterý odpoledne. V úterý večer to zhaslo. Dám cokoli. Třeba tohohle psa.“' },
  { id: 'coffee', w: [['coffee', 1]], g: [['clock', 1], ['harmonica', 1]], x: '„Tři dny bez kávy. Včera jsem pozdravil lampu. Dám budík i harmoniku, jen mi dejte kávu.“' },
  { id: 'candle', w: [['candles', 2]], g: [['antler', 1]], x: '„Svítím si displejem kalkulačky. Dvě svíčky a paroží je vaše. Visí mi nad ním výčitky.“' },
  { id: 'bread', w: [['bread', 1]], g: [['gasmask', 1]], x: '„Rohlíky došly. V komoře mám jen výbavu po civilní obraně. Maska za bochník, to je kurz dne.“' },
  { id: 'cans', w: [['cans', 2]], g: [['chess', 1], ['coffee', 1]], x: '„Šachy, ručně vyřezané. Chybí jeden pěšec, hrajeme s knoflíkem. Dám je za dvě konzervy a přidám kávu.“' },
  { id: 'match', w: [['matches', 1]], g: [['vhs', 1], ['catfood', 1]], x: '„Mám sporák na dřevo a ani jednu sirku. Směju se tomu od rána. Nabízím kazetu a kapsičky pro kočku.“' },
  { id: 'wood', w: [['plank', 3]], g: [['flour', 1], ['potato', 2]], x: '„Na chalupě mám kubík dřeva. Tady nic. Tři suchá prkna a máte mouku i brambory.“' },
  { id: 'rum', w: [['rum', 1]], g: [['axe', 1], ['sausage', 1]], x: '„Rum! Na bolavý zub, samozřejmě. Sekera, klobása a moje věčná úcta.“' },
  { id: 'news', w: [['news', 1]], g: [['hubcap', 1], ['stone', 3]], x: '„Staré noviny! Konečně zprávy, které nejsou horší než ty dnešní. Mám poklici a pár hezkých kamínků.“' },
  { id: 'bird', w: [['pigeon', 1]], g: [['spray', 1]], x: '„Holub? Na polévku. Babička je vařila celou válku. Dám za něj pepřový sprej.“' }
];
G.DEALS = DEALS;
const CHAT = [
  [0, '„Hezký večer. Prý má v noci pořádně foukat.“'], [0, '„Zase jede ten výtah jak po schodech, co?“'],
  [1, '„Taky nic? U nás ve vedlejším bloku zhaslo všechno najednou.“'], [1, '„Jdu domů pěšky přes půl města. Tramvaje stojí tam, kde je to chytlo.“'], [1, '„Napusťte si vodu, dokud teče. Bydlím v sedmém a už jen kape.“'],
  [2, '„Cisterna jezdívá ráno. Vemte si láhve, kbelík se po schodech vylije.“'], [2, '„Palety u večerky? Berte jen ty s vypáleným HT. Ty s MB jsou plynované jedem.“'], [2, '„V kontejnerech lidi vyhazují poklady. Včera jsem tam našel funkční šachy.“'], [2, '„V noci sem radši nechoďte. Nebo aspoň nenoste všechno, co máte.“'],
  [3, '„U nás v bloku taky vaříme venku. Komu se začne točit hlava, ten jde hned na vzduch.“'], [3, '„Sousedka hlídá děti celému patru. Já nosím vodu. Funguje to.“'], [3, '„Kdo má co vyměnit, ten nehladoví. Já vyměnil fén za slaninu.“'], [3, '„Naše Octavia nastartovala na první dobrou. Jen není kam jet.“']
];
const RUMOR = ['„Slyšel jste to? Voda z cisterny je prý otrávená. Řekněte to všem!“', '„Prý to nenahodí do jara. Bratranec zná někoho z elektrárny.“', '„Hasiči prý zabavují lidem zásoby. Schovejte si jídlo!“'];
const phase = S => S.t < 0 || S.back ? 0 : S.t < 400 ? 1 : S.t < 2900 ? 2 : 3;
/* nový člověk: k = povaha, x = co říká nebo chce */
function persona(S, i) {
  const p = phase(S), r = K.rnd(S), tense = S.fear > 55 ? .1 : 0; let k = 'chat';
  if (p === 0) k = r < .9 ? 'chat' : 'lost'; else if (p === 1) k = r < .5 ? 'chat' : r < .72 ? 'lost' : r < .86 ? 'need' : r < .94 ? 'rumor' : 'rude';
  else k = r < .42 - tense ? 'trade' : r < .58 - tense ? 'need' : r < .72 - tense ? 'chat' : r < .82 - tense ? 'rumor' : r < .88 - tense ? 'lost' : 'rude';
  const f = { k, id: ++S.did, st: 0 };
  if (k === 'trade') { const l = DEALS.filter(d => !S.dealt[d.id] && !S.folk.some(q => q && q.d === d.id)); if (!l.length) f.k = 'chat'; else { const own = l.filter(d => d.w.every(([a, n]) => S.inv[a] >= n)); f.d = K.pick(S, own.length && K.rnd(S) < .45 ? own : l).id; } }
  if (f.k === 'chat') f.x = K.pick(S, CHAT.map((c, j) => [c, j]).filter(([c]) => c[0] === p || p === 3 && c[0] === 2))[1]; if (k === 'rumor') f.x = K.rnd(S) * RUMOR.length | 0; if (k === 'need') f.n = K.pick(S, ['water', 'food', 'warm']);
  S.folk[i] = f; return f;
}
G.persona = persona;
const WEAP = S => S.held && IT[S.held].arm; G.weap = WEAP;
const bye = f => { f.st = 9; };
function walk(S, i) {
  const f = S.folk[i] || persona(S, i), opts = [], o = (l, fn, off) => opts.push(K.o(l, () => { if (!f.met) { f.met = 1; S.talked++; } fn(); }, off)), T = 'Kolemjdoucí'; const P = S.P;
  if (f.st === 9) return { title: '', text: '', opts: [] };
  if (S.crime >= 4 && !S.back) return { title: T, text: '„Vás tady lidi znají. Nechte mě být.“', opts: [K.o('Nechat jít', () => bye(f))] };
  if (WEAP(S) && f.k !== 'rude') { opts.push(K.o('Schovat to a omluvit se', () => { S.held = null; f.calm = 1; K.sfx(S, 'take'); })); opts.push(K.o('Nechat jít', () => { bye(f); S.trust -= 1; S.fear += 1; })); return { title: T, text: '„Hlavně klid. Dejte to pryč a můžeme mluvit.“ Dívá se na věc ve tvé ruce: ' + low(S.held) + '.', opts }; }
  if (f.k === 'chat') { o('Popovídat si', () => { P.mind = clamp(P.mind + 3, 0, 100); S.trust = clamp(S.trust + .6, 0, 100); S.fear -= .4; K.say(S, K.pick(S, ['„Tak hodně sil. A nashle.“', '„Držte se. Spolu to přežijeme.“', '„Dobře si s někým promluvit. Hezký den.“'])); bye(f); }); return { title: T, text: CHAT[f.x][1], opts }; }
  if (f.k === 'lost') {
    const t = K.tankerHere(S) ? 'K cisterně na parkovišti' : K.contactHere(S) ? 'K hasičům před vchodem' : 'Do večerky přes ulici';
    o(t, () => { P.mind = clamp(P.mind + 3, 0, 100); S.trust = clamp(S.trust + 1, 0, 100); S.helpd++; K.say(S, '„Děkuju! Vy jste první, kdo se zastavil.“'); bye(f); }); o('Říct, že nevíš', () => { bye(f); }); return { title: T, text: '„Prosím vás, nejsem odsud. Kde se tu dá sehnat voda?“', opts };
  }
  if (f.k === 'need') {
    const give = (fn) => () => { fn(); P.mind = clamp(P.mind + 6, 0, 100); S.trust = clamp(S.trust + 2.5, 0, 100); S.fear -= 1; S.helpd++; S.given++; K.sfx(S, 'take'); if (S.helpd >= 3) K.deed(S, 'street', 'Třem cizím lidem na ulici jsi pomohl(a), i když nemuseli vědět tvoje jméno.', 8); K.say(S, K.pick(S, ['„To vám nezapomenu.“', '„Nečekal jsem, že někdo zastaví. Díky.“', '„Až to nahodí, zvu vás na pivo.“'])); bye(f); };
    if (f.n === 'water') o('Dát půl litru vody', give(() => { S.w.bottles -= .5; }), !(S.carry.bottles && S.w.bottles >= .5)); else if (f.n === 'food') { const q = ['meal', 'bread', 'sausage', 'cans', 'jars'].filter(id => has(S, id)); if (!q.length) o('Dát něco k jídlu', () => {}, true); q.slice(0, 3).forEach(id => o('Dát: ' + low(id), give(() => take(S, id)))); } else { const q = ['blankets', 'towels', 'news'].filter(id => has(S, id)); if (!q.length) o('Dát něco na zahřátí', () => {}, true); q.forEach(id => o('Dát: ' + low(id), give(() => take(S, id)))); }
    if (K.contactHere(S)) o('Poslat k hasičům', () => { S.trust = clamp(S.trust + 1, 0, 100); S.helpd++; K.say(S, '„Tam dávají čaj? To jsem netušil. Děkuju.“'); bye(f); }); o('Omluvit se, že nic nemáš', () => { P.mind -= 2; bye(f); });
    return { title: T, text: f.n === 'water' ? '„Nemáte trochu vody? Cisternu jsem nestihl a doma mám dvě děti.“' : f.n === 'food' ? '„Promiňte, že otravuju. Nejedl jsem od včerejška. Nezbylo by vám něco?“' : '„Topení nejde a já mám jen tuhle bundu. Nemáte něco teplého?“', opts };
  }
  if (f.k === 'rumor') {
    o('Zeptat se, odkud to ví', () => { S.fear -= 1.5; S.trust = clamp(S.trust + 1, 0, 100); if (!S.flags.rum0) { S.flags.rum0 = 1; S.safe.push('Fámu z ulice sis nejdřív ověřil(a).'); } K.say(S, '„No, říkal to kamarád kamaráda.“ Chvíli mlčí. „Asi je to blbost, že jo.“'); bye(f); });
    o('Poslat to dál', () => { S.fear += 7; S.trust -= 3; K.risk(S, 'rumor', 'Šířil(a) jsi neověřenou fámu.', 2); K.say(S, 'Do večera to ví celé sídliště. A lidé se začínají bát.'); bye(f); }); return { title: T, text: RUMOR[f.x], opts };
  }
  if (f.k === 'rude') {
    const l = ['„Na co čumíš?“', '„Uhni. Mám toho dneska dost.“', '„Vy tady máte plný baťoh a já nic, co?“']; f.x = f.x || 0;
    o('V klidu se omluvit a ustoupit', () => { P.mind -= 1; S.calmed = (S.calmed || 0) + 1; if (S.calmed === 1) S.safe.push('Hádku na ulici jsi uklidnil(a) dřív, než začala.'); K.say(S, '„Jo. Promiň. Tři dny jsem nespal.“'); bye(f); }); o('Zeptat se, co se mu stalo', () => { P.mind = clamp(P.mind + 2, 0, 100); S.trust = clamp(S.trust + 1.5, 0, 100); S.calmed = (S.calmed || 0) + 1; K.say(S, '„Vykradli mi sklep. Omlouvám se, vy za to nemůžete.“'); bye(f); });
    o('Vrátit mu to', () => { S.fear += 2; K.risk(S, 'fight', 'Nechal(a) ses na ulici vtáhnout do rvačky.', 3); start(S, 'rude', i); }); return { title: 'Naštvaný člověk', text: l[f.id % 3], opts };
  }
  /* výměna */
  const d = DEALS.find(q => q.id === f.d), ok = d.w.every(([a, n]) => has(S, a, n)), worth = d.g.reduce((a, [id, n]) => a + IT[id].v * Math.min(n, 5), 0), h = S.held;
  const swap = w => { w.forEach(([a, n]) => take(S, a, n)); d.g.forEach(([a, n]) => put(S, a, n)); S.dealt[d.id] = 1; S.sold++; S.trust = clamp(S.trust + 1, 0, 100); P.mind = clamp(P.mind + 4, 0, 100); if (!S.u.swap) K.use(S, 'swap', 0); K.gain(S, 'swap', 1); K.sfx(S, 'coin'); K.note(S, 'Výměna na ulici. Máš: ' + list(d.g) + '.'); K.say(S, K.pick(S, ['„Platí! Dneska lepší obchod neudělám.“', '„Ruku na to. A ani slovo mojí ženě.“', '„Kdybyste sehnal další, jsem tu každý den.“'])); bye(f); };
  o('Dát: ' + list(d.w), () => swap(d.w), !ok || G.weight(S) > More().cap(S));
  if (h && !d.w.some(q => q[0] === h) && !IT[h].arm) o('Nabídnout, co máš v ruce: ' + low(h), () => { if (IT[h].v >= Math.min(worth, 9) * (S.perk.trade ? .4 : .7)) swap([[h, 1]]); else K.say(S, K.pick(S, ['„Tohle? To mám doma třikrát.“', '„Hezké, ale já chci to svoje.“', '„Za to vám dám leda úsměv.“'])); });
  o('Zeptat se, kde se to dá sehnat', () => K.say(S, HINT[d.w[0][0]] || '„To kdybych věděl, neptám se vás.“')); o('Nechat si to projít hlavou', () => { bye(f); });
  return { title: 'Člověk s taškou', text: d.x + '\nChce: ' + list(d.w) + '. Nabízí: ' + list(d.g) + '.', opts };
}
const HINT = G.HINT = { gnome: '„Jeden stával v křoví u vašeho domu.“', vhs: '„Zkuste kontejnery. Tam kazety končí.“', porcdog: '„Jeden chlap ho nabízí za cigarety.“', antler: '„Někdo ho prý mění za svíčky.“', hubcap: '„Válela se nějaká na kraji parkoviště.“', clock: '„Budík? Ten dá někdo za kávu.“', catfood: '„V kontejneru, nebo od někoho, kdo potřebuje sirky.“', gasmask: '„Jedna paní je mění za chleba.“', cigs: '„Kdo má paroží, ten kouří. Neptejte se proč.“', coffee: '„Chodí tu sběratel masek. Ten kávu má.“', candles: '„Tuan je prodává. Teda dokud byly.“', bread: '„Ráno u Tuana. Kdo dřív přijde.“', cans: '„Tuan. Šedesát korun a fronta.“', matches: '„Šuplík v předsíni. Tam má sirky každý.“', plank: '„Z palet za večerkou. Sekerou to jde samo.“', rum: '„Prohledejte si doma kuchyň. Každý má někde rum.“', news: '„Schránky! Nebo sběr.“', pigeon: '„Sedají na trávníku před domem. Ale rychle, jsou chytří.“' };

/* ---------- násilí na ulici ----------
   S.mug: k = kdo, st = come / talk / fight / flee / down / gone, hp */
function start(S, k, i) { S.mug = { k, st: k === 'rude' ? 'fight' : 'come', hp: 100, i: i === undefined ? -1 : i, hits: 0, t: 0 }; S.fights += k === 'rude' ? 1 : 0; K.sfx(S, 'danger'); }
G.start = start;
const WHO = { hood: 'Muž v kapuci', drunk: 'Opilý chlap', dad: 'Zoufalý chlap', rude: 'Naštvaný člověk', mad: 'Napadený člověk' };
G.WHO = WHO;
const foodOf = S => ['meal', 'bread', 'sausage', 'cans', 'jars', 'potato'].find(id => has(S, id));
const treasure = S => NEW.filter(id => has(S, id) && !['torch', 'matches', 'stone', 'pellet', 'stick', 'brick'].includes(id)).sort((a, b) => IT[b].v - IT[a].v)[0];
function calm(S, tx) { const m = S.mug; m.st = 'gone'; S.agT = K.between(S, 150, 330); More().calmed(S); S.calmed = (S.calmed || 0) + 1; if (S.calmed === 1) S.safe.push('Hádku na ulici jsi uklidnil(a) dřív, než začala.'); S.P.mind = clamp(S.P.mind + 3, 0, 100); K.say(S, tx); }
function wrath(S, tx) { S.mug.st = 'fight'; S.fights++; K.say(S, tx, 'bad'); K.sfx(S, 'danger'); }
function mugMenu(S) {
  const m = S.mug, opts = [], o = (l, fn, off) => opts.push(K.o(l, fn, off)); if (!m) return { title: '', text: '', opts };
  if (m.st === 'down') {
    o('Ošetřit ho lékárničkou', () => { take(S, 'aid'); m.st = 'gone'; S.crime = Math.max(0, S.crime - 2); K.use(S, 'aid1', 1); K.deed(S, 'aid1', 'Ošetřil(a) jsi člověka, se kterým ses porval(a).', 6); K.say(S, '„Proč to děláte?“ zeptá se. Neodpovíš. Oba jste unavení.'); }, !has(S, 'aid'));
    o('Dojít pro hasiče', () => { m.st = 'gone'; K.spend(S, 10, { place: 'outside' }); S.trust = clamp(S.trust + 1, 0, 100); K.say(S, 'Hasička ho prohlédne: „Otřes a modřiny. Tohle nestojí za konzervu, nikomu.“'); }, !K.contactHere(S)); o('Odejít', () => { m.st = 'gone'; S.crime++; S.P.mind -= 8; S.fear += 2; K.say(S, 'Odcházíš a neohlédneš se. V hlavě to zůstane.'); });
    return { title: WHO[m.k], text: 'Sedí ve sněhu, drží se za hlavu a už nechce nic. Zlost je pryč, zbyla jen zima.', opts };
  }
  if (m.st !== 'talk') return { title: '', text: '', opts };
  const f = foodOf(S), t = treasure(S), P = S.P, arm = NEW.filter(id => IT[id].deter && has(S, id) && (id === S.held || IT[id].arm)).sort((a, b) => (S.held === b) - (S.held === a) || IT[b].deter - IT[a].deter)[0];
  o('Mluvit klidně a držet odstup', () => { const p = .34 + S.trust / 260 + P.mind / 420 + (m.k === 'dad' ? .32 : m.k === 'drunk' ? .1 : 0) - (WEAP(S) ? .25 : 0) + (S.perk.calm ? .2 : 0) - m.t * .12; m.t++; if (K.rnd(S) < p) calm(S, m.k === 'dad' ? '„Já… já nevím, co to dělám. Promiňte. Mám doma tři hladové.“' : m.k === 'drunk' ? '„Ty jsi vlastně dobrej člověk.“ Obejme lampu a odejde.' : 'Kapuce se ohlédne po oknech. „Zapomeň na to.“ Odchází.'); else if (m.t > 1) wrath(S, '„Dost keců!“'); else K.say(S, '„Nezdržuj a otevři ten baťoh.“', 'bad'); });
  o('Dát mu něco k jídlu', () => { take(S, f); if (m.k === 'dad') { S.helpd++; K.deed(S, 'dad', 'Zoufalému tátovi, který tě přepadl, jsi dal(a) jídlo.', 8); } calm(S, m.k === 'dad' ? 'Drží to oběma rukama a brečí. „Děkuju. Už nikdy, slibuju.“' : 'Popadne jídlo a zmizí za rohem.'); }, !f);
  if (t && t !== f) o('Dát mu věc z batohu: ' + low(t), () => { take(S, t); calm(S, 'Vezme si to a couvá. „Nikomu ani slovo.“ Věc je pryč, ty jsi celý(á).'); });
  o('Zakřičet na sousedy', () => { K.sfx(S, 'shout'); if (K.rnd(S) < S.trust / 85 + K.daylight(S) * .15 + .1) { S.flags.shout = 1; calm(S, S.trust > 45 ? 'V oknech se rozsvítí baterky. „My tě vidíme!“ volá Kučera. Muž utíká.' : 'Někde bouchlo okno a štěkl pes. To stačilo.'); } else { m.t++; K.say(S, 'Okna zůstala tmavá. Nikdo nevyšel.', 'ud'); if (m.t > 1) wrath(S, '„Nikdo ti nepomůže!“'); } });
  if (has(S, 'spray')) o('Stříknout pepřový sprej', () => spray(S)); if (arm && arm !== 'spray') o('Ukázat zbraň: ' + low(arm), () => { S.held = arm; K.risk(S, 'arm', 'Tasil(a) jsi zbraň na člověka.', 3); S.fear += 2; if (K.rnd(S) < IT[arm].deter - (m.k === 'drunk' ? .25 : 0)) { m.st = 'flee'; S.agT = K.between(S, 180, 360); S.P.mind -= 3; K.say(S, 'Zvedne ruce a couvá. „Klid, klid!“ Uteče. Třesou se ti ruce.'); } else wrath(S, '„Myslíš, že se bojím?“ A jde blíž.'); });
  return { title: WHO[m.k], text: (m.k === 'dad' ? '„Dej mi jídlo. Prosím. Já to po dobrém umím, ale už nemůžu.“ Třesou se mu ruce.' : m.k === 'drunk' ? '„Ty! Ty máš určitě flašku. Všichni mají flašku, jen já ne!“' : '„Batoh na zem. A pomalu.“') + ' Můžeš taky prostě utéct. S lehkým batohem ti to půjde líp.', opts };
}
function spray(S) { const m = S.mug; if (!has(S, 'spray')) return false; take(S, 'spray'); K.sfx(S, 'spray'); K.use(S, 'spray', 1); if (m && ['come', 'talk', 'fight'].includes(m.st)) { m.st = 'flee'; m.blind = 1; S.agT = K.between(S, 180, 360); K.say(S, 'Oranžový obláček. Muž si mne oči a potácí se pryč. Couváš proti větru.'); } return true; }
G.spray = spray;
/* rána hráče: who = 'mug' nebo pořadí kolemjdoucího */
G.strike = (S, who, id, thrown) => {
  const q = IT[id] || { dmg: 15 }, dmg = (q.dmg || 8) * (thrown ? .8 : 1) * (.6 + S.P.energy / 250);
  if (who !== 'mug') { S.crime += 2; S.trust = clamp(S.trust - 7, 0, 100); S.fear += 6; S.P.mind -= 8; K.risk(S, 'attack', 'Napadl(a) jsi člověka, který ti nic neudělal.', 7); if (!S.flags.badAtt) { S.flags.badAtt = 1; S.bad.push('Napadl(a) jsi kolemjdoucího. Celé sídliště o tom vědělo do hodiny.'); K.note(S, 'Napadl(a) jsi člověka na ulici.'); } start(S, 'mad', who); S.mug.hp -= dmg; S.mug.st = S.mug.hp <= 20 ? 'down' : K.rnd(S) < .55 ? 'flee' : 'fight'; K.sfx(S, 'hit'); K.say(S, S.mug.st === 'fight' ? '„Zbláznil(a) ses?“ A brání se.' : 'Lidé kolem křičí.', 'bad'); return; }
  const m = S.mug; if (!m || !['come', 'talk', 'fight'].includes(m.st)) return; if (m.st !== 'fight') { m.st = 'fight'; S.fights++; }
  if (id === 'spray') return void spray(S);
  if (id === 'ext') { S.extN--; if (S.extN <= 0) take(S, 'ext'); K.sfx(S, 'spray'); K.use(S, 'ext', 1); if (['come', 'talk', 'fight'].includes(m.st)) { m.st = 'flee'; m.blind = 1; S.agT = K.between(S, 180, 360); K.say(S, 'Bílý oblak prášku zahalí celou ulici. Muž kašle a couvá. Nikomu se nic nestalo.'); } return; }
  m.hp -= dmg; m.stun = .7; K.sfx(S, 'hit'); K.risk(S, 'fight', 'Nechal(a) ses na ulici vtáhnout do rvačky.', 3);
  if (q.blade && !S.flags.blade) { S.flags.blade = 1; K.risk(S, 'blade', 'Použil(a) jsi ostrou zbraň proti člověku.', 7); S.crime += 2; S.trust = clamp(S.trust - 8, 0, 100); S.P.mind -= 12; S.bad.push('Ve rvačce padla rána ostrou zbraní. Policie to po týdnu vyšetřovala.'); }
  if (m.hp <= 0) { m.st = 'down'; S.P.mind -= 6; S.agT = K.between(S, 220, 420); K.say(S, 'Sesune se do sněhu a drží se za hlavu. Je po všem.'); } else if (m.hp < 38 && K.rnd(S) < .7) { m.st = 'flee'; S.agT = K.between(S, 180, 380); K.say(S, 'Má dost. Utíká a kulhá.'); }
};
/* rána od něj; vrací true, když ti něco sebral a utíká */
G.hurt = S => { const m = S.mug; if (S.held === 'shield' && K.rnd(S) < .75) { K.sfx(S, 'bang'); m.stun = .9; m.blk = (m.blk || 0) + 1; if (m.blk === 3) { m.st = 'flee'; S.agT = K.between(S, 180, 360); K.say(S, 'Třetí rána do štítu. „Ty nejsi normální!“ Muž to vzdává.'); } else K.say(S, 'Rána se odrazila od štítu. Jako ve středověku.'); return false; } m.hits++; S.P.health = clamp(S.P.health - K.between(S, 5, 9), 1, 100); S.P.mind = clamp(S.P.mind - 4, 0, 100); K.sfx(S, 'hit'); if (m.k !== 'mad' && m.hits >= 3) { const t = treasure(S); m.st = 'flee'; S.agT = K.between(S, 180, 360); if (t) { take(S, t); K.note(S, 'Na ulici tě okradli. Zmizelo: ' + low(t) + '.'); K.say(S, 'Vytrhl ti z batohu věc a utíká: ' + low(t) + '.', 'bad'); S.stolen = (S.stolen || 0) + 1; return true; } K.say(S, 'Prohledal prázdný batoh, nadává a odchází.', 'bad'); } else if (m.k === 'mad' && m.hits >= 3) { m.st = 'flee'; } else K.say(S, 'Rána! Braň se, nebo utíkej.', 'bad'); return false; };
G.lost = S => { const m = S.mug; if (m) { m.st = 'gone'; S.agT = K.between(S, 150, 300); if (!S.flags.ran) { S.flags.ran = 1; S.safe.push('Před agresivním člověkem jsi radši utekl(a).'); } K.say(S, 'Setřásl(a) jsi ho. Srdce ti buší až v krku.'); } };
G.arrive = S => { if (S.mug && S.mug.st === 'come') { S.mug.st = 'talk'; } };

/* ---------- lov ---------- */
G.kill = (S, kind, x, z) => { lay(S, kind, x, .03, z, K.rnd(S) * 6); if (!S.u.hunt) K.use(S, 'hunt', 0); K.gain(S, 'hunt', 1); K.sfx(S, 'hit'); if (!S.flags.hunted) { S.flags.hunted = 1; S.P.mind -= 5; K.note(S, 'Ulovil(a) jsi první zvíře. Bude z něj jedno jídlo.'); K.risk(S, 'poach', 'Lovil(a) jsi mezi domy bez povolení.', 1.5); K.say(S, kind === 'hare' ? 'Zajíc. Sáhneš na něj jen v rukavicích a masa bude na dva dny.' : 'Holub. Masa je na dvě sousta a cítíš se divně.'); } else K.say(S, kind === 'hare' ? 'Zajíc leží ve sněhu.' : 'Holub leží ve sněhu.'); };
G.ammo = (S, id) => { const a = IT[id].gun; return a ? S.pk[a] || 0 : 0; };
G.shot = (S, id) => { const a = IT[id].gun; if (!has(S, a)) { K.say(S, a === 'stone' ? 'Došly kamínky. Leží u laviček a pod stromy.' : 'Došly diabolky.', 'no'); return false; } take(S, a); if (id === 'airgun') { S.shots = (S.shots || 0) + 1; S.fear += .6; if (S.shots === 1) K.say(S, 'Prásknutí se odrazí od domů. V oknech se pohnuly záclony.'); } return true; };

/* ---------- rabování a hledání ---------- */
const BIN = G.BIN = [['vhs', 1], ['news', 1], ['cans', 1], ['hubcap', 1], ['catfood', 1], ['chess', 1], ['stone', 3], ['bags', 1], ['potato', 1], ['antler', 1]];
function bin(S, id) {
  const d = K.day(S), done = S.binT[id] === d, opts = [K.o('Prohrabat', () => { S.binT[id] = d; S.st.bin = S.st.bin || 0; let q = BIN[(S.st.bin++) % BIN.length]; K.spend(S, 6, { place: 'outside' }); S.P.hyg = clamp(S.P.hyg - 12, 0, 100); if (!room(S, q[0])) return K.say(S, 'Něco by tu bylo, ale už to neuneseš.', 'no'); put(S, q[0], q[1]); if (!S.u.bin) K.use(S, 'bin', 0); K.gain(S, 'bin', 1); if (S.perk.eyes) { const q2 = BIN[(S.st.bin++) % BIN.length]; if (room(S, q2[0])) { put(S, q2[0], q2[1]); q = [q, q2]; } } K.sfx(S, 'take'); K.say(S, 'Našel(a) jsi: ' + list(Array.isArray(q[0]) ? q : [q]) + '. Pak si umyj ruce.'); }, done)];
  return { title: 'Popelnice', text: done ? 'Dnes už tu nic užitečného není.' : S.t < 0 || S.back ? 'Obyčejná popelnice.' : 'Od úterka ji nikdo nevyvezl. Co jeden vyhodí, druhý vymění.', opts: S.t < 0 ? [] : opts };
}
const PCAR = ['Octavia', 'Fabia', 'Octavia', 'Octavia']; const CLOOT = [['blankets', 1], ['sausage', 1], ['cans', 1], ['cigs', 1], ['batteries', 1], ['aid', 1], ['coffee', 1], ['rum', 1]];
function pcar(S, i) {
  const c = S.cars[i] || (S.cars[i] = { l: K.rnd(S) * CLOOT.length | 0, cap: 1, st: 0 }), opts = [], o = (l, fn, off) => opts.push(K.o(l, fn, off)), loot = CLOOT[c.l], dark = K.daylight(S) < .3, tool = S.held && (IT[S.held].dmg || 0) >= 26, T = 'Zaparkovaná ' + PCAR[G.carKind(i)];
  if (S.t < 0 || S.back) return { title: T, text: 'Něčí auto. Zamčené.', opts };
  if (c.st) return { title: T, text: c.st === 2 ? 'Okénko je rozbité a dovnitř sněží. Uvnitř už nic není.' : 'Na okénku je tvůj vzkaz.', opts };
  o('Nechat za stěračem vzkaz, že na zadním sedadle něco leží', () => { c.st = 1; S.trust = clamp(S.trust + 1.5, 0, 100); if (!S.flags.carNote) { S.flags.carNote = 1; S.safe.push('Cizí auto jsi nechal(a) být a majitele jsi varoval(a).'); } K.sfx(S, 'take'); K.say(S, 'Obyčejný lístek. Za hodinu si majitel věci odnesl domů.'); });
  o(tool ? 'Rozbít okénko a vzít to' : 'Rozbít okénko (potřebuješ něco těžkého do ruky)', () => { c.st = 2; S.crime += 2; S.trust = clamp(S.trust - 5, 0, 100); S.fear += 4; S.P.mind -= 6; K.risk(S, 'loot', 'Vykradl(a) jsi cizí auto nebo obchod.', 5); put(S, loot[0], loot[1]); K.use(S, 'loot', 1); K.sfx(S, 'glass'); K.sfx(S, 'alarm'); if (S.crime < 3) S.bad.push('Vykradl(a) jsi cizí auto. Patřilo člověku z vedlejšího vchodu.'); K.say(S, 'Alarm řve přes celé parkoviště. Máš: ' + low(loot[0]) + '. V oknech se objevily obličeje.', 'bad'); }, !tool);
  return { title: T, text: 'Na zadním sedadle leží: ' + low(loot[0]) + '. ' + (dark ? 'Široko daleko nikdo.' : 'Z oken je sem vidět.'), opts };
}
G.carKind = i => [0, 1, 2, 1, 0, 1, 1, 2, 0, 1, 2][i % 11] /* stejné pořadí jako FLEET v cars.js */;
function shop(S, m) {
  if (K.shopOpen(S) || S.back || S.t < 0) { if (S.flags.burgle && K.shopOpen(S) && !S.back && !S.flags.paid) { m.text = '„Vím, kdo mi vypáčil dveře. Lidi viděli.“ Tuan mluví potichu. „Bez placení nic.“'; m.opts = [K.o('Zaplatit 500 Kč a omluvit se', () => { S.inv.cash -= 500; S.flags.paid = 1; S.crime = Math.max(0, S.crime - 3); K.rel(S, 'tuan', 20); S.trust = clamp(S.trust + 4, 0, 100); K.say(S, 'Tuan peníze přepočítá a kývne. „Dobře. Chyba. Teď je to spravené.“'); }, S.inv.cash < 500)]; } return m; }
  if (S.shopRow === 'mob') return m; const tool = S.held && ['axe', 'axe2', 'crowbar', 'sledge', 'hammer', 'stickh', 'brick'].includes(S.held);
  if (!S.flags.burgle && S.t > 170) {
    if (!S.flags.tuanNote) m.opts.push(K.o('Zkontrolovat zámek a nechat Tuanovi vzkaz', () => { S.flags.tuanNote = 1; K.rel(S, 'tuan', 12); S.trust = clamp(S.trust + 2, 0, 100); K.sfx(S, 'take'); K.say(S, 'Zámek drží. Na papír připíšeš: „V noci jsem to tu obešel(a), vše v pořádku. Šesté patro.“'); }));
    m.opts.push(K.o(tool ? 'Vypáčit dveře a vzít si, co uneseš' : 'Vypáčit dveře (chce to sekeru, hokejku nebo cihlu)', () => { S.flags.burgle = 1; S.crime += 4; K.rel(S, 'tuan', -55); S.trust = clamp(S.trust - 14, 0, 100); S.fear += 9; S.P.mind -= 12; K.risk(S, 'loot', 'Vykradl(a) jsi cizí auto nebo obchod.', 6); S.shop.cans = Math.max(0, S.shop.cans - 6); S.shop.water = Math.max(0, S.shop.water - 6); let q = 0; for (const id of ['cans', 'cans', 'sausage', 'potato', 'cans', 'coffee', 'cigs', 'cans']) if (room(S, id)) { put(S, id); q++; } K.use(S, 'loot', 2); K.sfx(S, 'glass'); K.sfx(S, 'bang'); S.bad.push('V noci jsi vykradl(a) večerku. Pan Tuan ji měl plnou zásob pro celé sídliště.'); K.note(S, 'Vykradl(a) jsi večerku.'); K.say(S, 'Dveře povolí. Bereš, co je po ruce, celkem věcí: ' + q + '. Na pultu leží sešit s dluhy sousedů. Nikomu nic nevymáhal.', 'bad'); }, !tool));
  }
  return m;
}

/* ---------- palety a kamna ---------- */
const STAMP = { HT: 'Na boku je vypálené HT. Dřevo ošetřené jen teplem, dá se jím topit.', MB: 'Na boku je vypálené MB, tedy metylbromid. Jedovatý plyn na škůdce. Takové dřevo do ohně nepatří.', blue: 'Modrá barva. Taková paleta patří půjčovně a nátěr se pálit nemá.', none: 'Žádná značka a zelenkavý nádech. Nejspíš chemicky ošetřené.' };
function pal(S, i) {
  const p = S.pals[i], opts = [], o = (l, fn, off) => opts.push(K.o(l, fn, off)); if (!p || p.st >= 2) return { title: '', text: '', opts };
  if (S.t < 0) return { title: 'Paleta', text: STAMP[p.s] + ' Patří k večerce.', opts };
  if (!S.flags.palOk) { o('Zeptat se pana Tuana', () => { S.flags.palOk = 1; K.rel(S, 'tuan', 5); K.say(S, '„Palety? Vezměte si, aspoň se nebudou válet. Jen ne tu modrou, tu musím vrátit.“'); }, !K.shopOpen(S)); }
  const wreck = (min, en) => () => { if (!S.flags.palOk) { S.flags.palOk = 2; K.rel(S, 'tuan', -8); K.say(S, 'Zeptat se by nic nestálo. Tuan to uvidí ráno.'); } if (p.s === 'blue') { K.rel(S, 'tuan', -6); S.trust -= 1; } p.st = 2; K.spend(S, min, { place: 'outside', moving: true }); S.P.energy = clamp(S.P.energy - en, 0, 100); K.sfx(S, 'chop'); const id = p.s === 'HT' ? 'plank' : 'dplank'; for (let k = 0; k < 5; k++) lay(S, id, 25.6 + (i % 3) * .9 + k * .13, .03 + k * .025, 31.15 - (k % 2) * .1, 1.5 + k * .06); if (id === 'plank') { if (!S.u.pal) K.use(S, 'pal', 0); K.gain(S, 'pal', 5); if (!S.flags.stamp) { S.flags.stamp = 1; S.safe.push('Na paletě sis přečetl(a) značku HT, než šla do ohně.'); } } K.say(S, 'Pět prken leží na zemi. Hřebíky trčí ven, pozor na ruce.'); };
  o('Rozštípat sekerou', wreck(6, 4), !has(S, 'axe') && !has(S, 'axe2')); if (has(S, 'crowbar') || has(S, 'hammer')) o('Rozebrat nářadím prkno po prkně', wreck(11, 6)); o('Rozebrat rukama a kopáním', wreck(22, 13)); o('Nechat být', () => { p.look = 1; if (p.s !== 'HT' && !S.flags.stamp) { S.flags.stamp = 1; S.safe.push('Jedovatou paletu jsi nechal(a) ležet.'); } S.out.push({ k: 'close' }); });
  return { title: 'Paleta', text: STAMP[p.s], opts };
}
/* jídlo na kamnech: n = potřeby, w = voda, m = minuty, f = [jídlo, teplo, voda, klid], q = porce */
const RC = [
  { id: 'soup', h: 'Bramborová polévka', n: { potato: 2 }, w: 1, m: 22, f: [32, 22, 12, 8], q: 4 }, { id: 'pasta', h: 'Těstoviny s konzervou', n: { pasta: 1, cans: 1 }, w: 1, m: 14, f: [38, 14, 4, 8], q: 3 }, { id: 'cake', h: 'Placky z mouky', n: { flour: 1 }, w: .5, m: 12, f: [28, 10, 0, 7], q: 4 }, { id: 'ash', h: 'Brambory v popelu', n: { potato: 1 }, w: 0, m: 26, f: [28, 14, 0, 7], q: 2 },
  { id: 'saus', h: 'Opečené klobásy', n: { sausage: 1 }, w: 0, m: 8, f: [30, 10, -2, 10], q: 1 }, { id: 'bird', h: 'Pečený holub', n: { pigeon: 1 }, w: 0, m: 28, f: [20, 10, 0, 3], q: 1 }, { id: 'stew', h: 'Zajíc na bramborách', n: { hare: 1, potato: 1 }, w: 1, m: 50, f: [44, 20, 4, 9], q: 5 }, { id: 'carp', h: 'Kapr na roštu', n: { carp: 1 }, w: 0, m: 20, f: [36, 12, 0, 9], q: 3 },
  { id: 'coffee', h: 'Turecká káva', n: { coffee: 1 }, w: .5, m: 7, f: [0, 16, 8, 14], q: 3, e: 14 }, { id: 'snow', h: 'Rozpustit a převařit sníh', n: {}, w: 0, m: 20, water: 2, q: 0 }
];
G.RC = RC;
const lit = S => S.kam.fuel > 0; G.lit = lit;
function kamna(S) {
  const k = S.kam, opts = [], o = (l, fn, off) => opts.push(K.o(l, fn, off)), T = 'Kamna před domem'; const done = k.job && k.job.left <= 0;
  if (S.t < 0) return { title: 'Dlažba před domem', text: 'Rovné místo dál od oken. Proč na to vůbec myslíš?', opts };
  if (k.br < 6) { const c = Math.min(6 - k.br, S.pk.brick || 0); o('Položit cihly (' + c + ')', () => { take(S, 'brick', c); k.br += c; K.sfx(S, 'brick'); K.say(S, k.br < 6 ? 'Cihel na místě: ' + k.br + ' z 6.' : 'Šest cihel, nahoře otvor na rošt, vpředu na přikládání.'); }, !c); return { title: 'Místo na kamna', text: 'Rovná dlažba, daleko od oken a dveří. Potřebuješ šest cihel a rošt. Cihly leží u kontejnerů, rošt máš v troubě. Cihel na místě: ' + k.br + ' z 6.', opts }; }
  if (!k.gr) { o('Položit rošt z trouby', () => { take(S, 'grate'); k.gr = 1; K.sfx(S, 'brick'); K.use(S, 'kam', 0); K.deed(S, 'kam', 'Postavil(a) jsi před domem kamna z cihel a roštu z trouby.', 8); S.safe.push('Oheň patří ven: kamna jsi postavil(a) daleko od oken.'); K.say(S, 'Kamna stojí. Teď suché dřevo a sirky.'); }, !has(S, 'grate')); return { title: 'Místo na kamna', text: 'Cihly drží. Chybí rošt. Jeden máš doma v troubě, sporák stejně nejde.', opts }; }
  const wood = [['plank', 24, 0], ['stick', 11, 0], ['dplank', 24, 1]];
  for (const [id, m, bad] of wood) if (has(S, id)) o((lit(S) ? 'Přiložit: ' : 'Zapálit: ') + low(id) + ' (' + S.pk[id] + ')', () => { const cold = !lit(S); take(S, id); k.fuel = Math.min(110, k.fuel + m); if (cold) { k.uses++; K.gain(S, 'kam', 1); } if (bad) { k.bad = 40; K.risk(S, 'badwood', 'Topil(a) jsi natřeným nebo chemicky ošetřeným dřevem.', 5); K.say(S, 'Kouř štípe v očích a smrdí po chemii. Tohle by nikdo dýchat neměl.', 'bad'); } else K.say(S, cold ? 'Chytlo to. Kouř jde nahoru, teplo do rukou.' : 'Oheň poskočil.'); K.sfx(S, 'fire'); }, !lit(S) && !S.inv.matches && !S.inv.lighter || k.fuel > 90);
  if (S.big && /^(polena|drevo|h_brik|g_uhli)$/.test(S.big.id)) o(/^(polena|drevo)$/.test(S.big.id) ? 'Přiložit náruč dřeva' : 'Přiložit: ' + root.Trh.label(S.big), () => { const cold = !lit(S); S.big = null; k.fuel = 110; k.dry = (k.dry || 0) + 1; if (cold) { k.uses++; K.gain(S, 'kam', 1); } K.sfx(S, 'fire'); K.say(S, 'Suchá polena chytila hned. Tohle vydrží hořet hodiny.'); }, !lit(S) && !S.inv.matches && !S.inv.lighter || k.fuel > 90);
  if (done) {
    const r = RC.find(q => q.id === k.job.id); if (k.job.burnt) o('Vyškrábat spálené zbytky', () => { k.job = null; K.sfx(S, 'take'); });
    else if (r.water) o('Přelít vodu do láhví', () => { S.w.bottles = Math.min(9, S.w.bottles + r.water); K.gain(S, 'kam', 1); S.carry.bottles = true; k.job = null; K.sfx(S, 'drink'); K.say(S, 'Dva litry převařené vody. Ze sněhu jí je překvapivě málo.'); });
    else {
      o('Sníst porci (' + k.job.q + ')', () => { const P = S.P; P.food = clamp(P.food + r.f[0], 0, 100); P.warm = clamp(P.warm + r.f[1], 0, 100); P.water = clamp(P.water + r.f[2], 0, 100); P.mind = clamp(P.mind + r.f[3], 0, 100); if (r.e) P.energy = clamp(P.energy + r.e, 0, 100); K.gain(S, 'kam', 1); K.sfx(S, 'eat'); K.say(S, r.id === 'coffee' ? 'Káva. Svět zase dává smysl.' : 'Horké, trochu připálené, nejlepší za celý týden.'); part(S); });
      o('Rozdat lidem kolem (' + k.job.q + ')', () => { const n = k.job.q; S.trust = clamp(S.trust + 2 + n * 1.5, 0, 100); S.fear -= n * 1.2; S.helpd++; k.meals += n; for (const h of S.houses.slice(0, n)) h.food += .5; S.P.mind = clamp(S.P.mind + 8, 0, 100); K.deed(S, 'feast', 'Uvařil(a) jsi na vlastních kamnech pro lidi z ulice.', 10); K.say(S, 'Během minuty stojí kolem hlouček s hrnky. Někdo přinesl sůl, jiný vtip.'); k.job = null; });
      if (r.id !== 'coffee') o('Zabalit do krabičky do batohu', () => { put(S, 'meal'); K.sfx(S, 'take'); part(S); });
    }
  } else if (!k.job && lit(S)) for (const r of RC) { const ids = Object.keys(r.n); if (ids.length && !ids.some(id => has(S, id))) continue; const miss = ids.filter(id => !has(S, id, r.n[id])); o(r.h + (miss.length ? ' (chybí: ' + miss.map(low).join(', ') + ')' : r.w && !(S.carry.bottles && S.w.bottles >= r.w) ? ' (chybí: voda v láhvi)' : ''), () => { for (const id of ids) if (id !== r.keep) take(S, id, r.n[id]); if (r.w) S.w.bottles -= r.w; k.job = { id: r.id, left: r.m, m: r.m, q: r.q, over: 0 }; S.flags.cooked = (S.flags.cooked || 0) + 1; K.sfx(S, 'sizzle'); K.say(S, r.id === 'bird' || r.id === 'stew' ? 'Maso musí být propečené až ke kosti, přes 74 stupňů. Žádné růžové.' : 'Vaří se. Mezitím klidně něco dělej, jen hlídej oheň.'); }, miss.length > 0 || r.w && !(S.carry.bottles && S.w.bottles >= r.w)); }
  const j = k.job && RC.find(q => q.id === k.job.id);
  return { title: T, text: (lit(S) ? 'Hoří, dřeva je asi na ' + n0(k.fuel) + ' minut.' : 'Vyhaslá. Potřebuješ dřevo a sirky.') + (j ? done ? k.job.burnt ? ' Jídlo se spálilo.' : ' Hotovo: ' + j.h + '.' : ' Na roštu: ' + j.h + ', ještě ' + n0(Math.ceil(k.job.left)) + ' minut.' : lit(S) ? ' Rošt je volný.' : ''), opts };
}
function part(S) { const j = S.kam.job; if (j && !S.cooked[j.id]) S.cooked[j.id] = 1; if (j && --j.q <= 0) S.kam.job = null; }
/* stejné suroviny jdou i na plynový vařič doma */
G.cook = (S, boil, can) => RC.filter(r => (r.s || ['soup', 'pasta', 'coffee', 'saus'].includes(r.id)) && Object.keys(r.n).every(id => S.inv[id] >= r.n[id])).map(r => K.o(r.h, () => { for (const id in r.n) S.inv[id] -= r.n[id]; if (r.w) { const s = S.w.pot >= r.w ? 'pot' : 'bottles'; S.w[s] = Math.max(0, S.w[s] - r.w); } boil(S, () => { S.cooked[r.id] = 1; const P = S.P; P.food = clamp(P.food + r.f[0], 0, 100); P.warm = clamp(P.warm + r.f[1], 0, 100); P.mind = clamp(P.mind + r.f[3], 0, 100); if (r.q > 1 && r.id !== 'coffee') S.inv.meal += r.q - 1; K.say(S, r.q > 1 && r.id !== 'coffee' ? 'Najíš se dosyta a zbytek jde do krabiček.' : 'Tohle zvedne náladu víc než svíčka.'); }); }, !can || S.w.pot < r.w && S.w.bottles < r.w));

/* ---------- nabídky ---------- */
G.menu = (S, id, m) => {
  const a = id.split(':'), i = +a[1];
  if (a[0] === 'walk') return walk(S, i); if (a[0] === 'mug') return mugMenu(S); if (a[0] === 'pcar') return pcar(S, i); if (a[0] === 'pal') return pal(S, i); if (a[0] === 'bin') return bin(S, id); if (id === 'kamna') return kamna(S);
  if (id === 'shop') return shop(S, m);
  if (id === 'stove' && !S.kam.gr && !S.inv.grate && S.t >= 0 && !S.back) m.opts.push(K.o('Vytáhnout rošt z trouby', () => { put(S, 'grate'); K.sfx(S, 'slide'); K.say(S, 'Kovový rošt. Z cihel a tohohle budou venku kamna.'); }));
  if (id === 'car' && S.car.in) m.opts.splice(1, 0, K.o(S.car.usb ? 'Odpojit telefon od nabíječky' : 'Připojit telefon k nabíječce', () => { S.car.usb = S.car.usb ? 0 : 1; K.sfx(S, 'click'); K.say(S, S.car.usb ? S.car.on ? 'Telefon se nabíjí.' : 'Kabel je zapojený. Nabíjet začne, až poběží motor.' : 'Telefon je zpátky v kapse.'); }));
  return m;
};

/* ---------- čas ---------- */
G.minute = (S, dt, env) => {
  S.place = env.place || 'flat'; sync(S); const k = S.kam;
  if (k.bad > 0) k.bad -= dt;
  if (k.fuel > 0) {
    k.fuel = Math.max(0, k.fuel - dt); if (k.fuel === 0) K.say(S, 'Kamna před domem vyhasla.', 'ud');
    if (k.job && k.job.left > 0) { k.job.left -= dt; if (k.job.left <= 0) { K.sfx(S, 'msg'); K.say(S, 'Na kamnech je hotovo.', 'ud'); } } else if (k.job && !RC.find(r => r.id === k.job.id).water) { k.job.over += dt; if (k.job.over > 70 && !k.job.burnt) { k.job.burnt = 1; K.say(S, 'Od kamen je cítit spálenina.', 'bad'); } }
  }
  if (env.fire && k.fuel > 0) { S.P.warm = clamp(S.P.warm + dt * .9, 0, 100); S.P.mind = clamp(S.P.mind + dt * .05, 0, 100); if (k.bad > 0) { S.P.health = clamp(S.P.health - dt * .35, 1, 100); } }
  /* agresivní člověk se objeví jen venku, víc v noci a když mají lidé strach */
  if (env.place === 'outside' && !S.away && !on(S) && S.t > 170 && !S.mug) { S.agT -= dt * (.6 + S.fear / 90) * (K.daylight(S) < .3 ? 1.7 : .75) * (S.trust > 60 ? .7 : 1) * (G.weight(S) > 9 ? 1.25 : 1); if (S.agT <= 0) { S.agT = 9e9; const r = K.rnd(S); start(S, r < .36 ? 'dad' : r < .66 ? 'drunk' : 'hood'); } }
  if (S.back && S.mug) S.mug = null;
};
G.load = S => G.weight(S);

/* ---------- body, vyhodnocení, konec ---------- */
G.goals = (S, c, add) => {
  if (c < 3 || c > 9) return; const k = S.kam; if (k.gr) { if (!k.uses) add('kam2', 'Sežeň suché dřevo. Palety s HT stojí u večerky.', false); else if (k.uses && Object.keys(S.cooked).length < 2) add('kam3', 'Uvař na kamnech dvě různá jídla', false); } else add('kam', 'Postav před domem kamna: šest cihel a rošt z trouby', false);
  if (S.t > 900 && S.sold < 1) add('swap', 'Vyměň něco s lidmi na ulici', false);
};
G.REUSE = ['kam', 'pal', 'swap', 'bin', 'harm'];
G.ACH = [
  { id: 'swap1', p: 15, h: 'Kurz trpaslíka', x: 'Vyměň s cizím člověkem první podivnost.', c: S => S.sold >= 1 }, { id: 'swap5', p: 35, h: 'Burza na chodníku', x: 'Uzavři pět výměn.', c: S => S.sold >= 5 },
  { id: 'kam', p: 25, h: 'Kamna z ničeho', x: 'Postav kamna z cihel a roštu z trouby.', c: S => S.kam.gr }, { id: 'chef', p: 30, h: 'Šéfkuchař sídliště', x: 'Uvař čtyři různá jídla.', c: S => Object.keys(S.cooked).length >= 4 },
  { id: 'calm', p: 25, h: 'Slovem, ne pěstí', x: 'Dvakrát uklidni agresivního člověka bez rány.', c: S => (S.calmed || 0) >= 2 && S.fights === 0 }, { id: 'street', p: 20, h: 'Cizí není cizí', x: 'Pomoz třem lidem na ulici.', c: S => S.helpd >= 3 },
  { id: 'hunt', p: 10, h: 'Dvě sousta', x: 'Ulov si jídlo sám nebo sama.', c: S => S.u.hunt && S.u.hunt.v > 0 }, { id: 'mule30', p: 10, h: 'Soumar', x: 'Měj v batohu aspoň 28 kilo.', c: S => G.weight(S) >= 28 }, { id: 'clean', p: 30, h: 'Čisté ruce', x: 'Přežij týden bez krádeže a bez rvačky.', c: S => S.back && !S.crime && !S.fights }
];
G.ITEMS = {
  kam: { h: 'Kamna z cihel a roštu', g: v => 'Zatopeno a uvařeno: ' + n0(v) + 'krát, bez plynu a bez proudu.', w: v => 10 + v * 4, r: 'Šest cihel, rošt a suché dřevo stačí. Vždy venku, daleko od oken a dveří.', m: S => !S.kam.gr && S.st.hunger > 1, mx: () => 'Cihly ležely u kontejnerů a rošt byl v troubě. Teplé jídlo by bylo každý den.' },
  pal: { h: 'Prkna z palet', g: v => 'Daly ti ' + n0(v) + ' prken na topení.', w: v => 6 + v, r: 'Pal jen palety s vypáleným HT. Značka MB, barva nebo zelenkavé dřevo do ohně nepatří.' },
  swap: { h: 'Věci na výměnu', g: v => 'Uzavřel(a) jsi ' + n0(v) + ' výměn.', w: v => 6 + v * 4, r: 'Káva, sirky, svíčky a baterie mají v krizi cenu, i když je sám ani sama nepotřebuješ.' },
  bin: { h: 'Věci z popelnice', g: v => 'Něco použitelného se našlo ' + n0(v) + 'krát.', w: v => 3 + v * 2, r: 'Co jeden vyhodí, druhý využije. Pak si umyj ruce mýdlem.' },
  harm: { h: 'Harmonika', g: v => 'Zahrál(a) sis ' + n0(v) + 'krát pro klid v duši.', w: v => 4 + v * 2, r: 'Zábava bez zásuvky patří do zásob: karty, kniha, nástroj.' },
  hunt: { h: 'Lov ve městě', g: v => 'Úlovků: ' + n0(v) + '. Energie stál skoro tolik, kolik dal.', w: v => 2 + v, r: 'Lovit smí jen myslivci a ve městě to nikoho nenasytí. Zásoba konzerv je jistější.' },
  aid1: { h: 'Lékárnička pro soupeře', g: () => 'Z nepřítele se stal zase jen unavený člověk.', w: () => 10, r: 'Lékárnička patří do batohu. A pomoc i tomu, kdo si ji nezaslouží.' },
  spray: { h: 'Pepřový sprej', g: () => 'Zastavil útočníka a nikomu trvale neublížil.', w: () => 9, r: 'Na obranu stačí odstup, hlas a sprej. Ostrá zbraň nebezpečí jen zvětší.' },
  loot: { bad: 1, h: 'Kradení', g: () => 'Pár věcí na jeden den. Důvěra lidí byla dražší.', r: 'Zásoby doma jsou levnější než jedno rozbité okénko.' }
};
G.epilogues = (S, add) => {
  if (S.crime >= 3) add('Policie', 'Po týdnu se začalo ptát, kdo co viděl. Viděli skoro všichni. Tvoje jméno je v protokolu.', false);
  if (S.dealt.gnome) add('Sádrový trpaslík', 'Stojí na nové zahradě a má čerstvě natřenou čepici.', true); if (S.dealt.cat) add('Kocour, který odmítl kapra', 'Přibral kilo. Kapsičky dál kupují po kartonech.', true);
  if (S.deeds.some(d => d.id === 'dad')) add('Zoufalý chlap', 'Přišel se omluvit. Přinesl konzervu, stejnou, jakou jsi mu dal(a).', true);
  if (S.kam.gr) add('Kamna před domem', S.kam.meals ? 'Domovní schůze odhlasovala, že zůstanou. V létě se na nich peče.' : 'Cihly odvezli technici, rošt je zpátky v troubě.', true);
};
root.Street = G; if (typeof module !== 'undefined') module.exports = G;
})(typeof window !== 'undefined' ? window : globalThis);
