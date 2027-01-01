/* Výlohy obchodů. Zvenku se místo regálů kreslí jen vyfocený vnitřek kousek za sklem. Skutečné zboží se staví cestou ke dveřím a ukáže se až u nich.
   Fotky vyrábí tools/vykladni.js a tools/vykladni.py, v souboru d_vykladni_data.json jsou česky i anglicky. */
(function () {
'use strict';
const X = { on: true, V: null }, BASE = [.439, .430, .456], OBR = {};
const obr = (j, id) => OBR[j + id] || (OBR[j + id] = (() => { const im = new Image(), t = new THREE.Texture(im); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; im.onload = () => { t.needsUpdate = true; }; im.src = VYKLADNI[j][id].i; return t; })());
/* strana fotky: 0 = průčelí, 1 = zezadu, 2 a 3 = z boků; skleník má všechny čtyři a stojí uprostřed něj */
function postav() {
  X.V = {}; for (const id in VYKLADNI.cs) {
    const k = id.slice(0, -1), st = +id.slice(-1), s = Prodejny.ST[k], q = VYKLADNI.cs[id]; if (!s) continue; const bok = st > 1, sm = bok ? (st === 2 ? 1 : -1) : st ? -s.f : s.f, p = sm * ((bok ? s.w : s.d) / 2 - q.d);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(q.w, q.h), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: !s.glass })); m.position.set(s.x + (bok ? p : 0), q.h / 2, s.z + (bok ? 0 : p)); m.rotation.y = bok ? sm * Math.PI / 2 : sm > 0 ? 0 : Math.PI; m.renderOrder = 2; m.visible = false; m.name = 'vyloha_' + id; World.scene.add(m); (X.V[k] = X.V[k] || []).push({ m, id, bok, sm, j: '', o: 0, t: 0 });
  }
}
/* je = fotka má být vidět, vn = ukazuje se skutečný vnitřek, sv = jas prodejny */
X.update = (k, je, vn, dt, cam, sv) => {
  if (!X.V) { if (!window.VYKLADNI || !World.scene) return; postav(); } const L = X.V[k]; if (!L) return; const s = Prodejny.ST[k], j = VYKLADNI[Lang.cur] ? Lang.cur : 'cs';
  for (const q of L) {
    /* skleník: jen ta strana, na kterou se hráč dívá nejvíc zpříma */ let kam = je && X.on; if (kam && L.length > 1) { const a = (cam.x - s.x) / s.w, b = (cam.z - s.z) / s.d; kam = q.bok === Math.abs(a) > Math.abs(b) && (q.bok ? a : b) * q.sm > 0; }
    if (!kam && !q.o) { q.m.visible = false; continue; } const M = q.m.material; if (q.j !== j) { q.j = j; M.map = obr(j, q.id); q.c = VYKLADNI[j][q.id].c; }
    /* dokud se skutečné regály nahrávají do karty, drží je fotka */ if (kam) { q.t = 0; q.o = Dopredu.mam(M.map) ? Math.min(1, q.o + dt * 4) : q.o; } else { q.t += dt; if (!vn || q.t > 1.5 || q.t > .1 && !Dopredu.chybi && !Dopredu.chybiT) q.o = Math.max(0, q.o - dt * 3); }
    M.opacity = q.o; q.m.visible = q.o > 0; M.color.setRGB(q.c * sv.r / BASE[0], q.c * sv.g / BASE[1], q.c * sv.b / BASE[2]);
  }
};
window.Vykladni = X;
})();
