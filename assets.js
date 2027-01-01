/* Skutečné 3D modely: rozbalí data z models.js, poskládá postavy a rozhýbe jejich kostru. Prodloužené rukávy, čepice a šály vznikají tady. */
(function () {
'use strict';
const T3 = THREE, D = window.MODELS, M = {}, bytes = BAJTY;
const f16 = q => { const a = new Int16Array(bytes(q[1]).buffer), o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) o[i] = a[i] * q[0]; return o; };
const lin = c => new T3.Color(c).convertSRGBToLinear();
let patch = m => m, mats = {}, texs = {}, geos = {};
M.init = p => { patch = p; };
function tex(i) { if (!texs[i]) { const im = new Image(), t = texs[i] = new T3.Texture(im); t.flipY = false; t.encoding = T3.sRGBEncoding; t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = 4; M.pending++; im.onload = () => { t.needsUpdate = true; M.pending--; }; im.onerror = () => { M.pending--; }; im.src = D.T[i]; } return texs[i]; }
M.pending = 0;
function matFor(k, set) {
  const id = k + '|' + set; if (mats[id]) return mats[id];
  const o = k === 'c' ? { vertexColors: true } : k === 'glass' ? { vertexColors: true, transparent: true, opacity: .35, depthWrite: false } : { map: tex(parseInt(k.slice(1))), alphaTest: k.endsWith('a') ? .5 : 0 };
  if (k.endsWith('a') && k[0] === 't') o.side = T3.DoubleSide; return mats[id] = patch(new T3.MeshLambertMaterial(o), set);
}
function geosOf(id, part) {
  const key = id + '/' + part; if (geos[key]) return geos[key];
  return geos[key] = D.M[id].P[part].g.map(e => { const g = new T3.BufferGeometry(), n = e.p; g.setAttribute('position', new T3.BufferAttribute(f16(n), 3)); g.setAttribute('normal', new T3.BufferAttribute(new Int8Array(bytes(e.n).buffer), 3, true)); if (e.u) g.setAttribute('uv', new T3.BufferAttribute(f16(e.u), 2));
    if (e.c) { const c = bytes(e.c), o = new Float32Array(c.length); for (let i = 0; i < c.length; i++) o[i] = (c[i] / 255) ** 2; g.setAttribute('color', new T3.BufferAttribute(o, 3)); }
    const ib = bytes(e.i); g.setIndex(new T3.BufferAttribute(g.attributes.position.count > 65535 ? new Uint32Array(ib.buffer) : new Uint16Array(ib.buffer), 1)); g.computeBoundingSphere(); return [e.k, g]; });
}
M.size = id => D.M[id].sz;
/* o: tint = přebarvení ploch bez textury, shadow = vrhá stín */
M.make = function (id, set, o) {
  o = o || {}; const g = new T3.Group(); g.parts = {};
  for (const part in D.M[id].P) { const h = part ? new T3.Group() : g; if (part) { h.position.fromArray(D.M[id].P[part].pv); g.add(h); g.parts[part] = h; }
    for (const [k, geo] of geosOf(id, part)) { let G = geo; if (o.tint && k === 'c') { G = geo.clone(); const c = G.attributes.color, t = lin(o.tint); for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * t.r, c.getY(i) * t.g, c.getZ(i) * t.b); } const m = new T3.Mesh(G, matFor(k, set)); m.castShadow = o.shadow !== false && k !== 'glass'; m.receiveShadow = true; h.add(m); } }
  return g;
};

