import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export const bike = (() => { const fr = [], W = (r, x) => new THREE.TorusGeometry(r, .022, 5, 14).translate(x, r, 0);
    const T = (ax, ay, bx, by, r = .02) => { const L = Math.hypot(bx - ax, by - ay); fr.push(new THREE.CylinderGeometry(r, r, L, 5).rotateZ(-Math.atan2(bx - ax, by - ay)).translate((ax + bx) / 2, (ay + by) / 2, 0)); };
    const wheels = mergeGeometries([W(.34, -.52), W(.34, .52)].map((g) => (g.index ? g.toNonIndexed() : g)));
    T(-.52, .34, -.05, .36); T(-.05, .36, .38, .78); T(-.52, .34, -.12, .8); T(-.05, .36, -.12, .8); T(-.12, .8, .38, .78); T(.52, .34, .38, .78); T(.38, .78, .32, .98);   // cadre, fourche
    T(-.12, .8, -.15, .9); fr.push(new THREE.BoxGeometry(.24, .05, .1).translate(-.15, .92, 0)); fr.push(new THREE.CylinderGeometry(.015, .015, .5, 5).rotateX(Math.PI / 2).translate(.32, .98, 0));   // selle, guidon
    return [{ geometry: wheels, material: new THREE.MeshLambertMaterial({ color: '#1d1e20' }) }, { geometry: mergeGeometries(fr.map((g) => (g.index ? g.toNonIndexed() : g))), material: new THREE.MeshLambertMaterial({ color: '#7d2f2a' }) }]; })();
