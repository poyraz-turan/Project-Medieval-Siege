/** Battle durumunu 3D sahneye yansıtır. Oyun kuralı içermez. */
import * as THREE from 'three';
import { ENEMY_SHOT_TIME, MUZZLE, type Battle, type Target } from '../core/battle';
import type { BattleEvent } from '../core/events';
import { launchVelocity, type Vec3 } from '../weapons/ballistics';
import type { Theme } from '../themes/themes';
import type { Spot } from '../structures/castle';
import { Effects } from './effects';
import { blockMesh, cannonModel, crewModel } from './models';
import { buildScenery, type Scenery } from './scenery';
import { chunkyBox, mesh } from './toon';

export class View {
  readonly renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(35, 1, 1, 400);
  private readonly effects = new Effects(this.scene);
  private scenery: Scenery | null = null;
  private decor = new THREE.Group();
  private readonly blocks = new Map<number, THREE.Object3D>();
  private readonly balls = new Map<number, THREE.Mesh>();
  private readonly cannon = cannonModel(1.15);
  private enemyCannons: THREE.Group[] = [];
  private readonly marker = new THREE.Group();
  private readonly trail: THREE.Mesh[] = [];
  private archers: { spot: Spot; group: THREE.Group }[] = [];
  private readonly ray = new THREE.Raycaster();

