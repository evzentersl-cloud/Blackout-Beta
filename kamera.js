/* Kamera v autě: z místa řidiče, z kapoty, za autem zblízka a zdálky. Mezi pohledy, při nastupování i vystupování se plynule přejíždí. */
(function () {
'use strict';
const T3 = THREE, KEY = 'blackout-kamera', X = { zoom: 1, NAMES: ['Kamera z místa řidiče', 'Kamera z kapoty', 'Kamera za autem', 'Kamera za autem z dálky'] };
const qc = new T3.Quaternion(), ql = new T3.Quaternion(), eu = new T3.Euler(0, 0, 0, 'YXZ'), p0 = new T3.Vector3(), q0 = new T3.Quaternion(), lp = new T3.Vector3(), lq = new T3.Quaternion(), tp = new T3.Vector3(), tq = new T3.Quaternion(), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), cl = (v, a, b) => Math.max(a, Math.min(b, v));
let cy = null, hy = 0, dist = 0, k = 1, T = .7, fov = 72, rel = false;
try { Drive.cam = cl(+localStorage.getItem(KEY) || 0, 0, 3); } catch (e) { /* bez úložiště začíná pohledem řidiče */ }
X.set = i => { Drive.cam = i; cy = null; X.cut(.45); try { localStorage.setItem(KEY, i); } catch (e) { /* volba platí jen do konce hry */ } };
X.next = () => { X.set((Drive.cam + 1) % 4); return X.NAMES[Drive.cam]; };
X.wheel = d => { X.zoom = cl(X.zoom * (d > 0 ? 1.1 : 1 / 1.1), .62, 2); };
/* začne přejezd z místa, kde kamera byla naposledy */
X.cut = t => { k = 0; T = t || .7; p0.copy(lp); q0.copy(lq); rel = false; };
/* kolik místa je za autem, než kamera narazí do zdi */
function room(x, y, z, dx, dy, dz, D) { for (let s = 1.6; s < D; s += .3) { const a = x + dx * s, b = y + dy * s, c = z + dz * s; if (Mapa.each(a, c, q => a > q.x0 - .2 && a < q.x1 + .2 && c > q.z0 - .2 && c < q.z1 + .2 && b > q.y0 - .1 && b < q.y1 + .1)) return Math.max(1.5, s - .35); } return D; }
X.car = (cam, S, P, dt, time) => {
  const v = Drive.veh(S), j = Drive.jolt || 0, m = Drive.cam, sp = Math.hypot(v.u, v.v), rough = v.sf && v.sf.n !== 'street' ? 1 : .35, sh = Math.min(1, sp / 22) * rough; let want = 72;
  if (m < 2) {
    cy = null; const e = m ? Drive.point(S, 0, 1.17, -1.02) : Auto.eye(S); qc.setFromEuler(eu.set(v.pt, v.yaw, -v.rl)); ql.setFromEuler(eu.set(P.pitch - (m ? .05 : 0) + Math.sin(time * 31) * sh * .0012, P.yaw, Math.sin(time * 47) * j * .05)); cam.quaternion.multiplyQuaternions(qc, ql);
    /* hlava se v zatáčce a při brzdění trochu pohne */ const g = Drive.rgt(v.yaw), f = Drive.fwd(v.yaw), a = m ? 0 : cl(-(v.lay || 0), -7, 7) * .006, b = m ? 0 : cl(-(v.lax || 0), -8, 8) * .006; cam.position.set(e.x + g[0] * a + f[0] * b, e.y + (S.car.on ? Math.sin(time * 41) * .0011 : 0) + Math.sin(time * 55) * j * .03 + Math.sin(time * 37) * sh * .0022, e.z + g[1] * a + f[1] * b); want = 72 + Math.min(5, sp * .13);
  } else {
    const far = m === 3, be = sp > 2.5 && v.u > 0 ? cl(Math.atan2(v.v, v.u), -1.2, 1.2) : 0, t = v.yaw - be * .55; if (cy === null) { cy = t; hy = v.y; dist = far ? 8 : 5; } cy += wrap(t - cy) * Math.min(1, dt * (3.1 + sp * .07)); hy += (v.y - hy) * Math.min(1, dt * 10);
    const a = cy + P.yaw, p = cl(P.pitch - (far ? .25 : .17), -1.3, .22), D0 = ((far ? 8.8 : 5.5) + Math.min(1.7, sp * .05)) * X.zoom, dx = Math.sin(a) * Math.cos(p), dy = -Math.sin(p), dz = Math.cos(a) * Math.cos(p), y = hy + (far ? 1.35 : 1.18), D = room(v.x, y, v.z, dx, dy, dz, D0); if (D < dist) dist += (D - dist) * Math.min(1, dt * 16); else dist += (D - dist) * Math.min(1, dt * 2.6);
    const x = v.x + dx * dist, z = v.z + dz * dist; cam.position.set(x, Math.max(y + dy * dist, Mapa.h(x, z) + .4), z); cam.rotation.set(p + .035 + Math.sin(time * 29) * sh * .0011, a, Math.sin(time * 47) * j * .04 + Math.sin(time * 23) * sh * .0009); want = 66 + Math.min(13, sp * .36);
  }
  zoomTo(cam, want, dt);
};
function zoomTo(cam, want, dt) { fov += (want - fov) * Math.min(1, dt * 3); if (Math.abs(cam.fov - fov) > .02) { cam.fov = fov; cam.updateProjectionMatrix(); } }
/* po výpočtu pohledu: domíchá přejezd a zapamatuje si polohu */
X.mix = (cam, S, dt, on) => {
  if (!S.car.in) { cy = null; zoomTo(cam, 72, dt * 2); }
  if (k < 1 && on) { const c = S.car.in ? Drive.pos(S) : null; if (k === 0) { if (p0.distanceTo(cam.position) > 16) k = 1; else if (c) { p0.x -= c.x; p0.z -= c.z; rel = true; } } if (k < 1) { k = Math.min(1, k + dt / T); const s = k * k * (3 - 2 * k); tp.copy(p0); if (rel && c) { tp.x += c.x; tp.z += c.z; } tq.copy(cam.quaternion); cam.position.lerpVectors(tp, cam.position, s); cam.quaternion.slerpQuaternions(q0, tq, s); } }
  else k = 1; lp.copy(cam.position); lq.copy(cam.quaternion);
};
X.busy = () => k < 1;
/* Zpětná zrcátka: jeden pohled dozadu za autem, ze kterého si každé zrcátko podle úhlu odrazu vezme svůj výřez. Počítá se jen z místa řidiče a jen některé snímky. */
const RC = new T3.PerspectiveCamera(35, 4, .25, 260), ry = new T3.Quaternion().setFromAxisAngle(new T3.Vector3(0, 1, 0), Math.PI), hx = Math.tan(52 * Math.PI / 180); let MR = null, MM = null, mk = 0;
RC.fov = 2 * Math.atan(hx / 4) * 180 / Math.PI; RC.updateProjectionMatrix();
/* skla zrcátek: normála míří tak, aby řidič viděl dozadu, okraje jsou mírně vypouklé */
X.glass = (geo, eye) => {
  const g = geo.clone(), P = g.attributes.position, L = [[], [], []], w = x => x < -.6 ? 0 : x > .6 ? 2 : 1, N = new Float32Array(P.count * 3), AIM = [[-.16, .01, 1], [0, .02, 1], [.2, .01, 1]], CV = [.42, .06, .42]; for (let i = 0; i < P.count; i++) L[w(P.getX(i))].push(i);
  L.forEach((l, q) => { if (!l.length) return; const c = [0, 0, 0]; for (const i of l) { c[0] += P.getX(i) / l.length; c[1] += P.getY(i) / l.length; c[2] += P.getZ(i) / l.length; } const v = [c[0] - eye[0], c[1] - eye[1], c[2] - eye[2]], d = Math.hypot(...v), A = AIM[q], a = Math.hypot(...A), n = A.map((t, i) => t / a - v[i] / d), m = Math.hypot(...n); for (const i of l) { const e = [P.getX(i) - c[0], P.getY(i) - c[1], P.getZ(i) - c[2]]; for (let j = 0; j < 3; j++) N[i * 3 + j] = n[j] / m + e[j] * CV[q]; } });
  g.setAttribute('normal', new T3.BufferAttribute(N, 3)); return g;
};
X.mirM = () => MM || (MM = new T3.ShaderMaterial({ side: T3.DoubleSide, toneMapped: false, uniforms: { t: { value: null }, rv: { value: new T3.Matrix4() }, pr: { value: new T3.Vector2(1 / hx, 4 / hx) } }, vertexShader: 'varying vec3 wp,wn;void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;wn=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'uniform sampler2D t;uniform mat4 rv;uniform vec2 pr;varying vec3 wp,wn;void main(){vec3 d=reflect(normalize(wp-cameraPosition),normalize(wn)),v=mat3(rv)*d;vec2 u=pr*v.xy/max(.05,-v.z)*.5+.5;gl_FragColor=vec4(texture2D(t,clamp(u,.002,.998)).rgb*vec3(.8,.83,.84)+.004,1.);}' }));
X.mirror = (R, scene, S) => {
  if (!S || !S.car.in || Drive.cam || Drive.id(S) !== 'saab' || !MM || Gfx.q < 2) return; if (mk++ % (Gfx.q > 2 ? 3 : 4)) return;
  if (!MR) { MR = new T3.WebGLRenderTarget(1024, 256, { type: T3.HalfFloatType, minFilter: T3.LinearFilter, magFilter: T3.LinearFilter, generateMipmaps: false, samples: Gfx.q > 2 ? 2 : 0 }); MM.uniforms.t.value = MR.texture; }
  const v = Drive.veh(S), p = Drive.point(S, 0, 1.12, 2.46), au = R.shadowMap.autoUpdate; RC.position.set(p.x, p.y, p.z); qc.setFromEuler(eu.set(v.pt, v.yaw, -v.rl)); RC.quaternion.multiplyQuaternions(qc, ry); RC.updateMatrixWorld(); MM.uniforms.rv.value.copy(RC.matrixWorldInverse);
  R.shadowMap.autoUpdate = false; R.setRenderTarget(MR); const k0 = Lod.k; Lod.k = k0 * 2.4; /* v malém zrcátku drobnosti stejně nejsou poznat */ Lod.before(scene, RC, true); R.render(scene, RC); Lod.after(); Lod.k = k0; R.setRenderTarget(null); R.shadowMap.autoUpdate = au;
};
window.Kam = X;
})();
