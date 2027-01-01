/* Stažení hry pro Windows: v prohlížeči poskládá ZIP z vlastních souborů hry a z desk.js.
   Buď celá hra s instalací, nebo jen balíček se soubory, které se od nainstalované verze změnily. */
(() => {
  const $ = id => document.getElementById(id), btn = $('winzip'), upd = $('upd'); if (/Electron/.test(navigator.userAgent)) return;
  const say = (t, code) => { const note = $('unote') || $('winnote'); note.hidden = !t; note.textContent = t; if (code) { const s = document.createElement('small'); s.textContent = ` (${code})`; note.append(s); } };
  /* stránka pro testery: hotový instalátor leží na serveru, nic se neskládá */
  if (window.BETA) { if (BETA.exe) { btn.hidden = false; btn.onclick = () => { location.href = BETA.exe; say('Stahuje se instalátor. Windows před ním nejspíš zobrazí modré varování, protože hra zatím nemá placený podpis. Klikni na Další informace a potom na Přesto spustit. Nové verze si hra stáhne sama.'); }; } return; }
  const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? n >>> 1 ^ 0xEDB88320 : n >>> 1; return n >>> 0; });
  const crc = b => { let c = -1; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ c >>> 8; return ~c >>> 0; };
  const deflate = async b => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
  const b64 = v => Uint8Array.from(atob(v), c => c.charCodeAt(0)), txt = s => new TextEncoder().encode(s);
  const need = async () => { if (!window.BALIK) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'desk.js'; s.onload = ok; s.onerror = no; document.head.append(s); }); return BALIK; };
  /* soubor hry pro Windows podle jména v podepsaném seznamu; otisk se kontroluje i tady, aby se nestáhla půlka staré a půlka nové verze */
  async function file(f, list) {
    const own = BALIK.own.includes(f); let d; if (own) { const r = await fetch(f.slice(5)); if (!r.ok) throw Error(f); d = new Uint8Array(await r.arrayBuffer()); } else d = b64(BALIK.app[f]);
    if (window.crypto && crypto.subtle) { const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', d))].map(x => x.toString(16).padStart(2, '0')).join(''); if (h !== list.files[f][0]) throw Error('verze ' + f); }
    return d;
  }
  /* soubory se stahují po osmi najednou, dřív se čekalo na jeden po druhém; nahrávky už zabalené jsou, ty se jen vloží */
  async function pack(items, progress) {
    const HOT = /\.ogg$/, V = [], vel = items.map(x => x[2] || 1), vse = vel.reduce((a, b) => a + b, 0); let dal = 0, stazeno = 0, zapsano = 0; const budik = [];
    const vezmi = async () => { for (;;) { while (dal - zapsano > 40) await new Promise(k => { budik.push(k); }); const i = dal++; if (i >= items.length) return; const [name, get] = items[i]; for (let z = 0; ; z++) try { const data = await get(); V[i].ok({ data, z: HOT.test(name) ? data : await deflate(data), how: HOT.test(name) ? 0 : 8 }); break; } catch (e) { if (z > 2) { V[i].no(e); return; } await new Promise(k => setTimeout(k, 700 * (z + 1))); } stazeno += vel[i]; progress(Math.floor(stazeno / vse * 100)); } };
    items.forEach((x, i) => { const q = V[i] = {}; q.p = new Promise((ok, no) => { q.ok = ok; q.no = no; }); q.p.catch(() => {}); }); for (let i = 0; i < 8; i++) vezmi();
    const parts = [], dir = [], d = new Date(), time = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, date = d.getFullYear() - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate(); let at = 0, n = 0;
    for (let i = 0; i < items.length; i++) {
      const { data, z, how } = await V[i].p, nm = txt(items[i][0]), h = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46)), sum = crc(data);
      h.setUint32(0, 0x04034b50, true); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true);
      for (const [v, o] of [[h, 4], [c, 6]]) { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 4, how, true); v.setUint16(o + 6, time, true); v.setUint16(o + 8, date, true); v.setUint32(o + 10, sum, true); v.setUint32(o + 14, z.length, true); v.setUint32(o + 18, data.length, true); v.setUint16(o + 22, nm.length, true); }
      c.setUint32(42, at, true); parts.push(h, nm, z); dir.push(c, nm); at += 30 + nm.length + z.length; n++; zapsano++; V[i] = null; for (const k of budik.splice(0)) k();
    }
    const size = dir.reduce((a, x) => a + x.byteLength, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, n, true); e.setUint16(10, n, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
    return new Blob([...parts, ...dir, e], { type: 'application/zip' });
  }
  /* celá hra k první instalaci */
  async function full(progress) {
    const B = await need(), list = JSON.parse(new TextDecoder().decode(b64(B.list)));
    return pack([...Object.keys(B.zip).map(k => ['Blackout/' + k, () => b64(B.zip[k])]), ['Blackout/data/app/soubory.json', () => b64(B.list)], ...Object.keys(list.files).map(f => ['Blackout/data/app/' + f, () => file(f, list), list.files[f][1]])], progress);
  }
  /* balíček se změnami od verze from; neznámá verze dostane všechno */
  async function diff(from, progress) {
    const B = await need(), list = JSON.parse(new TextDecoder().decode(b64(B.list))), old = B.hist[from] || {};
    return pack([['soubory.json', () => b64(B.list)], ['podpis', () => txt(B.sig)], ['CTI-ME.txt', () => txt('\ufeffTenhle soubor nerozbaluj. Spusť hru Blackout, najde si ho sama ve Stažených souborech.\r\nDo not unpack this file. Start Blackout and it will find it in your Downloads folder.\r\n')],
      ...Object.keys(list.files).filter(f => !old[f] || !list.files[f][0].startsWith(old[f])).map(f => [f, () => file(f, list), list.files[f][1]])], progress);
  }
  window.__zip = full; window.__diff = diff;
  const save = async (name, blob) => { const dl = window.claude && await claude.use('downloads'); if (!dl) { say('Stažení tady není dostupné. Otevři hru v počítači na claude.ai.'); return false; } await dl.save({ filename: name, data: blob }); return true; };
  const oops = e => say(e && e.code === 'declined' ? '' : 'Stažení se nepovedlo. Zkus to prosím znovu.', e && (e.code || e.message));
  const V = VERZE[0], mb = b => b.size < 1e6 ? Math.ceil(b.size / 1000) + ' kB' : (b.size / 1e6).toFixed(1).replace('.', ',') + ' MB';

  let blob = null; btn.onclick = async () => {
    btn.disabled = true; const lab = btn.textContent;
    try { if (!blob) { blob = await full(p => { btn.textContent = `${p} %`; }); btn.textContent = lab; } if (await save('Blackout-pro-Windows.zip', blob)) say('Staženo. ZIP rozbal (pravé tlačítko, Extrahovat vše) a ve složce Blackout spusť soubor Nainstalovat. Instalace si z internetu stáhne ještě asi 160 MB. Další verze už si hra doplní sama.'); }
    catch (e) { oops(e); } finally { btn.disabled = false; btn.textContent = lab; }
  };
  const a = document.createElement('button'); a.textContent = 'Už ji mám, chci jen aktualizaci'; a.onclick = () => page(0); btn.after(a); btn.hidden = false;

  /* stránka s aktualizací: jedno tlačítko a co je nového; from = verze, kterou má hráč v počítači, 0 = nevíme */
  function page(from) {
    say(''); document.body.classList.add('upd'); upd.hidden = false; const now = from >= V.n;
    upd.innerHTML = `<h2>${now ? 'Máš nejnovější verzi' : `Aktualizace na verzi ${V.n}`}</h2><p id="uinfo"></p><p class="btns">${now ? '' : '<button id="uget" class="big" disabled>Připravuji balíček…</button>'}<button id="uplay">Zpátky ke hře v prohlížeči</button></p><p id="unote" role="status" hidden></p><div id="unews"></div>`;
    $('uplay').onclick = () => { upd.hidden = true; upd.textContent = ''; document.body.classList.remove('upd'); if (UPD !== null) { UPD = null; SPUST().catch(() => {}); Aktual.start(); } };
    const news = () => { if ($('unews')) $('unews').innerHTML = Aktual.news(now ? V.n - 1 : from || V.n - 1); }; news(); document.addEventListener('click', e => { if (e.target.closest('[data-lang]')) setTimeout(news, 0); }); if (now) { $('uinfo').textContent = 'Není co stahovat, vrať se do hry.'; return; }
    const g = $('uget'); $('uinfo').textContent = from ? 'Stáhne se jen to, co se od tvé verze změnilo.' : 'Stránka neví, kterou verzi máš, proto stáhne všechny soubory hry. Když ji otevřeš tlačítkem ve hře, bude balíček menší.';
    diff(from, p => { g.textContent = `Připravuji balíček… ${p} %`; }).then(blob => {
      g.textContent = `Stáhnout aktualizaci, ${mb(blob)}`; g.disabled = false;
      g.onclick = async () => { g.disabled = true; try { if (await save(`Blackout-aktualizace-${V.n}.zip`, blob)) say('Staženo. Vrať se do hry, aktualizaci si najde a nainstaluje sama. Soubor nerozbaluj.'); } catch (e) { oops(e); } finally { g.disabled = false; } };
    }).catch(e => { oops(e); g.textContent = 'Zkusit znovu'; g.disabled = false; g.onclick = () => page(from); });
  }
  addEventListener('hashchange', () => { const u = /^#aktualizace(?:-(\d+))?$/.exec(location.hash); if (u && !$('title').hidden) page(+(u[1] || 0)); });
  if (UPD !== null) page(UPD);
})();
