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
  '1': { mods: [7.4, 5.2, 6.6, 5.2, 6.6, 5.2, 7.4], len: 43, nose: 'citadis', base: '#2a5fd2' },
  '2': { mods: [7.6, 5.4, 6.7, 5.4, 7.6], len: 32.5, nose: 'citadis', base: '#e4481c' },
  '3': { mods: [7.4, 5.2, 6.4, 5.2, 6.4, 5.2, 7.4], len: 42, nose: 'mask', base: '#1d2a5a' },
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
  if (ref === '1') {   // hirondelles blanches, planantes, de tailles variées
    const swallow = (x, y, s, a) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.beginPath();
      g.moveTo(0, 0); g.quadraticCurveTo(-.55, -.35, -1.25, -.18); g.quadraticCurveTo(-.6, -.05, -.25, .12);   // aile gauche
      g.lineTo(-.55, .62); g.lineTo(-.12, .28); g.lineTo(0, .72); g.lineTo(.12, .28); g.lineTo(.55, .62); g.lineTo(.25, .12);   // queue fourchue
      g.quadraticCurveTo(.6, -.05, 1.25, -.18); g.quadraticCurveTo(.55, -.35, 0, 0); g.closePath(); g.fillStyle = '#ffffff'; g.fill(); g.restore(); };
    for (let i = 0; i < L * 1.1; i++) { const x = rnd(i * 3.1) * TW, y = Y(.6 + rnd(i * 7.7) * 2.75), s = ppm * (.35 + rnd(i * 1.3) * .55); swallow(x, y, s, (rnd(i * 5.3) - .5) * 1.2); }
  } else if (ref === '2') {   // grosses fleurs à pétales ronds, très serrées
    const cols = ['#f7d21a', '#4ea63a', '#f29a1c', '#d6281a', '#f7d21a', '#e86a18'];
    for (let i = 0; i < L * 7; i++) { const x = rnd(i * 2.3) * TW, y = rnd(i * 9.1) * TH / 2, r = ppm * (.38 + rnd(i * 4.4) * .5), c = cols[i % cols.length], c2 = cols[(i + 3) % cols.length];
      g.fillStyle = c; for (let p = 0; p < 6; p++) { const a = p * Math.PI / 3 + rnd(i); g.beginPath(); g.arc(x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62, r * .46, 0, 7); g.fill(); }
      g.fillStyle = c2; g.beginPath(); g.arc(x, y, r * .36, 0, 7); g.fill(); }
  } else if (ref === '3') {   // dégradé froid -> chaud le long de la rame, bandes ondulées, chaînettes de sequins et poissons
    const stops = ['#2346a8', '#1f8fb0', '#2fae6a', '#a6d21c', '#e8c51a', '#ee8a1c', '#e2406e', '#8a3fb2'];
    const grd = g.createLinearGradient(0, 0, TW, 0); stops.forEach((c, i) => grd.addColorStop(i / (stops.length - 1), c)); g.fillStyle = grd; g.fillRect(0, 0, TW, TH / 2);
    for (let b = 0; b < 26; b++) { const y0 = rnd(b * 3.3) * TH / 2; g.beginPath(); g.moveTo(0, y0);
      for (let x = 0; x <= TW; x += 32) g.lineTo(x, y0 + Math.sin(x / 90 + b) * 14 + Math.sin(x / 31 + b * 2) * 5);
      g.lineWidth = 6 + rnd(b) * 10; g.strokeStyle = `rgba(${b % 2 ? '20,30,80' : '255,255,255'},${.12 + rnd(b * 5) * .12})`; g.stroke(); }
    for (let c = 0; c < L * .9; c++) { const x0 = rnd(c * 5.5) * TW, y0 = rnd(c * 8.8) * TH / 2;   // chaînettes de sequins
      for (let k = 0; k < 14; k++) { const x = x0 + k * 7, y = y0 + Math.sin(k * .6 + c) * 12; g.fillStyle = k % 2 ? '#f5f5ff' : '#1b1b2a'; g.beginPath(); g.arc(x, y, 3.1, 0, 7); g.fill(); } }
    for (let f = 0; f < L * .35; f++) { const x = rnd(f * 4.4) * TW, y = Y(.8 + rnd(f * 6.6) * 2.4), s = ppm * (.3 + rnd(f) * .25); g.save(); g.translate(x, y); g.scale(s, s);   // poissons
      g.fillStyle = ['#ffe14a', '#ff7a3d', '#ffffff', '#7af0ff'][f % 4]; g.beginPath(); g.ellipse(0, 0, 1, .45, 0, 0, 7); g.moveTo(.8, 0); g.lineTo(1.5, -.45); g.lineTo(1.5, .45); g.closePath(); g.fill();
      g.fillStyle = '#111'; g.beginPath(); g.arc(-.55, -.08, .09, 0, 7); g.fill(); g.restore(); }
  } else if (ref === '4') {   // or baroque : fond doré nuancé, rinceaux et volutes brun foncé, rehauts clairs
    const grd = g.createLinearGradient(0, 0, 0, TH / 2); grd.addColorStop(0, '#e2c06c'); grd.addColorStop(.5, '#c09038'); grd.addColorStop(1, '#8e6526'); g.fillStyle = grd; g.fillRect(0, 0, TW, TH / 2);
    for (let i = 0; i < L * 2.4; i++) { const x = rnd(i * 2.7) * TW, y = rnd(i * 6.1) * TH / 2, r = ppm * (.18 + rnd(i * 3.3) * .4);
      g.strokeStyle = i % 3 ? 'rgba(74,44,14,.75)' : 'rgba(255,236,170,.55)'; g.lineWidth = 2 + rnd(i) * 3; g.beginPath();
      for (let t = 0; t < 9; t += .2) { const rr = r * (1 - t / 10), a = t * 1.15 * (i % 2 ? 1 : -1); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.stroke(); }
  } else if (ref === '5') {   // fond blanc, lianes et feuilles vertes, baies rouges, petites grenouilles
    for (let v = 0; v < L * .9; v++) { let x = rnd(v * 3.9) * TW, y = rnd(v * 7.1) * TH / 2, a = rnd(v * 2.2) * 6.3; g.strokeStyle = '#3d6e35'; g.lineWidth = 2;
      for (let k = 0; k < 18; k++) { const nx = x + Math.cos(a) * 12, ny = y + Math.sin(a) * 12; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
        if (k % 2 === 0) { const s = 6 + rnd(v * 11 + k) * 9, la = a + (k % 4 ? 1.2 : -1.2); g.fillStyle = ['#2f7a35', '#5aa548', '#86c062', '#3e8d3c'][(v + k) % 4];
          g.beginPath(); g.ellipse(nx + Math.cos(la) * s, ny + Math.sin(la) * s, s, s * .7, la, 0, 7); g.fill(); g.strokeStyle = '#1f4a22'; g.lineWidth = 1; g.stroke(); g.strokeStyle = '#3d6e35'; g.lineWidth = 2; }
        if (rnd(v * 13 + k) > .92) { g.fillStyle = '#d63a2a'; g.beginPath(); g.arc(nx, ny, 3.5, 0, 7); g.fill(); }
        x = nx; y = ny; a += (rnd(v * 17 + k) - .5) * .9; } }
    for (let f = 0; f < L * .12; f++) { const x = rnd(f * 9.9) * TW, y = Y(.7 + rnd(f * 3.7) * 1.2), s = ppm * .35; g.save(); g.translate(x, y); g.scale(s, s);
      g.fillStyle = '#3c8f3a'; g.beginPath(); g.ellipse(0, 0, 1, .6, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-.55, -.5, .25, 0, 7); g.arc(.55, -.5, .25, 0, 7); g.fill();
      g.fillStyle = '#d6332a'; g.beginPath(); g.arc(-.55, -.5, .1, 0, 7); g.arc(.55, -.5, .1, 0, 7); g.fill(); g.restore(); }
  }
  // ---- vitrages, portes, jupe, toiture ----
  const glassZ0 = 1.02, glassZ1 = 2.58, doorZ0 = .36;
  const glass = (x0, x1, z0, z1) => { g.fillStyle = '#16232c'; g.fillRect(X(x0), Y(z1), X(x1) - X(x0), Y(z0) - Y(z1)); g.fillStyle = 'rgba(150,185,205,.22)'; g.fillRect(X(x0), Y(z1), X(x1) - X(x0), (Y(z0) - Y(z1)) * .28); };
  let x = NOSE;
  S.mods.forEach((ml, i) => {
    const cab = i === 0 || i === S.mods.length - 1, a = x + (cab && i === 0 ? .6 : .25), b = x + ml - (cab && i > 0 ? .6 : .25);
    // fenêtres : panneaux de ~1,6 m séparés par des montants
    const doors = [];
    if (S.mods.length === 5 ? i !== 1 && i !== 3 : i % 2 === 0) doors.push(x + ml * (cab ? (i === 0 ? .62 : .38) : .5));
    else doors.push(x + ml * .5);
    for (let wx = a; wx < b - .3; wx += 1.62) { const e = Math.min(b, wx + 1.45); if (doors.some((d) => e > d - .75 && wx < d + .75)) continue; glass(wx, e, glassZ0, glassZ1); }
    for (const d of doors) { g.fillStyle = 'rgba(30,30,34,.85)'; g.fillRect(X(d - .7), Y(glassZ1 + .05), X(d + .7) - X(d - .7), Y(doorZ0) - Y(glassZ1 + .05));
      glass(d - .64, d - .04, .55, glassZ1 - .02); glass(d + .04, d + .64, .55, glassZ1 - .02); }
    x += ml + GAP;
  });
  // vitrage avant des nez (pare-brise enveloppant), bas de caisse, toit
  for (const [x0, x1] of [[0, NOSE + 1.1], [L - NOSE - 1.1, L]]) { g.fillStyle = ref === '3' || ref === '5' ? '#0d1116' : '#16232c'; g.fillRect(X(x0), Y(2.95), X(x1) - X(x0), Y(1.18) - Y(2.95)); }
  if (ref === '3') for (const [x0, x1] of [[0, NOSE + .4], [L - NOSE - .4, L]]) { g.fillStyle = '#0b0e14'; g.fillRect(X(x0), 0, X(x1) - X(x0), TH / 2); }   // nez noir « masque »
  g.fillStyle = '#2d3033'; g.fillRect(0, Y(.42), TW, TH / 2 - Y(.42));
  g.fillStyle = ref === '5' ? 'rgba(235,235,230,.55)' : 'rgba(205,210,214,.35)'; g.fillRect(0, 0, TW, Y(3.26));
  // composition : moitié basse = flanc gauche, moitié haute = flanc droit (miroir)
  const c = document.createElement('canvas'); c.width = TW; c.height = TH; const h = c.getContext('2d');
  h.drawImage(half, 0, TH / 2); h.save(); h.translate(0, TH / 2); h.scale(1, -1); h.drawImage(half, 0, 0); h.restore();   // flipY : v = 0 (bas du flanc gauche) en bas du canevas, v = 0,5 (faîte) au milieu
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function paintFront(ref) {   // face avant : vue de face, u = latéral (-1,33 .. 1,33 m), v = hauteur (0 .. 3,4 m)
  const S = SPEC[ref], c = document.createElement('canvas'); c.width = 256; c.height = 320; const g = c.getContext('2d');
  const X = (w) => (w / 2.66 + .5) * 256, Y = (z) => (1 - z / 3.4) * 320;
  g.fillStyle = ref === '3' ? '#0b0e14' : S.base; g.fillRect(0, 0, 256, 320);
  if (ref === '1') { g.fillStyle = '#fff'; g.font = 'bold 11px sans-serif'; g.textAlign = 'center'; g.fillText('Montpellier Agglomération', 128, Y(.62)); }
  if (ref === '2') for (let i = 0; i < 18; i++) { const x = rnd(i) * 256, y = Y(.3 + rnd(i * 3) * .9), r = 9 + rnd(i * 7) * 8; g.fillStyle = ['#f7d21a', '#4ea63a', '#f29a1c', '#d6281a'][i % 4]; for (let p = 0; p < 6; p++) { const a = p * 1.047; g.beginPath(); g.arc(x + Math.cos(a) * r * .6, y + Math.sin(a) * r * .6, r * .45, 0, 7); g.fill(); } }
  if (ref === '4') { g.strokeStyle = 'rgba(74,44,14,.7)'; g.lineWidth = 2; for (let i = 0; i < 10; i++) { g.beginPath(); for (let t = 0; t < 8; t += .2) g.lineTo(rnd(i) * 256 + Math.cos(t) * (12 - t), Y(.3 + rnd(i * 5) * .9) + Math.sin(t) * (12 - t)); g.stroke(); } }
  if (ref === '5') { for (let i = 0; i < 22; i++) { g.fillStyle = ['#2f7a35', '#5aa548', '#86c062'][i % 3]; g.beginPath(); g.ellipse(rnd(i) * 256, Y(.3 + rnd(i * 4) * .85), 10, 7, rnd(i * 9) * 3, 0, 7); g.fill(); } }
  // pare-brise, girouette (affichage de destination), phares
  g.fillStyle = ref === '3' || ref === '5' ? '#06090d' : '#121b22'; g.beginPath(); g.roundRect(X(-1.18), Y(3.02), X(1.18) - X(-1.18), Y(1.22) - Y(3.02), 22); g.fill();
  g.fillStyle = 'rgba(160,195,215,.28)'; g.beginPath(); g.roundRect(X(-1.05), Y(2.62), X(1.05) - X(-1.05), Y(1.4) - Y(2.62), 18); g.fill();
  g.fillStyle = '#0a0a0a'; g.fillRect(X(-.85), Y(2.95), X(.85) - X(-.85), Y(2.72) - Y(2.95)); g.fillStyle = '#ffb02e'; g.font = 'bold 13px monospace'; g.textAlign = 'center'; g.fillText(ref + '  MONTPELLIER', 128, Y(2.77));
  for (const w of [-.92, .92]) { g.fillStyle = '#20252a'; g.beginPath(); g.arc(X(w), Y(.95), 13, 0, 7); g.fill(); g.fillStyle = '#fff6d6'; g.beginPath(); g.arc(X(w), Y(.95), 8, 0, 7); g.fill();
    g.fillStyle = '#c81e1e'; g.beginPath(); g.arc(X(w * .72), Y(.95), 5, 0, 7); g.fill(); }
  g.fillStyle = '#2d3033'; g.fillRect(0, Y(.42), 256, 320 - Y(.42));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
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
  const noseSteps = 7, nr = (t) => (z) => {
    // pare-brise : la partie haute recule (plus pour le masque Lacroix), le bas reste plein ; en plan le nez s'arrondit
    const k = kind === 'urbos' ? .32 : kind === 'mask' ? .62 : .5, up = Math.max(0, (z - 1.05) / 2.33);
    return nose.dir * NOSE * t * (1 - k * up ** 1.25 - (z < .55 ? .25 * (.55 - z) / .25 : 0));
  };
  if (nose.dir < 0) for (let s = noseSteps; s >= 1; s--) { const t = s / noseSteps; addRing(xs[0], (z) => 1 - (kind === 'urbos' ? .3 : .48) * t * t * (z > 3.1 ? 1.2 : 1), nr(t), 1 - .035 * t * t); }
  addRing(xs[0], flat, none, 1); addRing(xs[1], flat, none, 1);
  if (nose.dir > 0) for (let s = 1; s <= noseSteps; s++) { const t = s / noseSteps; addRing(xs[1], (z) => 1 - (kind === 'urbos' ? .3 : .48) * t * t * (z > 3.1 ? 1.2 : 1), nr(t), 1 - .035 * t * t); }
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
function mats(ref) {
  if (matCache[ref]) return matCache[ref];
  return (matCache[ref] = {
    body: new THREE.MeshLambertMaterial({ map: paintLivery(ref), side: THREE.DoubleSide }),
    front: new THREE.MeshLambertMaterial({ map: paintFront(ref), side: THREE.DoubleSide }),
    end: new THREE.MeshLambertMaterial({ color: '#2a2b2d', side: THREE.DoubleSide }),
    roof: new THREE.MeshLambertMaterial({ color: '#c9ccce' }), dark: new THREE.MeshLambertMaterial({ color: '#2c2d2f' }),
    steel: new THREE.MeshStandardMaterial({ color: '#8c9094', roughness: .5, metalness: .6 }),
    lamp: new THREE.MeshBasicMaterial({ color: '#fff4d0' }),
  });
}
const geoCache = {};
function moduleParts(ref, i) {
  const key = ref + ':' + i; if (geoCache[key]) return geoCache[key];
  const S = SPEC[ref], L = S.len + 2 * NOSE, n = S.mods.length;
  let off = NOSE; for (let k = 0; k < i; k++) off += S.mods[k] + GAP;
  const dir = i === n - 1 ? 1 : i === 0 ? -1 : 0, ml = S.mods[i];
  const b = bodyGeo(ml, off - (dir < 0 ? 0 : 0), 1 / L, { dir }, S.nose);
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
function carParts(ref, i) {
  const key = ref + ':' + i; if (carCache[key]) return carCache[key];
  const S = SPEC[ref], n = S.mods.length, P = moduleParts(ref, i), front = [], uni = [], lamp = [], o = new THREE.Object3D(); let ombre = false;
  const pose = (g, x, y, z, sy = 1, rz = 0) => { o.position.set(x, y, z); o.scale.set(1, sy, 1); o.rotation.set(0, 0, rz); o.updateMatrix(); return g.clone().applyMatrix4(o.matrix); };
  const unie = (g, hex, x = 0, y = 0, z = 0, sy, rz) => uni.push(teinte(pose(g, x, y, z, sy, rz), hex));
  for (const c of P.caps) {
    if (!c.front) { unie(c.g, '#2a2b2d'); continue; }
    front.push(c.g);
    for (const w of [-.92, .92]) { const p = c.g.attributes.position; let fx = 0; for (let k = 0; k < p.count; k++) if (Math.abs(p.getY(k) - .95) < .5) fx = P.dir > 0 ? Math.max(fx, p.getX(k)) : Math.min(fx, p.getX(k)); lamp.push(pose(G.lampG, fx + P.dir * .02, .95, w * .8)); }
  }
  // toiture : coffres d'équipement (climatisation, convertisseurs) ; pantographe sur 2 caisses
  if (i % 2 === 0 || n === 5) { unie(i % 4 === 0 ? G.roofBox : G.roofLow, '#c9ccce', (rnd(i + +ref) - .5) * (P.ml - 3), 3.5, 0); ombre = true; }
  if (i === 1 || i === n - 2) {
    unie(G.roofLow, '#2c2d2f', 0, 3.47, 0);
    unie(G.arm, '#8c9094', -.55, 4.25, 0, 1.9, -.95); unie(G.arm, '#8c9094', -.45, 5.05, 0, 1.8, .85); unie(G.head, '#8c9094', -1.1, 5.72, 0);
  }
  // bogie (sous les caisses porteuses) et soufflet vers la caisse suivante
  if (P.dir !== 0 || i % 2 === 1 || n === 5) unie(G.bogie, '#2c2d2f', P.dir * (P.ml / 2 - 1.8), .2, 0);
  if (i < n - 1) unie(G.bellow, '#2c2d2f', P.ml / 2 + GAP / 2, 1.85, 0);
  const un = (l) => (l.length ? (l.length === 1 ? l[0] : mergeGeometries(l)) : null);
  return (carCache[key] = { body: P.g, front: un(front), uni: un(uni), lamp: un(lamp), ombre, ml: P.ml });
}

export function makeTrain(ref, scene) {
  const S = SPEC[ref], M_ = mats(ref), mods = [], n = S.mods.length;
  for (let i = 0; i < n; i++) {
    const C = carParts(ref, i), grp = new THREE.Group(); grp.userData.tramCar = true;
    const add = (geo, mat, cast, receive) => { if (!geo) return; const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = receive; m.matrixAutoUpdate = false; grp.add(m); };
    add(C.body, M_.body, true, true); add(C.front, M_.front, false, false); add(C.uni, UNI, C.ombre, false); add(C.lamp, M_.lamp, false, false);
    scene.add(grp); mods.push({ grp, ml: C.ml });
  }
  return { ref, mods, len: S.len + 2 * NOSE };
}
// pose : d = abscisse de l'AVANT de la rame sur le chemin ; dir +1 = la rame avance dans le sens du chemin.
// chaque caisse s'appuie sur ses deux extrémités (points de bogie) -> elle épouse la courbe ; voie de droite (±1,8 m).
// calage sur les rails réels (tramrails.js) : snap(x, y, ux, uy) → { x, y, z } de la voie OSM la plus proche
let SNAP = null; export const setTramSnap = (f) => { SNAP = f; };
export function placeTrain(T, at, P, d, dir, setOff = 1.65) {
  const n = T.mods.length; let vis = false, s = d - dir * NOSE;
  for (let k = n - 1; k >= 0; k--) {   // de l'avant (dernière caisse, nez +x) vers l'arrière
    const m = T.mods[k], sf = s, sr = s - dir * m.ml; s = sr - dir * GAP;
    if (Math.min(sf, sr) < 0 || Math.max(sf, sr) > P.len) { m.grp.visible = false; continue; }
    const a = at(P, sf), b = at(P, sr), ang = Math.atan2(a.y - b.y, a.x - b.x), ox = Math.sin(ang) * setOff, oy = -Math.cos(ang) * setOff;
    m.grp.visible = vis = true;
    let px = (a.x + b.x) / 2 + ox, py = (a.y + b.y) / 2 + oy, pz = (a.z + b.z) / 2 + .12;
    if (SNAP) { const c = Math.cos(ang), sn = Math.sin(ang), s2 = SNAP(px, py, c, sn); if (s2) { px = s2.x; py = s2.y; pz = s2.z + .03; } }
    m.grp.position.set(px, pz, -py);
    m.grp.rotation.set(0, ang, 0);
  }
  return vis;
}
export { carParts, NOSE, GAP };
