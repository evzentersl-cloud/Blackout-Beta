/* Stojící vlak u závor: kdo v něm čeká, co se v něm hodinu po hodině děje a jak se lidé dostanou do tepla.
   Tady jsou jen pravidla, rozhovory a výsledky. Vagony a postavy kreslí vlak3d.js. */
(function (root) {
'use strict';
const X = {}; let K, M, T; const cl = (v, a, b) => Math.max(a, Math.min(b, v)), NIC = () => ({ title: '', text: '', opts: [] });
X.attach = (m, trh) => { M = m; T = trh; }; X.bind = k => { K = k; };

/* ---------- lidé ---------- */
/* pri = kdo má jít první, go = co řekne, když ho vezmeš do auta, hi = pozdravy podle toho, jak dlouho čeká, kl = co řekne v klubovně */
const L = X.L = {
  kveta: { n: 'Paní Květa', j: 'jede od sestry', sex: 'w', pri: 1, hi: ['„Jedu od sestry. Víte, já mám cukrovku a večeři jsem měla mít v šest.“', '„Točí se mi hlava. Něco sladkého by to spravilo.“', '„Už se ani nemůžu zahřát, zlatíčko.“'], go: '„Andělé existují. Podejte mi rameno, ten schod je vysoký.“', kl: '„Tady je teplo a lidi. Víc člověk nepotřebuje.“' },
  lucie: { n: 'Lucie', j: 'maminka', sex: 'w', pri: 2, hi: ['„Jedeme od babičky. Matýsek usínal, a pak najednou zhaslo.“', '„Matýsek už hodinu neříká, že je mu zima. To se mi nelíbí.“', '„Drží se mě jako klíště. Ještě že tak, aspoň se zahřejeme.“'], go: '„Matýsku, oblékat. Jedeme do tepla.“', kl: '„Spí. Poprvé od včerejška. Děkuju vám.“' },
  maty: { n: 'Matýsek', j: 'šest let', sex: 'm', pri: 2, kid: 1, hi: ['„Tenhle vlak je rozbitej. Strejda říkal, že mu došla elektrika.“', '„Mně zebou nohy i v ponožkách.“', '„Už chci domů.“'], go: '„Jen s mámou.“', kl: '„Nakreslil jsem ti vlak. Jede i bez elektřiny.“' },
  jitka: { n: 'Sestra Jitka', j: 'jede na noční', sex: 'w', pri: 4, hi: ['„Jsem zdravotní sestra, jedu na noční. Tedy jela jsem.“', '„Obcházím je po půlhodině. Kdo se klepe, je na tom ještě dobře.“', '„Paní Květa a ten chlap vzadu potřebují ven. Hned.“'], go: '„Jestli je u vás někdo nemocný, hodím se vám.“', kl: '„Udělala jsem si tu koutek. Kdo má oděrky nebo horečku, ať přijde.“' },
  lubos: { n: 'Pan Luboš', j: 'cestující', sex: 'm', pri: 3, hi: ['Spí s hlavou na skle. Je z něj cítit rum a ruce má ledové.', 'Spí s hlavou na skle. Je z něj cítit rum a ruce má ledové.', 'Nehýbe se. Dýchá, ale mělce.'], go: '„Jo. Autem jo. Řídit nebudu, neboj.“', kl: '„Dlužím ti. Dřevo ti naštípu, jen řekni.“' },
  oksana: { n: 'Paní Oksana', j: 'švadlena', sex: 'w', pri: 5, hi: ['„Sedněte si. Čaj? V termosce ještě trochu mám.“', '„Doma jsme takhle měli skoro celou zimu. Člověk se naučí.“', '„Čaj došel. Ale povídat si můžeme pořád.“'], go: '„Děkuji. Termosku beru s sebou, bude se hodit.“', kl: '„Našla jsem tu jehlu. Zašiju vám tu bundu, fouká vám do ní.“' },
  filip: { n: 'Filip', j: 'student', sex: 'm', pri: 6, hi: ['„Nemáte nabíječku? Mám tři procenta a máma neví, kde jsem.“', '„Telefon umřel. Teď jsem tu jako v minulém století.“', '„Já už to tu nevydržím. Půjdu pěšky.“'], go: '„Super. Můžu dopředu?“', kl: '„Došel jsem. Roznesu tu vodu, ať nejsem jen na obtíž.“' },
  dusan: { n: 'Pan Dušan', j: 'jede z jednání', sex: 'm', pri: 7, hi: ['„Tohle je ostuda! Ráno mám schůzku za dva miliony a sedím tu jako v mrazáku!“', '„Hodiny! A nikdo nám nic neřekne. Já ty dveře otevřu a jdu po kolejích!“', '„Už ani nekřičím. Nemám na to sílu.“'], go: '„No konečně někdo schopný.“', kl: '„Nerad bývám dlužný. Tady máte na benzin.“' },
  karel: { n: 'Pan Karel', j: 'strojvůdce v důchodu', sex: 'm', pri: 8, hi: ['„Čtyřicet let jsem jezdil s parou. Té bylo jedno, jestli jde proud.“', '„Bývalo hůř. Ale to jsme měli v každém voze kamna.“', '„Dráha mě naučila čekat. Ale na tohle už jsem starý.“'], go: '„Tak tedy poslední vůz. Jedeme.“', kl: '„Ta vaše kamna táhnou špatně. Pojďte, ukážu vám to.“' }
};
const IDS = X.IDS = Object.keys(L), B = X.BUS = 1500;
/* zásoby: co se dá komu dát */
const FOOD = ['m_rohl', 'bageta', 'choco', 'susen', 'apple', 'm_bana', 'bread', 'm_med', 'limo', 'sausage'], WARM = ['blankets', 'd_term', 'ohriv', 'gloves'], has = (S, id) => (S.pk[id] || 0) >= 1;

X.init = S => { X.get(S); };
const get = X.get = S => {
  if (!S.vl) { S.vl = { T: 19, bat: 100, door: 0, seen: 0, bus: 0, P: {}, tr: 0, info: 0, pokoj: 0 }; const gone = (S.vlak || 0) >= 2 || S.t > B; for (const id of IDS) S.vl.P[id] = { s: gone ? 'pryc' : 'vlak', w: 80, x: '', xt: -9 }; if (S.pax) S.pax = 0; if (S.vlak === 1) S.vlak = 0; }
  return S.vl;
};
/* kdo je kde: vlak, auto, klub, pesky (jde sám po silnici), koleje (jde sám po kolejích), pryc (odvezl je autobus), nemoc */
const kde = X.at = (S, s) => IDS.filter(id => get(S).P[id].s === s);
const set = (S, id, s) => { const p = get(S).P[id]; p.s = s; p.t0 = S.t; S.pax = kde(S, 'auto').length; };

/* ---------- čas ve vlaku ---------- */
X.minute = (S, dt, env) => {
  const v = get(S), n = kde(S, 'vlak').length, on = !K.nouze(S); if (S.t < 0 || on) { v.T += (19 - v.T) * Math.min(1, dt / 40); v.bat = Math.min(100, v.bat + dt); }
  else {
    const o = K.outTemp(S), tau = v.door ? 45 : v.pokoj ? 380 : 300; v.T += ((o - v.T) / tau + (n + 2) * .0017) * dt; const b = v.bat; v.bat = Math.max(0, v.bat - dt / 4.2); if (b > 0 && v.bat <= 0 && env && env.store === 'vlak') { K.sfx(S, 'click'); K.say(S, 'Nouzová světla naposledy blikla a zhasla. Zůstala jen lucerna.', 'bad'); }
  }
  for (const id of kde(S, 'vlak')) { const p = v.P[id], q = (v.T - 13) * .0055 + (p.d ? .035 : 0) + (p.j ? .01 : 0) - (id === 'lubos' && !p.up ? .02 : 0); p.w = cl(p.w + q * dt, 0, 100); }
  if (S.t < 0) return; if (on) { if (S.back) for (const id of IDS) if (/vlak|auto|pesky|koleje/.test(v.P[id].s)) set(S, id, 'pryc'); return; }
  /* kdo odejde sám */
  const f = v.P.filip, d = v.P.dusan; if (f.s === 'vlak' && S.t > 420 && !f.k) { set(S, 'filip', 'pesky'); } if (d.s === 'vlak' && S.t > 300 && !d.k) set(S, 'dusan', 'koleje');
  if (f.s === 'pesky' && S.t - f.t0 > 70) { set(S, 'filip', 'klub'); f.w = 50; if (v.seen) K.note(S, 'Filip došel z vlaku pěšky po silnici.'); }
  if (d.s === 'koleje' && S.t - d.t0 > 180) { set(S, 'dusan', 'nemoc'); if (v.seen) { K.note(S, 'Pana Dušana z vlaku našli na kolejích s omrzlinami. Odvezli ho do nemocnice.'); if (d.vina) K.risk(S, 'vlakdusan', 'Poslal(a) jsi člověka v mrazu po kolejích.', 6); } }
  /* autobus hasičů */
  if (!v.bus && S.t > B - 240) v.bus = B; if (v.bus && S.t >= v.bus) { const l = kde(S, 'vlak'); if (l.length) { for (const id of l) set(S, id, 'pryc'); S.vlak = 2; if (v.seen) { K.note(S, v.kdo ? 'Hasiči přijeli autobusem pro lidi z vlaku. Poslal(a) jsi je tam ty.' : 'Lidi z vlaku nakonec odvezl autobus hasičů.'); if (v.kdo) K.deed(S, 'vlakbus', 'Díky tobě hasiči věděli o lidech ve vlaku.', 10); } } }
};
/* ---------- místa v autě ---------- */
const car = X.car = S => Math.hypot(S.car.x - S.px, S.car.z - S.pz) < 70 && Math.hypot(S.car.x - 340, S.car.z - 225) < 90;
X.free = S => { const r = S.car; if (r.fold) return Math.max(0, 1 - busy(S)); return Math.max(0, 4 - busy(S)); };
const busy = S => (S.pax || 0) + (S.mam && S.mam.at === 'car' ? 1 : 0) + (root.Rodina && root.Rodina.on(S) ? root.Rodina.ids(S, 'with').length : 0);
const need = id => id === 'lucie' || id === 'maty' ? 2 : 1;
X.board = (S, id) => {
  const v = get(S), g = id === 'maty' ? 'lucie' : id, l = g === 'lucie' ? ['lucie', 'maty'] : [g]; for (const q of l) set(S, q, 'auto'); v.tr = 1; if (S.vlak !== 2) S.vlak = 1; K.sfx(S, 'traindoor'); if (root.Vlak3D) root.Vlak3D.odchod(l);
};
X.canBoard = (S, id) => { const p = get(S).P[id]; return !!car(S) && X.free(S) >= need(id) && !(id === 'lubos' && !p.up) && !(id === 'karel' && kde(S, 'vlak').some(q => q !== 'karel' && q !== 'filip' && q !== 'dusan')); };
/* vysazení před domem */
X.home = S => S.pax > 0 && Math.hypot(S.car.x, S.car.z - 18) < 45;
X.unload = S => {
  const v = get(S), l = kde(S, 'auto'); if (!l.length) return; for (const id of l) set(S, id, 'klub'); const left = kde(S, 'vlak').length; v.kl = (v.kl || 0) + l.length; if (root.Vlak3D) root.Vlak3D.prijezd(l);
  K.deed(S, 'vlak', 'Odvezl(a) jsi lidi ze stojícího vlaku do tepla.', 16); if (S.vlak !== 2 && !left) S.vlak = 2; S.trust = cl(S.trust + l.length, 0, 100); S.P.mind = cl(S.P.mind + 8, 0, 100);
  if (!left && !v.vse && kde(S, 'klub').length > 6) { v.vse = 1; K.deed(S, 'vlakvse', 'Ve vlaku nezůstal ani jeden cestující.', 20); }
  K.say(S, (S.meet.held ? 'Lidé z vlaku jdou rovnou ke kamnům do klubovny.' : 'Lidé z vlaku jdou k hasičům. Mají pro ně čaj a deky.') + (left ? ' Ve vlaku ještě někdo čeká.' : ''));
};

/* ---------- rozhovory ---------- */
const faze = S => S.t < 150 ? 0 : S.t < 420 ? 1 : 2;
const rekni = (S, id, x) => { const p = who(S, id); p.x = x; p.xt = S.t; }, who = (S, id) => { const v = get(S); return v.P[id] || (v[id] = v[id] || { x: '', xt: -9 }); };
function dat(S, id, O) {
  const p = who(S, id), kid = L[id].kid, asleep = id === 'lubos' && !p.up; let n = 0;
  if (!p.j && !asleep) for (const f of FOOD) if (has(S, f) && n < 2) { n++; O.push(K.o('Dát najíst: ' + M.IT[f].h, () => { M.take(S, f); p.j = 1; p.w = cl(p.w + 10, 0, 100); S.given = (S.given || 0) + 1; K.sfx(S, 'take'); K.use(S, f, 1); S.trust = cl(S.trust + 1, 0, 100); S.P.mind = cl(S.P.mind + 2, 0, 100); if (id === 'kveta') { K.deed(S, 'vlakkveta', 'Dal(a) jsi najíst diabetičce ve stojícím vlaku.', 8); rekni(S, id, '„Přesně tohle jsem potřebovala. Cukr mi šel dolů a ruce se mi třásly.“'); } else rekni(S, id, kid ? '„Mňam. Děkuju!“' : K.pick(['„Děkuju. Rozdělím se s ostatními.“', '„Ani nevíte, jak to teď chutná.“'])); })); }
  n = 0; if (!p.d) for (const f of WARM) if (has(S, f) && n < 2) { n++; O.push(K.o((asleep ? 'Přikrýt ho: ' : 'Půjčit na zahřátí: ') + M.IT[f].h, () => { M.take(S, f); p.d = f; p.w = cl(p.w + 30, 0, 100); K.sfx(S, 'flap'); K.use(S, f, 1); K.deed(S, 'vlakdeka', 'Zahřál(a) jsi lidi ve stojícím vlaku.', 5); rekni(S, id, asleep ? 'Zachumlal se a něco zamumlal. Barva se mu vrací do tváře.' : kid ? '„To hřeje!“' : K.pick(['„To je teplo… Děkuju vám.“', '„Vrátím vám to, slibuju.“'])); })); }
}
function vzit(S, id, O) {
  const p = who(S, id), c = car(S); if (id === 'maty') return; if (id === 'karel' && !X.canBoard(S, id) && c) { O.push(K.o('Pojďte se mnou do auta', () => rekni(S, id, '„Nejdřív ženské a ten malý kluk. Já počkám, čekat mě dráha naučila.“'))); return; }
  if (id === 'lubos' && !p.up) return; const l = id === 'lucie' ? 'Pojďte oba se mnou do auta' : 'Pojďte se mnou do auta';
  O.push(K.o(l, () => { const x = L[id].go; X.board(S, id); rekni(S, id, x); K.say(S, x); S.out.push({ k: 'close' }); }, !X.canBoard(S, id)));
}
const TOP = {
  kveta: (S, p, O) => { if (!p.a) O.push(K.o('Máte u sebe inzulin?', () => { p.a = 1; K.note(S, 'Inzulin nesmí zmrznout. V mrazu se nosí u těla.'); rekni(S, 'kveta', '„Mám, schovaný pod svetrem. Zmrznout nesmí, to by nebyl k ničemu. Ale po píchnutí musím něco sníst.“'); })); },
  lucie: (S, p, O) => { if (!p.a) O.push(K.o('Dejte si ho pod kabát, k tělu', () => { p.a = 1; const q = who(S, 'maty'); p.w = cl(p.w + 14, 0, 100); q.w = cl(q.w + 22, 0, 100); K.note(S, 'Dva lidé pod jedním kabátem se zahřejí líp než každý zvlášť.'); rekni(S, 'lucie', '„Máte pravdu. Pojď sem, Matýsku, budeme jedna velká housenka.“'); })); },
  maty: (S, p, O) => { if (!p.a) O.push(K.o('Ukaž, jak umíš foukat páru', () => { p.a = 1; S.P.mind = cl(S.P.mind + 5, 0, 100); rekni(S, 'maty', '„Húúú! Já jsem parní lokomotiva!“'); })); if (!p.b) O.push(K.o('Víš, proč vlak stojí?', () => { p.b = 1; rekni(S, 'maty', '„Protože ten drát nahoře spí. Pan Karel říkal, že ho nesmíme budit.“'); })); },
  jitka: (S, p, O) => { if (!p.a) O.push(K.o('Jak poznám, že je někomu opravdu zle?', () => { p.a = 1; S.flags.podchl = 1; K.note(S, 'Podchlazení: když se člověk přestane třást, plete se mu jazyk a chce spát, jde o život. Zahřívat hrudník, ne ruce.'); rekni(S, 'jitka', '„Kdo se třese, ten ještě bojuje. Horší je, když se třást přestane, plete se mu jazyk a chce spát. Zahřívejte hrudník, ne ruce.“'); })); if (!p.b && has(S, 'aid')) O.push(K.o('Dát jí lékárničku', () => { M.take(S, 'aid'); p.b = 1; for (const id of kde(S, 'vlak')) who(S, id).w = cl(who(S, id).w + 6, 0, 100); K.use(S, 'aid', 1); K.deed(S, 'vlakaid', 'Zdravotní sestra ve vlaku dostala tvou lékárničku.', 7); rekni(S, 'jitka', '„Obvazy, folie, glukóza. Tohle je poklad.“'); })); },
  lubos: (S, p, O) => { if (!p.up) O.push(K.o('Vzbudit ho', () => { p.up = 1; p.w = cl(p.w + 8, 0, 100); K.note(S, 'Alkohol v mrazu nezahřeje. Rozšíří cévy a tělo ztrácí teplo rychleji.'); K.deed(S, 'vlaklubos', 'Vzbudil(a) jsi opilého, který v mrazu usnul.', 6); rekni(S, 'lubos', '„Co… už jsme tam? Nech mě, mně je teplo.“'); })); else if (!p.a) O.push(K.o('Teplo ti není, to jen dělá ten rum', () => { p.a = 1; rekni(S, 'lubos', '„Hm. Prsty necítím, to je fakt. Tak já si sednu k ostatním.“'); })); },
  oksana: (S, p, O) => { if (!p.a && S.t < 420) O.push(K.o('Napít se čaje', () => { p.a = 1; S.P.warm = cl(S.P.warm + 14, 0, 100); S.P.water = cl(S.P.water + 8, 0, 100); S.P.mind = cl(S.P.mind + 6, 0, 100); K.sfx(S, 'drink'); rekni(S, 'oksana', '„Pijte, dokud je horký. Pro toho malého tam ještě hrnek nechám.“'); })); if (!p.b) O.push(K.o('Jak jste to doma zvládali?', () => { p.b = 1; S.flags.oks = 1; K.note(S, 'Rada od Oksany: jedna místnost pro všechny, okna zalepit, na noc láhev s horkou vodou a vodu napustit hned, jak teče.'); rekni(S, 'oksana', '„Všichni v jedné místnosti. Okna zalepit, na noc láhev s horkou vodou. A vodu napustit hned, jak teče. Zítra už téct nemusí.“'); })); },
  filip: (S, p, O) => { if (!p.a && has(S, 'h_powe')) O.push(K.o('Půjčit mu powerbanku', () => { p.a = 1; M.take(S, 'h_powe'); K.use(S, 'h_powe', 1); K.deed(S, 'vlakfilip', 'Student z vlaku se dovolal domů díky tvé powerbance.', 5); rekni(S, 'filip', '„Mami? Jsem v pořádku. Jeden člověk mi půjčil baterku. Jo, mám čepici.“'); })); if (!p.k) { O.push(K.o('Poradit mu cestu po silnici', () => { p.k = 1; set(S, 'filip', 'pesky'); if (root.Vlak3D) root.Vlak3D.odchod(['filip'], 1); const x = '„Po silnici na sever, u křižovatky doleva a pořád za nosem. Dík, do hodiny jsem tam.“'; rekni(S, 'filip', x); K.say(S, x); S.out.push({ k: 'close' }); }), K.o('Ať radši počká s ostatními', () => { p.k = 2; rekni(S, 'filip', '„Tak jo. Aspoň budu hlídat toho malýho.“'); })); } },
  dusan: (S, p, O) => { if (!p.k) O.push(K.o('Uklidnit ho', () => { p.k = 1; K.deed(S, 'vlakdusan', 'Uklidnil(a) jsi muže, který chtěl odejít po kolejích.', 6); rekni(S, 'dusan', '„Dobře. Dobře! Sednu si. Ale někdo za tohle ponese odpovědnost.“'); }), K.o('Říct mu, ať jde, když chce', () => { p.vina = 1; set(S, 'dusan', 'koleje'); if (root.Vlak3D) root.Vlak3D.odchod(['dusan'], 2); const x = '„Taky že půjdu! Po kolejích je to kousek!“'; rekni(S, 'dusan', x); K.say(S, x, 'bad'); S.out.push({ k: 'close' }); })); else if (!p.a) O.push(K.o('Dát mu něco na starost', () => { p.a = 1; get(S).pokoj = 1; rekni(S, 'dusan', '„Hlídat dveře, ať neutíká teplo? A počítat lidi? No… to zvládnu. Vedl jsem větší podniky.“'); })); },
  karel: (S, p, O) => { if (!p.a) O.push(K.o('Vy jste jezdil na lokomotivě?', () => { p.a = 1; rekni(S, 'karel', '„Celý život. Na Silvestra v sedmdesátém osmém spadla teplota o třicet stupňů za jedinou noc a stálo úplně všechno. Jen pára jela.“'); })); if (!p.b) O.push(K.o('Co bude s tímhle vlakem?', () => { p.b = 1; rekni(S, 'karel', '„Přijede pro něj dieselová mašina. Jenže ta teď tahá jiné, co stojí v tunelech a na mostech. My jsme na řadě poslední.“'); })); }
};
/* poděkování v klubovně, každý jen jednou */
const DAR = { kveta: S => { S.inv.jars = (S.inv.jars || 0) + 1; return 'Paní Květa ti dala sklenici marmelády od sestry.'; }, lucie: S => { S.P.mind = cl(S.P.mind + 8, 0, 100); return 'Lucie ti pevně stiskla ruku.'; }, maty: S => { S.flags.obrvlak = 1; S.P.mind = cl(S.P.mind + 10, 0, 100); return 'Máš obrázek vlaku. Vpředu sedíš ty.'; }, jitka: S => { S.P.health = cl(S.P.health + 18, 0, 100); return 'Sestra Jitka ti ošetřila odřené ruce.'; }, lubos: S => { for (let k = 0; k < 6; k++) M.lay(S, 'plank', 25.6 + (k % 3) * .9, .03 + k * .025, 31.15 - (k % 2) * .1, 1.5 + k * .06); return 'Luboš naštípal dřevo a složil ho u kamen před domem.'; }, oksana: S => { S.P.warm = cl(S.P.warm + 18, 0, 100); S.flags.zasito = 1; return 'Oksana ti zašila bundu. Už do ní nefouká.'; }, filip: S => { S.trust = cl(S.trust + 4, 0, 100); return 'Filip roznesl vodu do čtyř pater.'; }, dusan: S => { S.inv.cash = (S.inv.cash || 0) + 500; return 'Pan Dušan ti dal pět set korun.'; }, karel: S => { S.trust = cl(S.trust + 3, 0, 100); S.flags.komin = 1; return 'Pan Karel srovnal kouřovou rouru. Kamna v klubovně táhnou.'; } };

function osoba(S, id) {
  const q = L[id], p = who(S, id), O = [], f = faze(S), tich = id === 'lubos' && !p.up && p.s === 'vlak', m = tich ? { title: 'Spící muž', text: '', opts: O } : { title: q.n + ', ' + q.j, text: '', opts: O, person: 1, who: id };
  if (p.s === 'klub') { m.text = S.t - p.xt < 4 && p.x ? p.x : q.kl; if (!p.dar) O.push(K.o('Popřát dobrou noc a hodně sil', () => { p.dar = 1; const x = DAR[id](S); K.sfx(S, 'good'); K.say(S, x); p.x = '„Děkuju. Za všechno.“'; p.xt = S.t; })); else if (!(S.t - p.xt < 4)) m.text = '„Děkuju. Za všechno.“'; return m; }
  if (p.s === 'auto') { m.text = p.x && S.t - p.xt < 4 ? p.x : id === 'maty' ? '„Tohle auto voní jako u dědy.“' : id === 'dusan' ? '„Topí to? Topí! To jsem si snad ani nezasloužil.“' : '„Teplo z topení. Zapomněl[a] jsem, jaké to je.“'; O.push(K.o('Ještě chvíli, už tam budeme', () => rekni(S, id, '„Klidně jeďte pomalu. Hlavně že jedeme.“'))); return m; }
  if (p.s !== 'vlak') return NIC();
  const wake = id === 'lubos' && p.up; m.text = p.x && S.t - p.xt < 6 ? p.x : wake ? '„Hlava jak střep. Ale už jsem vzhůru.“' : q.hi[f]; TOP[id](S, p, O); dat(S, id, O); vzit(S, id, O); return m;
}
/* průvodčí Alena: vysvětlí, co se děje, a řekne, kdo má jít první */
function alena(S) {
  const v = get(S), p = who(S, 'alena'), l = kde(S, 'vlak'), n = l.length, O = [], m = { title: 'Alena, průvodčí', text: '', opts: O, person: 1, who: 'alena' }, t = Math.round(v.T);
  if (S.t < 0) { m.text = '„Stojíme na červenou. Za chvilku pojedeme.“'; return m; } if (!K.nouze(S)) { m.text = '„Trolej je zase živá. Čekáme na volnou trať.“'; return m; }
  if (!v.seen) { v.seen = 1; p.x = '„Konečně někdo zvenku! Jsem Alena, průvodčí. V 17:42 zhasl drát nad námi a od té chvíle stojíme. Cestujících tu mám ' + n + ' a nikdo neví, na jak dlouho.“'; p.xt = S.t; }
  if (!n) { m.text = p.x && S.t - p.xt < 6 ? p.x : '„Už jsou všichni pryč. My dva tu zůstaneme, vlak se opustit nesmí. Udělal(a) jste dneska víc než celá dráha.“'; if (!p.dar && v.tr) O.push(K.o('Držte se tu', () => { p.dar = 1; S.inv.batteries = (S.inv.batteries || 0) + 2; K.sfx(S, 'take'); K.say(S, 'Alena ti dala dvě baterie ze služební svítilny.'); })); return m; }
  m.text = p.x && S.t - p.xt < 6 ? p.x : '„Ještě tu na vás čekáme. Cestujících je tu ' + n + '.“';
  O.push(K.o('Co se tu děje?', () => { p.a = 1; rekni(S, 'alena', (faze(S) === 0 ? '„Topení, světla i motory berou proud z drátu nad námi. Baterie utáhne jen nouzová světla a vysílačku.“' : v.bat > 0 ? '„Baterie slábne. Stáhla jsem všechny do jednoho vozu a přechod zavěsila dekami. Společně topíme jako malá kamna.“' : '„Baterie je prázdná, svítím lucernou. Lidé se tisknou k sobě a okna mrznou zevnitř.“') + (t > 1 ? ' „Ve voze máme ' + t + ' °C.“' : ' „Ve voze už mrzne.“')); }));
  if (!p.b) O.push(K.o('Proč nejdou pěšky?', () => { p.b = 1; K.note(S, 'Ze stojícího vlaku se nevystupuje do kolejí. Drát nad tratí může kdykoli ožít.'); rekni(S, 'alena', '„Po kolejích nikoho nepustím. Drát může ožít každou chvíli a v závějích si někdo zlomí nohu. Po silnici ano, ale jen kdo má boty a světlo.“'); }));
  O.push(K.o('Komu je nejhůř?', () => { p.c = 1; const s = []; if (l.includes('kveta')) s.push('„Paní Květě. Má cukrovku a nic nejedla.“'); if (l.includes('lucie')) s.push('„Lucii s malým Matýskem.“'); if (l.includes('lubos')) s.push('„Panu Lubošovi vzadu. Usnul, a v zimě se takhle umírá.“'); rekni(S, 'alena', s.length ? s.join(' ') : '„Teď už to vydrží všichni. Ale dlouho ne.“'); }));
  O.push(K.o('Vezmu do auta, koho určíte', () => { const go = []; for (const id of l.slice().sort((a, b) => L[a].pri - L[b].pri)) { if (id === 'maty') continue; if (id === 'lubos') who(S, id).up = 1; if (X.canBoard(S, id)) { X.board(S, id); go.push(L[id].n); } } if (go.length) { const x = '„Děkuju vám. První jdou:“ ' + go.join(', ') + '.'; rekni(S, 'alena', x); K.say(S, x); S.out.push({ k: 'close' }); } }, !car(S) || !l.some(id => id !== 'maty' && need(id) <= X.free(S))));
  if (!car(S)) m.text += ' Auto máš moc daleko.'; else if (!X.free(S)) m.text += ' V autě už není místo.'; return m;
}
/* strojvedoucí Zbyněk */
function zbynek(S) {
  const v = get(S), p = who(S, 'zbynek'), O = [], m = { title: 'Zbyněk, strojvedoucí', text: '', opts: O, person: 1, who: 'zbynek' }; if (S.t < 0) { m.text = '„Prosím vás, sem cestující nesmí. Čekám na zelenou.“'; return m; } if (!K.nouze(S)) { m.text = '„Jede to! Slyšíte ty měniče?“'; return m; }
  m.text = p.x && S.t - p.xt < 6 ? p.x : '„Jen pojďte, tady taky netopí. Zbyněk, řídím tohle. Tedy řídil jsem.“'; const dead = v.bat <= 0;
  if (!p.a) O.push(K.o('Co hlásí dispečink?', () => { p.a = 1; S.flags.dispec = 1; K.note(S, 'Od strojvedoucího: bez proudu je celý kraj a náprava potrvá dny.'); rekni(S, 'zbynek', dead ? '„Vysílačka už dojela. Poslední, co jsem slyšel, bylo, že bez proudu je celý kraj a že to nebude na hodiny, ale na dny.“' : '„Bez proudu je celý kraj a nebude to na hodiny, ale na dny. Odtahová mašina na naftu je jedna na sto kilometrů.“'); }));
  if (!v.bus && kde(S, 'vlak').length) O.push(K.o('Ať dispečink pošle hasiče s autobusem', () => { if (dead) rekni(S, 'zbynek', '„Vysílačka je mrtvá. Řekněte to hasičům u vás před domem, ti sem autobus pošlou.“'); else { v.bus = S.t + 260; v.kdo = 1; rekni(S, 'zbynek', '„Předám to. Silnice jsou zaváté, autobus tu bude nejdřív za čtyři hodiny. Komu je zle, toho vezměte vy.“'); } }));
  if (!p.b) O.push(K.o('Nejde popojet samospádem?', () => { p.b = 1; rekni(S, 'zbynek', '„Tady? Do stanice jsou to dva kilometry roviny. Setrvačnost má tenhle vlak jako skříň.“'); }));
  if (!p.c) O.push(K.o('Co když proud naskočí?', () => { p.c = 1; rekni(S, 'zbynek', '„Proto mám sběrač stažený. Kdyby drát ožil, ať to s námi neškubne. A proto taky nikdo nesmí na střechu ani do kolejí.“'); })); return m;
}
/* hasiči u domu */
X.contact = (S, m) => { const v = get(S); if (!v.seen || v.bus || !kde(S, 'vlak').length || !K.nouze(S)) return; m.opts.push(K.o('Říct o lidech ve vlaku u závor', () => { v.bus = S.t + 200; v.kdo = 1; S.trust = cl(S.trust + 3, 0, 100); K.say(S, '„O žádném vlaku nám nikdo neřekl. Pošleme tam autobus, do čtyř hodin jsme tam.“'); })); };

/* ---------- nabídky ---------- */
X.menu = (S, id) => {
  const v = get(S), a = id.slice(4);
  if (a === 'dvere') { v.door = v.door ? 0 : 1; if (v.door && K.nouze(S) && !v.paka) { v.paka = 1; K.say(S, 'Zatáhl(a) jsi za nouzovou páku. Dveře povolily a jdou odsunout rukou.'); } K.sfx(S, 'traindoor'); return NIC(); }
  if (a === 'wc') { K.say(S, !K.nouze(S) ? 'Obsazeno.' : 'Nádržka zamrzla a splachovat nejde. Na dveřích visí cedulka: Použijte sáček a zavažte ho.'); return NIC(); }
  if (a === 'cedule') return { title: 'Vzkaz průvodčí', text: S.t < 0 || !K.nouze(S) ? 'Prázdný jízdní řád s poznámkami tužkou.' : 'Stojíme od 17:42. Cestujících: ' + kde(S, 'vlak').length + '. Teplota: ' + Math.round(v.T) + ' °C. Nevystupujte do kolejí, drát může ožít. Záchod je jen ve druhém voze.', opts: [] };
  if (a === 'taska') { const O = []; return { title: 'Zapomenutá taška', text: 'Někdo ji nechal pod sedadlem. Uvnitř je peněženka, svetr a powerbanka.', opts: [K.o('Odevzdat ji hasičům', () => { v.tas = 1; S.trust = cl(S.trust + 4, 0, 100); K.deed(S, 'vlaktaska', 'Vrátil(a) jsi ztracenou tašku z vlaku.', 6); K.say(S, 'Taška pojede s hasiči za svým majitelem.', 'ud'); S.out.push({ k: 'close' }); }), K.o('Nechat si powerbanku', () => { v.tas = 2; M.put(S, 'h_powe'); K.risk(S, 'vlaktaska', 'Vzal(a) sis powerbanku ze ztracené tašky.', 3); K.sfx(S, 'take'); S.out.push({ k: 'close' }); })].concat(O) }; }
  if (a === 'alena') return alena(S); if (a === 'zbynek') return zbynek(S); if (L[a]) return osoba(S, a); return NIC();
};
X.goals = (S, add) => { const v = get(S), n = kde(S, 'vlak').length; if (S.pax) add('pax', 'Dovez lidi z vlaku před dům', false); else if (K.nouze(S) && n && S.t > 60) { if (!v.seen) { if (S.t < 1200 && (!root.Objev || root.Objev.zna(S, 'vlak'))) add('vlak', 'U závor na jih od křižovatky stojí vlak s lidmi', false); } else add('vlak', v.bus ? 'Do vlaku u závor jede autobus hasičů. Slabší tak dlouho nevydrží' : 'Ve vlaku u závor čekají lidé: ' + n, false); } };
X.epilogues = (S, add) => { const v = get(S), k = kde(S, 'klub').length, p = kde(S, 'pryc').length; if (!v.seen && !k) return; if (k > 6) add('Lidé z vlaku', 'Jednou za rok se u vás v klubovně sejdou všichni z osobního vlaku. Matýsek pokaždé přinese nový obrázek.', true); else if (k) add('Lidé z vlaku', 'Kdo se svezl s tebou, poslal na Vánoce pohled. Ostatní odvezl autobus hasičů.', true); else if (v.kdo) add('Lidé z vlaku', 'Autobus přijel, protože jsi o nich někomu řekl(a). Průvodčí Alena si tvoje jméno zapsala do služebního deníku.', true); else add('Lidé z vlaku', 'Čekali skoro celý den. Dva skončili v nemocnici s podchlazením.', false); void p; };
X.ACH = [
  { id: 'train', p: 45, h: 'Náhradní doprava', x: 'Odvez lidi ze stojícího vlaku.', c: S => S.deeds.some(d => d.id === 'vlak') },
  { id: 'vlk1', p: 10, h: 'Nouzová páka', x: 'Otevři dveře vlaku bez proudu.', c: S => !!(S.vl && S.vl.paka) },
  { id: 'vlk2', p: 40, h: 'Poslední vůz', x: 'Ať ve vlaku nezůstane ani jeden cestující, kterého bys neodvezl(a).', c: S => !!(S.vl && S.vl.vse) },
  { id: 'vlk3', p: 15, h: 'Spojka', x: 'Řekni o lidech ve vlaku hasičům nebo dispečinku.', c: S => !!(S.vl && S.vl.kdo) }
];
root.Vlak = X; if (typeof module !== 'undefined') module.exports = X;
})(typeof window !== 'undefined' ? window : globalThis);
