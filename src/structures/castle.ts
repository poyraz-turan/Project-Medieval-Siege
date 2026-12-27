/** Kale planı: yeni kaleler yalnızca veri olarak eklenir. */
export type BlockKind = 'stone' | 'darkStone' | 'wood' | 'roof' | 'powderKeg';

export interface BlockSpec {
  kind: BlockKind;
  x: number; y: number; z: number;   // merkez
  w: number; h: number; d: number;
}

export const BLOCK_STATS: Record<BlockKind, { hp: number; density: number; gold: number; name: string }> = {
  stone:     { hp: 90,  density: 2.0, gold: 6,  name: 'Taş blok' },
  darkStone: { hp: 150, density: 2.6, gold: 9,  name: 'Temel taşı' },
  wood:      { hp: 55,  density: 0.8, gold: 4,  name: 'Ahşap' },
  roof:      { hp: 50,  density: 0.7, gold: 8,  name: 'Kule çatısı' },
  powderKeg: { hp: 30,  density: 1.0, gold: 25, name: 'Barut fıçısı' },
};

const block = (kind: BlockKind, x: number, y: number, z: number, w: number, h: number, d: number): BlockSpec =>
  ({ kind, x, y, z, w, h, d });

function tower(cx: number, cz: number, levels: number): BlockSpec[] {
  const out: BlockSpec[] = [];
  const h = 1.2;
  for (let i = 0; i < levels; i++) {
    const kind: BlockKind = i === 0 ? 'darkStone' : 'stone';
    const y = i * h + h / 2;
    // katlar sırayla döndürülür ki kule kendini kilitlesin
    for (const s of [-1, 1]) {
      out.push(i % 2 === 0 ? block(kind, cx + s * 0.8, y, cz, 1.6, h, 3.2) : block(kind, cx, y, cz + s * 0.8, 3.2, h, 1.6));
    }
  }
  out.push(block('wood', cx, levels * h + 0.25, cz, 3.8, 0.5, 3.8));
  return out;
}

export function firstCastle(): BlockSpec[] {
  const out: BlockSpec[] = [];
  out.push(...tower(10, 2.5, 5));
  out.push(...tower(17, -2.5, 7));
  // arka kulenin çatısı
  out.push(block('roof', 17, 7 * 1.2 + 0.5 + 0.8, -2.5, 2.6, 1.6, 2.6));
  // ön sur
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 3; i++) {
      out.push(block(row === 0 ? 'darkStone' : 'stone', 6.8, row * 1.2 + 0.6, -2 + i * 2.2, 1.2, 1.2, 2.2));
    }
  }
  // iç avlu: barut fıçıları ve ahşap depo
  out.push(block('powderKeg', 13.6, 0.6, 0.2, 1, 1.2, 1), block('powderKeg', 14.8, 0.6, 0.2, 1, 1.2, 1));
  out.push(block('wood', 14.2, 1.45, 0.2, 2.6, 0.5, 1.6));
  return out;
}

/** Düşman topunun durduğu yer (ön kulenin tepesi). */
export const ENEMY_CANNON_SPOT = { x: 10, y: 5 * 1.2 + 0.5 + 0.55, z: 2.5 };
/** Okçuların durduğu kule. */
export const ARCHER_TOWER = { x: 17, z: -2.5 };
