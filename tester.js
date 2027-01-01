/* Nástroje pro testery: panel s měřením (F3), pohledy do scény (F4), volná kamera (F6), hlášení (F8) a zkouška výkonu.
   Měří mereni.js, tady se to jen ukazuje. Když je všechno vypnuté, nestojí to žádný čas. */
(function () {
'use strict';
const T3 = THREE, M = Mereni, C = M.C, $ = id => document.getElementById(id), APP = window.BLACKOUT && BLACKOUT.mereni ? BLACKOUT : null, X = { st: 0, pohled: 0, leti: false, jede: null, trva: 0 };
let H = null, scene = null, cam = null, P = null; /* H = co tester potřebuje od hry, plní X.init */
const t = s => Lang.cur === 'en' ? Lang.toEn(s) : s, NF = {}, cis = (v, d) => { d = d || 0; const k = Lang.cur + d; return (NF[k] || (NF[k] = new Intl.NumberFormat(Lang.cur === 'en' ? 'en-GB' : 'cs-CZ', { minimumFractionDigits: d, maximumFractionDigits: d }))).format(v); };
/* věta s číslem uprostřed: místo čísla je v ní § */
const vp = (s, ...v) => { let i = 0; return t(s).replace(/§/g, () => v[i++]); }, mb = v => v < 10 ? cis(v, 1) : cis(v), ms = v => cis(v, 1) + ' ms', esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const MISTA = { byt: 'byt', dum: 'dům', mama: 'u mámy', obchod: 'obchod', venkov: 'vesnice', ulice: 'ulice', jizda: 'jízda autem' }, KVAL = { 1: 'rychlá', 2: 'vyvážená', 3: 'nejvyšší' }, STIN = ['zapnuté', 'zjednodušené', 'vypnuté'];
/* barvy: výpočty hry, kreslení, nahrávání; šedá = nekreslí se. Ověřené i pro barvoslepé. */
const B1 = '#e76624', B2 = '#338ced', B3 = '#00a888', SED = '#7f776b', INK = '#f3eedf';
/* řádky tabulky: část snímku, název a případně druhá část, která se k ní přičte; karta umí změřit jen kreslení */
const RAD = [['pravidla', 'pravidla hry'], ['lide', 'lidé'], ['auta', 'auta a fyzika'], ['dum', 'dům a věci'], ['svet', 'krajina'], ['zvuk', 'zvuk a texty', 'texty'], ['jine', 'ostatní výpočty'], ['stiny', 'stíny'], ['obraz', 'scéna'], ['efekty', 'efekty obrazu'], ['zrcatka', 'zrcátka'], ['nahravani', 'nahrávání', 'stavba']];
const SKUP = M.SEK.map(k => k === 'nahravani' || k === 'stavba' ? 2 : k === 'zrcatka' || k === 'stiny' || k === 'obraz' || k === 'efekty' ? 1 : 0);

/* ---------- souhrny z naměřených snímků ---------- */
function prumer(k) {
  const o = { n: 0, raw: 0, cpu: 0, g: 0, gn: 0, s: new Float64Array(M.n), gs: new Float64Array(M.ng) };
  for (let f = M.fr - 1; f >= 0 && f > M.fr - 1 - k; f--) { const j = f % M.N; if (!M.RAW[j]) continue; o.n++; o.raw += M.RAW[j]; o.cpu += M.CPU[j]; for (let i = 0; i < M.n; i++) o.s[i] += M.SE[j * M.n + i]; if (M.GPU[j] >= 0) { o.gn++; o.g += M.GPU[j]; for (let i = 0; i < M.ng; i++) o.gs[i] += M.GS[j * M.ng + i]; } }
  if (o.n) { o.raw /= o.n; o.cpu /= o.n; for (let i = 0; i < M.n; i++) o.s[i] /= o.n; } if (o.gn) { o.g /= o.gn; for (let i = 0; i < M.ng; i++) o.gs[i] /= o.gn; } else o.g = -1; return o;
}
/* nejhorší setina snímků za poslední čtvrtminutu a nejdelší z nich */
function nejhorsi() { const L = []; for (let f = M.fr - 1, k = 1; k < M.N && f >= 0; f--, k++) { const r = M.RAW[f % M.N]; if (r) L.push(r); } if (!L.length) return null; L.sort((a, b) => b - a); const n = Math.max(1, Math.round(L.length / 100)); let s = 0; for (let i = 0; i < n; i++) s += L[i]; return [1000 * n / s, L[0]]; }
/* co hru právě brzdí: [nadpis, rada] */
function brzda(o) {
  if (!o.n) return ['', '']; if (o.raw < 17.6 && o.raw < M.hz * 1.08) return ['nic, hra stíhá obrazovku', '']; const top = (L, a) => { let b = 0; for (let i = 1; i < L.length; i++) if (L[i] > L[b]) b = i; return t(M.NAZ[M.SEK[b + a]]); };
  if (o.g >= 0 && o.g > o.raw * .8 && o.raw > 9) return [vp('grafická karta: §', top(o.gs, M.KRES)), 'Pomůže nižší grafika v pauze (Esc) nebo vypnuté stíny (F2).']; if (o.cpu > o.raw * .78 && o.raw > 9) return [vp('procesor: §', top(o.s, 0)), 'Karta čeká, až procesor snímek připraví.'];
  if (o.raw < 17.6) return ['nic, hra stíhá obrazovku', '']; if (o.g < 0 && o.cpu < o.raw * .6) return ['nejspíš grafická karta', 'Přesný čas karty tenhle prohlížeč neprozradí.']; return ['nic ve hře, zdržuje prohlížeč nebo jiný program', 'Zkus zavřít ostatní karty a programy.'];
}
/* paměť karty se zjistit nedá, počítá se z velikosti všeho, co v ní hra má */
const V2 = new T3.Vector2();
function pametKarty() {
  const s = Dopredu.stat, [w, h, v] = Gfx.cile(), p = Gfx.R().getDrawingBufferSize(V2), hq = Gfx.q > 1, Q = hq && Gfx.q > 2 ? 2048 : 1024, obraz = w * h * (v ? 12 * v + 12 : 12) + (hq ? w * h * 9.3 : 0) + p.x * p.y * 12, st = Stiny.mode > 1 ? 0 : Q * Q * 28 + 28e6; return { obr: s.karta, tvary: s.tvary, cile: (obraz + st) / 1e6, vse: s.karta + s.tvary + (obraz + st) / 1e6 };
}
/* paměť a procesor z okna hry pro Windows, jednou za vteřinu; HI = průběh paměti */
let app = null, cas0 = null, pc = -1, zjT = 0; const HI = [];
async function zjisti() {
  if (!APP) { const h = M.pamet(); if (h) HI.push(h); if (HI.length > 300) HI.shift(); return; }
  try { const o = await APP.mereni(); if (!o || !o.p) return; if (cas0 && o.cas[1] > cas0[1]) pc = 100 * (1 - (o.cas[0] - cas0[0]) / (o.cas[1] - cas0[1])); cas0 = o.cas; o.hra = o.p.reduce((a, q) => a + q.mb, 0); o.proc = o.p.reduce((a, q) => a + q.cpu, 0); app = o; HI.push(o.hra); if (HI.length > 300) HI.shift(); } catch (e) { /* starší okno hry to ještě neumí */ }
}
/* co hra četla a čte: bajty a skutečně strávený čas (souběžná čtení se počítají jednou) */
function cteni() {
  const o = { disk: [0, 0], sit: [0, 0], ted: null, ceka: 0, pos: null }, I = { disk: [], sit: [] };
  for (const c of CTENI) { if (c.t < 0) { if (performance.now() - c.od < 12e4) { o.ceka++; if (!o.ted || c.n > 0) o.ted = c; } continue; } const k = c.u === 'sit' ? 'sit' : 'disk'; o[k][0] += c.n; I[k].push([c.od, c.od + c.t]); if (!o.pos || c.od + c.t > o.pos.od + o.pos.t) o.pos = c; }
  for (const k in I) { let e = -1; for (const [a, b] of I[k].sort((a, b) => a[0] - b[0])) { if (b <= e) continue; o[k][1] += b - Math.max(a, e); e = b; } } return o;
}

/* ---------- panel ---------- */
let el = null, U = {}, jaz = '', g1 = null, g2 = null, g3 = null, dpr = 1; const pis = (k, v) => { const e = U[k]; if (e && e.tx !== v) { e.tx = v; e.textContent = v; } }, sir = (k, v) => { const e = U[k]; if (e && e.sx !== v) { e.sx = v; e.style.width = v + '%'; } };
function postav() {
  if (!el) { el = document.createElement('div'); el.id = 'tst'; el.setAttribute('data-keep', ''); $('hud').append(el); } jaz = Lang.cur; const r = (k, n) => `<p class="r"><span>${t(n)}</span><b data-k="${k}"></b></p>`, v = X.st > 1;
  el.className = v ? 'vse' : ''; el.innerHTML = `<section><p class="f"><b data-k="fps"></b><span>FPS</span><em data-k="stav"></em></p><p class="d"><span>${t('nejhorší 1 %')} <b data-k="p1"></b></span><span>${t('nejdelší snímek')} <b data-k="mx"></b></span></p><canvas></canvas>
<p class="l"><span><i style="background:${B1}"></i>${t('výpočty')}</span><span><i style="background:${B2}"></i>${t('kreslení')}</span><span><i style="background:${B3}"></i>${t('nahrávání')}</span><span><i class="c"></i>${t('karta')}</span></p>
<p class="b">${t('Brzdí:')} <b data-k="brzdi"></b></p><p class="m" data-k="rada"></p>${v ? '' : `<p class="m" data-k="kratce"></p><p class="m">${t('F3 víc údajů, F4 pohledy, F6 volná kamera, F8 hlášení')}</p>`}
${v ? `<table><tr><th>${t('Kolik času bere')}</th><th>${t('procesor')}</th><th>${t('karta')}</th></tr>${RAD.map(([k, n]) => `<tr><td>${t(n)}</td><td><i data-k="p${k}" style="background:${[B1, B2, B3][SKUP[C[k]]]}"></i><b data-k="c${k}"></b></td><td>${C[k] >= M.KRES ? `<i data-k="q${k}" style="background:${INK}"></i><b data-k="g${k}"></b>` : ''}</td></tr>`).join('')}<tr class="s"><td>${t('celkem')}</td><td><b data-k="cpu"></b></td><td><b data-k="gpu"></b></td></tr></table>
<h3>${t('Paměť')}</h3>${APP ? r('ram', 'RAM hry') + r('rampc', 'RAM počítače') + r('proc', 'Procesor: hra, celý počítač') : r('ram', 'RAM hry')}${r('vram', 'Paměť karty (odhad)')}<p class="m" data-k="vramc"></p><canvas class="h"></canvas><p class="m" data-k="ramv"></p>` : ''}</section>${v ? `<section><h3>${t('Co hra kreslí, pohled shora')}</h3><canvas class="o"></canvas><p class="l"><span><i style="background:${B3}"></i>${t('kreslí se')} <b data-k="n1"></b></span><span><i style="background:${B1}"></i>${t('nahrává se')} <b data-k="n2"></b></span><span><i style="background:${SED}"></i>${t('mimo záběr')} <b data-k="n3"></b></span><span><i style="background:${B2}"></i>${t('schované za zdí')} <b data-k="n4"></b></span></p>
${r('kde', 'Místo')}${r('davky', 'Dávky a trojúhelníky')}${r('davst', 'Z toho stíny navíc')}${r('ceka', 'Čeká na nahrání')}${r('prog', 'Programy karty')}${r('obch', 'Obchody: skutečné, fotky')}${r('kval', 'Grafika a rozlišení')}<h3>${t('Čtení dat')}</h3>${r('disk', 'z disku')}${r('sit', 'ze sítě')}<p class="m" data-k="cte"></p><h3>${t('Poslední záseky')}</h3><ol data-k="zas"></ol><p class="m" data-k="chy"></p><p class="m" data-k="sam"></p><p class="m">${t('F3 zavřít, F4 pohledy, F6 volná kamera, F8 hlášení')}</p></section>` : ''}`;
  U = {}; el.querySelectorAll('[data-k]').forEach(e => { U[e.dataset.k] = e; }); dpr = Math.min(2, devicePixelRatio || 1); const pl = c => { if (!c) return null; c.width = Math.round(c.clientWidth * dpr); c.height = Math.round(c.clientHeight * dpr); return c.getContext('2d'); }; el.hidden = false; const Q = el.querySelectorAll('canvas'); g1 = pl(Q[0]); g2 = pl(Q[1]); g3 = pl(Q[2]);
}
/* sloupec za každý snímek: dole výpočty, pak kreslení a nahrávání, světlá špička je čekání; čára je čas karty */
let vys = 50;
function graf() {
  const g = g1, W = g.canvas.width, V = g.canvas.height, kr = Math.max(1, Math.round(dpr)), n = Math.floor(W / kr), a = M.fr - 1, n0 = Math.max(0, a - n + 1); g.clearRect(0, 0, W, V); let mx = 0; const L = []; for (let f = n0; f <= a; f++) { const r = M.RAW[f % M.N]; if (r) L.push(r); } L.sort((p, q) => p - q); mx = L[L.length * .9 | 0] || 16; const cil = mx < 26 ? 50 : mx < 55 ? 100 : mx < 120 ? 200 : 500; vys = cil; const k = V / vys, R = [[], [], [], []];
  for (let f = n0; f <= a; f++) { const j = f % M.N, r = M.RAW[j]; if (!r) continue; const x = W - (a - f + 1) * kr, s = [0, 0, 0]; for (let i = 0; i < M.n; i++) s[SKUP[i]] += M.SE[j * M.n + i]; let y = V; for (let q = 0; q < 3; q++) { const h = s[q] * k; R[q].push(x, y - h, h); y -= h; } R[3].push(x, V - r * k, Math.max(0, r * k - (V - y))); }
  g.fillStyle = 'rgba(243,238,223,.15)'; for (let i = 0; i < R[3].length; i += 3) g.fillRect(R[3][i], R[3][i + 1], kr, R[3][i + 2]); [B1, B2, B3].forEach((c, q) => { g.fillStyle = c; for (let i = 0; i < R[q].length; i += 3) g.fillRect(R[q][i], R[q][i + 1], kr, R[q][i + 2]); });
  g.strokeStyle = 'rgba(243,238,223,.34)'; g.lineWidth = 1; g.fillStyle = 'rgba(243,238,223,.8)'; g.font = Math.round(10 * dpr) + 'px Asap,"Segoe UI",sans-serif'; for (const [v, x] of [[16.67, '60'], [33.33, '30'], [100, '10']]) { const y = Math.round(V - v * k) + .5; if (y < 4 || v === 16.67 && vys > 200) continue; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.fillText(x, 3, y - 2 * dpr); }
  g.strokeStyle = INK; g.lineWidth = 1.5 * dpr; g.beginPath(); let pero = false; for (let f = n0; f <= a; f++) { const j = f % M.N, v = M.GPU[j]; if (v < 0 || !M.RAW[j]) { if (a - f > 8) pero = false; continue; } const x = W - (a - f + .5) * kr, y = Math.max(1, V - v * k); if (pero) g.lineTo(x, y); else g.moveTo(x, y); pero = true; } g.stroke();
}
function prubeh() {
  const g = g2, W = g.canvas.width, V = g.canvas.height; g.clearRect(0, 0, W, V); if (HI.length < 2) return; let a = Infinity, b = -Infinity; for (const v of HI) { a = Math.min(a, v); b = Math.max(b, v); } const r = Math.max(b - a, b * .06), y = v => V - 2 * dpr - (v - a) / r * (V - 4 * dpr), x = i => W - (HI.length - 1 - i) * W / 299; g.strokeStyle = B2; g.lineWidth = 2 * dpr; g.beginPath(); HI.forEach((v, i) => { if (i) g.lineTo(x(i), y(v)); else g.moveTo(x(i), y(v)); }); g.stroke();
}
const cast = s => { const n = s < 60 ? [s, 's'] : [Math.round(s / 60), 'min']; return vp(n[1] === 's' ? 'před § s' : 'před § min', cis(n[0])); };
/* jedna událost slovy: [kdy, co, proč] */
function udalost(e) {
  const kdy = cast(Math.round((performance.now() - e.t) / 1000)); if (e.k === 'opona') return [kdy, vp('načítání místa § s', cis(e.ms / 1000, 1)), '']; if (e.k === 'kvalita') return [kdy, t('hra změnila kvalitu'), t(KVAL[e.q]) + ', ' + cis(e.r * 100) + ' %']; if (e.k === 'ztrata') return [kdy, t('karta přestala odpovídat'), '']; const D = M.duvody(e).slice(0, 2);
  return [kdy, cis(e.raw) + ' ms', D.length === 1 || D.length && D[0][1] > e.raw * .7 ? duvod(D[0][0]) : D.length ? D.map(q => duvod(q[0]) + ' ' + cis(q[1]) + ' ms').join(', ') : t('důvod není jasný')];
}
const duvod = s => { const i = s.indexOf(': '); return i > 0 && /^jiný/.test(s) ? t(s.slice(0, i)) + s.slice(i) : t(s); };
function cisla() {
  const o = prumer(60), n = o.raw ? 1000 / o.raw : 0; pis('fps', n ? cis(n) : '–'); pis('stav', !n ? '' : t(n >= 50 ? 'plynulé' : n >= 30 ? 'ujde to' : 'trhá se')); U.stav.className = n >= 50 ? 'ok' : n >= 30 ? 'uj' : 'no'; const B = brzda(prumer(20)); pis('brzdi', t(B[0])); pis('rada', t(B[1]));
  if (X.st < 2) { const c = pametKarty(); pis('kratce', vp('RAM hry § MB, paměť karty asi § MB', HI.length ? cis(HI[HI.length - 1]) : '?', cis(c.vse)) + (Dopredu.stat.ceka ? ', ' + vp('nahrává se § věcí', Dopredu.stat.ceka) : '')); return; }
  const mx = Math.max(4, o.raw); for (const [k, , a] of RAD) { const v = o.s[C[k]] + (a ? o.s[C[a]] : 0); pis('c' + k, v < .05 ? '0' : cis(v, 1)); sir('p' + k, Math.min(100, Math.round(v / mx * 100))); if (C[k] >= M.KRES) { const q = o.g < 0 ? -1 : o.gs[C[k] - M.KRES]; pis('g' + k, q < 0 ? '–' : q < .05 ? '0' : cis(q, 1)); sir('q' + k, q < 0 ? 0 : Math.min(100, Math.round(q / mx * 100))); } } pis('cpu', ms(o.cpu)); pis('gpu', o.g < 0 ? '–' : ms(o.g));
}
function udaje() {
  const q = nejhorsi(); pis('p1', q ? cis(q[0]) + ' FPS' : '–'); pis('mx', q ? cis(q[1]) + ' ms' : '–'); if (X.st < 2) return; const k = pametKarty(), h = HI[HI.length - 1];
  pis('ram', !h ? t('prohlížeč neprozradí') : (APP ? cis(h) : M.presna() || HI.length < 12 ? cis(h) : '~' + cis(h)) + ' MB'); if (APP && app) { pis('rampc', vp('§ z § GB', cis((app.ram - app.volno) / 1024, 1), cis(app.ram / 1024, 1))); pis('proc', cis(app.proc) + ' %, ' + (pc < 0 ? '–' : cis(pc) + ' %')); }
  pis('vram', cis(k.vse) + ' MB'); pis('vramc', vp('obrázky §, tvary §, obraz a stíny §', cis(k.obr), cis(k.tvary), cis(k.cile))); if (HI.length > 20) { const z = h - HI[0], s = HI.length; pis('ramv', vp('RAM za § min: §', cis(s / 60, 1), (z < 0 ? '−' : '+') + cis(Math.abs(z)) + ' MB')); } prubeh();
  const c = cteni(), ry = a => a[0] ? cis(a[0] / 1e6) + ' MB, ' + cis(a[0] / 1e3 / Math.max(1, a[1])) + ' MB/s' : '0 MB'; pis('disk', ry(c.disk)); pis('sit', ry(c.sit)); pis('cte', c.ted ? vp('teď čte §', c.ted.f + (c.ted.z ? ' (' + cis(c.ted.n / 1e6) + '/' + cis(c.ted.z / 1e6) + ' MB)' : '')) + (c.ceka > 1 ? ' + ' + (c.ceka - 1) : '') : c.pos ? vp('naposledy §', c.pos.f + ', ' + mb(c.pos.n / 1e6) + ' MB, ' + cis(c.pos.t / 1000, 1) + ' s') : '');
  const S = H.S, D = Dopredu.stat, R = Gfx.R(), p = Gfx.R().getDrawingBufferSize(V2), ST = Prodejny.ST; let sk = 0, fo = 0; for (const s in ST) if (ST[s].vn) sk++; else if (Vykladni.V && (Vykladni.V[s] || []).some(q => q.m.visible)) fo++;
  const patro = window.Dum && Dum.tu ? ', ' + vp('patro §', Dum.tu.i) : ''; pis('kde', t(MISTA[M.misto()] || '–') + patro + ' (' + [P.x, P.y, P.z].map(v => cis(v)).join('; ') + ')'); pis('davky', cis(M.volani) + ', ' + vp('§ tis.', cis(M.troj / 1000))); pis('davst', cis(Stiny.stat.draws || 0) + ', ' + vp('§ tis.', cis((Stiny.stat.tri || 0) / 1000))); pis('ceka', cis(D.ceka) + (Dopredu.chybi ? ', ' + vp('v záběru chybí §', Dopredu.chybi) : '')); pis('prog', R.info.programs.length + (Dopredu.chybiP ? ', ' + vp('připravuje se §', Dopredu.chybiP) : '')); pis('obch', sk + ', ' + fo); pis('kval', t(KVAL[Gfx.q]) + ', ' + Math.round(p.x * Gfx.mer) + '×' + Math.round(p.y * Gfx.mer) + (H.auto() ? '' : ', ' + t('pevně')));
  const Z = M.LOG.slice(-4).reverse().map(udalost), zs = JSON.stringify(Z); if (U.zas.tx !== zs) { U.zas.tx = zs; U.zas.innerHTML = Z.map(([a, b, d]) => `<li><span>${esc(a)}</span><b>${esc(b)}</b> ${esc(d)}</li>`).join('') || `<li>${esc(t('zatím žádný'))}</li>`; }
  const ch = M.chyby.reduce((a, e) => a + e.n, 0); pis('chy', ch ? vp('Chyby v programu: §. Hlášení (F8) je uloží.', ch) : ''); pis('sam', vp('Samotné měření bere § ms z každého snímku.', cis(X.trva, 2)) + (X.pohled ? ' ' + t('Se zapnutým pohledem F4 čísla neodpovídají hře.') : ''));
}

/* ---------- mapka shora ---------- */
/* ZN: věc nejvýš ve scéně -> 1 kreslí se, 2 čeká na nahrání; zjišťuje se jen ve snímku, ze kterého se mapka maluje */
let ZN = null, tvar0 = null; const vrch = o => { while (o.parent && o.parent !== scene) o = o.parent; return o; };
function sleduj() { const R = Gfx.R(); if (tvar0) return; ZN = new Map(); tvar0 = R.tvar; R.tvar = (o, f) => { const v = tvar0(o, f); if (v) { const p = vrch(o); if (ZN.get(p) !== 2) ZN.set(p, 1); } else if (o.geometry.naKarte !== true) ZN.set(vrch(o), 2); return v; }; }
function dosleduj() { if (tvar0) { Gfx.R().tvar = tvar0; tvar0 = null; } }
function mapka() {
  const g = g3, W = g.canvas.width, V = g.canvas.height, m = cam.matrixWorld.elements, cx = m[12], cz = m[14], K = Mista.K, uv = K === 'byt' || K === 'dum' || K === 'mama', D = uv ? 15 : H.S.car && H.S.car.in ? 170 : K === 'obch' ? 34 : 60, k = V * .66 / D, x0 = W / 2, y0 = V * .7; let fx = -m[8], fz = -m[10]; const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l; const px = (x, z) => x0 + ((z - cz) * fx - (x - cx) * fz) * k, py = (x, z) => y0 - ((x - cx) * fx + (z - cz) * fz) * k, rect = (x, z, a, c) => { g.moveTo(px(x - a, z - c), py(x - a, z - c)); g.lineTo(px(x + a, z - c), py(x + a, z - c)); g.lineTo(px(x + a, z + c), py(x + a, z + c)); g.lineTo(px(x - a, z + c), py(x - a, z + c)); g.closePath(); };
  g.clearRect(0, 0, W, V); const u = Math.atan(Math.tan(cam.fov * .008727) * cam.aspect), r = V * 1.2; g.fillStyle = 'rgba(243,238,223,.1)'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 - Math.sin(u) * r, y0 - Math.cos(u) * r); g.lineTo(x0 + Math.sin(u) * r, y0 - Math.cos(u) * r); g.fill();
  g.fillStyle = 'rgba(120,108,92,.34)'; g.beginPath(); for (const b of Mista.dbg().DOMY || []) if (Math.abs((b[0] + b[2]) / 2 - cx) < D * 2.4 && Math.abs((b[1] + b[3]) / 2 - cz) < D * 2.4) rect((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, (b[2] - b[0]) / 2, (b[3] - b[1]) / 2); g.fill();
  const N = [0, 0, 0, 0], Q = [[], [], [], []], O = [[], [], [], []]; for (const o of scene.children) { const e = o.userData.cu; if (!e || e.r < 0 || !o.visible || o.isLight || !o.children.length && !o.geometry) continue; const z = ZN.get(o), s = z === 2 ? 1 : z === 1 ? 0 : e.h ? 3 : 2; N[s]++; const x = o.position.x + e.x, y = o.position.y + e.y, w = o.position.z + e.z; /* terén a silnice by mapku jen zaplnily čarami */ if (Math.max(e.a, e.c) > 30 || uv && Math.abs(y - m[13]) > 2.6 && e.r < 6) continue; if (Math.abs(x - cx) > D * 1.6 + e.r || Math.abs(w - cz) > D * 1.6 + e.r) continue; (e.r * k > 9 * dpr ? O : Q)[s].push(x, w, e.a || e.r, e.c || e.r); }
  const B = [B3, B1, SED, B2]; for (const s of [2, 3, 0, 1]) { g.strokeStyle = g.fillStyle = B[s]; g.globalAlpha = s > 1 ? .75 : 1; g.lineWidth = dpr * (s < 2 ? 1.5 : 1); g.beginPath(); for (let i = 0; i < O[s].length; i += 4) rect(O[s][i], O[s][i + 1], O[s][i + 2], O[s][i + 3]); g.stroke(); for (let i = 0; i < Q[s].length; i += 4) { const a = Math.max(2.5 * dpr, Math.min(8 * dpr, Math.max(Q[s][i + 2], Q[s][i + 3]) * 2 * k)); g.fillRect(px(Q[s][i], Q[s][i + 1]) - a / 2, py(Q[s][i], Q[s][i + 1]) - a / 2, a, a); } } g.globalAlpha = 1;
  g.fillStyle = INK; g.beginPath(); g.moveTo(x0, y0 - 7 * dpr); g.lineTo(x0 + 5 * dpr, y0 + 5 * dpr); g.lineTo(x0 - 5 * dpr, y0 + 5 * dpr); g.fill(); g.fillStyle = 'rgba(243,238,223,.7)'; g.font = Math.round(10 * dpr) + 'px Asap,"Segoe UI",sans-serif'; g.fillText(vp('§ m', Math.round(W / k)), 5 * dpr, V - 5 * dpr); N.forEach((v, i) => pis('n' + (i + 1), cis(v)));
}

/* ---------- pohledy ve scéně (F4) ---------- */
const VS = 'varying vec3 vP;\n#include <common>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\nvoid main(){\n#include <begin_vertex>\n#include <morphtarget_vertex>\n#include <skinbase_vertex>\n#include <skinning_vertex>\n#include <project_vertex>\nvP=mvPosition.xyz;}', FS = 'uniform vec3 c;varying vec3 vP;void main(){vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));gl_FragColor=vec4(c*min(1.,.4+.56*abs(n.z)+.14*abs(n.y)),1.);}';
const lat = (c, o) => new T3.ShaderMaterial(Object.assign({ uniforms: { c: { value: new T3.Color(c) } }, vertexShader: VS, fragmentShader: FS, side: T3.DoubleSide, fog: false }, o)), CHLAD = ['#338ced', '#00a888', '#d2a017', '#e76624', '#e0343c'];
const PL = [null,
  { n: 'Podrobnost tvarů', b: ['#e76624', '#d2a017', '#00a888', '#338ced', '#9887ef', '#8a8378'], l: ['plný tvar', 'střední', 'hrubý', 'nejhrubší', 'obrázek nebo zástupce', 'má jen jeden tvar'] },
  { n: 'Hustota trojúhelníků', b: CHLAD, l: ['řídké', '', 'přiměřené', '', 'zbytečně husté'] },
  { n: 'Velikost obrázků', b: ['#00a888', '#338ced', '#e76624', '#9887ef', '#e0343c', '#8a8378'], l: ['velikost sedí', 'větší, než je potřeba', 'menší, než je potřeba', 'víc bodů předloha nemá', 'ještě se nahrává', 'jen barva bez obrázku'] },
  { n: 'Kolikrát se bod kreslí', b: ['#241008', '#6e3218', '#b75328', '#ffa04a'], l: ['jednou', 'třikrát', 'pětkrát', 'osmkrát a víc'], p: 1 },
  { n: 'Drátěný model', b: ['#e76624', '#d2a017', '#00a888', '#338ced', '#9887ef', '#8a8378'], l: ['plný tvar', 'střední', 'hrubý', 'nejhrubší', 'obrázek nebo zástupce', 'má jen jeden tvar'], w: 1 }];
let NIC = null, CERV = null, leg = null; const HMAT = new WeakMap(), SF = new T3.Sphere(), VV = new T3.Vector3(), zast = () => { const s = new Set(); for (const q of Lod.dal) q.m.traverse(o => s.add(o)); return s; };
const pocet = o => { const g = o.geometry, n = Array.isArray(o.material) && g.groups.length ? g.groups.reduce((a, q) => a + q.count, 0) : g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0; return n / 3; };
let ZAS = null; /* třída věci v pohledu v: číslo barvy, nebo -1 = nekreslit */
function trida(o, v) {
  const a = Array.isArray(o.material) ? o.material[0] : o.material; if (!a) return -1; if (v === 1 || v === 5) { if (/^vyloha_/.test(o.name) || ZAS.has(o)) return 4; if (a.transparent || !a.depthWrite || a.colorWrite === false) return -1; const l = o.geometry.index && Lod.levels(o.geometry); return l ? Math.min(3, l.indexOf(o.geometry)) : 5; }
  if (a.transparent && !/^vyloha_/.test(o.name) || !a.depthWrite || a.colorWrite === false) return -1;
  if (v === 2) { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); SF.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); const d = Math.max(.3, (o.isSkinnedMesh ? VV.setFromMatrixPosition(o.matrixWorld) : SF.center).distanceTo(cam.position) - (o.isSkinnedMesh ? .4 : SF.radius)), r = (o.isSkinnedMesh ? .8 : SF.radius) * innerHeight / (2 * Math.tan(cam.fov * .008727) * d), q = pocet(o) / (3.14 * r * r); return q < .01 ? 0 : q < .04 ? 1 : q < .15 ? 2 : q < .6 ? 3 : 4; }
  const q = Dopredu.obrazek(o); if (!q) return 5; const [st, ma, n, max] = q; return st !== 3 ? 4 : ma < n * .7 ? (ma < max ? 2 : 3) : ma > n * 2.8 && ma > 256 ? 1 : 0;
}
/* kreslí scénu v barvách pohledu; materiály se vymění jen na dobu kreslení */
function kresli(R, sc, c) {
  const v = X.pohled, p = PL[v], L = [], pz = sc.background, ml = sc.fog, ov = sc.overrideMaterial; NIC = NIC || lat('#000', { visible: false }); ZAS = zast();
  const vse = X.leti && L0.vse, cizi = o => vse && !L0.jen.has(o) && !L0.nase.has(o), dej = (o, m) => { L.push(o, o.material); o.material = m; };
  sc.traverseVisible(o => { if (!o.isMesh) { if (v && v !== 4 && (o.isSprite || o.isPoints || o.isLine && !(L0 && L0.nase.has(o)))) dej(o, NIC); return; } if (L0 && L0.nase.has(o)) return; if (cizi(o)) { const a = Array.isArray(o.material) ? o.material[0] : o.material; return dej(o, a && !a.transparent && a.depthWrite && o.geometry.naKarte === true && Lod.dal.every(q => q.m !== o) ? CERV : NIC); } if (!v || v === 4) return; let h = HMAT.get(o); if (!h || h[1] !== v || h[2] !== o.geometry || (o.id + cas) % 24 === 0) HMAT.set(o, h = [trida(o, v), v, o.geometry]); dej(o, h[0] < 0 ? NIC : p.m[h[0]]); });
  if (v) { sc.background = p.poz || (p.poz = new T3.Color(v === 4 ? 0x000000 : 0x17130f)); sc.fog = null; if (v === 4) sc.overrideMaterial = p.m[0]; } try { R.render(sc, c); } finally { for (let i = 0; i < L.length; i += 2) L[i].material = L[i + 1]; sc.background = pz; sc.fog = ml; sc.overrideMaterial = ov; }
}
let cas = 0, syr = null;
/* programy pohledů se nejdřív přeloží, teprve pak se pohled ukáže; hra mezitím běží dál */
function latky(v) {
  const p = PL[v]; if (!p.m) p.m = p.p ? [lat('#241008', { blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneFactor, blendEquation: T3.AddEquation, depthWrite: true, transparent: false, fragmentShader: 'uniform vec3 c;varying vec3 vP;void main(){gl_FragColor=vec4(c,1.);}' })] : p.b.map(c => lat(c, { wireframe: !!p.w }));
  syr = syr || new T3.ShaderMaterial({ uniforms: { tC: { value: null } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D tC;varying vec2 vUv;void main(){gl_FragColor=vec4(texture2D(tC,vUv).rgb,1.);}', depthTest: false, depthWrite: false, toneMapped: false }); return [p.m[0], syr];
}
function ukazky() { let a = null, b = null, c = null, d = null; scene.traverse(o => { if (!o.isMesh || !o.geometry.attributes.position) return; if (o.isInstancedMesh) b = b || o; else if (o.isSkinnedMesh) { if (o.geometry.morphAttributes.position) d = d || o; else c = c || o; } else a = a || o; }); return [a, b, c, d].filter(Boolean); }
function pripravPohled(v, po) { const L = latky(v), U0 = ukazky(), Pr = new Set(), od = performance.now(); for (const m of L) for (const o of m === syr ? U0.slice(0, 1) : U0) try { Pr.add(Gfx.zadej(m, o, scene)); } catch (e) { console.error(e); } const ceka = () => { if ([...Pr].every(p => p.jeHotovy()) || performance.now() - od > 8000) po(); else setTimeout(ceka, 30); }; ceka(); }
function legenda(txt) { if (!leg) { leg = document.createElement('div'); leg.id = 'tleg'; leg.setAttribute('data-keep', ''); $('hud').append(leg); } leg.hidden = !txt; if (txt) leg.innerHTML = txt; }
function popis() {
  const p = PL[X.pohled], a = p ? `<b>${esc(t(p.n))}</b><p>${p.b.map((c, i) => `<span><i style="background:${c}"></i>${esc(t(p.l[i]))}</span>`).join('')}</p>` : ''; legenda(X.jede ? X.zkText() : X.leti ? `<b>${esc(t('Volná kamera, čas ve hře stojí'))}</b><p>${esc(t('W A S D let, mezerník nahoru, C dolů, Shift rychleji, X ukáže i to, co hra vynechala, F6 zpět'))}</p>${L0.vse ? `<p><span><i style="background:#e0343c"></i>${esc(t('hra to teď nekreslí, i když to má nahrané'))}</span></p>` : ''}${a}` : p ? a + `<p>${esc(t('F4 další pohled'))}</p>` : '');
}
function nastavKresli() { const v = X.pohled; Gfx.kresli = v || X.leti && L0.vse ? kresli : null; Gfx.syr = v ? syr : null; }
let chystam = false; X.dalsiPohled = k => { if (chystam) return; const v = k === undefined ? (X.pohled + 1) % PL.length : k; if (!v) { X.pohled = 0; nastavKresli(); popis(); return; } chystam = true; pripravPohled(v, () => { chystam = false; X.pohled = v; nastavKresli(); popis(); }); };

/* ---------- volná kamera (F6) ---------- */
let L0 = null; const kl = {}, NS = new T3.Vector3();
/* věci, které ve scéně ukazují hráče a jeho zorné pole */
function znacky() {
  const g = new T3.Group(), b = new T3.MeshBasicMaterial({ color: 0xffb45c }), u = Math.tan(cam.fov * .008727), w = u * cam.aspect, D = Mista.K === 'ven' ? 46 : 9, K = [[-w, u], [w, u], [w, -u], [-w, -u]].map(([x, y]) => NS.set(x * D, y * D, -D).applyMatrix4(cam.matrixWorld).clone()), o = cam.position.clone(), B = []; K.forEach((q, i) => B.push(o, q, q, K[(i + 1) % 4])); const c = new T3.LineSegments(new T3.BufferGeometry().setFromPoints(B), new T3.LineBasicMaterial({ color: 0xffb45c, fog: false })), h = new T3.Mesh(new T3.SphereGeometry(.13, 16, 12), b), t1 = new T3.Mesh(new T3.CylinderGeometry(.13, .19, 1.15, 14), b); h.position.copy(o); t1.position.set(o.x, o.y - .78, o.z); c.frustumCulled = false; g.add(c, h, t1); return g;
}
X.vzlet = () => {
  if (H.mode() !== 'play' || X.jede || L0) return; dosleduj(); const R = Gfx.R(), b0 = Gfx.before, jen = new Set(), f0 = R.tvar; Gfx.before = null; Gfx.kresli = null; R.tvar = (o, f) => { const v = f0(o, f); if (v) jen.add(o); return v; }; Gfx.render(scene, cam); R.tvar = f0;
  L0 = { jen, f0, b0, vse: false, on: Dopredu.on, auto: R.shadowMap.autoUpdate, yaw: cam.rotation.y, pitch: cam.rotation.x, pos: cam.position.clone(), z: znacky(), nase: new Set(), deti: cam.children.filter(c => c.visible && !c.isLight) }; L0.z.traverse(o => L0.nase.add(o)); L0.deti.forEach(c => { c.visible = false; }); scene.add(L0.z); CERV = CERV || lat('#e0343c');
  Lod.mraz = L0.pos; R.shadowMap.autoUpdate = false; Dopredu.on = false; R.tvar = o => jen.has(o) || L0.nase.has(o) || L0.vse && o.geometry.naKarte === true; for (const k in kl) kl[k] = false; X.leti = true; $('hud').classList.add('let'); nastavKresli(); popis();
};
X.pristan = () => { if (!L0) return; const R = Gfx.R(); R.tvar = L0.f0; Gfx.before = L0.b0; Lod.mraz = null; Lod.vse = false; Lod.znovu(); R.shadowMap.autoUpdate = L0.auto; Dopredu.on = L0.on; L0.deti.forEach(c => { c.visible = true; }); scene.remove(L0.z); L0.z.traverse(o => { if (o.geometry) o.geometry.dispose(); }); cam.position.copy(L0.pos); cam.rotation.set(L0.pitch, L0.yaw, 0); L0 = null; X.leti = false; $('hud').classList.remove('let'); nastavKresli(); popis(); };
X.krok = dt => {
  if (H.mode() !== 'play') return X.pristan(); const v = (kl.ShiftLeft || kl.ShiftRight ? 34 : 7) * dt, a = (kl.KeyW || kl.ArrowUp ? 1 : 0) - (kl.KeyS || kl.ArrowDown ? 1 : 0), b = (kl.KeyD || kl.ArrowRight ? 1 : 0) - (kl.KeyA || kl.ArrowLeft ? 1 : 0), c = (kl.Space ? 1 : 0) - (kl.KeyC || kl.ControlLeft ? 1 : 0); cam.rotation.set(L0.p1 === undefined ? L0.pitch : L0.p1, L0.y1 === undefined ? L0.yaw : L0.y1, 0); NS.set(b, 0, -a).applyEuler(cam.rotation); NS.y += c; cam.position.addScaledVector(NS, v); cam.position.y = Math.max(-5, Math.min(400, cam.position.y)); cam.updateMatrixWorld(); Gfx.render(scene, cam);
};

/* ---------- klávesy ---------- */
addEventListener('keydown', e => {
  if (!H) return; const m = H.mode(), F = /^F[3468]$/.test(e.code) && !e.ctrlKey && !e.altKey; if (X.jede) { if (e.code === 'Escape') X.konecZkousky(true); if (!F && !/^F\d/.test(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); } if (e.code !== 'F3') return; }
  if (F) { e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; if (e.code === 'F8') return X.hlaseni(); if (m !== 'play') return; if (e.code === 'F3') X.panel((X.st + 1) % 3); else if (e.code === 'F4') X.dalsiPohled(); else if (X.leti) X.pristan(); else X.vzlet(); return; }
  if (X.leti && e.code !== 'Escape' && !/^F\d/.test(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); if (e.code === 'KeyX' && !e.repeat) { L0.vse = !L0.vse; Lod.vse = L0.vse; nastavKresli(); popis(); } else kl[e.code] = true; }
}, true);
addEventListener('keyup', e => { kl[e.code] = false; }, true); addEventListener('blur', () => { for (const k in kl) kl[k] = false; });
addEventListener('mousemove', e => { if (!X.leti && !X.jede) return; e.stopImmediatePropagation(); if (X.leti && document.pointerLockElement) { L0.y1 = (L0.y1 === undefined ? L0.yaw : L0.y1) - e.movementX * .0022; L0.p1 = Math.max(-1.55, Math.min(1.55, (L0.p1 === undefined ? L0.pitch : L0.p1) - e.movementY * .0022)); } }, true);
for (const k of ['mousedown', 'mouseup', 'wheel']) addEventListener(k, e => { if ((X.leti || X.jede) && e.target === $('view')) e.stopImmediatePropagation(); }, { capture: true, passive: true });
X.panel = st => { X.st = st; try { localStorage.setItem('blackout-f3', String(st)); } catch (e) { /* bez ukládání */ } M.karta(st > 0 || !!X.jede); $('hud').classList.toggle('tst', st > 0); $('hud').classList.toggle('tst2', st > 1); dosleduj(); if (!st) { if (el) { el.hidden = true; el.innerHTML = ''; } return; } postav(); zjisti(); cisla(); udaje(); };

/* ---------- každý snímek ---------- */
/* každý snímek nejvýš jedna práce, vždycky ta, která čeká nejdéle: [po kolika ms, co, kdy naposledy, od jakého panelu] */
const PRACE = [[90, graf, 0, 1], [330, cisla, 0, 1], [200, sleduj, 0, 2], [1000, udaje, 0, 1]]; let soucet = 0, pocetT = 0, trT = 0;
X.kazdy = now => {
  cas++; if (X.po && H.mode() === 'play' && !X.jede) { X.panel(X.po); X.po = 0; } if (X.jede) X.zkKazdy(); X.prubezne(now); if (now - zjT > 1000) { zjT = now; if (X.st || X.jede) zjisti(); } if (!X.st || X.leti) return; const t0 = performance.now(); if (jaz !== Lang.cur) { postav(); popis(); }
  if (tvar0) { dosleduj(); if (g3) mapka(); } else { let b = null, m = 1; for (const q of PRACE) { const v = (now - q[2]) / q[0]; if (X.st >= q[3] && v > m) { m = v; b = q; } } if (b) { b[2] = now; b[1](); } }
  soucet += performance.now() - t0; if (++pocetT > 40 || now - trT > 2000) { X.trva = soucet / pocetT; soucet = pocetT = 0; trT = now; }
};
X.init = h => { H = h; scene = h.scene; cam = h.cam; P = h.P; M.obal(); };
/* společné s hlaseni.js */ X.pom = { t, cis, vp, ms, mb, esc, MISTA, KVAL, STIN, prumer, nejhorsi, brzda, pametKarty, cteni, udalost, duvod, legenda, popis, get app() { return app; }, get HI() { return HI; }, get H() { return H; }, get pc() { return pc; }, APP, pocet, barvy: [B1, B2, B3, INK, SED] };
window.Tester = X;
})();
