import * as THREE from 'three';
function caisse() {
  const pos = [], nor = [], col = [], c = new THREE.Color();
  const ajouter = (g, teinte, x, y, z) => {
    g.translate(x, y, z); const n = g.index ? g.toNonIndexed() : g; c.set(teinte);
    pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array);
    for (let i = 0; i < n.attributes.position.count; i++) col.push(c.r, c.g, c.b);
  };
  const boite = (L, H, l, teinte, x, y, z = 0) => ajouter(new THREE.BoxGeometry(L, H, l), teinte, x, y, z);
  boite(12, 0.95, 2.55, '#e9ebee', 0, 0.85, 0);                 // bas de caisse
  boite(11.9, 1.15, 2.49, '#24303b', 0, 1.9, 0);                // vitrage
  boite(12, 0.45, 2.55, '#e9ebee', 0, 2.7, 0);                  // bandeau haut
  boite(8, 0.22, 1.9, '#b9bec5', -0.8, 3.03);                   // équipements de toit
  for (const x of [-5.95, -3.6, -1.2, 1.2, 3.6, 5.95]) for (const z of [-1.25, 1.25]) boite(0.1, 1.15, 0.06, '#e9ebee', x, 1.9, z);   // montants
  for (const x of [1.7, 4.9]) boite(1.1, 2.05, 0.04, '#1b242d', x, 1.45, 1.285);   // portes (côté droit)
  boite(0.08, 0.22, 0.45, '#fff3c4', 6, 0.75, -0.85); boite(0.08, 0.22, 0.45, '#fff3c4', 6, 0.75, 0.85);
  boite(0.08, 0.22, 0.35, '#b0201c', -6, 0.9, -0.95); boite(0.08, 0.22, 0.35, '#b0201c', -6, 0.9, 0.95);
  for (const x of [-3.4, 3.4]) for (const z of [-1.13, 1.13]) {
    const roue = new THREE.CylinderGeometry(0.48, 0.48, 0.32, 14); roue.rotateX(Math.PI / 2); ajouter(roue, '#17181a', x, 0.48, z);
    const jante = new THREE.CylinderGeometry(0.24, 0.24, 0.34, 10); jante.rotateX(Math.PI / 2); ajouter(jante, '#8d9298', x, 0.48, z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
export { caisse };
