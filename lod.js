/* Zjednodušené tvary vzdálených věcí: sdílejí vrcholy s plným modelem, mění se jen seznam trojúhelníků. */
(function () {
'use strict';
const T3 = THREE, X = { on: true }, cache = new WeakMap(), V = new T3.Vector3(), AH = new T3.Vector3(), sph = new T3.Sphere(); let list = [], n = 0, at = 0;
X.sig = g => { const p = g.attributes.position, c = p.count, q = k => Math.round(p.getX(k) * 97 + p.getY(k) * 193 + p.getZ(k) * 389); return c + '_' + g.index.count + '_' + [0, c >> 2, c >> 1, c - 1].map(q).join('_'); };
function levels(g) {
  let l = cache.get(g); if (l !== undefined) return l; const e = window.LODS && g.index && g.index.count > 14999 && LODS[X.sig(g)]; l = null;
  if (e) { l = [g].concat(e.map(([wide, s, gr]) => { const u = BAJTY(s), q = new T3.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new T3.BufferAttribute(wide ? new Uint32Array(u.buffer) : new Uint16Array(u.buffer), 1)); if (gr) for (const [a, c, m] of gr) q.addGroup(a, c, m); q.morphAttributes = g.morphAttributes; q.morphTargetsRelative = g.morphTargetsRelative; q.boundingSphere = g.boundingSphere; q.boundingBox = g.boundingBox; return q; })); const nm = g.userData.gn; if (nm) { const cut = (q, re) => { const gs = q.groups.filter(a => !re.test(nm[a.materialIndex])); q.groups = []; for (const a of gs) { const b = q.groups[q.groups.length - 1]; if (b && nm[b.materialIndex] === nm[a.materialIndex] && b.start + b.count === a.start) b.count += a.count; else q.groups.push({ start: a.start, count: a.count, materialIndex: a.materialIndex }); } return q; }; const L = l[l.length - 1], q = new T3.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(L.index); q.groups = L.groups; q.morphAttributes = g.morphAttributes; q.morphTargetsRelative = g.morphTargetsRelative; q.boundingSphere = g.boundingSphere; q.boundingBox = g.boundingBox;
      cut(q, /^(teeth|lash|brow|eye|zip)/); cut(l[1], /^(teeth|lash)/); if (l[2]) cut(l[2], /^(teeth|lash|brow)/); l.push(q); } for (const q of l) cache.set(q, l); }
  cache.set(g, l); return l;
}
/* jednou za čas projde scénu, po částech vybírá podrobnost podle vzdálenosti */
X.update = (scene, cam) => {
  if (!X.on || !window.LODS) return; if (n >= list.length) { if (++at % 20 !== 1) return; list = []; n = 0; scene.traverseVisible(o => { if (o.isMesh && !o.isInstancedMesh && o.geometry.index && levels(o.geometry)) list.push(o); }); }
  /* v jízdě se podrobnost vybírá podle místa, kde bude auto za chvíli */ const D = window.Dopredu, go = D && D.v > 3; if (go) AH.copy(cam.position).add(D.soon).sub(D.here);
  for (let k = 0, m = go ? 48 : 24; k < m && n < list.length; k++) { const o = list[n++], l = levels(o.geometry); if (!l) continue; const g = l[0]; if (!g.boundingSphere) g.computeBoundingSphere(); let r; if (o.isSkinnedMesh) { V.setFromMatrixPosition(o.matrixWorld); r = 1; } else { sph.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); V.copy(sph.center); r = sph.radius; }
    const d = ((go ? Math.min(V.distanceTo(cam.position), V.distanceTo(AH)) : V.distanceTo(cam.position)) - r) / Math.max(.25, r), f = Math.tan(cam.fov * .00873) / .7, cur = l.indexOf(o.geometry), v = r > 1.6 ? f * 1.6 : f /* u velkých věcí stačí hrubší tvar dřív, trojúhelníky mají na obrazovce stejně velké */, a = 2.4 / v * (cur === 0 ? 1.12 : 1), b = 11 / v * (cur < 2 ? 1.12 : 1), c = 24 / v * (cur < 3 ? 1.12 : 1); o.geometry = l[Math.min(l.length - 1, d < a ? 0 : d < b ? 1 : d < c ? 2 : 3)]; }
};
/* ---------- co není vidět, to se nekreslí ----------
   Každá věc má spočítanou obálku. Schová se, když je na obrazovce menší než pár bodů, nebo když je za zdí v jiném patře domu.
   Schovává se jen na dobu kreslení, takže pravidla hry o tom nevědí. */
