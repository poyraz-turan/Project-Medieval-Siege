/** Tur sonunda seçilen geliştirmeler. Yenisi için listeye bir kayıt eklemek yeter. */
import type { Balance } from '../config/balance';

export interface Upgrade { id: string; icon: string; name: string; text: string; max: number; apply(b: Balance): void }

export const UPGRADES: Upgrade[] = [
  { id: 'damage', icon: '💥', name: 'Ağır Gülleler', text: 'Top hasarı %20 artar', max: 5, apply: (b) => { b.cannon.baseDamage *= 1.2; } },
  { id: 'splash', icon: '🌋', name: 'Geniş Patlama', text: 'Patlama alanı %20 büyür', max: 4, apply: (b) => { b.cannon.splashScale *= 1.2; } },
  { id: 'crit', icon: '🎯', name: 'Keskin Topçu', text: '%20 ihtimalle iki kat hasar', max: 3, apply: (b) => { b.cannon.critChance += 0.2; } },
  { id: 'cooldown', icon: '⏱️', name: 'Çevik Tayfa', text: 'Top %25 daha hızlı hazırlanır', max: 3, apply: (b) => { b.cannon.cooldown *= 0.75; } },
  { id: 'measure', icon: '📏', name: 'Usta Barutçu', text: 'Mükemmel dolum aralığı genişler', max: 3, apply: (b) => { b.powder.perfectWindow += 0.04; } },
  { id: 'hopper', icon: '⏳', name: 'Sakin Eller', text: 'Barut %15 daha yavaş dolar, ayarlamak kolaylaşır', max: 2, apply: (b) => { b.powder.fillRate *= 0.85; b.powder.fillAccel *= 0.85; } },
  { id: 'barrel', icon: '🛡️', name: 'Çelik Namlu', text: 'Aşırı barutun topa hasarı %35 azalır, sağlamlık +25', max: 3, apply: (b) => { b.cannon.wearScale *= 0.65; b.cannon.maxDurability += 25; } },
  { id: 'guard', icon: '🧱', name: 'Kum Torbaları', text: 'Hazne patlaması canını yarı yarıya yakar', max: 1, apply: (b) => { b.cannon.blastGuard *= 0.5; } },
  { id: 'hp', icon: '❤️', name: 'Güçlü Surlar', text: 'En yüksek can +25', max: 4, apply: (b) => { b.player.maxHp += 25; } },
  { id: 'medic', icon: '⛑️', name: 'Sahra Hekimi', text: 'Tur arasında çok daha fazla can yenilenir', max: 2, apply: (b) => { b.player.healBetweenRounds += 0.25; } },
  { id: 'explosive', icon: '💣', name: 'Barut Sandığı', text: 'Her tur +2 patlayıcı gülle', max: 4, apply: (b) => { b.cannon.extraStock.explosive += 2; } },
  { id: 'cluster', icon: '✴️', name: 'Zincir Ustası', text: 'Her tur +2 parçalanan gülle', max: 4, apply: (b) => { b.cannon.extraStock.cluster += 2; } },
  { id: 'fragments', icon: '🎇', name: 'Saçma Dolu', text: 'Parçalanan gülle +1 parça', max: 2, apply: (b) => { b.cannon.extraFragments += 1; } },
  { id: 'hunter', icon: '🔭', name: 'Top Avcısı', text: 'Düşman toplarına %60 fazla hasar', max: 2, apply: (b) => { b.cannon.vsCannon *= 1.6; } },
  { id: 'lookout', icon: '🔔', name: 'Gözcü', text: 'Düşman atış uyarısı 1,5 sn uzar', max: 2, apply: (b) => { b.enemy.warning += 1.5; } },
];
