/* Údaje o jízdě (klávesa K v autě): kolik přilnavosti bere každé kolo, na čem stojí, kolik nese, přetížení, tlak turba a na jakou vzdálenost auto zastaví. Všechno se čte přímo z fyziky. */
(function () {
'use strict';
const X = { on: false }, W = 226, H = 214, SN = { street: 'mokrá silnice', dry: 'suchá silnice', packed: 'ujetý sníh', ice: 'led', deep: 'závěj', grit: 'posypáno' }, DEC = { dry: 8, street: 5.6, grit: 4.9, packed: 3.3, ice: 1.8, deep: 4.2 }, L = s => window.Lang && Lang.cur === 'en' ? Lang.toEn(s) : s;
let c = null, g = null, t = 0, d = 1, gx = 0, gy = 0, use = [0, 0, 0, 0], vis = null; const trail = []; try { X.on = localStorage.getItem('blackout-udaje') === '1'; } catch (e) { /* bez úložiště */ }
X.toggle = () => { X.on = !X.on; try { localStorage.setItem('blackout-udaje', X.on ? '1' : '0'); } catch (e) { /* bez úložiště */ } return X.on; };
/* zastavení: vteřina, než řidič zareaguje, a potom brzdění podle povrchu pod koly */
X.stop = (u, a) => u + u * u / 2 / a;
const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }, col = k => k < .7 ? '#8fc07e' : k < 1.02 ? '#ffb454' : '#ff5a40';
X.update = (S, dt) => {
  const hud = document.getElementById('hud'), on = X.on && S.car.in; if (!c) { if (!on) return; c = document.createElement('canvas'); c.id = 'udaje'; hud.append(c); g = c.getContext('2d'); d = Math.min(2, Math.max(1, window.devicePixelRatio || 1)); c.width = W * d; c.height = H * d; } if (vis !== on) { vis = on; c.hidden = !on; hud.classList.toggle('udaje', on); } if (!on) return;
  const v = Drive.veh(S), q = v.q || {}; for (let i = 0; i < 4; i++) use[i] += (Math.min(1.6, v.w[i].k || 0) - use[i]) * Math.min(1, dt * 9); gx += (v.lay / 9.81 - gx) * Math.min(1, dt * 9); gy += (v.lax / 9.81 - gy) * Math.min(1, dt * 9); if ((t -= dt) > 0) return; t = .07;
  trail.push([gx, gy]); if (trail.length > 16) trail.shift(); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); g.font = '13px "PT Sans", "Segoe UI", sans-serif'; g.textBaseline = 'middle'; g.lineCap = 'round';
  /* auto shora a jeho kola */
  g.strokeStyle = 'rgba(243,238,223,.35)'; g.lineWidth = 1.5; rr(46, 12, 38, 92, 11); g.stroke(); g.beginPath(); g.moveTo(51, 38); g.quadraticCurveTo(65, 32, 79, 38); g.moveTo(51, 82); g.quadraticCurveTo(65, 87, 79, 82); g.stroke();
  for (let i = 0; i < 4; i++) { const w = v.w[i], l = i % 2 === 0, x = l ? 38 : 92, y = i < 2 ? 32 : 86, k = use[i], kg = (w.n || 0) / 9.81, a = Math.max(.55, Math.min(1.35, kg / 360)), ww = 13 * (.75 + .25 * a), hh = 28; g.save(); g.translate(x, y); g.rotate(-(w.d || 0)); g.fillStyle = 'rgba(243,238,223,.14)'; rr(-ww / 2, -hh / 2, ww, hh, 4); g.fill(); g.save(); g.clip(); g.fillStyle = col(k); const f = Math.min(1, k) * hh; g.fillRect(-ww / 2, hh / 2 - f, ww, f); g.restore(); g.strokeStyle = k > 1.02 ? '#ff5a40' : 'rgba(243,238,223,.6)'; g.lineWidth = 1.2; g.stroke(); g.restore(); g.fillStyle = 'rgba(243,238,223,.85)'; g.textAlign = l ? 'right' : 'left'; g.font = '11px "PT Sans", "Segoe UI", sans-serif'; g.fillText(Math.round(kg), l ? 28 : 102, y); }
  /* přetížení: kruh do 1 g */
  const cx = 176, cy = 52, R = 36; g.strokeStyle = 'rgba(243,238,223,.35)'; g.lineWidth = 1.2; for (const r of [R, R / 2]) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(cx - R, cy); g.lineTo(cx + R, cy); g.moveTo(cx, cy - R); g.lineTo(cx, cy + R); g.stroke(); trail.forEach((p, i) => { g.fillStyle = 'rgba(255,180,84,' + (i / trail.length * .4).toFixed(2) + ')'; g.beginPath(); g.arc(cx - p[0] * R, cy + p[1] * R, 2.4, 0, 7); g.fill(); }); g.fillStyle = '#ffb454'; g.beginPath(); g.arc(cx - Math.max(-1.1, Math.min(1.1, gx)) * R, cy + Math.max(-1.1, Math.min(1.1, gy)) * R, 5, 0, 7); g.fill();
  g.fillStyle = '#f3eedf'; g.textAlign = 'center'; g.font = '13px "PT Sans", "Segoe UI", sans-serif'; g.fillText(Math.hypot(gx, gy).toFixed(2).replace('.', window.Lang && Lang.cur === 'en' ? '.' : ',') + ' g', cx, 103);
  /* povrch: jeden, nebo zvlášť vlevo a vpravo */
  const s = v.w.map(w => w.s && w.s.n || 'packed'), one = s.every(n => n === s[0]), lf = s[0] === s[2], rt = s[1] === s[3]; g.textAlign = 'left'; g.fillText(one ? L(SN[s[0]] || s[0]) : lf && rt ? L(SN[s[0]] || s[0]) + ' | ' + L(SN[s[1]] || s[1]) : L('různý povrch'), 10, 127);
  /* turbo */
  if (v.sp.TB) { g.fillStyle = 'rgba(243,238,223,.75)'; g.fillText('turbo', 10, 148); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(58, 145, 156, 7); g.fillStyle = q.bo > .9 ? '#ffb454' : '#e6dfc9'; g.fillRect(58, 145, 156 * Math.min(1, q.bo || 0), 7); }
  /* za kolik zastavíš teď a za kolik na suchu */
  const u = Math.abs(v.u), a = s.reduce((n, k) => n + (DEC[k] || 3.3), 0) / 4, A = u > 1.4 ? X.stop(u, a) : 0, B = u > 1.4 ? X.stop(u, DEC.dry) : 0, m = Math.max(60, A), y = 171; g.fillStyle = 'rgba(243,238,223,.75)'; g.fillText(L('zastavíš za'), 10, y); g.textAlign = 'right'; g.fillStyle = '#f3eedf'; g.fillText(Math.round(A) + ' m', 216, y); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(10, y + 11, 206, 7); g.fillStyle = col(A / 60 * .7); g.fillRect(10, y + 11, 206 * A / m, 7); g.fillStyle = '#f3eedf'; g.fillRect(10 + 206 * B / m - 1, y + 8, 2, 13); g.fillStyle = 'rgba(243,238,223,.75)'; g.textAlign = 'left'; g.fillText(L('na suchu') + ' ' + Math.round(B) + ' m', 10, y + 31);
};
window.Udaje = X;
})();