  constructor(private readonly host: HTMLElement) {
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    host.prepend(this.renderer.domElement);

    this.cannon.root.position.set(MUZZLE.x - 1.9, 1.05, 0);
    this.scene.add(this.cannon.root, mesh(chunkyBox(5, 0.6, 4, 11), 0x8c8290, -15.4, 0.3, 0));
    for (let i = 0; i < 5; i++) this.scene.add(mesh(chunkyBox(1.1, 1.3 + (i % 2) * 0.4, 1.4, i), 0xa99d8f, -11.6, 0.6, -5.6 + i * 1.25 - (i > 2 ? -6.4 : 0)));
    [[-17.5, 2.2, 0x2f6fb0], [-16.5, -2.3, 0x2f8f6b], [-19, 0.6, 0xb0782f]].forEach(([x, z, c]) => {
      const crew = crewModel(c);
      crew.position.set(x, 0, z);
      this.scene.add(crew);
    });
    this.scene.add(this.decor);

    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffe14a, depthTest: false, transparent: true });
    for (const [r, t] of [[0.85, 0.1], [0.35, 0.09]]) this.marker.add(new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 28), ringMat));
    this.marker.renderOrder = 10;
    this.marker.children.forEach((c) => { c.renderOrder = 10; });
    this.scene.add(this.marker);
    for (let i = 0; i < 22; i++) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.75 }));
      this.scene.add(dot);
      this.trail.push(dot);
    }
    new ResizeObserver(() => this.resize()).observe(host);
    this.resize();
  }

  private resize(): void {
    const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    // dar ekranda da iki ada birden görünsün
    const halfWidth = 26, distance = 50;
    const fov = 2 * Math.atan(halfWidth / distance / this.camera.aspect) * (180 / Math.PI);
    this.camera.fov = Math.max(22, fov);
    this.camera.updateProjectionMatrix();
  }

  /** Yeni tur: manzarayı ve kaleye ait süsleri yeniden kurar. */
  startRound(battle: Battle, theme: Theme): void {
    this.scenery?.dispose();
    this.scenery = buildScenery(this.scene, theme);
    this.reset();
    this.enemyCannons = battle.cannons.map(() => {
      const c = cannonModel(0.95).root;
      c.rotation.y = Math.PI;
      this.decor.add(c);
      return c;
    });
  }

  private reset(): void {
    this.decor.clear();
    this.archers = [];
    for (const o of this.blocks.values()) this.scene.remove(o);
    for (const o of this.balls.values()) this.scene.remove(o);
    this.blocks.clear();
    this.balls.clear();
    this.effects.clear();
  }

  pick(clientX: number, clientY: number, battle: Battle): Target | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1), this.camera);
    const candidates = [...this.blocks.values(), ...this.enemyCannons.filter((_, i) => battle.cannons[i].hp > 0)];
    const hit = this.ray.intersectObjects(candidates, true)[0];
    if (!hit) return null;
    let o: THREE.Object3D = hit.object;
    while (o.parent && o.parent !== this.scene && o.parent !== this.decor) o = o.parent;
    const cannon = this.enemyCannons.findIndex((c) => hit.object === c || isInside(hit.object, c));
    if (cannon >= 0) return { type: 'enemyCannon', index: cannon };
    const id = o.userData.id as number;
    const p = battle.blocks.get(id)!.body.translation();
    return { type: 'block', id, offset: { x: hit.point.x - p.x, y: hit.point.y - p.y, z: hit.point.z - p.z } };
  }

  /** Dünya noktasının kapsayıcı içindeki piksel konumu. */
  project(at: Vec3): { x: number; y: number } {
    const v = new THREE.Vector3(at.x, at.y, at.z).project(this.camera);
    return { x: ((v.x + 1) / 2) * this.host.clientWidth, y: ((1 - v.y) / 2) * this.host.clientHeight };
  }

  handle(e: BattleEvent): void {
    const fx = this.effects;
    switch (e.type) {
      case 'fired':
        fx.burst(MUZZLE, 18, 0xffb02e, { speed: 4, size: 0.6, life: 0.35, gravity: 0 });
        fx.burst(MUZZLE, 14, 0xe8ded2, { speed: 2, size: 0.8, life: 1.1, gravity: -1, grow: 2 });
        fx.shake = e.charge === 'over' ? 0.55 : 0.25;
        break;
      case 'impact':
        fx.burst(e.at, 16, 0xff8a2a, { speed: e.radius * 2.2, size: 0.55, life: 0.45, gravity: 2 });
        fx.burst(e.at, 14, 0xcbbba6, { speed: e.radius, size: 0.7, life: 1.2, gravity: -0.5, grow: 2 });
        fx.shake = Math.max(fx.shake, e.radius * 0.11);
        break;
      case 'destroyed':
        fx.burst(e.at, 12, e.kind === 'wood' || e.kind === 'powderKeg' ? 0x8a5a34 : e.kind === 'roof' ? 0xb8442f : 0x9d9183, { speed: 4, size: 0.45, life: 1.4, gravity: 12 });
        break;
      case 'repaired':
        fx.burst(e.at, 10, 0x8affa0, { speed: 1.5, size: 0.35, life: 0.9, gravity: -3 });
        break;
      case 'splash':
        fx.burst(e.at, 24, 0xbff4f0, { speed: 4, size: 0.35, life: 0.9, gravity: 12 });
        break;
      case 'cannonExploded':
        fx.burst(MUZZLE, 45, 0xff6a1f, { speed: 9, size: 0.9, life: 0.7, gravity: 2 });
        fx.burst(MUZZLE, 25, 0x3b3438, { speed: 3, size: 1.1, life: 1.8, gravity: -2, grow: 2 });
        fx.shake = 1;
        break;
      case 'enemyFired': {
        const to = { x: -14 - Math.random() * 3, y: 0.8, z: Math.random() * 3 - 1.5 };
        fx.arc(e.from, to, ENEMY_SHOT_TIME[e.source], e.source);
        if (e.source === 'cannon') fx.burst(e.from, 12, 0xffb02e, { speed: 3, size: 0.5, life: 0.35, gravity: 0 });
        break;
      }
      case 'playerHit':
        fx.shake = Math.max(fx.shake, e.amount / 30);
        if (e.source === 'cannon') fx.burst({ x: -15.5, y: 1, z: 0 }, 22, 0xff8a2a, { speed: 5, size: 0.6, life: 0.6, gravity: 4 });
        break;
    }
  }

  render(battle: Battle, dt: number, time: number): void {
    this.sync(battle);
    this.updateAim(battle, time);
    this.scenery?.update(time);
    this.effects.update(dt);
    const s = this.effects.shake * this.effects.shake;
    this.camera.position.set(-6 + (Math.random() - 0.5) * s, 20 + (Math.random() - 0.5) * s, 56);
    this.camera.lookAt(4, 4, 0);
    this.renderer.render(this.scene, this.camera);
  }

  private sync(battle: Battle): void {
    for (const b of battle.blocks.values()) {
      let o = this.blocks.get(b.id);
      if (!o) {
        o = blockMesh(b.spec, b.id);
        o.userData.id = b.id;
        this.scene.add(o);
        this.blocks.set(b.id, o);
      }
      o.position.copy(b.body.translation());
      o.quaternion.copy(b.body.rotation());
    }
    for (const [id, o] of this.blocks) if (!battle.blocks.has(id)) { this.scene.remove(o); this.blocks.delete(id); }

    for (const p of battle.projectiles.values()) {
      let m = this.balls.get(p.id);
      if (!m) {
        m = mesh(new THREE.SphereGeometry(p.ammo.radius, 12, 10), p.ammo.color);
        this.scene.add(m);
        this.balls.set(p.id, m);
      }
      m.position.copy(p.body.translation());
      this.effects.burst(m.position, 1, p.ammo.id === 'explosive' ? 0xff9a3c : 0xe8ded2, { speed: 0.1, size: 0.3, life: 0.35, gravity: 0 });
    }
    for (const [id, m] of this.balls) if (!battle.projectiles.has(id)) { this.scene.remove(m); m.geometry.dispose(); this.balls.delete(id); }

    battle.cannons.forEach((e, i) => {
      const model = this.enemyCannons[i];
      model.visible = e.hp > 0;
      if (e.hp <= 0) return;
      const warning = e.timer <= battle.balance.enemy.warning;
      model.position.copy(e.body.translation());
      model.scale.setScalar(warning ? 1.05 + Math.sin(performance.now() / 70) * 0.1 : 0.95);
      if (warning && Math.random() < 0.3) {
        const at = e.body.translation();
        this.effects.burst({ x: at.x - 1.8, y: at.y + 0.6, z: at.z }, 1, 0xff4a2a, { speed: 0.6, size: 0.45, life: 0.6, gravity: -3 });
      }
    });

    if (!this.archers.length) {
      this.archers = battle.archerSpots.map((spot) => {
        const group = new THREE.Group();
        for (const [dx, dz] of [[-1, 0.9], [-1, -0.6], [0.6, 0.9]]) {
          const archer = crewModel(0x8f2f3a);
          archer.scale.setScalar(0.75);
          archer.position.set(dx, 0, dz);
          const bow = mesh(new THREE.TorusGeometry(0.45, 0.05, 5, 10, Math.PI), 0x5a3a20, -0.45, 0.95, 0);
          bow.rotation.z = Math.PI / 2;
          archer.add(bow);
          group.add(archer);
        }
        group.position.set(spot.x, spot.y, spot.z);
        this.decor.add(group);
        return { spot, group };
      });
    }
    const standing = battle.activeArcherTowers();
    for (const a of this.archers) a.group.visible = standing.includes(a.spot as Spot);
  }

  private updateAim(battle: Battle, time: number): void {
    const point = battle.targetPoint();
    this.marker.visible = !!point;
    let angle = 0.25;
    let v: Vec3 | null = null;
    const T = battle.balance.cannon.flightTime;
    if (point) {
      this.marker.position.set(point.x, point.y, point.z);
      this.marker.quaternion.copy(this.camera.quaternion);
      this.marker.scale.setScalar(1 + Math.sin(time * 6) * 0.1);
      v = launchVelocity(MUZZLE, point, T, 9.81);
      angle = Math.atan2(v.y, v.x);
    }
    this.cannon.barrel.rotation.z += (angle - this.cannon.barrel.rotation.z) * 0.15;
    this.trail.forEach((dot, i) => {
      dot.visible = !!v;
      if (!v) return;
      const t = (((i + (time * 3) % 1) / this.trail.length) * T);
      dot.position.set(MUZZLE.x + v.x * t, MUZZLE.y + v.y * t - 4.905 * t * t, MUZZLE.z + v.z * t);
    });
  }
}

function isInside(o: THREE.Object3D, root: THREE.Object3D): boolean {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p === root) return true;
  return false;
}