/* ---------- postavy ---------- */
const packs = {};
function pack(id) {
  if (packs[id]) return packs[id]; const h = D.H[id], m = new Float32Array(bytes(h.sk.m).buffer), P = {};
  for (const k in h.P) { const e = h.P[k]; P[k] = { mats: e.mats, p: f16(e.p), n: new Int8Array(bytes(e.n).buffer), j: bytes(e.j), w: bytes(e.w), m: bytes(e.m), i: new Uint16Array(bytes(e.i).buffer) }; }
  return packs[id] = { names: h.sk.n, pa: h.sk.pa, m, P };
}
const SKIN = /^Skin/, HAIRY = /Hair|Eyebrows|Moustache/;
/* o: sex, body, legs, feet, head (id balíčků), cloth{}, skin, hair, hat, scarf, vest, helmet, glasses, bag, coat, pants, h */
function skinned(o, set) {
  const base = pack(o.head), names = base.names, idx = {}; names.forEach((n, i) => idx[n] = i);
  const p = [], n = [], c = [], j = [], w = [], ix = [];
  const coat = lin(o.coat), pants = lin(o.pants), skin = lin(o.skin), hair = lin(o.hair), shoe = lin(o.shoe || '#2b2421'), dark = lin('#1b1614');
  const world = i => new T3.Vector3(base.m[i * 16 + 12], base.m[i * 16 + 13], base.m[i * 16 + 14]);
  for (const [slot, id] of [['body', o.body], ['legs', o.legs], ['feet', o.feet], ['head', o.head]]) {
    const K = pack(id), e = K.P[slot]; if (!e) continue; const map = K.names.map(q => idx[q] === undefined ? idx[q.replace(/\d$/, '')] || 0 : idx[q]), b0 = p.length / 3, cnt = e.p.length / 3;
    let dy = 0;
    const cols = e.mats.map(([mn, hex]) => { if (SKIN.test(mn)) return mn === 'Skin_Darker' ? skin.clone().multiplyScalar(.8) : skin; if (slot === 'head') { if (o.capHead && /Beige|Red|Yellow/.test(mn)) return lin(/Red/.test(mn) ? o.hatBand || '#333' : o.hat || '#555'); return HAIRY.test(mn) || /Brown/.test(mn) && slot === 'head' && id[0] === 'w' && !/^Brown$|Dark/.test(mn) ? hair : /Eye|^Brown$/.test(mn) ? dark : lin(hex); }
      if (slot === 'body') return (o.cloth && o.cloth[mn]) ? lin(o.cloth[mn]) : /White/.test(mn) ? (/wCasual|wWorker/.test(id) ? coat : lin(o.shirt || '#c9c2b0')) : /Tie|Gold/.test(mn) ? lin(o.scarf || '#5a4a3a') : /LightBrown/.test(mn) ? coat.clone().multiplyScalar(.7) : coat; if (slot === 'legs') return pants; return /Red|Black|Grey|White/.test(mn) ? shoe : shoe; });
    const wear = slot === 'body' ? coat : slot === 'legs' ? pants : slot === 'feet' ? shoe : null;
    for (let i = 0; i < cnt; i++) { p.push(e.p[i * 3], e.p[i * 3 + 1] + dy, e.p[i * 3 + 2]); n.push(e.n[i * 3] / 127, e.n[i * 3 + 1] / 127, e.n[i * 3 + 2] / 127); let top = 0; for (let k = 1; k < 4; k++) if (e.w[i * 4 + k] > e.w[i * 4 + top]) top = k; const bone = K.names[e.j[i * 4 + top]]; for (let k = 0; k < 4; k++) { j.push(map[e.j[i * 4 + k]]); w.push(e.w[i * 4 + k] / 255); }
      let C = cols[e.m[i]]; if (wear && SKIN.test(e.mats[e.m[i]][0]) && !/Hand|Index|Middle|Ring|Pinky|Thumb|Neck|Head/.test(bone)) C = wear; if (o.gloves && slot === 'body' && /Hand|Index|Middle|Ring|Pinky|Thumb/.test(bone)) C = lin(o.gloves); c.push(C.r, C.g, C.b); }
    for (const q of e.i) ix.push(b0 + q);
  }
  /* doplňky přivázané ke kosti */
  const head = idx.Head, hp = world(head), e = pack(o.head).P.head; let y0 = 9, y1 = 0, z0 = 9, z1 = -9, x1 = 0; for (let i = 0; i < e.p.length / 3; i++) if (SKIN.test(e.mats[e.m[i]][0])) { const Y = e.p[i * 3 + 1]; if (Y < hp.y + .02) continue; y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); z0 = Math.min(z0, e.p[i * 3 + 2]); z1 = Math.max(z1, e.p[i * 3 + 2]); x1 = Math.max(x1, Math.abs(e.p[i * 3])); }
  let top = 0, hw = 0, hz0 = 9, hz1 = -9; for (let i = 0; i < e.p.length / 3; i++) { const Y = e.p[i * 3 + 1]; top = Math.max(top, Y); if (Y > y1 - .1) { hw = Math.max(hw, Math.abs(e.p[i * 3])); hz0 = Math.min(hz0, e.p[i * 3 + 2]); hz1 = Math.max(hz1, e.p[i * 3 + 2]); } }
  const add = (geo, col, bone, x, y, z, rx, ry, rz, sx, sy, sz) => { const g = geo.index ? geo.toNonIndexed() : geo, m = new T3.Matrix4().compose(new T3.Vector3(x, y, z), new T3.Quaternion().setFromEuler(new T3.Euler(rx, ry, rz)), new T3.Vector3(sx, sy, sz)), nm = new T3.Matrix3().getNormalMatrix(m), v = new T3.Vector3(), C = lin(col), b = p.length / 3, P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); n.push(v.x, v.y, v.z); c.push(C.r, C.g, C.b); j.push(bone, 0, 0, 0); w.push(1, 0, 0, 0); ix.push(b + i); } };
  const cz = (hz0 + hz1) / 2, W2 = hw * 2 + .025, D2 = hz1 - hz0 + .03, brow = y1 - .05;
  const dome = new T3.SphereGeometry(.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), tube = new T3.CylinderGeometry(.5, .5, 1, 16), ball = new T3.SphereGeometry(.5, 10, 8), cube = new T3.BoxGeometry(1, 1, 1);
  if (o.hat && !o.capHead) { add(dome, o.hat, head, 0, brow + .035, cz, 0, 0, 0, W2, (top - brow) * 2 - .02, D2); add(tube, o.hat, head, 0, brow + .025, cz, 0, 0, 0, W2 + .012, .06, D2 + .012); if (o.pom) add(ball, '#e6e2d8', head, 0, top + .035, cz, 0, 0, 0, .075, .075, .075); }
  if (o.helmet) { add(dome, o.helmet, head, 0, brow + .02, cz, 0, 0, 0, W2 + .05, (top - brow) * 2 + .05, D2 + .06); add(tube, o.helmet, head, 0, brow + .02, cz + .01, 0, 0, 0, W2 + .11, .02, D2 + .14); add(tube, '#d9d23a', head, 0, brow + .05, cz, 0, 0, 0, W2 + .055, .025, D2 + .066); }
  const nk = world(idx.Neck); if (o.scarf) { add(new T3.TorusGeometry(.085, .036, 8, 16), o.scarf, idx.Neck, 0, nk.y + .035, nk.z + .012, Math.PI / 2, 0, 0, 1, 1, 1.35); add(cube, o.scarf, idx.Chest, .05, nk.y - .12, nk.z + .115, -.12, 0, .05, .075, .24, .03); }
  if (o.glasses) { const ey = (() => { let s = 0, k = 0, zz = -9, xx = 0; for (let i = 0; i < e.p.length / 3; i++) if (/Eye$|^Brown$/.test(e.mats[e.m[i]][0])) { s += e.p[i * 3 + 1]; xx += Math.abs(e.p[i * 3]); zz = Math.max(zz, e.p[i * 3 + 2]); k++; } return k ? [xx / k, s / k, zz] : [.035, (y0 + y1) / 2, z1]; })(); const ring = new T3.TorusGeometry(.026, .004, 5, 14); for (const s of [1, -1]) { add(ring, '#2c211a', head, s * ey[0], ey[1], ey[2] + .012, 0, 0, 0, 1, 1, 1); add(cube, '#2c211a', head, s * (ey[0] + .034), ey[1], ey[2] - .045, 0, 0, 0, .004, .005, .11); } add(cube, '#2c211a', head, 0, ey[1], ey[2] + .014, 0, 0, 0, .02, .005, .005); }
  if (o.bag) { const hd = world(idx.HandR), s = Math.sign(hd.x); add(cube, o.bag, idx.HandR, hd.x + s * .34, hd.y, hd.z, 0, 0, 0, .3, .26, .12); add(new T3.TorusGeometry(.07, .008, 5, 12, Math.PI), o.bag, idx.HandR, hd.x + s * .19, hd.y, hd.z, 0, 0, s > 0 ? Math.PI / 2 : -Math.PI / 2, 1, 1, 1); }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(c, 3)); g.setAttribute('skinIndex', new T3.Uint16BufferAttribute(j, 4)); g.setAttribute('skinWeight', new T3.Float32BufferAttribute(w, 4)); g.setIndex(ix);
  /* kostra bez měřítka, natočení v klidu si pamatujeme ve světových osách postavy */
  const bones = names.map(q => { const b = new T3.Bone(); b.name = q; return b; }), rest = [], m4 = new T3.Matrix4(), pos = [], inv = [];
  names.forEach((q, i) => { m4.fromArray(base.m, i * 16); const a = new T3.Vector3(), r = new T3.Quaternion(), s = new T3.Vector3(); m4.decompose(a, r, s); pos.push(a); rest.push(r); inv.push(new T3.Matrix4().compose(a, r, new T3.Vector3(1, 1, 1)).invert()); });
  const root = new T3.Group(); names.forEach((q, i) => { const pa = base.pa[i]; if (pa < 0) { bones[i].position.copy(pos[i]); bones[i].quaternion.copy(rest[i]); root.add(bones[i]); } else { const iq = rest[pa].clone().invert(); bones[i].position.copy(pos[i]).sub(pos[pa]).applyQuaternion(iq); bones[i].quaternion.copy(iq).multiply(rest[i]); bones[pa].add(bones[i]); } });
  const mesh = new T3.SkinnedMesh(g, matFor('c', set)); mesh.add(root); mesh.bind(new T3.Skeleton(bones, inv), new T3.Matrix4()); mesh.frustumCulled = true; g.computeBoundingSphere(); g.boundingSphere.radius *= 1.1; mesh.castShadow = set !== 'out'; mesh.receiveShadow = true;
  const out = new T3.Group(); out.add(mesh); out.scale.setScalar(o.h || 1);
  out.rig = { bones, rest, pa: base.pa, idx, d: names.map(() => new T3.Quaternion()), hip: bones[idx.Hips].position.clone(), hipUp: new T3.Vector3(0, 1, 0).applyQuaternion(rest[base.pa[idx.Hips]] ? rest[base.pa[idx.Hips]].clone().invert() : new T3.Quaternion()), left: Math.sign(pos[idx.UpperArmL].x) }; out.ph = Math.random() * 6; out.tl = 0; return out;
}
const MB = ['mCasual', 'mSuit', 'mWorker'], WB = ['wSuit', 'wWorker', 'wCasual'];
M.person = function (o, set) {
  const w = o.sex === 'w', q = Object.assign({}, o); q.body = o.body || (w ? 'wSuit' : 'mCasual'); q.legs = o.legs || (w ? 'wCasual' : 'mCasual2'); q.feet = o.feet || (w ? 'wWorker' : 'mSuit'); q.head = o.head || (w ? 'wCasual' : 'mCasual'); return skinned(q, set);
};
M.bodies = { m: MB, w: WB };

