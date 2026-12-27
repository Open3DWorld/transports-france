// Rames du tramway de Montpellier, modélisées (three.js).
// Principe repris de Pocket Nature (railway.js / gorge_rail.py) : chaque caisse est un corps rigide posé sur ses DEUX points
// d'appui (bogies), si bien qu'elle suit la courbe ; caisse à profil arrondi, nez modelé, soufflets, toiture équipée.
// Matériel et livrées d'après Wikipédia (Tramway de Montpellier, § Matériel roulant) et des photos Wikimedia Commons :
//   L1 Citadis 401 (43 m, 7 caisses) : bleu, hirondelles blanches, thème de l'air (Garouste & Bonetti)
//   L2 Citadis 302 (32,5 m, 5 caisses) : orange, fleurs jaunes, rouges, orange et vertes, thème de la terre (Garouste & Bonetti)
//   L3 Citadis 402 (42 m, 7 caisses) : dégradé froid -> chaud, poissons et bijoux brodés, nez noir « masque de plongée » (Lacroix)
//   L4 Citadis 302 (32,5 m, 5 caisses) : dorée et baroque, thème du feu (Lacroix)
//   L5 CAF Urbos 100X : blanche à feuillages et animaux, « Feuilles de vie » (Barthélémy Toguo)
// Les motifs sont REDESSINÉS de façon simplifiée (évocation des livrées, pas une copie des œuvres) ; longueurs de caisses illustratives.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// profil de la caisse (demi-section : latéral w, hauteur z au-dessus du rail), du bas au milieu du toit
const HALF = [[0, .30], [1.17, .30], [1.29, .40], [1.325, .85], [1.325, 2.55], [1.30, 2.92], [1.19, 3.17], [.88, 3.32], [0, 3.38]];
const RING = [...HALF.map(([w, z]) => [-w, z]), ...HALF.slice(0, -1).reverse().map(([w, z]) => [w, z])];   // gauche (bas -> toit) puis droite (toit -> bas)
const ARC = [0]; for (let i = 1; i < RING.length; i++) ARC.push(ARC[i - 1] + Math.hypot(RING[i][0] - RING[i - 1][0], RING[i][1] - RING[i - 1][1]));
const PER = ARC.at(-1), VRING = ARC.map((a) => a / PER);
// hauteur z sur le flanc gauche -> v (0 = bas, 0,5 = faîte)
const vOfZ = (z) => { for (let i = 1; i < HALF.length; i++) { const [, za] = HALF[i - 1], [, zb] = HALF[i]; if (z <= zb) return (ARC[i - 1] + (ARC[i] - ARC[i - 1]) * Math.max(0, (z - za) / Math.max(1e-6, zb - za))) / PER; } return .5; };

export const SPEC = {
  '1': { mods: [7.4, 5.2, 6.6, 5.2, 6.6, 5.2, 7.4], len: 43, nose: 'citadis', base: '#2438a6' },
  '2': { mods: [7.6, 5.4, 6.7, 5.4, 7.6], len: 32.5, nose: 'citadis', base: '#e4481c' },
  '3': { mods: [7.4, 5.2, 6.4, 5.2, 6.4, 5.2, 7.4], len: 42, nose: 'mask', base: '#0b0c12' },
  '4': { mods: [7.6, 5.4, 6.7, 5.4, 7.6], len: 32.5, nose: 'citadis', base: '#c49a42' },
  '5': { mods: [7.2, 5.6, 6.4, 5.6, 6.4, 5.6, 7.2], len: 44, nose: 'urbos', base: '#f3f3ee' },
};
const NOSE = 1.9, GAP = .42;

