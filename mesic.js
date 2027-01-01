/* Měsíc: varianta, ve které se proud po týdnu na sedmatřicet minut vrátí a zase spadne. Druhý pád sítě, lístky, mráz, dvě hodiny proudu denně podle plánu a návrat po čtyřech týdnech.
   Čistá pravidla bez grafiky; stav drží v S.mes. Obraz k nim je v mesic3d.js a skola3d.js, texty vysílání ve vys_data.js.
   Předlohy: Québec 1998 (ledová bouře), Kyjev 2026 (dodávky po skupinách), TAB 2011 (dlouhý výpadek v Německu), český krizový zákon a regulační plány. */
(function (root) {
'use strict';
const X = {}; let K, W, N, ST, T;
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), n0 = v => String(Math.round(v)), D = X.D = (d, h) => (d - 1) * 1440 + h * 60 - 1062;
X.on = S => !!S.mes; const off = S => S.t >= 0 && !S.back, day = S => K.day(S), hod = S => K.hour(S), B0 = { place: 'building', lit: true }, OUT = { place: 'outside' };
const mind = (S, v) => { S.P.mind = cl(S.P.mind + v, 0, 100); }, warm = (S, v) => { S.P.warm = cl(S.P.warm + v, 0, 100); }, trust = (S, v) => { S.trust = cl(S.trust + v, 0, 100); }, fear = (S, v) => { S.fear = cl(S.fear + v, 0, 100); }, hs = (S, k, v) => { if (S.hs) S.hs[k] = cl(S.hs[k] + v, 0, 100); };
const has = (S, id, n) => ST.has(S, id, n), dej = (S, id, n) => ST.put(S, id, n), vem = (S, id, n) => ST.take(S, id, n), pri = (S, k, d) => N.pri(S, k, d), choice = (S, h, x, ok) => { S.dec.push({ d: K.dayStr(S), h, x, ok }); }, safe = (S, x) => { S.safe.push(x); };
const dnes = (S, k) => { const m = S.mes, d = m.dn || (m.dn = {}); if (d[k] === day(S)) return true; d[k] = day(S); return false; }, bylo = (S, k) => !!(S.mes && S.mes.dn && S.mes.dn[k] === day(S)), jednou = (S, k) => { const q = S.mes.je || (S.mes.je = {}); if (q[k]) return false; q[k] = 1; return true; }, uz = (S, k) => !!(S.mes && S.mes.je && S.mes.je[k]);
const jeDum = S => S.meet.held, lide = S => 1 + (S.fam && S.fam.on ? K.fam.ids(S, 'flat').length : 0);

/* ---------- čas a proud ----------
   ZAB = krátký návrat přesně po týdnu; PLAN = dodávky pro skupinu C podle vyvěšeného plánu, SKUT = kde se skutečnost lišila */
const ZAB = X.ZAB = [10080, 10117], OST = X.OST = 16, KONEC = X.KONEC = D(29, 22);
const PLAN = X.PLAN = { 16: [[18, 20]], 17: [[6, 8]], 18: [[12, 14]], 19: [[20, 22]], 20: [[8, 10]], 21: [[16, 18]], 22: [[7, 10], [18, 21]], 23: [[10, 13], [20, 23]], 24: [[6, 9], [16, 19]], 25: [[8, 11], [18, 21]], 26: [[6, 12], [16, 22]], 27: [[6, 12], [15, 22]], 28: [[6, 22]], 29: [[6, 22]] };
const SKUT = { 18: [[12.65, 14]], 19: [[20, 20.87]], 24: [[6, 9]], 25: [[8, 12.5], [18, 21]] };
const skut = X.skut = d => SKUT[d] || PLAN[d] || [];
/* mřížka plánu pro nástěnku: skupiny A až H, osm dvouhodinovek */
const SLOTY = X.SLOTY = [6, 8, 10, 12, 14, 16, 18, 20], SKUP = X.SKUP = 'ABCDEFGH';
X.radek = (d, g) => { const c = PLAN[d]; if (!c) return []; const p = (g - 2 + 8) % 8; return d < 22 ? c.map(q => { const i = SLOTY.indexOf(q[0]), h = SLOTY[(i + p) % 8]; return [h, h + 2]; }) : d < 26 ? c.map(q => { const h = 6 + (q[0] - 6 + p * 2) % 15; return [h, h + 3]; }).sort((a, b) => a[0] - b[0]) : c; };
const hhmm = X.hhmm = h => { const m = Math.round(h * 60); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
/* kdy má jít proud příště; [od, do] v minutách S.t podle plánu */
X.dalsi = S => { if (!S.mes) return null; for (let d = Math.max(OST, day(S)); d < 30; d++) for (const [a, b] of PLAN[d] || []) if (D(d, b) > S.t) return [D(d, a), D(d, b), d, a, b]; return null; };
X.vPlanu = S => { const d = day(S), h = hod(S); return (PLAN[d] || []).some(([a, b]) => h >= a && h < b); };
const vOkne = S => { if (S.t >= KONEC) return S.mes.on || 2; if (S.t >= ZAB[0] && S.t < ZAB[1]) return 1; const d = day(S), h = hod(S); if (d < OST) return 0; for (const [a, b] of skut(d)) if (h >= a && h < b) return 2; return 0; };
/* rychlost hry: den v měsíci běží rychleji, chvíle s proudem pomaleji, aby se stihlo něco udělat */
X.tempo = S => { if (!S.mes || day(S) < 8 || S.back) return 0; { const z = root.Bozena && root.Bozena.tempo(S); if (z) return z; } if (S.t >= ZAB[0] - 4 && S.t < ZAB[1] + 6) return 12; if (day(S) < 9) return 38; if (S.mes.on) return day(S) < 22 ? 16 : day(S) < 26 ? 26 : 50; const q = X.dalsi(S); if (q && q[0] - S.t < 12 && q[0] > S.t) return 24; return 56; };

/* ---------- počasí ---------- denní průměr venku; mráz od dvanáctého dne, obleva od dvaadvacátého */
X.COLD = [-4, -4, -6, -11, -8, -3, 1, 1, 0, -4, -8, -11, -14, -15, -14, -11, -8, -7, -6, -4, -1, 3, 5, 3, 0, -2, -1, 1, 3, 5, 5, 4];
/* jakému dni prvního týdne odpovídá sníh, led a vánice; 5.5 = hluboký sníh bez vánice */
X.sden = (S, d) => d < 8 ? d : d < 10 ? 7 : d === 10 ? 3 : d === 11 ? 4 : d === 12 ? 5 : d < 22 ? 5.5 : d < 24 ? 6 : 7;
/* výška závějí a dny, kdy sněží */
const SNI = [.5, .45, .55, .95, 1.25, 1.3, 1.25, 1.2, 1.3, 1.25, 1.2, 1.3, 1.25, 1.2, .85, .5, .3, .25, .25, .2, .15, .1, .05];
X.snih = d => SNI[cl(d - 8, 0, SNI.length - 1)]; X.snezi = d => d === 10 || d === 11 || d === 12 || d === 16 || d === 19 || d === 25;
X.mraz = S => !!S.mes && day(S) >= 12 && day(S) <= 17;

/* ---------- příkon bytu a jistič domu ----------
   byt smí brát kilowatt, vařit se dá, jen když je patro na řadě; dům má jeden hlavní jistič */
const SP = X.SP = { sv: ['Světla', 60], led: ['Lednice', 110], nab: ['Nabíječky a notebook', 90], konv: ['Varná konvice', 1900], topi: ['Přímotop', 2000], fen: ['Fén do peřin', 1500] }, LIM = X.LIM = 1000;
X.lze = (S, k) => k === 'topi' ? S.inv.e_prim > 0 || (S.furn || []).some(f => f.id === 'e_prim') : true;
X.odber = S => { const m = S.mes; if (!m || !m.on) return 0; let w = 0; for (const k in SP) if (m.sp[k] && X.lze(S, k)) w += SP[k][1]; if (S.tv && S.tv.on) w += 110; if (m.spor > S.t) w += 1800; if (m.pr && m.pr.jede) w += 2100; return w; };
/* šesté patro má poslední dvacetiminutovku z každé dvouhodinovky */
X.nase = S => { const m = S.mes; if (!m || m.on !== 2 || m.rez !== 1) return false; const h = hod(S); for (const [, b] of skut(day(S))) if (h < b && h >= b - 1 / 3) return true; return false; };
const vyhod = (S, vina) => { const m = S.mes; m.jis = S.t + (S.rel.kucera > 45 ? 16 : 30); m.jisn = (m.jisn || 0) + 1; m.vina = vina ? 1 : 0; if (vina) { m.jism = (m.jism || 0) + 1; trust(S, -3); } K.sfx(S, 'blackout'); K.wake(S); K.say(S, vina ? 'Lupnutí a tma v celém domě. Vypadl hlavní jistič, a bylo to z tvého bytu. Skříň s elektroměry je v přízemí.' : 'Lupnutí a tma v celém domě. Hlavní jistič to neunesl, všichni zapnuli sporák. Skříň s elektroměry je v přízemí.', 'dul'); K.note(S, 'Vypadl hlavní jistič domu.' + (vina ? ' Kvůli odběru z tvého bytu.' : '')); };
X.nahod = S => { const m = S.mes; m.jis = 0; m.nah = (m.nah || 0) + 1; K.use(S, 'jistic', 1); trust(S, 2); K.sfx(S, 'click'); K.say(S, 'Páčka jde ztuha. Cvak, a po celém schodišti se rozsvítí. Někdo nahoře zatleská.', 'good'); };
function odber(S, dt) {
  const m = S.mes, w = X.odber(S); m.wh = (m.wh || 0) + w * dt / 60; m.min = (m.min || 0) + dt; m.maxw = Math.max(m.maxw || 0, w);
  if (m.sp.nab) { S.phone.bat = Math.min(100, S.phone.bat + dt * 1.6); S.laptop = Math.min(100, (S.laptop || 0) + dt * 1.1); if (S.inv.torch) S.inv.torchBat = Math.min(100, S.inv.torchBat + dt * .5); if (S.solF !== undefined) S.solF = Math.min(330, S.solF + dt * 2); if (!m.nabU) { m.nabU = 1; K.use(S, 'nabm', 0); } K.gain(S, 'nabm', dt); }
  if (m.sp.led) S.fridge.warm = Math.max(0, S.fridge.warm - dt * 3);
  if (m.sp.topi && X.lze(S, 'topi')) S.temp += dt * .035; if (m.sp.fen) S.P.warm = Math.min(100, S.P.warm + dt * .5);
  if (S.fam && S.fam.on && K.fam.cap && K.flowHi(S) > .1) S.fam.voda = Math.min(K.fam.cap(S), S.fam.voda + dt);
  /* pračka */ const p = m.pr; if (p && p.jede) { p.z -= dt; if (p.z <= 0) { m.pr = null; m.cis = (m.cis || 0) + 1; S.P.hyg = cl(S.P.hyg + 22, 0, 100); mind(S, 9); K.use(S, 'prani', 1); K.sfx(S, 'msg'); K.say(S, 'Pračka dopípala. Čisté ponožky, čisté triko. Najednou je svět o něco civilizovanější.', 'good'); } }
  /* pojistky: co berou sousedé, záleží na domluvě */
  m.jt = (m.jt || 0) + dt; if (m.jt < 5) return; m.jt = 0; const nas = X.nase(S), lim = nas ? 2600 : LIM, moc = w > lim + 60;
  const z = m.on === 1 ? 0 : (day(S) < 26 ? [.11, .012, .014][m.rez || 0] : .006) * (S.flags.order ? .7 : 1) * (uz(S, 'fen') ? .7 : 1);
  if (m.on === 2 && K.rnd(S) < z + (moc ? day(S) < 26 ? .22 : .05 : 0)) return vyhod(S, moc && K.rnd(S) < .8);
  if (moc && m.on === 2 && !dnes(S, 'moc')) { trust(S, -2); K.say(S, 'Filip volá ze schodů: „Šestý patro! Berete ' + (['víc než kilowatt', 'kilowatt a půl', 'dva kilowatty', 'dva a půl kilowattu', 'tři kilowatty', 'tři a půl kilowattu', 'čtyři kilowatty'][Math.max(0, Math.round(w / 500) - 2)] || 'skoro pět kilowattů') + ' a má to být jeden!“', '', { w: 'p4/0', n: 'Filip Souček' }); }
}
/* přepnutí proudu */
function prepni(S, k, env) {
  const m = S.mes, bylP = m.on; m.on = k; m.jt = 0;
  if (k === 1) { K.wake(S); K.sfx(S, 'back'); S.out.push({ k: 'powerback' }); K.note(S, 'V 17:42, přesně po týdnu, naskočil proud.'); m.z = { v: S.w.bath, b: S.phone.bat }; K.say(S, 'Světlo! Lednice se rozvrčela a za okny se rozsvěcí jeden dům za druhým. Na schodech někdo křičí radostí.', 'good'); return; }
  if (k === 2) { m.dod = (m.dod || 0) + 1; K.sfx(S, 'back'); S.out.push({ k: 'ostrov', on: 1 }); const q = X.dalsi(S), h = q ? hhmm(q[4]) : ''; if (env.sleeping || !uz(S, 'prvni')) K.wake(S); if (jednou(S, 'prvni')) { K.note(S, 'První proud podle plánu. Naše skupina C, dvě hodiny.'); K.say(S, 'Cvaklo to. Svítí jenom náš blok, zbytek města je černý. Máte dvě hodiny.', 'good'); zpravyZeSite(S); mind(S, 12); } else if (!m.skok) K.say(S, 'Proud naskočil. Podle plánu do ' + h + '.', 'good'); return; }
  /* konec dodávky */
  if (bylP === 1) { S.out.push({ k: 'blackout' }); K.sfx(S, 'blackout'); K.wake(S); m.f = 1; m.vyu = (S.w.bath > m.z.v + 20 || S.w.bath > 90 ? 1 : 0) + (S.phone.bat > m.z.b + 15 || S.phone.bat > 90 ? 1 : 0); S.tap.k = S.tap.b = false; mind(S, -18); fear(S, 22); trust(S, -3); K.note(S, 'Po 37 minutách síť spadla znovu.'); K.say(S, 'Lupnutí a tma. Potlesk za oknem utichl v půlce.', 'dul'); return; }
  S.out.push({ k: 'ostrov', on: 0 }); K.sfx(S, 'blackout'); S.tap.k = S.tap.b = false; if (S.t < m.jis) return; if (m.pr && m.pr.jede) { m.pr.jede = 0; if (!m.pr.st) { m.pr.st = 1; K.say(S, 'Pračka se zastavila v půlce a buben je plný vody. Doždímat to můžeš ručně, nebo počkat na další proud.', 'dul'); } }
  const pl = X.vPlanu(S), q = X.dalsi(S); if (pl && !dnes(S, 'driv')) { fear(S, 5); K.say(S, 'Zhaslo to dřív, než měl plán. Nikdo neví proč a na schodech se už hádají.', 'dul'); } else if (!m.skok) K.say(S, q ? 'Konec dodávky. Příští proud: ' + (q[2] === day(S) ? 'dnes' : 'zítra') + ' v ' + hhmm(q[3]) + '.' : 'Konec dodávky.', 'ud');
}
/* když se síť na chvíli chytí, přijde všechno, co týdny čekalo */
function zpravyZeSite(S) {
  S.phone.msgs.push({ h: K.timeStr(S), from: 'Petr z práce', text: 'Žijete? U nás v práci zamrzlo topení a šéf bydlí v kanceláři. Vážně.' }, { h: K.timeStr(S), from: 'Operátor', text: 'Síť je v provozu jen v hodinách dodávky proudu. Posílejte prosím krátké zprávy, nevolejte.' });
  if (S.mam && S.mam.at === 'home') S.phone.msgs.push({ h: K.timeStr(S), from: 'Máma', text: 'Tak vám píšu, kdyby to došlo. Topím, vařím, kočka je tlustá. Myslím na vás každý večer.' }); K.sfx(S, 'msg'); S.out.push({ k: 'sms', from: 'Petr z práce', text: 'Žijete? U nás v práci zamrzlo topení a šéf bydlí v kanceláři. Vážně.' });
}

/* ---------- zapnutí varianty ---------- */
X.zapni = S => { S.mes = { v: 1, on: 0, f: 0, sp: { sv: 1, led: 1, nab: 1 }, jis: 0, kam: 0, drevo: 0, ohen: 0, lis: null, dny: [], rez: 0 }; S.p.back = KONEC; return S; };
X.init = () => {};

/* ---------- krok ---------- */
X.tik = (S, dt, env) => {
  const m = S.mes; if (!m || S.t < 0) return; env = env || {}; if (S.back) { if (m.on) m.on = 0; return; }
  const chce = vOkne(S), jde = chce && S.t >= m.jis ? chce : 0; if (jde !== m.on) prepni(S, jde, env); if (m.on) odber(S, dt);
  const d = day(S), h = hod(S), on = m.on;
  /* krátký návrat: rozhlas prosí, světlo zakolísá */
  if (on === 1) { const z = S.t - ZAB[0]; if (z > 9 && jednou(S, 'z9')) K.say(S, 'Rozhlas: „Dispečink prosí všechny domácnosti: nezapínejte topení, bojlery ani sporáky. Síť je zatím křehká.“', 'radio'); if (z > 5 && jednou(S, 'z5') && S.mam && S.mam.at === 'home') { S.phone.msgs.push({ h: K.timeStr(S), from: 'Máma', text: 'Svítí nám to! Vám taky? Konečně!' }); K.sfx(S, 'msg'); S.out.push({ k: 'sms', from: 'Máma', text: 'Svítí nám to! Vám taky? Konečně!' }); } if (z > 27 && jednou(S, 'z27')) { S.out.push({ k: 'kolisa' }); K.say(S, 'Světlo zakolísalo. Někde daleko to dlouze zahučelo.', 'dul'); } }
  if (m.f && d < 9 && S.t > ZAB[1] + 14 && jednou(S, 'vys')) K.say(S, 'Rozhlas: „Po připojení odběr vyskočil na dvojnásobek. Ochrany odpojily tři kraje a poškodily se dva transformátory. Obnova bude trvat týdny.“', 'radio');
  /* první dny: počasí a úřady */
  if (d === 11 && h >= 6 && jednou(S, 'van')) { K.note(S, 'Druhá vánice.'); K.say(S, 'Za oknem zase není vidět protější dům. Druhá vánice, a za ní má přijít mráz.', 'dul'); }
  if (d === 12 && h >= 18 && jednou(S, 'mraz')) { K.note(S, 'Udeřil mráz, v noci patnáct pod nulou a víc.'); K.say(S, 'Vítr utichl a obloha je plná hvězd. Teploměr za oknem ukazuje ' + n0(K.outTemp(S)) + ' °C a padá.', 'dul'); }
  if (d === 14 && h >= 5 && S.temp < 4 && jednou(S, 'led')) K.say(S, 'Ve sklenici vedle postele je led a na skle rostou zevnitř květy. V bytě je ' + n0(S.temp) + ' °C.', 'dul');
  if (d === 22 && h >= 11 && jednou(S, 'obl')) { K.note(S, 'Přišla obleva.'); K.say(S, 'Kape ze střech, z balkonů i z nosu. Obleva. A v půlce domu začíná něco téct.', 'dul'); if (m.vyp !== 2) praskni(S); }
  if (d >= 10 && !m.lis && h >= 13 && jednou(S, 'mega')) { K.sfx(S, 'mega'); K.say(S, 'Zvenku duní vojenský megafon: „Příděl na lístky, denně od devíti do dvanácti a od dvou do pěti.“', 'dul'); }
  if (d === 15 && h >= 9 && jednou(S, 'planv')) { K.sfx(S, 'mega'); K.note(S, 'Na úřední desce visí plán dodávek proudu. Jsme skupina C.'); K.say(S, 'Megafon na parkovišti: „Od zítřka dodávky proudu po skupinách. Plán visí na úřední desce.“ Váš dům je skupina C.', 'dul'); }
  if (d === 28 && h >= 6 && jednou(S, 'den16')) { mind(S, 10); K.say(S, 'Proud má dneska jít od šesti ráno do deseti večer. Jako dřív, jen bez noci.', 'good'); }
  /* zásoby večerky jednou týdně, na lístky */
  for (const q of [10, 14, 18, 21, 24, 27]) if (d === q && h >= 8 && jednou(S, 'zas' + q)) { if (S.shopRow === 'mob') continue; const s = S.shop; s.water += 40; s.bread += q > 17 ? 60 : 25; s.cans += 34; s.candles += 16; s.batteries += 10; s.gas += 4; s.litter += 4; K.note(S, 'Do večerky přijela dodávka pod vojenským doprovodem.'); }
  kamna(S, dt, env); denik(S, d, dt); X.drobne(S, d, h); if (root.Bozena) root.Bozena.tik(S, dt, env); if (m.auto) X.rozpis(S);
  if (m.pr && !m.pr.jede && m.on === 2) m.pr.jede = 1;
};
/* jeden řádek na den: byt, venku, klubovna, hodiny proudu, soudržnost; kreslí se z něj závěrečný graf */
function denik(S, d, dt) {
  const m = S.mes; if (m.dd === undefined) { m.dd = d; return; } if (m.on) m.dp = (m.dp || 0) + dt; if (m.dd === d) return;
  m.dny.push({ d: m.dd, b: Math.round(S.temp * 10) / 10, v: Math.round(K.meanTemp(S, m.dd) * 10) / 10, k: m.tk === undefined ? null : Math.round(m.tk * 10) / 10, p: Math.round((m.dp || 0) / 6) / 10, s: Math.round(S.trust) }); m.dd = d; m.dp = 0;
}
/* praskne, co zůstalo plné vody */
function praskni(S) { const m = S.mes, cely = m.vyp !== 1; m.prask = 1; S.bad.push(cely ? 'Topení nikdo nevypustil. Při oblevě praskly radiátory ve třech patrech.' : 'Vypustil(a) jsi jen svůj byt. Sousedům praskly radiátory a voda šla skrz stropy.'); hs(S, 'safe', -22); hs(S, 'health', -14); trust(S, -6); mind(S, -10); if (cely) { S.P.hyg = cl(S.P.hyg - 20, 0, 100); if (S.ins) S.ins.rug = 0; } K.sfx(S, 'splash'); K.say(S, cely ? 'Rána jako z děla a po zdi teče černá voda. Praskl radiátor. A nad vámi další.' : 'Po stropě kuchyně se rozlévá skvrna. O patro výš praskl radiátor, který nikdo nevypustil.', 'bad'); K.note(S, 'Obleva: v domě praskly radiátory.'); }

/* ---------- kamna v klubovně ----------
   kam: -1 odmítnutá, 0 nic, 1 shání se díly, 2 stojí; ohen = do kdy hoří, drevo = zásoba v kilech */
const DILY = X.DILY = { b: 'buben z pračky', r: 'roura', p: 'plech do okna' };
X.chybi = S => { const q = S.mes && S.mes.kq || {}; return Object.keys(DILY).filter(k => !q[k]).map(k => DILY[k]); };
X.hori = S => !!S.mes && S.mes.kam === 2 && S.mes.ohen > S.t;
X.tklub = S => { const m = S.mes; if (!m) return S.temp - 2; const z = Math.max(S.temp - 1, K.outTemp(S) + 9) + Math.min(6, (K.sou && K.sou.uvnitr ? 2 : 0)); return m.tk === undefined ? z : m.tk; };
function kamna(S, dt, env) {
  const m = S.mes; if (day(S) < 8) return; const zaklad = Math.max(1, S.temp + 1.5), cil = X.hori(S) ? 20.5 : zaklad; m.tk = (m.tk === undefined ? zaklad : m.tk) + (cil - (m.tk === undefined ? zaklad : m.tk)) * dt / (X.hori(S) ? 55 : 190);
  if (m.kam !== 2 || S.back) return; const h = hod(S), d = day(S);
  /* dům přikládá sám, dokud má z čeho a dokud drží pohromadě */
  if (m.ohen <= S.t && m.drevo >= 6 && (h > 6 && h < 23.5 || m.noc)) { if (S.trust > 32 || m.noc) { m.drevo -= 6; m.ohen = S.t + 100; } }
  if (m.drevo < 6 && m.ohen <= S.t && m.dosl !== d && h > 7 && h < 22) { m.dosl = d; hs(S, 'heat', -10); K.say(S, 'V klubovně dohořelo poslední poleno a kamna stydnou. Dům potřebuje dřevo.', 'dul'); }
  if (X.hori(S) && S.hs) S.hs.heat = Math.min(100, S.hs.heat + dt / 60 * 1.1);
  /* hlásič: jedna noc, kdy vítr obrátí tah */
  if (d === 14 && h > 1.5 && h < 4 && X.hori(S) && jednou(S, 'tah')) { if (m.co) { safe(S, 'Hlásič v klubovně zapípal dřív, než se někdo přiotrávil.'); K.sfx(S, 'alarm'); K.use(S, 'hlasic', 1); if (env.place === 'building' || env.sleeping) K.wake(S); K.say(S, 'Zdola pronikavě píská hlásič. Vítr obrátil tah v rouře. Lidé vybíhají na vzduch, otevírají okna a za čtvrt hodiny je po všem.', 'dul'); K.note(S, 'V noci zapípal hlásič oxidu uhelnatého v klubovně. Nikomu se nic nestalo.'); } else { S.bad.push('Kamna v klubovně neměla hlásič. V noci se přiotrávilo pět lidí.'); hs(S, 'health', -30); trust(S, -8); m.ohen = 0; K.sfx(S, 'siren'); K.wake(S); if (m.spim === 'klub') { S.P.health -= 22; mind(S, -12); } K.say(S, 'V noci vítr obrátil tah. Pět lidí odnášejí na dece ven a nikdo si ničeho nevšiml, dokud Tonda neucítil, že se mu motá hlava. Hlásič by zapípal za minutu.', 'bad'); K.note(S, 'Otrava oxidem uhelnatým v klubovně, pět lidí.'); } }
}
/* přikládá hráč: co hoří a jak dlouho */
const HORI = [['polena', 220, 10], ['drevo', 220, 10], ['h_brik', 240, 10], ['plank', 38, 1.6], ['stick', 24, 1], ['dplank', 30, 1.6]];
X.kamnaMenu = S => {
  const m = S.mes, O = [], o = (l, fn, x) => O.push(K.o(l, fn, x));
  if (m.kam === 1) { const c = X.chybi(S), q = m.kq; for (const [k, id, t] of [['b', 'w_buben', 'buben z pračky'], ['r', 'w_roura', 'rouru'], ['p', 'w_plech', 'plech']]) if (!q[k] && has(S, id)) o('Položit k oknu ' + t, () => { vem(S, id); q[k] = 1; K.sfx(S, 'thud'); K.say(S, X.chybi(S).length ? 'Ještě chybí: ' + X.chybi(S).join(', ') + '.' : 'Všechno je pohromadě. Kučera už si vyhrnuje rukávy.'); });
    o('Postavit s Kučerou kamna', () => { K.spend(S, 95, Object.assign({ moving: true }, B0)); m.kam = 2; m.drevo = Math.max(m.drevo, 24); m.ohen = S.t + 100; K.use(S, 'buben', 1); pri(S, 'kucera', 16); hs(S, 'heat', 26); hs(S, 'mood', 10); mind(S, 12); warm(S, 18); K.deed(S, 'buben', 'Postavil(a) jsi s Kučerou v klubovně kamna z bubnu od pračky.', 16); K.sfx(S, 'fire'); K.say(S, 'Buben na čtyři cihly, roura plechem ven, první tříska. Dírkami prosvítá oheň a po stěnách se roztočí stovky světýlek. Nikdo nic neříká.', 'good'); }, c.length > 0);
    return { title: 'Místo pro kamna', text: c.length ? 'U okna je křídou nakreslený obdélník a čtyři cihly. Chybí: ' + c.join(', ') + '.' : 'Buben, roura i plech leží u okna. Zbývá to složit.', opts: O }; }
  if (m.kam !== 2) return null; const hori = X.hori(S), zb = Math.max(0, m.ohen - S.t);
  if (S.big && /^(polena|drevo|h_brik)$/.test(S.big.id)) o('Přidat náruč dřeva na hromadu', () => { S.big = null; m.drevo += 14; m.moje = (m.moje || 0) + 14; K.use(S, 'drevod', 14); trust(S, 2); hs(S, 'heat', 5); K.sfx(S, 'brick'); K.say(S, 'Čtrnáct kilo. Dvě a půl hodiny tepla pro dvacet lidí.'); });
  for (const [id, mi, kg] of HORI) if (has(S, id)) o('Přiložit: ' + ST.name(id).toLowerCase(), () => { vem(S, id); m.ohen = Math.min(S.t + 300, Math.max(S.t, m.ohen) + mi * .5); K.use(S, 'drevod', kg); hs(S, 'heat', 2); K.sfx(S, 'fire'); K.say(S, id === 'dplank' ? 'Barva na prkně se kroutí a smrdí. Radši dovnitř nenatahovat.' : 'Chytlo to hned. Světýlka na stěnách se roztočila.'); });
  o('Přiložit z hromady', () => { m.drevo -= 6; m.ohen = Math.min(S.t + 300, Math.max(S.t, m.ohen) + 100); K.sfx(S, 'fire'); K.say(S, 'Dvě polena. Na hromadě zbývá ' + n0(m.drevo) + ' kg.'); }, m.drevo < 6);
  o('Sednout si k ohni', () => { q1(S, 'ohen'); K.spend(S, 30, B0); warm(S, 34); mind(S, 8); S.P.energy = cl(S.P.energy + 3, 0, 100); K.say(S, OHEN[(day(S) + (m.sed = (m.sed || 0) + 1)) % OHEN.length]); }, !hori || S.t - ((m.cas || {}).ohen || -99) < 40);
  o('Ohřát deset litrů vody na mytí', () => { S.w.bucket >= 8 ? S.w.bucket = Math.max(0, S.w.bucket - 8) : S.w.bath -= 10; K.spend(S, 25, B0); S.P.hyg = cl(S.P.hyg + 60, 0, 100); warm(S, 12); mind(S, 10); K.use(S, 'tepla', 1); K.sfx(S, 'splash'); K.say(S, 'Plechová vana za plachtou, teplá voda a mýdlo s jelenem. Pět minut, které patří jenom tobě.'); dnes(S, 'koup'); }, !hori || bylo(S, 'koup') || S.w.bucket < 8 && S.w.bath < 10);
  o('Uvařit pro všechny polévku na kamnech', () => { const id = ['m_mrke', 'potato', 'cans', 'rice', 'pasta', 'm_zeli'].find(i => has(S, i)); vem(S, id); K.spend(S, 40, B0); S.P.food = cl(S.P.food + 34, 0, 100); warm(S, 14); hs(S, 'food', 12); hs(S, 'mood', 6); trust(S, 3); K.use(S, 'polevkam', 1); dnes(S, 'polk'); K.sfx(S, 'sizzle'); K.say(S, 'Z jedné konzervy a vody ze sněhu je polévka pro patnáct lidí. Tiago přidal něco z pytlíku a odmítá říct co.'); }, !hori || bylo(S, 'polk') || !['m_mrke', 'potato', 'cans', 'rice', 'pasta', 'm_zeli'].some(i => has(S, i)));
  return { title: 'Kamna z bubnu', text: (hori ? 'Buben svítí stovkami dírek. Vydrží ještě asi ' + n0(zb) + ' minut.' : 'Kamna jsou studená.') + ' Na hromadě je ' + n0(m.drevo) + ' kg dřeva. V klubovně je ' + n0(X.tklub(S)) + ' °C.' + (m.co ? '' : ' Hlásič oxidu uhelnatého tu není.'), opts: O };
};
const q1 = (S, k) => { const m = S.mes, c = m.cas || (m.cas = {}); c[k] = S.t; };
const OHEN = ['„Buben z pračky. Celý život prala špínu a teď pere zimu,“ řekne Kučera a nikdo se nesměje. Pak všichni.', 'Anička počítá světýlka na stropě. U tří set usnula.', 'Paní Kovářová plete a ani se nedívá na ruce. Dívá se do ohně a říká, že takhle to dělali vždycky.', 'Jeden člověk přikládá, druhý hlídá okno. Rozpis visí na rouře a už je ohmataný.', 'Pan Prokop natáhl hodiny a položil je na polici nad kamna. „Aby tu bylo něco, co jde,“ povídá.'];

/* ---------- lístky a výdej ---------- */
X.vydej = S => { const h = hod(S), d = day(S); return !!S.mes && !S.back && d >= 10 && (h >= 9 && h < 12 || h >= 14 && h < 17); };
X.lide = lide;
const davka = S => { const n = lide(S); return { cans: Math.max(1, Math.ceil(n * .7)), bread: Math.max(1, Math.ceil(n / 3)), candles: day(S) % 3 === 1 ? 1 : 0, m_mydl: day(S) % 7 === 4 ? 1 : 0 }; };
function pridel(S, rych) { const m = S.mes, q = davka(S), L = []; m.lis[day(S)] = 1; m.vyz = (m.vyz || 0) + 1; for (const [id, h] of [['cans', 'konzerva'], ['bread', 'chleba'], ['candles', 'svíčka'], ['m_mydl', 'mýdlo']]) if (q[id]) { if (S.mes.skok) { S.inv[id] = (S.inv[id] || 0) + q[id]; S.own[id] = S.inv[id]; } else dej(S, id, q[id]); L.push(h + (q[id] > 1 ? ' (' + q[id] + ')' : '')); } K.use(S, 'listek', 1); K.sfx(S, 'click'); if (!rych) K.say(S, 'Kleště cvaknou do lístku. Dnešní příděl: ' + L.join(', ') + '.'); return L; }
X.davka = davka; X.pridel = pridel;
/* kontaktní místo se od desátého dne mění na výdejnu */
X.kontakt = (S, m) => {
  const q = S.mes; if (!q || S.back || day(S) < 9) return m; const add = (l, fn, x) => m.opts.unshift(K.o(l, fn, x)), h = hod(S);
  if (day(S) >= 10) {
    m.title = 'Výdejna a kontaktní místo'; m.text = '„' + ROTNA[day(S) % ROTNA.length] + '“'; m.who = 'vojak';
    if (day(S) >= 15) add('Prohlédnout si plán dodávek proudu', () => { q.planv = 1; S.out.push({ k: 'planproudu' }); });
    if (!q.lis) add('Vyzvednout si přídělové lístky', () => { q.lis = {}; K.spend(S, 12, OUT); K.sfx(S, 'click'); K.note(S, 'Máme přídělové lístky. Každý den jedno políčko.'); K.say(S, 'Rotná vypisuje kartičku tiskacím písmem. „Jedno políčko, jeden den. Co propadne, to propadne.“'); S.out.push({ k: 'listek' }); });
    else { const mam = !!q.lis[day(S)], ceka = q.spol ? 12 : h < 10.5 || h > 14 && h < 15 ? 55 : 32; add(mam ? 'Dnešní příděl už máš' : 'Vystát frontu na příděl (asi ' + ceka + ' min)', () => { K.spend(S, ceka, OUT); if (S.end) return; pridel(S); S.out.push({ k: 'listek', nove: 1 }); }, mam || !X.vydej(S)); add('Podívat se na lístek', () => { S.out.push({ k: 'listek' }); });
      if (!q.spol && jeDum(S) && q.vyz > 1) add('Domluvit výdej pro celý dům najednou', () => { q.spol = 1; K.spend(S, 25, OUT); trust(S, 5); hs(S, 'food', 10); K.use(S, 'spolvyd', 1); K.deed(S, 'spolvyd', 'Domluvil(a) jsi, že si dům chodí pro příděl společně.', 9); K.say(S, 'Jeden seznam, dva lidi a sáňky. Místo dvaceti front jedna. Rotná poprvé zvedne koutek.'); }); }
    if (q.kam === 2 && !bylo(S, 'dvyd') && X.vydej(S)) add('Vyzvednout dřevo pro dům', () => { dnes(S, 'dvyd'); K.spend(S, 20, Object.assign({ moving: true }, OUT)); const v = S.inv.sled || S.pk.g_sane ? 40 : 18; q.drevo += v; S.P.energy = cl(S.P.energy - 5, 0, 100); K.sfx(S, 'thud'); K.say(S, v > 20 ? 'Čtyřicet kilo na sáňkách. Ke klubovně to jede skoro samo.' : 'Osmnáct kilo v náručí. Se sáňkami by toho bylo dvakrát tolik.'); });
    if (!uz(S, 'okol')) add('Zeptat se na školu v Lipové', () => { jednou(S, 'okol'); K.say(S, '„Dvě ulice na východ, tělocvična. Teplo, světlo, polévka a lékař, dvacet čtyři hodin. Kdo je starý, nemocný nebo má malé dítě, nemá co dělat v ledovém bytě.“', '', { w: 'vojak', n: 'Rotná Vránová' }); if (K.ob && K.ob.znam) K.ob.znam(S, 'skola'); K.note(S, 'Ve škole v Lipové je útočiště: teplo, jídlo, lékař a nabíjení.'); });
  }
  return m;
};
const ROTNA = ['Jméno, dům, lístek. Děkuji, další.', 'Konzervy došly včera, dneska je kroupová polévka a chleba. Zítra uvidíme.', 'Kdo má doma starého člověka, ať to řekne teď, ne až bude ležet.', 'Dřevo je na dům, ne na osobu. Domluvte se, kdo ho povezeme. Vezete.', 'Já vím, že je zima. Mně taky.', 'Kdo ztratí lístek, nedostane nový. Mám vás tu čtyři sta.', 'Neposlouchejte fronty, poslouchejte rozhlas. Fronta už dvakrát pohřbila premiéra.'];

/* ---------- co se dá dělat s proudem v bytě ---------- */
X.menu = (S, id, m) => {
  const q = S.mes; if (!q) return m; const add = (l, fn, x) => m.opts.push(K.o(l, fn, x)), top = (l, fn, x) => m.opts.unshift(K.o(l, fn, x)), on = q.on, h = hod(S), d = day(S);
  switch (id) {
    case 'breaker': if (d < 8 && !on) break; if (on) m.text = 'Byt bere ' + n0(X.odber(S)) + ' W. Povoleno je ' + LIM + ' W' + (X.nase(S) ? ', ale teď je na řadě šesté patro a smí se vařit.' : '.'); else if (d >= 15) m.text = 'Co necháš zapnuté, naskočí samo, až přijde proud.'; for (const k in SP) if (X.lze(S, k)) add((q.sp[k] ? 'Vypnout: ' : 'Zapnout: ') + SP[k][0] + ' (' + SP[k][1] + ' W)', () => { q.sp[k] = q.sp[k] ? 0 : 1; K.sfx(S, 'click'); }); break;
    case 'stove': if (on) { top('Uvařit na plotně velký hrnec (25 min, 1 800 W)', () => { const I = S.inv, k = ['potato', 'pasta', 'rice', 'm_mrke', 'cans', 'm_zeli', 'flour'].find(i => I[i] > 0); if (k) { I[k]--; } q.spor = S.t + 25; K.spend(S, 25, {}); if (!q.on) return K.say(S, 'V půlce vaření zhaslo. Těstoviny plavou ve vlažné vodě.', 'dul'); const P = S.P; P.food = cl(P.food + 46, 0, 100); warm(S, 24); mind(S, 7); S.inv.meal = (S.inv.meal || 0) + 2; S.own.meal = S.inv.meal; K.use(S, 'plotna', 1); K.sfx(S, 'sizzle'); K.say(S, 'Plný hrnec z normální plotny. Dvě porce jdou do krabičky na zítra.'); }, !['potato', 'pasta', 'rice', 'm_mrke', 'cans', 'm_zeli', 'flour'].some(i => S.inv[i] > 0) || (S.w.bottles + S.w.pot < 1 && K.flowHi(S) < .2));
      top('Ohřát hrnce vody a pořádně se vykoupat (30 min, 1 800 W)', () => { dnes(S, 'koupd'); q.spor = S.t + 30; S.w.bath = Math.max(S.w.bath, 25); K.spend(S, 30, {}); S.P.hyg = 100; warm(S, 34); mind(S, 16); K.use(S, 'koupel', 1); K.sfx(S, 'splash'); K.say(S, 'Pět hrnců a kousek vany teplé vody. Ponoříš se až po bradu a na chvíli je to obyčejný večer.', 'good'); }, bylo(S, 'koupd')); }
      if (!has(S, 'w_plech') && q.kam === 1 && !(q.kq || {}).p) add('Vytáhnout z trouby plech na pečení', () => { dej(S, 'w_plech'); K.sfx(S, 'slide'); K.say(S, 'Plech na vánoční cukroví. Do okna místo skla: udrží rouru a nechytí se rám.'); }); break;
    case 'kettle': if (on === 2) top('Uvařit vodu do termosky a do láhve k nohám (4 min, 1 900 W)', () => { q.spor = S.t + 4; K.spend(S, 4, {}); if (S.inv.thermos) S.tea = 4; S.hot = 240; K.use(S, 'konvm', 1); K.sfx(S, 'sizzle'); K.say(S, 'Čtyři minuty a máš teplo na celý večer. Nikdy předtím ti konvice nepřipadala rychlá.'); }, S.hot > 120 || S.w.bottles + S.w.pot < 1 && K.flowHi(S) < .2); break;
    case 'washer': if (on && !q.pr) m.text = 'Prázdný buben a vedle něj hromada prádla za všechny ty dny.'; if (on && !q.pr) top('Vyprat plnou pračku (50 min, 2 100 W)', () => { q.pr = { z: 50, jede: 1 }; K.sfx(S, 'click'); K.say(S, 'Buben se roztočil. Vydrží proud ještě padesát minut?'); }); else if (q.pr) { m.text = q.pr.jede ? 'Pere. Zbývá asi ' + n0(q.pr.z) + ' minut.' : 'Stojí uprostřed praní a v bubnu je dvacet litrů mydlinek.'; if (!q.pr.jede) top('Vyždímat prádlo ručně', () => { q.pr = null; K.spend(S, 35, {}); S.P.energy = cl(S.P.energy - 9, 0, 100); S.P.warm = cl(S.P.warm - 10, 0, 100); S.P.hyg = cl(S.P.hyg + 14, 0, 100); S.w.bath = Math.min(120, S.w.bath + 12); K.say(S, 'Ruce tě zebou až po lokty. Mydlinky jdou do vany, na splachování jsou jak dělané.'); }); }
      if (q.kam === 1 && !(q.kq || {}).b && !has(S, 'w_buben') && !q.obet) add('Vymontovat buben z vlastní pračky', () => { q.obet = 1; q.pr = null; dej(S, 'w_buben'); K.spend(S, 40, {}); K.use(S, 'obet', 1); K.sfx(S, 'nar'); K.say(S, 'Devět šroubů a jeden řemen. Tahle pračka už nikdy nic nevypere, ale možná zahřeje dvacet lidí.'); }); if (q.obet) { m.text = 'Skříň bez bubnu. Uvnitř visí řemen.'; m.opts = m.opts.filter(o => !/Vyprat|Vyždímat/.test(o.l)); } break;
    case 'm:pracka': if (q.kam === 1 && !(q.kq || {}).b && !has(S, 'w_buben')) add('Vymontovat buben z té rozbité', () => { dej(S, 'w_buben'); K.spend(S, 35, B0); K.sfx(S, 'nar'); K.use(S, 'obet', 0); K.say(S, 'Nerezový buben, samá dírka, deset kilo. Zvoní jako zvon, když do něj ťukneš.'); }); break;
    case 'elmer': if (on || S.t < q.jis) { m.text = S.t < q.jis ? 'Velká páčka domu ukazuje dolů. Vedle visí Filipův papírek: „Nejdřív vypnout sporáky, potom nahodit!“' : 'Kolečka se točí jako o závod. Dům smí brát pětadvacet kilowattů.'; if (S.t < q.jis) top('Obejít patra, ať vypnou sporáky, a nahodit hlavní jistič', () => { K.spend(S, 8, Object.assign({ moving: true }, B0)); X.nahod(S); }); } break;
    case 'board': if (d >= 15) top('Prohlédnout si plán dodávek proudu', () => { q.planv = 1; S.out.push({ k: 'planproudu' }); }); if (S.hs && S.org.plans >= 4 && d >= 9) add(q.auto ? 'Vzít si rozpis služeb zpátky' : 'Svěřit rozpis služeb Kučerovi a Sedlákovi', () => { q.auto = q.auto ? 0 : 1; K.sfx(S, 'take'); K.say(S, q.auto ? 'Kučera bere tužku, účetní Sedlák pravítko. Rozpis poběží i bez tebe a každý dostane den volna.' : 'Tužka je zase tvoje.'); }); break;
    case 'bed': case 'sofa': if (d >= 9 && off(S) && !on) add('Prožít den podle plánu', () => { S.out.push({ k: 'denplan' }); }, !(h >= 5 && h < 13)); break;
    case 'club': { const k = q.kam === 2; if (off(S) && d >= 9) add('Lehnout si na matraci mezi ostatní', () => { q.spim = 'klub'; q.spi = (q.spi || 0) + 1; K.use(S, 'spolspani', 1); S.out.push({ k: 'sleep', kde: 'klub' }); }, !(h > 18 || h < 7) || !k && !q.noc); if (k) m.text = X.hori(S) ? 'Buben v rohu žhne a hází po stěnách světýlka. Je tu ' + n0(X.tklub(S)) + ' °C a voní to kouřem a ponožkami.' : 'Kamna z bubnu vyhasla. Pořád je tu líp než v bytě.'; break; }
  }
  return m;
};
/* rozhovory: kde se seženou díly a hlásič */
X.hovor = (S, k, o) => {
  const q = S.mes; if (!q || !off(S)) return; X.znovu(S, k, o);
  if (k === 'p0/0' && q.kam === 1 && !(q.kq || {}).r && !has(S, 'w_roura')) o('Zeptat se na rouru ke kamnům', () => { dej(S, 'w_roura'); pri(S, k, 6); K.sfx(S, 'thud'); N.rekni(S, k, '„Dva metry nerezu a koleno. Zbylo mi to z restaurace a žena to chtěla vyhodit.“ Odfoukne prach. „A do okna plech, ne prkno, jinak vám chytne celej rám.“'); });
  if (k === 'p8/1' && (q.kam === 1 || q.kam === 2) && !q.co) o('Poprosit ho o kontrolu kamen a hlásič', () => { q.co = 1; K.spend(S, 15, B0); pri(S, k, 8); K.use(S, 'hlasic', 0); K.sfx(S, 'click'); N.rekni(S, k, '„Hlásič vám půjčím, ale visí metr od kamen a nikdo na něj nevěší ponožky.“ Pak ukáže na okno: „A tahle škvíra zůstane otevřená. I kdyby padaly trakaře.“'); });
};

/* ---------- škola v Lipové ----------
   teplo, světlo z centrály, lehátka, polévka, sprcha a lékař; kdo tam spí, tomu hlídá byt dům */
X.tskola = () => 19;
const SKO = {
  stul: S => { const q = S.mes, n = q.sk || (q.sk = { n: 0, noc: 0 }), O = [], o = (l, fn, x) => O.push(K.o(l, fn, x));
    if (!n.zap) o('Zapsat se na příchod', () => { n.zap = 1; K.spend(S, 6, B0); K.note(S, 'Ve škole v Lipové mám lehátko číslo 41.'); K.say(S, '„Lehátko čtyřicet jedna, u žebřin. Boty si prosím očistěte o rohož, ty parkety mi jednou někdo bude počítat.“', '', { w: 'reditelka', n: 'Ředitelka Benešová' }); });
    o('Nabídnout pomoc na noční službě', () => { n.noc++; n.nocd = day(S); K.spend(S, 420, B0); S.P.energy = cl(S.P.energy - 22, 0, 100); mind(S, 10); fear(S, -4); K.use(S, 'nocni', 1); K.deed(S, 'nocni', 'Sloužil(a) jsi ve škole noční službu mezi lehátky.', 14); if (S.end) return; K.say(S, NOCNI[(n.noc - 1) % NOCNI.length]); }, !(hod(S) >= 20) || S.P.energy < 25 || n.nocd === day(S));
    const zde = Object.keys(N.OS).filter(k => N.st(S).os[k].pryc === 'skola'); if (zde.length && !bylo(S, 'sknav')) o('Navštívit sousedy, kteří tu bydlí', () => { dnes(S, 'sknav'); K.spend(S, 25, B0); mind(S, 9); for (const k of zde) pri(S, k, 6); K.say(S, zde.includes('novotny') ? 'Pan Novotný postavil koleje kolem celé žíněnky a výpravčí má devět pomocníků. „Tady je tepleji než v depu,“ hlásí.' : 'Sedíte na kraji lehátka a jíte jablko na třetiny. Ptají se na dům, jako by byli na druhém konci světa.'); });
    o('Zeptat se, co je potřeba', () => { K.say(S, POTREB[day(S) % POTREB.length], '', { w: 'reditelka', n: 'Ředitelka Benešová' }); }); return { title: 'Stůl u vchodu', text: 'Ředitelka Benešová má na krku píšťalku a před sebou sešit se jmény. Lehátek je obsazeno ' + X.obsaz(S) + ' ze dvou set, většina ve třídách nahoře.', opts: O }; },
  luzko: S => ({ title: 'Lehátko 41', text: 'Skládací lehátko, dvě deky a cedulka na provázku. Vedle někdo tiše chrápe do rytmu centrály.', opts: [K.o('Lehnout si a usnout', () => { S.mes.spim = 'skola'; S.mes.skn = (S.mes.skn || 0) + 1; K.use(S, 'skolau', 1); S.out.push({ k: 'sleep', kde: 'skola' }); }, !(hod(S) > 18 || hod(S) < 7) || !(S.mes.sk && S.mes.sk.zap))] }),
  caj: S => ({ title: 'Várnice', text: 'Kroupová polévka, chleba a čaj, do kterého někdo spravedlivě rozdělil pytel cukru.', opts: [K.o('Vzít si polévku a chleba', () => { dnes(S, 'skjid'); K.spend(S, 15, B0); S.P.food = cl(S.P.food + 36, 0, 100); S.P.water = cl(S.P.water + 14, 0, 100); warm(S, 22); K.sfx(S, 'eat'); K.say(S, 'Lžíce cinkají o plech, celá škola jí najednou. Zní to skoro jako jídelna o velké přestávce.'); }, bylo(S, 'skjid')), K.o('Nalévat hodinu ostatním', () => { dnes(S, 'sknal'); K.spend(S, 60, B0); mind(S, 9); S.P.energy = cl(S.P.energy - 5, 0, 100); fear(S, -2); K.use(S, 'nalev', 1); K.say(S, 'Naběračka, úsměv, další. Kluk v červené čepici si přijde čtyřikrát a pokaždé tvrdí, že je bratr toho předtím.'); }, bylo(S, 'sknal'))] }),
  sprcha: S => ({ title: 'Sprchy', text: 'Na dveřích visí papír: „Pět minut, teplá, pořadí podle lístku. Mýdlo nekrást, je na řetízku.“', opts: [K.o('Vystát frontu a osprchovat se', () => { S.mes.spr = day(S); K.spend(S, 35, B0); S.P.hyg = 100; warm(S, 30); mind(S, 18); K.use(S, 'sprchas', 1); K.sfx(S, 'splash'); K.say(S, 'Teplá voda shora. Po ' + n0(S.t / 1440) + ' dnech. Stojíš a necháš si ji těch pět minut téct jenom na zátylek.', 'good'); }, S.mes.spr && day(S) - S.mes.spr < 3)] }),
  zas: S => ({ title: 'Nabíjecí stůl', text: 'Dvacet telefonů ve třech prodlužovačkách. U každého lísteček se jménem.', opts: [K.o('Nechat nabít telefon a svítilnu', () => { K.spend(S, 40, B0); S.phone.bat = 100; if (S.inv.torch) S.inv.torchBat = 100; S.laptop = Math.min(100, (S.laptop || 0) + 40); K.use(S, 'nabm', 0); K.sfx(S, 'msg'); K.say(S, 'Lísteček se tvým jménem a sto procent. Kluk u stolu si vede evidenci přesnější než banka.'); }, S.phone.bat > 90)] }),
  lek: S => ({ title: 'Ošetřovna za plentou', text: 'Za bílými plentami má doktor Šimek tři postele, stolek a krabici od banánů plnou léků.', opts: [K.o('Nechat se prohlédnout', () => { dnes(S, 'sklek'); K.spend(S, 30, B0); S.P.health = cl(S.P.health + 22, 0, 100); S.flags.sick = 0; K.say(S, S.P.water < 40 ? '„Pijete málo. Všichni pijí málo, protože se bojí jít na záchod.“' : S.P.warm < 45 ? '„Prsty vidím, ty vám zůstanou. Ale rukavice nosit i doma.“' : '„Na to, kde jste byl(a), jste zdravý jako řípa. Spěte víc a mějte koho poslouchat.“', '', { w: 'doktor', n: 'Doktor Šimek' }); }, bylo(S, 'sklek')), K.o('Darovat lékárničku', () => { vem(S, 'aid'); mind(S, 8); trust(S, 2); K.use(S, 'darlek', 1); K.deed(S, 'darlek', 'Daroval(a) jsi lékárničku ošetřovně ve škole.', 7); K.say(S, 'Obvazy, náplasti, nůžky. „Tohle mi vydrží do soboty,“ počítá doktor. „To je skoro luxus.“', '', { w: 'doktor', n: 'Doktor Šimek' }); }, !has(S, 'aid'))] }),
  zed: S => { const q = S.mes; q.zedn = q.zedn || 0; return { title: 'Zeď vzkazů', text: zedText(S, day(S) + q.zedn), opts: [K.o('Číst dál', () => { q.zedn++; K.sfx(S, 'page'); }), K.o('Připíchnout vlastní vzkaz', () => { jednou(S, 'vzkaz'); mind(S, 6); K.use(S, 'zedv', 1); K.sfx(S, 'take'); K.note(S, 'Na zdi ve škole visí můj vzkaz: kde jsme a že jsme v pořádku.'); K.say(S, 'Jméno, dům, patro a jedna věta: jsme v pořádku a máme kamna. Napsat to rukou trvá dýl a znamená to víc.'); }, uz(S, 'vzkaz'))] }; },
  deti: S => ({ title: 'Dětský koutek', text: 'Žíněnky jsou moře, kostky hrad a pravidla se mění každých pět minut.', opts: [K.o('Hrát s dětmi na honěnou', () => { dnes(S, 'skdet'); K.spend(S, 25, Object.assign({ moving: true }, B0)); mind(S, 12); warm(S, 10); S.P.energy = cl(S.P.energy - 6, 0, 100); K.use(S, 'honena', 1); K.say(S, 'Pravidlo číslo jedna: kdo stojí na žíněnce, je ze zlata. Pravidlo číslo dvě vymyslí ten, kdo prohrává.'); }, bylo(S, 'skdet'))] })
};
const NOCNI = ['Půl druhého sta lidí dýchá v jedné škole. Ve tři ráno podáš vodu paní, která se bála zeptat, v pět zabalíš dítě, které se odkopalo. Ráno ti ředitelka podá ruku.', 'Kolem půlnoci se někomu udělalo zle, ve dvě hledáš plyšového psa, ve čtyři ho najdeš pod lavičkou. V šest se rozsvítí a nikdo neví, že ses celou noc nezastavil(a).', 'Starý pán nemůže spát a do rána ti vypráví, jak se jezdilo se dřevem v sedmačtyřicátém. Ve čtyři usnul uprostřed věty.'];
const POTREB = ['„Ponožky. Nikdo nemyslí na ponožky. A trpělivost, tu taky.“', '„Kdo umí tišit děti po desáté večer, má u mě medaili.“', '„Někdo na noční službu. Učitelé už spí ve stoje.“', '„Karty, knížky, cokoli. Lidé snesou hlad líp než nudu.“'];
const ZED = ['„Hledám bratra Karla Dudu, šofér, naposledy Plzeňská. Jsem tady, lehátko 112. Marie.“ Pod tím cizí rukou: „Karel vozí pro armádu chleba, řekl jsem mu to!“', '„Kdo má modrou dětskou čepici s bambulí, měl by ji vrátit Tomíkovi, 5 let, protože pořád brečí.“ Čepice visí vedle na špendlíku.', '„Děkuji neznámému pánovi, který mě nesl tři patra. Kovářská 8, paní s holí.“', '„Vyměním dvě hodiny doučování matematiky za cokoli s čokoládou.“', '„Narodila se nám v tělocvičně holčička! 3,2 kg. Jmenuje se Světlana, jak jinak.“ Kolem dokola podpisy celé směny.', '„Jsme u babičky v Lhotě. Tati, přijeď, až to půjde. Klíče jsou tam, kde vždycky.“', '„Zapisuji počasí od prvního dne. Kdo chce čísla, lehátko 77, Ota.“', '„Hledám někoho na šachy, kdo neumí moc dobře.“'];
const zedText = (S, i) => { const L = ZED.filter(x => !/Světlana/.test(x) || day(S) >= 18); return L[i % L.length]; };
X.obsaz = S => { const d = day(S); return d < 10 ? 60 : d < 13 ? 121 + d * 2 : d < 18 ? 187 + (d % 3) * 4 : d < 24 ? 164 - (d - 18) * 9 : 92 - (d - 24) * 12; };
X.skolaOn = S => !!S.mes && !S.back && day(S) >= 10 && day(S) < 28;
X.boz = (S, id) => id === 'boz:snih' || id === 'boz:vuz' ? (root.Bozena.zaber(S, id.slice(4)), null) : root.Bozena.menu(S, id);
X.skola = (S, a) => SKO[a] ? X.skolaOn(S) ? SKO[a](S) : { title: 'Tělocvična', text: day(S) < 10 ? 'Tělocvična je zamčená a tmavá.' : 'Prázdná tělocvična. Na parketách zbyly bílé čtverce tam, kde stála lehátka.', opts: [] } : null;

/* od šestadvacátého dne jede v hodinách proudu i teplárna; do vypuštěných trubek se musela nejdřív pustit voda */
X.teplo = (S, dt) => { const m = S.mes; if (!off(S) || !m.on) return; if (m.on === 1) S.temp += (15 - S.temp) * dt / 900; else if (day(S) >= 26 && S.temp < 18) S.temp += (18 - S.temp) * dt / (m.prask ? 1500 : 620); };

/* ---------- teplo tam, kde hráč zrovna je ---------- */
X.vzduch = (S, env) => { if (!S.mes || !off(S)) return null; if ((env.store || S.store) === 'skola') return X.skolaOn(S) ? X.tskola(S) : null; if (S.klub || env.klub) return X.tklub(S); return null; };

X.bind = k => { K = k; W = K.week; N = K.sou; ST = K.street; T = K.talk; X.deje(X.kit); X.hovory(K, T); };
X.kit = { cl, n0, D, off, day, hod, B0, OUT, mind, warm, trust, fear, hs, has: (...a) => has(...a), dej: (...a) => dej(...a), vem: (...a) => vem(...a), pri: (...a) => pri(...a), choice: (...a) => choice(...a), safe, dnes, bylo, jednou, uz, jeDum, lide, get K() { return K; }, get W() { return W; }, get N() { return N; }, get ST() { return ST; }, get T() { return T; } };
root.Mesic = X; if (typeof module !== 'undefined') { require('./bozena.js'); require('./mesic_deje.js'); require('./mesic_hovory.js'); module.exports = X; }
})(typeof window !== 'undefined' ? window : globalThis);