/* ---------- pohyb kostry: natočení se zadává v osách postavy (x = do strany, y = nahoru, z = dopředu) ---------- */
const E = new T3.Euler(), Q1 = new T3.Quaternion(), Q2 = new T3.Quaternion(), ID = new T3.Quaternion();
const order = ['Hips', 'Abdomen', 'Torso', 'Chest', 'Neck', 'Head', 'UpperArmL', 'LowerArmL', 'HandL', 'UpperArmR', 'LowerArmR', 'HandR', 'UpperLegL', 'LowerLegL', 'FootL', 'UpperLegR', 'LowerLegR', 'FootR'];
const FING = /^(Thumb|Index|Middle|Ring|Pinky)([123])([LR])$/, pose = {}; for (const k of order) pose[k] = [0, 0, 0];
const S = Math.sin, set3 = (k, x, y, z) => { const a = pose[k]; a[0] = x; a[1] = y || 0; a[2] = z || 0; };
/* kind: walk, idle, cold, talk, knock, hold; v = rychlost chůze; další pózy se dají přidat do M.KIND */
M.KIND = {};
M.animate = function (g, kind, t, v) {
  const r = g.rig; if (!r) return; const ph = g.ph; let curl = 0; for (const k of order) set3(k, 0); let bob = 0; const L = r.left, dn = 1.38;
  const arm = (side, sw, bend, out, tw) => { const s = side === 'L' ? L : -L, z = -s * (dn - (out || 0)); pose['UpperArm' + side] = [sw, 0, z, 1]; pose['LowerArm' + side] = [sw - bend, (tw || 0) * -s, z, 1]; pose['Hand' + side] = [sw - bend, (tw || 0) * -s, z, 1]; };
  if (kind === 'walk') {
    const f = g.step === undefined ? t * v * 4.3 + ph : g.step, A = .3 + v * .12; bob = -.022 + Math.abs(S(f)) * -.0 + S(f * 2 + .8) * .014;
    for (const [q, o] of [['L', 0], ['R', Math.PI]]) { const a = S(f + o) * A, lift = Math.max(0, S(f + o + 1.95)); const kn = .1 + lift * .95; set3('UpperLeg' + q, -a - lift * .16); set3('LowerLeg' + q, -a - lift * .16 + kn); set3('Foot' + q, -a * .35 + lift * .45); arm(q, a * .85, .3 + Math.max(0, -a) * .5, 0); }
    set3('Hips', .02, S(f) * .07, S(f) * .025); set3('Abdomen', .04, 0, 0); set3('Chest', .05, -S(f) * .09, 0); set3('Neck', .05, 0, 0); set3('Head', .03, S(t * .4 + ph) * .1, 0);
  } else {
    const b = S(t * 1.7 + ph) * .015, wv = S(t * .45 + ph); set3('Hips', 0, wv * .05, wv * .03); set3('Abdomen', b, wv * .03, 0); set3('Torso', b, 0, -wv * .02); set3('Chest', b, 0, -wv * .02); set3('Neck', .03, S(t * .31 + ph * 2) * .16, 0); set3('Head', .04 + S(t * .6 + ph) * .04, S(t * .31 + ph * 2) * .34, S(t * .5 + ph) * .04);
    for (const q of ['L', 'R']) { const s = q === 'L' ? L : -L; set3('UpperLeg' + q, -.03, 0, s * .06); set3('LowerLeg' + q, .05, 0, s * .06); set3('Foot' + q, 0, s * .16, 0); }
    if (kind === 'cold') { const rub = S(t * 9 + ph) * .06; arm('L', -.35, 1.35 + rub, -.02, 1.0); arm('R', -.35, 1.35 - rub, -.02, 1.0); set3('Chest', .1 + b, 0, 0); set3('Neck', .16, 0, 0); set3('Head', .16, pose.Head[1] * .6, 0); bob = Math.abs(S(t * 3 + ph)) * -.012; }
    else if (kind === 'talk') { const a = S(t * 2.3 + ph), c = S(t * 3.7 + ph); arm('L', -.25 + a * .1, .95 + c * .3, .1, .35 + a * .2); arm('R', -.1, .5 + Math.max(0, S(t * .9 + ph)) * .9, .05, .3); set3('Head', .02 + S(t * 3.1) * .06, S(t * .8) * .12, S(t * 1.3) * .05); set3('Neck', .02, S(t * .8) * .06, 0); }
    else if (kind === 'sit' || kind === 'sittalk') { bob = -.43 / (g.scale.y || 1); for (const q of ['L', 'R']) { const s = q === 'L' ? L : -L; set3('UpperLeg' + q, -1.46, 0, s * .1); set3('LowerLeg' + q, -.06 + (q === 'L' ? .12 : 0), 0, s * .06); set3('Foot' + q, 0, s * .12, 0); } set3('Hips', .06, 0, 0); set3('Chest', .1 + b, wv * .04, 0); if (kind === 'sit') { arm('L', -.55, .75, .02, .5); arm('R', -.55, .75, .02, .5); } else { const a = S(t * 2.1 + ph); arm('L', -.55, .75, .02, .5); arm('R', -.35 + a * .12, 1.0 + S(t * 3.3 + ph) * .3, .06, .3); set3('Head', .02 + S(t * 2.9) * .06, S(t * .7 + ph) * .3, 0); } }
    else if (kind === 'fists') { const j = S(t * 6 + ph) * .06; curl = 1; arm('L', -.75 + j, 1.45, .02, .5); arm('R', -.45 - j, 1.85, .02, .45); set3('Chest', .16, .25, 0); set3('Head', .04, -.1 + S(t * 2) * .05, 0); for (const [q, a] of [['L', -.35], ['R', .28]]) { set3('UpperLeg' + q, a - .12); set3('LowerLeg' + q, a + .22); set3('Foot' + q, .05); } bob = -.05 + S(t * 6) * .008; }
    else if (kind === 'punch') { curl = 1; arm('L', -.6, 1.6, .02, .5); arm('R', -1.5, .08, .02, .12); set3('Chest', .22, -.4, 0); set3('Head', .05, .1, 0); set3('UpperLegL', -.5); set3('LowerLegL', -.1); set3('UpperLegR', .35); set3('LowerLegR', .5); bob = -.08; }
    else if (kind === 'stagger') { const w = S(t * 8 + ph); arm('L', -.75, 1.95, .02, .75); arm('R', -.6, 2.05, .02, .7); set3('Hips', .1, 0, w * .1); set3('Abdomen', .2, 0, 0); set3('Chest', .42, w * .1, 0); set3('Head', .5, w * .2, 0); bob = -.03; }
    else if (kind === 'surrender') { const j = S(t * 5 + ph) * .04; arm('L', -.5, 2.3 + j, .75, 0); arm('R', -.5, 2.3 - j, .75, 0); set3('Chest', -.05, 0, 0); set3('Head', .02, 0, 0); }
    else if (kind === 'down') { bob = -.80 / (g.scale.y || 1); for (const q of ['L', 'R']) { const s = q === 'L' ? L : -L; set3('UpperLeg' + q, -1.5 - (q === 'L' ? .35 : 0), 0, s * .2); set3('LowerLeg' + q, q === 'L' ? -.2 : -.55, 0, s * .1); set3('Foot' + q, -.6, 0, 0); } set3('Hips', .02, 0, 0); set3('Abdomen', .18, 0, 0); set3('Chest', .4 + b * 2, 0, 0); set3('Head', .62, S(t * .8) * .1, 0); arm('L', -.35, .35, .1, .2); arm('R', -1.5, 2.1, .05, .4); }
    else if (kind === 'hold') { curl = .55; arm('L', -.3, 1.2, 0, .3); arm('R', -.05, .2, 0); }
    else if (M.KIND[kind]) { const q = M.KIND[kind]({ set3, arm, S, t, ph, b, wv, L, g, pose }) || {}; if (q.bob !== undefined) bob = q.bob; if (q.curl !== undefined) curl = q.curl; }
    else { arm('L', b * 2, .22, 0); arm('R', -b * 2, .22, 0); }
  }
  /* pohled na toho, s kým mluví: [otočení, náklon, síla] */
  if (g.gaze && g.gaze[2] > .01) { const w = g.gaze[2]; pose.Head[1] += (g.gaze[0] * .7 - pose.Head[1]) * w; pose.Neck[1] += (g.gaze[0] * .3 - pose.Neck[1]) * w; pose.Head[0] += (g.gaze[1] - pose.Head[0]) * w * .8; }
  /* plynulý přechod mezi pózami; zapíná se u postav, na které se hráč dívá zblízka */
  if (g.soft) { if (g.kd !== kind) { if (g.kd !== undefined) { r.s0 = r.s0 || r.d.map(q => q.clone()); for (const k of order) r.s0[r.idx[k]].copy(r.d[r.idx[k]]); g.b0 = g.bb || 0; g.bt = t; } g.kd = kind; } }
  for (const k of order) { const i = r.idx[k], p = pose[k]; E.order = 'YXZ'; E.set(p[0], p[1], p[2], p[3] ? 'YXZ' : 'YXZ'); r.d[i].setFromEuler(E); }
  if (g.soft) { const k = g.bt === undefined ? 1 : Math.max(0, Math.min(1, (t - g.bt) / g.soft)), e = k * k * (3 - 2 * k); if (e < 1) { for (const n of order) { const i = r.idx[n]; r.d[i].slerpQuaternions(r.s0[i], r.d[i], e); } bob = g.b0 + (bob - g.b0) * e; } g.bb = bob; }
  /* odvození místních natočení; kosti bez vlastní pózy dědí po rodiči */
  for (let i = 0; i < r.bones.length; i++) { const pa = r.pa[i], ctl = order.includes(r.bones[i].name); if (!ctl) { if (pa >= 0) { r.d[i].copy(r.d[pa]); if (r.neu && (curl > 0 || r.curl)) { const m = FING.exec(r.bones[i].name); if (m) { E.set(0, 0, (m[3] === 'L' ? -L : L) * curl * (m[1] === 'Thumb' ? 0 : [1, 1.25, .9][m[2] - 1])); r.d[i].multiply(Q1.setFromEuler(E)); } } } else r.d[i].copy(ID); if (!/^Shoulder|^Root/.test(r.bones[i].name) && !(r.neu && FING.test(r.bones[i].name)) || pa < 0) continue; } if (pa < 0) continue; Q1.copy(r.rest[pa]).invert(); Q2.copy(r.d[pa]).invert(); r.bones[i].quaternion.copy(Q1).multiply(Q2).multiply(r.d[i]).multiply(r.rest[i]); }
  r.bones[r.idx.Hips].position.copy(r.hip).addScaledVector(r.hipUp, bob);
};
window.Models = M;
})();
