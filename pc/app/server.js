/* Aktualizace ze serveru. Na serveru (vyrábí desktop/beta.mjs) leží beta.json s číslem vydané verze, pc/verze.json s podepsaným
   seznamem souborů a samotné soubory. Stáhne se jen to, co v počítači chybí; přerušené stahování příště naváže. */
const { session } = require('electron'), fs = require('fs').promises, path = require('path'), { over, sestav, err, sha } = require('./balicek.js');
class Server {
  constructor(web, cur) { this.web = web.replace(/\/*$/, '/'); this.cur = cur; this.dir = path.join(cur.home, 'stahuji'); this.tahne = false; this.stop = new AbortController(); }
  konec() { this.stop.abort(); }
  /* vlastní připojení okna; hra samotná internet nemá */
  async get(u, max, krok) {
    this.ses = this.ses || session.fromPartition('aktualizace'); const ven = new AbortController(), zavri = () => ven.abort(); let t = setTimeout(zavri, 20000); this.stop.signal.addEventListener('abort', zavri);
    try {
      const r = await this.ses.fetch(this.web + u, { cache: 'no-store', signal: ven.signal }); if (!r.ok) throw err('sit'); const kusy = []; let n = 0;
      for (const c = r.body.getReader(); ;) { const { done, value } = await c.read(); if (done) break; clearTimeout(t); t = setTimeout(zavri, 20000); n += value.length; if (n > max) { ven.abort(); throw err('poskozeno'); } kusy.push(value); if (krok) krok(value.length); }
      return Buffer.concat(kusy);
    } finally { clearTimeout(t); this.stop.signal.removeEventListener('abort', zavri); }
  }
  /* null, když novější verze není; jinak číslo, velikost stahování a novinky */
  async zjisti(presne) {
    const t = '?t=' + Date.now(), b = JSON.parse(await this.get('beta.json' + t, 1e5)); if (!(b.n > this.cur.n) || this.cur.bad.includes(b.n)) return null;
    const q = JSON.parse(await this.get('pc/verze.json' + t, 2e6)), raw = Buffer.from(q.list, 'base64'), M = over(raw, q.sig, this.cur), mam = new Set(), L = new Map(); if (this.cur.bad.includes(M.n)) return null;
    /* přesně = nevěřit seznamu a soubory v počítači opravdu přečíst; jen když se skládání nepovedlo */
    for (const d of [this.cur.dir, this.cur.base]) { const m = this.cur.list(d); if (m) for (const f in m.files) if (!presne || sha(await fs.readFile(path.join(d, f)).catch(() => '')) === m.files[f][0]) mam.add(f + ':' + m.files[f][0]); }
    const jinde = new Set(q.app); for (const f in M.files) { const [h, size] = M.files[f]; if (!mam.has(f + ':' + h) && !L.has(h)) L.set(h, { h, size, u: (jinde.has(f) ? 'pc/app/' + f : f.slice(5)) + '?' + h.slice(0, 12) }); }
    this.q = { raw, sig: q.sig, L }; return { n: M.n, size: [...L.values()].reduce((a, x) => a + x.size, 0), news: q.news };
  }
  async stahni(krok) {
    if (!this.q) await this.zjisti(); if (!this.q) throw err('sit'); this.tahne = true;
    try {
      const L = [...this.q.L.values()], vse = L.reduce((a, x) => a + x.size, 0) || 1; let n = 0, i = 0, chyba = null; await fs.mkdir(this.dir, { recursive: true });
      const jeden = async x => {
        const p = path.join(this.dir, x.h); try { if (sha(await fs.readFile(p)) === x.h) { krok((n += x.size) / vse); return; } } catch (e) { /* ještě stažený není */ }
        for (let z = 0; ; z++) { let ted = 0; try { const d = await this.get(x.u, x.size, k => { ted += k; krok((n += k) / vse); }); if (sha(d) !== x.h) throw err('server'); await fs.writeFile(p + '.cast', d); await fs.rename(p + '.cast', p); return; } catch (e) { n -= ted; if (z > 2 || e.code === 'ENOSPC' || this.stop.signal.aborted) throw e; await new Promise(k => setTimeout(k, 1000 * 2 ** z)); } }
      };
      await Promise.all(Array.from({ length: 4 }, async () => { while (i < L.length && !chyba) try { await jeden(L[i++]); } catch (e) { chyba = chyba || e; } })); if (chyba) { this.q = null; throw chyba; }
    } finally { this.tahne = false; }
  }
  async sestav(krok) {
    const sloz = () => { const { raw, sig, L } = this.q; return sestav(raw, sig, this.cur, (f, h) => L.has(h) ? fs.readFile(path.join(this.dir, h)) : null); };
    const n = await sloz().catch(async e => { if (e.k !== 'chybi') throw e; await this.zjisti(true); await this.stahni(krok); return sloz(); });
    await fs.rm(this.dir, { recursive: true, force: true }).catch(() => 0); return n; }
}
module.exports = { Server };
