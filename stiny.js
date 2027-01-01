/* Stíny.
   Co stojí na místě, má stín uložený v mapě, která je pevně přibitá ke světu: při chůzi, jízdě ani otáčení hlavy se nepohne a nemusí se znovu kreslit.
   Co se hýbe (lidé, auta, dveře), se do mapy dokresluje každý snímek, takže stín nikdy nezaostává.
   Nové mapy se připravují po kouskách na pozadí a dopředu ve směru pohybu. Okraj stínu je hladký a bez zrna.
   Slunce má tři mapy (zblízka, střed, dálka). Čtvrtá se dívá svrchu a dělá měkké šero pod auty, stromy a balkony, i když slunce nesvítí. */
(function () {
'use strict';
const T3 = THREE, X = { q: 3, mode: 0, stat: {}, inside: false, lampy: null }, I4 = [0, 1, 2, 3];
const MAT = I4.map(() => new T3.Matrix4()), W4 = I4.map(() => new T3.Vector4(1, 1, 1, 0)), C4 = I4.map(() => new T3.Vector4(.5, .5, 1e4, 0));
const U = X.U = { uSM: { value: MAT }, uSW: { value: W4 }, uSC: { value: C4 }, uSD: { value: null }, uSN: { value: null }, uSF: { value: null }, uSK: { value: new T3.Vector4(1, 2048, 1 / 6144, 0) } };
/* jak se mapy čtou, je ve svit.js */
/* ---------- obrázky s hloubkou ---------- */
const V = new T3.Vector3(), M4 = new T3.Matrix4(), PJ = new T3.Matrix4(), S01 = new T3.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), sc = new T3.Vector4(), none = () => {};
let R, sun, sh, sm, orig, clear0, frame = 0, dir = 1, serial = 0, LIVE, STAT, BACK, TL, TS, NAR, FAR, LA, np = 0; const L0 = new T3.Vector3(0, 1, 0);
/* jen hloubka, bez barvy. cmp = čte se porovnáním, karta vyhlazuje sama */
function depthRT(w, h, cmp, fine) {
  const gl = R.getContext(), st = R.state, rt = new T3.WebGLRenderTarget(w, h, { depthBuffer: true }), t = new T3.DepthTexture(w, h, fine ? T3.UnsignedIntType : T3.UnsignedShortType); t.magFilter = t.minFilter = T3.NearestFilter; t.needsUpdate = true; R.initTexture(t); const x = R.properties.get(t).__webglTexture, fb = gl.createFramebuffer();
  st.activeTexture(gl.TEXTURE0); st.bindTexture(gl.TEXTURE_2D, x); if (cmp) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); }
  st.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, x, 0); R.properties.get(rt).__webglFramebuffer = fb; rt.texture = rt.dt = t; rt.fb = fb; R.setRenderTarget(rt); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); st.buffers.depth.setMask(true); st.setScissorTest(false); clear0.call(R, false, true, false); return rt;
}
const drop = rt => { if (!rt) return; R.getContext().deleteFramebuffer(rt.fb); rt.dt.dispose(); };
/* zkopíruje obdélník hloubky z jednoho obrázku do druhého */
function blit(a, b, x0, y0, x1, y1, dx) { const gl = R.getContext(), st = R.state; st.bindFramebuffer(gl.READ_FRAMEBUFFER, a.fb); st.bindFramebuffer(gl.DRAW_FRAMEBUFFER, b.fb); st.setScissorTest(false); gl.blitFramebuffer(x0, y0, x1, y1, x0 + dx, y0, x1 + dx, y1, gl.DEPTH_BUFFER_BIT, gl.NEAREST); st.bindFramebuffer(gl.READ_FRAMEBUFFER, null); }
const TOP = 512;
function targets(Q) {
  const r0 = R.getRenderTarget(); [LIVE, STAT, BACK].forEach(drop); LIVE = depthRT(Q * 3, Q, true); STAT = depthRT(Q * 3, Q); BACK = depthRT(Q, Q); U.uSD.value = LIVE.dt; U.uSK.value.y = Q; U.uSK.value.z = 1 / (Q * 3);
  if (!TL) { TL = depthRT(TOP, TOP); TS = depthRT(TOP, TOP); const o = { type: T3.FloatType, format: T3.RGFormat, minFilter: T3.LinearFilter, magFilter: T3.LinearFilter, generateMipmaps: false, depthBuffer: false }; NAR = new T3.WebGLRenderTarget(TOP, TOP, o); FAR = new T3.WebGLRenderTarget(TOP / 4, TOP / 4, o); U.uSN.value = NAR.texture; U.uSF.value = FAR.texture; }
  R.setRenderTarget(r0); for (const c of CS) { c.ok = false; c.rects.length = 0; } bd = null;
}

