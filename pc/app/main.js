/* Zavaděč: vybere nejnovější celou verzi hry a předá jí řízení. Základ je v instalaci, novější verze ukládá
   okno.js do AppData\Roaming\Blackout\verze\<číslo>. Tenhle soubor mění jen velký instalátor, proto je co nejmenší. */
const { app, dialog } = require('electron'), path = require('path'), fs = require('fs');
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
/* seznam souborů verze, nebo null, když některý chybí nebo má jinou velikost */
const list = dir => { try { const m = read(path.join(dir, 'soubory.json')); for (const f in m.files) if (fs.statSync(path.join(dir, f)).size !== m.files[f][1]) return null; return m; } catch (e) { return null; } };
if (!app.requestSingleInstanceLock()) app.quit();
else {
  const base = __dirname, home = path.join(app.getPath('userData'), 'verze'), mark = path.join(home, 'stav.json'), B = list(base);
  const cur = { dir: base, n: B ? B.n : 0, base, home, mark, list, bad: [] };
  try {
    const st = read(mark); cur.bad = st.bad || [];
    if (st.n > cur.n && !cur.bad.includes(st.n)) {
      const dir = path.join(home, String(st.n));
      /* třikrát po sobě se verze nerozběhla: vrátit se k té, která je v instalaci */
      if (st.start >= 3 || !list(dir)) cur.bad.push(st.n); else { cur.dir = dir; cur.n = st.n; }
      fs.writeFileSync(mark, JSON.stringify({ n: st.n, start: (st.start || 0) + 1, bad: cur.bad }));
    }
  } catch (e) { /* zatím žádná aktualizace */ }
  /* aktualizace spadla dřív, než otevřela okno: zkusit to znovu, po třetí nabídne zavaděč verzi z instalace */
  let shown = false; app.once('browser-window-created', () => { shown = true; });
  for (const k of ['uncaughtException', 'unhandledRejection']) process.on(k, e => { console.error(e); if (shown) return; if (cur.dir === base) dialog.showErrorBox('Blackout', String(e && e.stack || e)); else app.relaunch(); app.exit(1); });
  try { require(path.join(cur.dir, 'okno.js'))(cur); }
  catch (e) { if (cur.dir === base) throw e; cur.bad.push(cur.n); cur.dir = base; cur.n = B ? B.n : 0; require(path.join(base, 'okno.js'))(cur); }
}
