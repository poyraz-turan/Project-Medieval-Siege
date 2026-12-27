# Project Medieval Siege

Tek oyunculu, web tabanlı 3D kuşatma roguelike. Three.js + Rapier + TypeScript + Vite.

## Çalıştırma
```bash
npm install
npm run dev     # geliştirme
npm test        # oyun kuralları (tarayıcısız)
npm run build   # yayın derlemesi (Vercel bunu otomatik kullanır)
```

## Oynanış
Kalede hedef seç, barutu basılı tutarak doldur, ateş et. Özel mermiyi hazneye sürükle.

## Yapı
| Klasör | İçerik |
|---|---|
| `src/config` | Tüm denge değerleri |
| `src/core` | Kuşatma kuralları (çizimden bağımsız) ve olaylar |
| `src/weapons` | Barut, mermi tipleri, balistik |
| `src/structures` | Kale planları ve blok özellikleri |
| `src/upgrades`, `src/enemies`, `src/themes` | Geliştirmeler, düşman özellikleri, manzaralar |
| `src/render` | 3D sahne, modeller, efektler |
| `src/ui` | Paneller, girdiler |

## Yol haritası
1. ✅ Temel oynanabilir döngü
2. ✅ Turlar, geçici geliştirmeler, düşman özellikleri, değişen manzaralar
3. Savunma birimi ve düşman komutanı
4. Giriş, Supabase kaydı, kalıcı mağaza
5. Vercel yayını ve denge