const B3 = new T3.Box3(), S3 = new T3.Sphere(), OWN = { x0: -12.4, x1: 12.4, z0: -6.4, z1: 6.4 }; const PH = { tk: 0, x: 1e9, y: 0, z: 0 }, PZ = { tk: 0, x: 1e9, y: 0, z: 0 }; let roll = 0, hid = [], zrc = 0;
X.stat = { hidden: 0, total: 0 }; X.room = null; X.vejdi = q => { if (q !== X.room) { X.room = q; PH.tk = PZ.tk = 0; } };
const inB = (x, z) => x > OWN.x0 && x < OWN.x1 && z > OWN.z0 && z < OWN.z1;
/* data dorazila, až když hra běží: připraví se po částech v X.update */ X.nove = () => { list = []; n = 0; at = 0; }; X.measure = o => measure(o); X.warm = scene => { if (window.LODS) scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.geometry.index) levels(o.geometry); }); };
/* stromy, lampy a podobné skupiny stejných věcí: obálka přes všechny kusy */
const verze = q => q.instanceMatrix.version * 4096 + q.count + 1, IB = new T3.Box3(), IM = new T3.Matrix4();
function instance(q, b) { b = b || new T3.Box3(); const g = q.geometry; if (!g.boundingBox) g.computeBoundingBox(); q.updateWorldMatrix(true, false); for (let i = 0; i < q.count; i++) { q.getMatrixAt(i, IM); b.union(IB.copy(g.boundingBox).applyMatrix4(IM.premultiply(q.matrixWorld))); } return b; }
function measure(o) {
  let free = false, nek = false, iv = 0, bi = null; const ob = o.userData.obal; o.traverse(q => { if (q.isSprite || q.isLine) free = true; if (q.isInstancedMesh) { iv += verze(q); bi = instance(q, bi); free = true; } else if (q.isLight || q.isPoints || q.isMesh && !q.isSkinnedMesh && q.frustumCulled === false) free = nek = true; });
  B3.setFromObject(o); if (bi) B3.union(bi); if (ob) { nek = false; B3.min.set(o.position.x - ob[0], o.position.y + ob[3] - ob[1], o.position.z - ob[2]); B3.max.set(o.position.x + ob[0], o.position.y + ob[3] + ob[1], o.position.z + ob[2]); } const e = o.userData.cu = o.userData.cu || {}; e.n = o.children.length; /* strom z lesa dostane jinou velikost, když se postaví jinam */ e.sc = o.scale.x + o.scale.y * 3.1; e.nek = nek || !!e.dyn; e.iv = iv; e.im = bi ? o.isInstancedMesh ? o : null : null; e.a = e.b = e.c = 0; if (B3.isEmpty()) { e.free = !o.isGroup; e.r = -1; return e; } B3.getBoundingSphere(S3); e.a = (B3.max.x - B3.min.x) / 2; e.b = (B3.max.y - B3.min.y) / 2; e.c = (B3.max.z - B3.min.z) / 2; if (o.rig || o.mesh && o.mesh.isSkinnedMesh) { S3.radius = 1.05; e.who = true; S3.center.copy(o.position); S3.center.y += .9; e.a = e.c = .75; e.b = 1.05; }
  e.free = free || !isFinite(S3.radius) || S3.radius > 9; e.r = S3.radius; e.x = S3.center.x - o.position.x; e.y = S3.center.y - o.position.y; e.z = S3.center.z - o.position.z; e.ry = o.rotation.y; return e;
}
function covered(e, x, y, z, c, inside, up) {
  const dx = x - c.x, dy = y - c.y, dz = z - c.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz), f = d - e.r; if (f < 1.5) return false;
  if (e.r / d < (e.who ? .0105 : .0048) * X.k) return true;
  /* ze sklepa není ven vidět */ if (inside && c.y < -.4 && !inB(x, z)) return true;
  /* uvnitř prodejny je ven vidět jen přední prosklenou stěnou */ if (!window.Mista) { const q = X.room; if (q && (z - q.zf) * q.f + e.r < 0 && (x < q.x0 || x > q.x1 || z < q.z0 || z > q.z1)) return true; }
  if (inB(x, z) && e.r < 3) { const flat = x > 3.1 && y > 16.4; if (inside) { if (Math.abs(dy) > (up ? 3.4 : 4.7)) return true; if (up && !flat && dy < -2.2) return true; } else { if (y > 3.2 && (!flat || d > 14)) return true; if (y <= 3.2 && d > 26 && e.r < 1.3) return true; } }
  return false;
}
/* skládané věci, které zdálky zastoupí jeden jednoduchý tvar: g = skupina, m = zástupce, d = od kolika metrů, co = co se tím schová */ X.dal = []; const DALE = [];
X.k = 1; X.levels = levels; X.put = l => { for (const g of l) cache.set(g, l); }; X.low = g => { const l = g.index && levels(g); return l ? l[l.length - 1] : g; }; X.proxy = [];
function sweep(scene, cam, zr) {
  const c = cam.position, ch = scene.children, inside = inB(c.x, c.z), up = inside && c.x > 3.1 && c.y > 16.4, M = window.Mista; let n = 0; if (M) M.priprav();
  for (let i = 0; i < ch.length; i++) { const o = ch[i]; if (o.isLight || o === cam) continue; let e = o.userData.cu; if (!e || e.n !== o.children.length || e.sc !== o.scale.x + o.scale.y * 3.1) e = measure(o); else if (e.im && verze(e.im) !== e.iv) { if ((e.dk = (e.dk || 0) + 1) > 4) e.dyn = true; e = measure(o); } if (e.r < 0) { e.h = e.hz = false; continue; }
    const co = Math.abs(o.rotation.y - e.ry) < .01 || e.who, s = co ? 1 : 0, x = o.position.x + e.x * s, y = o.position.y + e.y, z = o.position.z + e.z * s, h = !e.free && covered(e, x, y, z, c, inside, up) || !!M && !M.vidi(o, e, x, y, z, co ? e.a : e.r, e.b, co ? e.c : e.r); if (zr) e.hz = h; else e.h = h; if (h) n++; /* schované věci se ani nepřepočítávají */ o.matrixWorldAutoUpdate = !(e.h && (e.hz !== false || !zrc)); }
  for (let k = 0; k < 3; k++) { const o = ch[roll++ % ch.length]; if (o && !o.isLight && o !== cam && o.visible && o.userData.cu && !o.userData.cu.h) measure(o); }
  if (zr) return; X.inside = inside; X.stat.hidden = n; X.stat.total = ch.length;
}
/* zr = pohled do zrcátek */
/* příští snímek se projde všechno znovu */ X.znovu = () => { PH.tk = PZ.tk = 0; };
X.before = (scene, cam, zr) => {
  if (!X.on) return; /* mraz = volná kamera testera: co se kreslí, se dál řídí podle hráče */ if (zr) zrc = 15; else if (zrc > 0) zrc--; const c = X.mraz || cam.position, L = zr ? PZ : PH, m = Math.abs(c.x - L.x) + Math.abs(c.y - L.y) + Math.abs(c.z - L.z), M = window.Mista; if (X.mraz) L.tk = 9; else if (M && M.pohled(cam)) PH.tk = PZ.tk = 0; if (!X.mraz && --L.tk <= 0 || !X.mraz && m > (M && M.K !== 'ven' ? .14 : zr ? 2.5 : 1.2)) { L.tk = zr ? 4 : 8; L.x = c.x; L.y = c.y; L.z = c.z; sweep(scene, cam, zr); }
  hid.length = 0; if (!X.vse) for (const o of scene.children) { const e = o.userData.cu; if (o.visible && e && (zr ? e.hz : e.h)) { o.visible = false; o.lodHid = true; hid.push(o); } }
  DALE.length = 0; for (const q of X.dal) { const p = q.g.position; if (!q.g.visible || (c.x - p.x) ** 2 + (c.y - p.y) ** 2 + (c.z - p.z) ** 2 < q.d * q.d || !q.kdy()) continue; for (const o of q.co()) if (o && o.visible) { o.visible = false; o.lodHid = true; hid.push(o); } q.m.visible = true; DALE.push(q.m); }
};
X.after = () => { for (const o of hid) { o.visible = true; o.lodHid = false; } hid.length = 0; for (const m of DALE) m.visible = false; };

window.Lod = X;
})();
