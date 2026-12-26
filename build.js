// Bus, rames de tramway (couleurs unies), vélo et rails, en mètres. Avant vers +X.
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { writeFileSync } from 'node:fs';
import { caisse } from './source/bus.js';
import { SPEC, carParts, NOSE, GAP } from './source/tram.js';
import { bike } from './source/velo.js';
globalThis.FileReader = class {
  readAsArrayBuffer(b) { b.arrayBuffer().then((r) => { this.result = r; this.onloadend?.(); }); }
  readAsDataURL(b) { b.arrayBuffer().then((r) => { this.result = 'data:' + b.type + ';base64,' + Buffer.from(r).toString('base64'); this.onloadend?.(); }); }
};
const save = async (n, o) => writeFileSync('glb/' + n + '.glb', Buffer.from(await new GLTFExporter().parseAsync(o, { binary: true })));
const std = (name, color, o = {}) => new THREE.MeshStandardMaterial({ name, color, roughness: .5, side: THREE.DoubleSide, ...o });
const strip = (g) => { g = g.clone(); g.deleteAttribute('uv'); return g; };

const b = new THREE.Mesh(caisse(), std('peinture', '#ffffff', { vertexColors: true })); b.name = 'bus-12m'; await save('bus-12m', b);

const uni = std('equipements', '#ffffff', { vertexColors: true }), vitre = std('vitrage', '#1f2a33', { roughness: .25 }), lampe = std('phares', '#fff4d0', { emissive: '#fff4d0' });
const TRAMS = [['tramway-5-caisses-bleu', '2', '#2a5fd2'], ['tramway-5-caisses-orange', '2', '#e4481c'], ['tramway-7-caisses-blanc', '5', '#eeeee8'], ['tramway-7-caisses-bleu-nuit', '3', '#1d2a5a']];
for (const [name, ref, color] of TRAMS) {
  const S = SPEC[ref], n = S.mods.length, train = new THREE.Group(), paint = std('carrosserie', color), total = S.mods.reduce((a, c) => a + c, 0) + GAP * (n - 1);
  train.name = name; let x = -total / 2;
  for (let i = 0; i < n; i++) {
    const C = carParts(ref, i), car = new THREE.Group(); car.name = 'caisse-' + (i + 1); car.position.x = x + C.ml / 2; x += C.ml + GAP;
    car.add(new THREE.Mesh(strip(C.body), paint));
    if (C.front) car.add(new THREE.Mesh(strip(C.front), vitre));
    if (C.uni) car.add(new THREE.Mesh(C.uni, uni));
    if (C.lamp) car.add(new THREE.Mesh(strip(C.lamp), lampe));
    for (const z of [-1.335, 1.335]) { const w = new THREE.Mesh(new THREE.BoxGeometry(C.ml - .5, 1.15, .02), vitre); w.position.set(0, 1.95, z); car.add(w); }
    train.add(car);
  }
  await save(name, train);
}

const velo = new THREE.Group(); velo.name = 'velo';
for (const p of bike) velo.add(new THREE.Mesh(p.geometry, std(velo.children.length ? 'cadre' : 'roues', '#' + p.material.color.getHexString())));
await save('velo', velo);

// rails : deux rails à gorge, écartement 1 435 mm
const acier = std('acier', '#a9aeb2', { metalness: .7, roughness: .35 }), gorge = std('gorge', '#2f3032');
const half = .7175, head = .065, groove = .04;
const rail = (name, path, seg) => {
  const g = new THREE.Group(); g.name = name; const H = [], G = [];
  const quad = (A, a, b, c, d) => A.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < seg; i++) {
    const [p, np] = path(i / seg), [q, nq] = path((i + 1) / seg), at = (pt, nn, o, y) => [pt[0] + nn[0] * o, y, pt[1] + nn[1] * o];
    for (const s of [-1, 1]) { const o = s * half; quad(H, at(p, np, o, .012), at(q, nq, o, .012), at(q, nq, o + s * head, .012), at(p, np, o + s * head, .012)); quad(G, at(p, np, o - s * groove, .004), at(q, nq, o - s * groove, .004), at(q, nq, o, .004), at(p, np, o, .004)); }
  }
  for (const [A, m] of [[H, acier], [G, gorge]]) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); geo.computeVertexNormals(); g.add(new THREE.Mesh(geo, m)); }
  return g;
};
await save('rails-droit-20m', rail('rails-droit', (t) => [[t * 20, 0], [0, 1]], 1));
await save('rails-courbe-90-rayon-25m', rail('rails-courbe', (t) => { const a = t * Math.PI / 2; return [[25 * Math.sin(a), 25 * (1 - Math.cos(a))], [-Math.sin(a), Math.cos(a)]]; }, 48));
console.log('ok');
