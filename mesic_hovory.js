/* Měsíční varianta: o čem se mluví po druhém týdnu. Pozdravy, na co se dá zeptat a na co se zeptají oni tebe.
   Přidává se do rozhovorů v rozhovor.js; pole odpovědí jsou podle povahy (vlídná, ironická, ustaraná, stručná). */
(function (root) {
'use strict';
const X = root.Mesic || {}; let K, T;
const den = S => K.day(S), mind = (S, v) => { S.P.mind = Math.max(0, Math.min(100, S.P.mind + v)); }, trust = (S, v) => { S.trust = Math.max(0, Math.min(100, S.trust + v)); };
const NE = /^(kid|p10\/0|fire2|standa|zdenav|guest|denis|mama|vojak|vesta)/, je = (S, k, a, b) => !!S.mes && K.nouze(S) && !NE.test(k) && den(S) >= a && den(S) <= (b || 99);
const lip = v => (S, p, k) => { mind(S, v); T.bump(S, k, 2); };

X.TEMA = [
  { k: 'm_tyd', w: 8.6, q: 'Zeptat se, jestli vydrží ještě týdny', c: (S, p, k) => je(S, k, 8, 11), f: lip(2), a: ['„Včera jsem si poplakal(a) a ráno jsem šel(a) pro vodu. Tak nějak to asi bude celé.“', '„První týden byl dobrodružství. Teď už je to zaměstnání, jenom bez výplaty.“', '„Neříkejte to číslo nahlas, prosím. Já počítám jenom do zítřka.“', '„Vydržíme. Jinou možnost nám nikdo nenabídl.“'] },
  { k: 'm_lis', w: 8.1, q: 'Zeptat se, jak vycházejí s přídělem', c: (S, p, k) => je(S, k, 11, 21), f: lip(2), a: ['„Jednu konzervu rozdělím na oběd a na večer. A kousek schovám pro toho, kdo zrovna zaklepe.“', '„V pondělí kroupy, v úterý kroupy a ve středu překvapení: kroupy se solí.“', '„Půlku chleba si schovávám na zítra. Každý den. Co kdyby zítra nepřijeli?“', '„Do tašky, domů, sníst. Stačí to.“'] },
  { k: 'm_mraz', w: 8.4, q: 'Zeptat se, jak přečkali noc', c: (S, p, k) => je(S, k, 12, 21), f: lip(2), a: ['„Pod třemi peřinami a všichni v jedné posteli. Takhle jsme u sebe nebyli roky.“', '„Ráno jsem rozbíjel(a) led ve sklenici na zuby. Doma mám konečně bar s ledem.“', '„Skoro nespím. Poslouchám, jestli všichni dýchají, a počítám je i dvakrát za noc.“', '„V čepici. Ráno jsme vstali všichni. Víc nepotřebuju.“'] },
  { k: 'm_prou', w: 8.5, q: 'Zeptat se, co stihnou, když jde proud', c: (S, p, k) => je(S, k, 16, 26) && S.mes.dod > 0, f: lip(3), a: ['„Nejdřív vodu do termosek. A pak si všichni sedneme pod lampu a jen tak koukáme.“', '„Mám na to seznam. Prvním bodem je najít ten seznam.“', '„Pořád koukám na hodinky a bojím se cokoli zapnout, aby zase nevypadl celý dům.“', '„Nabít, uvařit, vypnout. V tomhle pořadí.“'] },
  { k: 'm_klub', w: 8.3, q: 'Zeptat se, jak se spí v klubovně', c: (S, p, k) => je(S, k, 11, 26) && T.HOUSE.test(k) && (S.mes.kam === 2 || !!S.mes.noc), f: lip(3), a: (S, p, k) => k === 'p6/1' ? '„Teplo je. Kolena to přežijou.“' : T.tem(k) === 2 && S.mes.kam === 2 && !S.mes.co ? '„Spím na půl oka. U těch kamen pořád chybí hlásič a nikdo to neřeší.“' : ['„Dvacet lidí a jeden chrápe. Zvláštní je, že když přestane, všichni se vzbudíme.“', '„Deset let jsme se s Beranem nezdravili. Teď vím, že mluví ze spaní, a to o holubech.“', S.mes.kam === 2 ? '„Třikrát za noc vstanu a zkontroluju hlásič. Pokaždé svítí a já stejně zase vstanu.“' : '„Skoro nespím. Poslouchám, jestli všichni dýchají, a počítám je i dvakrát za noc.“', '„Teplo je. Kolena to přežijou.“'] },
  { k: 'm_skola', w: 7.9, q: 'Zeptat se na školu v Lipové', c: (S, p, k) => je(S, k, 11, 25), f: (S, p, k) => { S.flags.kSkola = 1; lip(2)(S, p, k); }, a: ['„Byl(a) jsem tam pomáhat s polévkou. Dvě stě lidí a ředitelka si pamatuje všechna jména.“', '„Po letech zase spát v tělocvičně. Tentokrát mě tam aspoň nikdo nehoní kolem.“', '„Prý tam zase někdo kašle. Nevím, jestli je horší zima, nebo chřipka.“', '„Teplo, polévka, doktor. Kdo je na tom špatně, ať jde hned.“'] },
  { k: 'm_tani', w: 8.7, q: 'Zeptat se, jak snášejí oblevu', c: (S, p, k) => je(S, k, 22, 26), f: lip(3), a: ['„Celou noc to kapalo. Nejhezčí zvuk za celý měsíc.“', '„Nejdřív jsme se báli, že zmrzneme, a teď, že se utopíme. Pestrá zima.“', '„Až to roztaje, uvidíme, co všechno leží pod tím sněhem. Já se na to dívat nechci.“', '„Voda teče dolů. Tak ať neteče do sklepa.“'] },
  { k: 'm_necha', w: 8.8, q: 'Zeptat se, co jim z toho měsíce zůstane', c: (S, p, k) => je(S, k, 25), f: lip(4), a: ['„Nedělní oběd dole u stolu. Už jsme se domluvili, i kdyby svítilo celé město.“', '„Budík na kličku a nedůvěra k výtahům.“', '„Vždycky budu mít doma vodu. Vždycky. Ten zvuk, jak kohoutek jenom zasyčí, už nechci slyšet.“', '„Sekera a pár telefonních čísel na papíře.“'] },
  { k: 'm_pers', w: 8, q: 'Zeptat se, co jim na tom vadí nejvíc', c: (S, p, k) => je(S, k, 12) && T.rel(S, k) >= 48, f: (S, p, k) => { mind(S, 6); T.bump(S, k, 6); S.tk.deep = (S.tk.deep || 0) + 1; }, a: (S, p, k) => X.SVER[T.hash(k + 'm') % X.SVER.length] }
];
X.SVER = ['„Dneska mám narozeniny. Nikomu jsem to neřekl(a). Tak to říkám vám.“', '„Kocour mi utekl třetí den. Každý večer na něj volám z okna. Lidi si zvykli a někdy volají se mnou.“', '„Přestal(a) jsem kouřit. Ne že bych chtěl(a). Došly.“', '„Ve frontě jsem potkal(a) člověka, kterému patnáct let dlužím omluvu. Stáli jsme vedle sebe hodinu a zase jsem mlčel(a).“', '„Naučil(a) jsem se štípat dříví. U nás v kanceláři by tomu nikdo nevěřil.“', '„Vždycky jsem si říkal(a), že nikoho nepotřebuju. Včera mi tři lidi přinesli polévku.“', '„Zapomínám, jaké mám doma barvy. Za světla jsem ve frontě a doma jsem potmě.“', '„Psal(a) jsem si deník. Devátý den došla tužka a bylo mi to líto víc než ten mráz.“'];

/* na co se zeptají oni: každá povaha má svou otázku */
X.OTAZKY = [
  { k: 'm_kde', c: (S, p, k) => je(S, k, 11, 26) && T.HOUSE.test(k) && T.tem(k) === 0, x: '„A vy spíte ještě nahoře v bytě?“', o: [
    ['Ano, pod všemi dekami', () => '„Tak to vám donesu ještě jednu. A dolů můžete přijít kdykoli, místo se najde.“', 5, S => mind(S, 4)], ['Dole, s ostatními', () => '„To jsem rád(a). Jednomu člověku je zima víc než dvaceti.“', 5, S => { mind(S, 3); trust(S, 1); }], ['To je moje věc', () => '„Nezlobte se. Jen jsem se bál(a), že nahoře zůstal někdo sám.“', -3]] },
  { k: 'm_ucet', c: (S, p, k) => je(S, k, 12) && T.tem(k) === 1, x: '„Co uděláte, až vám přijde účet za elektřinu?“', o: [
    ['Zarámuju si ho', () => '„Já taky. Pověsím ho vedle svatební fotky.“', 4, S => mind(S, 5)], ['Zaplatím a poděkuju', () => '„Poděkovat složence. Vidíte, kam jsme to dopracovali.“', 3, S => mind(S, 3)], ['Budu chtít slevu', () => '„Měsíc tmy za polovic. To zní fér.“', 3, S => mind(S, 3)]] },
  { k: 'm_konec', c: (S, p, k) => je(S, k, 11, 25) && T.tem(k) === 2, x: '„Myslíte, že to jednou opravdu skončí?“', o: [
    ['Ano. Opravují to ve dne v noci', () => '„Říkejte to častěji, prosím. Vám to věřím.“', 6, S => { mind(S, 4); S.fear = Math.max(0, S.fear - 1.5); }], ['Nevím. Ale zítra se uvidíme', () => '„To mi stačí. Zítra se uvidíme.“', 6, S => mind(S, 5)], ['Radši počítejte s nejhorším', () => '„To dělám celý život. Teď jsem chtěl(a) slyšet něco jiného.“', -2, S => mind(S, -2)]] },
  { k: 'm_nosit', c: (S, p, k) => je(S, k, 10, 25) && T.HOUSE.test(k) && T.tem(k) === 3 && S.mes.kam === 2 && S.mes.drevo < 90 && S.P.energy > 25, x: '„Máte volné ruce? Potřebujeme nanosit dřevo do klubovny.“', o: [
    ['Jdu s vámi', () => '„Dobře. Dvě cesty a je to.“', 7, S => { K.spend(S, 25, { place: 'building', moving: true }); S.mes.drevo += 14; S.P.energy = Math.max(0, S.P.energy - 7); S.P.warm = Math.min(100, S.P.warm + 6); trust(S, 2); K.sfx(S, 'thud'); K.deed(S, 'nosit', 'Pomohl(a) jsi nanosit dřevo do klubovny.', 4); }], ['Dneska už nemůžu', () => '„Tak zítra. Dřevo neuteče.“', 0], ['Ať to udělá někdo jiný', () => '„To přede mnou říkali tři.“', -4]] }
];

/* první pozdrav v každém novém období */
X.POZDRAV = [[8, 10, ['„Tak znova od začátku. Aspoň už víme, kde stojí cisterna.“', '„Repríza. A to jsem si na první díl ani nekoupil(a) lístek.“', '„Já už to znova nedám. Dám, ale musel(a) jsem to říct nahlas.“', '„Týdny, říkali. Dobře. Tak týdny.“']],
  [12, 15, ['„Pojďte blíž, ve dvou je tepleji.“', '„Dneska mi přimrzl klíč k rukavici. Nosím ho jako přívěsek.“', '„Máte čepici? Dobře. A druhou? Taky dobře.“', '„Mrzne. Nestůjte na místě.“']],
  [16, 21, ['„Těším se na náš proud jako děti na Ježíška.“', '„Dobrý den. Tedy podle rozpisu spíš dobrou noc.“', '„Viděl(a) jste rozpis? Umím ho nazpaměť a stejně se na něj chodím dívat.“', '„Kdy jdeme na řadu?“']],
  [22, 25, ['„Kape to! Slyšíte? Ono to kape!“', '„Jaro. O dva měsíce dřív a po kotníky ve vodě.“', '„Hlavně ať to neteče do sklepa.“', '„Taje. Konečně.“']],
  [26, 99, ['„Včera jsem si jen tak rozsvítil(a). A zhasl[a]. A zase rozsvítil[a].“', '„Proud půl dne v kuse. Na tohle se zvyká podezřele rychle.“', '„Ještě nic nevyhazujte, ano? Pro jistotu.“', '„Skoro jako dřív.“']]];
X.pozdrav = (S, k, p) => { const i = je(S, k, 8) ? X.POZDRAV.findIndex(q => den(S) >= q[0] && den(S) <= q[1]) : -1; if (i < 0 || (p.a.mpz || 0) > i) return null; p.a.mpz = i + 1; return X.POZDRAV[i][2]; };
/* Kučera: nápad s kamny se dá vzít zpátky */
X.znovu = (S, k, o) => { const m = S.mes; if (k !== 'kucera' || !m || !(m.kam < 1) || !je(S, k, 10, 25)) return; o('Vrátit se k nápadu s kamny do klubovny', () => { T.bump(S, k, 6); root.Sousede.rekni(S, k, '„Já věděl, že vás ta zima přesvědčí. Místo u okna mám pořád vyznačené.“'); X.kamna(S); }); };

X.hovory = (kit, talk) => { K = kit; T = talk; if (!T.TOP.some(q => q.k === 'm_tyd')) { T.TOP.push(...X.TEMA); T.ASK.push(...X.OTAZKY); } };
if (typeof module !== 'undefined') module.exports = X;
})(typeof window !== 'undefined' ? window : globalThis);
