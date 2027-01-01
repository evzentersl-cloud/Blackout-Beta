/* Číslo verze, novinky a ve verzi pro Windows i aktualizace hry (samotnou instalaci dělá desktop/okno.js).
   Na stránce pro testery je navíc window.BETA (vyrábí desktop/beta.mjs) a hra hlásí, že na serveru leží novější verze. */
(() => {
  const V = window.VERZE, W = window.BLACKOUT, B = window.BETA, KEY = 'blackout-verze', esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'), en = () => Lang.cur === 'en';
  const news = (from, L) => (L || V).filter(v => v.n > from).slice(0, 5).map(v => `<h3><span>Verze ${v.n}</span></h3><ul data-keep>${(en() ? v.en : v.cs).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`).join('');
  const box = document.createElement('div'); box.id = 'ver'; let seen = V[0].n, st = null, beta = !!B; const mb = b => b < 1e6 ? Math.ceil(b / 1000) + ' kB' : (b / 1e6).toFixed(1).replace('.', ',') + ' MB';
  const init = () => { document.getElementById('upd').after(box); try { seen = +localStorage.getItem(KEY) || (localStorage.getItem('blackout-ulozeni-1') ? V[0].n - 1 : V[0].n); localStorage.setItem(KEY, V[0].n); } catch (e) { /* bez paměti se novinky neukazují */ }
    draw(); document.addEventListener('click', e => { if (e.target.closest('[data-lang]')) setTimeout(draw, 0); });
    if (B) { const ptej = () => fetch('beta.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.json()).then(q => { if (q.n > V[0].n && !(st && st.n === q.n)) { st = { k: 'web', n: q.n }; draw(); } }).catch(() => {}); ptej(); document.addEventListener('visibilitychange', () => { if (!document.hidden) ptej(); }); }
    if (W) { W.stav(o => { st = o; draw(); }); W.verze().then(q => { beta = q.beta; draw(); if (beta) { W.zjisti(); setInterval(() => { if (!st || st.k === 'aktualni') W.zjisti(); }, 18e5); } }); const t = setInterval(() => { if (window.__g) { clearInterval(t); W.bezi(); } }, 500); }
  };
  const WHY = { podpis: 'Tenhle soubor není pravá aktualizace hry.', cizi: 'Tenhle soubor není aktualizace hry.', stara: 'Tuhle verzi, nebo novější, už máš.', chybi: 'V balíčku chybí soubory, které tvoje verze nemá. Stáhni ho prosím znovu tlačítkem Zkontrolovat aktualizace.', poskozeno: 'Soubor je poškozený. Stáhni ho prosím znovu.', nedostazeno: 'Soubor se ještě nestáhl celý.', okno: 'Tahle verze potřebuje nový velký instalátor. Spusť ho přes starou hru, uložené hry zůstanou.', sit: 'Server s aktualizacemi teď neodpovídá. Hrát můžeš dál, zkus to později.', misto: 'Na disku není dost místa na aktualizaci.', server: 'Nová verze se na server právě nahrává. Zkus to prosím za deset minut.', jina: 'Aktualizace se nepovedla.' };
  const draw = () => {
    const a = st && st.k, up = a === 'web' ? `<p class="good">Vyšla nová verze ${st.n}. Uložená hra zůstane.</p><p><button id="vweb" class="big">Načíst novou verzi</button></p>` : !W ? ''
      : a === 'nova' ? `<p class="good">Vyšla nová verze ${st.n}. Uložená hra zůstane.</p><p><button id="vget" class="big">Stáhnout a nainstalovat, ${mb(st.size)}</button></p><div id="vnews"><h2>Co je nového</h2>${news(V[0].n, st.news)}</div>`
      : a === 'tahne' ? `<p class="good">Stahuji aktualizaci: ${st.p} %</p><p><progress max="100" value="${st.p}"></progress></p>` : a === 'ptam' ? '<p class="good">Hledám novou verzi…</p>'
      : a === 'hotovo' ? `<p class="good">Verze ${st.n} je nainstalovaná.</p><p><button id="vgo" class="big">Spustit novou verzi</button></p>`
      : a === 'instaluji' ? '<p class="good">Instaluji aktualizaci…</p>'
      : `${a === 'hledam' ? '<p class="good">V prohlížeči se otevřela stránka hry. Klikni tam na Stáhnout aktualizaci a vrať se sem. Hra si soubor najde sama.</p>' : ''}${a === 'chyba' ? `<p class="bad">${WHY[st.why] || WHY.jina}</p>` : ''}<p><button id="vfind">Zkontrolovat aktualizace</button>${a === 'aktualni' ? '<span class="good">Máš nejnovější verzi.</span>' : ''}${beta && a === 'chyba' && st.why === 'okno' ? '<button id="vpage">Otevřít stránku ke stažení</button>' : a && !beta ? '<button id="vfile">Vybrat soubor ručně</button>' : ''}</p>`;
    box.innerHTML = `<p class="fine">${beta ? 'Beta, verze' : 'Verze'} ${V[0].n}</p>${up}${seen < V[0].n && !a ? `<div id="vnews"><h2>Co je nového</h2>${news(seen)}</div>` : ''}`;
    const on = (id, f) => { const b = document.getElementById(id); if (b) b.onclick = f; }; on('vgo', () => W.restart()); on('vget', () => W.stahnout()); on('vpage', () => W.stranka()); on('vweb', () => location.replace(location.pathname + '?v=' + st.n)); on('vfind', () => { if (!beta) { st = { k: 'hledam' }; draw(); } W.hledat(); }); on('vfile', () => W.soubor());
  };
  window.Aktual = { news, start: init }; if (window.UPD === null) init();
})();
