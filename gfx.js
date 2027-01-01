/* Vykreslování: převod materiálů, slunce, zastínění koutů, záře světel a výsledný obraz. Vlastní výpočet světla je ve svit.js. */
(function () {
'use strict';
const T3 = THREE, M = Mereni, MC = M.C, X = { q: 3, kresli: null, syr: null, time: { value: 0 }, snow: Svit.snow, sets: {}, env: {}, mer: 1 }, VEN = { out: 1, boz: 1, kab: 1 }, OKO = { stairs: 1, shop: 1, vlak: 1 }; let R, sun, rt, ao1, ao2, bl = [], fs, W0 = 0, H0 = 0, frame = 0, AMB = null;

/* váhy kostí jsou uložené po bajtech a nedají přesně jedničku; dělení součtem odstraní vystřelené body na kůži a oblečení */
T3.ShaderChunk.skinning_vertex = T3.ShaderChunk.skinning_vertex.replace('( bindMatrixInverse * skinned ).xyz', '( bindMatrixInverse * skinned ).xyz / max(skinned.w, .001)');
/* ---------- materiály ---------- */
/* kabina auta, ve kterém hráč sedí; null = nikde */
X.cabin = c => { Svit.kabB.y = c ? 1 : 0; if (c) { Svit.kabA.set(c.x, c.z, Math.cos(c.yaw), Math.sin(c.yaw)); Svit.kabB.x = c.y; } };
X.shopLight = s => { const b = Svit.shopB; b.x = s ? 1 : 0; if (s) { Svit.shop.set(s.x, s.z, s.f, s.hd); b.y = s.sky || 0; b.z = s.on; b.w = s.hw; } };
/* set = okolní světlo; o.fx: 'car' přidá sůl na prazích a sníh na vodorovných plochách, 'snow' sníh na předmětech; o.pit = terén s výřezem pro koleje */
X.mat = (m, set, o) => {
  o = o || {};
  if (m.isMeshLambertMaterial || m.isMeshPhongMaterial) {
    const q = new T3.MeshStandardMaterial({ map: m.map, normalMap: m.normalMap, bumpMap: m.bumpMap || null, bumpScale: m.bumpScale || 1, vertexColors: m.vertexColors, side: m.side, transparent: m.transparent, opacity: m.opacity, depthWrite: m.depthWrite, alphaTest: m.alphaTest, emissiveMap: m.emissiveMap, emissiveIntensity: m.emissiveIntensity, metalness: 0, roughness: o.rough || (m.isMeshPhongMaterial ? Math.max(.08, Math.sqrt(2 / (m.shininess + 2))) : .78), fog: m.fog });
    q.color.copy(m.color); q.emissive.copy(m.emissive); if (m.normalScale) q.normalScale.copy(m.normalScale); q.polygonOffset = m.polygonOffset; q.polygonOffsetFactor = m.polygonOffsetFactor; q.polygonOffsetUnits = m.polygonOffsetUnits; q.userData = m.userData; m = q;
  }
  if (!m.isMeshStandardMaterial) return m; if (o.env !== undefined) m.envMapIntensity = o.env;
  m.sv = { U: X.sets[set], set, ven: VEN[set] || 0, env: OKO[set] || 0, shop: set === 'shop' ? 1 : 0, cap: o.fx === 'snow' ? o.cap || .5 : 0, dirt: o.fx === 'car' ? o.dirt === undefined ? 1 : o.dirt : 0, keep: o.keep || null, kind: 0, frost: 1, strip: 0, fuzz: 0, pit: o.pit ? 1 : 0, uni: o.pit ? Snih.U : null }; return m;
};

/* ---------- zpracování obrazu ---------- */
const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', sm = (fr, u, d) => new T3.ShaderMaterial({ vertexShader: VS, fragmentShader: fr, uniforms: u, defines: d || {}, depthTest: false, depthWrite: false, toneMapped: false });
const t = v => ({ value: v === undefined ? null : v });
const DEPTH = `uniform sampler2D tD;uniform vec4 proj;uniform vec2 px;varying vec2 vUv;float lz(vec2 u){float d=texture2D(tD,u).x*2.-1.;return proj.w/(d+proj.z);}vec3 vp(vec2 u){float z=lz(u);return vec3((u*2.-1.)*proj.xy*z,-z);}`;
const MA = sm(DEPTH + `uniform float rad,cnt;vec2 at(vec2 u){return (floor(u/px)+.5)*px;}void main(){
  vec2 c=at(vUv-px*.25);float z=lz(c);if(z>60.){gl_FragColor=vec4(1.);return;}vec3 p=vp(c),r=vp(c+vec2(px.x,0.)),l=vp(c-vec2(px.x,0.)),u=vp(c+vec2(0.,px.y)),d=vp(c-vec2(0.,px.y));
  vec3 dx=abs(r.z-p.z)<abs(p.z-l.z)?r-p:p-l,dy=abs(u.z-p.z)<abs(p.z-d.z)?u-p:p-d,n=normalize(cross(dx,dy));
  float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831,o=0.;vec2 sc=vec2(rad)/(proj.xy*z)*.5;sc=min(sc,vec2(.16));
  for(int i=0;i<16;i++){if(float(i)>=cnt)break;float k=(float(i)+.5)/cnt,t=a+float(i)*2.39996;vec3 v=vp(at(c+vec2(cos(t),sin(t))*sqrt(k)*sc))-p;float q=length(v)+1e-4;o+=max(0.,dot(n,v)/q-.07-.012*z/q*.05)*smoothstep(rad*1.6,rad*.2,q);}
  /* kout ztmavne, ale nikdy nezčerná: i do police za knihy dojde odražené světlo */gl_FragColor=vec4(1.-.64*(1.-exp(-o/cnt*3.3)),z/60.,0.,1.);}`, { tD: t(), proj: t(new T3.Vector4()), px: t(new T3.Vector2()), rad: t(.55), cnt: t(16) });
const MB = sm(`uniform sampler2D tA;uniform vec2 dir;varying vec2 vUv;void main(){vec2 c=texture2D(tA,vUv).xy;float s=c.x,w=1.;for(int i=-3;i<=3;i++){if(i==0)continue;vec2 q=texture2D(tA,vUv+dir*float(i)).xy;float k=exp(-abs(q.y-c.y)*60./(c.y*8.+.02))*(1.-abs(float(i))*.2);s+=q.x*k;w+=k;}gl_FragColor=vec4(s/w,c.y,0.,1.);}`, { tA: t(), dir: t(new T3.Vector2()) });
const MD = sm(`uniform sampler2D tC;uniform vec2 px;uniform float th;varying vec2 vUv;void main(){vec3 c=vec3(0.);for(int x=-1;x<=1;x+=2)for(int y=-1;y<=1;y+=2){vec3 q=min(texture2D(tC,vUv+vec2(x,y)*px).rgb,vec3(12.));if(th>0.){float l=max(q.r,max(q.g,q.b));q*=smoothstep(th,th*2.2,l);}c+=q;}gl_FragColor=vec4(c*.25,1.);}`, { tC: t(), px: t(new T3.Vector2()), th: t(0) });
const MU = sm(`uniform sampler2D tC,tB;uniform vec2 px;varying vec2 vUv;void main(){vec3 c=vec3(0.);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)c+=texture2D(tB,vUv+vec2(x,y)*px).rgb*(x==0?2.:1.)*(y==0?2.:1.);gl_FragColor=vec4(texture2D(tC,vUv).rgb+c/16.,1.);}`, { tC: t(), tB: t(), px: t(new T3.Vector2()) });
const MF = sm(`uniform sampler2D tC,tA,tB;uniform float ao,bloom,ex,time,vig,ostr;uniform vec2 px;varying vec2 vUv;
  vec3 fit(vec3 v){vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;return a/b;}
  vec3 aces(vec3 c){mat3 A=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c*=ex/.6;return clamp(B*fit(A*c),0.,1.);}
  void main(){vec3 c=texture2D(tC,vUv).rgb;if(ostr>0.){vec3 n=texture2D(tC,vUv+vec2(px.x,0.)).rgb+texture2D(tC,vUv-vec2(px.x,0.)).rgb+texture2D(tC,vUv+vec2(0.,px.y)).rgb+texture2D(tC,vUv-vec2(0.,px.y)).rgb;vec3 k=c-n*.25;c=max(c+k*ostr/(1.+abs(k)*3.),0.);}float a=ao>0.?mix(1.,texture2D(tA,vUv).x,ao):1.;c*=mix(vec3(a),vec3(1.),smoothstep(.7,2.,max(c.r,max(c.g,c.b))));if(bloom>0.)c+=texture2D(tB,vUv).rgb*bloom;c=aces(c);
  vec2 q=vUv-.5;c*=1.-dot(q,q)*vig;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.08);c=mix(c,c*c*(3.-2.*c),.16);c=pow(max(c,0.),vec3(1./2.2));
  float g=fract(sin(dot(gl_FragCoord.xy+time*61.,vec2(12.9898,78.233)))*43758.5453)-.5;gl_FragColor=vec4(c+g*.018,1.);}`, { tC: t(), tA: t(), tB: t(), ao: t(1), bloom: t(.16), ex: t(1.15), time: X.time, vig: t(.42), ostr: t(0), px: t(new T3.Vector2()) });
let QS, QC, QM; function pass(m, target) { QM.material = m; R.setRenderTarget(target); R.render(QS, QC); }
function targets(w, h) {
  if (rt) { rt.dispose(); rt.depthTexture.dispose(); ao1.dispose(); ao2.dispose(); bl.forEach(b => { b.d.dispose(); b.u.dispose(); }); } W0 = w; H0 = h; const o = { type: T3.HalfFloatType, minFilter: T3.LinearFilter, magFilter: T3.LinearFilter, generateMipmaps: false, depthBuffer: false };
  rt = new T3.WebGLRenderTarget(w, h, Object.assign({}, o, { depthBuffer: true, samples: X.q > 1 ? 4 : 0 })); rt.depthTexture = new T3.DepthTexture(w, h, T3.UnsignedIntType); const hw = Math.ceil(w / 2), hh = Math.ceil(h / 2); ao1 = new T3.WebGLRenderTarget(hw, hh, o); ao2 = new T3.WebGLRenderTarget(hw, hh, o); bl = []; let bw = hw, bh = hh; for (let i = 0; i < 6; i++) { bl.push({ d: new T3.WebGLRenderTarget(bw, bh, o), u: new T3.WebGLRenderTarget(bw, bh, o), w: bw, h: bh }); bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); }
}
/* mer = zmenšení obrazu, když karta nestíhá; plátno zůstává stejné a obraz se na konci zvětší a doostří */
X.render = (scene, cam) => { frame++; draw(scene, cam); if (window.Dopredu) { M.zac(MC.nahravani); Dopredu.work(scene, cam); M.kon(); } };
/* rozměry obrazu a kolik vzorků na bod, z toho panel pod F3 spočítá paměť */ X.cile = () => [W0, H0, X.q > 1 ? 4 : 0];
function draw(scene, cam) {
  const s = R.getDrawingBufferSize(X.vb || (X.vb = new T3.Vector2())), w = Math.max(64, Math.round(s.x * X.mer)), h = Math.max(36, Math.round(s.y * X.mer)), hq = X.q > 1; if (w !== W0 || h !== H0) targets(w, h); R.toneMapping = T3.NoToneMapping; R.outputEncoding = T3.LinearEncoding;
  if (X.before) { M.zac(MC.zrcatka); X.before(R, scene); M.kon(); }
  M.zac(MC.obraz); R.setRenderTarget(rt); Lod.before(scene, cam); if (X.kresli) X.kresli(R, scene, cam); else R.render(scene, cam); Lod.after(); M.kon(); M.volani = R.info.render.calls; M.troj = R.info.render.triangles; M.zac(MC.efekty); const e = cam.projectionMatrix.elements, auto = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false;
  /* pohled pro testery: obraz rovnou, bez úprav barev */ if (X.syr) { X.syr.uniforms.tC.value = rt.texture; pass(X.syr, null); R.shadowMap.autoUpdate = auto; M.kon(); return; }
  if (!X.noAO && hq) { MA.uniforms.cnt.value = X.q > 2 ? 16 : 8; MA.uniforms.tD.value = rt.depthTexture; MA.uniforms.proj.value.set(1 / e[0], 1 / e[5], e[10] === 0 ? 1 : -e[10] * -1, 0); /* ndc = (-e10*z... ) */ MA.uniforms.proj.value.z = e[10]; MA.uniforms.proj.value.w = e[14]; MA.uniforms.px.value.set(1 / w, 1 / h); pass(MA, ao1); MB.uniforms.tA.value = ao1.texture; MB.uniforms.dir.value.set(2 / w, 0); pass(MB, ao2); MB.uniforms.tA.value = ao2.texture; MB.uniforms.dir.value.set(0, 2 / h); pass(MB, ao1); }
  let up = null; if (hq) { let src = rt.texture; bl.forEach((b, i) => { MD.uniforms.tC.value = src; MD.uniforms.px.value.set(.5 / b.w, .5 / b.h); MD.uniforms.th.value = i ? 0 : .8; pass(MD, b.d); src = b.d.texture; }); up = bl[bl.length - 1].d.texture; let uw = bl[bl.length - 1]; for (let i = bl.length - 2; i >= 0; i--) { MU.uniforms.tC.value = bl[i].d.texture; MU.uniforms.tB.value = up; MU.uniforms.px.value.set(1 / uw.w, 1 / uw.h); pass(MU, bl[i].u); up = bl[i].u.texture; uw = bl[i]; } }
  MF.uniforms.tC.value = rt.texture; MF.uniforms.tA.value = ao1.texture; MF.uniforms.tB.value = up; MF.uniforms.ao.value = X.noAO || !hq ? 0 : 1; MF.uniforms.bloom.value = hq ? .16 : 0; MF.uniforms.ostr.value = X.mer < .99 ? .55 : 0; MF.uniforms.px.value.set(1 / w, 1 / h); X.time.value = frame % 97; pass(MF, null); R.shadowMap.autoUpdate = auto; M.kon();
}

/* Při načítání se zadají všechny programy a připraví se okolí hráče. Zbytek chystá dopredu.js cestou. */
X.warm = (scene, cam, done, bar, at) => {
  const t0 = performance.now(), F = latky(scene), L = new Set(); let P = [], n = 0, i = 0;
  /* programy se zadávají po troškách, aby nabídka hry mezitím reagovala */ const zadavej = () => { const t = performance.now(), sm = R.getRenderTarget(); R.setRenderTarget(rt); while (i < F.length && performance.now() - t < 6) { const q = F[i++]; try { L.add(R.zadej(q[0], scene, q[1])); } catch (e) { console.error(e); } } R.setRenderTarget(sm); if (i < F.length) return setTimeout(zadavej, 0); P = [...L]; n = P.length; ceka(); };
  const ceka = () => { let k = 0; for (const p of P) if (p.jeHotovy()) k++; if (bar) bar(k / Math.max(1, n) * .5); if (k < n && performance.now() - t0 < 60000) return setTimeout(ceka, 30); X.stat = { programy: n, preklad: Math.round(performance.now() - t0) };
    Lod.warm(scene); Dopredu.load(scene, cam, at && at.length ? at : [cam.position], 14, v => { if (bar) bar(.5 + .48 * v); }, () => { try { X.render(scene, cam); } catch (e) { /* první snímek se nakreslí až ve hře */ } if (done) done(n); }, () => { try { draw(scene, cam); } catch (e) { /* doplní se při dalším kroku */ } }); }; zadavej();
};
/* každý druh programu, který se ve scéně vyskytuje, se zadá k překladu; karta je překládá souběžně */
function latky(scene) {
  const L = [], seen = new Set(); if (!rt) targets(64, 36);
  const jedna = (m, o) => { const k = m.uuid + (o.isInstancedMesh ? o.instanceColor ? 'c' : 'i' : '') + (o.isSkinnedMesh ? 's' : '') + (o.geometry.morphAttributes.position ? 'm' : ''); if (seen.has(k)) return; seen.add(k); L.push([m, o]); };
  scene.traverse(o => { if (!o.material || !o.geometry) return; for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m) jedna(m, o); }); for (const m of [MA, MB, MD, MU, MF]) jedna(m, QM); return L;
}
function programy(scene) { const L = new Set(), F = latky(scene), sm = R.getRenderTarget(); R.setRenderTarget(rt); for (const [m, o] of F) try { L.add(R.zadej(m, scene, o)); } catch (e) { console.error(e); } R.setRenderTarget(sm); return [...L]; }
X.programy = programy; X.zadej = (m, o, scene) => { if (!rt) targets(64, 36); const p = R.getRenderTarget(); R.setRenderTarget(rt); try { return R.zadej(m, scene, o); } finally { R.setRenderTarget(p); } };