const rnd = (s) => { const v = Math.sin(s * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------- livrées ----------------
const TW = 2048, TH = 512;   // u = longueur de la rame (nez compris), v = tour de la section (miroir gauche / droite)
function paintLivery(ref) {
  const S = SPEC[ref], L = S.len + 2 * NOSE, half = document.createElement('canvas'); half.width = TW; half.height = TH / 2;
  const g = half.getContext('2d'), X = (m) => m / L * TW, Y = (z) => (1 - vOfZ(z) / .5) * (TH / 2);   // Y : faîte en haut du demi-canevas
  const ppm = TW / L;
  g.fillStyle = S.base; g.fillRect(0, 0, TW, TH / 2);
  // ---- motifs ----
  const ey = 1.36;   // la texture de flanc est plus serrée en long qu'en hauteur
  if (ref === '1') {
    g.fillStyle = '#2438a6'; g.fillRect(0, 0, TW, TH / 2);
    for (let i = 0; i < L * .9; i++) hirondelle(g, rnd(i * 3.1) * TW, Y(.6 + rnd(i * 7.7) * 2.7), ppm * (.35 + rnd(i * 1.3) * .55), ey, (rnd(i * 5.3) - .5) * 1.1);
  } else if (ref === '2') {
    for (let r = 0; r < 4; r++) for (let c = 0; c * 1.04 < L + 1; c++) { const k = r * 97 + c;
      marguerite(g, X(c * 1.04 + (r % 2) * .52), Y(.62 + r * .74 + (rnd(k) - .5) * .12), ppm * (.34 + rnd(k * 3) * .09), ey, k); }
  } else if (ref === '3') {
    g.fillStyle = '#0b0c12'; g.fillRect(0, 0, TW, TH / 2);
    for (let i = 0; i < L * 2.6; i++) { const x = X(NOSE + 3 + rnd(i * 2.1) * (L - 2 * NOSE - 6)), y = Y(.9 + rnd(i * 6.3) * 2.3);
      g.globalAlpha = .5; g.fillStyle = TEINTES[i % TEINTES.length]; g.beginPath(); g.ellipse(x, y, ppm * (.2 + rnd(i) * .5), ppm * ey * (.12 + rnd(i * 9) * .5), rnd(i * 4) * 3, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    bijoux(g, 0, Y(.98), TW, Y(.42) - Y(.98), L * 40, ppm * .6, ey);
    for (let f = 0; f < L * .2; f++) { const x = rnd(f * 4.4) * TW, y = Y(1.2 + rnd(f * 6.6) * 1.7), s = ppm * (.22 + rnd(f) * .2);
      g.fillStyle = TEINTES[(f + 2) % TEINTES.length]; g.beginPath(); g.ellipse(x, y, s, s * .55, 0, 0, 7); g.moveTo(x + s * .8, y); g.lineTo(x + s * 1.5, y - s * .5); g.lineTo(x + s * 1.5, y + s * .5); g.closePath(); g.fill(); }
  } else if (ref === '4') {
    const grd = g.createLinearGradient(0, 0, 0, TH / 2); grd.addColorStop(0, '#e9cd7c'); grd.addColorStop(.5, '#bf9136'); grd.addColorStop(1, '#7d571c'); g.fillStyle = grd; g.fillRect(0, 0, TW, TH / 2);
    volutes(g, 0, 0, TW, TH / 2, L * 9, ppm);
  } else if (ref === '5') {
    feuillage(g, 0, 0, TW, TH / 2, L * 2.4, ppm * .72);
    for (let f = 0; f < L * .2; f++) grenouille(g, rnd(f * 9.9) * TW, Y(.55 + rnd(f * 3.7) * .7), ppm * (.3 + rnd(f) * .2), ey);
  }
  // ---- vitrages, portes, jupe, toiture ----
  const carte = (fond) => { const c = document.createElement('canvas'); c.width = TW; c.height = TH / 2; const x = c.getContext('2d'); x.fillStyle = fond; x.fillRect(0, 0, TW, TH / 2); return x; };
  const sp = carte('#3a3a3a'), lum = carte('#000000');
  const glassZ0 = 1.02, glassZ1 = 2.58, doorZ0 = .36;
  const rect = (c, fill, x0, x1, z0, z1) => { c.fillStyle = fill; c.fillRect(X(x0), Y(z1), X(x1) - X(x0), Y(z0) - Y(z1)); };
  const glass = (x0, x1, z0, z1) => {
    rect(g, '#05080b', x0 - .045, x1 + .045, z0 - .05, z1 + .05); rect(g, '#0e1822', x0, x1, z0, z1); rect(sp, '#ffffff', x0, x1, z0, z1); rect(lum, '#e8d5aa', x0 + .09, x1 - .09, z0 + .08, z1 - .1); rect(lum, '#000000', (x0 + x1) / 2 - .05, (x0 + x1) / 2 + .05, z0, z1); rect(lum, '#000000', x0, x1, z1 - .48, z1 - .4);
    rect(g, 'rgba(150,190,220,.30)', x0, x1, z1 - (z1 - z0) * .24, z1);
    rect(g, 'rgba(255,236,190,.22)', x0 + .04, x1 - .04, z1 - .14, z1 - .08);
    for (let s = x0 + .12; s + .34 < x1; s += .52) { rect(g, 'rgba(96,118,150,.55)', s, s + .34, z0 + .02, z0 + .42); rect(lum, '#4a3d28', s, s + .34, z0 + .02, z0 + .42); }
  };
  let x = NOSE;
  S.mods.forEach((ml, i) => {
    const cab = i === 0 || i === S.mods.length - 1, a = x + (cab && i === 0 ? .95 : .2), b = x + ml - (cab && i > 0 ? .95 : .2);
    const doors = [];
    if (S.mods.length === 5 ? i !== 1 && i !== 3 : i % 2 === 0) doors.push(x + ml * (cab ? (i === 0 ? .62 : .38) : .5));
    else doors.push(x + ml * .5);
    for (let wx = a; wx < b - .3; wx += 1.62) { const e = Math.min(b, wx + 1.52); if (doors.some((d) => e > d - .75 && wx < d + .75)) continue; glass(wx, e, glassZ0, glassZ1); }
    for (const d of doors) { rect(g, '#17181b', d - .72, d + .72, doorZ0, glassZ1 + .07); rect(sp, '#555555', d - .72, d + .72, doorZ0, glassZ1 + .07);
      glass(d - .65, d - .035, .52, glassZ1 - .02); glass(d + .035, d + .65, .52, glassZ1 - .02); }
    x += ml + GAP;
  });
  // baies de cabine : contour courbe qui remonte vers le pare-brise, montant peint devant
  for (const sens of [1, -1]) {
    const bout = sens > 0 ? L : 0, px = (d) => X(bout - sens * d);
    const forme = (c, fill) => { c.fillStyle = fill; c.beginPath(); c.moveTo(px(0), Y(3.04)); c.lineTo(px(NOSE + .15), Y(2.9));
      c.quadraticCurveTo(px(NOSE + .75), Y(2.7), px(NOSE + .8), Y(1.95)); c.quadraticCurveTo(px(NOSE + .8), Y(1.3), px(NOSE + .2), Y(1.24));
      c.lineTo(px(0), Y(1.14)); c.closePath(); c.fill(); };
    forme(g, ref === '3' || ref === '5' ? '#0b0f15' : '#0e1822'); forme(sp, '#ffffff');
    g.strokeStyle = 'rgba(150,190,220,.35)'; g.lineWidth = 5; g.beginPath(); g.moveTo(px(.3), Y(2.72)); g.lineTo(px(NOSE + .35), Y(2.62)); g.stroke();
    g.strokeStyle = S.base; g.lineWidth = X(.15) - X(0); g.beginPath(); g.moveTo(px(.82), Y(3.1)); g.lineTo(px(1.12), Y(1.1)); g.stroke();
  }
  if (ref === '3') for (const [x0, x1] of [[0, NOSE + .1], [L - NOSE - .1, L]]) { g.fillStyle = '#0b0e14'; g.fillRect(X(x0), 0, X(x1) - X(x0), TH / 2); sp.fillStyle = '#444444'; sp.fillRect(X(x0), 0, X(x1) - X(x0), TH / 2); }
  g.fillStyle = '#26292c'; g.fillRect(0, Y(.46), TW, TH / 2 - Y(.46));
  g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, Y(.52), TW, Y(.46) - Y(.52));
  sp.fillStyle = '#111111'; sp.fillRect(0, Y(.46), TW, TH / 2 - Y(.46));
  g.fillStyle = ref === '5' ? 'rgba(235,235,230,.55)' : 'rgba(205,210,214,.35)'; g.fillRect(0, 0, TW, Y(3.26));
  const compose = (src, k, couleur) => {   // moitié basse = flanc gauche, moitié haute = flanc droit (miroir)
    const c = document.createElement('canvas'); c.width = TW * k; c.height = TH * k; const h = c.getContext('2d'); h.scale(k, k);
    h.drawImage(src, 0, TH / 2); h.save(); h.translate(0, TH / 2); h.scale(1, -1); h.drawImage(src, 0, 0); h.restore();
    const tx = new THREE.CanvasTexture(c); if (couleur) tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping; return tx;
  };
  return { map: compose(half, 1, true), spec: compose(sp.canvas, .5, false), lit: compose(lum.canvas, .5, true) };
}
const TEINTES = ['#ff3f8e', '#b7e01f', '#19b9d9', '#ffd21f', '#8a4bd6', '#ff6b21', '#2f7be8'];
function hirondelle(g, x, y, s, ey, a) {
  g.save(); g.translate(x, y); g.scale(1, ey); g.rotate(a); g.scale(s, s); g.fillStyle = '#ffffff'; g.beginPath();
  g.moveTo(0, -.12); g.quadraticCurveTo(-.5, -.5, -1.3, -.3); g.quadraticCurveTo(-.55, -.12, -.2, .14); g.lineTo(-.45, .66); g.lineTo(0, .3); g.lineTo(.45, .66); g.lineTo(.2, .14); g.quadraticCurveTo(.55, -.12, 1.3, -.3); g.quadraticCurveTo(.5, -.5, 0, -.12); g.fill(); g.restore();
}
function marguerite(g, x, y, r, ey, k) {
  const P = [['#f8d61c', '#d9301c'], ['#43a235', '#f8d61c'], ['#f4901a', '#43a235'], ['#f8d61c', '#43a235']][Math.abs(k * 7) % 4];
  g.fillStyle = P[0]; for (let q = 0; q < 6; q++) { const a = q * Math.PI / 3 + (k % 5) * .2; g.beginPath(); g.ellipse(x + Math.cos(a) * r * .58, y + Math.sin(a) * r * .58 * ey, r * .42, r * .42 * ey, 0, 0, 7); g.fill(); }
  g.fillStyle = P[1]; g.beginPath(); g.ellipse(x, y, r * .34, r * .34 * ey, 0, 0, 7); g.fill();
}
function bijoux(g, x0, y0, w, h, n, ppm, ey) {
  for (let i = 0; i < n; i++) { const x = x0 + rnd(i * 1.9) * w, y = y0 + rnd(i * 5.7) * h, s = ppm * (.04 + rnd(i * 3.1) * .1);
    g.fillStyle = TEINTES[(i * 3) % TEINTES.length]; g.beginPath(); g.ellipse(x, y, s, s * ey, 0, 0, 7); g.fill();
    if (i % 5 === 0) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.5; g.stroke(); } }
}
function volutes(g, x0, y0, w, h, n, ppm) {
  for (let i = 0; i < n; i++) { const x = x0 + rnd(i * 2.7) * w, y = y0 + rnd(i * 6.1) * h, r = ppm * (.16 + rnd(i * 3.3) * .34);
    g.strokeStyle = i % 3 ? 'rgba(66,38,10,.72)' : 'rgba(255,238,178,.7)'; g.lineWidth = 1.5 + rnd(i) * 3; g.beginPath();
    for (let a = 0; a < 8; a += .22) { const rr = r * (1 - a / 9), b = a * 1.15 * (i % 2 ? 1 : -1) + i; g.lineTo(x + Math.cos(b) * rr, y + Math.sin(b) * rr); } g.stroke(); }
}
function feuillage(g, x0, y0, w, h, n, ppm) {
  for (let v = 0; v < n; v++) { let x = x0 + rnd(v * 3.9) * w, y = y0 + rnd(v * 7.1) * h, a = rnd(v * 2.2) * 6.3;
    for (let k = 0; k < 14; k++) { const nx = x + Math.cos(a) * ppm * .2, ny = y + Math.sin(a) * ppm * .2; g.strokeStyle = '#2f5f2a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
      if (k % 2 === 0) { const s = ppm * (.08 + rnd(v * 11 + k) * .13), la = a + (k % 4 ? 1.2 : -1.2); g.fillStyle = ['#236a2c', '#4f9c3c', '#7fbb52', '#2f8a39'][(v + k) % 4];
        g.beginPath(); g.ellipse(nx + Math.cos(la) * s, ny + Math.sin(la) * s, s, s * .62, la, 0, 7); g.fill(); }
      if (rnd(v * 13 + k) > .94) { g.fillStyle = '#cf2f22'; g.beginPath(); g.arc(nx, ny, ppm * .06, 0, 7); g.fill(); }
      x = nx; y = ny; a += (rnd(v * 17 + k) - .5) * .9; } }
}
function grenouille(g, x, y, s, ey) {
  g.save(); g.translate(x, y); g.scale(s, s * ey); g.fillStyle = '#1f7a30'; g.beginPath(); g.ellipse(0, 0, .8, .55, 0, 0, 7); g.fill();
  g.strokeStyle = '#1f7a30'; g.lineWidth = .18; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * .5, .2); g.lineTo(q * 1.2, .05); g.lineTo(q * 1.05, .8); g.stroke(); }
  for (const q of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(q * .42, -.5, .24, 0, 7); g.fill(); g.fillStyle = '#c92a20'; g.beginPath(); g.arc(q * .42, -.5, .11, 0, 7); g.fill(); }
  g.restore();
}
function paintFront(ref) {   // nez déroulé : u = d'un flanc à l'autre (0,5 = axe), v = hauteur (0,30 .. 3,38 m)
  const S = SPEC[ref], W = 1024, H = 512, ppm = 190;
  const toile = (fond) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = fond; x.fillRect(0, 0, W, H); return x; };
  const g = toile(S.base), sp = toile('#3a3a3a'), lum = toile('#000000');
  const X = (u) => u * W, Y = (h) => (1 - (h - .3) / 3.08) * H;
  if (ref === '1') { g.fillStyle = '#2438a6'; g.fillRect(0, 0, W, H); for (const [u, h, s, a] of [[.12, .9, 40, -.3], [.86, 1.05, 44, .25], [.24, 3.12, 30, .2], [.8, 3.08, 26, -.2]]) hirondelle(g, X(u), Y(h), s, .8, a); }
  if (ref === '2') for (let r = 0; r < 4; r++) for (let c = 0; c < 11; c++) { const k = r * 31 + c; marguerite(g, X((c + (r % 2) * .5) / 10), Y(.62 + r * .76), 34 + rnd(k) * 9, .82, k); }
  if (ref === '3') { g.fillStyle = '#0b0c12'; g.fillRect(0, 0, W, H); bijoux(g, 0, Y(1.12), W, Y(.45) - Y(1.12), 900, ppm * .42, .8); g.fillStyle = 'rgba(11,12,18,.28)'; g.fillRect(0, Y(1.12), W, Y(.45) - Y(1.12)); }
  if (ref === '4') { const d = g.createLinearGradient(0, 0, 0, H); d.addColorStop(0, '#e9cd7c'); d.addColorStop(.55, '#bf9136'); d.addColorStop(1, '#7d571c'); g.fillStyle = d; g.fillRect(0, 0, W, H); volutes(g, 0, 0, W, H, 260, ppm * .8); }
  if (ref === '5') { feuillage(g, 0, Y(1.45), W, Y(.45) - Y(1.45), 120, ppm * .5); for (const u of [.37, .63, .14, .86]) grenouille(g, X(u), Y(.78), 36, .8); }
  const trace = (c, pts, fill) => { c.fillStyle = fill; c.beginPath(); c.moveTo(X(pts[0][0]), Y(pts[0][1])); for (let i = 1; i < pts.length; i++) { const q = pts[i];
    if (q.length === 4) c.quadraticCurveTo(X(q[0]), Y(q[1]), X(q[2]), Y(q[3])); else c.lineTo(X(q[0]), Y(q[1])); } c.closePath(); c.fill(); };
  const PB = (m) => [[.245 - m, 2.96 + m], [.5, 3.3 + m, .755 + m, 2.96 + m], [.835 + m, 2.25, .735 + m, 1.55 - m], [.5, 1.12 - m * 2, .265 - m, 1.55 - m], [.165 - m, 2.25, .245 - m, 2.96 + m]];
  const BAIE = (m, q) => [[.02, 1.36 - m], [.13 + m, 1.36 - m], [.215 + m, 1.42, .19 + m, 1.9], [.17 + m, 2.6 + m, .12 + m, 2.9 + m], [.02, 2.78 + m]].map((a) => a.map((v, i) => (i % 2 === 0 && q ? 1 - v : v)));
  if (ref === '5') trace(g, [[.19, 3.05], [.5, 3.45, .81, 3.05], [.9, 1.9, .76, 1.42], [.5, .98, .24, 1.42], [.1, 1.9, .19, 3.05]], '#0a0c10');
  trace(g, PB(.016), '#05070a'); trace(g, PB(0), '#0f1924'); trace(sp, PB(0), '#ffffff'); trace(lum, PB(-.02), '#2c261a');
  for (const q of [false, true]) { trace(g, BAIE(.012, q), '#05070a'); trace(g, BAIE(0, q), '#0f1924'); trace(sp, BAIE(0, q), '#ffffff'); trace(lum, BAIE(-.012, q), '#b59f74'); }
  const refl = g.createLinearGradient(X(.25), Y(3.1), X(.7), Y(1.3)); refl.addColorStop(0, 'rgba(175,208,238,.6)'); refl.addColorStop(.4, 'rgba(120,160,192,.2)'); refl.addColorStop(.68, 'rgba(0,0,0,0)'); trace(g, PB(-.018), refl);
  g.strokeStyle = '#030406'; g.lineWidth = 6; g.lineCap = 'round'; for (const [a, b] of [[.45, .36], [.56, .65]]) { g.beginPath(); g.moveTo(X(a), Y(1.34)); g.lineTo(X(b), Y(2.05)); g.stroke(); }
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, Y(.72), W, 4);
  for (const u of [.31, .69]) { g.fillStyle = '#15181c'; g.beginPath(); g.ellipse(X(u), Y(.98), 46, 20, 0, 0, 7); g.fill(); sp.fillStyle = '#ffffff'; sp.beginPath(); sp.ellipse(X(u), Y(.98), 42, 17, 0, 0, 7); sp.fill(); }
  g.fillStyle = '#23262a'; g.fillRect(0, Y(.47), W, H - Y(.47)); sp.fillStyle = '#111111'; sp.fillRect(0, Y(.47), W, H - Y(.47));
  const tx = (c, couleur) => { const x = new THREE.CanvasTexture(c.canvas); if (couleur) x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; return x; };
  return { map: tx(g, true), spec: tx(sp, false), lit: tx(lum, true) };
}

