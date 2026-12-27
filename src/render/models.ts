import * as THREE from 'three';
import type { BlockSpec } from '../structures/castle';
import { chunkyBox, jitter, mesh } from './toon';

const COLORS = { stone: [0xb8ab98, 0xc4b6a0, 0xa99d8f], darkStone: [0x857a78, 0x776e70], wood: [0x9a6236, 0x86532f], roof: [0xb8442f], powderKeg: [0x7a3f22], iron: [0x4d5663, 0x58616e] };

export function blockMesh(spec: BlockSpec, seed: number): THREE.Object3D {
  const shades = COLORS[spec.kind];
  const color = shades[seed % shades.length];
  if (spec.kind === 'roof') {
    const g = new THREE.Group();
    const cone = mesh(jitter(new THREE.ConeGeometry(spec.w * 0.8, spec.h * 1.5, 8, 2), 0.08, seed), color, 0, spec.h * 0.25, 0);
    const pole = mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.8, 6), 0x5a3a24, 0, spec.h + 0.9, 0);
    const flag = mesh(new THREE.BoxGeometry(1.3, 0.7, 0.04), 0xd8332f, 0.68, spec.h + 1.4, 0);
    g.add(cone, pole, flag);
    return g;
  }
  if (spec.kind === 'powderKeg') {
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.5, 0.5, spec.h, 10), color));
    for (const y of [-0.38, 0.38]) g.add(mesh(new THREE.CylinderGeometry(0.53, 0.53, 0.12, 10), 0x2e2a2a, 0, y, 0));
    g.add(mesh(new THREE.BoxGeometry(0.45, 0.45, 0.05), 0xe0342c, 0, 0, 0.5));
    return g;
  }
  return mesh(chunkyBox(spec.w, spec.h, spec.d, seed * 7), color);
}

/** +x yönüne bakan kuşatma topu. `barrel` yukarı-aşağı döner. */
export function cannonModel(scale = 1): { root: THREE.Group; barrel: THREE.Group } {
  const root = new THREE.Group();
  const barrel = new THREE.Group();
  const tube = mesh(new THREE.CylinderGeometry(0.38, 0.6, 2.8, 12), 0x34323c, 0.6, 0, 0);
  tube.rotation.z = -Math.PI / 2;
  const lip = mesh(new THREE.TorusGeometry(0.4, 0.13, 8, 14), 0xc08a35, 2, 0, 0);
  lip.rotation.y = Math.PI / 2;
  const band = mesh(new THREE.TorusGeometry(0.55, 0.1, 8, 14), 0xc08a35, 0, 0, 0);
  band.rotation.y = Math.PI / 2;
  barrel.add(tube, lip, band, mesh(new THREE.SphereGeometry(0.62, 12, 10), 0x34323c, -0.8, 0, 0));
  barrel.position.y = 0.45;
  root.add(barrel, mesh(chunkyBox(2, 0.45, 1.3, 3), 0x8a532c, -0.1, -0.1, 0));
  for (const z of [-0.8, 0.8]) {
    const wheel = mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.24, 12), 0x6b3f22, 0, -0.2, z);
    wheel.rotation.x = Math.PI / 2;
    const hub = mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.34, 8), 0xc08a35, 0, -0.2, z);
    hub.rotation.x = Math.PI / 2;
    root.add(wheel, hub);
  }
  root.scale.setScalar(scale);
  return { root, barrel };
}

export function crewModel(shirt: number): THREE.Group {
  const g = new THREE.Group();
  g.add(
    mesh(new THREE.CylinderGeometry(0.28, 0.45, 0.9, 8), shirt, 0, 0.75, 0),
    mesh(new THREE.SphereGeometry(0.36, 10, 8), 0xe8ad82, 0, 1.5, 0),
    mesh(new THREE.ConeGeometry(0.45, 0.4, 8), 0x4a2f22, 0, 1.84, 0),
  );
  for (const z of [-0.18, 0.18]) g.add(mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.4, 6), 0x3a3448, 0, 0.18, z));
  return g;
}
