/* Večer čtyřiadvacátého dne jede po hlavní silnici kolem domu náhradní transformátor Božena.
   Tady jsou jen pravidla: kde zrovna je, kdy stojí, kdo pomáhá a co se dá u silnice dělat. Obraz je v bozena3d.js. */
(function (root) {
'use strict';
const X = {}, DEN = 24, OD = 186, KON = -236, RYCH = 8.6, cl = (v, a, b) => Math.max(a, Math.min(b, v)); let Q, K;
const OUT = { place: 'outside' }, MO = { place: 'outside', moving: true };
/* x závěje, x auta v cestě, osa silnice, délka celého konvoje */
X.ZAVEJ = 46; X.VUZ = -8; X.Z = 27.1; X.DEL = 61.6;
const D = (d, h) => (d - 1) * 1440 + h * 60 - 1062; X.ZAC = D(DEN, 20.3);
const PR = { w: 'predak', n: 'Předák konvoje' }, RI = { w: 'ridicb', n: 'Řidič tahače' }, IV = { w: 'ivana', n: 'Reportérka Ivana' };
const mind = (S, v) => Q.mind(S, v), warm = (S, v) => Q.warm(S, v), trust = (S, v) => Q.trust(S, v), hs = (S, k, v) => Q.hs(S, k, v), en = (S, v) => { S.P.energy = cl(S.P.energy + v, 0, 100); }, say = (S, x, k, o) => K.say(S, x, k, o);
/* b.st: 0 čeká se, 1 jede, 2 projela; b.x = čelo tahače; snih a vuz = kolik překážky zbývá; bliz a pred hlásí obraz */
X.b = S => S.mes && S.mes.boz || null;
X.jede = S => { const b = X.b(S); return !!b && b.st === 1 && !S.back; };
X.stoji = b => !b || b.st !== 1 ? 0 : b.x <= X.ZAVEJ + 13 && b.snih > 0 ? 1 : b.x <= X.VUZ + 13 && b.vuz > 0 ? 2 : b.pred ? 3 : 0;
/* pozvaný dům stojí ten večer u silnice */
X.venku = S => { const b = X.b(S); return !!b && !!b.dum && !S.back && (b.st === 1 || b.st === 0 && S.t > X.ZAC - 12 || b.st === 2 && S.t < (b.t2 || 0) + 15); };
/* rychlost hry, když je hráč u toho */
X.tempo = S => { const b = X.b(S); return b && b.st === 1 && !S.back ? b.bliz ? 8 : b.okno ? 10 : 20 : 0; };
/* rychlost konvoje v metrech za skutečnou vteřinu */
X.V = S => RYCH * X.tempo(S) / 60;
/* vlastní auto odstavené na hlavní silnici odtlačí ke kraji */
function uhni(S) { const L = [S.car].concat(Object.values(S.vs || {})); let k = 0; for (const r of L) if (r && r.x !== undefined && !(r === S.car && r.in) && Math.abs(r.z - X.Z) < 3.4 && r.x > KON - 8 && r.x < OD + 80) { r.z = 22.5; if (Math.abs(r.x - X.VUZ) < 5.4) r.x = X.VUZ - 5.8; r.yaw = Math.cos(r.yaw + Math.PI / 2) > 0 ? -Math.PI / 2 : Math.PI / 2; k = 1; } if (k) say(S, 'Tvoje auto stálo Boženě v cestě. Chlapi s lopatami ho odtlačili ke kraji.', 'dul'); }

X.tik = (S, dt, env) => {
  const m = S.mes; if (!m || S.back || S.t < X.ZAC - 200) return; const b = m.boz || (m.boz = { st: 0, x: OD, snih: 1, vuz: 1 }); if (b.st === 2) return; const venku = env && env.place === 'outside';
  if (!b.st) {
    if (S.t < X.ZAC) return; b.st = 1; b.t0 = S.t; uhni(S); const spi = env && env.sleeping; if (spi && b.jdu) K.wake(S);
    if (!spi || b.jdu) { K.sfx(S, 'houkz'); say(S, venku ? 'Od náměstí se po hlavní silnici sunou oranžová světla. Před nimi jdou lidé s lopatami.' : 'Okna tiše drnčí. Od náměstí se po hlavní silnici sunou oranžová světla a před nimi jdou lidé s lopatami.', 'dul'); }
  }
  for (let z = dt; z > 0 && b.st === 1; z -= 1) {
    const q = Math.min(1, z), st = X.stoji(b); if (st !== (b.s0 || 0)) { b.s0 = st; if (b.bliz) { if (st === 1) say(S, '„Stát! Závěj! Lopaty dopředu!“', '', PR); else if (st === 2) { say(S, '„Stát! To auto stojí metr ve vozovce a klíče nikdo nemá. Kdo má ruce, sem!“', '', PR); } else if (st === 3) { b.tr = (b.tr || 0) + 1; K.sfx(S, 'houkz'); say(S, b.tr % 2 ? '„Uhněte od tahače! Dvě stě tun nezastavím na pětníku!“' : '„Vážně. Zkuste se vyfotit ze strany.“', '', PR); } } }
    if (st === 1) { b.snih = Math.max(0, b.snih - q / 17); if (!b.snih) volno(S, b, b.p1); } else if (st === 2) { b.vuz = Math.max(0, b.vuz - q / 15); if (!b.vuz) volno(S, b, b.p2); } else if (!st) b.x -= RYCH * q;
    if (b.bliz) b.byl = 1; if (b.x <= KON) konec(S, b);
  }
};
function volno(S, b, p) { if (!b.bliz) return; K.sfx(S, 'houkz'); say(S, p ? '„Volno! Děkuju, lidi. Jedem!“' : '„Volno! Jedem!“', '', PR); }
function konec(S, b) {
  b.st = 2; b.pred = 0; b.t2 = S.t; const p = (b.p1 || 0) + (b.p2 || 0); if (!b.byl && b.videl) { K.note(S, 'Díval(a) jsem se z okna, jak kolem domu krokem projíždí Božena.'); mind(S, 5); K.use(S, 'bozenav', 1); return; } if (!b.byl) { K.note(S, 'Večer projela kolem domu Božena, dvě stě tun mědi a oleje. Neviděl(a) jsem ji.'); return; }
  mind(S, 9); trust(S, b.dum ? 5 : 2); K.note(S, 'Kolem domu projela Božena. Krokem, s lucernami.' + (b.vz === undefined ? '' : ' Jede na ní můj vzkaz.')); K.use(S, 'bozenav', 1); if (p >= 3) K.deed(S, 'bozena', 'Pomohl(a) jsi Boženě projet kolem domu.', 12);
  say(S, 'Světla mizí za poslední lampou a dunění je pořád slabší. Nikomu se nechce domů. ' + (b.dum ? 'Někdo zhasne lucernu, a pak si to rozmyslí a zase ji rozsvítí.' : 'Lidé stojí u silnice a dívají se tam, kde už nic není.'), 'good');
}

/* práce rukama: každý stisk je jeden záběr */
X.zaber = (S, co) => {
  const b = X.b(S); if (!X.jede(S)) return; const st = X.stoji(b), lop = S.inv.spade > 0 || S.inv.shovel > 0;
  if (S.P.energy < 6) return say(S, 'Ruce už neposlouchají. Ať to doděla někdo jiný.', 'no');
  if (co === 'snih') { if (!(b.snih > 0)) return; b.snih = Math.max(0, b.snih - (lop ? .075 : .055)); b.p1 = (b.p1 || 0) + 1; en(S, -1.1); warm(S, 1.2); K.sfx(S, 'kopz'); if (b.p1 === 1) say(S, lop ? 'Zabereš a vedle tebe zabere padesát dalších lidí.' : 'Někdo ti beze slova podá lopatu a sám kope dál prknem.'); if (!b.snih && st === 1) volno(S, b, 1); return; }
  if (!(b.vuz > 0)) return; if (st !== 2) return say(S, 'Sám(a) s tím nehneš. Počkej na ostatní, až sem Božena dojede.', 'no'); b.vuz = Math.max(0, b.vuz - .085); b.p2 = (b.p2 || 0) + 1; en(S, -1.6); warm(S, 1.4); K.sfx(S, 'zaber'); if (b.p2 === 1) say(S, '„A hej… rup!“ Auto povyskočí a o kousek se posune.', '', PR); if (!b.vuz) volno(S, b, 1);
};
X.VZKAZY = ['Boženo, my jsme skupina C', 'Děkujeme! Lipová 6', 'Už se těšíme na topinky', 'Šťastnou cestu domů'];
const OK = ['Dvě stě tun a čtyřicet kol na každé straně. Jede to pomaleji než kočárek.', 'Hučí jenom tahače. Ona sama nic, ona zatím mlčí.'];
X.menu = (S, id) => {
  const b = X.b(S), O = [], o = (l, fn, x) => O.push(K.o(l, fn, x)); if (!b) return null;
  if (id === 'boz:sahl') { o('Položit na ni dlaň', () => { b.dl = 1; mind(S, 8); K.sfx(S, 'click'); say(S, 'Kov je studený až to pálí a jemně se chvěje. Tohle bude za pár dní svítit půlce kraje.'); }, !!b.dl); X.VZKAZY.forEach((t, i) => o('Napsat křídou: ' + t, () => { b.vz = i; mind(S, 6); K.sfx(S, 'page'); say(S, 'Křída skřípe a písmena skáčou, protože se to celé pohybuje. Vedle je srdce z Domažlic a něčí telefonní číslo.'); }, b.vz !== undefined));
    return { title: 'Božena', text: OK[(b.dl || 0) % 2] + ' Na bocích má křídou stovky vzkazů.', opts: O }; }
  if (id === 'boz:ridic') { o('Podat mu do kabiny čaj', () => { b.caj = 1; if (S.tea > 0) S.tea--; mind(S, 6); trust(S, 1); K.sfx(S, 'slurp'); K.use(S, 'cajb', 1); say(S, '„Vy jste anděl. Od Plzně jsem snědl jedenáct buchet a nevypil ani kapku, protože tu není kde zastavit.“', '', RI); }, !!b.caj || !(S.tea > 0) && !S.klub && !b.dum);
    o('Zeptat se, jak se to řídí', () => { b.ri = 1; say(S, '„Pomalu. Já tahám, kolega vzadu tlačí a uprostřed jde chlap s ovladačem a točí koly. Kdybychom se přestali domlouvat, lehne si do pole.“', '', RI); }, b.ri === 1); o('Zeptat se, co bude, až dojede', () => { b.ro = 1; say(S, '„Pět dní ji budou sušit a plnit olejem. Pak někdo otočí klíčem a já budu doma v posteli a nebudu dýchat.“', '', RI); }, !!b.ro);
    return { title: 'Řidič tahače', text: '„Dobrý večer. Nezlobte se, že nevystoupím. Kdybych pustil volant, usnu.“', opts: O }; }
  if (id === 'boz:rep') { const r = (l, x, v) => o(l, () => { b.rep = v; mind(S, 5); trust(S, 2); say(S, x, '', x[0] === '„' ? IV : undefined); }, b.rep !== undefined);
    r('Říct, že to zvládl hlavně dům', '„To tady dneska říká každý. Že to zvládl někdo jiný. Děkuju, jste v zítřejších zprávách.“', 1); r('Říct, že chceš horkou sprchu a ticho', '„To podepíšu hned. Děkuju, jste v zítřejších zprávách.“', 2); r('Mlčky ukázat na ty lucerny', 'Kameraman pomalu otočí objektiv tam, kam ukazuješ. Reportérka chvíli nic neříká.', 3);
    return { title: 'Reportérka Ivana', text: '„Točíme, nebojte se. Co byste řekl(a) lidem, kteří se zítra budou dívat?“', opts: O }; }
  return null;
};

/* Tonda zve dům k silnici */
X.EV = { m_bozena: { d: DEN, h0: 18.9, h1: 20.25, who: 'p8/1', title: 'Tonda Zeman', text: () => '„Po osmé večer pojede po hlavní Božena. Celá, na kolech, krokem! U lesa je prý závěj a potřebují každého, kdo má ruce. Beru Aničku i lucernu. Jdete?“',
  o: S => [['Jdu, a vezmu s sebou celý dům', () => { const b = X.pozvi(S); b.dum = 1; K.spend(S, 12, { place: 'building', lit: true, moving: true }); trust(S, 4); hs(S, 'mood', 10); Q.pri(S, 'p8/1', 8); Q.choice(S, 'Božena', 'Svolal(a) jsi celý dům k silnici.', 1); say(S, 'Klepeš na dveře a nikomu není potřeba nic vysvětlovat. Za čtvrt hodiny jdou po schodech lucerny jako procesí.'); }],
    ['Přijdu', () => { X.pozvi(S); Q.pri(S, 'p8/1', 5); Q.choice(S, 'Božena', 'Slíbil(a) jsi přijít k silnici.', 1); say(S, '„Bezva. Vemte si rukavice. A hrnek, bude čaj.“', '', { w: 'p8/1', n: 'Tonda Zeman' }); }],
    ['Podívám se z balkonu', () => { X.pozvi(S).jdu = 0; Q.choice(S, 'Božena', 'Božena projela pod balkonem.', 0); say(S, '„Taky dobrý. Zamávejte.“', '', { w: 'p8/1', n: 'Tonda Zeman' }); }]] } };
X.pozvi = S => { const b = S.mes.boz || (S.mes.boz = { st: 0, x: OD, snih: 1, vuz: 1 }); b.jdu = 1; return b; };
X.cile = (S, add) => { const b = X.b(S); if (!b || b.st === 2) return; if (!b.st) { if (b.jdu) add('mboz', 'Buď po osmé večer u hlavní silnice, pojede Božena', false); return; } const st = X.stoji(b); if (st === 1) add('mbz1', 'Pomoz odházet závěj na hlavní silnici', false); else if (st === 2) add('mbz2', 'Pomoz odsunout auto, které stojí Boženě v cestě', false); else add('mbz3', 'Božena jede po hlavní silnici kolem domu', false); };
X.AMB = [[25, 9.4, '„Ve frontě říkali, že vás viděli v televizi. Vedle Boženy prý vypadá malej každej.“', '', null, null, S => { const b = X.b(S); return !!b && b.rep !== undefined; }, { w: 'kucera', n: 'Pan Kučera' }]];
X.ACH = [{ id: 'mboz', p: 35, h: 'Krokem', x: 'Pomoz Boženě přes závěj i kolem auta a pošli s ní vzkaz.', c: S => { const b = X.b(S); return !!b && b.p1 >= 3 && b.p2 >= 3 && b.vz !== undefined; } }];
X.ITEMS = {
  bozenav: { h: 'Večer u silnice', g: () => 'Šel(a) ses podívat, jak kolem jede transformátor.', w: () => 8, r: 'Chvíle, kdy se lidé sejdou kvůli něčemu dobrému, drží pohromadě stejně jako jídlo a teplo.' },
  cajb: { h: 'Čaj pro řidiče', g: () => 'Dal(a) jsi ho člověku, který nemohl zastavit.', w: () => 4, r: 'Lidé, kteří opravují síť, taky mrznou. Termoska stojí málo a pamatuje se dlouho.' }
};
X.bind = q => { Q = q; K = q.K; };
root.Bozena = X; if (typeof module !== 'undefined') module.exports = X;
})(typeof window !== 'undefined' ? window : globalThis);
