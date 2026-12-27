import { Battle, initPhysics, STEP } from './core/battle';
import { View } from './render/view';
import { loadRun, setupRound, type RunState } from './core/run';
import { themeFor } from './themes/themes';
import { Hud } from './ui/hud';
import './ui/styles.css';

async function main(): Promise<void> {
  await initPhysics();
  const saved = loadRun();
  const create = (run: RunState) => new Battle(setupRound(run), run.hp);
  let battle = create(saved);
  const view = new View(document.getElementById('stage')!);
  view.startRound(battle, themeFor(saved.round));
  const hud = new Hud(() => battle, view, saved, (run) => {
    battle.world.free();
    battle = create(run);
    view.startRound(battle, themeFor(run.round));
  });
  hud.intro();
  // geliştirme sırasında tarayıcı konsolundan incelemek için
  if (import.meta.env.DEV) Object.assign(window, { game: () => battle, view });

  let last = performance.now();
  let pending = 0;
  let time = 0;
  const frame = (now: number) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    time += dt;
    if (!hud.paused) {
      pending += dt;
      while (pending >= STEP) {
        battle.step();
        pending -= STEP;
      }
    }
    for (const e of battle.drain()) {
      view.handle(e);
      hud.handle(e);
    }
    view.render(battle, dt, time);
    hud.update(dt);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

void main();
