export type AmmoId = 'iron' | 'explosive' | 'cluster';

export interface AmmoType {
  id: AmmoId; name: string; icon: string; description: string;
  damage: number;        // temel hasar çarpanı
  splashRadius: number;
  fragments: number;     // havada kaç parçaya ayrılır (1 = ayrılmaz)
  radius: number; mass: number; color: number;
  stock: number;         // koşu başındaki adet (Infinity = sınırsız)
}

export const AMMO: Record<AmmoId, AmmoType> = {
  iron:      { id: 'iron', name: 'Demir Gülle', icon: '⚫', description: 'Sınırsız', damage: 1, splashRadius: 1.4, fragments: 1, radius: 0.45, mass: 14, color: 0x2b2b33, stock: Infinity },
  explosive: { id: 'explosive', name: 'Patlayıcı', icon: '💣', description: 'Geniş patlama', damage: 1.1, splashRadius: 2.7, fragments: 1, radius: 0.5, mass: 12, color: 0x9c2f22, stock: 4 },
  cluster:   { id: 'cluster', name: 'Parçalanan', icon: '✴️', description: 'Havada 3\'e ayrılır', damage: 0.6, splashRadius: 1.5, fragments: 3, radius: 0.34, mass: 6, color: 0x4a5d73, stock: 4 },
};
