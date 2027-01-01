/* Správce grafické karty. Co hráč vidí nebo za chvíli uvidí, nahrává do karty po troškách, co už dlouho neviděl, z ní zase vyndá.
   Hra na nahrávání nikdy nečeká: obrázek, který ještě není v kartě, zastoupí klidná barva a velký tvar se ukáže o pár snímků později.
   Kudy hráč půjde nebo pojede, se odhadne z rychlosti a ze silnice, takže většina věcí je připravená dřív, než jsou vidět. */
(function () {
'use strict';
const T3 = THREE, X = { on: true, pts: [[0, 0, 0]], here: new T3.Vector3(), soon: new T3.Vector3(), v: 0, ux: 0, uz: 0, hned: false, mez: 420, mezT: 150, max: 2048, stat: { obr: 0, mb: 0, mbT: 0, tvar: 0, ceka: 0, pryc: 0, karta: 0, tvary: 0 } };

/* ---------- obálky tvarů ---------- */
/* Jádro počítá obálku bod po bodu přes objekty, u velkých tvarů to trvá i desítky milisekund. Tady se čte rovnou pole čísel. */
{ const G0 = T3.BufferGeometry.prototype, bx = G0.computeBoundingBox, sp = G0.computeBoundingSphere, MA = [[Int16Array, 32767], [Uint16Array, 65535], [Int8Array, 127], [Uint8Array, 255]];
  const pole = g => { const p = g.attributes.position; if (!p || !p.isBufferAttribute || p.isInterleavedBufferAttribute || p.itemSize !== 3 || !p.count || g.morphAttributes.position && g.morphAttributes.position.length) return null; let k = 1; if (p.normalized) { const m = MA.find(m => p.array instanceof m[0]); if (!m) return null; k = 1 / m[1]; } return [p.array, p.count * 3, k]; };
  G0.computeBoundingBox = function () { const q = pole(this); if (!q) return bx.call(this); const [a, n, k] = q; let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity; for (let i = 0; i < n; i += 3) { const x = a[i], y = a[i + 1], z = a[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; } if (!this.boundingBox) this.boundingBox = new T3.Box3(); this.boundingBox.min.set(x0 * k, y0 * k, z0 * k); this.boundingBox.max.set(x1 * k, y1 * k, z1 * k); };
  G0.computeBoundingSphere = function () { const q = pole(this); if (!q) return sp.call(this); const [a, n, k] = q; if (!this.boundingBox) this.computeBoundingBox(); if (!this.boundingSphere) this.boundingSphere = new T3.Sphere(); const c = this.boundingBox.getCenter(this.boundingSphere.center), cx = c.x / k, cy = c.y / k, cz = c.z / k; let r = 0; for (let i = 0; i < n; i += 3) { const x = a[i] - cx, y = a[i + 1] - cy, z = a[i + 2] - cz, d = x * x + y * y + z * z; if (d > r) r = d; } this.boundingSphere.radius = Math.sqrt(r) * k; };
}

/* ---------- kudy hráč pojede ---------- */
let lx = null, ly = 0, lz = 0, vx = 0, vz = 0, tp = 0, skok = false;
/* body po 12 metrech: auto se drží silnice, chodec jde rovně */
function path(x, z, D) {
  const L = [[x, z, 0]], l = Math.hypot(vx, vz); if (l < .6) return L; let dx = vx / l, dz = vz / l;
  for (let s = 12; s <= D; s += 12) {
    x += dx * 12; z += dz * 12; const r = l > 3.5 ? Mapa.road(x, z) : null;
    if (r && r.d < 10) { const c = dx * r.t[0] + dz * r.t[1]; if (Math.abs(c) > .4) { const k = c < 0 ? -1 : 1, q = r.q.s[r.i]; dx = r.t[0] * k; dz = r.t[1] * k; const a = (x - q[0]) * dx + (z - q[1]) * dz; x = q[0] + dx * a; z = q[1] + dz * a; } }
    L.push([x, z, s]);
  }
  return L;
}
X.update = (P, dt) => {
  if (lx === null || Math.hypot(P.x - lx, P.z - lz) > 8 || Math.abs(P.y - ly) > 2.2) { skok = skok || lx !== null; vx = vz = 0; tp = 0; } else if (dt > 0) { const k = Math.min(1, dt * 4); vx += ((P.x - lx) / dt - vx) * k; vz += ((P.z - lz) / dt - vz) * k; }
  lx = P.x; ly = P.y; lz = P.z; X.v = Math.hypot(vx, vz); X.ux = X.v ? vx / X.v : 0; X.uz = X.v ? vz / X.v : 0; X.here.set(P.x, P.y, P.z); X.soon.set(P.x + vx * .8, P.y, P.z + vz * .8);
  if ((tp -= dt) <= 0) { tp = .25; X.pts = path(P.x, P.z, Math.min(240, 12 + X.v * 8)); }
};
/* vzdálenost místa od předpokládané cesty; co je na ní dál, váží o něco míň */
X.far = (x, z) => { let b = 1e9; for (const p of X.pts) { const d = Math.hypot(x - p[0], z - p[1]) + p[2] * .3; if (d < b) b = d; } return b; };

/* ---------- obrázky ---------- */
const MAPS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'alphaMap', 'emissiveMap', 'aoMap', 'lightMap', 'bumpMap'];
let R = null, PR = null, TX = null, AT = null, SN = 0, FR = [], fly = 0, ready = [], nahr = null, volno = 0, nove = 0, chybi = 0, tvC = 0;
/* při načítání a při focení se nahrává hned; stíny hned překládají, ale na obrázky nečekají */ const hned = () => X.hned || R.cekat === true && !R.stinuje;
const rec = new WeakMap(), SRC = new WeakMap(), KM = new Set(), vk = t => { const p = PR.get(t); return p.__version === t.version && p.__webglTexture !== undefined; };
const adr = im => im.adr || (im.adr = im.getAttribute('src') || ''), jeObr = t => { const im = t.image; if (!im || im.tagName !== 'IMG') return false; if (im.dat === undefined) { if (!adr(im)) return false; im.dat = im.adr.startsWith('data:image/'); } return im.dat; };
/* plátna (cedule, nápisy) se nerozbalují, ale i ona se nahrávají postupně */
const jePl = t => { const im = t.image; return !!im && im.tagName === 'CANVAS' && im.width * im.height > 30000; }, spr = t => jeObr(t) || jePl(t);
/* Každý obrázek má v kartě jen takovou velikost, jaká je z místa hráče poznat: z dálky 256 bodů, zblízka až max.
   r: st = 0 není v kartě, 1 rozbaluje se, 3 je v kartě; ma = velikost v kartě, n = kolik je potřeba, k = kdy byl naposledy potřeba, zm = mění se velikost */
/* stejný obrázek používá i víc materiálů, záznam mají společný (T) */
const zaz = t => { let r = rec.get(t); if (r) return r; let m = SRC.get(t.source); if (!m) SRC.set(t.source, m = new Map()); const k = [t.wrapS, t.wrapT, t.magFilter, t.minFilter, t.anisotropy, t.internalFormat, t.format, t.type, t.generateMipmaps, t.premultiplyAlpha, t.flipY, t.unpackAlignment, t.encoding].join(); r = m.get(k); if (!r) m.set(k, r = nova(t)); if (!r.T.includes(t)) r.T.push(t); rec.set(t, r); return r; };
const nova = t => ({ t, T: [], st: 0, pri: 1e9, k: -9, fr: false, mb: 0, ma: 0, n: 0, zm: false, at: 0, w: 0, wk: -1 }), kdy = r => { let v = 0; for (const t of r.T) v = Math.max(v, PR.get(t).vid || 0); return v; }, cil = (t, n) => { const m = Math.min(X.max, Math.max(t.image.naturalWidth || t.image.width || 1, t.image.naturalHeight || 1)); let c = 256; while (c < n && c < m) c *= 2; return Math.min(c, m); };
/* zapíše, že je obrázek potřeba; pri 0 = je právě vidět, jinak vzdálenost v metrech; n = kolik bodů by se využilo */
function chci(t, pri, n) {
  const r = zaz(t); if (pri === 0) r.k = SN; r.n = Math.max(r.n, n || 512); if (r.st) return; if (!r.fr) { r.fr = true; r.pri = pri; FR.push(r); } else if (pri < r.pri) r.pri = pri;
}
/* obrázek už v kartě je, ale hráč přišel blíž (nebo je paměť plná a stačí menší) */
function velik(r, n, pri) { if (r.zm || r.fr || r.st !== 3) return; r.zm = r.fr = true; r.n = n; r.pri = pri; FR.push(r); }
/* volá ji jádro ve chvíli, kdy by jinak obrázek nahrálo hned: vrátí zástupný, nebo null = nahraj teď */
function odloz(t, p) {
  if (hned() || p.__webglTexture !== undefined && p.__version !== undefined || !spr(t)) { zapis(t); return null; } if (zaz(t).st === 3) return null; chci(t, 0); chybi++; return nahr;
}
/* materiály se ptají předem, aby dostaly zástupný obrázek správného druhu (barva, reliéf, lesk) */
X.mam = t => { if (!R || hned() || vk(t) || !spr(t)) return true; const p = PR.get(t); if (p.__webglTexture !== undefined && p.__version !== undefined || zaz(t).st === 3) return true; chci(t, 0); chybi++; return false; };
function zapis(t, w, h) {
  if (!w && !spr(t)) return; const r = zaz(t), im = t.image; if (KM.has(r) && !w) return; if (KM.has(r)) X.stat.karta -= r.mb; w = w || im.width || 1; h = h || im.height || 1; r.st = 3; r.zm = false; r.ma = Math.max(w, h); r.mb = w * h * 5.34e-6; r.at = performance.now(); KM.add(r); X.stat.karta += r.mb;
}
function pryc(r) { KM.delete(r); X.stat.karta -= r.mb; r.st = 0; r.pri = 1e9; r.n = 0; r.wk = -1; X.stat.pryc++; for (const t of r.T) t.dispose(); }
const b64 = Uint8Array.fromBase64 ? s => Uint8Array.fromBase64(s) : s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
function unpack(t, c) {
  const im = t.image, s = adr(im), q = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, c / Math.max(w, h)); if (t.flipY) q.imageOrientation = 'flipY'; if (k < 1) { q.resizeWidth = Math.max(4, Math.round(w * k)); q.resizeHeight = Math.max(4, Math.round(h * k)); q.resizeQuality = 'medium'; }
  return createImageBitmap(new Blob([b64(s.slice(s.indexOf(',') + 1))], { type: s.slice(5, s.indexOf(';')) }), q);
}
/* další obrázky z fronty se rozbalí mimo hlavní vlákno; nejdřív ty, které jsou zrovna vidět, pak nejbližší */
function start(max, n) {
  const t0 = performance.now();
  while (fly < max && n > 0 && FR.length && (X.hned || performance.now() - t0 < 1.8)) {
    let b = -1, bp = 1e9; for (let i = 0; i < FR.length; i++) { const r = FR[i], p = r.zm ? 60 + r.pri : SN - r.k < 4 ? 0 : r.pri === 0 ? 40 : r.pri; if (p < bp) { bp = p; b = i; if (!p) break; } } const r = FR[b], t = r.t; FR[b] = FR[FR.length - 1]; FR.pop(); r.fr = false;
    if (jePl(t)) { r.zm = false; if (!vk(t) && r.st !== 3) { r.st = 1; ready.push([r, null]); n--; } continue; } if (!jeObr(t) || t.version === 0 || !t.image.complete || !t.image.naturalWidth || !r.zm && (vk(t) || r.st === 3)) { r.zm = false; continue; } const c = cil(t, r.n); if (r.zm && (r.st !== 3 || c === r.ma)) { r.zm = false; continue; } if (bp > 0 && !r.zm && X.stat.karta > X.mez) continue;
    if (!r.zm) r.st = 1; fly++; n--; let p; try { p = unpack(t, c); } catch (e) { p = Promise.reject(e); } p.then(b => b, () => null).then(b => { fly--; ready.push([r, b]); });
  }
}
function put(r, b) {
  const t = r.t, im = t.image; if (!im || !r.zm && r.st === 3) { if (b) b.close(); return 0; } if (r.zm) { r.zm = false; if (!b || r.st !== 3) { if (b) b.close(); return 0; } const n = r.n; pryc(r); r.n = n; X.stat.pryc--; X.stat.zmen = (X.stat.zmen || 0) + 1; }
  const h0 = X.hned; r.st = 0; X.hned = true; if (b) { const w = b.width, h = b.height; t.image = b; try { R.initTexture(t); } finally { t.image = im; b.close(); } zapis(t, w, h); r.ma = Math.max(w, h); } else { R.initTexture(t); zapis(t); } X.hned = h0;
  for (const q of r.T) PR.get(q).vid = SN; X.stat.obr++; X.stat.mb += r.mb; return r.mb;
}
/* co hráč dlouho neviděl, uvolní místo; hned se to nedělá, aby se nic nenahrávalo dvakrát */
function uklid() {
  if (X.stat.karta < X.mez) return; const now = performance.now(), L = []; for (const r of KM) { const v = kdy(r); if (SN - v > 240 && now - r.at > 6000) L.push([v, r]); }
  L.sort((a, b) => a[0] - b[0]); for (const [, r] of L) { if (X.stat.karta < X.mez * .8) return; pryc(r); }
  /* všechno je vidět, a přesto je toho moc: vzdálené věci dostanou menší obrázky */ let m = 0; for (const r of KM) if (r.ma > 256 && r.w && r.wk === prop && r.w < r.ma / 2.6 && m < 12) { m++; velik(r, r.w, 0); }
}
/* uvolní všechno, co se teď nekreslí; volá se po přesunu na úplně jiné místo */
X.vyklid = () => { for (const r of [...KM]) if (SN - kdy(r) > 30) pryc(r); };

/* Kolik bodů obrázku připadne na metr: vzorek trojúhelníků tvaru, u natažených obrázků vyjde málo, u opakovaných hodně */
const RHO = new WeakMap(), PA = new T3.Vector3(), PB = new T3.Vector3(), PC = new T3.Vector3(), VS3 = new T3.Vector3();
function hustota(g) {
  let v = RHO.get(g); if (v !== undefined) return v; v = 0; const p = g.attributes.position, u = g.attributes.uv, x = g.index; if (u && p) { const n = (x ? x.count : p.count) / 3 | 0, s = Math.max(1, n / 36 | 0), L = []; for (let i = 0; i < n; i += s) { const a = x ? x.getX(i * 3) : i * 3, b = x ? x.getX(i * 3 + 1) : i * 3 + 1, c = x ? x.getX(i * 3 + 2) : i * 3 + 2; PA.fromBufferAttribute(p, a); PB.fromBufferAttribute(p, b).sub(PA); PC.fromBufferAttribute(p, c).sub(PA); const A = PB.cross(PC).length(), ua = u.getX(a), va = u.getY(a), U = Math.abs((u.getX(b) - ua) * (u.getY(c) - va) - (u.getX(c) - ua) * (u.getY(b) - va)); if (A > 1e-9) L.push(Math.sqrt(U / A)); } L.sort((q, w) => q - w); v = L.length ? L[L.length * .35 | 0] : 0; }
  RHO.set(g, v); return v;
}

/* ---------- tvary ---------- */
const bajty = a => { const q = a.isInterleavedBufferAttribute ? a.data : a; return AT.get(a) ? 0 : (q.array ? q.array.byteLength : 0); };
const velikost = g => { let n = 0; for (const k in g.attributes) n += bajty(g.attributes[k]); if (g.index) n += bajty(g.index); for (const k in g.morphAttributes) for (const a of g.morphAttributes[k]) n += bajty(a); return n; };
/* TV = tvary, které mají v kartě vrcholy; nk = kolik bajtů, vd = snímek, kdy byl tvar naposledy vidět, vt = čas */
const TV = new Set(), zapom = e => { const g = e.target; g.naKarte = false; g.removeEventListener('dispose', zapom); if (TV.delete(g)) X.stat.tvary -= g.nk / 1e6; };
const zapis2 = (g, n) => { if (TV.has(g)) g.nk += n; else { g.nk = n; TV.add(g); g.addEventListener('dispose', zapom); } g.vd = SN; X.stat.tvary += n / 1e6; X.stat.mbT += n / 1e6; };
/* tvary, které hráč přes minutu neviděl, uvolní místo; všechny podrobnosti jednoho tvaru sdílejí vrcholy, proto odcházejí spolu */
function uklidT() {
  if (X.stat.tvary < X.mezT) return; const L = []; for (const g of TV) if (SN - g.vd > 1500) L.push(g); L.sort((a, b) => a.vd - b.vd);
  for (const g of L) { if (X.stat.tvary < X.mezT * .8) return; if (!TV.has(g)) continue; const R0 = Lod.levels(g) || [g]; if (R0.some(q => TV.has(q) && SN - q.vd <= 1500)) continue; for (const q of R0) { for (const k in q.attributes) AT.remove(q.attributes[k]); if (q.index) AT.remove(q.index); q.dispose(); } X.stat.prycT = (X.stat.prycT || 0) + 1; }
}
/* jádro se ptá u každé věci v záběru: je její tvar v kartě, nebo se ještě vejde do dávky pro tento snímek? */
const KO = new T3.Sphere(new T3.Vector3(), 1.4);
function tvar(o, f) {
  /* postavy mají ořez vypnutý kvůli pohybu kostry; stačí jim koule kolem těla */ if (o.isSkinnedMesh && !o.frustumCulled && f) { const e = o.matrixWorld.elements; KO.center.set(e[12], e[13] + .9, e[14]); if (!f.intersectsSphere(KO)) return false; }
  const g = o.geometry; if (g.naKarte === true) { g.vd = SN; return true; } const n = velikost(g); if (n > 40000 && volno < n && nove > 0 && !hned()) { chybi++; tvC++; return false; }
  volno -= n; nove++; g.naKarte = true; zapis2(g, n); X.stat.tvar++; return true;
}

/* ---------- co bude potřeba za chvíli ---------- */
let sc = null, at = 0, idle = 0, GQ = [], HF = 771; const okT = new WeakMap(), hotP = new WeakMap(), oko = new T3.Vector3();
/* věc a všechno, z čeho je složená: tvary, programy a obrázky v potřebné velikosti. d0 = jak daleko je od cesty hráče */
function look(o, d0) {
  let hot = true; o.traverse(m => {
    const g = m.geometry; if (!g || !m.material || !g.attributes.position) return; if (g.naKarte !== true) { hot = false; GQ.push([d0, m]); } let d = 1, s = 1; { const e = m.matrixWorld.elements; s = Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[8] * e[8] + e[9] * e[9] + e[10] * e[10])) || 1; if (m.isInstancedMesh) d = d0; else { if (!g.boundingSphere) g.computeBoundingSphere(); const b = g.boundingSphere; VS3.copy(b.center).applyMatrix4(m.matrixWorld); d = VS3.distanceTo(oko) - b.radius * s; if (m.isSkinnedMesh) d = VS3.set(e[12], e[13] + .9, e[14]).distanceTo(oko) - .5; } } d = Math.max(.45, d - Math.min(3, X.v * .6));
    for (const a of Array.isArray(m.material) ? m.material : [m.material]) { if (!a) continue;
      for (const k of MAPS) { const t = a[k]; if (!t || !t.isTexture || t.version === 0 || !spr(t)) continue; const q = hustota(g) / s * Math.sqrt(Math.abs(t.repeat.x * t.repeat.y)), n = q > 0 ? HF / (d * q) * (k === 'map' ? 1 : .7) : 128, r = zaz(t); if (r.st !== 3 && !vk(t)) { hot = false; chci(t, d0 + .1, n); continue; }
        if (r.st === 3) { if (r.wk !== prop) { r.w = n; r.wk = prop; } else if (n > r.w) r.w = n; if (n > r.ma * 1.35 && r.ma < cil(t, n)) velik(r, n, d); } }
      const v = (m.isInstancedMesh ? m.instanceColor ? 2 : 1 : 0) + (m.isSkinnedMesh ? 4 : 0), h = hotP.get(a) || 0; if (!(h >> v & 1)) { hotP.set(a, h | 1 << v); try { R.zadej(a, sc, m); } catch (e) { /* program se zadá při prvním kreslení */ } } } });
  return hot;
}
let prop = 0;
/* pro testery: [stav obrázku na věci, kolik bodů má v kartě, kolik by se jich odtud využilo, kolik jich nejvýš může mít], nebo null */
X.obrazek = m => {
  const g = m.geometry, a = Array.isArray(m.material) ? m.material[0] : m.material, t = a && a.map; if (!t || !t.isTexture || !spr(t) || !g.attributes.position) return null; const e = m.matrixWorld.elements, s = Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[8] * e[8] + e[9] * e[9] + e[10] * e[10])) || 1; if (!g.boundingSphere) g.computeBoundingSphere(); const b = g.boundingSphere, d = Math.max(.45, VS3.copy(b.center).applyMatrix4(m.matrixWorld).distanceTo(oko) - b.radius * s), q = hustota(g) / s * Math.sqrt(Math.abs(t.repeat.x * t.repeat.y)), r = zaz(t);
  return [vk(t) || r.st === 3 ? 3 : r.st, r.ma || Math.max(t.image.width || 1, t.image.height || 1), q > 0 ? HF / (d * q) : 128, cil(t, 1e9)];
};
/* projde scénu po kouskách: jen věci, které k místu kolem hráče patří */
function scan(scene, ms) {
  const t0 = performance.now(), ch = scene.children; sc = scene; if (at === 0) { if (t0 < idle) return false; prop = SN; } const D = X.v > 4 ? 90 : 34;
  for (; at < ch.length; at++) { if (at % 16 === 15 && performance.now() - t0 > ms) return false; const o = ch[at], e = o.userData.cu; if (o.isLight || o.isCamera || !e || e.r < 0 || !o.children.length && !o.geometry || !o.visible) continue; if ((okT.get(o) || 0) > t0) continue; const k = window.Mista ? Mista.brzy(o, e) : 1; if (!k) continue; const d = Math.max(0, X.far(o.position.x + e.x, o.position.z + e.z) - e.r); if (k === 1 && d > D) continue; if (look(o, d) && d > 14) okT.set(o, t0 + 4000 + Math.random() * 3000); }
  at = 0; idle = performance.now() + 500; GQ.sort((a, b) => a[0] - b[0]); if (GQ.length > 400) GQ.length = 400; return true;
}
/* tvar se nahraje i bez kreslení, seznam trojúhelníků se připojí při prvním pohledu */
function tvary(max) { let s = 0; const gl = R.getContext(); while (GQ.length && s < max) { const m = GQ.shift()[1], g = m.geometry; if (!g || g.naKarte === true) continue; const n = velikost(g); for (const k in g.attributes) AT.update(g.attributes[k].isInterleavedBufferAttribute ? g.attributes[k].data : g.attributes[k], gl.ARRAY_BUFFER); s += n + 2000; zapis2(g, n - (g.index ? bajty(g.index) : 0)); } return s; }

