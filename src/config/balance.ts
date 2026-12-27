/** Tüm denge değerleri burada. Geliştirmeler ileride bu değerlerin kopyasını değiştirecek. */
export interface Balance {
  player: { maxHp: number };
  cannon: {
    maxDurability: number; repairSeconds: number; repairTo: number; cooldown: number;
    baseDamage: number; flightTime: number;
  };
  powder: {
    fillRate: number;       // saniyede hazne oranı
    fillAccel: number;      // basılı tuttukça hızlanma
    minCharge: number;      // altında bırakılırsa iptal
    weakBelow: number;      // altında atış kısa düşer
    line: number;           // hedef çizgi
    perfectWindow: number;  // çizginin altındaki "mükemmel" aralık
  };
  enemy: {
    cannonHp: number; cannonDamage: number; cannonInterval: number; warning: number;
    archerDamage: number; archerInterval: number;
  };
  victoryRatio: number;     // yıkılan blok oranı
}

export const BALANCE: Balance = {
  player: { maxHp: 100 },
  cannon: { maxDurability: 100, repairSeconds: 7, repairTo: 0.6, cooldown: 1.6, baseDamage: 70, flightTime: 1.5 },
  powder: { fillRate: 0.38, fillAccel: 0.14, minCharge: 0.1, weakBelow: 0.45, line: 0.8, perfectWindow: 0.1 },
  enemy: { cannonHp: 120, cannonDamage: 12, cannonInterval: 9, warning: 3, archerDamage: 3, archerInterval: 6 },
  victoryRatio: 0.6,
};
