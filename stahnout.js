/* stránka pro testery: instalátor leží na serveru po dílech (GitHub nepustí soubor přes 100 MB), prohlížeč ho spojí a uloží */
(async () => {
  const b = document.getElementById('winzip'), p = document.getElementById('winnote'), t = (c, e) => document.documentElement.lang === 'en' ? e : c, rekni = s => { p.hidden = !s; p.textContent = s; };
  let Q; try { const r = await fetch('dily/seznam.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return; Q = await r.json(); } catch (e) { return; }
  p.setAttribute('data-keep', ''); b.hidden = false; const MB = Math.round(Q.size / 1e6);
  b.onclick = async () => {
    b.disabled = true; const kusy = []; let n = 0, min = -1; const krok = () => { const x = Math.floor(n / Q.size * 100); if (x !== min) { min = x; rekni(t(`Stahuji instalátor: ${x} % z ${MB} MB. Nech stránku otevřenou.`, `Downloading the installer: ${x}% of ${MB} MB. Keep this page open.`)); } }; krok();
    try {
      for (const [f, vel, otisk] of Q.dily) for (let z = 0; ; z++) { let ted = 0; try {
        const r = await fetch('dily/' + f + '?' + otisk.slice(0, 12)); if (!r.ok) throw Error(r.status); const c = r.body.getReader(), k = []; for (;;) { const { done, value } = await c.read(); if (done) break; k.push(value); ted += value.length; n += value.length; krok(); }
        const d = new Blob(k); if (d.size !== vel || crypto.subtle && [...new Uint8Array(await crypto.subtle.digest('SHA-256', await d.arrayBuffer()))].map(x => x.toString(16).padStart(2, '0')).join('') !== otisk) throw Error('otisk'); kusy.push(d); break;
      } catch (e) { n -= ted; if (z > 2) throw e; await new Promise(k => setTimeout(k, 1500 * 2 ** z)); } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(kusy, { type: 'application/octet-stream' })); a.download = Q.jmeno; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
      rekni(t('Instalátor je stažený, spusť ho. Windows před ním nejspíš zobrazí modré varování, protože hra zatím nemá placený podpis. Klikni na Další informace a potom na Přesto spustit. Nové verze si hra stáhne sama.', 'The installer is downloaded, run it. Windows will probably show a blue warning, because the game does not have a paid signature yet. Click More info and then Run anyway. The game will download new versions by itself.'));
    } catch (e) { rekni(t('Stažení se nepovedlo. Zkontroluj připojení a zkus to znovu.', 'The download failed. Check your connection and try again.')); } finally { b.disabled = false; }
  };
})();
