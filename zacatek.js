/* začátek hry: kdo jsem, kdo bydlí se mnou, kdo žije s mámou a jak spolu vycházíme; a rodina v deníku */
(() => {
const X = {}, R = window.Rodina, D = R.DEF, F = window.TVARE || {}, KEY = 'blackout-rodina', esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LOOK = X.LOOK = [['p4', 'm', 'Muž, modrá čepice'], ['ja_m2', 'm', 'Muž, tmavá čepice'], ['ja_z1', 'w', 'Žena, bílá čepice'], ['ja_z2', 'w', 'Žena, oranžová šála']];
const PART = ['mark', 'tomas'], KIDS = ['nela', 'bara', 'jonas'], U = ['deda', 'milan', 'pavel'];
/* jak spolu vycházíte: [zlé, skřípe, dobré] */
const PH = ['Mluvíte spolu jen o nákupu a o klíčích.', 'Něco mezi vámi visí a oba to víte.', 'Držíte při sobě.'];
const HINT = {
  mark: PH, tomas: PH, nela: ['Zakázal(a) jsi jí Dana. Od té doby mlčí.', 'Sluchátka v uších a krátké odpovědi.', 'Svěří se ti, když má chuť.'], bara: ['Nepřišel(a) jsi na vystoupení a přestala ti věřit.', 'Drží ti místo. Zatím pokaždé marně.', 'Ptá se tě úplně na všechno.'],
  jonas: ['Schovává se před tebou za plyšáka.', 'Slíbené sáňky má spočítané.', 'Nejradši by ti seděl na klíně.'], mama: ['Půl roku jste si nezavolali.', 'Voláte si, ale opatrně.', 'Volá ti každý den.'], deda: ['Prodal(a) jsi mu auto. Nezapomněl.', 'Bručí kvůli autu, ale místo na lavici ti nechá.', 'Naučil tě lyžovat i nadávat.'],
  milan: ['Prodal tátovo nářadí. Ruku jste si nepodali.', 'Snaží se. Ty zatím moc ne.', 'Mámě s ním svědčí a tobě taky.'], pavel: ['Kvůli chalupě spolu tři roky nemluvíte.', 'O dědictví se radši nebavíte.', 'Přijede v noci a na nic se neptá.'], ex: ['Domlouváte se jen přes právníky.', 'Kvůli dětem to zvládáte.', 'Rozešli jste se v dobrém.']
};
const LV = ['zlé', 'skřípe', 'dobré'], MOM = { n: 'Máma', j: 'bydlí sama na chalupě, 65 let', f: 'mamina' };
const PRE = [['sam', 'Jen já'], ['par', 'Ve dvou'], ['rodina', 'Rodina s dětmi'], ['samdeti', 'Já a děti']];
const REL = [['jak', 'Něco drží, něco skřípe'], ['dobre', 'Všichni spolu vycházejí'], ['zle', 'Všechno je špatně'], ['los', 'Nech to na náhodě']];
let c = null;
/* druhý rod partnera je jen výchozí volba, dá se kdykoliv změnit */
const base = () => ({ look: 0, partner: 'mark', deti: ['nela', 'bara', 'jonas'], u: ['deda', 'pavel'], rel: Object.assign({}, R.REL), mes: 0 });
const load = () => { const b = base(); try { const q = JSON.parse(localStorage.getItem(KEY)); if (q && LOOK[q.look]) { b.look = q.look; b.mes = [1, 2].includes(q.mes) ? q.mes : 0; b.partner = PART.includes(q.partner) ? q.partner : null; b.deti = KIDS.filter(i => (q.deti || []).includes(i)); b.u = U.filter(i => (q.u || []).includes(i)); for (const k in b.rel) if ([0, 1, 2].includes((q.rel || {})[k])) b.rel[k] = q.rel[k]; } } catch (e) { /* začne se s výchozí rodinou */ } return b; };
const sex = () => LOOK[c.look][1];
X.cfg = () => ({ me: LOOK[c.look][0], sex: sex(), partner: c.partner, deti: c.deti.slice(), u: c.u.slice(), rel: Object.assign({}, c.rel), mes: c.mes });
const rels = id => `<span class="lv" role="group" aria-label="Vztah">${LV.map((l, i) => `<button data-r="${id}" data-v="${i}" class="l${i}" aria-pressed="${c.rel[id] === i}">${l}</button>`).join('')}</span>`;
const exD = () => sex() === 'w' ? { n: 'Ondřej', j: 'táta dětí, žijete odděleně', f: 'exm' } : { n: 'Adéla', j: 'máma dětí, žijete odděleně', f: 'exz' };
function card(id, on, fix) { const q = id === 'mama' ? MOM : id === 'ex' ? exD() : D[id], j = id === 'mama' && c.u.length ? 'bydlí na chalupě, 65 let' : q.j; const img = `<img src="${F[q.f] || ''}" alt="" width="96" height="96"><span><b>${esc(q.n)}</b><small>${esc(j)}</small>${on ? `<i>${esc(HINT[id][c.rel[id]])}</i>` : ''}</span>`; return `<li class="pc${on ? '' : ' off'}">${fix ? `<div class="pb">${img}</div>` : `<button class="pb" data-t="${id}" aria-pressed="${on}">${img}</button>`}${on ? rels(id) : ''}</li>`; }
function draw(el, go, back) {
  if (window.Lang) Lang.me = sex(); const a = document.activeElement, key = a && el.contains(a) ? ['data-l', 'data-p', 'data-q', 'data-t', 'data-m'].map(k => a.getAttribute(k) === null ? '' : `[${k}="${a.getAttribute(k)}"]`).join('') || (a.dataset.r ? `[data-r="${a.dataset.r}"][data-v="${a.dataset.v}"]` : a.id ? '#' + a.id : '') : '', top = el.scrollTop;
  const n = 1 + (c.partner ? 1 : 0) + c.deti.length, k = 1 + (c.partner ? D[c.partner].k : 0) + c.deti.reduce((q, i) => q + D[i].k, 0), solo = !c.partner && c.deti.length;
  el.innerHTML = `<div class="sheet zac"><header><h1>Nová hra</h1><p>Každý, koho si vybereš, potřebuje vodu, jídlo a teplo. Každý taky umí s něčím pomoct a s každým máš něco za sebou.</p></header>
  <section><h2>Jak dlouho to potrvá</h2><ul class="dly"><li><button data-m="0" aria-pressed="${!c.mes}"><b>Týden</b><span>Osmý den se proud vrátí a život pomalu naskočí. Dobré na první hru.</span></button></li><li><button data-m="1" aria-pressed="${c.mes === 1}"><b>Měsíc</b><span>Osmý den se proud vrátí, a po sedmatřiceti minutách zhasne znovu. Příděly na lístky, velký mráz, proud na dvě hodiny denně.</span></button></li><li><button data-m="2" aria-pressed="${c.mes === 2}"><b>Měsíc od druhého týdne</b><span>První týden se odehraje sám, rozumně, ale bez zázraků. Hru převezmeš osmý den odpoledne, dvě hodiny předtím, než se proud na chvíli vrátí.</span></button></li></ul></section>
  <div class="zt"><section><h2>Kdo jsi</h2><ul class="lk">${LOOK.map((q, i) => `<li><button data-l="${i}" aria-pressed="${c.look === i}" aria-label="${q[2]}"><img src="${F[q[0]] || ''}" alt="" width="104" height="104"><small>${q[1] === 'w' ? 'žena' : 'muž'}</small></button></li>`).join('')}</ul></section>
  <section><h2>Rychlá volba</h2><p class="qb">${PRE.map(q => `<button data-p="${q[0]}">${q[1]}</button>`).join('')}</p><h2>Jak spolu vycházíte</h2><p class="qb">${REL.map(q => `<button data-q="${q[0]}">${q[1]}</button>`).join('')}</p></section></div>
  <section><h2>Kdo bydlí s tebou v šestém patře</h2><ul class="pcs">${PART.map(i => card(i, c.partner === i)).join('')}${KIDS.map(i => card(i, c.deti.includes(i))).join('')}${solo ? card('ex', true, true) : ''}</ul></section>
  <section><h2>Kdo žije na chalupě v Dolní Lhotce</h2><ul class="pcs">${card('mama', true, true)}${U.map(i => card(i, c.u.includes(i))).join('')}</ul></section>
  <footer><p class="sum"><span>Lidí v bytě: ${n}.</span> <span>Vody na den: ${Math.ceil(k * 2.1)} l.</span> <span>Porcí jídla na den: ${Math.ceil(k * 1.6)}.</span> <span>Lidí na chalupě: ${1 + c.u.length}.</span></p><p class="zs">${X.shade ? X.shade() : ''}</p><p class="btns"><button id="zback">Zpět</button><button id="zgo" class="big">Začít hru</button></p></footer></div>`;
  const redo = () => draw(el, go, back), on = (q, f) => { for (const b of el.querySelectorAll(q)) b.onclick = () => { f(b.dataset); redo(); }; };
  on('[data-m]', d => { c.mes = +d.m; }); on('[data-l]', d => { c.look = +d.l; }); on('[data-r]', d => { c.rel[d.r] = +d.v; });
  on('[data-t]', d => { const i = d.t; if (PART.includes(i)) c.partner = c.partner === i ? null : i; else { const L = KIDS.includes(i) ? 'deti' : 'u'; c[L] = c[L].includes(i) ? c[L].filter(q => q !== i) : (L === 'deti' ? KIDS : U).filter(q => q === i || c[L].includes(q)); } });
  on('[data-p]', d => { const q = R.PRE[d.p]; c.partner = q.partner ? c.partner || (sex() === 'w' ? 'tomas' : 'mark') : null; c.deti = q.deti.slice(); c.u = q.u.slice(); });
  on('[data-q]', d => { for (const i in c.rel) c.rel[i] = d.q === 'jak' ? R.REL[i] : d.q === 'dobre' ? 2 : d.q === 'zle' ? 0 : Math.random() * 3 | 0; });
  if (X.shadeOn) X.shadeOn(); el.querySelector('#zback').onclick = back; el.querySelector('#zgo').onclick = () => { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { /* jen se to příště nepředvyplní */ } go(X.cfg()); };
  el.scrollTop = top; const f = key && el.querySelector(key) || el.querySelector('#zgo'); if (f) f.focus({ preventScroll: true });
}
/* volná jízda a příští hra si pamatují poslední podobu; rodina se do volné jízdy nebere */
X.last = () => { try { if (!localStorage.getItem(KEY)) return null; } catch (e) { return null; } c = load(); return Object.assign(X.cfg(), { partner: null, deti: [], u: [], mes: 0 }); };
X.open = (el, go, back) => { c = load(); el.hidden = false; draw(el, go, back); el.scrollTop = 0; };

/* ---------- rodina v deníku ---------- */
const ST = ['pořád to bolí', 'aspoň se o tom mluví', 'srovnané', 'chybí to doříct'];
const bar = (h, v) => `<div class="${v < 28 ? 'low' : v < 55 ? 'mid' : ''}"><b>${h}</b><em><i style="width:${Math.max(2, v)}%"></i></em></div>`;
const wounds = l => l.map(w => `<p class="wn s${w.s}"><b>${esc(w.h)}</b> <small>${ST[w.s] || ''}</small><span>${esc(w.d)}</span></p>`).join('');
X.diary = S => {
  if (!R.on(S)) return ''; const m = S.mam, L = R.list(S); if (!L.length && !R.mamaW(S).length) return '';
  const one = (q, x) => `<li><img src="${F[q.f] || ''}" alt="" width="84" height="84"><div><h3>${esc(q.n)}</h3><small>${esc(q.j)}</small><p>${x}</p></div><div class="nd2">${bar('Vztah', q.rel)}${q.need.map(a => bar(a[0], a[1])).join('')}</div>${q.w.length ? `<div class="wns">${wounds(q.w)}</div>` : ''}</li>`;
  const mama = one({ f: 'mamina', n: 'Máma', j: 'tvoje máma, 65 let', rel: Math.round(m.mood), need: [], w: R.mamaW(S) }, m.at === 'home' ? 'Dolní Lhotka' : m.at === 'flat' ? 'U tebe v bytě' : m.at === 'car' ? 'V autě' : 'V nemocnici');
  return `<section class="famd"><h2>Rodina</h2><ul>${L.map(q => one(q, (q.sick ? '<b class="bad">Má horečku.</b> ' : '') + esc(q.loc) + (q.task ? '. Dělá: ' + esc(q.task) : ''))).join('')}${mama}</ul></section>`;
};
if (F.mamina) F.mama = F.mamina; window.Zacatek = X;
})();
