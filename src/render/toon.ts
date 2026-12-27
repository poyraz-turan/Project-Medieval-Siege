/** Stilize (çizgi film tarzı) malzemeler ve hafif çarpık geometri. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const ramp = new THREE.DataTexture(new Uint8Array([110, 170, 220, 255]), 4, 1, THREE.RedFormat);
ramp.needsUpdate = true;

const cache = new Map<number, THREE.MeshToonMaterial>();
export function toon(color: number): THREE.MeshToonMaterial {
  let m = cache.get(color);
  if (!m) cache.set(color, (m = new THREE.MeshToonMaterial({ color, gradientMap: ramp })));
  return m;
}

export function mesh(geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0): THREE.Mesh {
  const m = new THREE.Mesh(geo, toon(color));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** Köşeleri konuma bağlı olarak kaydırır; aynı noktadaki köşeler birlikte oynadığı için yırtılmaz. */
export function jitter<T extends THREE.BufferGeometry>(geo: T, amount: number, seed: number): T {
  const pos = geo.attributes.position;
  const noise = (a: number) => { const v = Math.sin(a) * 43758.5453; return (v - Math.floor(v) - 0.5) * 2 * amount; };
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const k = Math.round(x * 20) * 12.9898 + Math.round(y * 20) * 78.233 + Math.round(z * 20) * 37.719 + seed;
    pos.setXYZ(i, x + noise(k), y + noise(k + 1.3), z + noise(k + 2.6));
  }
  geo.computeVertexNormals();
  return geo;
}

export function chunkyBox(w: number, h: number, d: number, seed: number): THREE.BufferGeometry {
  return jitter(new RoundedBoxGeometry(w * 0.985, h * 0.985, d * 0.985, 2, 0.12), 0.045, seed);
}
