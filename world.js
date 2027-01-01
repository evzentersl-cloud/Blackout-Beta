/* Svět: panelák, byt v 6. patře, schodiště, sídliště, postavy. Jednotky jsou metry, sever je -z. */
(function () {
'use strict';
const T3 = THREE, H = 2.8, FY = 6 * H;
const W = { H, FY, colliders: [], surfaces: [], spots: [], sets: {}, powered: [], figs: {} };
let seed = 11; const R = () => (seed = seed * 48271 % 2147483647) / 2147483647;
const lin = c => new T3.Color(c).convertSRGBToLinear();

/* ---------- materiály: každá sada má vlastní okolní světlo ---------- */
for (const s of ['flat', 'stairs', 'out', 'hand', 'shop', 'vlak']) W.sets[s] = { value: new T3.Color(.2, .2, .2) };
const patch = (m, set, o) => Gfx.mat(m, set, o);
Models.init(patch); People.init(patch);
function put(id, x, y, z, r, set, o) { const g = Models.make(id, set || SET, o); g.position.set(x, y, z); g.rotation.y = r || 0; W.scene.add(g); return g; }
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; t.encoding = T3.sRGBEncoding; t.magFilter = T3.NearestFilter; t.anisotropy = 4; return t;
}
function noise(g, w, h, n, a) { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,255,255'},${R() * a})`; g.fillRect(R() * w | 0, R() * h | 0, 1 + R() * 2, 1 + R() * 2); } }
const fill = (g, w, h, c) => { g.fillStyle = c; g.fillRect(0, 0, w, h); };
/* velikost dlaždice povrchu v metrech; obrázky jsou v textures.js */
const TX = { paper: [1.2, 1.2], paint: [2, 2], parquet: [2.2, 2.2], lino: [.9, .9], tile: [.6, .6], terrazzo: [1.4, 1.4], sokl: [2, H], concrete: [3, 3], facade: [3, H], facade2: [3, H], panel: [3, H], snow: [4, 4], asphalt: [6, 6], pave: [1.7, 1.7], wood: [1, 1], plain: [1, 1], fabric: [.5, .5] };
const ROUGH = {}; const BUMP = { paper: .5, tile: .8, fabric: .8, snow: 1.3, asphalt: 1.2, plain: .4, lino: .6 };
/* než se obrázek rozbalí, ukáže se klidná barva (ph), jinak by se věc na chvíli leskla jako chrom */
const DOTS = {}, dot = c => { if (DOTS[c]) return DOTS[c]; const q = document.createElement('canvas'); q.width = q.height = 1; const g = q.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 1, 1); return DOTS[c] = q; };
function photo(src, srgb, ph) { const im = new Image(), t = new T3.Texture(ph ? dot(ph) : im); if (ph) t.needsUpdate = true; t.wrapS = t.wrapT = T3.RepeatWrapping; if (srgb) t.encoding = T3.sRGBEncoding; t.anisotropy = 8; im.onload = () => { if (ph) { t.dispose(); t.image = im; } t.needsUpdate = true; }; im.src = src; return t; }
const tex = {}, mats = {};
function mat(name, set) { const k = name + set; if (!mats[k]) { const t = tex[name] = tex[name] || TEXTURES[name].map((q, i) => photo(q, !i)), b = BUMP[name] || 1; mats[k] = patch(new T3.MeshLambertMaterial({ map: t[0], normalMap: t[1], normalScale: new T3.Vector2(b, b), vertexColors: true }), set, name === 'snow' ? { rough: 1, env: .4, pit: set === 'out' ? 1 : 0 } : ROUGH[name] ? { rough: ROUGH[name] } : undefined); /* stíny domů vrhají i přivrácené strany zdí a podlah, jinak by pod stropem zůstala světlá škvíra */ mats[k].shadowSide = T3.DoubleSide; } return mats[k]; }
const vmat = {}; const vm = set => vmat[set] || (vmat[set] = patch(new T3.MeshLambertMaterial({ vertexColors: true }), set));

/* ---------- dávky kvádrů ---------- */
const batches = {}; let SET = 'out', chunk = 0;
function box(m, x0, y0, z0, x1, y1, z1, o) {
  o = o || {}; const set = o.set || SET, key = m + '|' + set + '|' + chunk; const b = batches[key] || (batches[key] = { m, set, p: [], n: [], u: [], c: [] });
  const [sx, sy] = TX[m], c = lin(o.c || '#ffffff');
  const face = (v, n, uv) => { for (const i of [0, 1, 2, 0, 2, 3]) { b.p.push(...v[i]); b.n.push(...n); b.u.push(uv[i][0] / sx, uv[i][1] / sy); b.c.push(c.r, c.g, c.b); } };
  face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
  face([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], [[-x1, y0], [-x0, y0], [-x0, y1], [-x1, y1]]);
  face([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], [[-z1, y0], [-z0, y0], [-z0, y1], [-z1, y1]]);
  face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], [[z0, y0], [z1, y0], [z1, y1], [z0, y1]]);
  face([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], [[x0, -z1], [x1, -z1], [x1, -z0], [x0, -z0]]);
  face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
  if (o.solid) col(x0, y0, z0, x1, y1, z1, o.wall);
}
function col(x0, y0, z0, x1, y1, z1, wall) { const c = { x0, y0, z0, x1, y1, z1, wall: !!wall, on: true }; W.colliders.push(c); return c; }
function surf(x0, z0, x1, z1, y, y2) { W.surfaces.push({ x0, z0, x1, z1, y, y2: y2 === undefined ? y : y2 }); }
/* stěna s otvory; axis 'x' = běží podél x v dané z */
function wall(m, axis, at, a, b, y, h, th, ops, o) {
  o = Object.assign({ solid: true, wall: true }, o || {});
  const put = (p, q, lo, hi) => { if (q - p < .01 || hi - lo < .01) return; axis === 'x' ? box(m, p, y + lo, at - th / 2, q, y + hi, at + th / 2, o) : box(m, at - th / 2, y + lo, p, at + th / 2, y + hi, q, o); };
  let c = a; for (const [p, q, lo, hi] of (ops || []).slice().sort((u, v) => u[0] - v[0])) { put(c, p, 0, h); put(p, q, 0, lo); put(p, q, hi, h); c = q; } put(c, b, 0, h);
}
function spot(id, label, x0, y0, z0, x1, y1, z1, far) { W.spots.push({ id, label, x0, y0, z0, x1, y1, z1, far: far || 2.3 }); }

/* ---------- spojování obecné geometrie s barvou ---------- */
function merge(parts) {
  const p = [], n = [], c = []; const v = new T3.Vector3(), nm = new T3.Matrix3(), M = new T3.Matrix4(), q = new T3.Quaternion(), e = new T3.Euler();
  for (const [geo, color, x, y, z, rx, ry, rz, sx, sy, sz] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo, C = lin(color); e.set(rx || 0, ry || 0, rz || 0); q.setFromEuler(e);
    M.compose(new T3.Vector3(x || 0, y || 0, z || 0), q, new T3.Vector3(sx || 1, sy || 1, sz || 1)); nm.getNormalMatrix(M);
    const P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); n.push(v.x, v.y, v.z); c.push(C.r, C.g, C.b); }
  }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(c, 3)); return g;
}
const BX = new T3.BoxGeometry(1, 1, 1), CY = new T3.CylinderGeometry(.5, .5, 1, 9), CN = new T3.CylinderGeometry(.36, .5, 1, 8), SP = new T3.SphereGeometry(.5, 9, 7), CO = new T3.ConeGeometry(.5, 1, 7);
function mesh(geo, set) { const m = new T3.Mesh(geo, vm(set)); m.castShadow = m.receiveShadow = true; return m; }
function glow(color, geo, x, y, z) { const m = new T3.Mesh(geo, new T3.MeshBasicMaterial({ color })); m.position.set(x, y, z); return m; }

