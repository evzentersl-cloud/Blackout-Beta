/* Okno hry pro Windows: celá obrazovka, výkonná grafická karta, hra sama bez přístupu k internetu.
   Aktualizace testerů: okno se zeptá serveru, stáhne změněné soubory a složí novou verzi (server.js).
   Aktualizace vývojové verze: hra otevře svou stránku v prohlížeči, hráč stáhne balíček a hra si ho najde ve Stažených souborech. */
const { app, BrowserWindow, shell, session, Menu, ipcMain, dialog } = require('electron'), path = require('path'), fs = require('fs'), os = require('os');
const { install } = require('./balicek.js'), { Server } = require('./server.js');
const PAGE = 'https://claude.ai/artifact/JkEKdyNT8CpQHsMFoYBYBn', NAME = /^Blackout-aktualizace-(\d+)( ?\(\d+\))?\.zip$/i;
module.exports = cur => {
  app.commandLine.appendSwitch('force_high_performance_gpu');
  app.commandLine.appendSwitch('ignore-gpu-blocklist');
  app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
  app.commandLine.appendSwitch('disable-renderer-backgrounding');
  let win = null, gone = false, splash = null, busy = false, ready = 0, watch = null; const seen = new Set(); 
  /* adresu serveru má jen instalátor pro testery (desktop/beta.sh); bez ní jde o vývojovou verzi, která se aktualizuje balíčkem */
  let web = ''; try { web = JSON.parse(fs.readFileSync(path.join(cur.base, 'server.json'), 'utf8')).web; } catch (e) { /* vývojová verze */ }
  const S = web ? new Server(web, cur) : null;
  const front = () => { if (!win) return; if (win.isMinimized()) win.restore(); win.focus(); };
  const tell = o => { if (win && !win.isDestroyed()) win.webContents.send('aktualizace', o); };
  app.on('second-instance', front);

  /* nejnovější balíček ve Stažených souborech, který je novější než tahle hra */
  const find = () => {
    let dir; try { dir = process.env.BLACKOUT_STAZENE || app.getPath('downloads'); } catch (e) { return null; }
    try {
      return fs.readdirSync(dir).map(f => ({ f: path.join(dir, f), n: +(NAME.exec(f) || [])[1] })).filter(q => q.n > Math.max(cur.n, ready))
        .map(q => { const s = fs.statSync(q.f); return Object.assign(q, { size: s.size, time: s.mtimeMs, key: q.f + s.size + s.mtimeMs }); }).filter(q => q.size && !seen.has(q.key)).sort((a, b) => b.n - a.n || b.time - a.time)[0] || null;
    } catch (e) { return null; }
  };
  const apply = async (file, key) => {
    if (busy) return 0; busy = true; tell({ k: 'instaluji' });
    try { ready = await install(file, cur); stop(); tell({ k: 'hotovo', n: ready }); return ready; }
    catch (e) { if (key) seen.add(key); tell(e.k === 'nedostazeno' && key ? { k: 'hledam' } : { k: 'chyba', why: e.k || 'jina', text: e.k ? '' : String(e.message) }); return 0; }
    finally { busy = false; if (gone) app.quit(); }
  };
  const look = async () => { const q = !busy && find(); if (q && (watch || !cur.bad.includes(q.n)) && await apply(q.f, q.key)) { front(); win.flashFrame(true); } };
  /* server: zjistit novou verzi (potichu po startu, nahlas po kliknutí) a na kliknutí ji stáhnout */
  const zjisti = async nahlas => {
    if (!S || busy || ready || S.tahne) return; if (nahlas) tell({ k: 'ptam' });
    try { const q = await S.zjisti(); if (q) tell(Object.assign({ k: 'nova' }, q)); else if (nahlas) tell({ k: 'aktualni' }); }
    catch (e) { if (nahlas || e.k === 'okno') tell({ k: 'chyba', why: e.k || 'sit' }); }
  };
  const stahni = async () => {
    if (!S || busy || ready || S.tahne) return; let p = -1; tell({ k: 'tahne', p: 0 });
    try { const krok = x => { x = Math.floor(x * 100); if (x !== p) tell({ k: 'tahne', p: p = x }); }; await S.stahni(krok); busy = true; tell({ k: 'instaluji' }); ready = await S.sestav(krok); tell({ k: 'hotovo', n: ready }); }
    catch (e) { if (!gone) tell({ k: 'chyba', why: e.code === 'ENOSPC' ? 'misto' : e.k || 'sit' }); } finally { busy = false; if (gone) app.quit(); }
  };
  const stop = () => { clearInterval(watch); watch = null; };

  ipcMain.on('bezi', () => { fs.writeFile(cur.mark, JSON.stringify({ n: ready || cur.n, start: 0, bad: cur.bad }), () => 0); });
  ipcMain.on('zjisti', () => zjisti(false)); ipcMain.on('stahnout', stahni); ipcMain.on('stranka', () => { if (S) shell.openExternal(web); });
  ipcMain.on('hledat', () => { if (S) return zjisti(true); shell.openExternal(`${PAGE}#aktualizace-${cur.n}`); if (!watch) watch = setInterval(look, 1500); setTimeout(() => { if (win) win.minimize(); }, 400); });
  ipcMain.on('soubor', async () => { const r = await dialog.showOpenDialog(win, { defaultPath: app.getPath('downloads'), filters: [{ name: 'Blackout', extensions: ['zip'] }], properties: ['openFile'] }); if (!r.canceled) await apply(r.filePaths[0]); });
  const again = () => { app.relaunch(); app.exit(0); };
  ipcMain.on('restart', () => { win.webContents.session.flushStorageData(); setTimeout(again, 200); });
  ipcMain.handle('verze', () => ({ n: cur.n, bad: cur.bad, beta: !!S }));

  /* hlášení testera rovnou do Stažených souborů, hra přitom zůstane přes celou obrazovku */
  let ulozeno = '';
  ipcMain.handle('uloz', async (e, jmeno, text) => { if (!/^blackout-[\w-]+\.html$/.test(jmeno) || typeof text !== 'string') throw new Error('nazev'); const dir = process.env.BLACKOUT_STAZENE || app.getPath('downloads'); let f = jmeno; for (let i = 2; fs.existsSync(path.join(dir, f)); i++) f = jmeno.replace('.html', `-${i}.html`); await fs.promises.writeFile(path.join(dir, f), text); ulozeno = path.join(dir, f); return f; });
  ipcMain.on('ukaz', () => { if (ulozeno) shell.showItemInFolder(ulozeno); });
  /* paměť a procesor celé hry pro panel pod F3 (mereni.js); stránka sama je nezjistí */
  const pady = [], pad = (co, d) => { if (gone || d.reason === 'clean-exit') return; pady.push({ co, proc: d.reason, kod: d.exitCode, kdy: Date.now() }); if (pady.length > 8) pady.shift(); };
  app.on('child-process-gone', (e, d) => pad(d.type === 'GPU' ? 'karta' : d.type, d));
  ipcMain.handle('mereni', () => { const m = process.getSystemMemoryInfo(), C = os.cpus(), cas = [0, 0]; for (const c of C) { cas[0] += c.times.idle; for (const k in c.times) cas[1] += c.times[k]; } return { ram: m.total / 1024, volno: (m.available || m.free) / 1024, cpu: C[0] ? C[0].model.trim() : '', vlaken: C.length, os: os.version() + ' ' + os.release(), cas, pady, p: app.getAppMetrics().map(q => ({ k: q.type, mb: (q.memory.privateBytes || q.memory.workingSetSize) / 1024, cpu: q.cpu.percentCPUUsage })) }; });

  app.whenReady().then(async () => {
    Menu.setApplicationMenu(null);
    session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] }, (d, cb) => cb({ cancel: true }));
    session.defaultSession.setPermissionRequestHandler((w, p, cb) => cb(p === 'pointerLock' || p === 'fullscreen'));
    /* starší verze už nejsou potřeba */
    try { fs.mkdirSync(cur.home, { recursive: true }); for (const d of fs.readdirSync(cur.home)) if (/^\d+(\.nova)?$/.test(d) && d !== path.basename(cur.dir)) fs.rmSync(path.join(cur.home, d), { recursive: true, force: true }); } catch (e) { /* příště */ }
    const icon = path.join(__dirname, 'icon.ico'), got = find();
    if (got && !cur.bad.includes(got.n)) {   /* balíček stažený, když hra neběžela */
      const s = splash = new BrowserWindow({ width: 460, height: 150, frame: false, resizable: false, center: true, backgroundColor: '#0b0d10', icon, webPreferences: { sandbox: true } });
      s.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(`<body style="margin:0;height:100vh;display:grid;place-content:center;text-align:center;background:#0b0d10;color:#f3ede2;font:18px Segoe UI,sans-serif"><b style="font-size:26px">Blackout</b><p>Instaluji verzi ${got.n} / Installing version ${got.n}</p>`));
      if (await apply(got.f, got.key)) return again();
    }
    const small = process.argv.includes('--window');
    win = new BrowserWindow({ width: 1280, height: 760, fullscreen: !small, show: false, backgroundColor: '#0b0d10', title: 'Blackout: Šesté patro', icon, webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false, spellcheck: false, v8CacheOptions: 'bypassHeatCheck' } });
    if (splash) splash.destroy(); win.once('ready-to-show', () => win.show()); win.loadFile(path.join(__dirname, 'game', 'index.html'));
    win.on('focus', () => { win.flashFrame(false); look(); });
    win.webContents.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && (k.key === 'F11' || k.key === 'Enter' && k.alt)) { e.preventDefault(); win.setFullScreen(!win.isFullScreen()); } });
    win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
    win.webContents.on('will-navigate', e => e.preventDefault());
    /* hra spadla (třeba jí došla paměť): okno ji načte znovu a úvod nabídne hlášení; když padá pořád, nechá toho */
    win.webContents.on('render-process-gone', (e, d) => { pad('hra', d); if (gone || d.reason === 'clean-exit') return; if (pady.filter(q => q.co === 'hra' && Date.now() - q.kdy < 3e5).length < 4) setTimeout(() => { if (win) win.reload(); }, 400); else dialog.showErrorBox('Blackout', 'Hra opakovaně spadla. Zavři ji a spusť znovu. / The game keeps crashing. Close it and start it again.'); });
    win.on('closed', () => { win = null; });
  });
  app.on('window-all-closed', () => { gone = true; if (S) S.konec(); if (!busy) app.quit(); });
};
