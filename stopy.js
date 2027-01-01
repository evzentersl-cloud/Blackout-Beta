/* Co kola nechávají za sebou: vyjeté stopy. Odlétající sníh a kouř kreslí vir.js. */
(function () {
'use strict';
const X = {}, NQ = 1500; let K, T3, geo, pos, col, uv, head = 0, last = [], dirty = false, S0 = null;
/* vzorek pneumatiky: násobí se s tím, co je pod ním */
function tread() { const t = K.canvasTex(64, 128, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 128); g.fillStyle = '#dde0e6'; g.fillRect(4, 0, 56, 128); g.strokeStyle = '#b9c0cc'; g.lineWidth = 5; for (let y = -32; y < 160; y += 16) { g.beginPath(); g.moveTo(6, y + 12); g.lineTo(30, y); g.stroke(); g.beginPath(); g.moveTo(34, y); g.lineTo(58, y + 12); g.stroke(); } g.fillStyle = '#eef1f5'; g.fillRect(30, 0, 4, 128); g.fillRect(16, 0, 2, 128); g.fillRect(46, 0, 2, 128); }); t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = 8; return t; }
X.build = kit => {
  K = kit; T3 = kit.T3; geo = new T3.BufferGeometry(); pos = new Float32Array(NQ * 12); col = new Float32Array(NQ * 12).fill(1); uv = new Float32Array(NQ * 8); const ix = new Uint16Array(NQ * 6); for (let i = 0; i < NQ; i++) ix.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2], i * 6);
  geo.setAttribute('position', new T3.BufferAttribute(pos, 3)); geo.setAttribute('color', new T3.BufferAttribute(col, 3)); geo.setAttribute('uv', new T3.BufferAttribute(uv, 2)); geo.setIndex(new T3.BufferAttribute(ix, 1)); for (const k in geo.attributes) geo.attributes[k].setUsage(T3.DynamicDrawUsage);
  const m = new T3.MeshBasicMaterial({ map: tread(), vertexColors: true, transparent: true, blending: T3.MultiplyBlending, depthWrite: false, fog: false, side: T3.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, toneMapped: false });
  /* slabá stopa se blíží bílé, tedy nic nemění */ m.onBeforeCompile = sh => { Object.assign(sh.uniforms, Snih.U); sh.vertexShader = 'varying vec3 PW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nPW = position;'); /* nad výřezem v terénu by stopa visela ve vzduchu; ta na dně koleje má posunuté uv */ sh.fragmentShader = Snih.head + 'varying vec3 PW;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\nif (vUv.x < 1.5 && ' + Snih.test + ') discard;').replace('#include <color_fragment>', 'diffuseColor.rgb = mix(vec3(1.), diffuseColor.rgb * vColor.rgb, vColor.r < .999 ? 1. : 0.);'); };
  X.m = new T3.Mesh(geo, m); X.m.frustumCulled = false; X.m.renderOrder = 1; K.W.scene.add(X.m);
};
function quad(a, b, c, w, u) {
  const i = head++ % NQ, o = i * 12, n = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / n * w, nz = (b.x - a.x) / n * w; if (a.nx === undefined) { a.nx = nx; a.nz = nz; } b.nx = nx; b.nz = nz; b.v = (a.v || 0) + n / .42;
  pos.set([a.x - a.nx, a.y, a.z - a.nz, a.x + a.nx, a.y, a.z + a.nz, b.x - nx, b.y, b.z - nz, b.x + nx, b.y, b.z + nz], o); for (let q = 0; q < 4; q++) col.set(q < 2 ? a.c || c : c, o + q * 3); u = u || 0; uv.set([u, a.v || 0, u + 1, a.v || 0, u, b.v, u + 1, b.v], i * 8); b.c = c; dirty = true; /* nejstarší stopy se před přepsáním rozplynou */ const z = (head + 60) % NQ * 12; for (let q = 0; q < 12; q++) if (col[z + q] < 1) col[z + q] = Math.min(1, col[z + q] + .3);
}
X.reset = () => { last = []; };
X.update = (S, dt, c) => {
  if (!geo) return; if (S !== S0) { S0 = S; last = []; } const inn = S.car.in, v = inn ? Drive.veh(S) : null;
  if (v) { const f = Drive.fwd(v.yaw), sp = Math.hypot(v.u, v.v), w2 = v.id === 'saab' ? .105 : .1;
    for (let i = 0; i < 4; i++) { const w = v.w[i], n = w.s.n, snow = n === 'packed' || n === 'deep', deep = w.s.d0 > 0, y = deep ? Mapa.vis(w.x, w.zz) + .02 : Mapa.h(w.x, w.zz) + .022, L = last[i], d = L ? Math.hypot(w.x - L.x, w.zz - L.z) : 9;
      const k = n === 'deep' ? .8 : n === 'packed' ? .955 - w.sk * .1 : n === 'ice' ? 1 - w.sk * .1 : w.sk > .25 ? 1 - w.sk * .55 : 1; const p2 = deep ? { x: w.x, y: w.z + .014, z: w.zz } : null; if (d > 1.6) { last[i] = { x: w.x, y, z: w.zz, p2 }; } else if (d > .24) { const b = { x: w.x, y, z: w.zz, p2 }; if (p2 && L.p2) quad(L.p2, p2, [.86, .88, .92], w2, 2); if (k < .985 || L.c && L.c[0] < .985) quad(L, b, [k, k * 1.005, Math.min(1, k * (snow ? 1.04 : 1))], w2 * (n === 'deep' ? 1.25 : 1)); last[i] = b; }
    }
    Vir.kola(S, v, dt); } else last = [];
  if (dirty) { dirty = false; for (const k in geo.attributes) geo.attributes[k].needsUpdate = true; }
  Vir.update(S, dt, c);
};
window.Stopy = X;
})();
