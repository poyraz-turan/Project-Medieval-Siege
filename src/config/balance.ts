/** Tüm denge değerleri burada. Geliştirmeler ve düşman özellikleri bunun kopyasını değiştirir. */
export interface Balance {
  player: { maxHp: number; healBetweenRounds: number };
  cannon: {
    maxDurability: number; repairSeconds: number; repairTo: number; cooldown: number;
    baseDamage: number; flightTime: number;
    splashScale: number; critChance: number; vsCannon: number; wearScale: number; blastGuard: number;
    extraStock: { explosive: number; cluster: number }; extraFragments: number;
  };
  powder: {
    fillRate: number;       // saniyede hazne oranı
    fillAccel: number;      // basılı tuttukça hızlanma
    minCharge: number;      // altında bırakılırsa iptal
    weakBelow: number;      // altında atış denize düşer
    line: number;           // hedef çizgi
    perfectWindow: number;  // çizginin altındaki "mükemmel" aralık
  };
  enemy: {
    cannonHp: number; cannonDamage: number; cannonInterval: number; warning: number;
    archerDamage: number; archerInterval: number;
    toughness: number;      // blok dayanıklılığı çarpanı
    repairInterval: number; // 0 = tamir yok
    arrowWear: number;      // okların topa verdiği hasar
  };
  victoryRatio: number;     // yıkılan blok oranı
}

export const BALANCE: Balance = {
  player: { maxHp: 100, healBetweenRounds: 0.4 },
  cannon: {
    maxDurability: 100, repairSeconds: 7, repairTo: 0.6, cooldown: 1.4, baseDamage: 85, flightTime: 1.7,
    splashScale: 1, critChance: 0, vsCannon: 1, wearScale: 1, blastGuard: 1,
    extraStock: { explosive: 0, cluster: 0 }, extraFragments: 0,
  },
  powder: { fillRate: 0.38, fillAccel: 0.14, minCharge: 0.1, weakBelow: 0.45, line: 0.8, perfectWindow: 0.1 },
  enemy: {
    cannonHp: 180, cannonDamage: 9, cannonInterval: 11, warning: 3, archerDamage: 3, archerInterval: 7,
    toughness: 1, repairInterval: 0, arrowWear: 0,
  },
  victoryRatio: 0.45,
};
