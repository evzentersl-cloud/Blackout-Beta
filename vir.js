/* Vír: sníh, kouř a pára ve vzduchu. Každý obláček je obrázek kouře otočený k pohledu, který nese hustotu i směr povrchu. Slunce ho proto osvětlí
   z jedné strany a zezadu prosvítí, padá na něj stín domů, v noci ho obarví světla auta a u země měkce zmizí. Hrudky sněhu letí obloukem a padají. */
(function () {
'use strict';
const T3 = THREE, X = { n: 0 }, MAX = 1500, F = 20, D = new Float32Array(MAX * F), R = Math.random, cl = (v, a, b) => Math.max(a, Math.min(b, v)); let K = null, W, geo, mesh, aP, aC, aR, U, n = 0, wt = 0;
/* pole: 0 x 1 y 2 z 3 vx 4 vy 5 vz 6 velikost 7 růst 8 stáří 9 trvání 10 krytí 11 druh 12 natočení 13 otáčení 14 dílek obrázku 15 zem 16 tíže 17 odpor 18 světlost 19 semínko */

/* ---------- obrázky: 12 obláčků a 4 hrudky ---------- */
function atlas() {
  const N = 128, S = N * 4, d = new Uint8Array(S * S * 4), P = new Uint8Array(512); let q = 7; const rnd = () => (q = q * 48271 % 2147483647) / 2147483647; for (let i = 0; i < 256; i++) P[i] = P[i + 256] = rnd() * 256;
  const f = t => t * t * t * (t * (t * 6 - 15) + 10), G = (h, x, y) => ((h & 1) ? -x : x) * ((h & 4) ? .7 : 1) + ((h & 2) ? -y : y) * ((h & 4) ? 1 : .7), no = (x, y) => { const X0 = Math.floor(x), Y0 = Math.floor(y), a = x - X0, b = y - Y0, i = X0 & 255, j = Y0 & 255, u = f(a), v = f(b), A = P[i] + j, B = P[i + 1] + j, l = (p, r, t) => p + (r - p) * t; return l(l(G(P[A], a, b), G(P[B], a - 1, b), u), l(G(P[A + 1], a, b - 1), G(P[B + 1], a - 1, b - 1), u), v); };
  const H = new Float32Array((N + 2) * (N + 2)), at = (x, y) => H[(y + 1) * (N + 2) + x + 1];
  for (let k = 0; k < 16; k++) { const hard = k > 11, ox = k * 17.3, oy = k * 9.7;
    for (let y = -1; y <= N; y++) for (let x = -1; x <= N; x++) { const u = (x + .5) / N * 2 - 1, v = (y + .5) / N * 2 - 1, r = Math.hypot(u, v); let h; if (hard) { const a = Math.atan2(v, u), e = .52 + .2 * no(Math.cos(a) * 1.4 + ox, Math.sin(a) * 1.4 + oy) + .07 * no(Math.cos(a) * 4 + ox, Math.sin(a) * 4); h = Math.sqrt(Math.max(0, 1 - (r / e) ** 2)) + .12 * no(u * 7 + ox, v * 7); if (r > e) h = 0; }
      else { let s = 0, am = 1, fr = 1.35; for (let o = 0; o < 6; o++) { const q = no(u * fr + ox + o * 7.7, v * fr + oy + o * 13.1); s += am * (o < 2 ? q : (.42 - Math.abs(q)) * .8); am *= .56; fr *= 1.97; } const e = cl(1 - r * r, 0, 1); h = Math.max(0, e * 1.15 - .28 + s * 1.05) * cl((1 - r) * 3.4, 0, 1); }
      H[(y + 1) * (N + 2) + x + 1] = h; }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (((k >> 2) * N + y) * S + (k & 3) * N + x) * 4, h = at(x, y), e = hard ? 1 : 4, X1 = Math.min(N, x + e), X0 = Math.max(-1, x - e), Y1 = Math.min(N, y + e), Y0 = Math.max(-1, y - e), gx = (at(X1, y) - at(X0, y)) / (X1 - X0) * N * (hard ? .3 : .34), gy = (at(x, Y1) - at(x, Y0)) / (Y1 - Y0) * N * (hard ? .3 : .34), l = Math.sqrt(gx * gx + gy * gy + 1); d[o] = 127.5 - gx / l * 127; d[o + 1] = 127.5 - gy / l * 127; d[o + 2] = 255 * Math.exp(-h * 1.5); d[o + 3] = hard ? h > 0 ? 255 : 0 : 255 * (1 - Math.exp(-h * 2.1)); } }
  const t = new T3.DataTexture(d, S, S, T3.RGBAFormat); t.minFilter = T3.LinearMipmapLinearFilter; t.magFilter = T3.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

/* ---------- kreslení ---------- */
const VS = `attribute vec4 iP,iC,iR; uniform mat4 uSM[4]; uniform vec4 uSC[4]; uniform vec4 uCar; uniform vec2 uLit; varying vec2 vUv; varying vec4 vC; varying vec3 vL,vR,vU,vW; varying vec4 vS; varying float vA,vG,vF,vHard; varying vec3 vK;
void main(){ float c=cos(iR.x),s=sin(iR.x); vec2 q=position.xy; vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vR=r*c+u*s; vU=u*c-r*s; vW=iP.xyz+(vR*q.x+vU*q.y)*iP.w; float k=iR.y; vUv=(vec2(mod(k,4.),floor(k/4.))+q+.5)/4.; vHard=step(11.5,k); vC=iC; vA=iR.w; vG=iR.z;
  vec4 m=viewMatrix*vec4(vW,1.); vF=-m.z; gl_Position=projectionMatrix*m; vL=vW-cameraPosition; vS=vec4(0.,0.,0.,-1.); for(int i=0;i<3;i++){ vec3 p=(uSM[i]*vec4(iP.xyz+vec3(0.,.1,0.),1.)).xyz; vec2 a=abs(p.xy-uSC[i].xy)*uSC[i].z; if(max(a.x,a.y)<.96&&p.z>0.&&p.z<1.){ vS=vec4((uSM[i]*vec4(vW,1.)).xyz,float(i)); break; } }
  /* světla auta: vepředu bílý kužel, vzadu červená */ vec2 f=vec2(-sin(uCar.w),-cos(uCar.w)); vec3 w=iP.xyz-uCar.xyz; float a=dot(w.xz,f),l=dot(w.xz,vec2(-f.y,f.x)); vK=vec3(0.); if(uLit.x>0.&&a>1.8){ float b=a-1.6; vK+=vec3(1.,.93,.8)*uLit.x*smoothstep(1.,.2,abs(l)/(.75+b*.42))*smoothstep(2.6+b*.1,.8,w.y)/(1.+b*b*.05); } if(uLit.y>0.&&a<-1.9){ float b=-a-1.9; vK+=vec3(1.,.09,.04)*uLit.y*smoothstep(2.4,.3,abs(abs(l)-.55))/(1.+b*b*.7+w.y*w.y); } }`;
const FS = `precision highp sampler2DShadow; uniform sampler2D map; uniform vec3 uAmb,uSunC,uSunD,uFog; uniform float uFd; uniform vec4 uCar,uSK; uniform highp sampler2DShadow uSD; varying vec2 vUv; varying vec4 vC,vS; varying vec3 vL,vR,vU,vW,vK; varying float vA,vG,vF,vHard;
void main(){ vec4 t=texture2D(map,vUv); float a=vHard>.5?step(.5,t.a):smoothstep(vA*.5,vA*.5+.8,t.a)*1.25; a*=vC.a; float d=length(vL); a*=mix(smoothstep(.35,2.2,d),1.,vHard)*mix(smoothstep(-.02,.42,vW.y-vG),1.,vHard);
  /* do kabiny vlastního auta nevnikne */ { vec2 f=vec2(-sin(uCar.w),-cos(uCar.w)); vec3 w=vW-uCar.xyz; float p=dot(w.xz,f),l=abs(dot(w.xz,vec2(-f.y,f.x))); if(l<.78&&p<1.05&&p>-1.75&&w.y>.1&&w.y<1.42) discard; } if(a<.004) discard;
  vec3 v=vL/d,nn=vec3(t.xy*2.-1.,0.); nn.z=sqrt(max(.03,1.-dot(nn.xy,nn.xy))); vec3 N=normalize(vR*nn.x+vU*nn.y-v*nn.z); float sh=1.; if(vS.w>=0.&&uSK.w<.5) sh=textureLod(uSD,vec3((vS.x+vS.w)*uSK.y*uSK.z,vS.y,vS.z-.002),0.);
  float w=clamp(dot(N,uSunD)*.62+.38,0.,1.),b=max(0.,dot(v,uSunD)); w=w*mix(.62,1.,1.-t.b)+pow(b,7.)*1.5*t.b*(1.-vHard); vec3 c=vC.rgb*(uAmb*(.8+.3*N.y)*mix(1.12,.9,t.b)+uSunC*w*sh+vK);
  float fg=1.-exp(-uFd*uFd*vF*vF); c=mix(c,uFog,fg); gl_FragColor=vec4(c*a,a);
#include <tonemapping_fragment>
#include <encodings_fragment>
}`;
X.build = kit => {
  K = kit; W = K.W; geo = new T3.InstancedBufferGeometry(); geo.setAttribute('position', new T3.BufferAttribute(new Float32Array([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0]), 3)); geo.setIndex([0, 1, 2, 0, 2, 3]); const at = k => { const a = new T3.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); a.setUsage(T3.DynamicDrawUsage); geo.setAttribute(k, a); return a; }; aP = at('iP'); aC = at('iC'); aR = at('iR'); geo.instanceCount = 0;
  U = Object.assign({ map: { value: atlas() }, uAmb: { value: new T3.Color() }, uSunC: { value: new T3.Color() }, uSunD: { value: new T3.Vector3(0, 1, 0) }, uFog: { value: new T3.Color() }, uFd: { value: 0 }, uCar: { value: new T3.Vector4(0, -99, 0, 0) }, uLit: { value: new T3.Vector2() } }, { uSM: Stiny.U.uSM, uSC: Stiny.U.uSC, uSD: Stiny.U.uSD, uSK: Stiny.U.uSK });
  const m = new T3.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneMinusSrcAlphaFactor, blendSrcAlpha: T3.OneFactor, blendDstAlpha: T3.OneMinusSrcAlphaFactor }); mesh = new T3.Mesh(geo, m); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.name = 'vir'; mesh.visible = false; W.scene.add(mesh); X.m = mesh;
};