/* ---------- postavy ---------- */
function person(o, set) { return Models.person(o, set); }
const COATS = ['#7a2f2a', '#2f4a63', '#4b5a37', '#6a5a78', '#8a6a35', '#38444a', '#a0522f', '#3f6b66', '#59402f'], HAIR = ['#3a2a1e', '#6b4a2b', '#a8864f', '#8f8f8a', '#201a18'], HATS = ['#b23b32', '#2f5f8a', '#d0a93a', '#444444', '#5e7f4a', null], SKIN = ['#e0ad8a', '#d8a07c', '#e8bd9c', '#c98f69'];
const pick = a => a[R() * a.length | 0];
const randomPerson = (set, empty) => person({ bag: !empty && R() < .5 ? pick(['#c8b48a', '#4a7a52', '#36506e', '#b9bcc0']) : null }, set);


W.SH = [.55, .9, 1.24, 1.58];
W.init = r => { Gfx.init(r, W.sets); };
W.build = function (scene) {
  W.scene = scene; W.open = {}; const pack = (parts, x, y, z, set) => { const m = mesh(merge(parts), set || SET); m.position.set(x, y, z); return m; };
  const kit = { W, T3, H, FY, put, box, wall, col, surf, spot, pack, mesh, merge, glow, canvasTex, patch, photo, person, randomPerson, pick, R, lin, mat, BX, CY, CN, SP, CO, TX, ROUGH, at: (a, b) => { SET = a; chunk = b; } }; Extras.init(kit); Cars.init(kit); Nature.init(kit); Nature.sky(scene); Things.init(kit); Baleni.init(kit); Baleni.load(); Baleni.defs(Items.DEF); Drive.init(kit); Drive.buildTrailer(kit);
  /* ===== schodiště, chodby a společné prostory ===== */
  Dum.init(kit); Dum.schody.build(kit); Dum.prizemi.build(kit); for (const [k, id] of [['vlasta', '6W'], ['martin', '5W'], ['kucera', '4W']]) { const d = Dum.BYTY[id].dvere; W.figs[k] = { door: d.g, y: d.y, r: d.r, d }; }
  SET = 'stairs'; const ent = mesh(merge([[BX, '#4c5c58', .04, 1.1, 0, 0, 0, 0, .08, 2.2, .06], [BX, '#4c5c58', 1.16, 1.1, 0, 0, 0, 0, .08, 2.2, .06], [BX, '#4c5c58', .6, .3, 0, 0, 0, 0, 1.1, .6, .05], [BX, '#4c5c58', .6, 2.15, 0, 0, 0, 0, 1.2, .1, .06], [BX, '#c0b48a', 1.05, 1.05, .06, 0, 0, 0, .04, .3, .05]]), 'stairs'); ent.position.set(-.6, 0, 6); scene.add(ent); W.entrance = ent;

  /* ===== tvůj byt ===== */
  SET = 'flat'; chunk = 'f'; const y = FY; surf(3, -6, 12, 6, y); surf(6.2, 5.9, 11.9, 7.35, y);
  box('parquet', 6, y - .06, -1, 12, y, 6); box('parquet', 3.04, y - .06, 1.4, 6, y, 6); box('lino', 3.04, y - .06, -1.6, 6, y, 1.4); box('lino', 6, y - .06, -6, 12, y, -1); box('tile', 3.04, y - .06, -6, 6, y, -1.6);
  box('paint', 3.04, y + H - .16, -6, 12, y + H - .1, 6);
  const h = H - .15, F = { solid: true, wall: true };
  wall('paper', 'z', 3.09, -6, 6, y, h, .1, [[-.5, .4, 0, 2.05]]);
  wall('tile', 'x', -1.6, 3.1, 6, y, h, .12, [[4.9, 5.7, 0, 2.05]]); wall('paper', 'x', 1.4, 3.1, 6, y, h, .12, [[4.9, 5.7, 0, 2.05]]);
  wall('paper', 'z', 6, -6, 6, y, h, .14, [[0, .95, 0, 2.05]]); wall('paper', 'x', -1, 6, 12, y, h, .12, [[6.4, 7.4, 0, 2.05]]);
  wall('tile', 'x', -5.95, 3.1, 12, y, h, .14, [[8.5, 10.3, .95, 2.3]]); wall('paper', 'x', 5.95, 3.1, 12, y, h, .14, [[3.8, 5.4, .85, 2.3], [7, 7.9, 0, 2.2], [8.1, 10.6, .8, 2.3]]); wall('paper', 'z', 11.95, -6, 6, y, h, .14);
  box('tile', 3.14, y, -5.88, 3.16, y + h, -1.66); box('tile', 5.92, y, -5.88, 5.94, y + h, -1.66);
  /* rámy oken, sklo */
  const glass = new T3.MeshBasicMaterial({ color: 0x9fb8c8, transparent: true, opacity: .07, depthWrite: false });
  const win = (x0, x1, lo, hi, z) => { const c = '#ece8dc'; box('plain', x0, y + lo, z - .05, x0 + .06, y + hi, z + .05, { c }); box('plain', x1 - .06, y + lo, z - .05, x1, y + hi, z + .05, { c }); box('plain', x0, y + lo, z - .05, x1, y + lo + .06, z + .05, { c }); box('plain', x0, y + hi - .06, z - .05, x1, y + hi, z + .05, { c }); const mx = (x0 + x1) / 2; box('plain', mx - .03, y + lo, z - .04, mx + .03, y + hi, z + .04, { c });
    const g = new T3.Mesh(new T3.PlaneGeometry(x1 - x0, hi - lo), glass); g.position.set(mx, y + (lo + hi) / 2, z); scene.add(g); col(x0, y + lo, z - .1, x1, y + hi, z + .1, true); };
  win(8.5, 10.3, .95, 2.3, -5.95);
  { const sash = new T3.Group(), c = '#f4f1e6'; sash.add(pack([[BX, c, -.42, .05, 0, 0, 0, 0, .84, .07, .05], [BX, c, -.42, 1.17, 0, 0, 0, 0, .84, .07, .05], [BX, c, -.035, .61, 0, 0, 0, 0, .07, 1.2, .05], [BX, c, -.805, .61, 0, 0, 0, 0, .07, 1.2, .05], [BX, '#8f8f8a', -.79, .6, .045, 0, 0, 0, .025, .13, .03]], 0, 0, 0)); const g = new T3.Mesh(new T3.PlaneGeometry(.72, 1.08), glass); g.position.set(-.42, .61, 0); sash.add(g); sash.position.set(10.24, y + 1.02, -5.9); scene.add(sash); W.open.window = sash; } win(3.8, 5.4, .85, 2.3, 5.95); win(8.1, 10.6, .8, 2.3, 5.95);
  for (const [x, w, c] of [[3.52, .75, '#9fc0ae'], [5.6, .75, '#9fc0ae']]) { const g = put('curtain', x, y + .1, 5.74, Math.PI, 'flat', { tint: c }); g.scale.x = w; }
  /* radiátory */
  for (const [x, z] of [[8.6, 5.75], [4, 5.75]]) for (let k = 0; k < 12; k++) box('plain', x + k * .1, y + .12, z, x + k * .1 + .08, y + .68, z + .1, { c: '#e9e5d8' });
  /* dveře bytu a balkonu */
  const fd = new T3.Group(), fm = Models.make('bdoor', 'flat'); fm.position.z = .45; fm.rotation.y = Math.PI / 2; fd.add(fm); fd.position.set(3.06, y, -.5); scene.add(fd);
  W.flatDoor = { m: fd, c: col(2.98, y, -.5, 3.12, y + 2.05, .4, true) }; spot('flatDoor', 'Dveře bytu', 2.95, y, -.5, 3.2, y + 2.05, .4);
  /* za zavřenými dveřmi se byt z chodby nekreslí, spárou kolem křídla je proto vidět tma, a ne obloha */ { const t = W.flatDoor.zada = new T3.Mesh(new T3.PlaneGeometry(1.2, 2.25), new T3.MeshBasicMaterial({ color: '#120e09' })); t.rotation.y = -Math.PI / 2; t.position.set(3.128, y + 1.09, -.05); scene.add(t); }
  const bd = mesh(merge([[BX, '#ece8dc', .05, 1.1, 0, 0, 0, 0, .1, 2.2, .06], [BX, '#ece8dc', .85, 1.1, 0, 0, 0, 0, .1, 2.2, .06], [BX, '#ece8dc', .45, .3, 0, 0, 0, 0, .8, .6, .05], [BX, '#ece8dc', .45, 2.15, 0, 0, 0, 0, .9, .1, .06], [BX, '#999', .82, 1.05, -.06, 0, 0, 0, .03, .14, .06]]), 'flat'); bd.position.set(7, y, 5.95); scene.add(bd);
  W.balkDoor = { m: bd, c: col(7, y, 5.88, 7.9, y + 2.2, 6.02, true) }; spot('balkDoor', 'Balkonové dveře', 7, y, 5.85, 7.9, y + 2.2, 6.1);
  /* předsíň */
  col(3.95, y, 1.0, 4.75, y + .85, 1.34); const ns = put('nstand', 4.35, y, 1.16, Math.PI), dw = ns.parts.drawer; W.open.drawer = dw; dw.home = dw.position.z;
  { const t = Models.make('torch', SET); t.rotation.set(Math.PI / 2, 0, 1.2); t.position.set(-.1, -.035, -.03); const en = pack([[BX, '#e8dcb8', 0, 0, 0, 0, .3, 0, .2, .012, .11], [BX, '#7a9a6a', .05, .008, 0, 0, .5, 0, .14, .006, .065]], .16, -.05, -.02); const rc = pack([[BX, '#efece2', 0, 0, 0, 0, .2, 0, .07, .003, .16], [BX, '#f4f1e8', .06, .002, .01, 0, -.5, 0, .06, .003, .13]], 0, -.057, -.03); const bt = Models.make('battery', SET); bt.rotation.z = Math.PI / 2; bt.position.set(.02, -.045, .06); const b2 = Models.make('battery', SET); b2.rotation.z = Math.PI / 2; b2.position.set(.02, -.045, .09); for (const q of [t, en, rc, bt, b2]) { q.position.z -= .15; dw.add(q); } W.inDrawer = { loot: [t, en], bat: [bt, b2] }; }
  put('plantS', 4.6, y + .83, 1.18); spot('drawer', 'Šuplík', 3.95, y, .9, 4.75, y + .95, 1.35);
  box('plain', 4.05, y + 1.2, 1.31, 4.65, y + 2.0, 1.34, { c: '#a8bcc4' });
  col(3.5, y, -1.54, 4.7, y + 2.1, -1.0); { const c = '#f2dcc0'; box('wood', 3.5, y, -1.54, 3.54, y + 2.1, -1.04, { c }); box('wood', 4.66, y, -1.54, 4.7, y + 2.1, -1.04, { c }); box('wood', 3.5, y + 2.06, -1.54, 4.7, y + 2.1, -1.04, { c }); box('wood', 3.5, y, -1.54, 4.7, y + .06, -1.04, { c }); box('wood', 3.54, y + .06, -1.54, 4.66, y + 2.06, -1.52, { c: '#d8bd98' }); box('wood', 3.54, y + 1.62, -1.52, 4.66, y + 1.65, -1.08, { c }); box('plain', 3.54, y + 1.5, -1.3, 4.66, y + 1.52, -1.28, { c: '#999' });
    const leaf = (x, s) => { const g = new T3.Group(), d = Models.make('cdoor', SET); d.position.x = s * .3; d.scale.x = -s * 1.03; g.add(d); g.position.set(x, y + .03, -1.02); scene.add(g); return g; }; W.open.closetL = leaf(3.5, 1); W.open.closetR = leaf(4.7, -1);
    const coat = (x, c) => box('fabric', x - .05, y + .62, -1.48, x + .05, y + 1.46, -1.12, { c }); coat(3.72, '#59402f'); coat(3.86, '#4b5a37'); const jk = pack([[CN, '#38444a', 0, .42, 0, 0, 0, 0, .13, .84, .44], [CY, '#38444a', .02, .5, .2, .12, 0, 0, .1, .66, .11], [CY, '#38444a', .02, .5, -.2, -.12, 0, 0, .1, .66, .11]], 4.05, y + .64, -1.3); const kit = pack([[BX, '#b98f55', 0, .13, 0, 0, 0, 0, .34, .26, .3], [BX, '#3c6e9c', 0, .15, .152, 0, 0, 0, .2, .12, .01]], 4.42, y + .06, -1.28), bag = pack([[CY, '#3b6b4a', 0, .12, 0, 0, 0, Math.PI / 2, .24, .5, .24], [CY, '#222', .15, .12, 0, 0, 0, Math.PI / 2, .25, .02, .25], [CY, '#222', -.15, .12, 0, 0, 0, Math.PI / 2, .25, .02, .25]], 4.3, y + 1.65, -1.3); scene.add(jk, kit, bag); W.inCloset = { loot: [kit, bag], coat: jk }; put('backpack', 3.8, y + 1.65, -1.3); put('basket', 3.8, y + .06, -1.28).scale.setScalar(.9); }
  spot('closet', 'Skříň', 3.5, y, -1.5, 4.7, y + 2.1, -.95);
  box('plain', 3.14, y + 1.5, .75, 3.18, y + 1.95, 1.15, { c: '#d5d6d0' }); for (let k = 0; k < 6; k++) { box('plain', 3.18, y + 1.66, .81 + k * .05, 3.2, y + 1.78, .85 + k * .05, { c: '#f2f2ec' }); box('plain', 3.2, y + 1.72, .82 + k * .05, 3.215, y + 1.75, .84 + k * .05, { c: k ? '#22282a' : '#b23b32' }); } { const g = new T3.Group(); g.add(pack([[BX, '#dfe0da', 0, .225, .2, 0, 0, 0, .015, .45, .4], [BX, '#555', .012, .225, .37, 0, 0, 0, .012, .05, .015]], 0, 0, 0)); g.position.set(3.22, y + 1.5, .75); scene.add(g); W.open.breaker = g; }
  spot('breaker', 'Jističe', 3.1, y + 1.45, .7, 3.25, y + 2, 1.2);
  box('fabric', 3.3, y, -.5, 4.1, y + .015, .4, { c: '#6b4438' });
  /* koupelna */
  put('tub', 3.58, y, -4.88); col(3.18, y, -5.86, 3.98, y + .58, -3.9); 
  spot('tapB', 'Vana', 3.15, y, -5.9, 4, y + 1, -3.9);
  const water = (w, d, x, h, z) => { const m = new T3.Mesh(new T3.PlaneGeometry(w, d, 14, 30), patch(new T3.MeshLambertMaterial({ color: 0x3f8a96, transparent: true, opacity: .78, vertexColors: true }), 'flat')); m.geometry.setAttribute('color', new T3.Float32BufferAttribute(new Float32Array(m.geometry.attributes.position.count * 3).fill(1), 3)); m.rotation.x = -Math.PI / 2; m.position.set(x, h, z); m.visible = false; scene.add(m); return m; };
  const bw = water(.62, 1.72, 3.58, y + .2, -4.88); W.bathWater = bw;
  const stream = (x, z, top) => { const g = new T3.Group(), a = new T3.Mesh(new T3.CylinderGeometry(.011, .015, 1, 8, 6, true), patch(new T3.MeshLambertMaterial({ color: 0xbfe2ea, transparent: true, opacity: .8 }), 'flat')); a.position.y = -.5; g.add(a); g.s = a; g.ring = Array.from({ length: 3 }, () => { const r = new T3.Mesh(new T3.RingGeometry(.9, 1, 20), patch(new T3.MeshLambertMaterial({ color: 0xe8f6fa, transparent: true, opacity: .5, depthWrite: false }), 'flat')); r.rotation.x = -Math.PI / 2; g.add(r); return r; }); g.dr = Array.from({ length: 8 }, () => { const r = new T3.Mesh(new T3.SphereGeometry(.006, 5, 4), a.material); g.add(r); return r; }); g.top = top; g.position.set(x, top, z); g.visible = false; scene.add(g); return g; };
  W.streamB = stream(3.58, -5.70, y + .552); W.streamK = stream(9.465, -5.64, y + .925);
  const wc = put('wc', 5.2, y, -5.5); W.open.wc = wc.parts.cover; col(4.95, y, -5.88, 5.45, y + .9, -5.2); spot('wc', 'Záchod', 4.9, y, -5.88, 5.5, y + 1, -5.15);
  col(5.45, y + .3, -3.6, 5.92, y + .9, -3.0); put('basin', 5.74, y + .38, -3.3, -Math.PI / 2); put('mirror', 5.88, y + 1.2, -3.3, -Math.PI / 2); put('washer', 3.55, y, -3.35, Math.PI / 2); col(3.15, y, -3.75, 3.95, y + .85, -2.95); W.towel = put('towel', 5.87, y + 1.05, -4.35, -Math.PI / 2); put('tp', 5.72, y + .55, -5.83, 0); put('tppile', 4.62, y, -5.72);
  const bk = mesh(merge([[CN, '#2f6ea0', 0, .15, 0, Math.PI, 0, 0, .34, .3, .34]]), 'flat'); bk.position.set(4.4, y, -4.2); scene.add(bk); W.bucket = bk;
  /* kuchyň */
  for (let k = 0; k < 6; k++) { const x = 7.3 + k * .72, g = put(k === 1 ? 'stove' : k === 3 ? 'sink' : 'cab', x, y, -5.57); if (k === 1) W.oven = g; }
  col(6.9, y, -5.88, 11.3, y + .92, -5.26); put('pan', 8.18, y + .93, -5.42, .7); put('kettle', 7.2, y + .9, -5.6, .6); put('mug', 7.45, y + .9, -5.42, 2); put('tlamp', 11.08, y + .9, -5.65); put('vase', 10.95, y + .9, -5.35).scale.setScalar(.6);
  spot('stove', 'Sporák', 7.6, y + .1, -5.9, 8.4, y + 1.1, -5.2);
  const gs = mesh(merge([[CY, '#3c6e9c', 0, .06, 0, 0, 0, 0, .13, .12, .13], [CY, '#777', 0, .15, 0, 0, 0, 0, .2, .04, .2], [CY, '#b9bdbd', 0, .285, 0, 0, 0, 0, .24, .14, .24], [CY, '#8f9596', 0, .36, 0, 0, 0, 0, .245, .012, .245], [BX, '#333333', .16, .32, 0, 0, 0, 0, .1, .02, .03], ...[0, 2.1, 4.2].map(a => [BX, '#777777', Math.cos(a) * .09, .19, Math.sin(a) * .09, 0, 0, 0, .012, .05, .012])]), 'flat'); gs.position.set(8.02, y + .93, -5.56); gs.visible = false; scene.add(gs); W.gas = gs; { const m = new T3.MeshBasicMaterial({ color: 0x1f5cff, transparent: true, opacity: .9, depthWrite: false }), g = new T3.Group(); for (let k = 0; k < 9; k++) { const c = new T3.Mesh(CO, m); c.scale.set(.03, .085, .03); c.position.set(Math.cos(k * .698) * .122, .205, Math.sin(k * .698) * .122); g.add(c); } g.visible = false; gs.add(g); W.flame = g; }
  spot('tapK', 'Kohoutek', 9.05, y + .85, -5.9, 9.8, y + 1.3, -5.25);
  for (let k = 0; k < 6; k++) { const b = new T3.Group(), gl = Models.make('bottle', SET); gl.traverse(o => { if (o.isMesh) { o.material = W.bottleMat = W.bottleMat || patch(new T3.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .5, depthWrite: false }), SET); o.castShadow = false; } }); const wt = pack([[CY, '#4f9fc0', 0, .5, 0, 0, 0, 0, .076, 1, .076]], 0, .008, 0); b.add(wt, gl); b.fill = wt; b.position.set(9.98 + k * .13, y + .9, -5.62 + (k % 2) * .13); scene.add(b); (W.bottles = W.bottles || []).push(b); }
  { const g = put('pot', 9.98, y + .9, -5.38, 1.57), w = pack([[CY, '#4f9fc0', 0, 0, 0, 0, 0, 0, .19, .008, .19]], 9.98, y + .92, -5.38); scene.add(w); W.pot = { g, w }; }
  { const c = '#c9874a', x0 = 6.95, x1 = 8.4, z0 = -5.88, z1 = -5.52; box('plain', x0, y + 1.5, z0, x0 + .025, y + 2.2, z1, { c }); box('plain', x1 - .025, y + 1.5, z0, x1, y + 2.2, z1, { c }); box('plain', x0, y + 1.5, z0, x1, y + 1.525, z1, { c }); box('plain', x0, y + 2.175, z0, x1, y + 2.2, z1, { c }); box('plain', x0, y + 1.84, z0, x1, y + 1.86, z1, { c }); box('plain', x0, y + 1.5, z0, x1, y + 2.2, z0 + .01, { c: '#a4632f' });
    const leaf = (x, s) => { const g = new T3.Group(); g.add(pack([[BX, c, s * .36, .35, 0, 0, 0, 0, .715, .69, .022], [BX, '#b5743a', s * .36, .35, .012, 0, 0, 0, .56, .53, .008], [BX, '#c3c7c6', s * .655, .12, .024, 0, 0, 0, .02, .11, .02]], 0, 0, 0)); g.position.set(x, y + 1.5, z1 + .012); scene.add(g); return g; }; W.open.cupL = leaf(x0, 1); W.open.cupR = leaf(x1, -1);
    const cans = [0, 1, 2].map(k => put('can', 7.2 + k * .12, y + 1.525, -5.66 + (k % 2) * .05)), cd = pack([0, 1, 2, 3].map(k => [CY, '#ece3c8', k * .045, .09, 0, 0, 0, 0, .03, .18, .03]), 7.75, y + 1.525, -5.65), mt = put('matches', 8.05, y + 1.525, -5.62), br = pack([[SP, '#b0733a', 0, .06, 0, 0, 0, 0, .3, .14, .15]], 7.35, y + 1.86, -5.68); scene.add(cd, br); W.inCup = { cans, loot: [cd, mt, br] }; for (let k = 0; k < 4; k++) put('mug', 7.75 + k * .14, y + 1.86, -5.7, k).castShadow = false; }
  spot('cupboard', 'Skříňka', 6.95, y + 1.45, -5.9, 8.4, y + 2.25, -5.45);
  spot('window', 'Okno', 8.5, y + 1.35, -6.0, 10.3, y + 2.3, -5.8);
  { col(11.3, y, -5.88, 11.9, y + 1.78, -5.22); const f = put('fridge', 11.6, y, -5.54); W.open.fridge = f.parts.doorFridge; W.open.freezer = f.parts.doorFreezer; const g = new T3.Group(), it = (parts, x, h, z) => { const m = pack(parts, x, h, z); m.castShadow = false; g.add(m); return m; }; for (const h of [.5, .82, 1.1]) it([[BX, '#c9dbe0', 0, 0, 0, 0, 0, 0, .46, .012, .3]], 0, h, .02);
    W.food = [it([[BX, '#eef2f4', 0, .1, 0, 0, 0, 0, .08, .2, .08], [BX, '#2f5f9a', 0, .13, .041, 0, 0, 0, .08, .06, .003]], -.15, .82, .08), it([[CY, '#b23b32', 0, .06, 0, 0, 0, 0, .09, .12, .09], [CY, '#d8d0b8', 0, .125, 0, 0, 0, 0, .092, .015, .092]], 0, .82, .1), it([[BX, '#e3bf4a', 0, .03, 0, 0, .3, 0, .17, .06, .1]], .14, .82, .08), it([[CY, '#dfe3e6', 0, .05, 0, 0, 0, 0, .22, .1, .22], [CY, '#c9743a', 0, .095, 0, 0, 0, 0, .2, .02, .2]], -.08, .5, .05), it([[BX, '#c98a84', 0, .025, 0, 0, -.2, 0, .2, .05, .13], [BX, '#eee', 0, .01, 0, 0, -.2, 0, .22, .02, .15]], .13, .5, .07), it([[SP, '#5b8a45', 0, .08, 0, 0, 0, 0, .18, .16, .18], [SP, '#c4652f', .13, .05, .04, 0, 0, 0, .1, .1, .1]], -.05, .27, .08)]; f.add(g); const fl = glow('#fff6dc', new T3.PlaneGeometry(.2, .05), 0, 1.24, -.05); fl.rotation.x = Math.PI / 2; f.add(fl); W.powered.push(fl); }
  spot('fridge', 'Lednice', 11.28, y, -5.9, 11.9, y + 1.8, -5.1);
  put('table', 10.3, y, -2.65); col(9.8, y, -3.15, 10.8, y + .77, -2.15);
  const chair = (x, z, r) => put('chair', x, y, z, r); chair(10.1, -1.9, Math.PI + .1); chair(10.5, -3.42, .1); chair(9.45, -2.75, Math.PI / 2 - .2);
  box('plain', 6.09, y + 1.4, -4.4, 6.1, y + 1.9, -4.05, { c: '#efe6cc' }); box('plain', 6.09, y + 1.72, -4.4, 6.105, y + 1.9, -4.05, { c: '#b25f3a' });
  /* obývák */
  put('sofa', 10.1, y, 5.0, 0); col(8.85, y, 4.55, 11.35, y + .8, 5.45); { const a = put('pillow', 9.25, y + .44, 4.98, .3), b = put('pillow', 10.95, y + .44, 5.0, -.25); a.rotation.x = b.rotation.x = .3; } spot('sofa', 'Gauč', 8.8, y, 4.5, 11.4, y + .8, 5.45);
  box('fabric', 8.6, y, 2.0, 11.4, y + .012, 4.4, { c: '#8f3f33' }); box('fabric', 8.75, y + .012, 2.15, 11.25, y + .016, 4.25, { c: '#caa36a' }); box('fabric', 9.0, y + .016, 2.4, 11, y + .02, 4.0, { c: '#8f3f33' });
  put('ctable', 10.1, y, 3.25); col(9.45, y, 2.9, 10.75, y + .45, 3.6); put('books', 9.7, y + .505, 3.2, .4); put('mug', 10.5, y + .505, 3.35, 1); box('plain', 10.45, y + .505, 3.05, 10.5, y + .525, 3.22, { c: '#222' });
  put('plantL', 11.45, y, 3.7); put('armchair', 11.2, y, 1.2, Math.PI / 2 - .25); col(10.8, y, .75, 11.7, y + .8, 1.65); put('lamp', 11.55, y, 5.55); put('ottoman', 8.6, y, 2.5, .3).scale.setScalar(.8);
  put('tvcab', 10.3, y, -.66, Math.PI); col(9.05, y, -.92, 11.55, y + .68, -.4); box('plain', 9.7, y + .68, -.75, 10.9, y + .735, -.55, { c: '#222' }); box('plain', 9.65, y + .735, -.7, 10.95, y + 1.48, -.64, { c: '#161718' }); spot('tv', 'Televize', 9.6, y + .68, -.8, 11, y + 1.55, -.5);
  const tv = glow('#7f9fc0', new T3.PlaneGeometry(1.2, .67), 10.3, y + 1.105, -.635); scene.add(tv); W.tv = tv; W.powered.push(tv);
  box('plain', 11.2, y + .68, -.75, 11.45, y + .72, -.55, { c: '#e6e6e0' }); const led = glow('#58e08a', new T3.PlaneGeometry(.05, .015), 11.3, y + .70, -.545); scene.add(led); W.powered.push(led);
  col(6.07, y, 2.4, 6.45, y + 1.95, 4.4); for (const z of [2.9, 3.9]) put('shelf', 6.27, y, z, -Math.PI / 2); for (const z0 of [2.44, 3.44]) for (let lv = 0; lv < 4; lv++) for (let z = z0; z < z0 + .82;) { const w = .03 + R() * .03, hh = .19 + R() * .07; if (R() < .84) box('plain', 6.17, y + W.SH[lv], z, 6.36, y + W.SH[lv] + hh, z + w, { c: pick(['#8a3a30', '#355a78', '#cfa948', '#4f6b45', '#d8cfb8', '#59406a']) }); z += w + .003; }
  put('frameL', 11.85, y + 1.4, 2.5, Math.PI / 2); put('frameP', 6.08, y + 1.3, 2.12, -Math.PI / 2); put('frameS', 6.1, y + 1.3, 5.2, -Math.PI / 2);
  /* svícny */
  W.candles = {}; for (const [k, x, cy, z] of [['living', 10.15, .505, 3.2], ['kitchen', 10.3, .747, -2.65]]) { const m = mesh(merge([[CY, '#b08a3a', 0, .015, 0, 0, 0, 0, .16, .03, .16], [CY, '#ece3c8', 0, .1, 0, 0, 0, 0, .035, .15, .035]]), 'flat'); m.position.set(x, y + cy, z); scene.add(m); const f = glow('#ffd27a', new T3.SphereGeometry(.018, 6, 6), x, y + cy + .2, z); f.scale.y = 2; f.visible = false; scene.add(f); W.candles[k] = { f, x, y: y + cy + .28, z }; spot(k === 'living' ? 'candleL' : 'candleK', 'Svícen', x - .16, y + cy, z - .16, x + .16, y + cy + .3, z + .16); }
  /* ložnice */
  put('bed', 3.95, y, 4.62); col(3.2, y, 3.6, 4.7, y + .5, 5.65); put('nstand1', 5.02, y, 5.4, Math.PI); col(4.8, y, 5.18, 5.25, y + .5, 5.62); put('tlamp', 5.02, y + .52, 5.42); put('cactus', 9.35, y + .68, -.66); put('frameS', 5.88, y + 1.45, 3.05, Math.PI / 2); { W.sleepBag = pack([[CY, '#3b6b4a', 0, 0, 0, Math.PI / 2, 0, 0, .75, 1.7, .16]], 3.95, y + .52, 4.4); scene.add(W.sleepBag); } spot('bed', 'Postel', 3.2, y, 3.55, 4.75, y + .75, 5.65);
  col(3.18, y, 1.5, 4.6, y + 2.1, 2.06);
  /* lampy v bytě */
  for (const [x, z] of [[9, 2.5], [9, -3.5], [4.5, 0], [4.5, -3.8], [4.5, 3.7]]) { put('pend', x, y + H - .16 - .571, z, 0, 'flat', { shadow: false }); const l = glow('#ffe9bd', new T3.SphereGeometry(.075, 10, 8), x, y + H - .62, z); scene.add(l); W.powered.push(l); }
  /* balkon */
  SET = 'out'; chunk = 'b'; for (let i = 1; i < 8; i++) { const by = i * H; for (const x0 of [6.4, -11.8, -20.6]) { box('concrete', x0, by - .15, 6.1, x0 + 5.4, by, 7.4); box('plain', x0, by, 7.3, x0 + 5.4, by + 1, 7.36, { c: i % 2 ? '#5f8f8a' : '#c98a3d' }); box('plain', x0, by, 6.1, x0 + .05, by + 1, 7.36, { c: '#c9c4b6' }); box('plain', x0 + 5.35, by, 6.1, x0 + 5.4, by + 1, 7.36, { c: '#c9c4b6' }); } }
  col(6.3, y, 7.28, 11.9, y + 1.6, 7.4); col(6.2, y, 6, 6.45, y + 1.6, 7.4); col(11.75, y, 6, 11.95, y + 1.6, 7.4);
  box('plain', 10.6, y, 6.3, 11.4, y + .35, 6.75, { c: '#8a6a45', solid: true }); for (const x of [8.75, 9.75]) put('planter', x, y, 7.08); spot('balcFood', 'Bedna na balkoně', 10.5, y, 6.2, 11.5, y + .5, 6.9);

  /* ===== plášť domu ===== */
  chunk = 'h'; for (let i = 0; i < 8; i++) { const fy = i * H; for (const [z0, z1] of [[6.02, 6.16], [-6.2, -6.09]]) box('facade2', -24, fy, z0, -12, fy + H, z1); box('facade2', 12.03, fy, -6.2, 12.2, fy + H, 6.16); box('facade2', -24.2, fy, -6.2, -24, fy + H, 6.16); }
  box('concrete', -24.3, 8 * H, -6.3, 12.3, 8 * H + .5, 6.3); box('concrete', -3, 8 * H + .5, -4, 1, 8 * H + 2.6, 0);
  col(-24.2, 0, -6, -12, 3, 6.18, true); col(-12, 0, 5.97, -1.5, 3, 6.18, true); col(1.5, 0, 5.97, 12.2, 3, 6.18, true);
  box('concrete', -1.8, 2.45, 6.1, 1.8, 2.6, 7.9); box('concrete', -1.75, 0, 7.6, -1.6, 2.45, 7.8, { solid: true }); box('concrete', 1.6, 0, 7.6, 1.75, 2.45, 7.8, { solid: true });
  const el = glow('#ffe2a8', new T3.BoxGeometry(.3, .06, .3), 0, 2.42, 6.9); scene.add(el); W.powered.push(el);

  /* ===== sídliště ===== */
  chunk = 'g'; surf(-46, 5.9, 46, 45, 0);
  box('pave', -30, -.03, 6.16, 34, .0, 10.5); box('asphalt', -30, -.03, 13, 34, .002, 21.5); box('pave', -1.4, -.03, 10.5, 1.4, .003, 13); box('asphalt', -170, -.03, 24.2, 170, .002, 30); box('pave', -60, -.03, 22.4, 60, .02, 24.2); box('pave', -60, -.03, 30, 60, .02, 32.4); box('pave', 12, -.03, 21.5, 15, .004, 24.2);
  for (let x = -160; x < 160; x += 5) box('plain', x, .002, 27.05, x + 2, .008, 27.2, { c: '#d8d8d0' }); for (let k = 0; k < 6; k++) box('plain', 12.2 + k * .5, .002, 24.4, 12.5 + k * .5, .01, 29.8, { c: '#e4e4dc' }); for (let x = -24; x < 32; x += 2.7) box('plain', x, .002, 14, x + .08, .008, 18.6, { c: '#c9c9c0' });
  col(-24.3, 0, -6.3, 12.3, 24, -6, true); col(12.02, 0, -6.3, 12.3, 24, 6.2, true); col(-24.3, 0, -6.3, -24, 24, 6.2, true);
  /* auta na parkovišti */
  let ci = 0;
  for (const s of [-10, -9, -8, -7, 0, 1, 3, 4, 6, 7, 9]) { const x = -24.6 + (s + 10) * 2.7, i = ci++, c = Cars.fleet(i); R(); R(); c.position.set(x, 0, 16.3); c.rotation.y = i * 7 % 3 ? 0 : Math.PI; scene.add(c); const cc = col(x - c.wid / 2 - .03, 0, 16.3 - c.len / 2, x + c.wid / 2 + .03, 1.4, 16.3 + c.len / 2); spot('pcar:' + i, 'Zaparkované auto', x - c.wid / 2 - .06, .2, 16.3 - c.len / 2 - .05, x + c.wid / 2 + .06, 1.45, 16.3 + c.len / 2 + .05, 2.3); Drive.addParked(i, c, cc, W.spots[W.spots.length - 1], c.kind); }
  /* stromy, lampy, klepadlo, lavička, kontejnery */
  let ti = 0; for (const [x, z, s] of [[-8, 11.7, 1], [6, 11.8, 1.15], [18, 11.6, .9], [-20, 11.8, 1.1], [-34, 15, 1.3], [38, 16, 1.2], [30, 11.5, 1], [-12, 34, 1.2], [-26, 36, 1], [2, 36, 1.1], [33, 38, 1.2], [-4, -14, 1.2], [9, -18, 1.4], [20, -13, 1.1], [-16, -17, 1.2]]) { const far = Math.abs(z) > 30 || z < 0, id = (far ? ['spruce', 'lime', 'oak', 'birch'] : ['lime', 'oak', 'birch', 'lime'])[ti % 4], t = Nature.tree(id, ti >> 2); ti++; t.position.set(x, 0, z); t.rotation.y = x; scene.add(t); t.scale.setScalar(s); col(x - .15, 0, z - .15, x + .15, 3, z + .15); }
  const pole = merge([[CY, '#5a5f60', 0, 2.8, 0, 0, 0, 0, .12, 5.6, .12], [BX, '#5a5f60', 0, 5.6, .5, 0, 0, 0, .08, .08, 1.1], [BX, '#777', 0, 5.6, 1.0, 0, 0, 0, .24, .12, .5]]);
  for (const x of [-30, -15, 0.2, 15.5, 30]) { const p = mesh(pole, 'out'); p.position.set(x, 0, 22.7); scene.add(p); const g = glow('#ffb765', new T3.BoxGeometry(.2, .05, .44), x, 5.52, 23.7); scene.add(g); W.powered.push(g); const pool = new T3.Mesh(new T3.CircleGeometry(5.5, 24), W.poolMat = W.poolMat || new T3.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T3.AdditiveBlending, map: canvasTex(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,165,80,.55)'); q.addColorStop(1, 'rgba(255,150,60,0)'); fill(g, 64, 64, '#000'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }) })); pool.rotation.x = -Math.PI / 2; pool.position.set(x, .03, 24); scene.add(pool); W.powered.push(pool); }
  const kl = mesh(merge([[CY, '#7a3a2c', -1.2, .9, 0, 0, 0, 0, .09, 1.8, .09], [CY, '#7a3a2c', 1.2, .9, 0, 0, 0, 0, .09, 1.8, .09], [CY, '#7a3a2c', 0, 1.8, 0, 0, 0, Math.PI / 2, .08, 2.4, .08], [CY, '#7a3a2c', 0, 1.2, 0, 0, 0, Math.PI / 2, .08, 2.4, .08]]), 'out'); kl.position.set(-14, 0, 11.6); scene.add(kl);
  { const b = Items.make('w_bench', 'out'); b.position.set(3.9, 0, 11); b.scale.setScalar(1.25); b.rotation.y = Math.PI; scene.add(b); } col(3.1, 0, 10.75, 4.7, .5, 11.3); { const b = Items.make('w_bin', 'out'); b.position.set(2.2, 0, 7.3); b.scale.setScalar(1.25); scene.add(b); } col(1.85, 0, 6.8, 2.6, 1.2, 7.8); { const b = Items.make('w_binr', 'out'); b.position.set(5.5, 0, 11.1); b.scale.setScalar(.95); scene.add(b); } for (const [x, z, k] of [[-4, 7, 1], [-6.4, 7.1, 1.2], [-9, 7, .9], [5, 7.1, 1.1], [7.6, 7, 1.3], [10.4, 7.1, 1], [-13, 7, 1.2], [-17, 7.1, 1], [24, 9.4, 1.3], [-24, 11.4, 1.2]]) { const b = Nature.tree('shrub', x > 0 ? 1 : 0); b.position.set(x, 0, z); b.rotation.y = x * 2; b.scale.setScalar(k * 1.15); scene.add(b); }
  /* večerka */
  box('panel', 14, 0, 33, 28, 3.6, 41, { solid: true, wall: true, c: '#d9d0b8' }); box('plain', 13.8, 3.1, 32.4, 28.2, 3.7, 33, { c: '#8f2f28' }); box('plain', 19.3, 0, 32.96, 20.5, 2.3, 33, { c: '#0f1214' });
  const st = canvasTex(256, 32, (g, w, h) => { fill(g, w, h, '#8f2f28'); g.fillStyle = '#f6e7b8'; g.font = 'bold 24px sans-serif'; g.textAlign = 'center'; g.fillText('VEČERKA U TUANA', 128, 25); });
  const sg = new T3.Mesh(new T3.PlaneGeometry(6, .55), patch(new T3.MeshLambertMaterial({ map: st }), 'out')); sg.position.set(20, 3.4, 32.38); sg.rotation.y = Math.PI; scene.add(sg);
  box('plain', 21.5, 0, 32.2, 24.5, .55, 32.9, { c: '#5b7a45' }); box('plain', 18.9, .75, 32.1, 20.9, .8, 32.6, { c: '#b9a77f' }); box('wood', 18.95, 0, 32.15, 20.85, .75, 32.55); col(18.9, 0, 32.1, 20.9, 1, 32.6); spot('shop', 'Večerka', 18.7, 0, 32, 21.1, 2.4, 33, 2.8);
  /* okolní paneláky s okny */
  const quads = []; W.bloky = [[14, 33, 28, 41, 3.6]]; const block = (x0, z0, x1, z1, fl, tone, sector, front) => { const c = tone, hh = fl * H; W.bloky.push([x0, z0, x1, z1, hh]); col(x0, 0, z0, x1, hh, z1, true); box('panel', x0, 0, z0, x1, hh, z1, { c }); box('concrete', x0 - .1, hh, z0 - .1, x1 + .1, hh + .5, z1 + .1); for (let k = Math.ceil(x0 / 12) * 12; k < x1 - 3; k += 12) box('concrete', k, hh + .5, z0 + 2, k + 3, hh + 2.6, z0 + 5);
    for (let f = 0; f < fl; f++) for (let x = x0 + 1.5; x < x1 - 1; x += 3) for (const s of front) quads.push({ x, y: f * H + 1.55, z: s < 0 ? z0 - .03 : z1 + .03, r: s < 0 ? Math.PI : 0, sector, lit: R() < .62, cand: R(), h: R() }); };
  block(-62, 50, -20, 61, 8, '#d9b98f', .5, [-1]); block(-10, 52, 40, 63, 10, '#a9bdb4', 1.3, [-1]); block(52, 38, 84, 49, 12, '#cfa58c', 2.1, [-1]); block(-30, 92, 34, 103, 12, '#b5b5ae', 2.8, [-1]); block(-100, 80, -52, 91, 12, '#c2b48f', 3.3, [-1]); block(58, 96, 120, 107, 12, '#aab4bd', 3.8, [-1]); block(-40, -46, 24, -35, 8, '#d2c3a0', .9, [1]); block(-120, 34, -80, 45, 8, '#b7a9a0', 1.8, [-1]);
  /* okna našeho domu */
  for (let i = 0; i < 8; i++) for (let x = -22.5; x < -12; x += 3) for (const s of [1, -1]) quads.push({ x, y: i * H + 1.55, z: s > 0 ? 6.19 : -6.23, r: s > 0 ? 0 : Math.PI, sector: 0, lit: R() < .7, cand: R(), h: R(), own: true });
  for (const w of Dum.oknaDomu()) quads.push(Object.assign(w, { sector: 0, lit: R() < .7, cand: R(), h: R(), own: true }));
  const wm = new T3.MeshBasicMaterial({ map: canvasTex(32, 32, g => { fill(g, 32, 32, '#fff'); g.fillStyle = '#cfcabd'; g.fillRect(0, 0, 32, 2); g.fillRect(0, 30, 32, 2); g.fillRect(0, 0, 2, 32); g.fillRect(30, 0, 2, 32); g.fillRect(15, 0, 2, 32); g.fillStyle = 'rgba(160,120,90,.35)'; g.fillRect(3, 2, 5, 28); g.fillRect(24, 2, 5, 28); }) });
  const im = new T3.InstancedMesh(new T3.PlaneGeometry(1.7, 1.35), wm, quads.length), M = new T3.Matrix4(), q = new T3.Quaternion(), up = new T3.Vector3(0, 1, 0), one = new T3.Vector3(1, 1, 1);
  quads.forEach((w, i) => { M.compose(new T3.Vector3(w.x, w.y, w.z), q.setFromAxisAngle(up, w.r), w.w ? one.set(w.w / 1.7, w.h2 / 1.35, 1) : one.set(1, 1, 1)); im.setMatrixAt(i, M); w.tone = lin(pick(['#ffd79a', '#ffc97e', '#fff0cf', '#e9f0ff', '#ffb96a'])); im.setColorAt(i, w.tone); }); scene.add(im); im.userData.ven = true; W.windows = { im, quads };

  /* cisterna */
  const tk = W.kit.tankerBody(); tk.position.set(-15, 0, 19.2); tk.rotation.y = Math.PI / 2; tk.visible = false; scene.add(tk); W.tanker = { m: tk, c: col(-18.4, 0, 18, -11.4, 3, 20.4) }; W.tanker.c.on = false; spot('tanker', 'Cisterna', -19, 0, 17.7, -11, 2.6, 20.6, 2.6);
  /* stan hasičů */
  const tn = W.kit.tentBody(); tn.position.set(-6.5, 0, 9); tn.visible = false; scene.add(tn);
  const tl = glow('#fff3cf', new T3.SphereGeometry(.09, 8, 6), 0, 1.95, 0); tn.add(tl); W.tent = { m: tn, c: col(-7.5, 0, 9.2, -5.5, 1, 9.95) }; W.tent.c.on = false; spot('contact', 'Kontaktní místo hasičů', -7.6, 0, 8.6, -5.4, 2, 10.1, 2.7);

  /* postavy */
  const F2 = W.figs; const doorNpc = (id, o) => { const p = person(o, 'stairs'); p.position.set(-3.55, F2[id].y, -.05); p.rotation.y = Math.PI / 2; p.visible = false; scene.add(p); F2[id].p = p; };
  doorNpc('vlasta', { who: 'vlasta' });
  doorNpc('martin', { who: 'martin' });
  doorNpc('kucera', { who: 'kucera' });
  const tu = person({ who: 'tuan' }, 'out'); tu.position.set(19.9, 0, 32.85); tu.rotation.y = Math.PI; scene.add(tu); W.tuan = tu;
  const hz = person({ who: 'fire2' }, 'out'); hz.position.set(-6.5, 0, 8.7); hz.visible = false; scene.add(hz); W.fire = hz;
  W.queue = Array.from({ length: 14 }, (_, i) => { const p = randomPerson('out'); p.position.set(18 - i * .95, 0, 31.5 + (R() - .5) * .3); p.rotation.y = Math.PI / 2 + (R() - .5) * .5; p.visible = false; scene.add(p); return p; });
  W.tankq = Array.from({ length: 12 }, (_, i) => { const p = randomPerson('out'); p.position.set(-10.6 + i * .9, 0, 20.9 + (R() - .5) * .3); p.rotation.y = -Math.PI / 2 + (R() - .5) * .5; p.visible = false; scene.add(p); return p; });
  W.walkers = Array.from({ length: 7 }, (_, i) => { const p = randomPerson('out'); p.lane = [8.2, 9.6, 23.2, 31, 23.6, 7.6, 31.8][i]; p.dir = i % 2 ? 1 : -1; p.position.set(R() * 60 - 30, 0, p.lane); p.sp = 1 + R() * .5; scene.add(p); const l = glow('#fff2c8', new T3.SphereGeometry(.05, 6, 5), .33, .85, .2); p.add(l); p.lamp = l; return p; });
  W.stairWalker = new T3.Object3D(); W.stairWalker.visible = false;
  W.cars = Array.from({ length: 4 }, (_, i) => { const c = Cars.fleet(i * 3 + 1, true); c.dir = i % 2 ? 1 : -1; c.position.set(-60 + i * 37, 0, c.dir > 0 ? 28.5 : 25.7); c.rotation.y = -c.dir * Math.PI / 2; Cars.lights(c); scene.add(c); return c; });

  Extras.build(); Things.build(); Life.build(kit); chunk = 'm'; Mapa.build(kit); Pumpa.build(kit); Mama3D.build(kit); Rodina3D.build(kit); Dum.start(); Sousede3D.init(kit); Mesic3D.init(kit); Bozena3D.init(kit);
  /* odeslat dávky */
  for (const k in batches) { const b = batches[k], g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new T3.Float32BufferAttribute(b.c, 3)); const m = new T3.Mesh(g, mat(b.m, b.set)); m.castShadow = b.set !== 'out' || k.endsWith('|b') || k.endsWith('|x'); m.receiveShadow = true; scene.add(m); }
};
/* poloha na schodišti: h v patrech (0..7) */
W.stairPos = function (h) { const i = Math.min(6, Math.floor(h)), f = h - i, y = i * H; if (f < .1) return [.7 * f * 10, y, -1.3, Math.PI]; if (f < .45) { const t = (f - .1) / .35; return [.7, y + 1.4 * t, -1.6 - 3 * t, Math.PI]; } if (f < .55) { const t = (f - .45) * 10; return [.7 - 1.4 * t, y + 1.4, -5.1, -Math.PI / 2]; } if (f < .9) { const t = (f - .55) / .35; return [-.7, y + 1.4 + 1.4 * t, -4.6 + 3 * t, 0]; } return [-.7 + .7 * (f - .9) * 10, y + H, -1.3, Math.PI / 2]; };
window.World = W;
})();
