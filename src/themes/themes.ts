/** Tur manzaraları. Yeni bir tema eklemek için listeye kayıt eklemek yeter. */
export interface Theme {
  name: string;
  sky: [string, string, string];   // ufuk, orta, tepe
  fog: number; water: number; glint: number;
  shore: number; ground: number; rock: number; farRock: number; cloud: number;
  hemiSky: number; hemiGround: number; hemi: number; sun: number; sunPower: number;
  tree: 'palm' | 'pine' | 'dead';
  particles: 'none' | 'snow' | 'rain' | 'ember' | 'firefly';
  waves: number;
}

export const THEMES: Theme[] = [
  { name: 'Tropik Gün Batımı', sky: ['#ffb873', '#ee8c85', '#4073b8'], fog: 0xf0a882, water: 0x14908f, glint: 0xffd9a0,
    shore: 0xe8c27a, ground: 0x5f9e45, rock: 0x6f6a78, farRock: 0x59627a, cloud: 0xffdcc4,
    hemiSky: 0xffe4c4, hemiGround: 0x3b5a73, hemi: 1.6, sun: 0xffc98a, sunPower: 2.2, tree: 'palm', particles: 'none', waves: 1 },
  { name: 'Ay Işığında Baskın', sky: ['#35527a', '#1d2a52', '#090d24'], fog: 0x24365c, water: 0x103a5e, glint: 0xbcd4ff,
    shore: 0x8d8a86, ground: 0x2f5a48, rock: 0x454a66, farRock: 0x252d4a, cloud: 0x44527a,
    hemiSky: 0x9fb8ff, hemiGround: 0x1a2040, hemi: 1.5, sun: 0xa9c4ff, sunPower: 1.7, tree: 'palm', particles: 'firefly', waves: 0.8 },
  { name: 'Buzlu Şafak', sky: ['#ffd9d2', '#b9cdea', '#6b8fc4'], fog: 0xd5ddee, water: 0x3d7391, glint: 0xffffff,
    shore: 0xc9d6e2, ground: 0xeef4fa, rock: 0x7d8799, farRock: 0x9aaac4, cloud: 0xffffff,
    hemiSky: 0xeaf2ff, hemiGround: 0x6b7f99, hemi: 1.6, sun: 0xffe3d0, sunPower: 1.7, tree: 'pine', particles: 'snow', waves: 0.7 },
  { name: 'Fırtına Koyu', sky: ['#8a9a9a', '#4d5d66', '#232c36'], fog: 0x66777a, water: 0x1f4a4c, glint: 0xcfe8e8,
    shore: 0x9b8f72, ground: 0x47653f, rock: 0x4b4f55, farRock: 0x3a434d, cloud: 0x58646e,
    hemiSky: 0xc4d4da, hemiGround: 0x2a3a40, hemi: 1.7, sun: 0xd4e2e6, sunPower: 1.2, tree: 'palm', particles: 'rain', waves: 2.2 },
  { name: 'Volkan Kıyısı', sky: ['#ff8a4a', '#9c3b3b', '#2a1a2e'], fog: 0x8a3f38, water: 0x2b2f45, glint: 0xff8040,
    shore: 0x5a4a48, ground: 0x6e4a3a, rock: 0x33282c, farRock: 0x3d2630, cloud: 0x5a3a40,
    hemiSky: 0xffb99a, hemiGround: 0x33202a, hemi: 1.5, sun: 0xff9a60, sunPower: 2, tree: 'dead', particles: 'ember', waves: 1.1 },
];

export const themeFor = (round: number): Theme => THEMES[(round - 1) % THEMES.length];
