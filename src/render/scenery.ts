/** Gökyüzü, deniz, adalar ve süsler. Oynanışa etkisi yoktur. */
import * as THREE from 'three';
import { jitter, mesh } from './toon';

export interface Scenery { update(time: number): void }

export function buildScenery(scene: THREE.Scene): Scenery {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(200, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec3 p; void main(){
        float h = clamp(normalize(p).y, 0., 1.);
        vec3 c = mix(vec3(1.0,0.72,0.45), vec3(0.93,0.55,0.52), smoothstep(0.0,0.12,h));
        c = mix(c, vec3(0.25,0.45,0.72), smoothstep(0.1,0.5,h));
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  scene.add(sky);
  scene.fog = new THREE.Fog(0xf0a882, 70, 180);

  const waterGeo = new THREE.PlaneGeometry(300, 200, 90, 60);
  waterGeo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(waterGeo, new THREE.MeshPhongMaterial({ color: 0x14908f, specular: 0xffd9a0, shininess: 60, flatShading: true }));
  water.position.y = -0.55;
  water.receiveShadow = true;
  scene.add(water);
  const base = Float32Array.from(waterGeo.attributes.position.array);

  const island = (x: number, rx: number, rz: number, seed: number) => {
    const sand = mesh(jitter(new THREE.CylinderGeometry(1, 1.18, 1.2, 18, 1), 0.04, seed), 0xe8c27a, x, -0.62, 0);
    sand.scale.set(rx, 1, rz);
    const grass = mesh(jitter(new THREE.CylinderGeometry(1, 1.05, 0.2, 18, 1), 0.05, seed + 5), 0x5f9e45, x, -0.09, 0);
    grass.scale.set(rx * 0.86, 1, rz * 0.82);
    scene.add(sand, grass);
  };
  island(-19, 8.5, 9, 1);
  island(15, 11.5, 11, 2);

  const palm = (x: number, z: number, s: number, lean: number) => {
    const g = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const seg = mesh(new THREE.CylinderGeometry(0.22 - i * 0.015, 0.27 - i * 0.015, 1, 7), 0x8a5a34, lean * i * i * 0.05, i * 0.9 + 0.5, 0);
      seg.rotation.z = -lean * i * 0.09;
      g.add(seg);
    }
    for (let i = 0; i < 7; i++) {
      const leaf = mesh(new THREE.ConeGeometry(0.55, 3, 4), i % 2 ? 0x3f8f3c : 0x57a847);
      leaf.geometry.translate(0, 1.5, 0);
      leaf.position.set(lean * 1.8, 5.6, 0);
      leaf.scale.z = 0.18;
      leaf.rotation.set(0, (i / 7) * Math.PI * 2, 1.85, 'YXZ');
      g.add(leaf);
    }
    g.position.set(x, 0, z);
    g.scale.setScalar(s);
    scene.add(g);
  };
  palm(-23, -4, 1.1, 0.8); palm(-20, -6.5, 0.8, -0.6); palm(22, -6, 1.2, -0.9); palm(7, -7.5, 0.7, 0.7);

  const rock = (x: number, y: number, z: number, s: number, color = 0x6f6a78) => {
    const r = mesh(jitter(new THREE.DodecahedronGeometry(1, 0), 0.2, x * 3 + z), color, x, y, z);
    r.scale.set(s, s * 1.4, s);
    scene.add(r);
  };
  rock(-5, -0.4, -12, 2.2); rock(-3, -0.6, -13, 1.3); rock(25, 0, 3, 1.8); rock(-27, 0, 3, 1.5); rock(1, -0.7, 8, 0.8);
  rock(-45, 0, -55, 9, 0x59627a); rock(38, 0, -60, 12, 0x59627a); rock(12, 0, -90, 14, 0x687089);

  const clouds: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group();
    for (let j = 0; j < 5; j++) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(2 + ((i + j) % 3), 1), new THREE.MeshBasicMaterial({ color: 0xffdcc4, fog: false }));
      puff.position.set(j * 2.6 - 5, (j % 2) * 1.2, 0);
      puff.scale.y = 0.55;
      g.add(puff);
    }
    g.position.set(i * 27 - 70, 20 + (i % 3) * 6, -80);
    scene.add(g);
    clouds.push(g);
  }

  scene.add(new THREE.HemisphereLight(0xffe4c4, 0x3b5a73, 1.6));
  const sun = new THREE.DirectionalLight(0xffc98a, 2.2);
  sun.position.set(-18, 26, 22);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 25, bottom: -15, far: 90 });
  scene.add(sun);

  return {
    update(time) {
      const pos = waterGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3], z = base[i * 3 + 2];
        pos.setY(i, Math.sin(x * 0.35 + time * 1.3) * 0.16 + Math.cos(z * 0.5 + time) * 0.14);
      }
      pos.needsUpdate = true;
      clouds.forEach((c, i) => { c.position.x = ((i * 27 + time * 0.5 + 80) % 160) - 80; });
    },
  };
}
