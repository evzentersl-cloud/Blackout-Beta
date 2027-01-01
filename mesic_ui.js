/* Obrazovky měsíční varianty: rozpis proudu, přídělový lístek, plán dne a stránka deníku.
   Pravidla jsou v mesic.js a mesic_deje.js, tady se jen kreslí a kliká. */
(function () {
'use strict';
const X = {}, $ = id => document.getElementById(id), esc = s => String(s === undefined ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), n0 = x => String(Math.round(x)), n1 = x => (Math.round(x * 10) / 10).toString().replace('.', ',').replace('-', '−'), cl = (x, a, b) => Math.max(a, Math.min(b, x));
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${(window.IKONY || {})[n] || ''}</svg>`, DNE = ['pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota', 'neděle'], den = d => DNE[d % 7], ZK = ['po', 'út', 'st', 'čt', 'pá', 'so', 'ne'];
let B = null; X.init = b => { B = b; };
const cas = h => h % 1 ? Mesic.hhmm(h) : String(h);
/* list papíru přes obrazovku; zavírá ho klávesa Esc stejně jako rozpis domu */
function list(cls, html) { B.zavri(); B.rezim('plan'); $('panel').innerHTML = `<div class="sheet plan ${cls}">${html}</div>`; $('panel').hidden = false; $('panel').scrollTop = 0; }
const prekresli = (html, f) => { const e = $('panel').firstChild; e.innerHTML = html; if (f) { const b = e.querySelector(f); if (b) b.focus({ preventScroll: true }); } };
const dopln = (q, f) => { for (const b of $('panel').querySelectorAll(q)) b.onclick = () => f(b.dataset, b); };

/* ================== rozpis dodávek proudu ================== */
const SPI = { sv: 'lamp', led: 'refrigerator', nab: 'plug-zap', konv: 'cooking-pot', topi: 'heater', fen: 'wind' };
const osa = () => [6, 8, 10, 12, 14, 16, 18, 20, 22].map(h => `<i style="left:${(h - 6) / 16 * 100}%">${h}</i>`).join('');
function rozpisHtml() {
  const S = B.S, M = Mesic, d = Sim.day(S), h = Sim.hour(S), q = S.mes, dnes = M.radek(d, 2), D = dnes.length ? d : d < M.OST ? M.OST : d, kdy = D === d ? 'Dnes' : 'Zítra', L = [];
  for (let e = Math.max(d, M.OST); e < 30 && L.length < 7; e++) L.push([e, M.radek(e, 2)]);
  const w = Object.keys(M.SP).reduce((a, k) => a + (q.sp[k] && M.lze(S, k) ? M.SP[k][1] : 0), 0), moc = w > M.LIM, na = dnes.find(([a, b]) => h < b && h >= a);
  const rad = 'ABCDEFGH'.split('').map((g, i) => `<li class="${i === 2 ? 'my' : ''}"><b>${g}</b><div>${M.radek(D, i).map(([a, b]) => `<em style="left:${(a - 6) / 16 * 100}%;width:${(b - a) / 16 * 100}%">${cas(a)}–${cas(b)}</em>`).join('')}</div></li>`).join('');
  return `<header><h1>Rozpis dodávek proudu</h1><p>${d < M.OST ? 'První proud po skupinách má jít od šestnáctého dne.' : d < 26 ? 'Proud se posílá po skupinách, protože ho je v síti jen kousek. Rozpis je plán, ne slib.' : 'Omezení končí. Proud jde všem najednou, jen v noci se ještě vypíná.'} Náš dům je skupina C.</p></header>
  <div class="pl"><div><h2>${D === d ? kdy : D === d + 1 ? 'Zítra' : 'První den dodávek'}, ${den(D)}, ${D}. den</h2>
  <div class="prm"><ol class="osa">${osa()}</ol><ol>${rad}</ol>${D === d && h > 6 && h < 22 ? `<span class="ted" style="--k:${(h - 6) / 16}"><small>teď</small></span>` : ''}</div>
  <h2>Kdy půjde u nás</h2><ol class="prd7">${L.map(([e, o]) => `<li class="${e === d ? 'dn' : ''} ${o.length ? '' : 'nic'}"><small>${den(e)}</small><b>${o.length ? o.map(([a, b]) => cas(a) + '–' + cas(b)).join('<br>') : 'nic'}</b><small>${e}. den</small></li>`).join('')}</ol></div>
  <aside><h2>Co se zapne samo</h2><ul class="spo">${Object.keys(M.SP).filter(k => M.lze(S, k)).map(k => `<li><button data-sp="${k}" aria-pressed="${!!q.sp[k]}">${ic(SPI[k])}<b>${esc(M.SP[k][0])}</b><span>${M.SP[k][1]} W</span></button></li>`).join('')}</ul>
  <div class="prik ${moc ? 'moc' : ''}"><em><i style="width:${cl(w / 30, 1, 100)}%"></i><u style="left:${M.LIM / 30}%"></u></em><strong>${n0(w)} W</strong></div>
  <p>${moc ? 'Tohle je moc. Povolený je jeden kilowatt a takhle může vypadnout jistič celému domu.' : 'Povolený je jeden kilowatt na byt. Tohle se do něj vejde.'}</p>
  <p>${q.rez === 1 && dnes.length ? `Vařit může každé patro dvacet minut. My jsme na řadě od ${M.hhmm(dnes[0][1] - 1 / 3)} do ${M.hhmm(dnes[0][1])}.` : 'Sporák a pračka se pouštějí ručně. Berou skoro dva kilowatty.'}${na ? ' Právě teď proud jít má.' : ''}</p>
  <button id="rzx" class="big">Zavřít</button></aside></div>`;
}
X.rozpis = () => { const S = B.S; if (!S.mes) return; S.mes.planv = 1; list('prd', rozpisHtml()); const dr = f => { if (f) prekresli(rozpisHtml(), f); dopln('[data-sp]', q => { S.mes.sp[q.sp] = S.mes.sp[q.sp] ? 0 : 1; B.zvuk('click'); dr(`[data-sp="${q.sp}"]`); }); $('rzx').onclick = B.zpet; }; dr(); };

/* ================== přídělový lístek ================== */
let lt = 0;
X.listek = nove => {
  const S = B.S, L = S.mes && S.mes.lis; if (!L) return; let e = $('listek'); if (!e) { e = document.createElement('div'); e.id = 'listek'; $('hud').appendChild(e); } const d = Sim.day(S);
  e.innerHTML = `<header><b>PŘÍDĚLOVÝ LÍSTEK</b><span>byt 6E, dům skupina C</span></header><ol>${Array.from({ length: 18 }, (_, i) => i + 10).map(k => `<li class="${L[k] ? 'dira' + (k === d && nove ? ' cvak' : '') : k < d ? 'pryc' : k === d ? 'dnes' : ''}"><b>${k}</b><small>${ZK[k % 7]}</small></li>`).join('')}</ol><p>Jedno políčko, jeden den. Nepřenosné.</p>`;
  e.className = 'on'; clearTimeout(lt); lt = setTimeout(() => { e.className = ''; }, nove ? 4600 : 7000);
};

/* ================== plán dne ================== */
const CI = { voda: 'droplets', pridel: 'ticket', drevo: 'axe', dum: 'clipboard-list', var: 'cooking-pot', myti: 'washing-machine', klub: 'armchair', skola: 'school', spat: 'bed-double' };
const NE = { voda: 'Cisterna tu teď není.', pridel: 'Bez lístku, nebo už ho máš na dnešek proštípnutý.', drevo: 'V klubovně nejsou kamna.', dum: 'Rozpis služeb na dnešek už visí.', var: 'Doma není z čeho.', myti: 'Na mytí je málo vody.', klub: 'Klubovna není otevřená.', skola: 'Nejdřív tam jednou dojdi a zeptej se.', spat: '' };
let vyb = [];
/* od kdy do kdy která práce vyjde */
function osy(S, C) { let t = Sim.hour(S); const L = []; for (const id of vyb) { const c = C.find(q => q.id === id); if (!c) continue; const od = c.od && t < c.od ? c.od : t; if (od > t) L.push({ w: 1, a: t, b: od }); L.push({ id, h: c.h, a: od, b: od + c.t / 60 }); t = od + c.t / 60; } return [L, t]; }
function planHtml() {
  const S = B.S, C = Mesic.cinnosti(S), d = Sim.day(S), h0 = Sim.hour(S), KON = 18, [L, t] = osy(S, C), P = S.P, sir = x => (cl(x, h0, KON) - h0) / (KON - h0) * 100, pro = d >= Mesic.OST ? Mesic.radek(d, 2) : [], teplo = S.meet.held && (Mesic.hori(S) || S.mes.noc), pas = (a, b, c, x) => b <= h0 || a >= KON ? '' : `<em class="${c}" style="left:${sir(a)}%;width:${sir(b) - sir(a)}%">${x}</em>`;
  const hod = []; for (let h = Math.ceil(h0); h <= KON; h++) hod.push(`<i style="left:${sir(h)}%">${h}</i>`);
  return `<header><h1>${esc(den(d)[0].toUpperCase() + den(d).slice(1))}, ${d}. den. Co s ním?</h1><p>Vyber nejvýš tři věci, pustí se po sobě. Den poběží rychle do šesti večer a zastaví se, když se stane něco důležitého.</p></header>
  <div class="pl"><div><div class="dnos"><div class="hor">${pas(9, 12, 'vyd', 'výdej')}${pas(14, 17, 'vyd', 'výdej')}${pro.map(([a, b]) => pas(a, b, 'pro', 'proud')).join('')}</div><div class="dol">${L.map(q => q.w ? `<em class="cek" style="left:${sir(q.a)}%;width:${sir(q.b) - sir(q.a)}%"></em>` : `<em class="prac" style="left:${sir(q.a)}%;width:${Math.max(2, sir(q.b) - sir(q.a))}%">${ic(CI[q.id])}<span>${esc(q.h)}</span></em>`).join('')}${t < KON ? `<em class="zby" style="left:${sir(t)}%;width:${100 - sir(t)}%">${teplo ? 'v klubovně' : 'doma pod dekou'}</em>` : ''}</div><div class="osa">${hod.join('')}</div></div>
  <ul class="cin">${C.map(c => { const i = vyb.indexOf(c.id); return `<li><button data-c="${c.id}" aria-pressed="${i >= 0}" ${c.off || i < 0 && vyb.length > 2 ? 'disabled' : ''}>${ic(CI[c.id])}<b>${esc(c.h)}</b><span>${esc(c.off && NE[c.id] ? NE[c.id] : c.x)}</span><small>${c.t < 60 ? n0(c.t) + ' min' : n1(c.t / 60) + ' h'}</small>${i >= 0 ? `<strong>${i + 1}</strong>` : ''}</button></li>`; }).join('')}</ul></div>
  <aside><h2>Jak na tom jsi</h2>${stav(P).map(([n, v]) => `<div class="nd ${v < 30 ? 'low' : ''}"><b>${n}</b><em><i style="width:${v}%"></i></em><strong>${n0(v)}</strong></div>`).join('')}
  <dl><div><dt>V bytě</dt><dd>${n0(S.temp)} °C</dd></div><div><dt>V klubovně</dt><dd>${n0(Mesic.tklub(S))} °C</dd></div><div><dt>Venku</dt><dd>${n0(Sim.outTemp(S)).replace('-', '−')} °C</dd></div><div><dt>Pitné vody doma</dt><dd>${n1(S.w.bottles + S.w.pot)} l</dd></div></dl>
  <button id="dnok" class="big">${vyb.length ? 'Prožít den' : 'Prostě přečkat den'}</button><button id="dnx">Zpět</button></aside></div>`;
}
const stav = P => [['Jídlo', P.food], ['Voda', P.water], ['Teplo', P.warm], ['Síla', P.energy], ['Klid', P.mind], ['Čistota', P.hyg], ['Zdraví', P.health]].map(([n, v]) => [n, cl(v, 0, 100)]);
X.plan = () => {
  const S = B.S; if (!Mesic.lzeDen(S)) return B.rekni(S.knock ? 'Někdo klepe. Nejdřív otevři.' : S.mes.on ? 'Teď jde proud. Den si naplánuj, až zhasne.' : 'Den se plánuje ráno, nejpozději do čtyř odpoledne.'); vyb = []; list('dpl', planHtml());
  const dr = f => { if (f) prekresli(planHtml(), f); dopln('[data-c]', q => { const i = vyb.indexOf(q.c); if (i >= 0) vyb.splice(i, 1); else if (vyb.length < 3) vyb.push(q.c); B.zvuk('coin'); dr(`[data-c="${q.c}"]`); }); $('dnx').onclick = B.zpet; $('dnok').onclick = () => { const r = Mesic.den(S, vyb); B.zvuk('page'); B.po(); if (!S.end) zapis(r); }; }; dr();
};

/* ================== stránka deníku po prožitém dni ================== */
const KL = { food: 'Jídlo', water: 'Voda', warm: 'Teplo', energy: 'Síla', mind: 'Klid', hyg: 'Čistota', health: 'Zdraví' };
function zapis(r) {
  const S = B.S, q = r.proud, d = Sim.day(S), T = t => Mesic.hhmm(((t + 1062) % 1440) / 60);
  list('zap', `<div class="pl"><div class="psa"><h1>${esc(den(r.d)[0].toUpperCase() + den(r.d).slice(1))}</h1><p class="kdy">${r.d}. den, ${T(r.od)} až ${T(r.do)}</p>${r.R.map(([t, x]) => `<p><time>${esc(t)}</time>${esc(x)}</p>`).join('')}${r.dul.map(x => `<p class="du">${ic('triangle-alert')}${esc(x)}</p>`).join('')}${r.stop ? `<p class="du">${ic('bell-ring')}${esc(Mesic.STOP[r.stop])}</p>` : ''}</div>
  <aside><h2>Co se změnilo</h2>${r.po.map(([k, v]) => { const n = cl(S.P[k], 0, 100), z = cl(n - v, 0, 100); return `<div class="nd zm ${n < 30 ? 'low' : ''}"><b>${KL[k]}</b><em><i style="width:${Math.min(n, z)}%"></i><u class="${v < 0 ? 'min' : ''}" style="left:${Math.min(n, z)}%;width:${Math.abs(n - z)}%"></u></em><strong>${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}</strong></div>`; }).join('')}
  <dl><div><dt>V bytě</dt><dd>${n0(r.byt)} °C</dd></div><div><dt>V klubovně</dt><dd>${n0(r.klub)} °C</dd></div><div><dt>Venku</dt><dd>${n0(r.ven).replace('-', '−')} °C</dd></div>${q ? `<div><dt>Příští proud</dt><dd>${q[2] === d ? 'dnes' : q[2] === d + 1 ? 'zítra' : den(q[2])} ${cas(q[3])}–${cas(q[4])}</dd></div>` : ''}</dl><button id="zpok" class="big">Zavřít deník</button></aside></div>`);
  $('zpok').onclick = B.zpet; $('zpok').focus({ preventScroll: true });
}
X.zapis = zapis;
/* ================== měsíc v grafu na konci hry ==================
   nahoře teploty po dnech, pod tím hodiny proudu; osa dnů je společná, každá veličina má vlastní měřítko */
const SER = [['v', 'Venku', '#338ced'], ['b', 'V bytě', '#e76624'], ['k', 'V klubovně', '#00a888']], PRC = '#d28e05', UDA = [[8, 'proud na 37 minut'], [12, 'přišel mráz'], [16, 'proud po skupinách'], [22, 'obleva'], [26, 'skoro normální']];
const st1 = v => v === null || v === undefined ? '–' : n1(v) + ' °C';
X.konec = S => !S.mes || S.mes.dny.length < 3 ? '' : `<section class="mgraf"><h2>Měsíc den po dni</h2><dl class="cis">${Mesic.cisla(S).map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl><ul class="leg">${SER.map(q => `<li><i style="background:${q[2]}"></i>${q[1]}</li>`).join('')}</ul><div class="gr"></div><details><summary>Stejná čísla v tabulce</summary><table><thead><tr><th>Den</th>${SER.map(q => `<th>${q[1]}</th>`).join('')}<th>Proud</th></tr></thead><tbody>${S.mes.dny.map(q => `<tr><th>${q.d}. ${den(q.d)}</th>${SER.map(r => `<td>${st1(q[r[0]])}</td>`).join('')}<td>${n1(q.p)} h</td></tr>`).join('')}</tbody></table></details></section>`;
X.graf = S => {
  const el = document.querySelector('.mgraf .gr'); if (!el) return; const L = S.mes.dny, NS = 'http://www.w3.org/2000/svg', w = Math.max(520, el.clientWidth || 1080), mL = 52, mR = 92, mT = 30, hA = 236, gap = 48, hB = 92, h = mT + hA + gap + hB + 26, N = L[L.length - 1].d, bw = (w - mL - mR) / N, x = d => mL + (d - .5) * bw;
  const vse = L.flatMap(q => SER.map(s => q[s[0]])).filter(v => typeof v === 'number'), lo = Math.floor((Math.min(...vse, 0) - 1) / 5) * 5, hi = Math.ceil((Math.max(...vse, 5) + 1) / 5) * 5, yA = v => mT + hA - (v - lo) / (hi - lo) * hA, zB = mT + hA + gap + hB, yB = v => zB - v / 24 * hB;
  const s = document.createElementNS(NS, 'svg'), mk = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); (p || s).appendChild(e); return e; }, tx = (t, a, c) => { const e = mk('text', a); e.textContent = window.Lang && Lang.cur === 'en' ? Lang.toEn(t) : t; if (c) e.setAttribute('class', c); return e; };
  s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.setAttribute('width', w); s.setAttribute('height', h); s.setAttribute('tabindex', 0); s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'Teploty a hodiny proudu po dnech. Šipkami se dá procházet den po dni.');
  const kr = hi - lo > 45 ? 10 : 5; for (let v = lo; v <= hi; v += kr) { mk('line', { x1: mL, x2: w - mR, y1: yA(v), y2: yA(v), class: v === 0 ? 'nula' : 'mr' }); tx(String(v).replace('-', '−') + (v === 0 ? ' °C' : ''), { x: mL - 9, y: yA(v) + 4.5, 'text-anchor': 'end' }); }
  for (const v of [0, 12, 24]) { mk('line', { x1: mL, x2: w - mR, y1: yB(v), y2: yB(v), class: v ? 'mr' : 'nula' }); tx(v + (v === 24 ? ' h' : ''), { x: mL - 9, y: yB(v) + 4.5, 'text-anchor': 'end' }); }
  tx('Hodiny proudu za den', { x: mL, y: zB - hB - 13 }, 'na'); for (let d = 1; d <= N; d += w > 800 ? 1 : 3) tx(d + '.', { x: x(d), y: h - 6, 'text-anchor': 'middle' });
  let kon = -1; el.replaceChildren(s); for (const [d, t] of UDA) { if (d > N) continue; const e = tx(t, { x: x(d) + 6, y: 13 }, 'ud'), l = e.getComputedTextLength(); if (x(d) < kon + 14 || x(d) + 6 + l > w) { e.remove(); continue; } kon = x(d) + 6 + l; mk('line', { x1: x(d), x2: x(d), y1: 2, y2: mT + hA, class: 'mr' }); }
  const sl = Math.min(24, bw * .68); for (const q of L) if (q.p > 0) { const y = Math.min(yB(q.p), zB - 2), r = Math.min(4, zB - y), a = x(q.d) - sl / 2; mk('path', { d: `M${a} ${zB}V${y + r}Q${a} ${y} ${a + r} ${y}H${a + sl - r}Q${a + sl} ${y} ${a + sl} ${y + r}V${zB}Z`, fill: PRC, 'data-d': q.d }); }
  const mx = L.reduce((a, q) => q.p > a.p ? q : a); if (mx.p > 1) tx(n1(mx.p) + ' h', { x: x(mx.d), y: yB(mx.p) - 6, 'text-anchor': 'middle' }, 'ho');
  const ko = []; for (const [k, , c] of SER) { let p = '', pr = 0; for (const q of L) { if (typeof q[k] !== 'number') { pr = 0; continue; } p += (pr ? 'L' : 'M') + x(q.d).toFixed(1) + ' ' + yA(q[k]).toFixed(1); pr = 1; } mk('path', { d: p, fill: 'none', stroke: c, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }); const u = L[L.length - 1]; if (typeof u[k] === 'number') ko.push([yA(u[k]), k, c]); }
  ko.sort((a, b) => a[0] - b[0]); const dost = ko.every((q, i) => !i || q[0] - ko[i - 1][0] > 19); for (const [y, k, c] of ko) { mk('circle', { cx: x(N), cy: y, r: 4.5, fill: c, stroke: '#1c1815', 'stroke-width': 2 }); if (dost) tx(SER.find(q => q[0] === k)[1], { x: x(N) + 12, y: y + 5 }, 'ho'); }
  /* záměrný kříž: najde den, čísla ukáže najednou */
  const kz = mk('line', { y1: mT, y2: zB, class: 'kz', visibility: 'hidden' }), bo = SER.map(q => mk('circle', { r: 4.5, fill: q[2], stroke: '#1c1815', 'stroke-width': 2, visibility: 'hidden' })), tp = document.createElement('div'); tp.className = 'tp'; tp.hidden = true; el.appendChild(tp); let cur = 0;
  const uk = d => { const q = L.find(e => e.d === d); cur = q ? d : 0; kz.setAttribute('visibility', q ? 'visible' : 'hidden'); tp.hidden = !q; for (const p of s.querySelectorAll('[data-d]')) p.setAttribute('fill', +p.dataset.d === d ? '#f0b13c' : PRC); if (!q) { for (const b of bo) b.setAttribute('visibility', 'hidden'); return; } kz.setAttribute('x1', x(d)); kz.setAttribute('x2', x(d)); tp.replaceChildren(); const hl = document.createElement('p'); hl.textContent = d + '. den, ' + den(d); tp.appendChild(hl); const ra = (c, v, n) => { const r = document.createElement('div'), i = document.createElement('i'), b = document.createElement('b'), t = document.createElement('span'); i.style.background = c; b.textContent = v; t.textContent = n; r.append(i, b, t); tp.appendChild(r); }; SER.forEach((r, i) => { const v = q[r[0]], je = typeof v === 'number'; bo[i].setAttribute('visibility', je ? 'visible' : 'hidden'); if (je) { bo[i].setAttribute('cx', x(d)); bo[i].setAttribute('cy', yA(v)); ra(r[2], st1(v), r[1]); } }); ra(PRC, n1(q.p) + ' h', 'Proud'); const k = el.clientWidth / w, l = x(d) * k; tp.style.top = mT * k + 'px'; tp.style.left = (l > el.clientWidth - 250 ? l - 210 : l + 14) + 'px'; };
  s.addEventListener('pointermove', e => { const r = s.getBoundingClientRect(), d = Math.floor(((e.clientX - r.left) / r.width * w - mL) / bw) + 1; uk(d >= 1 && d <= N ? d : 0); }); s.addEventListener('pointerleave', () => uk(0)); s.addEventListener('blur', () => uk(0)); s.addEventListener('keydown', e => { const k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!k) return; e.preventDefault(); uk(cl((cur || (k > 0 ? 0 : N + 1)) + k, 1, N)); });
};

/* řádek pod hodinami: jak dlouho ještě půjde proud, nebo kdy přijde */
X.hodiny = S => { const m = S.mes, d = Sim.day(S), q = Mesic.dalsi(S); if (m.on === 1) return '<span class="svit">Proud je zpátky</span>'; if (m.on === 2) return `<span class="svit">${q && q[0] <= S.t ? 'Proud má jít do ' + Mesic.hhmm(q[4]) : 'Proud jde'}</span>`; return `<span>${d}. den bez proudu</span>` + (m.planv && q ? `<span>Proud ${q[2] === d ? 'dnes' : q[2] === d + 1 ? 'zítra' : den(q[2])} v ${Mesic.hhmm(q[3])}</span>` : ''); };
window.MesicUI = X;
})();
