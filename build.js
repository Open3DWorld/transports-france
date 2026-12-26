// Bus, vélo et rails (les trams : trams.js), en mètres. Avant vers +X.
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { writeFileSync } from 'node:fs';
import { caisse } from './source/bus.js';
import { bike } from './source/velo.js';
globalThis.FileReader = class {
  readAsArrayBuffer(b) { b.arrayBuffer().then((r) => { this.result = r; this.onloadend?.(); }); }
  readAsDataURL(b) { b.arrayBuffer().then((r) => { this.result = 'data:' + b.type + ';base64,' + Buffer.from(r).toString('base64'); this.onloadend?.(); }); }
};
const save = async (n, o) => writeFileSync('glb/' + n + '.glb', Buffer.from(await new GLTFExporter().parseAsync(o, { binary: true })));
const std = (name, color, o = {}) => new THREE.MeshStandardMaterial({ name, color, roughness: .5, side: THREE.DoubleSide, ...o });
const strip = (g) => { g = g.clone(); g.deleteAttribute('uv'); return g; };

const b = new THREE.Mesh(caisse(), std('peinture', '#ffffff', { vertexColors: true })); b.name = 'bus-12m'; await save('bus-12m', b);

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
