/** Gökyüzü, deniz, adalar ve süsler. Oynanışa etkisi yoktur. */
import * as THREE from 'three';
import type { Theme } from '../themes/themes';
import { jitter, mesh } from './toon';

export interface Scenery { update(time: number): void; dispose(): void }

export function buildScenery(target: THREE.Scene, theme: Theme): Scenery {
  const scene = new THREE.Group();
  target.add(scene);
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(200, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { a: { value: new THREE.Color(theme.sky[0]) }, b: { value: new THREE.Color(theme.sky[1]) }, c: { value: new THREE.Color(theme.sky[2]) } },
      vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `uniform vec3 a; uniform vec3 b; uniform vec3 c; varying vec3 p; void main(){
        float h = clamp(normalize(p).y, 0., 1.);
        vec3 col = mix(a, b, smoothstep(0.0,0.12,h));
        col = mix(col, c, smoothstep(0.1,0.5,h));
        gl_FragColor = vec4(col,1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  scene.add(sky);
  target.fog = new THREE.Fog(theme.fog, 75, 190);

  const waterGeo = new THREE.PlaneGeometry(300, 200, 90, 60);
  waterGeo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(waterGeo, new THREE.MeshPhongMaterial({ color: theme.water, specular: theme.glint, shininess: 60, flatShading: true }));
  water.position.y = -0.55;
  water.receiveShadow = true;
  scene.add(water);
  const base = Float32Array.from(waterGeo.attributes.position.array);

  const island = (x: number, rx: number, rz: number, seed: number) => {
    const sand = mesh(jitter(new THREE.CylinderGeometry(1, 1.18, 1.2, 18, 1), 0.04, seed), theme.shore, x, -0.62, 0);
    sand.scale.set(rx, 1, rz);
    const grass = mesh(jitter(new THREE.CylinderGeometry(1, 1.05, 0.2, 18, 1), 0.05, seed + 5), theme.ground, x, -0.09, 0);
    grass.scale.set(rx * 0.86, 1, rz * 0.82);
    scene.add(sand, grass);
  };
  island(-16, 8, 9, 1);
  island(17.5, 15, 11, 2);

  const tree = (x: number, z: number, s: number, lean: number) => {
    const g = new THREE.Group();
    if (theme.tree === 'pine') {
      g.add(mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.4, 7), 0x6b4429, 0, 0.7, 0));
      for (let i = 0; i < 3; i++) {
        g.add(mesh(new THREE.ConeGeometry(1.7 - i * 0.4, 2, 7), 0x2f6650, 0, 2 + i * 1.1, 0));
        g.add(mesh(new THREE.ConeGeometry((1.7 - i * 0.4) * 0.55, 0.8, 7), 0xf4f8ff, 0, 2.65 + i * 1.1, 0));
      }
    } else {
      const wood = theme.tree === 'dead' ? 0x3a2a26 : 0x8a5a34;
      for (let i = 0; i < 6; i++) {
        const seg = mesh(new THREE.CylinderGeometry(0.22 - i * 0.015, 0.27 - i * 0.015, 1, 7), wood, lean * i * i * 0.05, i * 0.9 + 0.5, 0);
        seg.rotation.z = -lean * i * 0.09;
        g.add(seg);
      }
      const crown = theme.tree === 'dead' ? 4 : 7;
      for (let i = 0; i < crown; i++) {
        const leaf = theme.tree === 'dead'
          ? mesh(new THREE.ConeGeometry(0.14, 2, 5), wood)
          : mesh(new THREE.ConeGeometry(0.55, 3, 4), i % 2 ? 0x3f8f3c : 0x57a847);
        leaf.geometry.translate(0, theme.tree === 'dead' ? 1 : 1.5, 0);
        leaf.position.set(lean * 1.8, 5.6, 0);
        if (theme.tree !== 'dead') leaf.scale.z = 0.18;
        leaf.rotation.set(0, (i / crown) * Math.PI * 2, theme.tree === 'dead' ? 0.9 : 1.85, 'YXZ');
        g.add(leaf);
      }
    }
    g.position.set(x, 0, z);
    g.scale.setScalar(s);
    scene.add(g);
  };
  tree(-20, -4, 1.1, 0.8); tree(-17, -6.5, 0.8, -0.6); tree(30, -6, 1.2, -0.9); tree(6, -8, 0.7, 0.7); tree(19, -9, 0.9, 0.5);

  const rock = (x: number, y: number, z: number, s: number, color = theme.rock) => {
    const r = mesh(jitter(new THREE.DodecahedronGeometry(1, 0), 0.2, x * 3 + z), color, x, y, z);
    r.scale.set(s, s * 1.4, s);
    scene.add(r);
  };
  rock(-5, -0.4, -12, 2.2); rock(-3, -0.6, -13, 1.3); rock(32, 0, 3, 1.8); rock(-24, 0, 3, 1.5); rock(-1, -0.7, 9, 0.8);
  rock(-45, 0, -55, 9, theme.farRock); rock(38, 0, -60, 12, theme.farRock); rock(12, 0, -90, 14, theme.farRock);

  const clouds: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group();
    for (let j = 0; j < 5; j++) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(2 + ((i + j) % 3), 1), new THREE.MeshBasicMaterial({ color: theme.cloud, fog: false }));
      puff.position.set(j * 2.6 - 5, (j % 2) * 1.2, 0);
      puff.scale.y = 0.55;
      g.add(puff);
    }
    g.position.set(i * 27 - 70, 20 + (i % 3) * 6, -80);
    scene.add(g);
    clouds.push(g);
  }

  scene.add(new THREE.HemisphereLight(theme.hemiSky, theme.hemiGround, theme.hemi));
  const sun = new THREE.DirectionalLight(theme.sun, theme.sunPower);
  sun.position.set(-12, 28, 24);
  sun.target.position.set(6, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 25, bottom: -15, far: 100 });
  scene.add(sun, sun.target);

  // hava olayları: tek bir nokta bulutu, ucuz
  const kind = theme.particles;
  const count = kind === 'none' ? 0 : kind === 'rain' ? 600 : kind === 'snow' ? 450 : 90;
  const dots = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) dots.set([Math.random() * 80 - 37, Math.random() * 22, Math.random() * 30 - 12], i * 3);
  const dotGeo = new THREE.BufferGeometry();
  dotGeo.setAttribute('position', new THREE.BufferAttribute(dots, 3));
  const colors = { none: 0xffffff, snow: 0xffffff, rain: 0xb8d8e8, ember: 0xff7a2a, firefly: 0xe8ff8a };
  const points = new THREE.Points(dotGeo, new THREE.PointsMaterial({ color: colors[kind], size: kind === 'rain' ? 2 : 3, sizeAttenuation: false, transparent: true, opacity: 0.8 }));
  scene.add(points);
  const fall = { none: 0, snow: -1.6, rain: -18, ember: 1.4, firefly: 0.15 }[kind];
  let last = 0;

  return {
    update(time) {
      const dt = Math.min(0.1, time - last);
      last = time;
      const pos = waterGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3], z = base[i * 3 + 2];
        pos.setY(i, (Math.sin(x * 0.35 + time * 1.3) * 0.16 + Math.cos(z * 0.5 + time) * 0.14) * theme.waves);
      }
      pos.needsUpdate = true;
      clouds.forEach((c, i) => { c.position.x = ((i * 27 + time * 0.5 + 80) % 160) - 80; });
      if (count) {
        for (let i = 0; i < count; i++) {
          let y = dots[i * 3 + 1] + fall * dt;
          if (y < 0) y += 22; else if (y > 22) y -= 22;
          dots[i * 3 + 1] = y;
          dots[i * 3] += Math.sin(time + i) * dt * 0.4;
        }
        dotGeo.attributes.position.needsUpdate = true;
      }
    },
    dispose() {
      target.remove(scene);
      sun.shadow.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        // toon malzemeleri önbellekte paylaşılır; yalnızca bu sahneye özel olanlar atılır
        if (m.material && !(m.material instanceof THREE.MeshToonMaterial)) (m.material as THREE.Material).dispose();
      });
    },
  };
}
