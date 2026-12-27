/** Hafif parçacık sistemi: sınırlı sayıda nesne yeniden kullanılır. */
import * as THREE from 'three';
import type { Vec3 } from '../weapons/ballistics';

interface Particle { life: number; max: number; size: number; v: THREE.Vector3; gravity: number; grow: number; mesh: THREE.Mesh }

export class Effects {
  private readonly pool: Particle[] = [];
  private next = 0;
  private readonly arcs: { t: number; time: number; from: THREE.Vector3; to: THREE.Vector3; lift: number; mesh: THREE.Mesh }[] = [];
  shake = 0;

  constructor(private readonly scene: THREE.Scene, count = 260) {
    const geo = new THREE.IcosahedronGeometry(0.5, 0);
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true }));
      m.visible = false;
      scene.add(m);
      this.pool.push({ life: 0, max: 1, size: 1, v: new THREE.Vector3(), gravity: 0, grow: 0, mesh: m });
    }
  }

  burst(at: Vec3, count: number, color: number, o: { speed?: number; size?: number; life?: number; gravity?: number; grow?: number } = {}): void {
    const { speed = 5, size = 0.4, life = 1, gravity = 9, grow = 0 } = o;
    for (let i = 0; i < count; i++) {
      const p = this.pool[this.next++ % this.pool.length];
      p.life = p.max = life * (0.6 + Math.random() * 0.6);
      p.size = size * (0.6 + Math.random() * 0.8);
      p.gravity = gravity;
      p.grow = grow;
      p.v.set(Math.random() - 0.5, Math.random() * 0.8 - 0.1, Math.random() - 0.5).multiplyScalar(speed * 2 * Math.random());
      p.mesh.position.set(at.x, at.y, at.z);
      (p.mesh.material as THREE.MeshBasicMaterial).color.setHex(color);
      p.mesh.visible = true;
    }
  }

  /** Düşmanın attığı gülle ya da ok: yalnızca görsel. */
  arc(from: Vec3, to: Vec3, time: number, kind: 'cannon' | 'archer'): void {
    const geo = kind === 'cannon' ? new THREE.SphereGeometry(0.45, 10, 8) : new THREE.BoxGeometry(1.1, 0.09, 0.09);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: kind === 'cannon' ? 0x221c22 : 0x4a2f1c }));
    this.scene.add(m);
    this.arcs.push({ t: 0, time, from: new THREE.Vector3(from.x, from.y, from.z), to: new THREE.Vector3(to.x, to.y, to.z), lift: kind === 'cannon' ? 5 : 3, mesh: m });
  }

  update(dt: number): void {
    this.shake = Math.max(0, this.shake - dt * 1.8);
    for (const p of this.pool) {
      if (!p.mesh.visible) continue;
      p.life -= dt;
      if (p.life <= 0) { p.mesh.visible = false; continue; }
      p.v.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.v, dt);
      if (p.mesh.position.y < 0) { p.mesh.position.y = 0; p.v.multiplyScalar(0.4); }
      const k = p.life / p.max;
      p.mesh.scale.setScalar(p.size * (1 + p.grow * (1 - k)));
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = Math.min(1, k * 1.6);
    }
    for (let i = this.arcs.length - 1; i >= 0; i--) {
      const a = this.arcs[i];
      a.t += dt / a.time;
      a.mesh.position.lerpVectors(a.from, a.to, Math.min(1, a.t));
      a.mesh.position.y += Math.sin(Math.PI * Math.min(1, a.t)) * a.lift;
      if (a.t >= 1) {
        this.scene.remove(a.mesh);
        a.mesh.geometry.dispose();
        (a.mesh.material as THREE.Material).dispose();
        this.arcs.splice(i, 1);
      }
    }
  }

  clear(): void {
    for (const p of this.pool) p.mesh.visible = false;
    for (const a of this.arcs) this.scene.remove(a.mesh);
    this.arcs.length = 0;
  }
}
