/** Bir koşu: turlar boyunca taşınan durum. Kuşatma içi durum Battle'dadır. */
import { BALANCE, type Balance } from '../config/balance';
import { TRAITS, type Trait } from '../enemies/traits';
import { buildCastle, type CastleOptions, type CastlePlan } from '../structures/castle';
import { UPGRADES, type Upgrade } from '../upgrades/runUpgrades';

export interface RunState { round: number; upgrades: string[]; traits: string[]; gold: number; hp: number }

export const newRun = (): RunState => ({ round: 1, upgrades: [], traits: [], gold: 0, hp: BALANCE.player.maxHp });

export interface RoundSetup { balance: Balance; castle: CastlePlan }

export function setupRound(run: RunState): RoundSetup {
  const balance = structuredClone(BALANCE);
  const options: CastleOptions = {};
  for (const id of run.upgrades) UPGRADES.find((u) => u.id === id)?.apply(balance);
  for (const id of run.traits) TRAITS.find((t) => t.id === id)?.apply(balance, options);
  // her tur düşman biraz daha güçlenir
  balance.enemy.toughness *= 1 + 0.05 * (run.round - 1);
  return { balance, castle: buildCastle(options) };
}

function available<T extends { id: string; max: number }>(all: T[], taken: string[]): T[] {
  return all.filter((x) => taken.filter((id) => id === x.id).length < x.max);
}

function pick<T>(list: T[], count: number, random: () => number): T[] {
  const copy = [...list];
  const out: T[] = [];
  while (out.length < count && copy.length) out.push(...copy.splice(Math.floor(random() * copy.length), 1));
  return out;
}

export const offerUpgrades = (run: RunState, random = Math.random): Upgrade[] => pick(available(UPGRADES, run.upgrades), 3, random);
export const rollTrait = (run: RunState, random = Math.random): Trait | undefined => pick(available(TRAITS, run.traits), 1, random)[0];

/** Kazanılan turdan bir sonrakine geçiş. */
export function advance(run: RunState, hpLeft: number, goldEarned: number, upgrade: string, trait: string | undefined): RunState {
  const next: RunState = {
    round: run.round + 1,
    upgrades: [...run.upgrades, upgrade],
    traits: trait ? [...run.traits, trait] : run.traits,
    gold: run.gold + goldEarned,
    hp: hpLeft,
  };
  const { balance } = setupRound(next);
  next.hp = Math.min(balance.player.maxHp, Math.round(hpLeft + balance.player.maxHp * balance.player.healBetweenRounds));
  return next;
}

const KEY = 'medieval-siege-run';

/** Tarayıcıda saklama (Supabase gelene kadar). */
export function saveRun(run: RunState): void {
  try { localStorage.setItem(KEY, JSON.stringify(run)); } catch { /* depolama kapalı olabilir */ }
}

export function loadRun(): RunState {
  try {
    const r = JSON.parse(localStorage.getItem(KEY) ?? 'null') as RunState | null;
    if (r && r.round >= 1 && r.hp > 0 && Array.isArray(r.upgrades) && Array.isArray(r.traits)) return r;
  } catch { /* bozuk kayıt: yeni koşu */ }
  return newRun();
}