/* ---------- co vrhá stín ---------- */
/* Záznam o věci: obálka, poslední poloha, kdy se naposledy hnula a do které mapy je uložená (b). */
const flat = new T3.MeshBasicMaterial(), root = { visible: true, layers: { test: () => false }, children: [] }, hulls = [], LV = [0, 2, 3, 3, 1]; let recs = [], dyn = [], rr = 0, si = 0, scene0 = null;
/* plné domy: cizí byty nemají vnitřek, slunce by jimi jinak prosvítalo škvírou u stropu */
X.hull = (x0, y0, z0, x1, y1, z1) => { const m = new T3.Mesh(new T3.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), flat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = true; m.updateMatrixWorld(true); hulls.push(m); return m; };
/* je věc ve scéně a vidět? Schování pro zrychlení (LOD, malé věci v dálce) se nepočítá, stín by jinak blikal */
const seen = o => { let k = 1; for (let p = o; p; p = p.parent) { if (p === scene0) return k; if (p.lodHid) k = 2; else if (!p.visible && !(p.parent && p.parent.isLOD)) return 0; } return 0; };
function ball(o, g) { if (!g.boundingSphere) g.computeBoundingSphere(); const b = g.boundingSphere; if (!o.isInstancedMesh) return b; const s = new T3.Sphere(), bx = new T3.Box3(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M4); V.copy(b.center).applyMatrix4(M4); bx.expandByPoint(V); } if (bx.isEmpty()) s.radius = -1; else { bx.getBoundingSphere(s); s.radius += b.radius * 1.3; } return s; }
const ver = o => (o.isInstancedMesh ? o.instanceMatrix.version * 4096 + o.count : 0) + (o.geometry.attributes.position ? o.geometry.attributes.position.version : 0) * 1e9;
function place(r) {
  const o = r.o, e = o.matrixWorld.elements; if (r.sk) { r.x = e[12]; r.y = e[13] + .9; r.z = e[14]; r.r = 1.15; return; }
  const p = r.s.center; r.x = e[0] * p.x + e[4] * p.y + e[8] * p.z + e[12]; r.y = e[1] * p.x + e[5] * p.y + e[9] * p.z + e[13]; r.z = e[2] * p.x + e[6] * p.y + e[10] * p.z + e[14]; r.r = r.s.radius < 0 ? -1 : r.s.radius * Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10]));
}
function add(o, ground) {
  if (o.stin) return; const u = o.userData, r = o.stin = { o, sk: !!o.isSkinnedMesh, x: 0, y: 0, z: 0, r: 0, m: new Float32Array(16), mv: -999, v: true, h: false, b: [0, 0, 0, 0], tw: [], mask: ground ? 8 : u.sLv !== undefined ? u.sLv : u.sBy ? 14 : 15, g: o.geometry, w: 0, s: null, still: true };
  r.s = r.sk ? null : ball(o, o.geometry); r.w = ver(o); r.m.set(o.matrixWorld.elements); place(r); recs.push(r); if (r.sk) { r.still = false; dyn.push(r); }
}
/* projde kus scény a zapíše nové věci */
function dig(o) { if (!o.visible && !o.lodHid && !(o.parent && o.parent.isLOD)) return; if (o.isMesh) { if (o.castShadow) add(o); else if (o.userData.zem) add(o, true); } const c = o.children; for (let i = 0; i < c.length; i++) dig(c[i]); }
const inn = { x: 0, z: 0, on: false };
/* hnula se, zmizela nebo změnila tvar? Pak její uložený stín neplatí */
function check(r) {
  const o = r.o, e = o.matrixWorld.elements, m = r.m, s = o === r.hull ? 1 : o.castShadow || r.mask === 8 ? seen(o) : 0, v = s > 0; r.h = s === 2; let ch = false; for (let i = 0; i < 15; i++) if (m[i] !== Math.fround(e[i])) { ch = true; break; }
  if (o.geometry !== r.g) { const l = Lod.levels(o.geometry); if (!l || l[0] !== (Lod.levels(r.g) || [r.g])[0]) { ch = true; if (!r.sk) r.s = ball(o, o.geometry); r.tw = []; } r.g = o.geometry; } const w = r.sk ? 0 : ver(o); if (w !== r.w) { r.w = w; r.s = ball(o, o.geometry); ch = true; }
  if (ch) { m.set(e); place(r); r.mv = frame; } if (v !== r.v) { r.v = v; ch = true; if (v) r.mv = frame; }
  if (ch) for (const c of CS) if (r.b[c.i] === c.ser && c.ok) { r.b[c.i] = 0; c.need = 2; }
  return ch;
}
function survey(scene, all) {
  scene0 = scene; if (hulls.length) { for (const h of hulls) { add(h); h.stin.hull = h; } hulls.length = 0; }
  const ch = scene.children, n = all ? ch.length : Math.max(8, Math.ceil(ch.length / 14)); for (let k = 0; k < n; k++) { if (si >= ch.length) si = 0; dig(ch[si++]); }
  /* co stojí, stačí zkontrolovat jednou za šest snímků; co se hýbe, pokaždé */
  const N = recs.length, s0 = all ? 1 : 6; for (let i = all ? 0 : frame % 6; i < N; i += s0) { const r = recs[i]; if (r.still && check(r) && r.v) { r.still = false; dyn.push(r); } }
  let j = 0; for (const r of dyn) { check(r); if (r.sk || frame - r.mv < 80 && r.v) dyn[j++] = r; else r.still = true; } dyn.length = j;
  if (++rr % 240 === 0) recs = recs.filter(r => { if (r.v || r.hull) return true; let p = r.o; while (p.parent) p = p.parent; if (p === scene0) return true; r.o.stin = undefined; const i = dyn.indexOf(r); if (i >= 0) dyn.splice(i, 1); return false; });
}

