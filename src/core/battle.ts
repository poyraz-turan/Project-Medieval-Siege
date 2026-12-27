/**
 * Kuşatmanın tüm kuralları. Çizimden bağımsızdır; testlerde tarayıcısız çalışır.
 */
import RAPIER from '@dimforge/rapier3d-compat';
import { BALANCE, type Balance } from '../config/balance';
import { AMMO, type AmmoId, type AmmoType } from '../weapons/ammo';
import { launchVelocity, type Vec3 } from '../weapons/ballistics';
import { evaluateCharge, fillStep, type ShotCharge } from '../weapons/powder';
import { ARCHER_TOWER, BLOCK_STATS, ENEMY_CANNON_SPOT, firstCastle, type BlockSpec } from '../structures/castle';
import type { BattleEvent } from './events';

export const STEP = 1 / 60;
export const MUZZLE: Vec3 = { x: -16.2, y: 2.1, z: 0 };
const GRAVITY = 9.81;
/** Düşman atışının bize ulaşma süresi (saniye). */
export const ENEMY_SHOT_TIME = { cannon: 1.2, archer: 0.9 };
/** İki ada arasındaki deniz (x aralığı). */
export const SEA = { from: -11, to: 4 };

export interface Block { id: number; spec: BlockSpec; body: RAPIER.RigidBody; hp: number; prevVel: Vec3 }
export interface Projectile { id: number; ammo: AmmoType; body: RAPIER.RigidBody; damage: number; age: number; splitAt: number; hit: boolean }
export type Target = { type: 'block'; id: number; offset: Vec3 } | { type: 'enemyCannon' };
export type CannonState = 'empty' | 'filling' | 'loaded' | 'cooling' | 'broken';

export async function initPhysics(): Promise<void> {
  await RAPIER.init();
}

export class Battle {
  readonly world = new RAPIER.World({ x: 0, y: -GRAVITY, z: 0 });
  readonly blocks = new Map<number, Block>();
  readonly projectiles = new Map<number, Projectile>();
  private readonly colliderToBlock = new Map<number, number>();
  private events: BattleEvent[] = [];
  private nextId = 1;
  private held = 0;
  private timer = 0;
  private time = 0;

  playerHp: number;
  durability: number;
  gold = 0;
  powder = 0;
  state: CannonState = 'empty';
  ammo: AmmoId = 'iron';
  stock: Record<AmmoId, number>;
  target: Target | null = null;
  enemyCannon: { hp: number; body: RAPIER.RigidBody; timer: number };
  archerTimer: number;
  private incoming: { left: number; amount: number; source: 'cannon' | 'archer' }[] = [];
  result: 'playing' | 'won' | 'lost' = 'playing';
  private readonly totalBlocks: number;
  private destroyed = 0;

