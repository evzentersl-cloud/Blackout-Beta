/* Les. Stromy, ke kterým hráč míří, jsou skutečné modely. Vzdálené jsou obrázky týchž modelů z osmi stran, které se otáčejí za pohledem.
   Obrázek nenese světlo, ale barvu, směr povrchu a místa pro sníh, takže ho slunce, světlomety i počasí osvětlí stejně jako model. */
(function () {
'use strict';
let K, T3, W; const X = { trees: [], pool: [], sz: [], done: false }, KIN = [['spruce', 0], ['spruce', 1], ['birch', 0], ['oak', 1]], VIEWS = 8, N = 256, GRID = new Map(), NONE = [], LES = [], PI = Math.PI;
const U = { uTa: { value: null }, uTb: { value: null }, uA2: { value: 1 } }, key = (i, j) => i * 4096 + j;

/* ---------- obrázky stromů ---------- */
/* barva je v odmocnině, okraje jsou násobené pokrytím; druhý obrázek: směr povrchu, šero uvnitř koruny, sníh */
const CAP = { v: 'varying vec2 vUv;varying vec3 vN,vW,vP;void main(){vUv=uv;vN=normalize(normalMatrix*normal);vW=normalize(mat3(modelMatrix)*normal);vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  f: `varying vec2 vUv;varying vec3 vN,vW,vP;uniform sampler2D map;uniform vec3 col;uniform float cut,nee,pass,cap;
    float h(vec3 p){return fract(sin(dot(floor(p),vec3(12.9,78.2,37.7)))*43758.5);}
    void main(){vec4 t=texture2D(map,vUv);if(t.a<cut)discard;float s=gl_FrontFacing?1.:-1.;vec3 n=normalize(vN)*s,w=normalize(vW);float up=smoothstep(cap,cap+.28,w.y+(h(vP*9.)-.5)*.7),ao=nee>.5?mix(.5,1.,smoothstep(0.,.75,vUv.x)):1.;
      gl_FragColor=pass<.5?vec4(sqrt(clamp(t.rgb*col,0.,1.)),1.):vec4(n.xy*.5+.5,ao,up);}` };
const loaded = () => X.pool.every(l => { let ok = true; l[0].t.traverse(o => { const m = o.material; if (m && m.map && !(m.map.version > 0 && m.map.image)) ok = false; }); return ok; });
function capture() {
  const r = Gfx.R(), sc = new T3.Scene(), cam = new T3.OrthographicCamera(-1, 1, 1, -1, .1, 60), mk = () => new T3.WebGLRenderTarget(N * VIEWS, N * KIN.length, { samples: 4, generateMipmaps: true, minFilter: T3.LinearMipmapLinearFilter, magFilter: T3.LinearFilter, anisotropy: 2 }), rt = [mk(), mk()];
  const old = { c: r.getClearColor(new T3.Color()), a: r.getClearAlpha(), tm: r.toneMapping, oe: r.outputEncoding, ac: r.autoClear, au: r.shadowMap.autoUpdate, rt: r.getRenderTarget() }; r.toneMapping = T3.NoToneMapping; r.outputEncoding = T3.LinearEncoding; r.autoClear = false; r.shadowMap.autoUpdate = false; r.setClearColor(0, 0); cam.position.set(0, 0, 30); const junk = [];
  r.cekat = true; for (const q of rt) { r.setRenderTarget(q); r.clear(); }
  KIN.forEach(([k, v], i) => { const t = Nature.tree(k, v), S = X.sz[i]; t.traverse(o => { if (!o.isMesh) return; const m = o.material, q = new T3.ShaderMaterial({ vertexShader: CAP.v, fragmentShader: CAP.f, side: m.side, uniforms: { map: { value: m.map }, col: { value: m.color }, cut: { value: m.alphaTest || 0 }, nee: { value: m.alphaTest ? 1 : 0 }, cap: { value: m.alphaTest ? .62 : .5 }, pass: { value: 0 } } }); q.extensions.derivatives = true; junk.push(q); o.material = q; }); sc.add(t);
    cam.left = -S / 2; cam.right = S / 2; cam.top = S; cam.bottom = 0; cam.updateProjectionMatrix();
    for (let a = 0; a < VIEWS; a++) { t.rotation.y = -a / VIEWS * 2 * PI; for (let p = 0; p < 2; p++) { rt[p].viewport.set(a * N, i * N, N, N); t.traverse(o => { if (o.isMesh) o.material.uniforms.pass.value = p; }); r.setRenderTarget(rt[p]); r.render(sc, cam); } } sc.remove(t); });
  junk.forEach(q => q.dispose()); r.setRenderTarget(old.rt); r.setClearColor(old.c, old.a); r.toneMapping = old.tm; r.outputEncoding = old.oe; r.autoClear = old.ac; r.shadowMap.autoUpdate = old.au; r.cekat = false;
  for (const q of rt) q.viewport.set(0, 0, q.width, q.height); U.uTa.value = rt[0].texture; U.uTb.value = rt[1].texture; X.done = true;
}
/* jak se obrázek stromu natáčí a osvětlí, je ve svit.js (LES) */
function material() { const m = K.patch(new T3.MeshStandardMaterial({ side: T3.DoubleSide, roughness: 1, envMapIntensity: .25 }), 'out'); m.alphaToCoverage = true; m.sv.les = 1; m.sv.uni = U; return m; }

/* ---------- stavba ---------- */
X.add = t => { X.trees.push(t); const g = key(Math.floor(t.x / 24), Math.floor(t.z / 24)); (GRID.get(g) || GRID.set(g, []).get(g)).push(t); };
X.build = () => {
  const mt = material(), ch = {}; for (const t of X.trees) { const c = Math.floor(t.x / 160) + '_' + Math.floor(t.z / 160); (ch[c] = ch[c] || []).push(t); }
  for (const c in ch) { const L = ch[c], n = L.length, p = new Float32Array(n * 12), q = new Float32Array(n * 8), r = new Float32Array(n * 16), id = []; const g = new T3.BufferGeometry(); let big = 0;
    L.forEach((t, i) => { t.o = i * 4; t.g = g; const S = X.sz[t.k] * t.s; big = Math.max(big, S); for (let j = 0; j < 4; j++) { p.set([t.x, t.y, t.z], (i * 4 + j) * 3); q.set([j === 0 || j === 3 ? -1 : 1, j > 1 ? 1 : 0], (i * 4 + j) * 2); r.set([S, t.k, t.r, 1], (i * 4 + j) * 4); } const o = i * 4; id.push(o, o + 1, o + 2, o, o + 2, o + 3); });
    g.setAttribute('position', new T3.BufferAttribute(p, 3)); g.setAttribute('normal', new T3.BufferAttribute(new Float32Array(n * 12).fill(1), 3)); g.setAttribute('cr', new T3.BufferAttribute(q, 2)); g.setAttribute('tr', new T3.BufferAttribute(r, 4)); g.setIndex(id); g.computeBoundingSphere(); g.boundingSphere.radius += big; const m = new T3.Mesh(g, mt); m.matrixAutoUpdate = false; m.name = 'les'; W.scene.add(m); LES.push(m); }
};
const show = (t, on) => { const a = t.g.attributes.tr; for (let j = 0; j < 4; j++) a.array[(t.o + j) * 4 + 3] = on ? 1 : 0; a.needsUpdate = true; };

/* ---------- skutečné stromy tam, kam hráč míří ---------- */
let tt = 0, lx = 1e9, lz = 1e9;
function near(P) {
  if (Math.hypot(P.x - lx, P.z - lz) < 5) return; lx = P.x; lz = P.z; const L = [], D = Dopredu, pts = D.pts.filter(p => p[2] < 90), C = new Set();
  /* podél silnice před autem, za zády jen pár */
  if (P.y < 15) { for (const p of pts) { const i = Math.floor(p[0] / 24), j = Math.floor(p[1] / 24), r = p[2] ? 1 : 2; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) C.add(key(i + a, j + b)); }
    for (const c of C) for (const t of GRID.get(c) || NONE) { let d = 1e9; for (const p of pts) d = Math.min(d, Math.hypot(t.x - p[0], t.z - p[1]) + p[2] * .4); if (D.v > 3) d += Math.max(0, -6 - (t.x - P.x) * D.ux - (t.z - P.z) * D.uz) * 1.6; t.d = d / (t.k < 2 ? 1 : 1.3) * (t.on ? .85 : 1); if (t.d < 48) L.push(t); } }
  L.sort((a, b) => a.d - b.d); const Q = Gfx.q, lim = k => k < 2 ? Q > 2 ? 26 : Q > 1 ? 17 : 10 : Q > 2 ? 5 : Q > 1 ? 4 : 2, want = KIN.map(() => []); for (const t of L) if (want[t.k].length < lim(t.k)) want[t.k].push(t);
  want.forEach((w, k) => { const free = X.pool[k].filter(q => { if (q.u && w.includes(q.u)) return false; if (q.u) { show(q.u, true); q.u.on = 0; q.u = null; q.t.visible = false; } return true; }), has = new Set(X.pool[k].map(q => q.u)); for (const t of w) if (!has.has(t)) { const q = free.pop(); if (!q) break; q.u = t; t.on = 1; show(t, false); q.t.position.set(t.x, t.y, t.z); q.t.rotation.y = t.r; q.t.scale.setScalar(t.s); q.t.visible = true; } });
}
X.update = (P, dt) => { U.uA2.value = Gfx.q > 1 ? 1 : 0; if (!X.done && loaded()) capture(); tt -= dt; if (tt <= 0) { tt = .25; near(P); } };
X.init = k => { K = k; T3 = k.T3; W = k.W; const b = new T3.Box3();
  X.pool = KIN.map(([k2, v], i) => { const l = Array.from({ length: i < 2 ? 26 : 5 }, () => { const t = Nature.tree(k2, v); t.visible = false; return { t, u: null }; }); b.setFromObject(l[0].t); X.sz.push(Math.max(b.max.y, Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z) * 2.04)); for (const q of l) W.scene.add(q.t); return l; }); };
X.show = show; X.KIN = KIN; window.Les = X;
})();