/* ---------- dvojník věci pro kreslení do mapy: jen poloha vrcholů, hrubší tvar do dálky ---------- */
const GEO = new WeakMap(), DM = {}, AM = new WeakMap(), PL = {};
function geo(g, uv, skin) { const k = uv ? 'u' : 'p'; let e = GEO.get(g); if (!e) { GEO.set(g, e = {}); g.addEventListener('dispose', () => { for (const q in e) e[q].dispose(); GEO.delete(g); }); } if (e[k]) return e[k]; const q = e[k] = new T3.BufferGeometry(), a = g.attributes; q.setAttribute('position', a.position); if (uv && a.uv) q.setAttribute('uv', a.uv); if (skin) { q.setAttribute('skinIndex', a.skinIndex); q.setAttribute('skinWeight', a.skinWeight); } if (g.index) q.setIndex(g.index); if (uv) q.groups = g.groups; q.drawRange = g.drawRange; q.boundingSphere = g.boundingSphere || new T3.Sphere(); return q; }
function twin(r, k) {
  let t = r.tw[k]; const o = r.o; if (t && t.src === o.material) { if (t.isInstancedMesh) { t.count = o.count; t.instanceMatrix = o.instanceMatrix; } return t; }
  const g0 = o.geometry, l = g0.index && Lod.levels(g0), g = l ? l[Math.min(l.length - 1, r.sk ? k % 4 ? 3 : 2 : Math.max(LV[k], l[0].index.count > 1e5 ? 1 : 0))] : g0, arr = Array.isArray(o.material), m = arr ? o.material.find(x => x.visible !== false) || flat : o.material, al = arr ? (k === 0 || k === 4) && o.material.some(x => x.alphaTest > 0) : m.alphaTest > 0 && !!(m.map || m.alphaMap), kind = (r.sk ? 1 : 0) + (o.isInstancedMesh ? 2 : 0), side = r.mask === 8 ? T3.DoubleSide : m.shadowSide === null || m.shadowSide === undefined ? m.side : -1;
  const q = geo(g, al, r.sk), mt = al ? o.material : PL[side === -1 ? 's' + m.shadowSide : side] || (PL[side === -1 ? 's' + m.shadowSide : side] = new T3.MeshBasicMaterial({ side: side === -1 ? m.side : side, shadowSide: side === -1 ? m.shadowSide : null }));
  t = r.sk ? new T3.SkinnedMesh(q, mt) : o.isInstancedMesh ? new T3.InstancedMesh(q, mt, 0) : new T3.Mesh(q, mt); if (r.sk) { t.skeleton = o.skeleton; t.bindMatrix = o.bindMatrix; t.bindMatrixInverse = o.bindMatrixInverse; t.bindMode = o.bindMode; } if (o.isInstancedMesh) { t.instanceMatrix = o.instanceMatrix; t.count = o.count; }
  t.matrixWorld = o.matrixWorld; t.matrixAutoUpdate = t.matrixWorldAutoUpdate = false; t.castShadow = true; t.frustumCulled = false; t.src = o.material;
  if (!(al && arr)) { let d; if (al) { d = AM.get(m); if (!d) AM.set(m, d = {}); d = d[kind] || (d[kind] = new T3.MeshDepthMaterial({ map: m.map, alphaMap: m.alphaMap, alphaTest: m.alphaTest, colorWrite: false })); } else d = DM[kind + '_' + side] || (DM[kind + '_' + side] = new T3.MeshDepthMaterial({ colorWrite: false })); t.customDepthMaterial = t.customDistanceMaterial = d; }
  if (q.index) t.tri = q.index.count / 3; else t.tri = q.attributes.position.count / 3; return r.tw[k] = t;
}
const vp = new T3.Vector4(0, 0, 1, 1);
/* postavě mimo záběr se kostra dopočítá tady; listí bez načteného obrázku by vrhlo stín jako prkno, proto na něj chvíli počká */
let ceka = 0;
function nachystej(r) {
  const o = r.o; if (r.sk && o.skeleton.frame !== R.info.render.frame) { o.skeleton.update(); o.skeleton.frame = R.info.render.frame; }
  if (window.Dopredu) { const m = o.material; if (Array.isArray(m)) { for (const a of m) if (a.alphaTest > 0 && a.map && a.map.version > 0 && !Dopredu.mam(a.map)) { ceka = frame; return false; } } else if (m.alphaTest > 0 && m.map && m.map.version > 0 && !Dopredu.mam(m.map)) { ceka = frame; return false; } }
  return true;
}
/* nakreslí seznam věcí pohledem f do obrázku rt */
const KAM = []; let nk = 0;
function paint(f, rt, q, at, list, k, clear) {
  const L = root.children; L.length = 0; let tri = 0; for (const r of list) { const t = twin(r, k); if (!nachystej(r)) continue; L.push(t); tri += t.tri * (t.isInstancedMesh ? t.count : 1); } X.stat.draws += L.length; X.stat.tri += tri; if (!L.length && !clear) return;
  /* rozměry pohledu se do karty posílají, jen když se změní kamera; dvě kamery se proto střídají, jinak by se mapa kreslila rozměry té předchozí */
  if (!KAM[0]) KAM[0] = sh.camera, KAM[1] = sh.camera.clone(); const c = sh.camera = KAM[nk ^= 1]; c.projectionMatrix.copy(f.P); c.projectionMatrixInverse.copy(f.P).invert(); c.matrixWorldInverse.copy(f.VI); c.matrixWorld.copy(f.VI).invert(); c.near = 0; c.far = f.dn + f.up; sh.map = rt; sh.mapSize.set(q, q); vp.set(at, 0, 1, 1); sh.needsUpdate = true; R.clear = clear ? () => { R.state.buffers.depth.setMask(true); clear0.call(R, false, true, false); } : none; const w0 = R.cekat; R.cekat = R.stinuje = true; orig.call(sm, [sun], root, cam0); R.cekat = w0; R.stinuje = false; R.clear = clear0; L.length = 0;
}

