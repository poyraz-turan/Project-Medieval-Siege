import { beforeAll, describe, expect, it } from 'vitest';
import { Battle, initPhysics, STEP } from '../src/core/battle';
import { advance, newRun, offerUpgrades, rollTrait, setupRound, type RunState } from '../src/core/run';
import { TRAITS } from '../src/enemies/traits';
import { UPGRADES } from '../src/upgrades/runUpgrades';
import { evaluateCharge } from '../src/weapons/powder';

const run = (b: Battle, seconds: number) => { for (let i = 0; i < seconds / STEP; i++) b.step(); };
function make(state: RunState = newRun(), harmless = true): Battle {
  const setup = setupRound(state);
  if (harmless) Object.assign(setup.balance.enemy, { cannonDamage: 0, archerDamage: 0, arrowWear: 0 });
  return new Battle(setup, state.hp);
}
function load(b: Battle, level: number) {
  b.startFilling();
  while (b.state === 'filling' && b.powder < level) b.step();
  b.stopFilling();
}
/** Basit bot: önce toplar, sonra sırayla yapıların alt katları. */
function play(b: Battle, limit = 80): { shots: number; seconds: number } {
  let shots = 0, seconds = 0;
  while (b.result === 'playing' && shots < limit) {
    const cannon = b.cannons.findIndex((c) => c.hp > 0);
    if (cannon >= 0) b.setTarget({ type: 'enemyCannon', index: cannon });
    else {
      const t = [...b.blocks.values()].filter((x) => x.body.translation().y > 1)
        .sort((a, c) => a.body.translation().y - c.body.translation().y || a.body.translation().x - c.body.translation().x)[0]
        ?? [...b.blocks.values()][0];
      b.setTarget({ type: 'block', id: t.id, offset: { x: -t.spec.w / 2, y: 0, z: 0 } });
    }
    if (b.stock.explosive > 0) b.selectAmmo('explosive');
    load(b, 0.76);
    if (b.state !== 'loaded' || !b.fire()) break;
    shots++;
    run(b, 3.4);
    seconds += 5.2;
  }
  return { shots, seconds };
}

beforeAll(initPhysics);

describe('barut', () => {
  it('çizginin altı zayıf/iyi/mükemmel, üstü aşırı, dolu hazne patlar', () => {
    const p = setupRound(newRun()).balance.powder;
    expect(evaluateCharge(0.3, p).quality).toBe('weak');
    expect(evaluateCharge(0.6, p).quality).toBe('good');
    expect(evaluateCharge(0.75, p).quality).toBe('perfect');
    expect(evaluateCharge(0.9, p).quality).toBe('over');
    expect(evaluateCharge(1, p).playerDamage).toBeGreaterThan(0);
  });
  it('sonuna kadar basılı tutulursa top patlar ve can gider', () => {
    const b = make();
    b.startFilling();
    run(b, 3);
    expect(b.playerHp).toBeLessThan(100);
    expect(b.durability).toBeLessThan(100);
  });
});

describe('kale', () => {
  it('en kalabalık hâli bile kendi kendine yıkılmaz', () => {
    const b = make({ ...newRun(), traits: TRAITS.map((t) => t.id) });
    for (const x of b.blocks.values()) x.body.wakeUp();
    for (const c of b.cannons) c.body.wakeUp();
    run(b, 8);
    expect(b.destruction).toBe(0);
    expect(b.cannons).toHaveLength(2);
    expect(b.activeArcherTowers()).toHaveLength(2);
    for (const x of b.blocks.values()) {
      const t = x.body.translation();
      expect(Math.hypot(t.x - x.spec.x, t.y - x.spec.y, t.z - x.spec.z)).toBeLessThan(0.2);
    }
  });
  it('seçilen top vurulur; az barutla gülle denize düşer', () => {
    const b = make();
    b.setTarget({ type: 'enemyCannon', index: 0 });
    load(b, 0.2); b.fire(); run(b, 4);
    expect(b.destruction).toBe(0);
    expect(b.cannons[0].hp).toBe(b.balance.enemy.cannonHp);
    load(b, 0.76); b.fire(); run(b, 4);
    expect(b.cannons[0].hp).toBeLessThan(b.balance.enemy.cannonHp);
  });
  it('hiçbir şey yapmazsak kaybederiz', () => {
    const b = make(newRun(), false);
    run(b, 200);
    expect(b.result).toBe('lost');
  });
});

describe('koşu', () => {
  it('3 farklı geliştirme önerir ve sınıra ulaşanı önermez', () => {
    const offers = offerUpgrades(newRun());
    expect(new Set(offers.map((o) => o.id)).size).toBe(3);
    const full = { ...newRun(), upgrades: UPGRADES.filter((u) => u.id !== 'hp').flatMap((u) => Array(u.max).fill(u.id)) };
    expect(offerUpgrades(full).map((o) => o.id)).toEqual(['hp']);
  });
  it('tur geçince geliştirme, özellik, altın ve can taşınır', () => {
    const next = advance(newRun(), 30, 200, 'hp', 'cannon2');
    expect(next).toMatchObject({ round: 2, gold: 200, upgrades: ['hp'], traits: ['cannon2'] });
    expect(next.hp).toBe(80);
    expect(setupRound(next).castle.cannons).toHaveLength(2);
    expect(rollTrait(next, () => 0)?.id).not.toBe('cannon2');
  });
  it('denge: ilk turlar makul sayıda atışla kazanılır', () => {
    let state = newRun();
    let seed = 7;
    const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let round = 1; round <= 4; round++) {
      const b = make(state, false);
      const r = play(b);
      console.log(`tur ${round}: ${b.result}, ${r.shots} atış, ~${Math.round(r.seconds)} sn, ${b.blocks.size} blok kaldı, can ${b.playerHp}, özellik: ${state.traits.join(',')}`);
      expect(b.result).toBe('won');
      state = advance(state, b.playerHp, b.gold, offerUpgrades(state, random)[0].id, rollTrait(state, random)?.id);
    }
  }, 60000);
});