/* ---------- vypouštění ---------- */
function put(x, y, z, vx, vy, vz, s, gr, T, a, tile, g, dr, lum, zem) { if (n >= MAX) { let b = 0, m = -1; for (let t = 0; t < 6; t++) { const i = R() * n | 0, u = D[i * F + 8] / D[i * F + 9]; if (u > m) { m = u; b = i; } } D.copyWithin(b * F, (n - 1) * F, n * F); n--; } const o = n++ * F; D[o] = x; D[o + 1] = y; D[o + 2] = z; D[o + 3] = vx; D[o + 4] = vy; D[o + 5] = vz; D[o + 6] = s; D[o + 7] = gr; D[o + 8] = 0; D[o + 9] = T; D[o + 10] = a; D[o + 11] = tile > 11 ? 1 : 0; D[o + 12] = R() * 6.28; D[o + 13] = (R() - .5) * (tile > 11 ? 9 : .9); D[o + 14] = tile; D[o + 15] = zem; D[o + 16] = g; D[o + 17] = dr; D[o + 18] = lum; D[o + 19] = R() * 40; }
const cloud = () => R() * 12 | 0, crumb = () => 12 + (R() * 4 | 0);
/* sněhový prach: velikost, o kolik vyroste, jak dlouho visí, krytí */
X.prach = (x, y, z, vx, vy, vz, s, gr, T, a) => put(x, y, z, vx, vy, vz, s, gr, T, a, cloud(), .35, 1.9, .95, Mapa.h(x, z));
X.hrudka = (x, y, z, vx, vy, vz, s) => put(x, y, z, vx, vy, vz, s, 0, 1.4, 1, crumb(), 9.8, .25, .9, Mapa.h(x, z));
X.kour = (x, y, z, vx, vy, vz, s, gr, T, a, l) => put(x, y, z, vx, vy, vz, s, gr, T, a, cloud(), -.28, 1.5, l || .62, Mapa.h(x, z));
/* plná lopata odletí stranou */
X.lopata = (x, z, dx, dz) => { const y = Mapa.h(x, z) + .3; for (let i = 0; i < 26; i++) X.hrudka(x + (R() - .5) * .3, y + R() * .2, z + (R() - .5) * .3, dx * (2 + R() * 1.6) + (R() - .5) * .8, 2.2 + R() * 1.5, dz * (2 + R() * 1.6) + (R() - .5) * .8, .025 + R() * .06); for (let i = 0; i < 5; i++) X.prach(x + dx * R(), y + R() * .4, z + dz * R(), dx * 1.8, .8 + R() * .6, dz * 1.8, .35, 1.1, .9 + R() * .6, .2); };

