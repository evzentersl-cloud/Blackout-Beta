/* Osvětlení všech věcí ve hře na jednom místě.
   Grafická karta potřebuje pro každý druh materiálu vlastní program a jeho překlad je drahý. Dřív jich bylo přes sto a hra na ně čekala.
   Teď je jich jen pár: VEN (pod širým nebem) a UVN (v místnostech), každý jako věc, kopie věci nebo postava. Co se mezi materiály liší, jsou čísla, ne program.
   Společné hodnoty (kamera, slunce, stíny, lampy, místnosti) leží v jednom bloku, který se pošle jednou za snímek. */
(function () {
'use strict';
const T3 = THREE, X = { stat: { lamp: 0 } }, LAMP = 10, POK = 14;

/* ---------- společný blok ---------- */
const BLOK = `
layout(std140) uniform Scena {
  highp vec4 uKam;            /* kamera, čas */
  highp vec4 uSlD, uSlC;      /* slunce: směr k němu a 1 = svítí; barva a vypnutí stínů */
  highp vec4 uMlh;            /* mlha: barva, hustota */
  highp vec4 uSK;             /* jemnost okraje stínu, velikost mapy, dílek obrázku, počet map */
  highp vec4 uSW[4], uSC[4]; highp mat4 uSM[4];
  highp vec4 uLP[${LAMP * 4}]; /* lampy po čtyřech: místo a dosah; barva a útlum; směr a kraj kužele; polostín, druh stínu, blízko, daleko */
  highp mat4 uLM[2];
  highp vec4 uGB[${POK * 2}]; /* místnosti: spodní a horní roh */
  highp vec4 uGS;             /* kolik místností se opakuje po patrech, do jaké výšky, kolik jich je, zapnuto */
  highp vec4 uShA, uShB, uCabA, uCabB;
  highp vec4 uPoc;            /* sníh, počet lamp, dílek obrázku lamp, čas */
};
`, PAMET = 4 * (4 + 1 + 8 + 16 + LAMP * 4 + 8 + POK * 2 + 1 + 4 + 1);
const SAT = '#define saturate(a) clamp(a, 0., 1.)\n';

/* ---------- vrcholy ---------- */
const OKNA = `float okno(vec3 n, vec3 p, vec3 c, vec3 f, float a) { vec3 d = c - p; float q = dot(d, d) + .03; d *= inversesqrt(q); return a * max(0., dot(n, d) * .85 + .15) * max(0., -dot(f, d)) / (3.14 * q + a); }
float kabina(vec3 w, vec3 wn) {
  if (uCabB.y < .5) return -1.; vec2 d = w.xz - uCabA.xy; vec3 p = vec3(d.x * uCabA.z - d.y * uCabA.w, w.y - uCabB.x, d.x * uCabA.w + d.y * uCabA.z);
  vec3 n = vec3(wn.x * uCabA.z - wn.z * uCabA.w, wn.y, wn.x * uCabA.w + wn.z * uCabA.z);
  float s = okno(n, p, vec3(0., 1.16, -.72), vec3(0., -.45, .89), .85) + okno(n, p, vec3(0., 1.16, 1.34), vec3(0., -.45, -.89), .7) + okno(n, p, vec3(.74, 1.14, .22), vec3(-1., 0., 0.), .75) + okno(n, p, vec3(-.74, 1.14, .22), vec3(1., 0., 0.), .75); return .13 + .05 * n.y + s * 1.75;
}
`;
const VERT = SAT + BLOK + `
attribute vec4 color; uniform mat3 uvTransform;
varying vec3 vR, vN, vC, vO; varying vec2 vUv; varying float vK;
#ifdef LIDE
attribute float bl;
#endif
#ifdef ZBOZI
attribute vec2 aK; attribute vec4 iU, iA, iB; uniform vec2 uWh; varying vec2 vG;
#endif
#ifdef LES
attribute vec2 cr; attribute vec4 tr; varying vec2 vA, vB; varying vec3 vL, vF; varying float vM;
#endif
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#ifdef VEN
/* v kabině auta svítí obloha a sníh jen okny: čelním, zadním a bočními. Stačí to spočítat ve vrcholech, jestli je bod uvnitř, pozná až povrch. */
` + OKNA + `#endif
void main() {
  vC = color.rgb; vK = -1.;
#ifdef LES
  /* strom jako obrázek: deska se otáčí za pohledem, z osmi pohledů se míchají dva nejbližší */
  vec3 toC = uKam.xyz - position; toC.y = 0.; vec3 bF = normalize(toC + vec3(.0001, 0., 0.)), bR = vec3(bF.z, 0., -bF.x); float vw = fract((atan(bF.x, bF.z) - tr.z) / 6.2831853) * 8., i0 = floor(vw), i1 = mod(i0 + 1., 8.); vM = smoothstep(.25, .75, vw - i0); i0 = mod(i0, 8.);
  vec2 c = vec2(cr.x * .492 + .5, cr.y * .984 + .008); vA = (vec2(i0, tr.y) + c) / vec2(8., 4.); vB = (vec2(i1, tr.y) + c) / vec2(8., 4.); vL = vec3(cr, tr.y); vF = bF; vN = bR; vUv = c; vO = position;
  vR = position + (bR * (cr.x * .492) + vec3(0., cr.y * .984 + .008, 0.)) * tr.x * tr.w - uKam.xyz; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * vR, 1.);
#else
  vUv = (uvTransform * vec3(uv, 1.)).xy; vO = position; vec3 objectNormal = normal, transformed = position;
#ifdef LIDE
  vK = bl; vC = normal;
#endif
#ifdef ZBOZI
  vUv = aK.x < .5 ? iU.xy + uv * iU.zw : uWh; vC = (aK.x < .5 ? vec3(1.) : aK.x < 1.5 ? iA.rgb : aK.x < 2.5 ? iB.rgb : aK.x < 3.5 ? vec3(.55, .57, .59) : aK.x < 4.5 ? vec3(.78, .76, .7) : aK.x < 5.5 ? vec3(.02) : iB.rgb * .5) * aK.y * iA.a; vG = vec2(aK.x > 2.5 && aK.x < 3.5 ? .75 : 0., aK.x > 2.5 && aK.x < 3.5 ? .3 : iB.a);
#endif
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <morphtarget_vertex>
#include <skinning_vertex>
  vec4 p = vec4(transformed, 1.); vec3 n = objectNormal;
#ifdef USE_INSTANCING
  mat3 im = mat3(instanceMatrix); n = im * (n / vec3(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]))); p = instanceMatrix * p;
#endif
#ifdef USE_INSTANCING_COLOR
  vC *= instanceColor;
#endif
  /* poloha se počítá od kamery, aby i daleko od středu mapy zůstala přesná */
  p = modelViewMatrix * p; gl_Position = projectionMatrix * p; vR = (vec4(p.xyz, 0.) * viewMatrix).xyz; vN = (vec4(normalMatrix * n, 0.) * viewMatrix).xyz;
#if defined( VEN ) && !defined( LIDE )
  vK = kabina(vR + uKam.xyz, normalize(vN));
#endif
#endif
}
`;

/* ---------- světlo a stíny ---------- */
const SVETLO = `
uniform highp sampler2DShadow uSD, uLA; uniform sampler2D uBt; uniform samplerCube uEnv;
#ifdef VEN
uniform highp sampler2D uSN, uSF;
#else
uniform highp sampler3D uGT; uniform samplerCube uEnv2;
#endif
vec3 gP, gN, gV, gF, sD = vec3(0.), sS = vec3(0.); float gA, gA2, gNV;
#ifdef LAK
vec3 gM, sC = vec3(0.); float gCA2, gCA;
#endif
/* jedno světlo: l = směr k němu, c = barva i s útlumem a stínem */
void posvit(vec3 l, vec3 c) {
  vec3 h = normalize(l + gV); float nl = saturate(dot(gN, l)), nh = saturate(dot(gN, h)), lh = saturate(dot(l, h)), d = nh * nh * (gA2 - 1.) + 1., f = exp2((-5.55473 * lh - 6.98316) * lh);
  c *= nl; sD += c; sS += c * (gA2 / (d * d) * .5 / max(mix(2. * nl * gNV, nl + gNV, gA), .0001)) * (gF + (1. - gF) * f);
#ifdef LAK
  float ml = saturate(dot(gM, l)), mh = saturate(dot(gM, h)), e = mh * mh * (gCA2 - 1.) + 1.; sC += c / max(nl, .02) * ml * (gCA2 / (e * e) * .25) * (.04 + .96 * f);
#endif
}
/* Karta vyhladí každé čtení sama ze čtyř bodů; čtyři čtení s vahami dají hladký okraj. p = bod v mapě, t = posun na díl obrázku, g = sklon plochy */
float stin4(highp sampler2DShadow m, vec2 p, vec2 t, vec2 inv, float z, vec2 g) {
  vec2 b = floor(p + .5), s = p + .5 - b; b -= .5; z -= dot(p, g); vec2 w = 3. - 2. * s, v = 1. + 2. * s, o = (2. - s) / w - 1. + b, q = s / v + 1. + b; vec4 A = vec4(o.x, q.x, o.x, q.x), B = vec4(o.y, o.y, q.y, q.y), Z = z + A * g.x + B * g.y; A = (A + t.x) * inv.x; B = (B + t.y) * inv.y;
  return dot(vec4(w.x, v.x, w.x, v.x) * vec4(w.y, w.y, v.y, v.y), vec4(textureLod(m, vec3(A.x, B.x, Z.x), 0.), textureLod(m, vec3(A.y, B.y, Z.y), 0.), textureLod(m, vec3(A.z, B.z, Z.z), 0.), textureLod(m, vec3(A.w, B.w, Z.w), 0.))) / 16.;
}
/* devět čtení: širší a ještě hladší okraj pro slunce */
float stin9(highp sampler2DShadow m, vec2 p, vec2 t, vec2 inv, float z, vec2 g) {
  vec2 b = floor(p + .5), s = p + .5 - b; b -= .5; z -= dot(p, g); vec2 w0 = 4. - 3. * s, w2 = 1. + 3. * s, o0 = (3. - 2. * s) / w0 - 2., o1 = (3. + s) / 7., o2 = s / w2 + 2.; vec3 A = vec3(o0.x, o1.x, o2.x) + b.x, B = vec3(o0.y, o1.y, o2.y) + b.y, wx = vec3(w0.x, 7., w2.x), wy = vec3(w0.y, 7., w2.y), Zx = z + A * g.x, Ux = (A + t.x) * inv.x, Zy = B * g.y, Uy = (B + t.y) * inv.y; float r = 0.;
  for (int j = 0; j < 3; j++) { vec3 Z = Zx + Zy[j]; r += wy[j] * dot(wx, vec3(textureLod(m, vec3(Ux.x, Uy[j], Z.x), 0.), textureLod(m, vec3(Ux.y, Uy[j], Z.y), 0.), textureLod(m, vec3(Ux.z, Uy[j], Z.z), 0.))); }
  return r / 144.;
}
/* Slunce má tři mapy. uSW: velikost bodu v metrech, metry na hloubku, metry na souřadnici, základní výška. uSC: kde v mapě je hráč a jak daleko od něj mapa platí. */
float slunce(vec3 wn, vec3 l) {
  float nl = dot(wn, l), r = 1., w = 1.; int n = int(uSK.w); if (nl <= 0.) return 0.;
  for (int i = 0; i < n; i++) {
    highp vec4 k = uSW[i]; highp mat4 m = uSM[i]; vec3 q = uSC[i].xyz; vec2 a = abs((m * vec4(gP, 1.)).xy - q.xy) * q.z; float e = max(a.x, a.y); if (e >= 1.) continue;
    highp vec3 c = (m * vec4(gP + wn * k.x * (1. + 1.8 * (1. - nl)), 1.)).xyz; vec2 g = vec2(dot(wn, vec3(m[0][0], m[1][0], m[2][0])), dot(wn, vec3(m[0][1], m[1][1], m[2][1]))) / (k.z * max(nl, .04)); g *= min(1., 7. / max(length(g), .001)) * k.y * k.x;
    float s = 1.; if (c.z < 1. && c.z > 0.) { highp vec2 p = c.xy * uSK.y, t = vec2(float(i) * uSK.y, 0.), v = vec2(uSK.z, 1. / uSK.y); float z = c.z - (.005 + k.x * .6) * k.y; s = uSK.x > .5 ? stin9(uSD, p, t, v, z, g) : stin4(uSD, p, t, v, z, g); }
    float b = min(1., (1. - e) * (i == 2 ? 4. : 5.)); r -= w * b * (1. - s); w *= 1. - b; if (w < .004) break;
  }
  return r;
}
/* svíčky, lampy, svítilna a světlomety; stíny mají všechny v jednom obrázku */
void lampy() {
  int n = int(uPoc.y);
  for (int i = 0; i < n; i++) {
    highp vec4 A = uLP[i * 4], B = uLP[i * 4 + 1], C = uLP[i * 4 + 2], D = uLP[i * 4 + 3]; highp vec3 v = A.xyz - gP; float d = length(v); vec3 l = v / d;
    float k = (A.w > 0. ? pow(saturate(1. - d / A.w), B.w) : 1.) * smoothstep(C.w, D.x, dot(l, C.xyz)); if (k * dot(gN, l) <= 0.) continue; vec3 c = B.rgb;
    if (D.y > 1.5) { /* kužel: 2 svítilna, 3 světlomety s obrazcem */ highp vec4 q = uLM[D.y > 2.5 ? 1 : 0] * vec4(gP + gN * .02, 1.); vec3 u = q.xyz / q.w; if (all(greaterThan(u, vec3(0.))) && all(lessThan(u, vec3(1.)))) { if (D.y > 2.5) c *= textureLod(uBt, u.xy, 0.).rgb; if (D.z > 0. && receiveShadow) k *= stin4(uLA, clamp(u.xy * 1024., 2., 1022.), vec2(D.y > 2.5 ? 1024. : 0., 2048.), vec2(1. / 2048., 1. / 3072.), u.z - .0004, vec2(0.)); } }
    else if (D.y > -.5 && receiveShadow) { /* na všechny strany: šest stěn krychle vedle sebe */ v = -v; vec3 a = abs(v); float z = max(a.x, max(a.y, a.z)); if (z > D.z && z < D.w) { vec3 f = a.z >= z ? vec3(v.z > 0. ? -v.x : v.x, v.y, v.z > 0. ? 7. : 5.) : a.x >= z ? vec3(v.x > 0. ? v.z : -v.z, v.y, v.x > 0. ? 6. : 4.) : vec3(v.x, v.y > 0. ? v.z : -v.z, v.y > 0. ? 3. : 1.);
      float e = z - .012 - z * .006; k *= stin4(uLA, clamp((f.xy / z * .5 + .5) * 512., 2., 510.), vec2(mod(f.z, 4.), floor(f.z * .25) + D.y * 2.) * 512., vec2(1. / 2048., 1. / 3072.), D.w * (e - D.z) / (e * (D.w - D.z)), vec2(0.)); } }
    posvit(l, c * k);
  }
}
#ifdef VEN
/* Kolik oblohy je z místa vidět. V mapě shora jsou rozmazané výšky okolí: co je kousek nad bodem, stíní hodně, co je vysoko, málo. */
float nizko(vec2 m, float t) { float v = max(m.y - m.x * m.x, .002), d = m.x - t; return t >= m.x ? 1. : v / (v + d * d); }
float obloha(vec3 wn) {
  if (uSlC.w > 1.5) return 1.; vec3 wp = gP + wn * .1 + vec3(wn.x, 0., wn.z) * .16; vec2 c = (uSM[3] * vec4(wp, 1.)).xy, a = abs(c - uSC[3].xy) * uSC[3].z; float e = max(a.x, a.y);
  float h = wp.y - uSW[3].w, lo = nizko(textureLod(uSN, c, 0.).xy, h + .07), hi = nizko(textureLod(uSF, c, 0.).xy, h + 1.7); return mix(1. - max(0., hi - lo) * .66 - (1. - hi) * .34, 1., smoothstep(.75, 1., e));
}
#else
/* světelná kostka v místě pro plochu natočenou směrem n; w = 0 mimo spočítané místnosti */
vec4 kostka(vec3 n) {
  highp vec3 p = gP + n * .16, q = p; if (uGS.x > .5 && abs(p.x) < 3.1 && p.z < 1.48 && p.y > -.1 && p.y < uGS.y) q.y = mod(p.y, 2.8); float best = 1e9, r = 0.; vec3 a = vec3(0.), b = vec3(1.), c = p; int m = int(uGS.z), s = int(uGS.x);
  for (int i = 0; i < m; i++) { vec3 u = uGB[i * 2].xyz, v = uGB[i * 2 + 1].xyz, w = i < s ? q : p, d = max(max(u - w, w - v), 0.); float e = dot(d, d); if (e < best) { best = e; a = u; b = v; c = w; r = float(i); } }
  if (best > .3) return vec4(0.); vec3 t = clamp((c - a - .1) / (b - a - .2), 0., 1.) * vec3(9., 4., 9.) + .5, k = 1. / vec3(60., 5., ${POK * 10}.), w = n * n; t.z += r * 10.;
  return vec4(w.x * textureLod(uGT, vec3(t.x + (n.x > 0. ? 0. : 10.), t.yz) * k, 0.).rgb + w.y * textureLod(uGT, vec3(t.x + (n.y > 0. ? 20. : 30.), t.yz) * k, 0.).rgb + w.z * textureLod(uGT, vec3(t.x + (n.z > 0. ? 40. : 50.), t.yz) * k, 0.).rgb, 1.);
}
/* prodejny: denní světlo jde jen prosklenou přední stěnou a dozadu slábne; pod proudem svítí strop všude stejně. uShA = střed x, střed z, směr ke vchodu, půl hloubky; uShB = zapnuto, okno ve střeše, proud, půl šířky */
float prodejna(vec3 n) {
  float q = max(0., uShA.w - (gP.z - uShA.y) * uShA.z), d = .32 + 1.2 * exp(-q / 7.) * (.5 + .5 * n.z * uShA.z) + .1 * exp(-q / 16.); d *= .8 + .2 * smoothstep(0., 1.5, gP.y); d = mix(d, 1.2, uShB.y); return mix(d, 1., uShB.z);
}
/* slunce dovnitř smí jen přední stěnou, jinak by u paty zadní stěny prosvítalo; zaprášené sklo skleníku třetinu slunce sebere */
float vyklad(vec3 d) { if (uShB.y > .5) return .64; float z = d.z * uShA.z; if (z < .01) return 0.; float t = (uShA.w - (gP.z - uShA.y) * uShA.z) / z; if (t < 0.) return 1.; float y = gP.y + d.y * t; return smoothstep(.46, .56, y) * (1. - smoothstep(3.06, 3.16, y)) * step(abs(gP.x + d.x * t - uShA.x), uShB.w); }
#endif
#ifdef VEN
bool vKabine() { if (uCabB.y < .5) return false; vec2 d = gP.xz - uCabA.xy; vec3 p = vec3(d.x * uCabA.z - d.y * uCabA.w, gP.y - uCabB.x, d.x * uCabA.w + d.y * uCabA.z); return abs(p.x) < .8 && p.y > .22 && p.y < 1.385 && p.z > -1.02 && p.z < 1.62 && p.y < .98 + .62 * (p.z + 1.02) && p.y < 1.36 + .66 * (1.02 - p.z); }
#endif
#ifdef LED
` + OKNA + `
#endif
vec2 lesk(float r, float nv) { vec4 q = r * vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04); float a = min(q.x * q.x, exp2(-9.28 * nv)) * q.x + q.y; return vec2(-1.04, 1.04) * a + q.zw; }
`;

/* ---------- povrch ---------- */
const FRAG = SAT + BLOK + `
uniform bool receiveShadow; uniform vec3 diffuse, emissive, uAmb; uniform float opacity, roughness, metalness, alphaTest; uniform vec2 normalScale; uniform sampler2D map, normalMap, roughnessMap, emissiveMap;
/* uQa: síla odlesků, sníh na vodorovných plochách, špína auta, druh; uQb: mlha, lak nebo rub, drsnost laku nebo druhé okolí, sníh na autě nebo prodejna */
uniform vec4 uQa, uQb;
varying vec3 vR, vN, vC, vO; varying vec2 vUv; varying float vK;
` + SVETLO + `
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
#ifdef LIDE
uniform sampler2D uPor; uniform vec4 uQc; /* zarudnutí mrazem, odrazné pruhy */
#endif
#ifdef ZBOZI
varying vec2 vG;
#endif
#ifdef LES
uniform sampler2D uTa, uTb; uniform float uA2; varying vec2 vA, vB; varying vec3 vL, vF; varying float vM;
#endif
#ifdef LED
uniform sampler2D tMask;
#endif
#ifdef VYREZ
uniform vec4 uPit; uniform sampler2D uPitT;
#endif
void main() {
  gP = vR + uKam.xyz; gV = normalize(-vR); float face = gl_FrontFacing ? 1. : -1., rough = roughness, metal = metalness, ao = 1., slS = 1.; vec3 ng = normalize(vN), n, em = emissive;
#ifndef LAK
  if (uQb.y > .5) face = -face;
#endif
  ng *= face; n = ng; vec4 c = vec4(diffuse, opacity);
#ifdef LES
  vec4 tA = mix(texture2D(uTa, vA), texture2D(uTa, vB), vM); float cov = tA.a; if (cov < mix(.4, .06, uA2)) discard; vec4 tB = mix(texture2D(uTb, vA), texture2D(uTb, vB), vM) / cov; vec3 al = tA.rgb / cov; float bare = step(1.5, vL.z);
  c.rgb = mix(al * al, vec3(.8, .84, .89), saturate(tB.a) * (.4 + .6 * uPoc.x)) * tB.z; vec3 lN = vec3(tB.xy * 2. - 1., 0.); lN.z = sqrt(max(.02, 1. - dot(lN.xy, lN.xy))); n = ng = normalize(vN * lN.x + vec3(0., lN.y, 0.) + vF * lN.z); c.a = mix(1., min(1., cov * mix(1.5, 1.9, bare)), uA2);
  /* strana koruny odvrácená od slunce je ve vlastním stínu */ { float x = clamp(vL.x * mix(1.7, 1.4, bare), -1., 1.); vec3 b = normalize(vN * x + vec3(0., .22, 0.) + vF * sqrt(max(.04, 1. - x * x))); slS = mix(mix(.2, .5, bare), 1., smoothstep(-.35, .6, dot(b, uSlD.xyz))); }
#else
  c *= texture2D(map, vUv);
#ifdef LED
  { vec4 mk = texture2D(tMask, vec2(vUv.x, 1. - vUv.y)); float dt = dot(c.rgb, vec3(.33)), ic = smoothstep(.03, .4, mk.r - (1. - dt) * .55 * (1. - mk.r)), ai = ic * (.8 + .16 * dt), af = mk.g * .62, a = 1. - (1. - ai) * (1. - af); c = vec4(mix(vec3(.55, .6, .66), c.rgb, ai / max(a, .001)), a); if (a < .004) discard; }
#endif
#ifndef LIDE
  c.rgb *= vC;
#endif
#if defined( ALFA ) || defined( LIDE )
  if (c.a < alphaTest) discard;
#endif
#ifdef VYREZ
  if (max(abs(gP.x - uPit.x), abs(gP.z - uPit.y)) < uPit.z && texture2D(uPitT, (gP.xz + .0625) * uPit.w).r > .5) discard;
#endif
  { vec3 o = texture2D(roughnessMap, vUv).rgb; rough *= o.g; metal *= o.b; } em *= texture2D(emissiveMap, vUv).rgb;
#ifdef ZBOZI
  metal = vG.x; rough = vG.y;
#endif
  /* drobný reliéf povrchu */
  vec3 q0 = dFdx(vR), q1 = dFdy(vR), r1 = cross(q1, ng), r0 = cross(ng, q0); vec2 s0 = dFdx(vUv), s1 = dFdy(vUv); { vec3 m = texture2D(normalMap, vUv).xyz * 2. - 1., T = r1 * s0.x + r0 * s1.x, B = r1 * s0.y + r0 * s1.y; m.xy *= normalScale; float d = max(dot(T, T), dot(B, B)); n = normalize((T * m.x + B * m.y) * (d == 0. ? 0. : face * inversesqrt(d)) + ng * m.z); }
#ifdef LIDE
  if (uQa.w > 3.5) { /* oko: stín víčka na bělmu, tlumenější barva duhovky */ vec3 e = normalize(vC); float lid = smoothstep(.42, -.02, e.y) * smoothstep(-.75, -.2, e.y), side = smoothstep(.95, .45, abs(e.x)), g = dot(c.rgb, vec3(.33)); c.rgb = mix(vec3(g), c.rgb, .62) * vec3(.86, .82, .8) * (.3 + .7 * lid) * (.6 + .4 * side); }
  else if (uQa.w > 1.5) { /* vlasy a třásně: hladké okraje místo zubů */ c.a = saturate((c.a - .345) / max(fwidth(c.a), .0001) + .5); if (c.a < .02) discard; if (uQa.w > 2.5) rough = clamp(.72 - dot(c.rgb, vec3(.33)) * .5, .34, .8); }
  else if (uQa.w > .5) { /* kůže: póry, nos a tváře zarudlé zimou, jemný reliéf podle textury */
    vec2 q = vUv * 30., dx = s0 * 30., dy = s1 * 30.; float por = textureGrad(uPor, q, dx, dy).r, mott = textureGrad(uPor, vUv * 1.7, s0 * 1.7, s1 * 1.7).r - .6, hl = dot(c.rgb, vec3(.33)); c.rgb *= .9 + .16 * por; c.rgb *= mix(vec3(1.), vec3(1.04, .66, .62), saturate(vK * uQc.x * (.62 + mott * .5))); rough = clamp(rough + .14 - .12 * vK, .3, 1.);
    float lod = saturate(1.6 - length(dx + dy) * 9.); vec2 g = vec2(textureGrad(uPor, q + dx, dx, dy).r - por, textureGrad(uPor, q + dy, dx, dy).r - por) * .00028 * lod + uQc.z * (vec2(dot(textureGrad(map, vUv + s0, s0, s1).rgb, diffuse), dot(textureGrad(map, vUv + s1, s0, s1).rgb, diffuse)) * .33 - hl);
    vec3 k1 = cross(q1, n), k2 = cross(n, q0); float dt = dot(q0, k1) * face; n = normalize(abs(dt) * n - sign(dt) * (g.x * k1 + g.y * k2)); }
  if (uQc.y > .5) { /* odrazné pruhy na pracovní bundě */ vec4 y = smoothstep(vec4(.031), vec4(.026), abs(vec4(vO.y - 1.02, vO.y - 1.17, abs(vO.x) - .375, 0.))); float o = abs(vO.x) < .235 ? max(y.x, y.y) : y.z; c.rgb = mix(c.rgb, vec3(.8, .84, .74), o); rough = mix(rough, .35, o); em += vec3(.17, .18, .15) * o; }
#endif
#ifdef LAK
  gM = ng; float lak = uQb.y; if (uQa.z > 0.) { /* sůl na prazích a sníh na střeše */ float n1 = vn(vO.zy * vec2(3., 9.) + vO.x), sa = (smoothstep(.78, .18, vO.y + (n1 - .5) * .5) * .62 + .05 * n1) * uQa.z, up = smoothstep(.55, .86, ng.y + (vn(gP.xz * 14.) - .5) * .22 + (vn(gP.xz * 3.) - .5) * .3 - (1. - uQb.w) * .5) * uPoc.x * smoothstep(0., .5, uQb.w); c.rgb = mix(mix(c.rgb, vec3(.33, .32, .3), sa), vec3(.82, .86, .9), up); rough = mix(mix(rough, .85, sa), .95, up); float ck = 1. - max(up, sa); metal *= ck; lak *= ck; c.a = max(c.a, up); }
#endif
#ifdef VEN
  if (uQa.y > 0.) { float up = smoothstep(uQa.y, uQa.y + .28, ng.y * face + (vn(gP.xz * 9. + gP.y * 7.) - .5) * .7) * (.4 + .6 * uPoc.x); c.rgb = mix(c.rgb, vec3(.8, .84, .89), up); rough = mix(rough, .95, up); }
#endif
#endif
  /* ostré hrany by se třpytily, proto se tam lesk rozmaže */
  vec3 dg = max(abs(dFdx(ng)), abs(dFdy(ng))); float gr = max(dg.x, max(dg.y, dg.z)); rough = min(max(rough, .0525) + gr, 1.); gN = n; gA = rough * rough; gA2 = gA * gA; gNV = saturate(dot(n, gV)); gF = mix(vec3(.04), c.rgb, metal); vec3 dif = c.rgb * (1. - metal);
#ifdef LAK
  gCA = min(max(uQb.z, .0525) + gr, 1.); float cr = gCA; gCA *= gCA; gCA2 = gCA * gCA;
#endif
  /* světlo oblohy a místnosti */
  float hem = .68 + .32 * n.y + .12 * n.z + .06 * n.x; vec3 okoli = uAmb;
#ifdef VEN
  bool kab = vKabine();
#ifdef LIDE
  float sk = obloha(ng);
#else
#ifdef LED
  float sk = kab ? kabina(gP, ng) / hem : obloha(ng);
#else
  float sk = kab ? max(vK, 0.) / hem : obloha(ng);
#endif
#endif
  okoli *= sk; vec3 amb = okoli * hem;
#else
  float vsl = 1.; if (uQb.w > .5) { if (uShB.x > .5) { okoli *= prodejna(n); vsl = vyklad(uSlD.xyz); } } vec3 amb = okoli * hem; if (uQb.w < .5 && uGS.w > .5) { vec4 g = kostka(n); if (g.w > .5) { amb = g.rgb; okoli = g.rgb; } }
#endif
  /* slunce */
#ifdef VEN
  float vsl = 1.; if (uSlC.w > .5 && kab) vsl = 0.;
#else
  if (uSlC.w > .5 && uQb.w < .5) vsl = 0.;
#endif
  if (uSlD.w * vsl > 0. && dot(n, uSlD.xyz) > 0.) { if (uSlC.w < .5 && receiveShadow) vsl *= slunce(ng, uSlD.xyz); posvit(uSlD.xyz, uSlC.rgb * vsl * slS); }
  lampy();
  /* odlesky okolí */
  vec3 rv = reflect(-gV, n); rv = mix(rv, n, gA); vec2 fb = lesk(rough, gNV);
#ifdef VEN
  vec3 ev = textureLod(uEnv, rv, rough * 6.).rgb;
#else
  vec3 ev = uQb.z < .5 ? textureLod(uEnv, rv, rough * 6.).rgb : textureLod(uEnv2, rv, rough * 6.).rgb;
#endif
  okoli *= 1.35 * uQa.x; vec3 od = dif * sD, o = c.rgb * amb * (1. - metal * .8) + em + od + sS + ev * okoli * (gF * fb.x + fb.y);
#ifdef LIDE
  { float rim = 1. - gNV; if (uQa.w > 2.5 && uQa.w < 3.5) { /* lesk podél pramenů */ vec3 T = normalize(vec3(0., 1., 0.) - n * n.y + 1e-4); float d = dot(T, normalize(gV + vec3(0., .7, 0.))), band = pow(sqrt(max(0., 1. - d * d)), 60.); o += (c.rgb * 1.6 + .03) * band * (od * .6 + .02) * 2.; } else if (uQa.w > .5 && uQa.w < 1.5) /* tkání prosvítá červená */ o += c.rgb * vec3(.7, .2, .13) * od * (.06 + .3 * rim); else if (uQc.w > .5) /* jemné chloupky látky proti světlu */ o += (c.rgb * .8 + .02) * rim * rim * rim * od * .9; }
#endif
#ifdef LAK
  if (lak > 0.) { float mv = saturate(dot(gM, gV)), fc = .04 + .96 * exp2((-5.55473 * mv - 6.98316) * mv); vec2 fl = lesk(cr, mv); o = o * (1. - lak * fc) + lak * (sC + textureLod(uEnv, reflect(-gV, gM), cr * 6.).rgb * okoli * (.04 * fl.x + fl.y)); }
#endif
  /* neplatné číslo by v obraze svítilo jako černá díra */ if (!(o.r < 60. && o.g < 60. && o.b < 60.)) o = min(c.rgb * uAmb, vec3(60.));
  float fd = length(vR) * uMlh.w * uQb.x; gl_FragColor = vec4(mix(uMlh.rgb, o, exp(-fd * fd)), c.a);
}
`;
X.VERT = VERT; X.FRAG = FRAG; X.PAMET = PAMET; X.LAMP = LAMP; X.POK = POK;

/* ---------- materiály ---------- */
/* Každý materiál má v sv zapsáno, čím se liší: sada okolního světla, sníh, špína, kůže, vlasy. Gfx.mat to vyplní. */
const v2 = () => new T3.Vector2(), v4 = (a, b, c, d) => new T3.Vector4(a, b, c, d), dot = (a, b, c, d) => { const t = new T3.DataTexture(new Uint8Array([a, b, c, d]), 1, 1); t.needsUpdate = true; return t; }, BILA = dot(255, 255, 255, 255), ROVNA = dot(128, 128, 255, 255), CERNA = dot(0, 0, 0, 255);
const UNI = {}; for (const [k, v] of Object.entries({ diffuse: new T3.Color(1, 1, 1), emissive: new T3.Color(0, 0, 0), uAmb: new T3.Color(0, 0, 0), opacity: 1, roughness: 1, metalness: 0, alphaTest: 0, normalScale: v2(), uvTransform: new T3.Matrix3(), map: null, normalMap: null, roughnessMap: null, emissiveMap: null, uQa: v4(1, 0, 0, 0), uQb: v4(1, 0, 0, 0), uQc: v4(1, 0, 0, 0), uPor: null, uTa: null, uTb: null, uA2: 1, tMask: null, uPit: v4(1e6, 1e6, 0, 1), uPitT: null, uWh: v2() })) UNI[k] = { value: v };
T3.ShaderLib.standard = T3.ShaderLib.physical = { uniforms: UNI, vertexShader: VERT, fragmentShader: FRAG };
{ const c0 = T3.MeshStandardMaterial.prototype.copy; T3.MeshStandardMaterial.prototype.copy = function (q) { c0.call(this, q); this.sv = q.sv; return this; }; }
const NIC = { U: { value: new T3.Color(.2, .2, .2) }, ven: 0, env: 0, cap: 0, dirt: 0, keep: null, kind: 0, frost: 1, strip: 0, fuzz: 0, uni: null };
/* obrázek, který ještě není načtený, zastoupí klidná barva */
const obr = (t, nah) => t && t.version > 0 && (!window.Dopredu || Dopredu.mam(t)) ? t : nah;
function hodnoty(u, m) {
  const s = m.sv || NIC, n = obr(m.normalMap, null), q = m.map || n || m.roughnessMap || m.emissiveMap; u.diffuse.value.copy(m.color); u.emissive.value.copy(m.emissive).multiplyScalar(m.emissiveIntensity); u.opacity.value = m.opacity; u.roughness.value = m.roughness; u.metalness.value = m.metalness; u.alphaTest.value = m.alphaTest; u.uAmb.value = s.U.value;
  u.map.value = obr(m.map, BILA); u.normalMap.value = n || ROVNA; if (n) u.normalScale.value.copy(m.normalScale); else u.normalScale.value.set(0, 0); u.roughnessMap.value = obr(m.roughnessMap, BILA); u.emissiveMap.value = obr(m.emissiveMap, BILA); if (q) { if (q.matrixAutoUpdate) q.updateMatrix(); u.uvTransform.value.copy(q.matrix); }
  u.uQa.value.set(m.envMapIntensity, s.cap, s.dirt, s.kind); u.uQb.value.set(m.fog === false ? 0 : 1, m.isMeshPhysicalMaterial ? m.clearcoat : m.side === T3.BackSide ? 1 : 0, s.ven ? m.clearcoatRoughness || 0 : s.env, s.ven ? s.keep ? s.keep.value : 1 : s.shop ? 1 : 0); u.uQc.value.set(s.frost, s.strip, m.bumpMap ? m.bumpScale : 0, s.fuzz);
  if (s.uni) for (const k in s.uni) u[k].value = s.uni[k].value;
}
/* Které rozdíly opravdu potřebují vlastní program. Všechno ostatní se sjednotí, jinak by jich zase byly stovky. */
const NULY = ['envMap', 'envMapMode', 'envMapCubeUVHeight', 'lightMap', 'aoMap', 'matcap', 'emissiveMap', 'bumpMap', 'normalMap', 'objectSpaceNormalMap', 'tangentSpaceNormalMap', 'decodeVideoTexture', 'clearcoat', 'clearcoatMap', 'clearcoatRoughnessMap', 'clearcoatNormalMap', 'iridescence', 'iridescenceMap', 'iridescenceThicknessMap', 'displacementMap', 'roughnessMap', 'metalnessMap', 'specularMap', 'specularIntensityMap', 'specularColorMap', 'opaque', 'gradientMap', 'sheen', 'sheenColorMap', 'sheenRoughnessMap', 'transmission', 'transmissionMap', 'thicknessMap', 'vertexTangents', 'flatShading', 'dithering', 'shadowMapEnabled', 'shadowMapType', 'toneMapping', 'premultipliedAlpha', 'doubleSided', 'flipSided', 'uvsVertexOnly', 'numDirLights', 'numPointLights', 'numSpotLights', 'numSpotLightMaps', 'numRectAreaLights', 'numHemiLights', 'numDirLightShadows', 'numPointLightShadows', 'numSpotLightShadows', 'numSpotLightShadowsWithMaps', 'numClippingPlanes', 'numClipIntersection'];
function norma(p, m, o) {
  for (const k of NULY) p[k] = typeof p[k] === 'number' ? 0 : false; p.outputEncoding = T3.LinearEncoding; p.combine = 0;
  if (m.isMeshStandardMaterial) {
    const s = m.sv || NIC, d = { [s.ven ? 'VEN' : 'UVN']: 1 }; if (o.isSkinnedMesh || s.kind) d.LIDE = 1; else if (m.isMeshPhysicalMaterial || s.dirt) d.LAK = 1; else if (s.zbozi) d.ZBOZI = 1; else if (s.les) d.LES = 1; else if (s.led) d.LED = 1; else if (s.pit) d.VYREZ = 1; else if (m.alphaTest > 0) d.ALFA = 1;
    p.defines = d; p.map = p.alphaMap = p.alphaTest = p.vertexColors = p.vertexAlphas = p.vertexUvs = p.fog = p.useFog = p.fogExp2 = p.sizeAttenuation = false; p.customProgramCacheKey = '';
  } else if (m.isMeshBasicMaterial || m.isSpriteMaterial || m.isPointsMaterial) {
    p.map = p.fog = p.useFog = p.fogExp2 = true; if (m.isMeshBasicMaterial) { p.vertexUvs = true; if (!p.vertexAlphas) p.vertexColors = true; }
  } else if (m.isMeshDepthMaterial) p.fog = p.useFog = p.fogExp2 = false;
  else if (m.isShaderMaterial) p.fogExp2 = !!p.fogExp2;
}

/* ---------- společné hodnoty ---------- */
const D = new Float32Array(PAMET), O = {}; { let o = 0; for (const [k, n] of [['kam', 1], ['slD', 1], ['slC', 1], ['mlh', 1], ['sk', 1], ['sw', 4], ['sc', 4], ['sm', 16], ['lp', LAMP * 4], ['lm', 8], ['gb', POK * 2], ['gs', 1], ['shA', 1], ['shB', 1], ['cabA', 1], ['cabB', 1], ['poc', 1]]) { O[k] = o; o += n * 4; } if (o !== PAMET) throw new Error('blok ' + o); }
const S4 = (o, a, b, c, d) => { D[o] = a; D[o + 1] = b; D[o + 2] = c; D[o + 3] = d; }, V = new T3.Vector3(), Q = new T3.Vector3(), JED = { uSD: 16, uLA: 17, uBt: 18, uEnv: 19, uSN: 20, uSF: 21, uGT: 22, uEnv2: 23 }; let R, gl, ubo, st;
X.snow = { value: 0 }; X.stiny = 0; X.shop = v4(0, 0, 1, 1); X.shopB = v4(0, 0, 0, 0); X.kabA = v4(0, 0, 1, 0); X.kabB = v2(); X.svet = null; X.slunce = null;
/* jedna lampa: místo, dosah, barva, útlum; u kužele směr a okraje */
function lampa(i, l, c, dalka) {
  const o = O.lp + i * 16, e = l.matrixWorld.elements, k = l.intensity; S4(o + 4, c.r * k, c.g * k, c.b * k, l.decay || 0); S4(o + 8, 0, 0, 0, -2); S4(o + 12, -1.5, -1, 0, 0);
  if (l.isDirectionalLight) { V.setFromMatrixPosition(l.matrixWorld).sub(Q.setFromMatrixPosition(l.target.matrixWorld)).normalize().multiplyScalar(4000).add(dalka); S4(o, V.x, V.y, V.z, 0); return; }
  S4(o, e[12], e[13], e[14], l.distance); if (l.isSpotLight) { V.set(e[12], e[13], e[14]).sub(Q.setFromMatrixPosition(l.target.matrixWorld)).normalize(); S4(o + 8, V.x, V.y, V.z, Math.cos(l.angle)); D[o + 12] = Math.cos(l.angle * (1 - l.penumbra)); }
}
/* před kreslením scény: naplní blok a připojí společné obrázky */
function plnit(scene, cam, L) {
  if (!L.length) return; const main = scene === X.svet, e = cam.matrixWorld.elements, U = Stiny.U, f = scene.fog, sl = main ? X.slunce : null; S4(O.kam, e[12], e[13], e[14], 0); const dalka = X.dalka || (X.dalka = new T3.Vector3()); dalka.set(e[12], e[13], e[14]);
  if (sl && sl.intensity > 0) { V.setFromMatrixPosition(sl.matrixWorld).sub(Q.setFromMatrixPosition(sl.target.matrixWorld)).normalize(); S4(O.slD, V.x, V.y, V.z, 1); S4(O.slC, sl.color.r * sl.intensity, sl.color.g * sl.intensity, sl.color.b * sl.intensity, Stiny.mode); } else { S4(O.slD, 0, 1, 0, 0); S4(O.slC, 0, 0, 0, main ? Stiny.mode : 2); }
  if (f) S4(O.mlh, f.color.r, f.color.g, f.color.b, f.density || 0); else S4(O.mlh, 0, 0, 0, 0);
  const k = U.uSK.value; S4(O.sk, k.x, k.y, k.z, 3); for (let i = 0; i < 4; i++) { const w = U.uSW.value[i], c = U.uSC.value[i]; S4(O.sw + i * 4, w.x, w.y, w.z, w.w); S4(O.sc + i * 4, c.x, c.y, c.z, c.w); D.set(U.uSM.value[i].elements, O.sm + i * 16); }
  /* lampy: jen ty, které svítí a jejichž světlo může být vidět */
  let n = 0; for (const l of L) { if (l === sl || main && l.isDirectionalLight || !(l.intensity > .001) || n >= LAMP || l.isHemisphereLight) continue; if (main && l.distance > 0 && V.setFromMatrixPosition(l.matrixWorld).distanceTo(dalka) > l.distance + 70) continue; lampa(n, l, l.color, dalka); const o = O.lp + n * 16 + 12;
    if (main && l.isPointLight && l.drawn && l.stin >= 0 && !Stiny.mode) { D[o + 1] = l.stin; D[o + 2] = l.shadow.camera.near; D[o + 3] = l.shadow.camera.far; }
    else if (l.isSpotLight) { const t = l.map ? 3 : 2, st = main && l.drawn && !Stiny.mode; if (l.map && !st) l.shadow.updateMatrices(l); if (l.map || st) { D[o + 1] = t; D[o + 2] = st ? 1 : 0; D.set(l.shadow.matrix.elements, O.lm + (t - 2) * 16); } } n++; }
  X.stat.lamp = n; const G = Svetlo.U; if (main && G.uGI.value) { const g = G.uGB.value; for (let i = 0; i < POK * 2; i++) S4(O.gb + i * 4, g[i].x, g[i].y, g[i].z, 0); S4(O.gs, G.uGS.value.x, G.uGS.value.y, G.uGN.value, 1); } else S4(O.gs, 0, 0, 0, 0);
  const z = X.shop, y = X.shopB, a = X.kabA, b = X.kabB; S4(O.shA, z.x, z.y, z.z, z.w); S4(O.shB, main ? y.x : 0, y.y, y.z, y.w); S4(O.cabA, a.x, a.y, a.z, a.w); S4(O.cabB, b.x, main ? b.y : 0, 0, 0); S4(O.poc, X.snow.value, n, 0, 0);
  gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, ubo); gl.bufferData(gl.UNIFORM_BUFFER, D, gl.DYNAMIC_DRAW);
  const T = R.textures, bt = (u, tx) => st.bindTexture(gl.TEXTURE_2D, R.properties.get(tx).__webglTexture, gl.TEXTURE0 + u); bt(JED.uSD, U.uSD.value); bt(JED.uLA, Stiny.lampy); if (X.obrazec) T.setTexture2D(obr(X.obrazec, CERNA), JED.uBt); T.setTexture2D(U.uSN.value, JED.uSN); T.setTexture2D(U.uSF.value, JED.uSF); T.setTexture3D(G.uGT.value, JED.uGT); st.bindTexture(gl.TEXTURE_CUBE_MAP, X.okoli.out, gl.TEXTURE0 + JED.uEnvV); st.bindTexture(gl.TEXTURE_CUBE_MAP, X.okoli.flat, gl.TEXTURE0 + JED.uEnv); st.bindTexture(gl.TEXTURE_CUBE_MAP, X.okoli.stairs, gl.TEXTURE0 + JED.uEnv2);
}
JED.uEnvV = 24;
/* nový program: pevná místa společných obrázků a blok hodnot */
function program(p) {
  const i = gl.getUniformBlockIndex(p, 'Scena'); if (i === gl.INVALID_INDEX) return; gl.uniformBlockBinding(p, i, 0); st.useProgram(p); const ven = gl.getUniformLocation(p, 'uSN') !== null; for (const k in JED) { const l = gl.getUniformLocation(p, k); if (l !== null) gl.uniform1i(l, k === 'uEnv' && ven ? JED.uEnvV : JED[k]); }
}
/* okolí pro odlesky: krychle s předem rozmazanými stupni, vyrábí tools/okoli.cjs */
function okoli() {
  X.okoli = {}; const Z = window.OKOLI || {}; for (const k of ['out', 'flat', 'stairs']) { const t = gl.createTexture(); st.bindTexture(gl.TEXTURE_CUBE_MAP, t, gl.TEXTURE0 + JED.uEnv); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    const d = Z[k] ? new Uint32Array(BAJTY(Z[k].d).buffer) : new Uint32Array(6).fill(0x5a0b4168), n = Z[k] ? Z[k].n : 1; let o = 0; for (let s = n, l = 0; s >= 1; s >>= 1, l++) for (let f = 0; f < 6; f++) { gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, l, gl.R11F_G11F_B10F, s, s, 0, gl.RGB, gl.UNSIGNED_INT_10F_11F_11F_REV, d.subarray(o, o + s * s)); o += s * s; } X.okoli[k] = t; }
}
X.init = r => { R = r; gl = R.getContext(); st = R.state; ubo = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, ubo); gl.bufferData(gl.UNIFORM_BUFFER, D, gl.DYNAMIC_DRAW); R.norma = norma; R.hodnoty = hodnoty; R.predKreslenim = plnit; R.naProgram = program; R.bila = BILA; okoli(); };
/* zkouška: hodnoty bloku */ X.dbg = () => ({ D, O, JED }); X.obr = obr;
window.Svit = X;
})();