/* ---------- mapy ---------- */
/* H = půl strany mapy v metrech, D = jak daleko od hráče platí, min = nejmenší věc, která se do ní kreslí */
const CS = [{ H: 12, D: 8.5, min: .045, dmin: .06, up: 130, dn: 90 }, { H: 46, D: 34, min: .15, dmin: .2, up: 150, dn: 110 }, { H: 190, D: 152, min: .8, dmin: 1.3, up: 250, dn: 250 }, { H: 44, D: 34, min: .15, dmin: .25, up: 60, dn: 40 }].map((c, i) => Object.assign(c, { i, ok: false, need: 0, ser: 0, f: null, rects: [], loose: [], ld: 0 })); let bd = null, cam0 = null;
const TOPX = new T3.Vector3(1, 0, 0), TOPY = new T3.Vector3(0, 0, -1), TOPZ = new T3.Vector3(0, 1, 0), ax = new T3.Vector3(), ay = new T3.Vector3(), az = new T3.Vector3(), P0 = new T3.Vector3(), vel = new T3.Vector3(), cen = new T3.Vector3();
const size = i => i === 3 ? TOP : BACK.width;
/* pohled mapy: střed se posouvá jen po celých bodech, proto stíny při posunu mapy nezmění ani obrys */
function view(i, p) {
  const c = CS[i], H = X.inside && i === 0 ? 8 : c.H, tx = H * 2 / size(i), s = tx * 4; if (i === 3) { ax.copy(TOPX); ay.copy(TOPY); az.copy(TOPZ); } else { az.copy(L0); ax.set(0, 1, 0).cross(az).normalize(); ay.crossVectors(az, ax); }
  const a = Math.round(p.dot(ax) / s) * s, b = Math.round(p.dot(ay) / s) * s, d = Math.round(p.dot(az) / 4) * 4, f = { i, H, tx, a, b, d, up: c.up, dn: c.dn, ax: ax.clone(), ay: ay.clone(), az: az.clone(), dir: i === 3 ? 0 : dir, P: new T3.Matrix4(), VI: new T3.Matrix4(), M: new T3.Matrix4() };
  f.P.makeOrthographic(-H, H, H, -H, 0, c.up + c.dn); M4.makeBasis(ax, ay, az); M4.setPosition(V.set(0, 0, 0).addScaledVector(ax, a).addScaledVector(ay, b).addScaledVector(az, d + c.up)); f.VI.copy(M4).invert(); f.M.multiplyMatrices(S01, PJ.multiplyMatrices(f.P, f.VI)); return f;
}
const hit = (f, r, H, ca, cb) => { const x = r.x * f.ax.x + r.y * f.ax.y + r.z * f.ax.z - ca, y = r.x * f.ay.x + r.y * f.ay.y + r.z * f.ay.z - cb, z = f.d - (r.x * f.az.x + r.y * f.az.y + r.z * f.az.z); return Math.abs(x) < H + r.r && Math.abs(y) < H + r.r && z > -f.up - r.r && z < f.dn + r.r; };
const vaha = (r, k) => { const g = twin(r, k).geometry, a = g.attributes.position, q = R.attributes; return (q.get(a) ? 0 : a.array.byteLength) + (!g.index || q.get(g.index) ? 0 : g.index.array.byteLength); };
function begin(i) { const c = CS[i], f = view(i, cen.copy(P0).addScaledVector(vel, c.lead)), L = []; for (const r of recs) if (r.v && r.still && r.mask >> i & 1 && r.r > (r.mask === 8 ? 0 : c.min) && hit(f, r, f.H, f.a, f.b)) L.push(r); bd = { i, f, L, k: 0, at: frame }; c.need = 0; }
function work(n) {
  while (bd && n > 0) { const { i, f, L } = bd, c = CS[i]; let m = Math.min(n, L.length - bd.k); if (!X.jump && !X.all) { /* tvary, které ještě nejsou v kartě, se nahrávají po troškách */ let b = 0, j = 0; while (j < m && b < 2e6) b += vaha(L[bd.k + j++], i); if (b >= 2e6) { m = j; n = 0; } } paint(f, BACK, size(i), 0, L.slice(bd.k, bd.k + m), i, bd.k === 0); bd.k += m; n -= m + 1; if (bd.k < L.length) continue;
    /* hotovo: mapa se vymění najednou, na obrazovce to není poznat */
    const Q = size(i), a = i === 3 ? TS : STAT, b = i === 3 ? TL : LIVE, dx = i === 3 ? 0 : i * Q; blit(BACK, a, 0, 0, Q, Q, dx); blit(BACK, b, 0, 0, Q, Q, dx); c.ser = ++serial; c.need = 0; for (const r of L) if (r.v && r.mv < bd.at) r.b[i] = c.ser; else c.need = 2; c.f = f; c.ok = true; c.rects.length = 0; c.fresh = true; c.loose = []; c.ld = 0; MAT[i].copy(f.M); W4[i].set(f.tx, 1 / (f.up + f.dn), 1 / (2 * f.H), f.d); bd = null; X.stat.built = (X.stat.built || 0) + 1; }
}
/* kde v mapě je hráč a kam až od něj platí */
function reach(c, p) { const f = c.f, x = Math.abs(p.dot(f.ax) - f.a), y = Math.abs(p.dot(f.ay) - f.b); return f.H - f.tx * 5 - Math.max(x, y); }
function keep(i) {
  const c = CS[i], D = i === 0 && X.inside ? 5.6 : i === 0 ? c.D - Math.min(3.5, vel.length() * .25) : c.D; c.lead = Math.min(.9, (c.H - D) * .75 / Math.max(.01, vel.length())); if (!c.ok || i < 3 && c.f.dir !== dir) { c.need = 3; return; }
  const now = reach(c, P0); if (!bd || bd.i !== i) { if (now < D || i === 0 && c.f.H !== (X.inside ? 8 : c.H)) c.need = Math.max(c.need, 2); else if (reach(c, cen.copy(P0).addScaledVector(vel, i ? .3 : .13)) < D) c.need = Math.max(c.need, 1); }
  c.h = Math.max(.5, Math.min(D, now)); const f = c.f; C4[i].set((P0.dot(f.ax) - f.a) / (2 * f.H) + .5, (P0.dot(f.ay) - f.b) / (2 * f.H) + .5, 2 * f.H / c.h, 0);
}
/* pohyblivé věci: vrátí se uložený podklad pod jejich posledním stínem a stín se nakreslí znovu */
function live(i) {
  const c = CS[i], f = c.f, Q = size(i), a = i === 3 ? TS : STAT, b = i === 3 ? TL : LIVE, off = i === 3 ? 0 : i * Q, L = [], ca = P0.dot(f.ax), cb = P0.dot(f.ay), out = i === 2 && frame % 2;
  if (out && !c.fresh) return; const want = r => r.v && !r.h && r.mask >> i & 1 && r.r > c.dmin && r.b[i] !== c.ser && hit(f, r, c.h, ca, cb); for (const r of dyn) if (want(r)) L.push(r);
  if (frame % 6 === i || c.fresh) { c.loose = recs.filter(r => r.still && r.mask !== 8 && want(r)); /* strom za rohem sám vidět není, jeho stín ano: počká se na příští přestavbu mapy */ const za = recs.some(r => r.h && r.v && r.still && r.r > 1.5 && r.mask !== 8 && r.mask >> i & 1 && r.b[i] !== c.ser && hit(f, r, c.h, ca, cb)); if (c.loose.length || za) { if (!c.ld) c.ld = frame; else if (frame - c.ld > (za ? 40 : 150) || c.loose.length > 40) c.need = Math.max(c.need, 1); } else c.ld = 0; } for (const r of c.loose) if (r.still && want(r)) L.push(r);
  c.fresh = false; if (!L.length && !c.rects.length) return false; for (const q of c.rects) blit(a, b, q[0] + off, q[1], q[2] + off, q[3], 0);
  const N = c.rects; N.length = 0; for (const r of L) { const x = (r.x * f.ax.x + r.y * f.ax.y + r.z * f.ax.z - f.a + f.H) / f.tx, y = (r.x * f.ay.x + r.y * f.ay.y + r.z * f.ay.z - f.b + f.H) / f.tx, w = r.r / f.tx + 3; let q = [Math.max(0, Math.floor(x - w)), Math.max(0, Math.floor(y - w)), Math.min(Q, Math.ceil(x + w)), Math.min(Q, Math.ceil(y + w))]; if (q[2] <= q[0] || q[3] <= q[1]) continue;
    for (let k = 0; k < N.length; k++) { const e = N[k]; if (e[0] < q[2] && q[0] < e[2] && e[1] < q[3] && q[1] < e[3]) { q = [Math.min(e[0], q[0]), Math.min(e[1], q[1]), Math.max(e[2], q[2]), Math.max(e[3], q[3])]; N.splice(k, 1); k = -1; } } N.push(q); }
  paint(f, b, Q, i === 3 ? 0 : i, L, i, false); X.stat['s' + i] = L.length; return true;
}
/* z mapy shora se udělají dvě rozmazané: výšky v okolí půl metru a dvou metrů */
let QS, QC, QN, QF; function blur() {
  if (!QS) { QS = new T3.Scene(); QC = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1); const vs = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', o = { vertexShader: vs, depthTest: false, depthWrite: false, toneMapped: false }, G = new T3.PlaneGeometry(2, 2), mk = (fr, u) => { const m = new T3.Mesh(G, new T3.ShaderMaterial(Object.assign({ fragmentShader: fr, uniforms: u }, o))); m.frustumCulled = false; QS.add(m); return m; };
    QN = mk('uniform highp sampler2D t;uniform vec2 k;void main(){vec2 m=vec2(0.);float w=0.;ivec2 p=ivec2(gl_FragCoord.xy);for(int y=-2;y<3;y++)for(int x=-2;x<3;x++){float h=k.x-texelFetch(t,clamp(p+ivec2(x,y),ivec2(0),ivec2(' + (TOP - 1) + ')),0).x*k.y,g=exp(-float(x*x+y*y)*.3);h=min(h,14.);m+=vec2(h,h*h)*g;w+=g;}gl_FragColor=vec4(m/w,0.,1.);}', { t: { value: TL.dt }, k: { value: new T3.Vector2(CS[3].up, CS[3].up + CS[3].dn) } });
    QF = mk('varying vec2 vUv;uniform highp sampler2D t;void main(){vec2 m=vec2(0.);float w=0.;for(int y=-2;y<3;y++)for(int x=-2;x<3;x++){float g=exp(-float(x*x+y*y)*.24);m+=texture2D(t,vUv+vec2(x,y)*' + (4 / TOP).toFixed(8) + ').xy*g;w+=g;}gl_FragColor=vec4(m/w,0.,1.);}', { t: { value: NAR.texture } }); }
  const w0 = R.cekat; R.cekat = true; QN.visible = true; QF.visible = false; R.setRenderTarget(NAR); R.render(QS, QC); QN.visible = false; QF.visible = true; R.setRenderTarget(FAR); R.render(QS, QC); R.cekat = w0;
}

