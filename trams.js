// Les 5 rames de la carte, avec leurs livrées dessinées en code. Avant vers +X.
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { createCanvas, ImageData } from '@napi-rs/canvas';
import { writeFileSync } from 'node:fs';
const canvas = () => { const c = createCanvas(1, 1); c.toBlob = (cb, type = 'image/png') => cb(new Blob([c.toBuffer('image/png')], { type })); return c; };
globalThis.document = { createElement: canvas };
globalThis.HTMLCanvasElement = createCanvas(1, 1).constructor; globalThis.ImageData = ImageData;
globalThis.FileReader = class {
  readAsArrayBuffer(b) { b.arrayBuffer().then((r) => { this.result = r; this.onloadend?.(); }); }
  readAsDataURL(b) { b.arrayBuffer().then((r) => { this.result = 'data:' + b.type + ';base64,' + Buffer.from(r).toString('base64'); this.onloadend?.(); }); }
};
const { makeTrain, SPEC, NOSE, GAP } = await import('./source/tram.js');
const NAMES = { 1: 'tramway-ligne-1-hirondelles', 2: 'tramway-ligne-2-fleurs', 3: 'tramway-ligne-3-mer', 4: 'tramway-ligne-4-baroque', 5: 'tramway-ligne-5-feuilles' };
const conv = new Map();
let images = new Map(), k = 0;
const std = (m) => { if (conv.has(m)) return conv.get(m); const s = new THREE.MeshStandardMaterial({ map: m.map, color: m.color, vertexColors: m.vertexColors, side: THREE.DoubleSide, roughness: .45, metalness: 0 });
  if (m.map) { s.name = 'livree-' + k++; const src = m.map.image, c = createCanvas(src.width, src.height), g = c.getContext('2d'); g.translate(0, src.height); g.scale(1, -1); g.drawImage(src, 0, 0); images.set(s.name, c.toBuffer('image/png')); }
  conv.set(m, s); return s; };
// l'export noircit les images hors navigateur : on remplace chaque image du GLB par la nôtre
const inject = (glb) => { const n = glb.readUInt32LE(12), j = JSON.parse(glb.subarray(20, 20 + n).toString()), bin = glb.subarray(28 + n);
  const repl = new Map(j.materials.filter((m) => images.has(m.name)).map((m) => [j.images[j.textures[m.pbrMetallicRoughness.baseColorTexture.index].source].bufferView, images.get(m.name)]));
  const parts = []; let off = 0; j.bufferViews.forEach((v, i) => { const data = repl.get(i) || bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength); const pad = Buffer.alloc((4 - data.length % 4) % 4); v.byteOffset = off; v.byteLength = data.length; parts.push(data, pad); off += data.length + pad.length; });
  j.buffers[0].byteLength = off; let t = Buffer.from(JSON.stringify(j)); t = Buffer.concat([t, Buffer.alloc((4 - t.length % 4) % 4, 32)]);
  const h = Buffer.alloc(20); h.writeUInt32LE(0x46546C67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + t.length + off, 8); h.writeUInt32LE(t.length, 12); h.writeUInt32LE(0x4E4F534A, 16);
  const h2 = Buffer.alloc(8); h2.writeUInt32LE(off, 0); h2.writeUInt32LE(0x004E4942, 4); return Buffer.concat([h, t, h2, ...parts]); };
for (const ref of Object.keys(NAMES)) {
  const scene = new THREE.Group(), T = makeTrain(ref, scene), train = new THREE.Group(); train.name = NAMES[ref]; T.setDest({ 1: 'Odysseum', 2: 'Jacou', 3: 'Juvignac', 4: 'Garcia Lorca', 5: 'Clapiers' }[ref]);
  const total = T.mods.reduce((a, c) => a + c.ml, 0) + GAP * (T.mods.length - 1); let x = -total / 2;
  T.mods.forEach((m, i) => { const car = m.grp; car.name = 'caisse-' + (i + 1); car.position.set(x + m.ml / 2, 0, 0); x += m.ml + GAP;
    for (const o of car.children) { o.matrixAutoUpdate = true; o.material = std(o.material); if (!o.material.map && o.geometry.attributes.uv) { o.geometry = o.geometry.clone(); o.geometry.deleteAttribute('uv'); } }
    train.add(car); });
  writeFileSync('glb/' + NAMES[ref] + '.glb', inject(Buffer.from(await new GLTFExporter().parseAsync(train, { binary: true }))));
}
console.log('ok');
