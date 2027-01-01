/* Zapadlé auto a cesty ven: posyp, koberečky pod kola, lidé, kteří zatlačí, a cizí řidič s lanem.
   Horní půlka jsou pravidla a nabídky bez grafiky, dolní půlka postavy, lano a koberečky ve světě. */
(function (root) {
'use strict';
const X = { out: new Set() }; let K, M; const cl = (v, a, b) => Math.max(a, Math.min(b, v)), has = (S, id) => (S.pk[id] || 0) >= 1, off = S => S.t >= 0 && !S.back;
X.attach = m => { M = m; }; X.bind = k => { K = k; };
const stuck = X.stuck = r => !!r && (r.zap || (r.sink || 0) > .2), rec = (S, key) => key === 'saab' ? S.car : S.vs && S.vs[key];
/* ---------- nabídka u zapadlého auta ---------- */
X.car = (S, key, r, m) => {
  if (!stuck(r) || S.car.in) return; const O = [], add = (l, f, x) => O.push(K.o(l, f, x)), D = root.Drive && root.Drive.veh(S), here = D && D.id === key, dig = here && D.w.slice(0, 2).some(w => w.s.dp > .3);
  m.text += (r.sink || 0) > .45 ? ' Auto leží břichem na sněhu a přední kola jsou zahrabaná.' : ' Auto sedí ve sněhu.'; if (dig) m.text += has(S, 'spade') ? ' Lopatou jde odházet cesta před koly.' : ' Bez lopaty jde sníh hrabat aspoň rukama.';
  if (!r.nomat && !(S.mats || []).length) { add('Dát koberečky z auta před přední kola', () => X.lay(S, key, 1)); add('Dát koberečky za přední kola a couvat', () => X.lay(S, key, -1)); }
  const pos = (l, id, use, take, t) => add(l, () => { take(); X.grit(S, key, r); K.use(S, use, 1); K.say(S, t); });
  if (S.inv.litter > 0) pos('Nasypat pod kola stelivo nebo písek', 'litter', 'litter', () => { S.inv.litter--; }, 'Kola mají o co se zakousnout. Rozjížděj se zlehka.');
  if (has(S, 'h_cement')) pos('Nasypat pod kola cement', 'h_cement', 'h_cement', () => M.take(S, 'h_cement'), 'Na sníh drahý posyp, ale drží.');
  if (has(S, 'plank')) pos('Podložit kola prknem', 'plank', 'plankw', () => M.take(S, 'plank'), 'Prkno pod hnaným kolem je starý trik.');
  if (has(S, 'h_pask') && !(r.pas > 0)) add('Utáhnout přes pneumatiky stahovací pásky', () => { M.take(S, 'h_pask'); r.pas = 160; K.use(S, 'h_pask', 1); K.spend(S, 3, { place: 'outside' }); K.sfx(S, 'click'); K.say(S, 'Pásky trčí z dezénu jako hřeby. Vydrží tak sto padesát metrů.'); });
  if (X.H) { if (X.H.st === 'ceka') add('Přestat mávat', () => X.cancel(S)); }
  else if (!X.Q) {
    add('Mávat na projíždějící auta', () => X.wave(S)); if (S.phone && S.phone.bat > 0 && !S.phone.air && K.signal(S) > 0) add('Zavolat Radkovi, ať přijede s lanem', () => X.call(S), (S.rel && S.rel.radek || 40) < 34);
    if (S.trust > 40 && Math.hypot(r.x, r.z - 18) < 130 && !(S.zatl > S.t)) add('Zaběhnout pro sousedy, ať zatlačí', () => X.push(S, ['n', 'n', 'n']));
    const f = root.Rodina && root.Rodina.on(S) ? root.Rodina.ids(S, 'with').filter(id => root.Rodina.DEF[id].d !== 1 && id !== 'deda') : []; if (f.length) add('Poprosit, ať zatlačí: ' + f.map(id => root.Rodina.nm(S, id)).join(', '), () => X.push(S, f));
  }
  m.opts.unshift(...O);
};
/* posyp jen pod hnaná kola, zbytek auta je pořád ve sněhu */
X.grit = (S, key, r) => { const D = root.Drive; r.sink = Math.min(r.sink || 0, .1); if (D) { const v = D.veh(S), f = D.fwd(v.yaw); if (v.id === key) for (let i = 0; i < 2; i++) for (const e of [.35, -.45]) D.clear(S, v.w[i].x + f[0] * e, v.w[i].zz + f[1] * e, .62, 2); } else r.zap = 0; K.sfx(S, 'dig'); K.spend(S, 2, { place: 'outside' }); };
X.lay = (S, key, dir) => {
  const D = root.Drive, r = rec(S, key); S.mats = []; r.sink = Math.max(0, Math.min(r.sink || 0, .3) - .1); if (D) { const v = D.veh(S), f = D.fwd(v.yaw); for (let i = 0; i < 2; i++) { const w = v.w[i], x = w.x + f[0] * .6 * dir, z = w.zz + f[1] * .6 * dir; S.mats.push([+x.toFixed(2), +z.toFixed(2), +v.yaw.toFixed(3)]); if (root.Snih) root.Snih.bed(x, z, v.yaw, .5, .3); } }
  r.nomat = 1; K.use(S, 'koberec', 1); K.sfx(S, 'flap'); K.spend(S, 1, { place: 'outside' }); K.say(S, dir > 0 ? 'Gumové koberečky leží v rýze před koly. Teď jen zlehka dopředu, jinak vystřelí.' : 'Gumové koberečky leží za koly. Teď jen zlehka dozadu, jinak vystřelí.');
};
X.pick = (S, i) => { if (!S.mats || !S.mats[i]) return; S.mats.splice(i, 1); K.sfx(S, 'take'); if (!S.mats.length) { for (const r of [S.car].concat(Object.values(S.vs || {}))) r.nomat = 0; K.say(S, 'Koberečky jsou zpátky v autě. Mokré, ale poslouží znovu.'); } else K.say(S, 'Jeden kobereček máš, druhý leží kousek vedle.'); };
/* ---------- lidé ---------- */
const NAME = { m: ['Jaroslav', 'Petr', 'Zdeněk', 'Miloš', 'Roman', 'Luboš'], w: ['Alena', 'Dana', 'Ivana', 'Šárka', 'Monika', 'Renata'] };
X.cancel = S => { X.H = null; void S; };
X.wave = S => { if (root.Zavej3D && !root.Zavej3D.near(S)) return K.say(S, 'Odtud na silnici nikdo nedohlédne. Dostaň auto blíž, nebo dojdi pro pomoc.', 'tip'); const n = K.hour(S) > 21 || K.hour(S) < 6; X.H = { st: 'ceka', t: 0, wait: !K.nouze(S) ? n ? 26 : 9 : n ? 60 : 24, typ: 0, n: S.zn = (S.zn || 0) + 1, pass: off(S) && S.fear > 45 && K.rnd(S) < .4 ? 1 : 0 }; X.H.typ = [0, 1, 0, 2, 3, 1][(X.H.n + (S.seed % 6)) % 6]; if (n && X.H.typ === 1) X.H.typ = 0; K.say(S, n ? 'V noci sem auto zabloudí jednou za čas. Zůstaň, kde tě uvidí, a nestůj v jízdní dráze.' : 'Stojíš u kraje a vyhlížíš auto. Mezitím můžeš dál kopat.', 'tip'); };
X.call = S => { if (root.Zavej3D && !root.Zavej3D.near(S)) return K.say(S, '„Tam se s autem nedostanu. Zkus to dostat blíž k silnici.“'); X.H = { st: 'ceka', t: 0, wait: 45, typ: 4, n: S.zn = (S.zn || 0) + 1 }; K.rel(S, 'radek', 2); K.sfx(S, 'pip'); K.say(S, '„Zase závěj? Vydrž, beru lano a jedu.“ Radek už startuje.'); };
X.push = (S, who) => { X.Q = { st: 'jdou', t: 0, who, fam: who[0] !== 'n' }; S.zatl = S.t + 60; S.trust = cl(S.trust + 1, 0, 100); K.say(S, who[0] === 'n' ? '„Zapadl(a) jste? Už jdeme. Sedněte za volant, my zatlačíme.“' : '„Jasně, zatlačíme. Sedni za volant a jen zlehka.“'); };
/* rozhovor s řidičem, který zastavil */
const DRV = [
  '„Zapadl(a) jste? To se tu stává každou zimu. Lano mám v kufru.“',
  '„Lano mám, ale benzin teď nikdo nerozdává. Tři stovky, nebo pět litrů, a jste venku.“',
  '„Lano bohužel nemám. Jestli máte svoje, moje auto utáhne dost. Nebo aspoň zatlačím.“',
  '„Zastavil(a) jsem, protože vás tu nenechám zmrznout. Ale spěchám za dětmi, tak rychle.“',
  '„Tak kde to je? No nazdar. Lano mám, jdeme na to.“'
];
X.menu = (S, id) => {
  if (id.startsWith('zav:kob')) { X.pick(S, +id.slice(7)); return { title: '', text: '', opts: [] }; }
  const H = X.H, E = { title: '', text: '', opts: [] }; if (!H || !H.nm) return E; const O = [], go = own => { H.ok = 1; H.own = own ? 1 : 0; H.x = own ? '„To je pořádné lano. Uvážu ho, vy běžte za volant.“' : '„Uvážu to a potáhnu. Sedněte za volant, kola rovně a jen zlehka plyn.“'; }, bye = () => { H.ko = 1; S.out.push({ k: 'close' }); }, m = { title: H.nm + ', ' + (H.sex === 'w' ? 'řidička' : 'řidič'), text: H.x || DRV[H.typ], opts: O, person: 1, who: H.typ === 4 ? 'radek' : 'zr' + H.n };
  if (H.st === 'stoji' && !H.ok && !H.ko) {
    if (H.typ === 1) { O.push(K.o('Zaplatit 300 Kč', () => { S.inv.cash -= 300; K.sfx(S, 'coin'); go(); }, S.inv.cash < 300), K.o('Odlít pět litrů benzinu', () => { S.fuel -= 5; K.sfx(S, 'splash'); go(); }, S.fuel < 8)); if (!H.ask) O.push(K.o('Říct, že nemáš co dát', () => { H.ask = 1; if (S.trust > 30 || K.rnd(S) < .6) { H.typ = 0; H.x = '„Ale no tak. Nejsem žádný hyena, uvážu to i tak. Příště zas pomůžete vy někomu.“'; S.trust = cl(S.trust + 1, 0, 100); } else H.x = '„Tak to mi je líto. Zkuste další auto.“'; })); }
    else if (H.typ === 2) { O.push(K.o('Podat vlastní lano', () => { K.use(S, 'lano', 1); go(1); }, !has(S, 'lano')), K.o('Poprosit, ať zatlačí', () => { H.ok = 2; H.x = '„Dobře. Sedněte za volant, já se do toho opřu.“'; })); }
    else O.push(K.o('Poprosit o vytažení', () => go()));
    if (!O.length || !H.ok) O.push(K.o('Zkusit to bez pomoci', bye));
  } else if (H.st === 'hotovo' && !H.ko) {
    m.text = H.x = H.x2 || '„A je to. Příště z té silnice nesjíždějte tak zostra.“'; O.push(K.o('Poděkovat', () => { K.deed(S, 'lano' + (S.st.tah || 0), 'Cizí člověk tě vytáhl ze závěje.', 3); S.P.mind = cl(S.P.mind + 6, 0, 100); bye(); })); for (const [g, l] of [['choco', 'Dát na cestu čokoládu'], ['coffee', 'Dát na cestu kávu']]) if (has(S, g)) O.push(K.o(l, () => { M.take(S, g); S.trust = cl(S.trust + 3, 0, 100); S.given = (S.given || 0) + 1; K.sfx(S, 'take'); K.say(S, '„To jste nemusel(a)! Tak šťastnou cestu.“'); bye(); }));
  }
  return m;
};
X.goals = (S, add) => { if (S.car && S.car.zap) add('zavej', 'Dostaň auto ze závěje', false); };
const it = (h, g, w, r) => ({ h, g: typeof g === 'string' ? () => g : g, w: () => w, r });
X.ITEMS = { koberec: it('Koberečky z auta', 'Podložily kola v závěji.', 7, 'Gumový kobereček pod hnaným kolem je první pomoc, kterou má v autě každý.') };
X.ACH = [
  { id: 'zav1', p: 15, h: 'Vlastní silou', x: 'Dostaň auto ze závěje bez cizí pomoci.', c: S => (S.st.ven || 0) > (S.st.tah || 0) + (S.st.zatl || 0) },
  { id: 'zav2', p: 20, h: 'Na laně', x: 'Nech se vytáhnout projíždějícím řidičem.', c: S => (S.st.tah || 0) > 0 },
  { id: 'zav3', p: 15, h: 'Hej rup', x: 'Ať tě ze sněhu vytlačí lidé.', c: S => (S.st.zatl || 0) > 0 }
];
root.Zavej = X;

/* ================== svět ================== */
if (typeof window !== 'undefined' && window.THREE) (() => {
  const T3 = THREE, Y = {}, PI = Math.PI; let KT, W, rope, rp, rn, mats = [], sp, ks = [], S0 = null, men = [], L0 = 6, F = 0, bad = 0, eng = 0; const A = new T3.Vector3(), B = new T3.Vector3(), N = 26, R6 = 6;
  Y.build = kit => {
    KT = kit; W = kit.W; const g = new T3.BufferGeometry(); rp = new Float32Array((N + 1) * R6 * 3); rn = new Float32Array((N + 1) * R6 * 3); const c = new Float32Array((N + 1) * R6 * 3), ix = []; for (let i = 0; i <= N; i++) for (let k = 0; k < R6; k++) { const q = (i * 2 + k) % 6 < 2 ? [.85, .12, .01] : [.95, .5, .02]; c.set(q, (i * R6 + k) * 3); if (i < N) { const a = i * R6 + k, b = i * R6 + (k + 1) % R6; ix.push(a, b, a + R6, b, b + R6, a + R6); } }
    g.setAttribute('position', new T3.BufferAttribute(rp, 3)); g.setAttribute('normal', new T3.BufferAttribute(rn, 3)); g.setAttribute('color', new T3.BufferAttribute(c, 3)); g.setIndex(ix); rope = new T3.Mesh(g, kit.patch(new T3.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), 'out')); rope.frustumCulled = false; rope.visible = false; rope.castShadow = true; W.scene.add(rope);
    const t = kit.canvasTex(128, 192, q => { q.fillStyle = '#26282b'; q.fillRect(0, 0, 128, 192); q.strokeStyle = '#3a3d41'; q.lineWidth = 3; for (let y = 14; y < 184; y += 9) { q.beginPath(); q.moveTo(12, y); q.lineTo(116, y); q.stroke(); } q.strokeStyle = '#15171a'; q.lineWidth = 7; q.strokeRect(5, 5, 118, 182); q.fillStyle = '#4a4e53'; q.fillRect(40, 120, 48, 50); }), G = new T3.BoxGeometry(.48, .014, .74), mm = kit.patch(new T3.MeshStandardMaterial({ map: t, roughness: .7 }), 'out'); for (let i = 0; i < 2; i++) { const m = new T3.Mesh(G, mm); m.visible = false; m.castShadow = m.receiveShadow = true; W.scene.add(m); mats.push(m); const s = { id: 'zav:kob' + i, label: 'Sebrat kobereček', x0: 0, y0: -99, z0: 0, x1: 0, y1: -99, z1: 0, far: 2.6 }; W.spots.push(s); ks.push(s); }
    sp = { id: 'zav:ridic', label: 'Řidič', x0: 0, y0: -99, z0: 0, x1: 0, y1: -99, z1: 0, far: 3.2 }; W.spots.push(sp);
    const TA = new THREE.Vector3(), TB = new THREE.Vector3(), TC = new THREE.Vector3(), TQ = new THREE.Quaternion(), TR = new THREE.Quaternion(), TE = new THREE.Euler(), TX = new THREE.Vector3(1, 0, 0);
    Models.KIND.tlaci = ({ set3, arm, S, t, ph, v, g, pose, L }) => {
      const w = S(t * 4.4 + ph), a = v > .1 ? w * .5 : w * .04, r = g.rig, o = g.opora, B = n => r.bones[r.idx[n]]; /* pánev je kořen kostry, náklon musí nést až břicho a hrudník */ set3('Hips', 0); set3('Abdomen', .5); set3('Torso', .72); set3('Chest', .8 + w * .02); set3('Neck', .45); set3('Head', .12, w * .05, 0);
      /* dlaně se opřou o auto: ohyb ramene a lokte se dopočítá k místu na zádi */
      for (const q of ['L', 'R']) {
        const sh = B('UpperArm' + q).getWorldPosition(TA), el = B('LowerArm' + q).getWorldPosition(TB), ha = B('Hand' + q).getWorldPosition(TC), l1 = sh.distanceTo(el), l2 = el.distanceTo(ha); if (!o || l1 < .05) { arm(q, -1.1, .1, .02, .1); continue; }
        const d = (o[0] - sh.x) * S(g.rotation.y) + (o[2] - sh.z) * Math.cos(g.rotation.y) - .07, y = o[1] - .03 - sh.y, D = cl(Math.hypot(d, y), .16, (l1 + l2) * .995), th = Math.atan2(d, -y), u = th - Math.acos(cl((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1)), e = th + Math.acos(cl((l2 * l2 + D * D - l1 * l1) / (2 * l2 * D), -1, 1)); arm(q, -u, e - u, .04, .06);
        const s = q === 'L' ? L : -L; TE.set(-2.55, 0, -s * 1.36, 'YXZ'); TQ.setFromEuler(TE).multiply(TR.setFromAxisAngle(TX, X.tw === undefined ? 1.5 : X.tw)); TE.setFromQuaternion(TQ, 'YXZ'); pose['Hand' + q] = [TE.x, TE.y, TE.z, 1];
      }
      set3('UpperLegL', -.55 + a); set3('LowerLegL', .25 + a); set3('FootL', .05 + a * .5); set3('UpperLegR', .4 - a); set3('LowerLegR', .75 - a); set3('FootR', .5); return { bob: -.08 + S(t * 8.8 + ph) * .01, curl: .12 };
    };
    Models.KIND.klek = ({ set3, arm, S, t, ph, g }) => { arm('L', -.9, .7 + S(t * 6) * .12, .05, .3); arm('R', -.8, .8 - S(t * 6 + 1) * .12, .05, .3); set3('Hips', 0); set3('Abdomen', .4); set3('Chest', .55); set3('Head', .75); set3('UpperLegL', -1.5); set3('LowerLegL', -.05); set3('UpperLegR', .12); set3('LowerLegR', 1.6); set3('FootR', 1.5); return { bob: -.46 / (g.scale.y || 1), curl: .5 + 0 * ph }; };
    Models.KIND.mava = ({ set3, arm, S, t, ph }) => { arm('L', .02, .2, 0); arm('R', -.4, 2.5 + S(t * 7 + ph) * .25, .9, 0); set3('Head', -.05, 0, S(t * 2 + ph) * .05); };
  };
  const man = i => { if (!men[i]) { men[i] = KT.randomPerson('out', true); men[i].visible = false; men[i].soft = .35; men[i].kd = undefined; W.scene.add(men[i]); } return men[i]; };
  const gy = (x, z) => { const q = Mapa.surface(x, z); return Mapa.h(x, z) + .01 - (q.dp ? Math.min(.16, .04 + q.dp * .12) : 0); };
  /* chůze k bodu; v hlubokém sněhu pomaleji a za člověkem zůstávají stopy */
  const go = (p, x, z, sp0, dt) => { const dx = x - p.position.x, dz = z - p.position.z, d = Math.hypot(dx, dz); if (d < .08) return true; const deep = Mapa.surface(p.position.x, p.position.z).dp > 0, s = Math.min(d, sp0 * (deep ? .72 : 1) * dt); p.position.x += dx / d * s; p.position.z += dz / d * s; p.position.y += (gy(p.position.x, p.position.z) - p.position.y) * Math.min(1, dt * 8); face(p, Math.atan2(dx, dz), dt, 9); p.od = (p.od || 0) + s; if (p.od > .72) { p.od = 0; p.sd = -(p.sd || 1); if (deep) Snih.step(p.position.x, p.position.z, p.rotation.y + PI, p.sd); } p.wk = 1; return false; };
  const face = (p, a, dt, k) => { let e = a - p.rotation.y; e = Math.atan2(Math.sin(e), Math.cos(e)); p.rotation.y += e * Math.min(1, dt * (k || 6)); };
  const walk = (p, L, dt, s) => { if (!L.length) return true; if (go(p, L[0][0], L[0][1], s || 1.55, dt)) L.shift(); return !L.length; };
  /* nejbližší místo na trase, po které jezdí cizí auta */
  Y.near = S => { const v = Drive.veh(S); let b = null; Mapa.ROUTES.forEach((R, r) => { for (let s = 0; s < R.len; s += 4) { const p = R.at(s), d = Math.hypot(p[0] - v.x, p[1] - v.z); if (!b || d < b.d) b = { r, s, d }; } }); return b && b.d < 34 ? b : null; };
  const hookA = q => { const f = [q.fx || 0, q.fz || 1]; return [q.position.x - f[0] * 2.16, q.position.y + .36, q.position.z - f[1] * 2.16]; };
  const hookB = (v, e) => { const f = Drive.fwd(v.yaw), l = v.sp.hl - .02; return [v.x + f[0] * l * e, v.y + .34 + Math.sin(v.pt) * l * e, v.z + f[1] * l * e]; };
  function draw(a, b, L) {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), sag = d < L ? Math.sqrt(.375 * L * (L - d)) : 0; let px = 0, pz = 0; { const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; px = -dz / l; pz = dx / l; }
    for (let i = 0; i <= N; i++) { const t = i / N, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, y = Math.max(a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), (i && i < N ? Mapa.vis(x, z) : -99) + .03); for (let k = 0; k < R6; k++) { const w = k / R6 * PI * 2, c = Math.cos(w), s = Math.sin(w), o = (i * R6 + k) * 3; rp[o] = x + px * c * .024; rp[o + 1] = y + s * .024; rp[o + 2] = z + pz * c * .024; rn[o] = px * c; rn[o + 1] = s; rn[o + 2] = pz * c; } }
    rope.geometry.attributes.position.needsUpdate = rope.geometry.attributes.normal.needsUpdate = true; rope.visible = true;
  }
  const free = q => { q.help = 0; q.stop = q.lim = undefined; q.back = 1; };
  /* kudy obejít auto k háku */
  const round = (v, p, e) => { const f = Drive.fwd(v.yaw), g = Drive.rgt(v.yaw), at = (a, b) => [v.x + f[0] * a + g[0] * b, v.z + f[1] * a + g[1] * b], dx = p.position.x - v.x, dz = p.position.z - v.z, a = dx * f[0] + dz * f[1], b = dx * g[0] + dz * g[1], s = b < 0 ? -1 : 1, L = []; if (a * e < v.sp.hl) L.push(at(cl(a, -v.sp.hl, v.sp.hl), s * (v.sp.hw + .75)), at((v.sp.hl + .55) * e, s * (v.sp.hw + .5))); L.push(at((v.sp.hl + .62) * e, 0)); return L; };
  const door = q => { const f = [q.fx, q.fz]; return [q.position.x + f[1] * 1.35 + f[0] * .3, q.position.z - f[0] * 1.35 + f[1] * .3]; };
  const end = S => { const H = X.H; if (H && H.q) free(H.q); if (H && H.p) H.p.visible = false; X.H = null; rope.visible = false; F = 0; void S; };

  function driver(S, dt, c, v) {
    const H = X.H, P = c.P, out = !S.car.in, near = Math.hypot(P.x - v.x, P.z - v.z); H.t += dt; const q = H.q, p = H.p; if (p) p.wk = 0;
    if (near > 90 && H.st !== 'odjezd') { if (H.st !== 'ceka') c.say('Řidič pokrčil rameny a jel dál.'); return end(S); }
    if (H.st === 'ceka') {
      if (H.t < H.wait) return; const b = Y.near(S); if (!b) return end(S); const R = Mapa.ROUTES[b.r], cars = W.cars.filter(k => !k.help), car = cars.sort((a, k) => (a.visible ? Math.hypot(a.position.x - v.x, a.position.z - v.z) < 200 ? 2 : 1 : 0) - (k.visible ? Math.hypot(k.position.x - v.x, k.position.z - v.z) < 200 ? 2 : 1 : 0))[0]; if (!car) return end(S);
      const f = R.at(b.s), dx = v.x - f[0], dz = v.z - f[1], al = dx * f[2] + dz * f[3]; H.q = car; car.r = b.r; H.at = b.s + al + 7.2; car.s = ((H.at - 165) % R.len + R.len) % R.len; car.v = 9; car.help = 1; car.lim = undefined; car.stop = H.pass ? undefined : ((H.at % R.len) + R.len) % R.len; car.hit = 0; car.back = 0; H.st = 'jede'; H.t = 0; if (S.car.in) S.car.lights = true; return;
    }
    if (H.st === 'jede') {
      const R = Mapa.ROUTES[q.r], d = ((H.at - q.s) % R.len + R.len) % R.len; if (H.pass) { if (d > R.len / 2 && H.t > 8) { c.say('Auto jen zpomalilo a jelo dál. Lidé teď mají strach zastavovat. Počkej na další.'); free(q); H.q = null; H.pass = 0; H.st = 'ceka'; H.t = 0; H.wait = 16; } else q.lim = d < 60 ? 6 : undefined; return; }
      if (d < 1.4 && q.v < .3 || H.t > 45) { H.s2 = (H.s2 || 0) + dt; if (H.s2 > 1.1) { const i = H.typ === 4 ? 1 : 0, e = man(i), a = door(q); H.p = e; H.sex = window.People && People.info(e.cid) ? People.info(e.cid).sex : 'm'; H.nm = H.typ === 4 ? 'Radek' : NAME[H.sex][H.n % 6]; e.visible = true; e.position.set(a[0], gy(a[0], a[1]), a[1]); e.rotation.y = Math.atan2(v.x - a[0], v.z - a[1]); c.play('cardoor'); H.st = 'jde'; H.t = 0; const hx = v.x - q.position.x, hz = v.z - q.position.z, l = Math.hypot(hx, hz) || 1, k = Math.max(1.6, l - 2.6); H.L = [[q.position.x + hx / l * k, q.position.z + hz / l * k]]; } }
      return;
    }
    const see = () => face(p, Math.atan2(P.x - p.position.x, P.z - p.position.z), dt);
    if (H.st === 'jde') { /* když hráč stojí stranou, přijde řidič rovnou k němu */ if (out && near < 14) { const dx = P.x - p.position.x, dz = P.z - p.position.z, d = Math.hypot(dx, dz) || 1; if (d < 1.9) H.L = []; else H.L = [[P.x - dx / d * 1.6, P.z - dz / d * 1.6]]; } if (walk(p, H.L, dt) || H.t > 25) { H.st = 'stoji'; H.t = 0; } }
    else if (H.st === 'stoji') {
      see(); if (!H.op && out && Math.hypot(P.x - p.position.x, P.z - p.position.z) < 3 && !c.menu) { H.op = 1; c.open('zav:ridic'); } if (H.ko) { H.st = 'odchod'; H.t = 0; H.L = [door(q)]; }
      else if (H.ok === 2) { H.st = 'tlaci'; X.Q = { st: 'jdou', t: 0, who: ['r'], fam: false, p: [p] }; } else if (H.ok) { const a = hookA(q); H.st = 'lano1'; H.t = 0; const l = Math.hypot(a[0] - p.position.x, a[2] - p.position.z) || 1; H.L = [[a[0] + (p.position.x - a[0]) / l * .55, a[2] + (p.position.z - a[2]) / l * .55]]; }
      else if (H.t > 150) { c.say('„Tak já zase pojedu.“ Řidič nasedá.'); H.ko = 1; }
    }
    else if (H.st === 'tlaci') { if (!X.Q) { H.st = 'hotovo'; H.t = 0; H.x2 = S.car.zap ? '„Víc už nesvedu. Zkuste to ještě odházet.“' : '„No vidíte, stačilo se opřít.“'; } return; }
    else if (H.st === 'lano1') { if (walk(p, H.L, dt)) { const a = hookA(q); face(p, Math.atan2(a[0] - p.position.x, a[2] - p.position.z), dt); H.k = (H.k || 0) + dt; p.kl = 1; if (H.k > 1.5) { p.kl = 0; H.k = 0; const f = Drive.fwd(v.yaw), e = (a[0] - v.x) * f[0] + (a[2] - v.z) * f[1] > 0 ? 1 : -1; H.e = e; H.st = 'lano2'; H.L = round(v, p, e); c.play('click'); } } }
    else if (H.st === 'lano2') { if (walk(p, H.L, dt)) { const b = hookB(v, H.e); face(p, Math.atan2(b[0] - p.position.x, b[2] - p.position.z), dt); H.k = (H.k || 0) + dt; p.kl = 1; if (H.k > 1.7) { p.kl = 0; H.k = 0; const a = hookA(q); L0 = Math.hypot(a[0] - b[0], a[2] - b[2]) + .4; H.st = 'zpet'; H.L = [door(q)]; const s = round(v, p, H.e); void s; c.play('click'); c.say('„Lano drží. Nestůjte vedle něj, sedněte za volant a zlehka přidejte, až se napne.“'); } } }
    else if (H.st === 'zpet') { if (walk(p, H.L, dt)) { p.visible = false; c.play('cardoor'); H.st = 'tah'; H.t = 0; H.go = 0; bad = 0; q.stop = undefined; q.lim = 0; } }
    else if (H.st === 'tah') {
      if (out) { q.lim = 0; H.go = 0; if (H.t > 60 && !H.hn) { H.hn = 1; c.play('honk2'); c.say('Řidič před tebou troubí. Čeká, až si sedneš za volant.'); } } else {
        H.go += dt; const r = Drive.rec(S, v.id), rd = Mapa.road(v.x, v.z), ok = v.w.every(w => !w.s.dp) && rd && rd.d < 3.4; if (H.go > 1.2) q.lim = ok || H.done ? 0 : 1.9 * Math.max(0, 1 - F / 9000); if (H.go > 1.2 && !H.said) { H.said = 1; c.play('honk2'); }
        if (ok) { H.done = (H.done || 0) + dt; if (H.done > 1.2 && Math.abs(v.u) < .6) { H.st = 'ven'; H.t = 0; const a = door(q); p.position.set(a[0], gy(a[0], a[1]), a[1]); p.visible = true; c.play('cardoor'); H.L = round(v, p, H.e); S.st.tah = (S.st.tah || 0) + 1; } } else H.done = 0;
        /* když to nejde, řidič to neurve násilím */ if (F > 7300 && Math.abs(v.u) < .06 && H.go > 1.2) { bad += dt; if (bad > 6) { bad = -14; H.go = -9; c.play('honk2'); c.say('„Ani se nehne! Odházejte sníh před koly a pod břichem, já počkám.“'); } } else bad = Math.max(0, bad - dt); void r;
      }
    }
    else if (H.st === 'ven') { q.lim = 0; if (walk(p, H.L, dt)) { H.k = (H.k || 0) + dt; p.kl = 1; if (H.k > 1.6) { p.kl = 0; H.k = 0; H.st = 'hotovo'; H.t = 0; H.op = 0; c.play('click'); if (H.own && S.pk) c.say('Lano je zpátky v autě.'); } } }
    else if (H.st === 'hotovo') { see(); if (!H.op && out && Math.hypot(P.x - p.position.x, P.z - p.position.z) < 4 && !c.menu) { H.op = 1; c.open('zav:ridic'); } if (S.car.in && H.t > 2 && !H.bb) { H.bb = 1; c.say('„Hotovo, lano je dole. A pomalu, ano?“ Řidič mává a jde ke svému autu.'); H.ko = 1; } if (H.ko || H.t > 90) { H.st = 'odchod'; H.t = 0; H.L = [door(q)]; } }
    else if (H.st === 'odchod') { if (walk(p, H.L, dt)) { p.visible = false; c.play('cardoor'); H.st = 'odjezd'; H.t = 0; q.stop = q.lim = undefined; } }
    else if (H.st === 'odjezd') { if (H.t > 14 || Math.hypot(q.position.x - P.x, q.position.z - P.z) > 130) return end(S); }
    if (!X.H) return; if (p && p.visible) c.act(p, p.kl ? 'klek' : p.wk ? 'walk' : c.menu === 'zav:ridic' ? 'talk' : H.st === 'stoji' ? 'idle' : 'idle', 1.2);
    const on = p && p.visible && (H.st === 'stoji' || H.st === 'hotovo'); if (on) { sp.label = H.nm + ', ' + (H.sex === 'w' ? 'řidička' : 'řidič'); sp.x0 = p.position.x - .32; sp.x1 = p.position.x + .32; sp.z0 = p.position.z - .32; sp.z1 = p.position.z + .32; sp.y0 = p.position.y + .5; sp.y1 = p.position.y + 1.78; } else sp.y0 = sp.y1 = -99;
    /* lano: nejdřív ho řidič táhne v ruce, pak visí mezi auty */
    v.tah = null; if (H.st === 'lano2') { const a = hookA(q), hd = p.kl ? .46 : -.2, h = [p.position.x + Math.sin(p.rotation.y) * hd, p.position.y + (p.kl ? .5 : .95), p.position.z + Math.cos(p.rotation.y) * hd]; draw(a, h, Math.hypot(a[0] - h[0], a[2] - h[2]) * 1.05 + .3); }
    else if (H.st === 'zpet' || H.st === 'tah' || H.st === 'ven') {
      const a = hookA(q), b = hookB(v, H.e), dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2], d = Math.hypot(dx, dy, dz) || 1; draw(a, b, L0); if (H.st === 'tah' && !out) { const rate = (d - (H.d || d)) / Math.max(.004, dt); const f = d > L0 ? cl((d - L0) * 15000 + rate * 2600, 0, 11500) : 0; F += (f - F) * Math.min(1, dt * 18); if (F > 1) v.tah = [dx / d * F, dz / d * F, H.e > 0 ? v.sp.hl - v.sp.cg : -(v.sp.hl + v.sp.cg)]; if (d > L0 + 1.6) { c.play('snap'); c.say('Lano prasklo! Prudké škubnutí nevydrží žádné.', 'bad'); if (H.own) M.take(S, 'lano'); H.st = 'hotovo'; H.t = 0; H.op = 0; H.x2 = '„To bylo moc zostra. Druhé lano nemám, je mi líto.“'; const e = door(q); p.position.set(e[0], gy(e[0], e[1]), e[1]); p.visible = true; F = 0; v.tah = null; rope.visible = false; } } else F = 0; H.d = d;
    } else rope.visible = false;
  }
  /* lidé, kteří tlačí: dojdou k autu, opřou se a jdou s ním, dokud se nerozjede */
  function pushers(S, dt, c, v) {
    const Q = X.Q, P = c.P, r = Drive.rec(S, v.id), f = Drive.fwd(v.yaw), g = Drive.rgt(v.yaw); Q.t += dt; if (Math.hypot(P.x - v.x, P.z - v.z) > 70) Q.st = 'pryc';
    if (!Q.P) {
      /* tlačí se tam, kde je blíž pevná cesta */ let best = 1e9; Q.dir = 1; for (const d of [1, -1]) for (let s = 1; s < 26; s++) if (!(Mapa.surface(v.x + f[0] * s * d, v.z + f[1] * s * d).dp > 0)) { if (s < best) { best = s; Q.dir = d; } break; }
      Q.P = Q.p || Q.who.map((id, i) => { let p; if (Q.fam) { const k = Rodina.fig(S, id); p = men['f' + k] || (men['f' + k] = People.make(k, 'out')); if (!p.parent) W.scene.add(p); X.out.add(id); } else p = man(2 + i); const a = Q.fam ? [v.x + g[0] * (i ? -1.6 : 1.6) - f[0] * .4, v.z + g[1] * (i ? -1.6 : 1.6) - f[1] * .4] : (() => { const l = Math.hypot(v.x, v.z - 14) || 1, k = Math.min(24, l); return [v.x - v.x / l * k + i * .8, v.z - (v.z - 14) / l * k + i * .5]; })(); p.visible = true; p.position.set(a[0], gy(a[0], a[1]), a[1]); p.soft = .35; return p; }); if (!Q.fam && Q.who[0] !== 'r') c.play('dooro');
      Q.L = Q.P.map((p, i) => { const L = round(v, p, -Q.dir); L[L.length - 1] = null; return L; });
    }
    const slot = i => { const n = Q.P.length, o = n === 1 ? 0 : n === 2 ? (i ? .5 : -.5) : [-.62, .62, 0][i], l = (v.sp.hl + .7) * -Q.dir; return [v.x + f[0] * l + g[0] * o, v.z + f[1] * l + g[1] * o]; }, opora = i => { const s = slot(i), k = .74 * Q.dir; return [s[0] + f[0] * k, v.y + (Q.dir > 0 ? 1.08 : .72), s[1] + f[1] * k]; }; let ready = 0; const thr = S.car.in && v.thr > .12 && (v.gear < 0 ? -1 : 1) === Q.dir, D = v.w.reduce((a, w) => a + (w.s.d0 || 0), 0);
    Q.P.forEach((p, i) => {
      p.wk = 0; let k = 'idle'; if (Q.st === 'jdou') { const L = Q.L[i], s = slot(i); if (L.length && L[0] === null) L[0] = s; if (walk(p, L, dt, Q.fam ? 1.6 : 2.1)) { ready++; face(p, Math.atan2(f[0] * Q.dir, f[1] * Q.dir), dt); } k = p.wk ? 'walk' : 'idle'; }
      else if (Q.st === 'tlaci') { const s = slot(i); p.position.x = s[0]; p.position.z = s[1]; p.position.y = gy(s[0], s[1]); face(p, Math.atan2(f[0] * Q.dir, f[1] * Q.dir), dt, 12); p.opora = opora(i); k = 'tlaci'; }
      else if (Q.st === 'mava') k = 'mava'; else if (Q.st === 'pryc') { if (Q.fam) { p.visible = false; } else { const l = Math.hypot(v.x, v.z - 14) || 1; go(p, p.position.x - v.x / l * 3, p.position.z - (v.z - 14) / l * 3, 1.5, dt); k = 'walk'; } }
      c.act(p, k, k === 'tlaci' ? Math.abs(v.u) : 1.3);
    });
    v.tah = v.tah || null; if (Q.st === 'jdou' && ready === Q.P.length) { Q.st = 'tlaci'; Q.t = 0; c.say(Q.dir > 0 ? '„Opřeno. Dvojku, zlehka plyn. Hej rup!“' : '„Opřeno. Zpátečku, zlehka plyn. Hej rup!“'); }
    else if (Q.st === 'tlaci') { if (thr) { const n = Q.P.length * (Q.who[0] === 'r' ? 520 : 430) * (1 + .3 * Math.sin(c.time * 5)) * Math.max(0, 1 - Math.abs(v.u) / 2.2); v.tah = [f[0] * n * Q.dir, f[1] * n * Q.dir, 0]; } else if (Q.t > .2) v.tah = null; if (Math.abs(v.u) > 1.9 || !D && Math.abs(v.u) > .3 || !D && !r.zap) { v.tah = null; Q.st = 'mava'; Q.t = 0; if (Q.who[0] === 'n') S.st.zatl = (S.st.zatl || 0) + 1; c.say(Q.fam ? '„Jede to! Počkej na nás!“' : '„Je venku! Příště radši po silnici.“'); } else if (Q.t > 200) { Q.st = 'pryc'; Q.t = 0; v.tah = null; c.say('„Takhle to nepůjde. Musí se to nejdřív odházet.“'); } }
    else if (Q.st === 'mava' && Q.t > 3.4) { Q.st = 'pryc'; Q.t = 0; } else if (Q.st === 'pryc' && (Q.fam || Q.who[0] === 'r' || Q.t > 14)) { if (Q.who[0] !== 'r') for (const p of Q.P) p.visible = false; X.out.clear(); X.Q = null; v.tah = null; }
  }
  function matsUp(S, dt, c, v) {
    const L = S.mats || []; mats.forEach((m, i) => {
      const q = L[i], s = ks[i]; if (!q) { m.visible = false; s.y0 = s.y1 = -99; return; } const d0 = Mapa.surface(q[0], q[1]).dp || 0; m.visible = true;
      /* příliš plynu: kolo kobereček vystřelí za sebe */ if (S.car.in && !q[3]) for (let k = 0; k < 2; k++) { const w = v.w[k]; if (Math.hypot(w.x - q[0], w.zz - q[1]) < .55 && w.sl > 3.6) { q.h = (q.h || 0) + dt; if (q.h > .4) { const f = Drive.fwd(v.yaw), e = w.om > 0 ? -1 : 1; q.h = 0; q[3] = 1; m.fl = { t: 0, a: [q[0], q[1]], b: [q[0] + f[0] * 3.4 * e + (k ? .5 : -.5), q[1] + f[1] * 3.4 * e] }; q[0] = +m.fl.b[0].toFixed(2); q[1] = +m.fl.b[1].toFixed(2); c.play('flap'); if (!S.once.kob) { S.once.kob = 1; c.say('Kobereček vystřelil zpod kola. Příště jen zlehka plyn.'); } } } }
      if (m.fl) { const t = m.fl.t = Math.min(1, m.fl.t + dt * 1.7), a = m.fl.a, b = m.fl.b, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; m.position.set(x, Mapa.vis(x, z) + .02 + t * (1 - t) * 3.2, z); m.rotation.set(t * 7, q[2] + t * 3, t * 4); if (t >= 1) { m.fl = null; q[2] += 3; } } else { m.position.set(q[0], q[3] ? Mapa.vis(q[0], q[1]) + .02 : Mapa.h(q[0], q[1]) - .02 - .2 * d0, q[1]); m.rotation.set(0, q[2], 0); }
      s.x0 = m.position.x - .4; s.x1 = m.position.x + .4; s.z0 = m.position.z - .4; s.z1 = m.position.z + .4; s.y0 = m.position.y - .05; s.y1 = m.position.y + .3; if (S.car.in || Math.hypot(v.x - q[0], v.z - q[1]) < 1.2) s.y0 = s.y1 = -99;
    });
  }
  Y.update = (S, dt, c) => {
    if (!KT) return; if (S !== S0) { S0 = S; end(S); X.Q = null; X.out.clear(); for (const k in men) men[k].visible = false; } const v = Drive.veh(S), r = Drive.rec(S, v.id); if (dt > .5) return; if (!X.H && !X.Q && v.tah) v.tah = null;
    if (X.H) driver(S, dt, c, v); if (X.Q) pushers(S, dt, c, v); matsUp(S, dt, c, v);
    /* pásky na pneumatikách se časem utrhnou */ if (r.pas > 0) { r.pas -= Math.abs(v.u) * dt; if (r.pas <= 0) { r.pas = 0; c.say('Poslední pásek na pneumatice se utrhl.'); } }
    /* výfuk pod sněhem */ if (v.id === 'saab' && (eng -= dt) <= 0) { eng = .4; const f = Drive.fwd(v.yaw), g = Drive.rgt(v.yaw), x = v.x - f[0] * (v.sp.hl + .12) + g[0] * .42, z = v.z - f[1] * (v.sp.hl + .12) + g[1] * .42; S.car.vyf = v.w[2].s.d0 > 0 && !(Math.abs(v.u) > .3) && Snih.level(x, z) > v.y + .37 ? 1 : 0; }
  };
  root.Zavej3D = Y;
})();
if (typeof module !== 'undefined') module.exports = X;
})(typeof window !== 'undefined' ? window : globalThis);