// ---------------- nez : surface continue, largeur selon le profil de caisse, avancée selon la hauteur ----------------
const NW = [[.30, 1.17], [.40, 1.29], [.85, 1.325], [2.55, 1.325], [2.92, 1.30], [3.17, 1.19], [3.32, .88], [3.38, 0]];
const NX = [[.30, 1.40], [.50, 1.74], [.80, 1.90], [1.15, 1.88], [1.50, 1.74], [2.0, 1.48], [2.5, 1.14], [2.95, .74], [3.17, .46], [3.32, .24], [3.38, .08]];
const interp = (T, h) => { let i = 1; while (i < T.length - 1 && T[i][0] < h) i++; const [a, va] = T[i - 1], [b, vb] = T[i]; return va + (vb - va) * Math.max(0, Math.min(1, (h - a) / (b - a))); };
const NH = [.30, .40, .50, .65, .80, .92, 1.05, 1.15, 1.3, 1.5, 1.75, 2.0, 2.25, 2.5, 2.75, 2.95, 3.06, 3.17, 3.26, 3.32, 3.36, 3.38];
function noseP(h, phi, dir, ml, e = 0) {
  const c = Math.pow(Math.max(0, Math.cos(phi)), 2 / 2.7), s = Math.sign(Math.sin(phi)) * Math.pow(Math.abs(Math.sin(phi)), 2 / 2.7);
  return [dir * (ml / 2 + (interp(NX, h) + e) * c), h, s * (interp(NW, h) + e)];
}
function nappe(dir, ml, hs, a, b, n, e, uvf) {
  const pos = [], uv = [], idx = [];
  for (const h of hs) for (let k = 0; k <= n; k++) { const phi = a + (b - a) * k / n; pos.push(...noseP(h, phi, dir, ml, e)); uv.push(...uvf(h, phi)); }
  for (let j = 0; j < hs.length - 1; j++) for (let k = 0; k < n; k++) { const q = j * (n + 1) + k, r = q + n + 1; dir > 0 ? idx.push(q, q + 1, r, q + 1, r + 1, r) : idx.push(q, r, q + 1, q + 1, r, r + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// ---------------- géométrie ----------------
// caisse : anneaux du profil le long de x ; nez éventuel à une extrémité (dir +1 : avant en +x)
function bodyGeo(len, u0, uScale, nose, kind) {
  const pos = [], uv = [], idx = [], rings = [];
  const xs = [-len / 2, len / 2];
  const addRing = (x, shrink, rec, zs) => { const base = pos.length / 3;
    for (let i = 0; i < RING.length; i++) { const [w, z] = RING[i], zz = z * zs, back = rec(z); pos.push(x + back, zz, w * shrink(z)); uv.push((u0 + (x + back + len / 2)) * uScale, VRING[i]); }
    rings.push(base); };
  const flat = () => 1, none = () => 0;
  const noseSteps = 11, nr = (t) => (z) => {
    // pare-brise : la partie haute recule (plus pour le masque Lacroix), le bas reste plein ; en plan le nez s'arrondit
    const k = kind === 'urbos' ? .32 : kind === 'mask' ? .62 : .5, up = Math.max(0, (z - 1.05) / 2.33);
    return nose.dir * NOSE * t * (1 - k * up ** 1.25 - (z < .55 ? .25 * (.55 - z) / .25 : 0));
  };
  if (nose.dir < 0) for (let s = noseSteps; s >= 1; s--) { const t = s / noseSteps; addRing(xs[0], (z) => 1 - (kind === 'urbos' ? .26 : kind === 'mask' ? .42 : .34) * t * t * t * (z > 3.1 ? 1.25 : 1), nr(t), 1 - .035 * t * t); }
  addRing(xs[0], flat, none, 1); addRing(xs[1], flat, none, 1);
  if (nose.dir > 0) for (let s = 1; s <= noseSteps; s++) { const t = s / noseSteps; addRing(xs[1], (z) => 1 - (kind === 'urbos' ? .26 : kind === 'mask' ? .42 : .34) * t * t * t * (z > 3.1 ? 1.25 : 1), nr(t), 1 - .035 * t * t); }
  const n = RING.length;
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n - 1; i++) { const a = rings[r] + i, b = rings[r + 1] + i; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  // faces d'extrémité (fermées) : face avant texturée si nez, sinon pignon sombre (caché par le soufflet)
  const caps = [];
  for (const end of [0, rings.length - 1]) { const p = [], u = [], ix = [], b0 = rings[end];
    let cx = 0, cy = 0, cz = 0; for (let i = 0; i < n; i++) { cx += pos[(b0 + i) * 3]; cy += pos[(b0 + i) * 3 + 1]; cz += pos[(b0 + i) * 3 + 2]; } cx /= n; cy /= n; cz /= n;
    p.push(cx, cy, cz); u.push(.5 + cz / 2.66, cy / 3.4);
    for (let i = 0; i < n; i++) { const X_ = pos[(b0 + i) * 3], Y_ = pos[(b0 + i) * 3 + 1], Z_ = pos[(b0 + i) * 3 + 2]; p.push(X_, Y_, Z_); u.push(.5 + Z_ / 2.66, Y_ / 3.4); }
    const front = (end === 0 && nose.dir < 0) || (end > 0 && nose.dir > 0), outward = end === 0 ? -1 : 1;
    for (let i = 1; i < n; i++) outward > 0 ? ix.push(0, i, i + 1) : ix.push(0, i + 1, i);
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); cg.setIndex(ix); cg.computeVertexNormals();
    caps.push({ g: cg, front }); }
  return { g, caps };
}

const matCache = {};
let CIEL = null;
function ciel() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), d = g.createLinearGradient(0, 0, 0, 128);
  d.addColorStop(0, '#5f94d6'); d.addColorStop(.42, '#cfe2f4'); d.addColorStop(.5, '#e8ddc8'); d.addColorStop(.62, '#8d8272'); d.addColorStop(1, '#4a453d'); g.fillStyle = d; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(rnd(i) * 256, 14 + rnd(i * 3) * 34, 8 + rnd(i * 5) * 18, 3 + rnd(i * 7) * 5, 0, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const brillant = (p) => new THREE.MeshPhongMaterial({ map: p.map, specularMap: p.spec, emissiveMap: p.lit, emissive: '#000000', specular: '#8fa3b4', shininess: 80,
  envMap: CIEL || (CIEL = ciel()), combine: THREE.MixOperation, reflectivity: .1, side: THREE.DoubleSide });
function mats(ref) {
  if (matCache[ref]) return matCache[ref];
  return (matCache[ref] = {
    body: brillant(paintLivery(ref)),
    front: brillant(paintFront(ref)),
    lamp: new THREE.MeshBasicMaterial({ color: '#fff7dc' }),
    feu: new THREE.MeshBasicMaterial({ color: '#e3231c' }),
  });
}
let NUIT = -1;
export function setTramNuit(n) {
  const v = Math.round(Math.max(0, Math.min(1, n)) * 20) / 20; if (v === NUIT) return; NUIT = v;
  for (const M of Object.values(matCache)) for (const m of [M.body, M.front]) { m.reflectivity = .1 * (1 - .85 * v); m.emissive.set('#ffd9a0').multiplyScalar(.62 * v); }
}
const geoCache = {};
function moduleParts(ref, i) {
  const key = ref + ':' + i; if (geoCache[key]) return geoCache[key];
  const S = SPEC[ref], L = S.len + 2 * NOSE, n = S.mods.length;
  let off = NOSE; for (let k = 0; k < i; k++) off += S.mods[k] + GAP;
  const dir = i === n - 1 ? 1 : i === 0 ? -1 : 0, ml = S.mods[i];
  const b = bodyGeo(ml, off, 1 / L, { dir: 0 }, S.nose);
  return (geoCache[key] = { ...b, ml, dir });
}
const boxG = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const G = { roofBox: boxG(2.6, .32, 1.5), roofLow: boxG(1.6, .22, 1.2), bellow: boxG(GAP + .25, 2.75, 2.35), bogie: boxG(2.3, .3, 1.9),
  arm: new THREE.CylinderGeometry(.04, .04, 1, 5), head: boxG(.12, .06, 1.7), lampG: new THREE.SphereGeometry(.11, 10, 8) };

// V108 : les pièces d'une voiture sont fusionnées par famille (caisse, face avant, parties unies, phares) et mises en
// cache par ligne et type de voiture : 3 à 4 maillages par voiture au lieu d'une douzaine à parcourir à chaque image.
const UNI = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
function teinte(geo, hex) {
  const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo;
}
const carCache = {};
const RC = new THREE.Raycaster(), VISE = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
function surface(geo, dir, y, z) {   // abscisse exacte de la face du nez à la hauteur y et au latéral z
  const m = new THREE.Mesh(geo, VISE); m.updateMatrixWorld(); RC.set(new THREE.Vector3(dir * 40, y, z), new THREE.Vector3(-dir, 0, 0));
  const h = RC.intersectObject(m)[0]; return h ? h.point.x : null;
}
const G2 = { pli: boxG(.055, 2.78, 2.42), coeur: boxG(GAP + .25, 2.66, 2.2), roue: new THREE.CylinderGeometry(.31, .31, .11, 18).rotateX(Math.PI / 2), jante: new THREE.CylinderGeometry(.16, .16, .03, 14).rotateX(Math.PI / 2),
  latte: boxG(.07, .035, 1.28), retro: boxG(.1, .34, .16), tige: boxG(.05, .05, .2), optique: new THREE.SphereGeometry(.1, 14, 10).scale(.45, .85, 1.35), coffre: boxG(1, .14, 1.5), jupe: boxG(1, .14, .05) };
function carParts(ref, i) {
  const key = ref + ':' + i; if (carCache[key]) return carCache[key];
  const S = SPEC[ref], n = S.mods.length, P = moduleParts(ref, i), front = [], uni = [], lamp = [], o = new THREE.Object3D(); let ombre = false, nez = null;
  const pose = (g, x, y, z, sy = 1, rz = 0, sx = 1) => { o.position.set(x, y, z); o.scale.set(sx, sy, 1); o.rotation.set(0, 0, rz); o.updateMatrix(); return g.clone().applyMatrix4(o.matrix); };
  const unie = (g, hex, x = 0, y = 0, z = 0, sy, rz, sx) => uni.push(teinte(pose(g, x, y, z, sy, rz, sx), hex));
  for (const c of P.caps) unie(c.g, '#2a2b2d');
  if (P.dir !== 0) {
    nez = nappe(P.dir, P.ml, NH, -Math.PI / 2, Math.PI / 2, 40, 0, (h, phi) => [(phi + Math.PI / 2) / Math.PI, (h - .3) / 3.08]); front.push(nez);
    for (const s of [-1, 1]) for (const [phi, k] of [[.56, 1], [.74, .62]]) { const [x, y, z] = noseP(.98, s * phi, P.dir, P.ml, .0); lamp.push(pose(G2.optique, x, y, z, k)); }
  }
  if (P.dir !== 0) for (const s of [-1, 1]) { unie(G2.tige, '#14161a', P.dir * (P.ml / 2 - .05), 2.68, s * 1.38); unie(G2.retro, '#14161a', P.dir * (P.ml / 2 + .02), 2.55, s * 1.48); }
  // toiture : carénage continu, coffres à grilles, un seul pantographe
  unie(G2.coffre, S.base, 0, 3.4, 0, 1, 0, P.ml - .8);
  if (i % 2 === 0 || n === 5) { const gros = i % 4 === 0, cx = (rnd(i + +ref) - .5) * (P.ml - 3.4); unie(gros ? G.roofBox : G.roofLow, '#cdd1d4', cx, 3.6, 0); ombre = true;
    for (let k = -3; k <= 3; k++) unie(G2.latte, '#5d636a', cx + k * (gros ? .3 : .19), gros ? 3.77 : 3.72, 0); }
  if (i === 1) {
    unie(G.roofLow, '#2c2d2f', 0, 3.55, 0);
    for (const z of [-.34, .34]) { unie(G.arm, '#4a4f55', -.55, 4.3, z, 1.9, -.95, 1.8); unie(G.arm, '#4a4f55', -.45, 5.1, z * .55, 1.8, .85, 1.6); } unie(G.head, '#3a3d41', -1.1, 5.76, 0);
  }
  // bogies à roues visibles, jupes entre les bogies, soufflet plissé
  const porteur = P.dir !== 0 || i % 2 === 1 || n === 5, bx = P.dir * (P.ml / 2 - 1.8);
  if (porteur) { unie(G.bogie, '#202124', bx, .34, 0); for (const dx of [-.78, .78]) for (const s of [-1, 1]) { unie(G2.roue, '#141517', bx + dx, .31, s * .98); unie(G2.jante, '#8f969d', bx + dx, .31, s * 1.05); } }
  else for (const s of [-1, 1]) unie(G2.jupe, '#26292c', 0, .27, s * 1.2, 1, 0, P.ml - .6);
  if (i < n - 1) { const x0 = P.ml / 2; unie(G2.coeur, '#191a1d', x0 + GAP / 2, 1.85, 0); for (let k = 0; k < 4; k++) unie(G2.pli, '#383b40', x0 + .04 + k * (GAP - .08) / 3, 1.85, 0); }
  const un = (l) => (l.length ? (l.length === 1 ? l[0] : mergeGeometries(l)) : null);
  return (carCache[key] = { body: P.g, front: un(front), uni: un(uni), lamp: un(lamp), ombre, ml: P.ml, dir: P.dir, nez });
}

// ---------------- girouette : ligne et destination, comme sur la vraie rame ----------------
const girouettes = {}, panneaux = {};
function girouetteGeo(ref, ml) {
  return panneaux[ref] || (panneaux[ref] = nappe(1, ml, [2.58, 2.68, 2.78, 2.88], -.52, .52, 12, .03, (h, phi) => [(.52 - phi) / 1.04, (h - 2.58) / .3]));
}
function girouetteMat(ref, dest) {
  const k = ref + '|' + dest; if (girouettes[k]) return girouettes[k];
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#05060a'; g.fillRect(0, 0, 512, 128);
  g.fillStyle = '#ffae2b'; g.textBaseline = 'middle'; g.font = 'bold 84px sans-serif'; g.fillText(ref, 16, 68);
  const texte = dest || 'TaM'; let s = 66; do { g.font = 'bold ' + s + 'px sans-serif'; s -= 3; } while (g.measureText(texte).width > 400 && s > 24); g.fillText(texte, 92, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return (girouettes[k] = new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }));
}

export function makeTrain(ref, scene) {
  const S = SPEC[ref], M_ = mats(ref), mods = [], n = S.mods.length; let gir = null;
  for (let i = 0; i < n; i++) {
    const C = carParts(ref, i), grp = new THREE.Group(); grp.userData.tramCar = true;
    const add = (geo, mat, cast, receive) => { if (!geo) return null; const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = receive; m.matrixAutoUpdate = false; grp.add(m); return m; };
    add(C.body, M_.body, true, true); add(C.front, M_.front, false, false); add(C.uni, UNI, C.ombre, false); add(C.lamp, C.dir < 0 ? M_.feu : M_.lamp, false, false);
    if (C.dir > 0 && C.nez) gir = add(girouetteGeo(ref, C.ml), girouetteMat(ref, ''), false, false);
    scene.add(grp); mods.push({ grp, ml: C.ml });
  }
  return { ref, mods, len: S.len + 2 * NOSE, setDest(dest) { if (gir) gir.material = girouetteMat(ref, dest); } };
}
// pose : d = abscisse de l'AVANT de la rame sur le chemin ; dir +1 = la rame avance dans le sens du chemin.
// chaque caisse s'appuie sur ses deux extrémités (points de bogie) -> elle épouse la courbe ; voie de droite (±1,8 m).
// calage sur les rails réels (tramrails.js) : snap(x, y, ux, uy) → { x, y, z } de la voie OSM la plus proche
let SNAP = null; export const setTramSnap = (f) => { SNAP = f; };
let VOIE = null; export const setTramVoie = (f) => { VOIE = f; };
export function placeTrain(T, at, P, d, dir, setOff = 1.65) {
  // V155 : les extrémités de toutes les caisses sont prises sur la même courbe (la voie), mesurées le long de cette courbe
  const V = VOIE?.(P, at, dir, setOff), n = T.mods.length; let vis = false;
  let s = (V ? V.u(d) : d) - dir * NOSE;
  const long = V ? V.len : P.len;
  for (let k = n - 1; k >= 0; k--) {   // de l'avant (dernière caisse, nez +x) vers l'arrière
    const m = T.mods[k], sf = s, sr = s - dir * m.ml; s = sr - dir * GAP;
    if (Math.min(sf, sr) < 0 || Math.max(sf, sr) > long) { m.grp.visible = false; continue; }
    let a, b, ox = 0, oy = 0, dz = .03;
    if (V) { a = V.at(sf); b = V.at(sr); }
    else { a = at(P, sf); b = at(P, sr); const c = Math.atan2(a.y - b.y, a.x - b.x); ox = Math.sin(c) * setOff; oy = -Math.cos(c) * setOff; dz = .12; }
    const ang = Math.atan2(a.y - b.y, a.x - b.x);
    m.grp.visible = vis = true;
    m.grp.position.set((a.x + b.x) / 2 + ox, (a.z + b.z) / 2 + dz, -((a.y + b.y) / 2 + oy));
    m.grp.rotation.set(0, ang, Math.atan2(a.z - b.z, Math.hypot(a.x - b.x, a.y - b.y)), 'YZX');
  }
  return vis;
}
export { NOSE, GAP };