/* ---------- práce ---------- */
X.init = r => { R = r; PR = R.properties; TX = R.textures; AT = R.attributes; const t = new T3.DataTexture(new Uint8Array([128, 126, 122, 255]), 1, 1); t.needsUpdate = true; R.initTexture(t); nahr = PR.get(t).__webglTexture; X.nahr = t; TX.nahradni = nahr; TX.odloz = odloz; R.tvar = tvar; };
/* co ve vykresleném snímku chybělo; podle toho se pozná, jestli zatáhnout oponu */
X.chybi = 0; X.chybiMB = 0;
/* každý snímek kousek: nejdřív to, co je vidět, pak to, co je u cesty před hráčem */
X.work = (scene, cam) => {
  if (!X.on || !R) return; if (cam) { oko.copy(cam.position); HF = R.domElement.height / (2 * Math.tan(cam.fov * .00873)) * 1.0; } X.chybi = chybi; X.chybiT = tvC; X.chybiP = R.nehotovo || 0; R.nehotovo = chybi = tvC = 0; SN++; TX.snimek = SN; const O = op !== null; volno = O ? 6e7 : X.v > 6 ? 5e6 : 3.5e6; nove = 0; const t0 = performance.now(), ms = O ? 40 : 3.5; let mb = 0;
  while (ready.length && mb < (O ? 200 : 7) && performance.now() - t0 < ms) { const [r, b] = ready.shift(), w = put(r, b); mb += b ? w : w * 4; } if (!O) start(X.chybi > 6 ? 7 : 4, 3); if (!O) { if (performance.now() - t0 < 1.5) scan(scene, .3); if (GQ.length && mb < 3 && performance.now() - t0 < 2.5) tvary(8e5); } if (SN % 90 === 0) uklid(); if (SN % 90 === 45) uklidT(); X.stat.ceka = FR.length + fly + ready.length; X.trva = performance.now() - t0;
};
/* opona a start hry: všechno na místě kolem hráče najednou, nejdéle sec vteřin; krok = nakreslí snímek, aby se poznalo, co je vidět */
X.load = (scene, cam, body, sec, bar, done, krok) => {
  X.pts = body.map(p => [p.x, p.z, 0]); oko.copy(cam.position); const t0 = performance.now(); let n = 0, all = 1; for (const o of scene.children) if (!o.isLight && !o.userData.cu) Lod.measure(o); if (window.Dum && Dum.skupiny) for (const g of Dum.skupiny()) if (!g.userData.cu) Lod.measure(g); if (window.Mista) Mista.znovu(); idle = 0; at = 0; while (!scan(scene, 1e9)); if (krok) krok(); all = Math.max(1, FR.length + GQ.length);
  const step = () => { const t1 = performance.now(); SN++; TX.snimek = SN; volno = 6e7; nove = 0; start(10, 10); while (ready.length && performance.now() - t1 < 40) { const [r, b] = ready.shift(); put(r, b); } if (performance.now() - t1 < 40) tvary(2e7); const z = FR.length + fly + ready.length + GQ.length;
    if (!z && !n) { n = 1; idle = 0; at = 0; while (!scan(scene, 1e9)); if (krok) { volno = 2e8; krok(); } } const z2 = FR.length + fly + ready.length + GQ.length; if (bar) bar(1 - Math.min(1, z2 / all)); if (z2 && performance.now() - t0 < sec * 1000) setTimeout(step, z2 === fly ? 4 : 0); else done(Math.round(performance.now() - t0)); }; step();
};
/* ---------- opona ---------- */
/* Po skoku na jiné místo a na prahu nepřipraveného obchodu čas ve hře chvilku stojí, dokud se místo nenahraje do karty. Když nic nechybí, potrvá to jeden snímek, nejdéle dvě a půl vteřiny. */
let op = null; const oponaEl = () => document.getElementById('opona');
/* po kroku hry: je potřeba oponu zatáhnout? */
X.zavri = (scene, now) => { const k = window.Prodejny && Prodejny.ceka; if (op || !skok && !k) { skok = false; return; } skok = false; op = { od: now, n: 0 }; const e = oponaEl(); if (e) { e.className = ''; e.hidden = false; } if (window.Mista) Mista.znovu(); idle = 0; at = 0; X.kreslit = true; pumpa(); };
/* pod oponou se nahrává i mezi snímky, protože se nemá co zaseknout; kreslí se jen občas, aby se poznalo, co je vidět */
const pumpa = () => { if (!op) return; const t = performance.now(); start(12, 12); while (ready.length && performance.now() - t < 30) { const [r, b] = ready.shift(); put(r, b); } if (performance.now() - t < 30) tvary(1e7); setTimeout(pumpa, 2); };
/* před krokem hry: true = opona je zatažená a čas stojí */
X.opona = (scene, now) => {
  if (!op) return false; const k = window.Prodejny && Prodejny.ceka, t = now - op.od; op.n++; if (k && Interier.krok(k, 60)) { Prodejny.hotovo(k); idle = 0; at = 0; op.n = 1; } if (op.n < 3 && !k) { const r = scan(scene, 30); if (!r) op.n--; }
  const z = FR.length + fly + ready.length + GQ.length, chce = X.chybi + X.chybiT + X.chybiP; X.kreslit = op.n < 3 || !z || now - (op.kr || 0) > 260; if (X.kreslit) op.kr = now; if (t < 2500 && (Prodejny.ceka || op.n < 2 || chce || z && t < 900)) return true; X.kreslit = true;
  op = null; const e = oponaEl(); if (e) { if (t < 90) e.hidden = true; else { e.className = 'pryc'; setTimeout(() => { if (!op) e.hidden = true; }, 260); } } X.stat.opona = Math.round(t); if (t > 90) Mereni.zapis('opona', { ms: Math.round(t) }); return false;
};
X.zatazena = () => op !== null;
X.dbg = () => ({ FR, GQ, ready, fly, KM, SN, rec, TV }); window.Dopredu = X;
})();
