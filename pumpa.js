/* Čerpací stanice U Křížku: tankování vlastní rukou, dluh u pokladny, špatné palivo a výdej při výpadku.
   Horní půlka jsou pravidla bez grafiky (stav v S), dolní půlka stojany, hadice a víčko nádrže. */
(function (root) {
'use strict';
const X = {}; let K, M, IT, T; const cl = (v, a, b) => Math.max(a, Math.min(b, v)), n1 = v => (Math.round(v * 10) / 10).toFixed(1).replace('.', ','), kc = v => T.kc(Math.round(v)), has = (S, id) => (S.pk[id] || 0) >= 1;
/* střed stanice, stojany [x, z] a jejich pistole: n = Natural 95, d = nafta */
const C = X.C = [421, 48], DISP = X.DISP = [402.4, 405.6, 420.4, 423.6, 438.4, 441.6].map(x => [x, 44]), NAME = { n: 'Natural 95', d: 'nafta' };
X.init = S => { for (const [k, v] of Object.entries({ noz: null, due: null, fcur: null, canL: 0, ffree: 0 })) if (S[k] === undefined) S[k] = v; };
const far = S => Math.hypot(S.px - C[0], S.pz - C[1]);
X.price = (S, f) => pw(S) ? f === 'd' ? 37.5 : 38.9 : 45;
/* co do které nádrže patří: půjčená octavia je na naftu */
X.type = (S, key) => key === 'p1' ? 'd' : 'n'; X.NAME = NAME;
const pw = S => !K.nouze(S) || !!S.free;
const gen = X.gen = S => !!S.flags.pgen || S.t > 600;
X.live = (S, i) => { const h = K.hour(S); return S.free ? true : !K.nouze(S) ? h >= 6 && h < 22 : gen(S) && h >= 10 && h < 16 && (i === 2 || i === 3); };
const left = S => pw(S) ? 999 : 10 + (S.ffree || 0) - (S.fuelD === K.day(S) ? S.fuelL || 0 : 0);
const rec = (S, key) => key === 'saab' ? S.car : S.vs && S.vs[key], capOf = key => key === 'saab' ? 63 : 50, tank = (S, key) => key === 'saab' ? S.fuel : (S.vs[key] || {}).fuel || 0, setTank = (S, key, v) => { if (key === 'saab') S.fuel = v; else S.vs[key].fuel = v; };
X.tank = tank;
X.take = (S, i, f) => {
  if (S.noz) return X.hang(S); if (S.big || S.cart && S.cart.x === undefined) return K.say(S, 'Nejdřív odlož, co vezeš.', 'no'); if (S.due && S.due.run) return K.say(S, '„Nejdřív doplaťte, co jste minule natankoval(a),“ volá pumpař.'); if (S.hose) return K.say(S, 'Utržená hadice visí ze stojanu. Tenhle dneska nenalije nikomu.', 'no');
  S.noz = { i, f }; S.held = null; S.fcur = null; K.sfx(S, 'click'); K.say(S, (f === 'n' ? 'Zelená pistole, Natural 95.' : 'Černá pistole, nafta.') + ' Otevři víčko nádrže, namiř na hrdlo a drž myš.', 'tip');
};
/* konec tankování: pistole zpátky do stojanu, útrata čeká u pokladny */
X.hang = (S, drop) => {
  const c = S.fcur; S.noz = null; S.fcur = null; K.sfx(S, 'click'); if (S.canL > 0) { M.take(S, 'jerryE'); M.put(S, 'jerry', 1); S.pk.jerry = Math.max(1, S.pk.jerry || 0); S.jl = S.canL; S.canL = 0; }
  if (!c || c.l < .05) return drop ? K.say(S, 'Hadice dál nedosáhne. Pistole je zpátky ve stojanu.', 'ud') : 0; const free = Math.min(S.ffree || 0, c.l), z = (c.l - free) * c.p; S.ffree = Math.max(0, (S.ffree || 0) - free); if (z > .5) { S.due = S.due || { l: 0, kc: 0 }; S.due.l += c.l - free; S.due.kc += z; } K.use(S, 'pumpa', c.l);
  K.say(S, 'Natankováno ' + n1(c.l) + ' l' + (z > .5 ? ' za ' + kc(z) + '. Zaplať uvnitř u pokladny.' : '. Tohle bylo na účet pumpy.'));
};
/* jeden okamžik tankování; vrací 0 nic, 1 teče, 2 konec */
function flow(S, dt, room) {
  const q = S.noz; if (!X.live(S, q.i)) { K.say(S, !K.nouze(S) ? 'Stojan je v noci zamčený.' : gen(S) ? q.i === 2 || q.i === 3 ? 'Centrálu pouštějí od deseti do čtyř. Teď je stojan mrtvý.' : 'Proud z centrály má jen prostřední stojan.' : 'Ani kapka. Pod nohama je dvacet tisíc litrů, ale čerpadlo je na elektřinu.', 'no'); return [2, 0]; }
  const lim = left(S); if (lim <= 0) { K.say(S, '„Dost! Deset litrů na osobu a den, ať zbyde na sanitky.“'); return [2, 0]; } if (room < .05) { K.sfx(S, 'click'); K.say(S, 'Pistole cvakla. Plno.', 'ud'); return [2, 0]; }
  const c = S.fcur = S.fcur || { l: 0, p: X.price(S, q.f) }, d = Math.min(dt * (pw(S) ? 1.15 : .8), room, lim); c.l += d; if (S.fuelD !== K.day(S)) { S.fuelD = K.day(S); S.fuelL = 0; } S.fuelL += d; return [1, d];
}
X.fill = (S, key, dt) => {
  const r = rec(S, key); if (!S.noz || !r) return 0; if (S.car.on && (S.veh || 'saab') === key) { K.say(S, 'Motor běží. Vypni ho, než začneš tankovat.', 'bad'); K.risk(S, 'gasrun1', 'Tankoval(a) jsi s běžícím motorem.', 1); return 2; } if (!r.cap) { K.say(S, 'Víčko nádrže je zavřené.', 'no'); return 2; }
  const [q, d] = flow(S, dt, capOf(key) - tank(S, key)); if (!d) return q; setTank(S, key, tank(S, key) + d); if (S.noz.f !== X.type(S, key)) { r.mis = (r.mis || 0) + d; if (!S.once.mis && r.mis > .6) { S.once.mis = 1; K.say(S, 'Počkat. Na víčku je napsáno ' + (X.type(S, key) === 'n' ? 'Natural 95' : 'nafta') + ' a tohle je ta druhá pistole!', 'bad'); } } return q;
};
X.can = (S, dt) => { if (!S.noz || !has(S, 'jerryE')) return 0; if (S.noz.f === 'd') { K.say(S, 'Do centrály i do SAABu patří benzin. Naftu do kanystru ne.', 'no'); return 2; } const [q, d] = flow(S, dt, 10 - S.canL); if (d) S.canL += d; return q; };
/* víčko nádrže */
X.cap = (S, key) => { const r = rec(S, key); if (!r) return; if (S.noz && S.noz.in) return; r.cap = r.cap ? 0 : 1; K.sfx(S, 'click'); if (r.cap) K.say(S, 'Víčko je otevřené. Na nálepce stojí ' + NAME[X.type(S, key)] + '. V nádrži je ' + n1(tank(S, key)) + ' l.'); };
X.washed = S => { if (K.nouze(S) && S.t > 240) return K.say(S, 'Voda ve kbelíku zmrzla i se stěrkou.', 'no'); K.sfx(S, 'splash'); S.out.push({ k: 'deice' }); K.use(S, 'pumpa', 1); K.say(S, 'Dva tahy stěrkou a čelní sklo je čisté.'); };
/* venkovní obsluha */
const genIn = S => { for (const l of [S.car.load, S.trl && S.trl.load]) if (l && l.some(q => q.id === 'gen2') && Math.hypot((l === S.car.load ? S.car : S.trl).x - S.px, (l === S.car.load ? S.car : S.trl).z - S.pz) < 30) return l; return S.big && S.big.id === 'gen2' ? 'big' : null; };
X.menu = S => {
  const on = pw(S), h = K.hour(S), O = [], m = { title: 'Pumpař Standa', opts: O };
  if (on) m.text = 'Zelená je Natural, černá nafta. Vezmi pistoli, otevři víčko a drž myš. Platí se uvnitř.'; else if (!gen(S)) m.text = '„Čerpadla jsou na elektřinu. Pode mnou je dvacet tisíc litrů a nedostanu ven ani kapku. Hasiči slíbili centrálu na zítra.“'; else m.text = h < 10 || h >= 16 ? '„Centrálu pouštíme od deseti do čtyř, jinak šetříme.“' : '„Jede jen prostřední stojan. Deset litrů na osobu a den, pětačtyřicet korun za litr, platí se uvnitř a hotově. Sanitky mají přednost.“';
  if (!on && !gen(S)) { const g = genIn(S); if (g) O.push(K.o('Půjčit pumpě svou centrálu', () => { if (g === 'big') S.big = null; else g.splice(g.findIndex(q => q.id === 'gen2'), 1); S.flags.pgen = 1; S.ffree = (S.ffree || 0) + 20; S.trust = cl(S.trust + 6, 0, 100); K.deed(S, 'pgen', 'Půjčil(a) jsi centrálu pumpě, aby sanitky měly z čeho jezdit.', 14); K.sfx(S, 'truck'); K.say(S, 'Standa zapojí stojan a čerpadlo se rozeběhne. „Dvacet litrů máte ode mě. A po výpadku si pro ni přijeďte.“'); })); else m.text += ' „Kdyby tak někdo přivezl aspoň malou elektrocentrálu.“'; }
  if (on && S.t > 0 && S.flags.pgen === 1) O.push(K.o('Vzít si centrálu zpátky', () => { if (S.big) return K.say(S, 'V náruči už něco neseš.', 'no'); S.flags.pgen = 2; S.big = { id: 'gen2', box: 0 }; K.say(S, '„Zachránila půl okresu. Děkuju.“'); }));
  if (S.due) m.text += ' „Uvnitř na vás čeká ' + kc(S.due.kc) + ' za benzin.“'; T.handover(S, O, 'pumpa'); return m;
};
/* u pokladny */
X.till = (S, m, money, pay) => {
  const q = S.due; if (!q) return; const v = Math.round(q.kc); m.text = (q.run ? '„Vás si pamatuju. ' : '') + (q.run ? 'Ujeli jste mi bez placení.“ ' : '') + 'Za tankování zbývá zaplatit ' + kc(v) + '. ' + m.text;
  m.opts.unshift(K.o('Zaplatit benzin: ' + kc(v), () => { pay(S, v); S.due = null; K.sfx(S, 'coin'); if (q.run) { S.trust = cl(S.trust + 5, 0, 100); K.say(S, '„Tak přece. Dneska se počítá i tohle.“'); } else K.say(S, 'Zaplaceno. Šťastnou cestu a pomalu, silnice kloužou.'); }, money(S) < v)); if (money(S) < v && !q.pawn && !q.run) m.opts.splice(1, 0, K.o('Nechat v zástavě občanku a přinést peníze později', () => { q.pawn = 1; S.trust = cl(S.trust - 1, 0, 100); K.say(S, '„Dneska věřím lidem víc než terminálům. Do týdne ji tu máte.“'); }));
};
/* ujetí od stojanu, špatné palivo */
X.minute = (S, dt) => {
  if (S.due && !S.due.pawn && !S.due.run && far(S) > 95) { S.due.run = 1; S.due.kc *= 1.2; S.crime = (S.crime || 0) + 2; S.trust = cl(S.trust - 6, 0, 100); K.risk(S, 'gasrun', 'Ujel(a) jsi od pumpy bez placení.', 4); K.say(S, 'Benzin zůstal nezaplacený. Kamera nejede, ale Standa si píše tvoji značku.', 'bad'); }
};
X.rip = S => { S.noz = null; S.hose = 1; const c = S.fcur; S.fcur = null; S.due = S.due || { l: 0, kc: 0 }; S.due.kc += 1800 + (c ? c.l * c.p : 0); S.due.l += c ? c.l : 0; K.sfx(S, 'crash'); K.say(S, 'Rána a cinknutí. Odjel(a) jsi i s pistolí a hadice leží na zemi. Bude to stát osmnáct stovek.', 'bad'); };
X.choke = (S, key) => { const r = rec(S, key); return !!r && (r.mis || 0) > .1 * Math.max(1, tank(S, key)); };
X.drain = (S, key, O) => { const r = rec(S, key); if (X.choke(S, key)) O.unshift(K.o('Vypustit špatné palivo z nádrže', () => { r.mis = 0; setTank(S, key, Math.min(3, tank(S, key))); K.spend(S, 35, { place: 'outside' }); K.sfx(S, 'splash'); K.say(S, 'Půl hodiny s hadičkou a kýblem. Zbyly tři litry a zkušenost: barva pistole není ozdoba.'); })); };
X.goals = (S, c, add) => { if (S.due) add('due', 'Zaplať na pumpě ' + kc(S.due.kc), false); if (K.nouze(S) && S.fuel < 6 && gen(S)) add('gas', 'Natankuj na pumpě U Křížku (výdej 10 až 16, hotově)', false); };
X.ACH = [{ id: 'tank', p: 10, h: 'Zelená, ne černá', x: 'Natankuj vlastníma rukama a zaplať.', c: S => (S.u.pumpa || 0) > 4 && !S.due && !S.once.mis }, { id: 'pgen', p: 45, h: 'Proud pro pumpu', x: 'Rozjeď čerpací stanici vlastní centrálou.', c: S => !!S.flags.pgen }];
X.bind = k => { K = k; }; X.attach = (street, trh) => { M = street; IT = street.IT; T = trh; void IT; };

/* ================== obraz ================== */
let T3, W, k3, G, S0 = null; const PI = Math.PI, NZ = [], V = [];
X.build = kit => {
  k3 = kit; T3 = kit.T3; W = kit.W; G = new T3.Group(); W.scene.add(G); const { BX, CY, pack, patch, canvasTex } = kit, RB = Items.rbox, body = RB(.86, 1.62, .56, .05), head = RB(.94, .34, .62, .05), P = [], C2 = new T3.CylinderGeometry(.5, .5, 1, 18), put = (dx, L) => { for (const q of L) { const e = q.slice(); e[2] += dx; P.push(e); } };
  DISP.forEach(([x, z], i) => { put(x, [[body, '#e9ebe8', 0, .97, z], [BX, '#2f6f4a', 0, .24, z, 0, 0, 0, .87, .14, .57], [BX, '#2f6f4a', 0, 1.0, z, 0, 0, 0, .868, .05, .568], [head, '#2f6f4a', 0, 1.97, z], [BX, '#f4f4f0', 0, 1.97, z, 0, 0, 0, .7, .13, .64], [C2, '#8d9296', -.36, 1.2, z, 0, 0, 0, .05, 2.1, .05], [C2, '#8d9296', .36, 1.2, z, 0, 0, 0, .05, 2.1, .05]]); for (const s of [-1, 1]) { put(x, [[BX, '#14171a', 0, 1.48, z + s * .282, 0, 0, 0, .7, .42, .012], [BX, '#caced0', 0, .78, z + s * .282, 0, 0, 0, .66, .3, .01]]); for (const q of [-1, 1]) put(x, [[BX, '#22262a', q * s * .22, 1.06, z + s * .3, 0, 0, 0, .16, .34, .05], [BX, q < 0 ? '#1f9a4c' : '#17181a', q * s * .22, 1.25, z + s * .305, 0, 0, 0, .16, .05, .052]]); } void i; });
  const g = kit.mesh(kit.merge(P), 'out'); g.castShadow = true; G.add(g);
  /* pistole: tělo, páčka, hubice; hadice od hlavy stojanu */
  const nozP = c => [[RB(.045, .06, .2, .016), c, 0, 0, 0], [CY, '#b9bfc2', 0, .012, -.17, PI / 2 - .25, 0, 0, .024, .19, .024], [RB(.038, .15, .045, .014), c, 0, -.075, .075, .5, 0, 0], [BX, '#d5d9da', 0, -.045, .005, .3, 0, 0, .012, .1, .012], [CY, '#22262a', 0, -.13, .115, .5, 0, 0, .034, .07, .034]], noz = c => kit.merge(nozP(c)); Items.DEF.nozN = () => [nozP('#1f9a4c'), []]; Items.DEF.nozD = () => [nozP('#202224'), []]; const GN = { n: noz('#1f9a4c'), d: noz('#202224') }; X.gn = GN;
  DISP.forEach(([x, z], i) => { for (const s of [-1, 1]) for (const f of ['n', 'd']) { const q = f === 'n' ? -1 : 1, px = x + q * s * .22, pz = z + s * .36, m = kit.mesh(GN[f], 'out'); m.position.set(px, 1.1, pz); m.rotation.order = 'YXZ'; m.rotation.set(1.15, s > 0 ? 0 : PI, 0); G.add(m); const h = kit.mesh(kit.merge([[Items.tube([[x + q * s * .4, 1.95, z + s * .2], [x + q * s * .52, 1.5, z + s * .42], [x + q * s * .5, .62, z + s * .5], [px + q * s * .1, .55, z + s * .5], [px, .96, pz + s * .1]], .014, 26, 7), '#16181a']]), 'out'); G.add(h); NZ.push({ i, f, s, m, h }); W.spots.push({ id: 'stojan:' + i + ':' + f, label: 'Pistole: ' + NAME[f], x0: px - .11, y0: .8, z0: Math.min(pz - .2, pz + .2), x1: px + .11, y1: 1.36, z1: Math.max(pz - .2, pz + .2), far: 2.3, small: true, when: S => !S.car.in }); } });
  /* displeje: jeden živý pro stojan, u kterého se tankuje, a jeden s nulami */
  const face = live => { const c = document.createElement('canvas'); c.width = 384; c.height = 230; const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; const m = patch(new T3.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .7, roughness: .35 }), 'out'); return { c, t, m, live, k: '' }; }; X.f0 = face(0); X.f1 = face(1); X.fo = patch(new T3.MeshStandardMaterial({ color: 0x0c0f10, roughness: .3 }), 'out');
  DISP.forEach(([x, z], i) => { for (const s of [-1, 1]) { const m = new T3.Mesh(new T3.PlaneGeometry(.66, .39), X.f0.m); m.position.set(x, 1.48, z + s * .29); m.rotation.y = s > 0 ? 0 : PI; m.i = i; G.add(m); V.push(m); } });
  /* hadice a pistole v ruce */
  const N = 22, R = 7, hg = new T3.BufferGeometry(), pos = new Float32Array(N * R * 3), nor = new Float32Array(N * R * 3), col = new Float32Array(N * R * 3).fill(.012), ix = []; for (let i = 0; i < N - 1; i++) for (let j = 0; j < R; j++) { const a = i * R + j, b = i * R + (j + 1) % R; ix.push(a, a + R, b, b, a + R, b + R); } hg.setAttribute('position', new T3.BufferAttribute(pos, 3)); hg.setAttribute('normal', new T3.BufferAttribute(nor, 3)); hg.setAttribute('color', new T3.BufferAttribute(col, 3)); hg.setIndex(ix);
  X.hs = new T3.Mesh(hg, patch(new T3.MeshStandardMaterial({ color: 0x17191b, roughness: .7 }), 'out')); X.hs.frustumCulled = false; X.hs.visible = false; W.scene.add(X.hs); X.hN = N; X.hR = R; X.hand = new T3.Group(); X.hn = kit.mesh(GN.n, 'out'); X.hd = kit.mesh(GN.d, 'out'); X.hand.add(X.hn, X.hd); X.hand.visible = false; X.hand.rotation.order = 'YXZ'; W.scene.add(X.hand);
  /* víčko nádrže: jede s nejbližším vlastním autem */
  X.cg = new T3.Group(); X.cg.rotation.order = 'YXZ'; X.ci = new T3.Group(); X.cg.add(X.ci); X.hole = kit.mesh(kit.merge([[RB(.17, .134, .012, .02), '#101214', .008, 0, 0, 0, PI / 2, 0], [C2, '#5b6063', .02, 0, 0, 0, 0, PI / 2, .07, .02, .07], [C2, '#050606', .031, 0, 0, 0, 0, PI / 2, .05, .004, .05]]), 'out'); X.flap = new T3.Group(); X.fpm = patch(new T3.MeshStandardMaterial({ color: 0x7d1420, roughness: .35, metalness: .2 }), 'out'); const fm = new T3.Mesh(RB(.172, .138, .012, .02), X.fpm); fm.rotation.y = PI / 2; fm.position.set(0, 0, .086); X.flap.add(fm); X.flap.position.set(.018, 0, -.086); X.ci.add(X.hole, X.flap); W.scene.add(X.cg);
  X.cs = { id: 'nadrz', label: 'Víčko nádrže', x0: 0, y0: -99, z0: 0, x1: 0, y1: -98, z1: 0, far: 2.4, small: true, when: S => !S.car.in }; W.spots.push(X.cs);
  /* kbelík se stěrkou */ const kb = Items.make('w_bucket', 'out'); kb.position.set(413, .02, 44); G.add(kb); G.add(pack([[CY, '#c9a23a', 413.05, .42, 44, .2, 0, -.15, .022, .6, .022], [BX, '#17181a', 413.1, .13, 44.06, .2, .3, 0, .24, .04, .03]], 0, 0, 0, 'out')); W.spots.push({ id: 'stetka', label: 'Kbelík se stěrkou na okna', x0: 412.7, y0: 0, z0: 43.7, x1: 413.4, y1: .8, z1: 44.4, far: 2.3, small: true });
  /* fronta, když se vydává na příděl */
  X.q = [[431, 40.4], [437, 40.5], [443.4, 40.3]].map(([x, z], i) => { const c = Cars.fleet(i * 3 + 4); c.position.set(x, 0, z); c.rotation.y = PI / 2; W.scene.add(c); const o = Mapa.col(x - c.len / 2, 0, z - c.wid / 2, x + c.len / 2, 1.4, z + c.wid / 2); o.on = false; c.visible = false; return { c, o }; });
  const at = X.p = kit.person({ who: 'p6' }, 'out'); at.position.set(427, 0, 46.6); at.rotation.y = -1.2; W.scene.add(at); const ge = X.g = Items.make('w_gen', 'out'); ge.position.set(426.2, 0, 43.9); W.scene.add(ge); X.cab = kit.mesh(kit.merge([[Items.tube([[426.2, .3, 43.9], [425.6, .05, 44.5], [424.8, .03, 44.7], [424, .1, 44.3], [423.9, .4, 44.28]], .012, 24, 6), '#d9702a']]), 'out'); W.scene.add(X.cab); W.spots.push({ id: 'pumpa', label: 'Pumpař Standa', x0: 426.6, y0: 0, z0: 46.2, x1: 427.4, y1: 1.9, z1: 47, far: 3, when: () => at.visible }); X.on = true;
};
const draw = (f, l, p, kc) => { const k = [l, p, kc, Lang.cur].join(); if (k === f.k) return; f.k = k; const g = f.c.getContext('2d'); g.fillStyle = '#0b1210'; g.fillRect(0, 0, 384, 230); g.textAlign = 'right'; g.fillStyle = '#d8f7dd'; for (const [t, u, y] of [[kc, 'Kč', 66], [l, Lang.cur === 'en' ? 'litres' : 'litrů', 138], [p, 'Kč/l', 204]]) { g.font = 'bold ' + (y > 200 ? 40 : 58) + 'px monospace'; g.fillText(t, 268, y); g.font = '24px sans-serif'; g.fillText(u, 366, y); } f.t.needsUpdate = true; };
/* prověšená hadice mezi dvěma body */
function hose(a, b) { const N = X.hN, R = X.hR, p = X.hs.geometry.attributes.position, n = X.hs.geometry.attributes.normal, L = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), sag = Math.max(.15, 1.5 - L * .28), at = t => { const y = a.y + (b.y - a.y) * t - sag * 4 * t * (1 - t); return [a.x + (b.x - a.x) * t, Math.max(.03, y), a.z + (b.z - a.z) * t]; }; for (let i = 0; i < N; i++) { const t = i / (N - 1), c = at(t), d = at(Math.min(1, t + .02)), e = at(Math.max(0, t - .02)); let dx = d[0] - e[0], dy = d[1] - e[1], dz = d[2] - e[2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; let ux = -dz, uz = dx; const m = Math.hypot(ux, uz) || 1; ux /= m; uz /= m; const vx = -uz * dy, vy = uz * dx - ux * dz, vz = ux * dy; for (let j = 0; j < R; j++) { const q = j / R * 2 * PI, s = Math.sin(q), co = Math.cos(q), x = ux * co + vx * s, y = vy * s, z = uz * co + vz * s; p.setXYZ(i * R + j, c[0] + x * .014, c[1] + y * .014, c[2] + z * .014); n.setXYZ(i * R + j, x, y, z); } } p.needsUpdate = n.needsUpdate = true; }
/* nejbližší vlastní nebo vypůjčené auto */
const mine = X.mine = (S, P) => { let b = 'saab', bd = Math.hypot(S.car.x - P.x, S.car.z - P.z); for (const k in S.vs || {}) if (S.keysTo[k]) { const d = Math.hypot(S.vs[k].x - P.x, S.vs[k].z - P.z); if (d < bd) { bd = d; b = k; } } return b; };
/* hrdlo nádrže na boku auta: u SAABu podle skutečného plechu */
function neck(key) { if (key !== 'saab') { const s = Drive.spec(key); return [s.hw - .045, .86, s.hl * .6]; } if (!X.nk) { const b = Auto.X.body; X.nk = [.83, .806, 1.555]; if (b) { const r = new T3.Raycaster(new T3.Vector3(2, .806, 1.555), new T3.Vector3(-1, 0, 0)), o = []; b.updateMatrixWorld(); const inv = b.matrixWorld; r.ray.applyMatrix4(inv); for (const m of b.children) if (m.cls === 'paint') m.raycast(r, o); if (o.length) { const p = b.worldToLocal(o.sort((a, c) => a.distance - c.distance)[0].point.clone()); if (p.x > .5) X.nk[0] = p.x; } } } return X.nk; }
let ht = 0, hum = 0, run = 0; const tv = () => X.tv = X.tv || [new T3.Vector3(), new T3.Vector3(), new T3.Vector3()];
X.update = (S, dt, c) => {
  if (!X.on) return; const { P, cam } = c, on = pw(S), D = Math.hypot(P.x - C[0], P.z - C[1]), hr = K.hour(S); S0 = S; G.visible = D < 150; const rat = !on && gen(S) && hr >= 10 && hr < 16; X.p.visible = D < 110 && (on ? hr > 6 && hr < 22 : hr > 8 && hr < 17); if (X.p.visible) { const t = c.menu === 'pumpa'; let a = (t ? Math.atan2(P.x - X.p.position.x, P.z - X.p.position.z) : -1.2) - X.p.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); X.p.rotation.y += a * Math.min(1, dt * 4); c.act(X.p, t ? 'talk' : 'cold'); } X.g.visible = X.cab.visible = !on && gen(S) && D < 110; for (const q of X.q) { q.c.visible = rat && D < 160; q.o.on = rat; }
  /* víčko nádrže na autě */
  const key = X.key = mine(S, P), r = rec(S, key), nr = r && Math.hypot(r.x - P.x, r.z - P.z) < 9; X.cg.visible = !!nr; if (nr) { const nk = neck(key), g = key === 'saab' ? Auto.G() : Drive.park[+key.slice(1)].g; X.cg.position.copy(g.position); X.cg.quaternion.copy(g.quaternion); X.ci.position.set(nk[0], nk[1], nk[2]); if (key === 'saab') X.fpm.color.set(r.color || '#7d1420'); else X.fpm.color.set('#8a9095'); X.fo2 = (X.fo2 || 0) + ((r.cap ? 1 : 0) - (X.fo2 || 0)) * Math.min(1, dt * 7); X.flap.rotation.y = X.fo2 * 2.1; X.hole.visible = X.fo2 > .02; X.flap.visible = X.fo2 > .02 || key !== 'saab'; X.cg.updateMatrixWorld(true); const q = X.ci.getWorldPosition(tv()[0]), s = X.cs; s.x0 = q.x - .16; s.x1 = q.x + .16; s.y0 = q.y - .16; s.y1 = q.y + .16; s.z0 = q.z - .16; s.z1 = q.z + .16; s.label = S.noz && r.cap ? 'Hrdlo nádrže' : (r.cap ? 'Zavřít víčko nádrže: ' : 'Víčko nádrže: ') + NAME[X.type(S, key)]; } else X.cs.y0 = X.cs.y1 = -99;
  /* špatné palivo zadusí motor */
  if (S.car.in && S.car.on && X.choke(S, S.veh || 'saab')) { run += dt; if (run > 14) { run = 0; S.car.on = false; K.say(S, 'Motor zaškubal, zakouřil a zhasl. V nádrži je palivo, které tam nepatří.', 'bad'); if (c.play) c.play('bonk'); } } else run = Math.max(0, run - dt);
  if (D > 160 && !S.noz) { X.hand.visible = X.hs.visible = false; return; }
  const q = S.noz; for (const n of NZ) { const u = !!q && q.i === n.i && q.f === n.f && (q.s === undefined || q.s === n.s); if (q && q.s === undefined && u) q.s = P.z > 44 ? 1 : -1; const h = !!q && q.i === n.i && q.f === n.f && q.s === n.s; n.m.visible = n.h.visible = !h && !(S.hose && n.i === 2 && n.f === 'n' && n.s === 1); }
  const li = q ? q.i : -1; if (li >= 0) { const f = S.fcur || { l: 0, p: X.price(S, q.f) }; draw(X.f1, f.l.toFixed(2).replace('.', ','), f.p.toFixed(2).replace('.', ','), (f.l * f.p).toFixed(0)); } draw(X.f0, '0,00', X.price(S, 'n').toFixed(2).replace('.', ','), '0'); for (const m of V) { const w = X.live(S, m.i) || on ? m.i === li ? X.f1.m : X.f0.m : X.fo; if (m.material !== w) m.material = w; }
  X.hand.visible = X.hs.visible = !!q; X.fill1 = Math.max(0, (X.fill1 || 0) - dt * 4); if (!q) return;
  const [vx, vy] = tv(); const d = DISP[q.i], ax = d[0] + (q.f === 'n' ? -1 : 1) * q.s * .4, az = d[1] + q.s * .22; if (S.car.in) { /* pistole zůstala v hrdle */ } const inn = X.fill1 > 0 && X.fk === 'nadrz' || S.car.in; q.in = inn ? 1 : 0;
  if (inn && nr) { X.ci.getWorldPosition(vx); vy.set(1, 0, 0).applyQuaternion(X.cg.quaternion); X.hand.position.copy(vx).addScaledVector(vy, .2); X.hand.position.y += .035; X.hand.rotation.set(-.25, Math.atan2(vy.x, vy.z), 0); }
  X.hand.visible = inn; X.hn.visible = q.f === 'n'; X.hd.visible = q.f === 'd'; if ((ht -= dt) <= 0) { ht = .03; vx.set(ax, 1.96, az); const g = !inn && X.grip; vy.set(0, -.13, .14); if (g) { g.updateWorldMatrix(true, false); g.localToWorld(vy); } else if (inn) vy.applyEuler(X.hand.rotation).add(X.hand.position); else vy.set(P.x, P.y + 1.1, P.z); hose(vx, vy); }
  if (Math.hypot((inn ? X.hand.position.x : P.x) - ax, (inn ? X.hand.position.z : P.z) - az) > 5.4) { if (S.car.in || inn) X.rip(S); else X.hang(S, true); }
};
X.pour = kind => { X.fill1 = 1; X.fk = kind; };
root.Pumpa = X; if (typeof module !== 'undefined') module.exports = X;
})(typeof window !== 'undefined' ? window : globalThis);
