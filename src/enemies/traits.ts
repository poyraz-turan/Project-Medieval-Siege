/** Her turda düşmana eklenen rastgele özellikler. */
import type { Balance } from '../config/balance';
import type { CastleOptions } from '../structures/castle';

export interface Trait { id: string; icon: string; name: string; text: string; max: number; apply(b: Balance, castle: CastleOptions): void }

export const TRAITS: Trait[] = [
  { id: 'cannon2', icon: '💂', name: 'İkinci Tabya', text: 'Kaleye ikinci bir top kondu', max: 1, apply: (_b, c) => { c.secondCannon = true; } },
  { id: 'archers2', icon: '🏹', name: 'Okçu Takviyesi', text: 'İkinci bir okçu kulesi dikildi', max: 1, apply: (_b, c) => { c.secondArchers = true; } },
  { id: 'armor', icon: '🛡️', name: 'Zırhlı Kapı', text: 'Ön sur demirle kaplandı', max: 1, apply: (_b, c) => { c.armoredWall = true; } },
  { id: 'masons', icon: '🔨', name: 'Duvar Ustaları', text: 'Hasarlı taşlar kuşatma sırasında onarılır', max: 2, apply: (b) => { b.enemy.repairInterval = b.enemy.repairInterval ? b.enemy.repairInterval / 2 : 5; } },
  { id: 'granite', icon: '🪨', name: 'Granit Taşlar', text: 'Tüm bloklar %20 daha dayanıklı', max: 3, apply: (b) => { b.enemy.toughness *= 1.2; } },
  { id: 'gunners', icon: '⚡', name: 'Hızlı Topçular', text: 'Düşman topu daha sık ateş eder', max: 2, apply: (b) => { b.enemy.cannonInterval *= 0.8; } },
  { id: 'heavy', icon: '☄️', name: 'Ağır Toplar', text: 'Düşman gülleleri %35 daha sert', max: 2, apply: (b) => { b.enemy.cannonDamage *= 1.35; } },
  { id: 'fire', icon: '🔥', name: 'Ateşli Oklar', text: 'Oklar canını daha çok yakar ve topuna zarar verir', max: 2, apply: (b) => { b.enemy.archerDamage += 1; b.enemy.arrowWear += 3; } },
  { id: 'iron_crew', icon: '🪖', name: 'Siperli Toplar', text: 'Düşman topları %50 daha dayanıklı', max: 2, apply: (b) => { b.enemy.cannonHp *= 1.5; } },
  { id: 'sneaky', icon: '🌫️', name: 'Gizli Fitil', text: 'Atış uyarısı kısalır', max: 2, apply: (b) => { b.enemy.warning = Math.max(1.2, b.enemy.warning - 0.8); } },
];
