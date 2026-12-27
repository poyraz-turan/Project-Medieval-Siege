import type { Vec3 } from '../weapons/ballistics';
import type { ChargeQuality } from '../weapons/powder';

export type BattleEvent =
  | { type: 'fired'; charge: ChargeQuality }
  | { type: 'impact'; at: Vec3; radius: number }
  | { type: 'destroyed'; at: Vec3; kind: string; size: number }
  | { type: 'gold'; at: Vec3; amount: number }
  | { type: 'cannonExploded' }
  | { type: 'playerHit'; amount: number; source: 'cannon' | 'archer' | 'powder' }
  | { type: 'enemyFired'; source: 'cannon' | 'archer'; from: Vec3 }
  | { type: 'splash'; at: Vec3 }
  | { type: 'interrupted' }
  | { type: 'repaired'; at: Vec3 }
  | { type: 'message'; text: string }
  | { type: 'ended'; won: boolean };