/* ---------- lampy ---------- */
/* Všechny lampy mají stíny v jednom obrázku: dvě lampy po šesti stranách (512 bodů), dole svítilna a světlomety (1024 bodů) */
const LW = 2048, LH = 3072;
function lampRT(l) {
  const s = l.shadow; if (s.map) return LA; s.map = LA; s.autoUpdate = false; if (l.isPointLight) { l.stin = np < 2 ? np++ : -1; for (const v of s._viewports) v.y += Math.max(0, l.stin) * 2; } else { const v = new T3.Vector4(l === X.beam ? 1 : 0, 2, 1, 1); l.stin = 2; s.getViewport = () => v; } return LA;
}
/* smaže místo jedné lampy, nebo jen jednu její stranu */
function smaz(l, v) { const s = l.shadow, Q = s.mapSize.x, p = l.isPointLight; if (v) sc.set(v.x * Q, v.y * Q, Q, Q); else if (p) sc.set(0, Math.max(0, l.stin) * 2 * Q, Q * 4, Q * 2); else sc.set(l === X.beam ? Q : 0, 2048, Q, Q); R.state.setScissorTest(true); R.state.scissor(sc); R.state.buffers.depth.setMask(true); clear0.call(R, false, true, false); R.state.setScissorTest(false); }
function drawLamp(l, face) {
  const s = l.shadow, p = V.setFromMatrixPosition(l.matrixWorld).clone(), D = Math.min(l.distance || 60, l.isPointLight ? 9 : l === X.beam ? 46 : 26), ex = l.isSpotLight ? new T3.Vector3().setFromMatrixPosition(l.target.matrixWorld).sub(p).normalize() : null, cs = ex ? Math.cos(Math.min(1.45, l.angle)) : 0, k = l === X.beam ? 1 : 4, L = root.children; L.length = 0;
  for (const r of recs) { if (!r.v || r.h || r.r < .03 || !(r.mask >> (k === 1 ? 1 : 0) & 1)) continue; const x = r.x - p.x, y = r.y - p.y, z = r.z - p.z, d = Math.sqrt(x * x + y * y + z * z); if (d - r.r > D || r.r / Math.max(1, d - r.r) < .008) continue; if (ex && d >= r.r) { const a = (x * ex.x + y * ex.y + z * ex.z) / d, w = Math.asin(Math.min(1, r.r / d)); if (a <= Math.cos(Math.min(3.1, Math.acos(cs) + w))) continue; } const t = twin(r, k); if (nachystej(r)) L.push(t); }
  X.stat[l.isPointLight ? 'lampa' : 'kužel'] = L.length; X.stat.draws += L.length; lampRT(l); if (l.stin < 0) { L.length = 0; return; } s.needsUpdate = true; R.state.buffers.depth.setMask(true);
  const w0 = R.cekat; R.cekat = R.stinuje = true; /* svíčka se kreslí po jedné straně za snímek, zbytek mapy zůstává */
  if (l.isPointLight && face >= 0) { const v = s._viewports[face], um = s.updateMatrices; s.getViewportCount = () => 1; s.getViewport = () => v; s.updateMatrices = () => um.call(s, l, face); R.clear = () => smaz(l, v); orig.call(sm, [l], root, cam0); R.clear = clear0; delete s.getViewportCount; delete s.getViewport; delete s.updateMatrices; }
  else { R.clear = () => smaz(l); orig.call(sm, [l], root, cam0); R.clear = clear0; } R.cekat = w0; R.stinuje = false; L.length = 0;
}
const wipe = l => { lampRT(l); l.drawn = 0; l.key = ''; };
function lamps(L) {
  for (const l of L) { const s = l.shadow;
    if (l.isPointLight) { if (!(l.intensity > .02 && l.distance > 1.5 && V.setFromMatrixPosition(l.matrixWorld).distanceTo(P0) < 15)) { wipe(l); continue; } const k = l.position.toArray().map(v => v.toFixed(2)).join() + l.distance + s.camera.near; if (l.key !== k) { l.key = k; s.camera.far = l.distance; s.camera.updateProjectionMatrix(); drawLamp(l, -1); l.next = 0; } else if (X.q > 2 || frame % 3 === 0) { l.next = ((l.next || 0) + 1) % 6; drawLamp(l, l.next); } l.drawn = 1; }
    /* světlomety mají stíny jen za tmy, ve dne by nebyly vidět */ else if (l === X.beam ? l.intensity > 2.2 : l.intensity > .01) { if (l !== X.beam || X.all || X.q > 2 || frame % 2 === 0) drawLamp(l, -1); l.drawn = 1; } else wipe(l); }
}

