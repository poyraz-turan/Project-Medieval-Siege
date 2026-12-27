import type { Balance } from '../config/balance';

export type ChargeQuality = 'weak' | 'good' | 'perfect' | 'over' | 'explode';

export interface ShotCharge {
  quality: ChargeQuality;
  speedFactor: number;   // 1'den küçükse mermi hedefe ulaşamaz
  flightFactor: number;  // 1'den küçükse daha düz ve hızlı gider
  damageFactor: number;
  cannonWear: number;    // topa verilen hasar
  playerDamage: number;
}

/** Hazne seviyesini (0..1) atış sonucuna çevirir. */
export function evaluateCharge(level: number, p: Balance['powder']): ShotCharge {
  const base = { speedFactor: 1, flightFactor: 1, cannonWear: 0, playerDamage: 0 };
  if (level >= 1) {
    return { ...base, quality: 'explode', damageFactor: 0, cannonWear: 45, playerDamage: 25 };
  }
  if (level > p.line) {
    const t = (level - p.line) / (1 - p.line);
    return { ...base, quality: 'over', flightFactor: 1 - 0.25 * t, damageFactor: 1.25 + 0.55 * t, cannonWear: Math.round(6 + 22 * t) };
  }
  if (level >= p.line - p.perfectWindow) return { ...base, quality: 'perfect', damageFactor: 1.2 };
  if (level >= p.weakBelow) {
    const t = (level - p.weakBelow) / (p.line - p.weakBelow);
    return { ...base, quality: 'good', damageFactor: 0.6 + 0.4 * t };
  }
  return { ...base, quality: 'weak', speedFactor: 0.45 + 0.35 * (level / p.weakBelow), damageFactor: 0.45 };
}

/** Basılı tutma sırasında hazneyi doldurur. */
export function fillStep(level: number, heldSeconds: number, dt: number, p: Balance['powder']): number {
  return Math.min(1, level + (p.fillRate + p.fillAccel * heldSeconds) * dt);
}