/* co odlétá od kol; v = vozidlo z drive.js */
const acc = new Map(), due = (k, r, dt) => { let a = (acc.get(k) || 0) + r * dt; const c = Math.min(6, Math.floor(a)); a = Math.min(1, a - c); acc.set(k, a); return c; };
X.kola = (S, v, dt) => {
  const f = Drive.fwd(v.yaw), g = Drive.rgt(v.yaw), sp = Math.hypot(v.u, v.v), VX = f[0] * v.u + g[0] * v.v, VZ = f[1] * v.u + g[1] * v.v; let snow = 0, deep = 0;
  for (let i = 0; i < 4; i++) { const w = v.w[i], m = w.s.n, s = m === 'packed' || m === 'deep', dp = m === 'deep', y = Mapa.h(w.x, w.zz), side = i % 2 ? 1 : -1, sl = w.sk, om = w.om * v.sp.R, rel = om - v.u; if (s) snow += .25; if (dp && i < 2) deep += .5;
    const back = cl(rel * .55 + om * .1, -8, 8);
    if (s || m === 'ice') {
      for (let c = due('h' + i, (dp ? Math.min(46, sp * 4 + sl * 34) : sl * 26 + Math.max(0, sp - 7) * .7) * (m === 'ice' ? .3 : 1), dt); c > 0; c--) X.hrudka(w.x + (R() - .5) * .18, y + .07 + R() * .1, w.zz + (R() - .5) * .18, VX * .55 - f[0] * back + g[0] * side * R() * 1.3 + (R() - .5) * 1.4, .9 + R() * 1.6 + Math.abs(rel) * .16 + sp * .05, VZ * .55 - f[1] * back + g[1] * side * R() * 1.3 + (R() - .5) * 1.4, (dp ? .03 : .018) + R() * (dp ? .06 : .03));
      for (let c = due('p' + i, (dp ? Math.min(20, sp * 1.7 + sl * 13) : sl * 15 + (i > 1 ? Math.max(0, sp - 5) * .85 : 0)) * (m === 'ice' ? .35 : 1), dt); c > 0; c--) X.prach(w.x + (R() - .5) * .25, y + .14 + R() * .15, w.zz + (R() - .5) * .25, VX * .5 - f[0] * back * .5 + g[0] * side * .7 + (R() - .5) * .8, .35 + R() * .7 + sl * .5, VZ * .5 - f[1] * back * .5 + g[1] * side * .7 + (R() - .5) * .8, .3 + R() * .25, 1.1 + sp * .05 + R() * .6, .8 + R() * .8 + sp * .02, (dp ? .3 : .12 + sl * .14) * (.7 + R() * .5));
    } else {
      /* guma na asfaltu: světle šedý kouř, který se drží při zemi a pak stoupá */
      for (let c = due('g' + i, sl > .35 ? (sl - .3) * 34 : 0, dt); c > 0; c--) X.kour(w.x + (R() - .5) * .2, y + .1, w.zz + (R() - .5) * .2, VX * .35 - f[0] * back * .25 + (R() - .5) * .7, .25 + R() * .4, VZ * .35 - f[1] * back * .25 + (R() - .5) * .7, .35 + R() * .2, 1.7 + R() * .9, 1.3 + R() * 1.2, .32 * sl * (.7 + R() * .5), .66);
      /* mokrá solená silnice: jemná tříšť */ for (let c = due('m' + i, m === 'street' && i > 1 ? Math.max(0, sp - 10) * 1 : 0, dt); c > 0; c--) X.kour(w.x, y + .15 + R() * .2, w.zz, VX * .55 + (R() - .5), .5 + R() * .5, VZ * .55 + (R() - .5), .3, 1.2, .5 + R() * .4, .055, .7);
    } }
  /* prašan se za autem stáčí do víru */
  if (sp > 6 && snow > .4) for (let c = due('w', (sp - 5) * 1.5 * snow, dt); c > 0; c--) { const b = -(v.sp.hl + R() * .6), l = (R() - .5) * 1.6; X.prach(v.x + f[0] * b + g[0] * l, v.y + .2 + R() * .45, v.z + f[1] * b + g[1] * l, VX * .5 + g[0] * -l * .8 + (R() - .5) * .8, .3 + R() * .8, VZ * .5 + g[1] * -l * .8 + (R() - .5) * .8, .6 + R() * .5, 1.8 + sp * .07 + R(), 1.1 + R() * 1.3 + sp * .03, (.09 + Math.min(.12, sp * .006)) * (.7 + R() * .6)); }
  /* příď se zarývá do závěje a sníh stříká do stran i přes kapotu */
  if (deep && sp > 1.6 && v.u > 0) for (let c = due('d', Math.min(90, sp * 9) * deep, dt); c > 0; c--) { const l = (R() - .5) * 2, sd = Math.sign(l) || 1, X0 = v.x + f[0] * v.sp.hl + g[0] * l * v.sp.hw, Z0 = v.z + f[1] * v.sp.hl + g[1] * l * v.sp.hw, up = 1 + R() * (1.2 + sp * .22), ou = (.5 + R() * 1.4) * (1 + sp * .1), q = .6 + R() * .4; if (c % 3) X.hrudka(X0, v.y + .25 + R() * .25, Z0, VX * q + g[0] * sd * ou, up, VZ * q + g[1] * sd * ou, .03 + R() * .09); else X.prach(X0, v.y + .3 + R() * .3, Z0, VX * q + g[0] * sd * ou, up * .7, VZ * q + g[1] * sd * ou, .45 + R() * .3, 1.3 + sp * .06, .7 + R() * .7, .34); }
};
/* cizí auto: jen vír za ním */
X.cizi = (k, x, y, z, fx, fz, v, dt, asf) => { if (v < 5) return; for (let c = due('c' + k, (v - 4) * (asf ? .5 : 1.3), dt); c > 0; c--) { const l = (R() - .5) * 1.5; if (asf) X.kour(x - fx * 2.3 - fz * l, y + .25, z - fz * 2.3 + fx * l, fx * v * .5, .5, fz * v * .5, .4, 1.5, .8, .05, .7); else X.prach(x - fx * 2.3 - fz * l, y + .2 + R() * .4, z - fz * 2.3 + fx * l, fx * v * .45, .4 + R() * .6, fz * v * .45, .6, 2 + R(), 1 + R(), .13); } };
/* komíny */
X.komin = (k, x, y, z, dt, day) => { for (let c = due('k' + k, .9, dt); c > 0; c--) put(x + (R() - .5) * .15, y, z + (R() - .5) * .15, .25, 1 + R() * .3, .1, .45, 3.4 + R() * 1.6, 7 + R() * 3, .3, cloud(), -.05, .35, .5 + .2 * (day || 0), y - 9); };