/* ---------- zapojení ---------- */
X.set = q => { X.q = q; U.uSK.value.x = q > 1 ? 1 : 0; U.uSK.value.w = X.mode; const Q = q > 2 ? 2048 : 1024; if (sh && BACK.width !== Q) targets(Q); };
/* 0 = všechny stíny, 1 = jen měkké šero pod věcmi a v koutech, 2 = nic. Materiály se nepřekládají znovu, přepne se jen číslo. */
X.shade = m => { X.mode = m; U.uSK.value.w = m; for (const c of CS) c.ok = false; };
/* nový směr slunce: mapy se připraví znovu; hotovo hlásí ready */
X.dir = (x, y, z) => { L0.set(x, y, z).normalize(); dir++; };
X.ready = () => X.mode > 0 || CS[0].ok && CS[1].ok && CS[2].ok && CS[0].f.dir === dir && CS[1].f.dir === dir && CS[2].f.dir === dir;
/* pohled se skokem přenesl jinam: všechno se nakreslí hned */
X.now = () => { X.jump = true; };
X.init = (renderer, light) => {
  R = renderer; sun = light; sh = sun.shadow; clear0 = R.clear; sh.getViewportCount = () => 1; sh.getViewport = () => vp; sh.updateMatrices = () => {}; sh.getFrustum = () => sh._frustum; sh.autoUpdate = false; targets(X.q > 2 ? 2048 : 1024); { const r0 = R.getRenderTarget(); LA = depthRT(LW, LH, true, true); X.lampy = LA.dt; R.setRenderTarget(r0); }
  sm = R.shadowMap; orig = sm.render; let t0 = 0, tried = false; sm.render = function (lights, scene, cam) {
    if (!lights.length || sm.autoUpdate === false && !sm.needsUpdate) return; Mereni.zac(Mereni.C.stiny); const rt = R.getRenderTarget(), now = performance.now(), dt = Math.min(.1, Math.max(.004, (now - t0) / 1000)); t0 = now; frame++; X.stat.draws = X.stat.tri = 0; cam0 = cam; X.inside = Lod.inside;
    /* rychlost pohledu v metrech za vteřinu; skok = přenesení */
    const st = cen.copy(cam.position).sub(P0), far = st.length() > 6; P0.copy(cam.position); if (far) { vel.set(0, 0, 0); X.jump = true; } else { st.multiplyScalar(1 / dt).clampLength(0, 45); vel.lerp(st, Math.min(1, dt * 5)); }
    if (!tried) { tried = true; rehearse(); }
    if (ceka && frame - ceka > 20) { ceka = 0; for (const c of CS) c.need = Math.max(c.need, 1); }
    if (X.mode < 2) {
      if (window.Gfx && Gfx.force || X.all || !scene0) X.jump = true; survey(scene, X.jump); const on = X.mode ? [3] : Gfx.sunOn ? [0, 1, 3, 2] : [3]; for (const i of on) keep(i); if (X.jump) { bd = null; for (const i of on) { begin(i); work(1e9); keep(i); } X.jump = false; }
      if (!bd) { let b = -1, n = 0; for (const i of on) if (CS[i].need > n) { n = CS[i].need; b = i; } if (b >= 0) begin(b); } if (bd) work(X.all ? 1e9 : bd.i < 3 && !X.ready() ? 90 : CS[bd.i].need > 1 || vel.length() > 5 ? 70 : 36);
      for (const i of on) if (CS[i].ok && (i === 3 || CS[i].f.dir === dir)) { const fr = CS[i].fresh, ch = live(i); if (i === 3 && (ch || fr)) blur(); }
    }
    if (!X.mode) lamps(lights.filter(l => l !== sun)); else for (const l of lights) if (l !== sun) lampRT(l); X.stat.recs = recs.length; X.stat.dyn = dyn.length; R.setRenderTarget(rt); Mereni.kon();
  };
};
/* každý druh kreslení do map se jednou vyzkouší při prvním snímku, ještě za načítací obrazovkou, aby se program nepřekládal až za jízdy */
function rehearse() {
  const g = new T3.BoxGeometry(.1, .1, .1), n = g.attributes.position.count, tx = new T3.DataTexture(new Uint8Array(4).fill(255), 1, 1), L = [], bone = new T3.Bone(); tx.needsUpdate = true; g.setAttribute('skinIndex', new T3.BufferAttribute(new Uint16Array(n * 4), 4)); g.setAttribute('skinWeight', new T3.BufferAttribute(new Float32Array(n * 4).map((v, i) => i % 4 ? 0 : 1), 4));
  const add = (k, m) => { const o = k === 1 ? new T3.SkinnedMesh(g, m) : k === 2 ? new T3.InstancedMesh(g, m, 1) : new T3.Mesh(g, m); if (k === 1) o.bind(new T3.Skeleton([bone])); L.push({ o, tw: [], sk: k === 1, mask: 1 }); };
  for (const k of [0, 1, 2]) for (const side of [T3.FrontSide, T3.BackSide, T3.DoubleSide]) { add(k, new T3.MeshBasicMaterial({ side })); if (side !== T3.BackSide) { add(k, new T3.MeshBasicMaterial({ side, map: tx, alphaTest: .5 })); add(k, [new T3.MeshBasicMaterial({ side, map: tx, alphaTest: .5 })]); } }
  paint({ P: new T3.Matrix4(), VI: new T3.Matrix4(), dn: 1, up: 1 }, BACK, 16, 0, L, 0, false); for (const r of L) for (const m of Array.isArray(r.o.material) ? r.o.material : [r.o.material]) m.dispose();
}
X.dbg = () => ({ CS, recs, dyn, bd, vel, frame, TL, TS, BACK, LIVE }); window.Stiny = X;
})();
