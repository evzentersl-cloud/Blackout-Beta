/* Balíček s aktualizací: ZIP, ve kterém je podepsaný seznam souborů nové verze a ty soubory, které se změnily.
   Zbytek se vezme z verze, která je v počítači. Nic se nepoužije, dokud nesedí podpis a otisk každého souboru. */
const fs = require('fs').promises, path = require('path'), zlib = require('zlib'), crypto = require('crypto'), { promisify } = require('util');
const inflate = promisify(zlib.inflateRaw), sha = b => crypto.createHash('sha256').update(b).digest('hex');
const KEY = 'MCowBQYDK2VwAyEAnJ1eZeqVObeB2qDspZItfjR/jRbyVkwhgwSmRidvMko=';
const err = k => Object.assign(Error(k), { k });
/* obsah ZIPu jako jméno -> funkce, která soubor rozbalí */
function unzip(b) {
  let e = b.length - 22; while (e >= 0 && b.readUInt32LE(e) !== 0x06054b50) e--; if (e < 0) throw err('nedostazeno');
  const out = new Map(); let p = b.readUInt32LE(e + 16);
  for (let i = b.readUInt16LE(e + 10); i > 0; i--) {
    if (b.readUInt32LE(p) !== 0x02014b50) throw err('poskozeno');
    const how = b.readUInt16LE(p + 10), size = b.readUInt32LE(p + 20), full = b.readUInt32LE(p + 24), n = b.readUInt16LE(p + 28), at = b.readUInt32LE(p + 42);
    out.set(b.toString('utf8', p + 46, p + 46 + n), async () => { const s = at + 30 + b.readUInt16LE(at + 26) + b.readUInt16LE(at + 28), d = b.subarray(s, s + size); return how ? inflate(d, { maxOutputLength: full + 1 }) : d; });
    p += 46 + n + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return out;
}
/* ověří podepsaný seznam souborů nové verze a vrátí ho; starší verzi ani cizí seznam nepustí dál */
function over(raw, podpis, cur) {
  const sig = Buffer.from(String(podpis), 'base64');
  if (!crypto.verify(null, raw, { key: Buffer.from(KEY, 'base64'), format: 'der', type: 'spki' }, sig)) throw err('podpis');
  const M = JSON.parse(raw); if (M.n <= cur.n) throw err('stara'); if (parseInt(process.versions.electron, 10) < M.electron) throw err('okno');
  for (const f in M.files) if (!/^[\w.-]+(\/[\w.-]+)*$/.test(f) || f.split('/').includes('..')) throw err('poskozeno'); return M;
}
/* balíček ze Stažených souborů */
async function install(file, cur, step) {
  const Z = unzip(await fs.readFile(file)); if (!Z.has('soubory.json') || !Z.has('podpis')) throw err('cizi');
  const raw = await Z.get('soubory.json')(), podpis = (await Z.get('podpis')()).toString('utf8');
  return sestav(raw, podpis, cur, f => Z.has(f) ? Z.get(f)().catch(() => { throw err('poskozeno'); }) : null, step);
}
/* složí novou verzi vedle hry a vrátí její číslo; do té doby se nic nemění. vezmi(jméno, otisk) dá nový soubor, nebo null, když se nezměnil */
async function sestav(raw, podpis, cur, vezmi, step) {
  const M = over(raw, podpis, cur), names = Object.keys(M.files);
  const to = path.join(cur.home, String(M.n)), tmp = to + '.nova'; await fs.rm(tmp, { recursive: true, force: true });
  for (let i = 0; i < names.length; i++) {
    const f = names[i], [h, size] = M.files[f];
    let d = await vezmi(f, h); if (d) { if (sha(d) !== h) throw err('poskozeno'); }
    else for (const from of [cur.dir, cur.base]) { try { const x = await fs.readFile(path.join(from, f)); if (x.length === size && sha(x) === h) { d = x; break; } } catch (e) { /* v téhle verzi není */ } }
    if (!d) throw err('chybi'); const p = path.join(tmp, f); await fs.mkdir(path.dirname(p), { recursive: true }); await fs.writeFile(p, d); if (step) step((i + 1) / names.length);
  }
  await fs.writeFile(path.join(tmp, 'soubory.json'), raw); await fs.rm(to, { recursive: true, force: true }); await fs.rename(tmp, to);
  await fs.writeFile(cur.mark, JSON.stringify({ n: M.n, start: 0, bad: cur.bad.filter(n => n !== M.n) })); return M.n;
}
module.exports = { install, sestav, over, err, sha };
