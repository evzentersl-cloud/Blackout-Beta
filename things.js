/* Živá ulice: věci na zemi a v letu, kolemjdoucí, útočník, holubi a zajíc, palety a kamna. Pravidla jsou ve street.js. */
(function () {
'use strict';
let K, W, T3, scene, X = null; const PI = Math.PI, G = () => Street, IT = () => Street.IT;
const KAM = [9.1, 9.35], cl = (v, a, b) => Math.max(a, Math.min(b, v)), v3 = (x, y, z) => new T3.Vector3(x, y, z);
const zone = (y, z) => y > 15 ? 'flat' : z > 6.1 ? 'out' : 'stairs';
const spotOf = (id, label) => { const s = { id, label, x0: 0, y0: -9, z0: 0, x1: 0, y1: -9, z1: 0, far: 2.6 }; W.spots.push(s); return s; };
const box = (s, x, y, z, r, h) => { s.x0 = x - r; s.x1 = x + r; s.z0 = z - r; s.z1 = z + r; s.y0 = y; s.y1 = y + h; };
const add = m => { scene.add(m); return m; };

/* ---------- stavba ---------- */
function build() {
  scene = W.scene; X = { drops: new Map(), fly: [], birds: [], S: null, swing: 0 };
  /* palety opřené o večerku */
  const plank = '#b78f5c', dk = '#8f6c42'; X.pals = [0, 1, 2, 3, 4, 5].map(i => {
    const s = ['HT', 'blue', 'MB', 'HT', 'none', 'HT'][i], c = s === 'blue' ? '#2f5f9a' : s === 'none' ? '#8b9468' : plank, c2 = s === 'blue' ? '#264e80' : s === 'none' ? '#747c55' : dk, P = [], b = (q, x, y, z, w, h, d) => P.push([K.BX, q, x, y, z, 0, 0, 0, w, h, d]);
    for (let k = 0; k < 5; k++) b(k % 2 ? c : c2, -.35 + k * .175, .6, .066, .125, 1.2, .021); for (const y of [.06, .6, 1.14]) { b(c, 0, y, .045, .8, .1, .021); for (const x of [-.34, 0, .34]) b(c2, x, y, 0, .1, .1, .075); } for (const x of [-.34, 0, .34]) b(c, x, .6, -.047, .1, 1.2, .021); for (let k = 0; k < 5; k++) for (const y of [.06, .6, 1.14]) b('#5c6062', -.35 + k * .175 + .03, y + .02, .0775, .008, .008, .003);
    const g = new T3.Group(); g.add(K.mesh(K.merge(P), 'out')); if (s === 'HT' || s === 'MB') { const t = new T3.Mesh(new T3.PlaneGeometry(.12, .09), K.patch(new T3.MeshLambertMaterial({ map: K.canvasTex(128, 96, q => { q.fillStyle = c; q.fillRect(0, 0, 128, 96); q.strokeStyle = q.fillStyle = '#2a180c'; q.lineWidth = 4; q.strokeRect(6, 6, 116, 84); q.font = 'bold 52px sans-serif'; q.textAlign = 'center'; q.fillText(s, 64, 66); }) }), 'out')); t.position.set(0, .87, .079); g.add(t); }
    const side = i > 2; g.position.set(side ? 28.3 : 25.25 + i * .95, 0, side ? 34.1 + (i - 3) * 1.05 : 32.72); g.rotation.set(-.2, side ? PI / 2 : PI, 0, 'YXZ'); add(g); const p = spotOf('pal:' + i, 'Paleta'); box(p, side ? 28.35 : g.position.x, 0, side ? g.position.z : 32.65, .42, 1.25); p.when = S => S.pals && S.pals[i].st < 2; g.spot = p; return g;
  });
  /* místo na kamna: cihly přibývají podle stavu */
  X.kam = new T3.Group(); X.kam.scale.setScalar(1.35); X.kam.position.set(KAM[0], 0, KAM[1]); add(X.kam); X.br = [[-.2, .035, .1, PI / 2], [.2, .035, .1, PI / 2], [0, .035, -.14, 0], [-.2, .107, .1, PI / 2], [.2, .107, .1, PI / 2], [0, .107, -.14, 0]].map(([x, y, z, r]) => { const m = Items.make('brick', 'out'); m.position.set(x, y - .035, z); m.rotation.y = r; m.scale.set(1, 1.6, 1); m.position.y = (y > .1 ? .112 : 0); X.kam.add(m); return m; });
  X.gr = Items.make('grate', 'out'); X.gr.scale.set(1.12, 1.4, 1.15); X.gr.position.set(0, .222, .02); X.kam.add(X.gr); X.pot = Items.make('pot', 'out'); X.pot.position.set(0, .245, .0); X.kam.add(X.pot); X.food = { saus: Items.make('sausage', 'out'), bird: Items.make('pigeon', 'out'), carp: Items.make('carp', 'out'), ash: Items.make('potato', 'out') }; for (const k in X.food) { X.food[k].position.set(0, .245, .02); X.kam.add(X.food[k]); }
  X.mark = K.mesh(K.merge([[new T3.TorusGeometry(.42, .02, 4, 26), '#c9b48a', 0, .01, 0, PI / 2, 0, 0]]), 'out'); X.kam.add(X.mark);
  const fl = K.canvasTex(64, 128, g => { g.clearRect(0, 0, 64, 128); const q = g.createLinearGradient(0, 128, 0, 6); q.addColorStop(0, '#fff2b0'); q.addColorStop(.35, '#ffae3a'); q.addColorStop(.75, '#e2501a'); q.addColorStop(1, 'rgba(180,40,10,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(32, 4); g.bezierCurveTo(44, 46, 62, 70, 52, 112); g.quadraticCurveTo(32, 134, 12, 112); g.bezierCurveTo(4, 74, 26, 52, 32, 4); g.fill(); });
  X.fl = [0, 1, 2, 3, 4].map(i => { const m = new T3.Mesh(new T3.PlaneGeometry(.17, .3), new T3.MeshBasicMaterial({ map: fl, transparent: true, depthWrite: false, side: T3.DoubleSide, blending: T3.AdditiveBlending })); m.position.set((i - 2) * .07, .13, .06 - i % 2 * .1); m.rotation.y = i * 1.3; X.kam.add(m); return m; });
  X.coal = K.glow('#ff6a1e', new T3.BoxGeometry(.24, .03, .2), 0, .02, .05); X.kam.add(X.coal); X.lit = new T3.PointLight(0xff8a3c, 0, 9, 1.5); X.lit.position.set(KAM[0], .6, KAM[1] + .3); add(X.lit);
  { const n = 22, g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(new Float32Array(n * 3), 3)); X.smk = new T3.Points(g, new T3.PointsMaterial({ map: K.canvasTex(32, 32, q => { const r = q.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); q.clearRect(0, 0, 32, 32); q.fillStyle = r; q.fillRect(0, 0, 32, 32); }), size: .5, transparent: true, opacity: .25, depthWrite: false, color: 0x9a9a9a })); X.smk.frustumCulled = false; X.kam.add(X.smk); }
  const ks = spotOf('kamna', 'Kamna'); box(ks, KAM[0], 0, KAM[1], .55, .75); X.ks = ks; X.kc = K.col(KAM[0] - .4, 0, KAM[1] - .34, KAM[0] + .4, .6, KAM[1] + .4);
  /* popelnice */
  box(spotOf('bin:0', 'Popelnice'), 2.2, 0, 7.3, .45, 1.4); box(spotOf('bin:1', 'Popelnice'), 5.5, 0, 11.1, .38, 1.1);
  /* kolemjdoucí */
  X.ws = W.walkers.map((p, i) => { const s = spotOf('walk:' + i, 'Kolemjdoucí'); s.when = S => p.visible && !p.gone && (S.folk[i] || {}).st !== 9 && !(S.mug && S.mug.i === i); return s; });
  const who = (k, o) => { const p = K.person(o, 'out'); p.visible = false; add(p); return p; };
  X.men = { hood: who('hood', { who: 'hood' }), drunk: who('drunk', { who: 'drunk' }), dad: who('dad', { who: 'dad' }) };
  X.mugS = spotOf('mug:0', 'Člověk'); X.mugS.far = 3;
  /* holubi a zajíc */
  const part = (id, a, x, y, z) => { const m = K.mesh(K.merge(a), 'out'); m.position.set(x || 0, y || 0, z || 0); return m; };
  for (let i = 0; i < 7; i++) { const c = ['#76828e', '#5f6b77', '#8d98a2'][i % 3], g = new T3.Group(); g.add(part('b', [[Items.ball(.13, .1, .22, .01, 1), c, 0, .1, 0, -.2, 0, 0], [K.BX, '#3d444a', 0, .09, .15, .15, 0, 0, .07, .01, .12], [K.CY, '#b0503c', .025, .03, 0, 0, 0, 0, .007, .06, .007], [K.CY, '#b0503c', -.025, .03, 0, 0, 0, 0, .007, .06, .007]])); const h = part('h', [[Items.ball(.06, .09, .07, 0, 1), '#49685f', 0, .03, -.01], [Items.ball(.052, .05, .058, 0, 2), '#66717c', 0, .08, -.02], [K.CO, '#2a2c2e', 0, .075, -.058, -PI / 2, 0, 0, .013, .026, .013], [K.SP, '#d8702a', .024, .088, -.03, 0, 0, 0, .009, .009, .009], [K.SP, '#d8702a', -.024, .088, -.03, 0, 0, 0, .009, .009, .009]], 0, .12, -.09); g.add(h);
    const w = [-1, 1].map(s => { const q = part('w', [[Items.ball(.24, .014, .13, .02, 2), '#98a3ac', s * .12, 0, .02], [K.BX, '#3d444a', s * .15, .003, .06, 0, 0, 0, .16, .006, .02]], s * .045, .135, 0); g.add(q); return q; }); g.visible = false; add(g); X.birds.push({ g, h, w, k: 'pigeon', st: 'off', t: i * .4, x: 0, z: 0, a: 0, home: i < 4 ? 0 : 1, ph: i * 1.7 }); }
  { const g = new T3.Group(), f = '#8a6c4c'; g.add(part('b', [[Items.ball(.17, .2, .36, .02, 1), f, 0, .17, .02], [Items.ball(.05, .05, .05, .1, 1), '#efe9dc', 0, .19, .2], [Items.ball(.06, .1, .14, 0, 1), '#7c5f42', .07, .1, .12], [Items.ball(.06, .1, .14, 0, 1), '#7c5f42', -.07, .1, .12], [K.CY, f, .04, .07, -.12, .1, 0, 0, .03, .15, .03], [K.CY, f, -.04, .07, -.12, .1, 0, 0, .03, .15, .03]])); const h = part('h', [[Items.ball(.095, .1, .14, .01, 2), '#93765a', 0, .02, -.03], [Items.ball(.032, .17, .02, 0, 1), '#7a5c40', .028, .14, .02, .2, 0, -.12], [Items.ball(.032, .17, .02, 0, 1), '#7a5c40', -.028, .14, .02, .2, 0, .12], [K.SP, '#15110e', .043, .04, -.05, 0, 0, 0, .016, .018, .016], [K.SP, '#15110e', -.043, .04, -.05, 0, 0, 0, .016, .018, .016]], 0, .27, -.15); g.add(h); g.visible = false; add(g); X.birds.push({ g, h, w: [], k: 'hare', st: 'off', t: 2, x: 0, z: 0, a: 0, ph: 0 }); }
}

/* ---------- věci na zemi ---------- */
function drops(S) {
  if (X.S !== S) { for (const q of X.drops.values()) gone(q); X.drops.clear(); X.S = S; X.fly = []; W.walkers.forEach(p => { p.gone = false; }); }
  const live = new Set(); for (const d of S.drops) { live.add(d.k); if (X.drops.has(d.k)) continue; const z = zone(d.y, d.z), m = Items.make(d.id, z), s = spotOf('item:' + d.k, 'Vzít: ' + IT()[d.id].h), b = m.box; m.position.set(d.x, d.y, d.z); m.rotation.y = d.r; add(m); const r = Math.max(.14, Math.min(.42, Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * .5)); s.d = d; s.small = 1; box(s, d.x, d.y - .03, d.z, r, Math.max(.2, b.max.y - b.min.y + .08)); X.drops.set(d.k, { d, m, s, r }); }
  for (const [k, q] of X.drops) if (!live.has(k)) { gone(q); X.drops.delete(k); }
}
function gone(q) { scene.remove(q.m); const i = W.spots.indexOf(q.s); if (i >= 0) W.spots.splice(i, 1); }
/* hod: síla 0 = jen položit před sebe, 1 = hodit naplno */
function toss(S, id, k, c) {
  const { cam, P } = c, dir = cam.getWorldDirection(v3()), at = cam.position.clone().add(dir.clone().multiplyScalar(.45)).add(v3(0, -.22, 0)); if (c.blocked(at.x, at.z, P.y)) { at.x = P.x; at.z = P.z; }
  const d = G().drop(S, id, at.x, at.y, at.z, P.yaw + PI / 2); if (!d) return; drops(S); const sp = 1.4 + k * (11 - Math.min(6, IT()[id].w * 1.6)); X.fly.push({ d, v: dir.multiplyScalar(sp).add(v3(0, k > .1 ? 1.8 : .4, 0)), t: 0, k, hot: k > .25, r: (Math.random() - .5) * 9 * k }); c.play(k > .2 ? 'whoosh' : 'take');
}
function stopAt(q, y) { q.d.y = y; q.d.x = +q.d.x.toFixed(2); q.d.z = +q.d.z.toFixed(2); const e = X.drops.get(q.d.k); if (e) { e.m.position.set(q.d.x, q.d.y, q.d.z); e.m.rotation.set(0, q.d.r, 0); box(e.s, q.d.x, q.d.y - .03, q.d.z, e.r, .26); } }
function flight(S, dt, c) {
  for (let i = X.fly.length; i--;) {
    const q = X.fly[i], d = q.d, e = X.drops.get(d.k); if (!e) { X.fly.splice(i, 1); continue; } const n = Math.max(1, Math.ceil(q.v.length() * dt / .15)), h = dt / n; let end = false; q.t += dt;
    for (let j = 0; j < n && !end; j++) {
      q.v.y -= 9.8 * h; const x = d.x + q.v.x * h, z = d.z + q.v.z * h; if (c.blockedY(x, d.y, z)) { q.v.x *= -.25; q.v.z *= -.25; if (q.hot && !Zvuk.hitGround(d.id, [d.x, d.y, d.z], .9)) c.play('thud'); q.hot = false; } else { d.x = cl(x, -600, 1100); d.z = z; } d.y += q.v.y * h;
      const g = c.ground(d.x, d.z, d.y + .1); const y = g > -20 ? g : 0; if (d.y <= y) { d.y = y; if (q.v.y < -2.2) { q.v.y *= -.22; q.v.x *= .5; q.v.z *= .5; if (!Zvuk.hitGround(d.id, [d.x, d.y, d.z], .3 + q.t * .5)) c.play('thud'); q.hot = false; } else end = true; }
      if (q.hot && !end && hitAll(S, d.x, d.y, d.z, d.id, true, .45)) { q.hot = false; q.v.multiplyScalar(-.15); }
    }
    e.m.position.set(d.x, d.y, d.z); e.m.rotation.x += q.r * dt; e.m.rotation.y += q.r * dt * .6; if (end) { stopAt(q, d.y); X.fly.splice(i, 1); }
  }
}
/* koho rána zasáhla */
function hitAll(S, x, y, z, id, thrown, r) {
  for (const b of X.birds) if (b.st !== 'off' && Math.hypot(b.g.position.x - x, b.g.position.z - z) < (b.k === 'hare' ? .4 : .3) + r * .4 && Math.abs(b.g.position.y + .15 - y) < .7) { G().kill(S, b.k, +b.g.position.x.toFixed(2), +b.g.position.z.toFixed(2)); b.st = 'off'; b.t = 60; b.g.visible = false; scare(b.g.position.x, b.g.position.z, 9); return true; }
  const m = X.mug; if (m && S.mug && ['come', 'talk', 'fight'].includes(S.mug.st) && Math.hypot(m.position.x - x, m.position.z - z) < r && y < 2.1) { G().strike(S, 'mug', id, thrown); return true; }
  if (!S.mug) for (let i = 0; i < W.walkers.length; i++) { const p = W.walkers[i]; if (p.visible && !p.gone && Math.hypot(p.position.x - x, p.position.z - z) < r && y < 2.1) { G().strike(S, i, id, thrown); return true; } }
  return false;
}
/* klik s věcí v ruce: úder, výstřel */
function attack(S, id, c) {
  if (X.swing > 0) return; const { cam, P } = c, q = IT()[id], dir = cam.getWorldDirection(v3());
  if (q && q.gun) {
    X.swing = id === 'airgun' ? .9 : .55; if (!G().shot(S, id)) return; X.kick = 1; c.play(id === 'airgun' ? 'shot' : 'twang');
    if (id === 'sling') { const p = cam.position.clone().add(dir.clone().multiplyScalar(.5)); S.inv.stone++; S.pk.stone = (S.pk.stone || 0) + 1; S.own.stone = S.inv.stone; const d = G().drop(S, 'stone', p.x, p.y, p.z, 0); drops(S); X.fly.push({ d, v: dir.multiplyScalar(26).add(v3(0, .8, 0)), t: 0, k: 1, hot: true, r: 12 }); scare(P.x, P.z, 5); return; }
    let hit = false; for (let t = .8; t < 45 && !hit; t += .16) { const p = cam.position.clone().add(dir.clone().multiplyScalar(t)); if (c.blockedY(p.x, p.y, p.z)) break; hit = hitAll(S, p.x, p.y, p.z, id, false, .34); } scare(P.x, P.z, 30); return;
  }
  X.swing = q && q.w > 1.2 ? .75 : .5; X.hitAt = .22; X.hitId = id; c.play('whoosh');
}
function scare(x, z, r) { for (const b of X.birds) if (b.st === 'walk' && Math.hypot(b.g.position.x - x, b.g.position.z - z) < r) { b.st = 'flee'; b.t = 0; b.a = Math.atan2(b.g.position.x - x, b.g.position.z - z) + (Math.random() - .5); } }

/* ---------- chůze za cílem s obcházením překážek ---------- */
function step(p, tx, tz, v, dt, c) {
  const a = Math.atan2(tx - p.position.x, tz - p.position.z); for (const o of [0, .6, -.6, 1.2, -1.2, 1.9, -1.9]) { const q = a + o * (p.sd || 1), x = p.position.x + Math.sin(q) * v * dt, z = p.position.z + Math.cos(q) * v * dt; if (!c.blocked(x + Math.sin(q) * .2, z + Math.cos(q) * .2, 0)) { p.position.x = x; p.position.z = z; turn(p, q, dt); return true; } } p.sd = -(p.sd || 1); return false;
}
function turn(p, a, dt) { let d = a - p.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); p.rotation.y += d * Math.min(1, dt * 8); }

/* ---------- kolemjdoucí ---------- */
function walkers(S, dt, c) {
  const { P, on, night, d, act, menu } = c;
  W.walkers.forEach((p, i) => {
    const f = S.folk[i], s = X.ws[i], mine = S.mug && S.mug.i === i; if (mine) return; if (p.gone) { p.visible = false; if (!S.mug) { p.gone = false; p.position.set(p.dir * -38, 0, p.lane); S.folk[i] = null; } else return; }
    p.visible = !night || i < 1; if (Math.abs(p.position.x) > 38) { p.dir = -Math.sign(p.position.x); p.position.x = Math.sign(p.position.x) * 37.9; if (S.t > -12.5) S.folk[i] = null; } if (!S.folk[i]) G().persona(S, i); const q = S.folk[i], ds = Math.hypot(p.position.x - P.x, p.position.z - P.z), talk = menu === 'walk:' + i;
    if (p.wait > 0) p.wait -= dt; if (q.k === 'trade' && q.st !== 9 && !p.told && ds < 6 && P.y < 1) { p.told = q.id; p.wait = 9; c.say('Člověk s taškou na tebe kývne: „Nechcete něco vyměnit?“'); } if (q.k === 'rude' && q.st !== 9 && p.told !== q.id && ds < 3.5 && P.y < 1) { p.told = q.id; p.wait = 5; c.say('„Co čumíš?“ zavrčí někdo proti tobě.', 'bad'); } if (p.told && p.told !== q.id) p.told = 0;
    const wary = G().weap(S) && ds < 4 && P.y < 1 && q.k !== 'rude';
    if (talk || p.wait > 0 && ds < 7) { turn(p, Math.atan2(P.x - p.position.x, P.z - p.position.z), dt); act(p, wary ? 'surrender' : talk ? 'talk' : 'idle'); }
    else { p.position.x += p.dir * p.sp * dt; p.position.z += (p.lane - p.position.z) * Math.min(1, dt); turn(p, p.dir * PI / 2, dt); act(p, 'walk', p.sp); }
    p.lamp.visible = !on && d < .3; s.label = q.k === 'trade' ? 'Člověk s taškou: výměna' : 'Kolemjdoucí'; box(s, p.position.x, .1, p.position.z, .42, 1.8);
  });
}
/* ---------- konflikt ---------- */
function mug(S, dt, c) {
  const { P, act } = c, m = S.mug, s = X.mugS; if (!m) { if (X.mug) { X.mug.visible = false; X.mug = null; } box(s, 0, -9, 0, 0, 0); return; }
  let p = X.mug; if (!p) {
    if (m.i >= 0) { p = W.walkers[m.i]; X.ws[m.i] && box(X.ws[m.i], 0, -9, 0, 0, 0); } else { p = X.men[m.k] || X.men.hood; for (let t = 0; t < 30; t++) { const a = Math.random() * 7, r = 11 + Math.random() * 5, x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r; if (z > 7 && z < 44 && Math.abs(x) < 44 && !c.blocked(x, z, 0)) { p.position.set(x, 0, z); break; } if (t === 29) p.position.set(P.x + 8, 0, 22.8); } } X.mug = p; p.visible = true; p.at = 0; p.tk = 0; p.fr = 0; p.wait = 0;
    if (m.st === 'come') c.say(m.k === 'dad' ? 'Rychle k tobě jde nějaký chlap. Ruce má v kapsách.' : m.k === 'drunk' ? '„Héj! Počkej! Ty s tím baťohem!“' : 'Muž v kapuci přešel ulici a míří k tobě.', 'bad');
  }
  if (p.lamp) p.lamp.visible = false; const dx = P.x - p.position.x, dz = P.z - p.position.z, ds = Math.hypot(dx, dz), out = c.outside, face = () => turn(p, Math.atan2(dx, dz), dt); m.stun = Math.max(0, (m.stun || 0) - dt); box(s, p.position.x, 0, p.position.z, .45, 1.85); s.label = G().WHO[m.k];
  if (['come', 'talk', 'fight'].includes(m.st) && (!out || ds > 15)) { p.fr += dt; if (p.fr > (out ? .5 : 1.5)) { G().lost(S); c.close('mug:0'); } } else p.fr = 0;
  if (m.stun > 0 && m.st !== 'down') { act(p, 'stagger'); return; }
  if (m.st === 'come') { if (ds > 1.9) { step(p, P.x, P.z, 2.2, dt, c); act(p, 'walk', 2.2); } else { G().arrive(S); c.open('mug:0'); p.tk = 0; } }
  else if (m.st === 'talk') { p.tk += dt; if (ds > 2.3) { step(p, P.x, P.z, 3.35, dt, c); act(p, 'walk', 3.35); if (c.menu !== 'mug:0' && ds < 2.5) c.open('mug:0'); } else { face(); act(p, m.k === 'dad' ? 'talk' : 'fists'); if (c.menu !== 'mug:0' && p.tk > 1.5 && ds < 2.1) { c.open('mug:0'); } } if (p.tk > 22) { m.st = 'fight'; S.fights++; c.close('mug:0'); c.say('„Dost bylo čekání!“', 'bad'); } }
  else if (m.st === 'fight') { c.close('mug:0'); p.at -= dt; if (ds > 1.25) { step(p, P.x, P.z, 3.3, dt, c); act(p, 'walk', 3.3); if (p.at < .5) p.at = .5; } else { face(); act(p, p.at < .28 ? 'punch' : 'fists'); if (p.at <= 0) { p.at = 1.7; X.shake = .35; G().hurt(S); } } }
  else if (m.st === 'down') { p.position.y = 0; act(p, 'down'); }
  else { c.close('mug:0'); const v = m.st === 'flee' ? m.blind ? 2.2 : 4.4 : 1.5, a = Math.atan2(-dx, -dz) + (m.blind ? Math.sin(c.time * 5) * .7 : 0); p.away = (p.away || 0) + dt; step(p, p.position.x + Math.sin(a) * 5, p.position.z + Math.cos(a) * 5, v, dt, c); act(p, m.blind ? 'stagger' : 'walk', v); if (ds > 26 || p.away > 14) { p.away = 0; if (m.i >= 0) { p.gone = true; } p.visible = false; X.mug = null; S.mug = null; } }
}
/* ---------- zvířata ---------- */
const PERCH = [[-3, 11.9, 3.2, .7], [-2, 36, 6, 3]];
function animals(S, dt, c) {
  const { P, d, time } = c, far = P.y > 3; X.birds.forEach((b, i) => {
    const g = b.g, bird = b.k === 'pigeon'; if (b.st === 'off') { g.visible = false; if (far) return; if ((b.t -= dt) > 0) return; if (bird ? d < .35 : !(d < .75)) return; const H = bird ? PERCH[b.home] : [30, 39, 9, 3]; const x = H[0] + (Math.random() * 2 - 1) * H[2], z = H[1] + (Math.random() * 2 - 1) * H[3]; if (Math.hypot(x - P.x, z - P.z) < 9 || c.blocked(x, z, 0)) { b.t = 1; return; } b.st = 'walk'; b.t = 0; g.position.set(x, 0, z); g.visible = true; b.a = Math.random() * 6; }
    const ds = Math.hypot(g.position.x - P.x, g.position.z - P.z); b.t += dt;
    if (b.st === 'walk') { if (ds < (bird ? c.run ? 5.5 : 2.6 : c.run ? 11 : 6.5) && P.y < 2) { b.a = Math.atan2(g.position.x - P.x, g.position.z - P.z) + (Math.random() - .5) * .8; b.st = 'flee'; b.t = 0; if (bird) { if (!Zvuk.play('kri', { at: [g.position.x, .6, g.position.z], ref: 3, r: 1.35 })) c.play('flap'); else for (let i = 0; i < 5; i++) Zvuk.play('svih', { at: [g.position.x, 1 + i * .3, g.position.z], ref: 2, t: i * .1, v: .7, r: 1.2 }); } return; } const f = (b.t + b.ph) % 5, go = f < 1.8; if (go) { const v = bird ? .28 : .5, x = g.position.x + Math.sin(b.a) * v * dt, z = g.position.z + Math.cos(b.a) * v * dt; if (c.blocked(x, z, 0) || z < 10.6 || z > 13 && z < 32.6) b.a += 2; else { g.position.x = x; g.position.z = z; } b.h.position.z = (bird ? -.09 : -.15) + Math.sin(time * 9 + b.ph) * (bird ? .018 : 0); } else if (f - dt < 1.8) b.a += (Math.random() - .5) * 2.4; b.h.rotation.x = !go && f < 4 ? -.9 - Math.sin(time * 8 + i) * .4 : 0; b.h.position.y = (bird ? .12 : .27) + (b.h.rotation.x < -.3 ? bird ? -.05 : -.08 : 0); g.position.y = bird ? 0 : go ? Math.abs(Math.sin(time * 6)) * .05 : 0; g.rotation.y = b.a + PI; b.w.forEach((w, k) => { w.rotation.set(0, (k ? -1 : 1) * 1.25, (k ? -1 : 1) * .25); }); }
    else { const v = bird ? 6.5 : 8; if (!bird) { b.h.rotation.x = 0; const x = g.position.x + Math.sin(b.a) * v * dt, z = g.position.z + Math.cos(b.a) * v * dt; if (c.blocked(x, z, 0) || z < 33) b.a += .9; else { g.position.x = x; g.position.z = z; } g.position.y = Math.abs(Math.sin(b.t * 11)) * .3; g.rotation.y = b.a + PI; g.rotation.x = Math.cos(b.t * 11) * .3; } else { g.position.x += Math.sin(b.a) * v * dt; g.position.z += Math.cos(b.a) * v * dt; g.position.y += (3.4 + b.t) * dt; g.rotation.y = b.a + PI; b.w.forEach((w, k) => { w.rotation.set(0, 0, (k ? 1 : -1) * Math.sin(b.t * 32) * .95); }); } if (b.t > (bird ? 3.4 : 4)) { b.st = 'off'; b.t = 14 + Math.random() * 14; g.rotation.x = 0; } }
  });
}
/* ---------- kamna a palety ---------- */
function stove(S, dt, c) {
  const k = S.kam, on = k.fuel > 0, t = c.time, j = k.job, pots = j && !X.food[j.id]; X.br.forEach((m, i) => { m.visible = i < k.br; }); X.gr.visible = !!k.gr; X.mark.visible = !k.br && S.t > 0; X.kc.on = k.br > 2; X.ks.label = k.gr ? 'Kamna' : 'Místo na kamna';
  X.pot.visible = !!(k.gr && pots); for (const q in X.food) X.food[q].visible = !!(k.gr && j && j.id === q); X.coal.visible = on; if (on) X.coal.material.color.setRGB(1, .3 + Math.sin(t * 7) * .08, .08); X.fl.forEach((m, i) => { m.visible = on; const f = Math.min(1, .45 + k.fuel / 50); m.scale.set(1, f * (.75 + Math.sin(t * 13 + i * 2) * .2 + Math.sin(t * 21 + i) * .12), 1); m.position.y = .02 + .13 * m.scale.y; m.rotation.y = i * 1.3 + Math.sin(t * 3 + i) * .4; if (k.bad > 0) m.material.color.setRGB(.6, 1, .5); else m.material.color.setRGB(1, 1, 1); });
  X.lit.intensity = on ? 1.5 + Math.sin(t * 12) * .15 + Math.sin(t * 19) * .12 : 0; X.smk.visible = on; if (on) { const a = X.smk.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const q = (t * .22 + i / a.count) % 1; a.setXYZ(i, Math.sin(i * 2 + t * .7) * .12 * (1 + q * 3) + q * .9, .35 + q * 3.2, Math.cos(i * 3 + t * .5) * .12 * (1 + q * 2)); } a.needsUpdate = true; X.smk.material.color.setHex(k.bad > 0 ? 0x3f4a30 : 0x9a9a9a); X.smk.material.opacity = k.bad > 0 ? .6 : .22; }
  X.pals.forEach((g, i) => { g.visible = S.pals[i].st < 2; });
}
/* c = { P, cam, time, dt, on, night, d, act, menu, say, play, open, close, blocked, blockedY, ground, run, outside } */
function update(S, dt, c) {
  drops(S); flight(S, dt, c); if (c.P.y < 9 || !c.live) { walkers(S, dt, c); mug(S, dt, c); animals(S, dt, c); stove(S, dt, c); } else { walkers(S, dt, c); mug(S, dt, c); }
  if (X.swing > 0) { X.swing -= dt; if (X.hitAt > 0 && (X.hitAt -= dt) <= 0) { const p = c.cam.position.clone().add(c.cam.getWorldDirection(v3()).multiplyScalar(1.15)); hitAll(S, p.x, Math.min(p.y, 1.6), p.z, X.hitId, false, 1.05); } } X.kick = Math.max(0, (X.kick || 0) - dt * 4); X.shake = Math.max(0, (X.shake || 0) - dt);
}
window.Things = { init(k) { K = k; W = k.W; T3 = k.T3; Items.init(k); }, build, update, toss, attack, KAM, near: P => Math.hypot(P.x - KAM[0], P.z - KAM[1]) < 2.5 && P.y < 2, get swing() { return X ? X.swing : 0; }, set swing(v) { X.swing = v; X.hitAt = 0; }, get kick() { return X.kick || 0; }, get shake() { return X.shake || 0; }, get x() { return X; } };
})();