/* ---------- slunce ---------- */
/* Stíny drží směr asi 40 minut herního času. Pak přes slunce přejde mrak, za ním se připraví nové a slunce zase vyjde. Nikdy se tedy nehýbou před očima.
   cl = kolik slunce svítí: 0 za mrakem, 1 naplno */
let hs = -99, lh = -99, turn = 0; X.cl = 1;
const elev = h => Math.max(.07, .31 * Math.cos((h - 12) * Math.PI / 12 * 1.18));
function cloud(h, lit, dt) {
  const skip = Math.abs(h - lh) > .1; lh = h; if (!lit) { hs = -99; turn = 0; X.cl = 0; return; }
  const aim = () => { hs = h + .34; const a = (hs - 12) * Math.PI / 12, el = elev(hs); Stiny.dir(-Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) * Math.cos(el)); };
  if (skip) { aim(); turn = 0; X.cl = 1; Stiny.now(); return; } if (hs < 0) { aim(); turn = 2; X.cl = 0; }
  if (!turn && Math.abs(h - hs) > .36) turn = 1;
  if (turn === 1) { X.cl = Math.max(0, X.cl - dt / 2.6); if (X.cl === 0) { aim(); turn = 2; } } else if (turn === 2 && Stiny.ready()) { X.cl = Math.min(1, X.cl + dt / 3.2); if (X.cl === 1) turn = 0; }
}
X.sunAt = (P, h, k, bz, dt) => { const I0 = k * (1 - bz); cloud(h, I0 > .02, dt || .016); const a = (hs - 12) * Math.PI / 12, el = elev(hs), x = -Math.sin(a), z = Math.cos(a), low = Math.max(0, 1 - elev(h) / .28), I = I0 * X.cl * X.cl * (3 - 2 * X.cl); X.sunOn = I0 > .02; sun.intensity = X.sunOn ? I : 0; sun.color.setRGB(1, .93 - low * .2, .82 - low * .42); const D = 60; sun.target.position.set(Math.round(P.x / 2) * 2, P.y, Math.round(P.z / 2) * 2); sun.position.set(sun.target.position.x + x * Math.cos(el) * D, P.y + Math.sin(el) * D, sun.target.position.z + z * Math.cos(el) * D); sun.target.updateMatrixWorld(); };
X.set = q => { X.q = q; W0 = 0; Stiny.set(q); if (window.Dopredu) { Dopredu.max = q > 2 ? 2048 : q > 1 ? 1024 : 512; Dopredu.mez = q > 2 ? 480 : q > 1 ? 300 : 180; Dopredu.mezT = q > 2 ? 150 : q > 1 ? 110 : 70; } };
X.shade = m => { X.noAO = m > 1; Stiny.shade(m); };
X.init = (renderer, sets) => { R = renderer; X.sets = sets; R.info.autoReset = true; R.debug.checkShaderErrors = !!window.__hold; Svit.init(R); if (window.Dopredu) Dopredu.init(R); X.env.out = X.env.flat = X.env.hand = X.env.stairs = X.env.shop = X.env.vlak = 1; QS = new T3.Scene(); QC = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1); QM = new T3.Mesh(new T3.PlaneGeometry(2, 2), MF); QM.frustumCulled = false; QS.add(QM); };
X.lights = scene => { sun = X.sun = new T3.DirectionalLight(0xffffff, 0); sun.castShadow = true; scene.add(sun, sun.target); Svit.svet = scene; Svit.slunce = sun; Stiny.init(R, sun); X.set(X.q); };
X.R = () => R; window.Gfx = X;
})();
