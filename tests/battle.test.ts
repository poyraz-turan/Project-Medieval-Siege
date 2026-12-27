import { beforeAll, describe, expect, it } from 'vitest';
import { BALANCE } from '../src/config/balance';
import { Battle, initPhysics, STEP } from '../src/core/battle';
import { evaluateCharge } from '../src/weapons/powder';

const run = (b: Battle, seconds: number) => { for (let i = 0; i < seconds / STEP; i++) b.step(); };
const peaceful = () => ({ ...BALANCE, enemy: { ...BALANCE.enemy, cannonDamage: 0, archerDamage: 0 } });
function load(b: Battle, level: number) {
  b.startFilling();
  while (b.state === 'filling' && b.powder < level) b.step();
  b.stopFilling();
}

beforeAll(initPhysics);

describe('barut', () => {
  const p = BALANCE.powder;
  it('çizginin altı zayıf/iyi/mükemmel, üstü aşırı, dolu hazne patlar', () => {
    expect(evaluateCharge(0.3, p).quality).toBe('weak');
    expect(evaluateCharge(0.6, p).quality).toBe('good');
    expect(evaluateCharge(0.75, p).quality).toBe('perfect');
    expect(evaluateCharge(0.9, p).quality).toBe('over');
    expect(evaluateCharge(0.9, p).cannonWear).toBeGreaterThan(0);
    expect(evaluateCharge(0.9, p).damageFactor).toBeGreaterThan(evaluateCharge(0.77, p).damageFactor);
    expect(evaluateCharge(1, p).playerDamage).toBeGreaterThan(0);
  });
  it('sonuna kadar basılı tutulursa top patlar ve can gider', () => {
    const b = new Battle(peaceful());
    b.startFilling();
    run(b, 3);
    expect(b.playerHp).toBeLessThan(100);
    expect(b.durability).toBeLessThan(100);
  });
});

describe('kale', () => {
  it('kendi kendine yıkılmaz', () => {
    const b = new Battle(peaceful());
    for (const x of b.blocks.values()) x.body.wakeUp();
    b.enemyCannon.body.wakeUp();
    run(b, 6);
    expect(b.destruction).toBe(0);
    expect(b.enemyCannon.hp).toBe(BALANCE.enemy.cannonHp);
    for (const x of b.blocks.values()) {
      const t = x.body.translation();
      expect(Math.hypot(t.x - x.spec.x, t.y - x.spec.y, t.z - x.spec.z)).toBeLessThan(0.15);
    }
  });
  it('seçilen hedef vurulur', () => {
    const b = new Battle(peaceful());
    b.setTarget({ type: 'enemyCannon' });
    load(b, 0.76);
    expect(b.fire()).toBe(true);
    run(b, 3);
    expect(b.enemyCannon.hp).toBeLessThan(BALANCE.enemy.cannonHp);
  });
  it('az barutla mermi hedefe ulaşamaz', () => {
    const b = new Battle(peaceful());
    b.setTarget({ type: 'enemyCannon' });
    load(b, 0.2);
    b.fire();
    run(b, 4);
    expect(b.enemyCannon.hp).toBe(BALANCE.enemy.cannonHp);
    expect(b.destruction).toBe(0);
  });
  it('hiçbir şey yapmazsak kaybederiz', () => {
    const b = new Battle();
    run(b, 150);
    expect(b.result).toBe('lost');
  });
  it('tekrarlanan atışlarla kuşatma kazanılabilir', () => {
    const b = new Battle(peaceful());
    let shots = 0;
    while (b.result === 'playing' && shots < 80) {
      const list = [...b.blocks.values()].sort((a, c) => a.body.translation().y - c.body.translation().y);
      const t = list.find((x) => x.body.translation().y > 0.3) ?? list[0];
      b.setTarget({ type: 'block', id: t.id, offset: { x: -t.spec.w / 2, y: 0, z: 0 } });
      load(b, 0.76);
      b.fire();
      shots++;
      run(b, 3.2);
    }
    console.log('atış', shots, 'yıkım', b.destruction.toFixed(2), 'altın', b.gold);
    expect(b.result).toBe('won');
  });
});