  constructor(readonly balance: Balance = BALANCE, layout: BlockSpec[] = firstCastle()) {
    this.playerHp = balance.player.maxHp;
    this.durability = balance.cannon.maxDurability;
    this.stock = { iron: AMMO.iron.stock, explosive: AMMO.explosive.stock, cluster: AMMO.cluster.stock };
    this.world.createCollider(RAPIER.ColliderDesc.cuboid(60, 1, 30).setTranslation(0, -1, 0).setFriction(0.9));

    for (const spec of layout) {
      const body = this.world.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic().setTranslation(spec.x, spec.y, spec.z).setSleeping(true),
      );
      const collider = this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(spec.w / 2, spec.h / 2, spec.d / 2)
          .setDensity(BLOCK_STATS[spec.kind].density).setFriction(0.85),
        body,
      );
      const id = this.nextId++;
      this.blocks.set(id, { id, spec, body, hp: BLOCK_STATS[spec.kind].hp, prevVel: { x: 0, y: 0, z: 0 } });
      this.colliderToBlock.set(collider.handle, id);
    }
    this.totalBlocks = layout.length;

    const cannonBody = this.world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(ENEMY_CANNON_SPOT.x, ENEMY_CANNON_SPOT.y, ENEMY_CANNON_SPOT.z).setSleeping(true),
    );
    this.world.createCollider(RAPIER.ColliderDesc.cuboid(0.9, 0.55, 0.6).setDensity(1.5), cannonBody);
    this.enemyCannon = { hp: balance.enemy.cannonHp, body: cannonBody, timer: balance.enemy.cannonInterval + 3 };
    this.archerTimer = balance.enemy.archerInterval + 4;
  }

  get destruction(): number { return this.destroyed / this.totalBlocks; }
  get enemyWarning(): boolean { return this.enemyCannon.hp > 0 && this.enemyCannon.timer <= this.balance.enemy.warning; }
  get cooldownLeft(): number { return this.timer; }

  drain(): BattleEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  // ---- oyuncu komutları ----
  startFilling(): void {
    if (this.result !== 'playing' || this.state !== 'empty') return;
    this.state = 'filling';
    this.held = 0;
  }

  stopFilling(): void {
    if (this.state !== 'filling') return;
    if (this.powder < this.balance.powder.minCharge) {
      this.powder = 0;
      this.state = 'empty';
    } else {
      this.state = 'loaded';
    }
  }

  selectAmmo(id: AmmoId): boolean {
    if (this.stock[id] <= 0) return false;
    this.ammo = id;
    return true;
  }

  setTarget(target: Target | null): void { this.target = target; }

  targetPoint(): Vec3 | null {
    const t = this.target;
    if (!t) return null;
    if (t.type === 'enemyCannon') return this.enemyCannon.hp > 0 ? this.enemyCannon.body.translation() : null;
    const b = this.blocks.get(t.id);
    if (!b) return null;
    const p = b.body.translation();
    return { x: p.x + t.offset.x, y: p.y + t.offset.y, z: p.z + t.offset.z };
  }

  fire(): boolean {
    const point = this.targetPoint();
    if (this.result !== 'playing' || this.state !== 'loaded' || !point) return false;
    const charge = evaluateCharge(this.powder, this.balance.powder);
    this.launch(point, charge);
    return true;
  }

  private launch(point: Vec3, charge: ShotCharge): void {
    const ammo = AMMO[this.ammo];
    if (ammo.stock !== Infinity) this.stock[ammo.id]--;
    const flight = this.balance.cannon.flightTime * charge.flightFactor;
    const v = launchVelocity(MUZZLE, point, flight, GRAVITY);
    const k = charge.speedFactor;
    this.spawnProjectile(ammo, MUZZLE, { x: v.x * k, y: v.y * k, z: v.z * k },
      this.balance.cannon.baseDamage * ammo.damage * charge.damageFactor,
      ammo.fragments > 1 ? flight * 0.6 : Infinity);
    this.events.push({ type: 'fired', charge: charge.quality });
    this.powder = 0;
    this.ammo = 'iron';
    this.state = 'cooling';
    this.timer = this.balance.cannon.cooldown;
    this.wearCannon(charge.cannonWear);
  }

  private spawnProjectile(ammo: AmmoType, at: Vec3, v: Vec3, damage: number, splitAt: number): void {
    const body = this.world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic().setTranslation(at.x, at.y, at.z).setLinvel(v.x, v.y, v.z).setCcdEnabled(true),
    );
    this.world.createCollider(RAPIER.ColliderDesc.ball(ammo.radius).setMass(ammo.mass).setRestitution(0.15), body);
    const id = this.nextId++;
    this.projectiles.set(id, { id, ammo, body, damage, age: 0, splitAt, hit: false });
  }

  private wearCannon(amount: number): void {
    if (amount <= 0) return;
    this.durability = Math.max(0, this.durability - amount);
    if (this.durability === 0) {
      this.state = 'broken';
      this.timer = this.balance.cannon.repairSeconds;
      this.powder = 0;
      this.events.push({ type: 'message', text: 'Top kırıldı! Tamir ediliyor…' });
    }
  }

  private explodeCannon(): void {
    const c = evaluateCharge(1, this.balance.powder);
    this.powder = 0;
    this.state = 'cooling';
    this.timer = 3;
    if (this.ammo !== 'iron') this.stock[this.ammo]--;
    this.ammo = 'iron';
    this.events.push({ type: 'cannonExploded' });
    this.wearCannon(c.cannonWear);
    this.hurtPlayer(c.playerDamage, 'powder');
  }

  private hurtPlayer(amount: number, source: 'cannon' | 'archer' | 'powder'): void {
    if (this.result !== 'playing') return;
    this.playerHp = Math.max(0, this.playerHp - amount);
    this.events.push({ type: 'playerHit', amount, source });
    if (this.playerHp === 0) this.end(false);
  }

  private end(won: boolean): void {
    if (this.result !== 'playing') return;
    this.result = won ? 'won' : 'lost';
    if (won) this.gold += 100;
    this.events.push({ type: 'ended', won });
  }

  // ---- simülasyon ----
  step(): void {
    this.time += STEP;
    this.updateCannon();
    this.world.step();
    this.updateProjectiles();
    this.updateBlocks();
    this.updateEnemy();
    if (this.destruction >= this.balance.victoryRatio) this.end(true);
  }

  private updateCannon(): void {
    if (this.state === 'filling') {
      this.held += STEP;
      this.powder = fillStep(this.powder, this.held, STEP, this.balance.powder);
      if (this.powder >= 1) this.explodeCannon();
    } else if (this.state === 'cooling' || this.state === 'broken') {
      this.timer -= STEP;
      if (this.timer <= 0) {
        if (this.state === 'broken') this.durability = Math.round(this.balance.cannon.maxDurability * this.balance.cannon.repairTo);
        this.state = 'empty';
        this.timer = 0;
      }
    }
  }

  private updateProjectiles(): void {
    for (const p of [...this.projectiles.values()]) {
      p.age += STEP;
      const at = p.body.translation();
      if (!p.hit) {
        let touching = false;
        this.world.contactPairsWith(p.body.collider(0), (other) => {
          this.world.contactPair(p.body.collider(0), other, (m) => { if (m.numContacts() > 0) touching = true; });
        });
        if (touching) {
          this.impact(p, { x: at.x, y: at.y, z: at.z });
        } else if (p.age >= p.splitAt) {
          this.split(p);
          continue;
        }
      }
      if (at.y < 0.6 && at.x > SEA.from && at.x < SEA.to) {
        this.events.push({ type: 'splash', at: { x: at.x, y: 0, z: at.z } });
        this.removeProjectile(p);
        continue;
      }
      if (p.age > 5 || at.y < -3 || Math.abs(at.x) > 50) this.removeProjectile(p);
    }
  }

  private split(p: Projectile): void {
    const at = { ...p.body.translation() };
    const v = { ...p.body.linvel() };
    this.removeProjectile(p);
    for (let i = 0; i < p.ammo.fragments; i++) {
      const spread = (i - (p.ammo.fragments - 1) / 2) * 3.2;
      this.spawnProjectile(p.ammo, { x: at.x, y: at.y, z: at.z + spread * 0.15 }, { x: v.x, y: v.y + Math.abs(spread) * 0.2, z: v.z + spread }, p.damage, Infinity);
    }
  }

  private removeProjectile(p: Projectile): void {
    this.world.removeRigidBody(p.body);
    this.projectiles.delete(p.id);
  }

  private impact(p: Projectile, at: Vec3): void {
    p.hit = true;
    const radius = p.ammo.splashRadius;
    this.events.push({ type: 'impact', at, radius });
    this.blast(at, radius, p.damage);
  }

  /** Merkezden uzaklaştıkça azalan hasar ve itme. */
  private blast(at: Vec3, radius: number, damage: number): void {
    for (const b of [...this.blocks.values()]) {
      if (!this.blocks.has(b.id)) continue; // zincirleme patlamada silinmiş olabilir
      const d = distanceToBox(at, b);
      if (d > radius) continue;
      const falloff = 1 - 0.7 * (d / radius);
      const p = b.body.translation();
      const len = Math.hypot(p.x - at.x, p.y - at.y, p.z - at.z) || 1;
      const push = (damage * falloff * radius) / 9;
      b.body.applyImpulse({ x: ((p.x - at.x) / len) * push + push * 0.6, y: ((p.y - at.y) / len) * push * 0.5, z: ((p.z - at.z) / len) * push }, true);
      this.damageBlock(b, damage * falloff);
    }
    if (this.enemyCannon.hp <= 0) return; // gövdesi fizik dünyasından kaldırıldı
    const c = this.enemyCannon.body.translation();
    const dc = Math.hypot(c.x - at.x, c.y - at.y, c.z - at.z) - 0.8;
    if (dc <= radius) this.damageEnemyCannon(damage * (1 - 0.6 * Math.max(0, dc) / radius));
  }

  private damageEnemyCannon(amount: number): void {
    const e = this.enemyCannon;
    if (e.hp <= 0) return;
    if (this.enemyWarning) {
      e.timer = this.balance.enemy.cannonInterval;
      this.events.push({ type: 'interrupted' });
    }
    e.hp = Math.max(0, e.hp - amount);
    if (e.hp === 0) {
      this.gold += 40;
      const at = { ...e.body.translation() };
      this.events.push({ type: 'destroyed', at, kind: 'wood', size: 1.6 }, { type: 'gold', at, amount: 40 });
      this.events.push({ type: 'message', text: 'Düşman topu susturuldu!' });
      this.world.removeRigidBody(e.body);
      this.wakeAll();
    }
  }

  private damageBlock(b: Block, amount: number): void {
    if (!this.blocks.has(b.id)) return;
    b.hp -= amount;
    if (b.hp > 0) return;
    const at = { ...b.body.translation() };
    const stats = BLOCK_STATS[b.spec.kind];
    this.colliderToBlock.delete(b.body.collider(0).handle);
    this.world.removeRigidBody(b.body);
    this.blocks.delete(b.id);
    this.destroyed++;
    this.gold += stats.gold;
    this.events.push({ type: 'destroyed', at, kind: b.spec.kind, size: Math.max(b.spec.w, b.spec.h, b.spec.d) });
    this.events.push({ type: 'gold', at, amount: stats.gold });
    this.wakeAll();
    if (b.spec.kind === 'powderKeg') {
      this.events.push({ type: 'impact', at, radius: 4 }, { type: 'message', text: 'Barut deposu patladı!' });
      this.blast(at, 4, 130);
    }
  }

  private wakeAll(): void {
    for (const b of this.blocks.values()) b.body.wakeUp();
    if (this.enemyCannon.hp > 0) this.enemyCannon.body.wakeUp();
  }

  /** Düşen ya da savrulan bloklar ani hız değişiminde hasar alır. */
  private updateBlocks(): void {
    for (const b of [...this.blocks.values()]) {
      if (!this.blocks.has(b.id)) continue;
      const v = b.body.linvel();
      const jolt = Math.hypot(v.x - b.prevVel.x, v.y - b.prevVel.y, v.z - b.prevVel.z);
      b.prevVel = { x: v.x, y: v.y, z: v.z };
      if (jolt > 4 && this.time > 0.5) this.damageBlock(b, (jolt - 4) * 16);
    }
  }

  private updateEnemy(): void {
    if (this.result !== 'playing') return;
    const e = this.enemyCannon;
    const cfg = this.balance.enemy;
    for (const shot of this.incoming) {
      shot.left -= STEP;
      if (shot.left <= 0) this.hurtPlayer(shot.amount, shot.source);
    }
    this.incoming = this.incoming.filter((s) => s.left > 0);
    if (e.hp > 0) {
      if (e.body.translation().y < ENEMY_CANNON_SPOT.y - 2.5) {
        this.damageEnemyCannon(e.hp);
      } else {
        e.timer -= STEP;
        if (e.timer <= 0) {
          e.timer = cfg.cannonInterval;
          this.shootAtPlayer('cannon', cfg.cannonDamage, { ...e.body.translation() });
        }
      }
    }
    if (this.archersAlive()) {
      this.archerTimer -= STEP;
      if (this.archerTimer <= 0) {
        this.archerTimer = cfg.archerInterval;
        this.shootAtPlayer('archer', cfg.archerDamage, { x: ARCHER_TOWER.x, y: 7.5, z: ARCHER_TOWER.z });
      }
    }
  }

  private shootAtPlayer(source: 'cannon' | 'archer', amount: number, from: Vec3): void {
    this.incoming.push({ left: ENEMY_SHOT_TIME[source], amount, source });
    this.events.push({ type: 'enemyFired', source, from });
  }

  /** Arka kulenin üst kısmı ayakta kaldıkça okçular atış yapar. */
  archersAlive(): boolean {
    for (const b of this.blocks.values()) {
      const p = b.body.translation();
      if (p.y > 6 && Math.abs(p.x - ARCHER_TOWER.x) < 2.2 && Math.abs(p.z - ARCHER_TOWER.z) < 2.2) return true;
    }
    return false;
  }
}

function distanceToBox(at: Vec3, b: Block): number {
  const p = b.body.translation();
  const q = b.body.rotation();
  // noktayı bloğun yerel eksenlerine çevir (ters dönüş)
  const x = at.x - p.x, y = at.y - p.y, z = at.z - p.z;
  const ix = -q.x, iy = -q.y, iz = -q.z, w = q.w;
  const tx = 2 * (iy * z - iz * y), ty = 2 * (iz * x - ix * z), tz = 2 * (ix * y - iy * x);
  const lx = x + w * tx + (iy * tz - iz * ty);
  const ly = y + w * ty + (iz * tx - ix * tz);
  const lz = z + w * tz + (ix * ty - iy * tx);
  return Math.hypot(
    Math.max(0, Math.abs(lx) - b.spec.w / 2),
    Math.max(0, Math.abs(ly) - b.spec.h / 2),
    Math.max(0, Math.abs(lz) - b.spec.d / 2),
  );
}