/* ---------- pohyb ---------- */
X.update = (S, dt, c) => {
  if (!mesh) return; wt += dt; const wx = .55 + .35 * Math.sin(wt * .31), wz = .22 + .3 * Math.sin(wt * .23 + 1); let i = 0; const P = aP.array, C = aC.array, Q = aR.array;
  while (i < n) { const o = i * F, u = (D[o + 8] += dt) / D[o + 9], hard = D[o + 11] > 0; if (u >= 1 || hard && D[o + 1] < D[o + 15] - .02) { n--; if (i < n) D.copyWithin(o, n * F, n * F + F); continue; }
    const k = Math.exp(-dt * D[o + 17]), s = D[o + 19]; D[o + 3] *= k; D[o + 5] *= k; D[o + 4] = D[o + 4] * (hard ? 1 : k) - D[o + 16] * dt; if (!hard) { D[o + 3] += (wx * .9 + Math.sin(D[o + 1] * 2.1 + wt * 1.7 + s) * .8) * dt; D[o + 5] += (wz * .9 + Math.sin(D[o] * 1.3 + wt * 1.3 + s * 2) * .8) * dt; }
    D[o] += D[o + 3] * dt; D[o + 1] += D[o + 4] * dt; D[o + 2] += D[o + 5] * dt; if (!hard && D[o + 1] < D[o + 15] + .05) { D[o + 1] = D[o + 15] + .05; D[o + 4] = Math.abs(D[o + 4]) * .2; } D[o + 12] += D[o + 13] * dt;
    const j = i * 4, l = D[o + 18]; P[j] = D[o]; P[j + 1] = D[o + 1]; P[j + 2] = D[o + 2]; P[j + 3] = D[o + 6] + D[o + 7] * (1 - (1 - u) * (1 - u)); C[j] = l; C[j + 1] = l * 1.005; C[j + 2] = l * 1.02; C[j + 3] = hard ? 1 : D[o + 10] * Math.min(1, u * 9) * (1 - u); Q[j] = D[o + 12]; Q[j + 1] = D[o + 14]; Q[j + 2] = D[o + 15]; Q[j + 3] = u; i++; }
  X.n = n; geo.instanceCount = n; mesh.visible = n > 0; if (!n) return; for (const a of [aP, aC, aR]) { a.updateRange.count = n * 4; a.needsUpdate = true; }
  const s = Gfx.sun, sc = W.scene.fog; U.uAmb.value.copy(W.sets.out.value); U.uSunC.value.copy(s.color).multiplyScalar(s.intensity); U.uSunD.value.copy(s.position).sub(s.target.position).normalize(); if (sc) { U.uFog.value.copy(sc.color); U.uFd.value = sc.density || 0; }
  if (S.car.in || c.near) { const v = Drive.veh(S), q = Drive.pos(S), nt = 1 - c.day; U.uCar.value.set(v.x, v.y, v.z, v.yaw); const on = S.car.on || q.lit; U.uLit.value.set(on ? nt * 1.5 : 0, on ? nt * (v.brk > .1 ? 1.5 : .45) : 0); } else { U.uCar.value.y = -99; U.uLit.value.set(0, 0); }
};
X.clear = () => { n = 0; }; window.Vir = X;
})();
