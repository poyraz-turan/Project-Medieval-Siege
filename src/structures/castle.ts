/** Kale planı: yeni kaleler yalnızca veri olarak eklenir. */
export type BlockKind = 'stone' | 'darkStone' | 'wood' | 'roof' | 'powderKeg' | 'iron';

export interface BlockSpec {
  kind: BlockKind;
  x: number; y: number; z: number;   // merkez
  w: number; h: number; d: number;
}

export interface Spot { x: number; y: number; z: number }

export interface CastlePlan {
  blocks: BlockSpec[];
  cannons: Spot[];   // düşman toplarının durduğu yerler
  archers: Spot[];   // okçu platformlarının merkezi
}

export const BLOCK_STATS: Record<BlockKind, { hp: number; density: number; gold: number; name: string }> = {
  stone:     { hp: 90,  density: 2.0, gold: 4,  name: 'Taş blok' },
  darkStone: { hp: 140, density: 2.6, gold: 6,  name: 'Temel taşı' },
  wood:      { hp: 55,  density: 0.8, gold: 3,  name: 'Ahşap' },
  roof:      { hp: 50,  density: 0.7, gold: 10, name: 'Kule çatısı' },
  powderKeg: { hp: 30,  density: 1.0, gold: 20, name: 'Barut fıçısı' },
  iron:      { hp: 260, density: 3.2, gold: 12, name: 'Zırhlı blok' },
};

const block = (kind: BlockKind, x: number, y: number, z: number, w: number, h: number, d: number): BlockSpec =>
  ({ kind, x, y, z, w, h, d });

const H = 1.2;

/** Katları sırayla döndürülen kare kule; kendini kilitler. */
function tower(out: BlockSpec[], cx: number, cz: number, levels: number, size: number, kind: (level: number) => BlockKind): number {
  const half = size / 2;
  for (let i = 0; i < levels; i++) {
    const y = i * H + H / 2;
    for (const s of [-1, 1]) {
      out.push(i % 2 === 0
        ? block(kind(i), cx + (s * half) / 2, y, cz, half, H, size)
        : block(kind(i), cx, y, cz + (s * half) / 2, size, H, half));
    }
  }
  return levels * H;
}

/** x ya da z boyunca uzanan, şaşırtmalı örülmüş ve mazgallı sur. */
function wall(out: BlockSpec[], axis: 'x' | 'z', from: number, fixed: number, bricks: number, rows: number, len = 2.2, thick = 1.2): void {
  const put = (kind: BlockKind, along: number, y: number, l: number, h: number) =>
    out.push(axis === 'x' ? block(kind, along, y, fixed, l, h, thick) : block(kind, fixed, y, along, thick, h, l));
  for (let row = 0; row < rows; row++) {
    const kind: BlockKind = row === 0 ? 'darkStone' : 'stone';
    const y = row * H + H / 2;
    if (row % 2 === 0) {
      for (let i = 0; i < bricks; i++) put(kind, from + len * (i + 0.5), y, len, H);
    } else {
      put(kind, from + len / 4, y, len / 2, H);
      for (let i = 0; i < bricks - 1; i++) put(kind, from + len * (i + 1), y, len, H);
      put(kind, from + len * bricks - len / 4, y, len / 2, H);
    }
  }
  for (let i = 0; i < bricks; i++) put('stone', from + len * (i + 0.5), rows * H + 0.3, len * 0.4, 0.6);
}

export interface CastleOptions { secondCannon?: boolean; secondArchers?: boolean; armoredWall?: boolean }

export function buildCastle(options: CastleOptions = {}): CastlePlan {
  const blocks: BlockSpec[] = [];
  const cannons: Spot[] = [];
  const archers: Spot[] = [];
  const stoneBase = (i: number): BlockKind => (i === 0 ? 'darkStone' : 'stone');

  // ön sur
  const first = blocks.length;
  wall(blocks, 'z', -4.4, 6, 3, 2);
  if (options.armoredWall) for (let i = first; i < blocks.length; i++) blocks[i].kind = 'iron';

  // top tabyası: alçak ve geniş, üstünde düşman topu
  const bastion = (cx: number, cz: number, levels: number) => {
    const top = tower(blocks, cx, cz, levels, 3.2, stoneBase);
    blocks.push(block('wood', cx, top + 0.25, cz, 3.6, 0.5, 3.6));
    cannons.push({ x: cx, y: top + 0.5 + 0.55, z: cz });
  };
  bastion(9.6, 3.2, 3);

  // arka boyunca uzanan sur
  wall(blocks, 'x', 8.4, -4, 6, 3, 2.2, 1.1);

  // barut deposu
  blocks.push(block('powderKeg', 13.4, 0.6, 0, 1, 1.2, 1), block('powderKeg', 14.8, 0.6, 0, 1, 1.2, 1));
  blocks.push(block('wood', 14.1, 1.45, 0, 2.6, 0.5, 1.6));

  // okçu kulesi: taş gövde, ahşap üst kat
  const archerTower = (cx: number, cz: number, levels: number) => {
    const top = tower(blocks, cx, cz, levels, 2.8, (i) => (i === 0 ? 'darkStone' : i >= levels - 2 ? 'wood' : 'stone'));
    blocks.push(block('wood', cx, top + 0.25, cz, 3.6, 0.5, 3.6));
    archers.push({ x: cx, y: top + 0.5, z: cz });
  };
  archerTower(18.4, 1.6, 6);

  // iç kale: en büyük yapı, bayraklı çatı
  const top = tower(blocks, 24.2, -0.6, 7, 4.4, stoneBase);
  blocks.push(block('wood', 24.2, top + 0.25, -0.6, 4.8, 0.5, 4.8));
  blocks.push(block('roof', 24.2, top + 0.5 + 1, -0.6, 3.4, 2, 3.4));

  // arka kapı suru
  wall(blocks, 'z', -2.8, 28.4, 3, 2);

  if (options.secondCannon) bastion(14.2, 4.6, 2);
  if (options.secondArchers) archerTower(22, 5, 4);

  return { blocks, cannons, archers };
}
