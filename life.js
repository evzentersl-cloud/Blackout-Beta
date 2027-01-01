/* Svět k more.js: koho jde oslovit, bedny, stránky sešitu, světlo naproti, potkani, petrolejka a skenované věci na ulici. */
(function () {
'use strict';
let K, W, T3, X = null; const PI = Math.PI;
const box = (s, x, y, z, r, h) => { s.x0 = x - r; s.x1 = x + r; s.z0 = z - r; s.z1 = z + r; s.y0 = y; s.y1 = y + h; };
const spot = (id, label, far, when) => { const s = { id, label, x0: 0, y0: -9, z0: 0, x1: 0, y1: -9, z1: 0, far: far || 2.4, when }; W.spots.push(s); return s; };
const hideS = s => { s.y0 = s.y1 = -9; };
function thing(id, set, x, y, z, r, k) { const g = Items.make(id, set); g.position.set(x, y, z); g.rotation.y = r || 0; g.scale.setScalar(k || 1); W.scene.add(g); return g; }
function build(kit) {
  K = kit; W = K.W; T3 = K.T3; X = { talk: [], pages: [], box: {} }; const { col, glow, canvasTex, patch } = K;
  /* ----- lidé: stejná tvář má stejné jméno ----- */
  const group = (list, far) => { const seen = {}; list.forEach(p => { if (!p) return; const c = p.cid || 'p0', n = seen[c] = (seen[c] || 0) + 1; const key = /^p\d/.test(c) ? c + '/' + ((n - 1) % 2) : c, who = More.who(key); p.key = key; const s = spot((/^kid/.test(c) ? 'kid:' : 'who:') + key, 'Oslovit: ' + who[0], far || 2.2, () => p.visible); s.small = 1; X.talk.push({ p, s }); }); };
  group(W.queue); group(W.tankq); group(Club.X.sit); group(Club.X.kids); group([Club.X.nurse]); group(Extras.X.eaters); group(Extras.X.guest); group(Extras.X.cold.map((p, i) => { p.cid = i ? 'kidB' : 'radek'; return p; }));
  { const seen = {}; W.walkers.forEach(p => { const c = p.cid, n = seen[c] = (seen[c] || 0) + 1; p.key = c + '/' + ((n - 1) % 2); }); }
  X.den = K.person({ who: 'hood' }, 'out'); X.den.position.set(-1.9, 0, 7.35); X.den.rotation.y = .5; X.den.visible = false; W.scene.add(X.den); X.denS = spot('denis', 'Denis', 2.5, S => More.denOn(S)); box(X.denS, -1.9, 0, 7.35, .42, 1.85);
  /* ----- stránky ze sešitu ----- */
  const paper = i => canvasTex(256, 340, g => { g.fillStyle = '#efe3c2'; g.fillRect(0, 0, 256, 340); g.strokeStyle = 'rgba(80,110,160,.35)'; for (let y = 40; y < 330; y += 18) { g.beginPath(); g.moveTo(12, y); g.lineTo(244, y); g.stroke(); } g.strokeStyle = 'rgba(180,60,50,.4)'; g.beginPath(); g.moveTo(40, 0); g.lineTo(40, 340); g.stroke(); g.fillStyle = '#26324f'; g.font = 'italic 17px "Segoe Print","Comic Sans MS",cursive'; const t = (More.PAGES[i][0] + '. ' + More.PAGES[i][1]).split(' '); let l = '', y = 36; for (const w of t) { if (g.measureText(l + w).width > 190) { g.fillText(l, 46, y); l = ''; y += 18; } l += w + ' '; } g.fillText(l, 46, y); const q = g.createRadialGradient(200, 280, 8, 200, 280, 34); q.addColorStop(.7, 'rgba(120,80,30,0)'); q.addColorStop(.85, 'rgba(120,80,30,.3)'); q.addColorStop(1, 'rgba(120,80,30,0)'); g.fillStyle = q; g.fillRect(150, 230, 100, 100); });
  More.PAGEAT.forEach(([x, y, z, r], i) => { const set = y > 16.7 && x > 3 ? 'flat' : z > 6.1 ? 'out' : 'stairs', geo = new T3.PlaneGeometry(.2, .27, 6, 8), P = geo.attributes.position; for (let k = 0; k < P.count; k++) P.setZ(k, Math.sin(P.getX(k) * 14 + 1) * .008 + Math.pow(Math.abs(P.getY(k)) * 5, 3) * .008); geo.computeVertexNormals(); const m = new T3.Mesh(geo, patch(new T3.MeshStandardMaterial({ map: paper(i), roughness: .9, side: T3.DoubleSide }), set)), g = new T3.Group(); m.rotation.x = -PI / 2; m.position.y = .012; g.add(m); g.position.set(x, y, z); g.rotation.y = r; W.scene.add(g); const s = spot('page:' + i, 'Popsaná stránka', 2.4, S => !S.pages[i]); s.small = 1; box(s, x, y - .04, z, .17, .14); X.pages.push(g); });
  /* ----- bedny ----- */
  const B = More.BOXAT, crate = (id, it, set, k, lab, w, h, d) => { const [x, y, z, r] = B[id], g = thing(it, set, x, y, z, r, k), s = spot(id, lab, 2.4); s.x0 = x - w; s.x1 = x + w; s.z0 = z - d; s.z1 = z + d; s.y0 = y; s.y1 = y + h; col(x - w, y, z - d, x + w, y + h, z + d); X.box[id] = g; };
  crate('box:0', 'w_crate', 'out', 2.6, 'Bedna ze stavby', .5, .7, .5); crate('box:1', 'w_chest', 'stairs', 1.15, 'Stará truhla', .48, .45, .25); crate('box:2', 'w_carton', 'stairs', 1.35, 'Krabice, berte si', .36, .5, .28); crate('box:3', 'w_ubox', 'out', 1.35, 'Skříň údržby', .36, 1.5, .3);
  /* ----- ulice: skenované věci ----- */
  const deco = [['w_car', 34.2, 0, 16.3, 0, 1], ['w_bench', -3.2, 0, 11.35, PI, 1.2], ['w_bench', 9.4, 0, 11.6, PI, 1.2], ['w_manh', 11.5, -.03, 20.6, .4, 1.1], ['w_manh', -9.5, -.03, 26.4, .4, 1.1], ['w_truck', 19.0, 0, 10.4, .5, 1], ['w_ladder', 15.2, 0, 32.75, 0, 1.1], ['w_barrel', 26.9, 0, 32.3, 1, 1], ['w_barrel', 27.5, 0, 32.4, 2, 1], ['w_bucket', 24.9, 0, 31.9, .4, .9], ['w_carton', 26.2, 0, 32.55, .3, 1.2], ['w_carton', 26.25, .4, 32.5, -.2, 1.1]];
  for (const [id, x, y, z, r, k] of deco) { const g = thing(id, 'out', x, y, z, r, k), b = g.box, w = (b.max.x - b.min.x) * k / 2, d = (b.max.z - b.min.z) * k / 2; if (id === 'w_ladder') g.rotation.x = -.14; if (!/manh|carton|bucket|ladder/.test(id)) { const c = Math.abs(Math.sin(r)) > .7, a = c ? d : w, e = c ? w : d; col(x - a, 0, z - e, x + a, (b.max.y - b.min.y) * k, z + e); } }
  /* ovoce a zelenina před večerkou */
  for (let i = 0; i < 4; i++) { const x = 21.95 + i * .72; const g = thing('w_crate', 'out', x, .5, 32.55, PI / 2 + (i % 2 ? .06 : -.05), 1.35); g.rotation.order = 'YXZ'; for (let k = 0; k < 9; k++) thing(['apple', 'onion', 'lemon', 'potato'][i], 'out', x - .17 + (k % 3) * .16, .82 + (k === 4 ? .05 : 0), 32.42 + (k / 3 | 0) * .13, k * 2.1, 1); }
  /* hořící sud u cisterny, od druhého dne */
  X.bar = thing('w_barrel', 'out', -8.4, 0, 22.0, 0, 1); X.barC = col(-8.7, 0, 21.7, -8.1, .85, 22.3); const ft = canvasTex(64, 128, g => { g.clearRect(0, 0, 64, 128); const q = g.createLinearGradient(0, 128, 0, 6); q.addColorStop(0, '#fff2b0'); q.addColorStop(.35, '#ffae3a'); q.addColorStop(.75, '#e2501a'); q.addColorStop(1, 'rgba(180,40,10,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(32, 4); g.bezierCurveTo(44, 46, 62, 70, 52, 112); g.quadraticCurveTo(32, 134, 12, 112); g.bezierCurveTo(4, 74, 26, 52, 32, 4); g.fill(); });
  X.fl = [0, 1, 2, 3, 4, 5].map(i => { const m = new T3.Mesh(new T3.PlaneGeometry(.32, .7), new T3.MeshBasicMaterial({ map: ft, transparent: true, depthWrite: false, side: T3.DoubleSide, blending: T3.AdditiveBlending })); m.position.set(-8.4 + Math.cos(i * 1.05) * .12, 1.05, 22 + Math.sin(i * 1.05) * .12); m.rotation.y = i * .9; W.scene.add(m); return m; });
  X.lit = new T3.PointLight(0xff9a48, 0, 9, 1.5); W.scene.add(X.lit);
  /* petrolejky na stole v klubovně a v hasičském stanu */
  X.lan = [thing('lantern', 'stairs', -3.35, .74, 3.7, 1), thing('lantern', 'out', -7.1, .78, 9.55, .4)]; X.lanG = X.lan.map(g => { const m = glow('#ffcf7a', new T3.SphereGeometry(.022, 8, 8), g.position.x, g.position.y + .16, g.position.z); m.scale.y = 1.7; W.scene.add(m); return m; });
  /* potkani */
  X.rat = [0, 1, 2].map(i => { const g = thing('w_rat', 'out', 27.4, 0, 13, 0, 1.1); g.visible = false; g.t = i * 1.7; return g; }); X.ratS = spot('rats', 'Něco tu šustí', 2.8, S => rats(S)); box(X.ratS, 28.2, 0, 12.3, .9, .9);
  /* světlo naproti */
  const near = W.windows.quads.filter(q => q.z > 45 && q.z < 56 && q.r > 1 && q.y > 22 && q.y < 28).sort((a, b) => Math.abs(a.x - 12) - Math.abs(b.x - 12))[0]; X.sigAt = near; X.sig = glow('#f4f8ff', new T3.PlaneGeometry(1.1, 1.0), near.x, near.y, near.z - .12); X.sig.material.side = T3.DoubleSide; X.sig.visible = false; W.scene.add(X.sig);
  X.halo = new T3.Sprite(new T3.SpriteMaterial({ map: canvasTex(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(.25, 'rgba(210,228,255,.35)'); q.addColorStop(1, 'rgba(200,220,255,0)'); g.clearRect(0, 0, 64, 64); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }), blending: T3.AdditiveBlending, depthWrite: false, fog: false })); X.halo.scale.setScalar(4.6); X.halo.position.set(near.x, near.y, near.z - 1); X.halo.visible = false; W.scene.add(X.halo);
  X.sigS = spot('signal', 'Světlo v okně naproti', 4, S => More.sigOn(S)); Object.assign(X.sigS, { x0: 6.8, x1: 12, y0: K.FY + 1.15, y1: K.FY + 2.6, z0: 8.3, z1: 8.6 });
  /* odlesk věcí na zemi pro schopnost Dobré oči */
  X.gl = new T3.Points(new T3.BufferGeometry().setAttribute('position', new T3.BufferAttribute(new Float32Array(180), 3)), new T3.PointsMaterial({ color: 0xffe9a0, size: .12, map: X.halo.material.map, transparent: true, depthWrite: false, blending: T3.AdditiveBlending })); X.gl.frustumCulled = false; X.gl.visible = false; W.scene.add(X.gl);
}
const rats = S => !S.back && S.t > 0 && Sim.day(S) >= 4 && !S.flags.trap;
/* morseovka: SOS, po přečtení pomalejší zpráva */
const SOS = '101010001110111011100010101000000', MSG = '10111011100010101000100010111011101000000';
function update(S, dt, c) {
  const { P, time, act } = c, d = c.d, low = P.y < 4;
  for (const q of X.talk) { const p = q.p; if (!p.visible) { hideS(q.s); continue; } const dx = p.position.x - P.x, dz = p.position.z - P.z; if (dx * dx + dz * dz > 40 || Math.abs(p.position.y - P.y) > 2) { hideS(q.s); continue; } box(q.s, p.position.x, p.position.y + .1, p.position.z, .36, p.cid && /^kid/.test(p.cid) ? 1.3 : 1.75); if (c.menu === q.s.id) { p.tl = 0; if (!/sit/.test(p.kind || '')) { let a = Math.atan2(-dx, -dz) - p.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); if (p.r0 === undefined) p.r0 = p.rotation.y; if (Club.X.sit.indexOf(p) < 0) p.rotation.y += a * Math.min(1, dt * 6); } act(p, Club.X.sit.includes(p) ? 'sittalk' : 'talk'); } else if (p.r0 !== undefined && p !== W.stairWalker) { p.rotation.y += (p.r0 - p.rotation.y) * Math.min(1, dt * 3); if (Math.abs(p.r0 - p.rotation.y) < .01) { p.rotation.y = p.r0; p.r0 = undefined; } } }
  W.walkers.forEach((p, i) => { if (S.folk[i]) S.folk[i].who = p.key; });
  S.club = P.x < -1.5 && P.x > -6.7 && P.z > 1.4 && P.z < 6 && P.y < 1 && P.y > -1 && S.meet.held;
  X.pages.forEach((g, i) => { g.visible = !S.pages[i]; });
  const dn = More.denOn(S); X.den.visible = dn && low; if (X.den.visible) act(X.den, c.menu === 'denis' ? 'talk' : 'idle');
  if (low) {
    const on = c.on, day = Sim.day(S), hot = !on && day >= 2 && d < .75; X.fl.forEach((m, i) => { m.visible = hot; m.scale.y = .7 + Math.sin(time * 11 + i * 2) * .18 + Math.sin(time * 19 + i) * .1; m.position.y = .8 + .33 * m.scale.y; }); if (hot) { X.lit.position.set(-8.4, 1.5, 22); X.lit.intensity = 1.7 + Math.sin(time * 13) * .2; X.lit.distance = 10; } else X.lit.intensity = 0;
    X.lan[0].visible = X.lanG[0].visible = !!S.meet.held && !on; X.lan[1].visible = X.lanG[1].visible = Sim.contactHere(S);
    const rt = rats(S) && d < .9; X.rat.forEach((g, i) => { g.visible = rt; if (!rt) return; g.t += dt; const q = g.t % 9, near = Math.hypot(27.6 - P.x, 12.6 - P.z) < 3.2, sp = q < 2.2 || near ? 1 : 0; const a = g.t * .8 + i * 2; g.position.set(28 + Math.sin(a) * (.9 + i * .25), 0, 12.9 + Math.cos(a * 1.3) * .5); g.rotation.y = Math.atan2(Math.cos(a) * .9, -Math.sin(a * 1.3) * .65) + PI; if (!sp) g.t -= dt * .92; });
  } else X.lit.intensity = 0;
  /* petrolejka v ruce nebo v bytě svítí do všech stran */
  if (More.lit(S)) { const f = .92 + Math.sin(time * 9) * .04 + Math.sin(time * 15.7) * .03; X.lit.color.set(0xffa95a); X.lit.position.set(P.x - Math.sin(P.yaw) * .35, P.y + 1.35, P.z - Math.cos(P.yaw) * .35); X.lit.intensity = 1.7 * f; X.lit.distance = 9; } else X.lit.color.set(0xff9a48);
  const sg = More.sigOn(S) && P.y > 14, code = S.sig === 0 ? SOS : MSG, bit = sg && code[(time / .24 | 0) % code.length] === '1'; X.sig.visible = X.halo.visible = bit;
  const eyes = S.perk.eyes; X.gl.visible = !!eyes; if (eyes) { const a = X.gl.geometry.attributes.position; let n = 0; const tw = .5 + Math.sin(time * 4) * .5; const add = (x, y, z) => { if (n < 60 && Math.hypot(x - P.x, z - P.z) < 26 && Math.abs(y - P.y) < 4) a.setXYZ(n++, x, y + .22, z); }; for (const q of S.drops) add(q.x, q.y, q.z); More.PAGEAT.forEach((q, i) => { if (!S.pages[i]) add(q[0], q[1], q[2]); }); X.gl.geometry.setDrawRange(0, n); a.needsUpdate = true; X.gl.material.opacity = .35 + tw * .5; }
}
window.Life = { build, update, get x() { return X; } };
})();
