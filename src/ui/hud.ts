/** Yan paneller, barut göstergesi, sürükle-bırak ve oyuncu girdileri. */
import type { Battle } from '../core/battle';
import type { BattleEvent } from '../core/events';
import { advance, newRun, offerUpgrades, rollTrait, saveRun, type RunState } from '../core/run';
import { TRAITS, type Trait } from '../enemies/traits';
import type { View } from '../render/view';
import { BLOCK_STATS } from '../structures/castle';
import { themeFor } from '../themes/themes';
import { UPGRADES } from '../upgrades/runUpgrades';
import { AMMO, type AmmoId } from '../weapons/ammo';
import type { ChargeQuality } from '../weapons/powder';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const CHARGE_TEXT: Record<ChargeQuality, string> = {
  weak: 'Barut az: gülle kısa düştü!', good: '', perfect: 'Mükemmel dolum!', over: 'Aşırı barut! Top yıprandı', explode: '',
};

export class Hud {
  private toastTimer = 0;

  private waiting = true;

  constructor(private readonly battle: () => Battle, private readonly view: View, private run: RunState, private readonly begin: (run: RunState) => void) {
    this.buildAmmo();
    this.bindControls();
  }

  /** Tur başında paneller ve barut çizgileri güncellenir. */
  private refreshRound(): void {
    const p = this.battle().balance.powder;
    const gauge = (sel: string) => document.querySelector<HTMLElement>(sel)!;
    gauge('#gauge .line').style.bottom = `${p.line * 100}%`;
    gauge('#gauge .over').style.cssText = `bottom:${p.line * 100}%;top:0`;
    gauge('#gauge .perfect').style.cssText = `bottom:${(p.line - p.perfectWindow) * 100}%;height:${p.perfectWindow * 100}%`;
    $('round').textContent = `Tur ${this.run.round} · ${themeFor(this.run.round).name}`;
    const chips = <T extends { id: string; icon: string; name: string; text: string }>(all: T[], ids: string[], empty: string) =>
      [...new Set(ids)].map((id) => {
        const x = all.find((a) => a.id === id)!;
        const n = ids.filter((i) => i === id).length;
        return `<li title="${x.text}">${x.icon} ${x.name}${n > 1 ? ` ×${n}` : ''}</li>`;
      }).join('') || `<li class="none">${empty}</li>`;
    $('upgrades').innerHTML = chips(UPGRADES, this.run.upgrades, 'Henüz yok');
    $('traits').innerHTML = chips(TRAITS, this.run.traits, 'Henüz yok');
  }

  get paused(): boolean { return this.waiting; }

  private showCard(title: string, html: string, button: string | null, onClick?: () => void): void {
    this.waiting = true;
    this.battle().stopFilling();
    $('title').textContent = title;
    $('text').innerHTML = html;
    const start = $<HTMLButtonElement>('start');
    start.hidden = button === null;
    start.textContent = button ?? '';
    start.onclick = onClick ?? null;
    $('overlay').hidden = false;
  }

  private play(): void {
    this.waiting = false;
    $('overlay').hidden = true;
  }

  /** Açılış: nasıl oynanır ya da kayıtlı koşuya devam. */
  intro(): void {
    this.refreshRound();
    const help = `<ul>
      <li>Kalede bir yere <b>dokun</b>: hedefin orası olur.</li>
      <li>Barutu <b>basılı tutarak</b> doldur, çizgiye yaklaşınca bırak. Tam dolarsa <b>patlar</b>.</li>
      <li><b>ATEŞ</b> et. Özel mermiyi soldan sürükleyip hazneye bırak.</li>
      <li>Düşman topu parlarken vurursan atışını kesersin.</li>
      <li>Kalenin yarısına yakınını yıkınca turu kazanır, bir geliştirme seçersin.</li></ul>`;
    if (this.run.round === 1) return this.showCard('Kuşatma başlıyor', help, 'Kuşatmaya başla', () => this.play());
    this.showCard(`Tur ${this.run.round}`, `<p>Kayıtlı kuşatman duruyor.</p>${help}`, 'Devam et', () => this.play());
    const fresh = document.createElement('button');
    fresh.textContent = 'Baştan başla';
    fresh.className = 'secondary';
    fresh.onclick = () => { this.startRound(newRun()); this.intro(); };
    $('text').append(fresh);
  }

  private startRound(run: RunState): void {
    this.run = run;
    saveRun(run);
    this.begin(run);
    this.refreshRound();
    $('float').innerHTML = '';
  }

  private victory(): void {
    const b = this.battle();
    const hp = b.playerHp, gold = b.gold;
    const trait: Trait | undefined = rollTrait(this.run);
    this.showCard('Kale düştü!', `<p>+${gold} altın. Bir geliştirme seç, koşu boyunca seninle kalır:</p><div id="choices"></div>`, null);
    for (const u of offerUpgrades(this.run)) {
      const card = document.createElement('button');
      card.className = 'choice';
      card.innerHTML = `<span>${u.icon}</span><b>${u.name}</b><small>${u.text}</small>`;
      card.onclick = () => {
        this.startRound(advance(this.run, hp, gold, u.id, trait?.id));
        const news = trait ? `<p class="trait">${trait.icon} <b>${trait.name}</b><br>${trait.text}</p>` : '<p>Taşları biraz daha sağlam.</p>';
        this.showCard(`Tur ${this.run.round} · ${themeFor(this.run.round).name}`, `<p>Düşman yeni bir şey hazırladı:</p>${news}`, 'Saldır!', () => this.play());
      };
      $('choices').append(card);
    }
  }

  private defeat(): void {
    const b = this.battle();
    const round = this.run.round, gold = this.run.gold + b.gold;
    saveRun(newRun());
    this.showCard('Kuşatma başarısız', `<p>Ulaşılan tur: <b>${round}</b></p><p>Toplam altın: <b>${gold}</b></p>`, 'Yeni kuşatma', () => {
      this.startRound(newRun());
      this.play();
    });
  }

  private buildAmmo(): void {
    for (const a of Object.values(AMMO)) {
      const el = document.createElement('div');
      el.className = 'ammo';
      el.dataset.id = a.id;
      el.innerHTML = `<span>${a.icon}</span><div><b>${a.name}</b><small>${a.description}</small></div><em></em>`;
      el.addEventListener('pointerdown', (e) => this.drag(e, a.id));
      $('ammo').append(el);
    }
  }

  /** Fare ve dokunmatik ekranda çalışan sürükle-bırak. */
  private drag(start: PointerEvent, id: AmmoId): void {
    if (this.battle().stock[id] <= 0) return;
    start.preventDefault();
    const ghost = document.createElement('div');
    ghost.className = 'ghost';
    ghost.textContent = AMMO[id].icon;
    document.body.append(ghost);
    const chamber = $('chamber');
    const over = (e: PointerEvent) => {
      const r = chamber.getBoundingClientRect();
      const m = 24;
      return e.clientX > r.left - m && e.clientX < r.right + m && e.clientY > r.top - m && e.clientY < r.bottom + m;
    };
    const move = (e: PointerEvent) => {
      ghost.style.left = `${e.clientX}px`;
      ghost.style.top = `${e.clientY}px`;
      chamber.classList.toggle('drop', over(e));
    };
    const end = (e: PointerEvent) => {
      if (e.type === 'pointerup' && over(e)) this.battle().selectAmmo(id);
      ghost.remove();
      chamber.classList.remove('drop');
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', end);
      removeEventListener('pointercancel', end);
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', end);
    addEventListener('pointercancel', end);
    move(start);
  }

  private bindControls(): void {
    const load = $('load');
    const stop = () => this.battle().stopFilling();
    load.addEventListener('pointerdown', (e) => { load.setPointerCapture(e.pointerId); this.battle().startFilling(); });
    load.addEventListener('pointerup', stop);
    load.addEventListener('pointercancel', stop);
    load.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('blur', stop);
    $('fire').onclick = () => this.fire();
    addEventListener('keydown', (e) => {
      if (this.paused) return;
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) this.battle().startFilling(); }
      if ((e.code === 'KeyF' || e.code === 'Enter') && !e.repeat) this.fire();
    });
    addEventListener('keyup', (e) => { if (e.code === 'Space') { e.preventDefault(); stop(); } });
    this.view.renderer.domElement.addEventListener('pointerdown', (e) => {
      const target = this.view.pick(e.clientX, e.clientY, this.battle());
      if (target) this.battle().setTarget(target);
    });
    $('chamber').onclick = () => this.battle().selectAmmo('iron');
  }

  private fire(): void {
    const b = this.battle();
    if (b.state === 'loaded' && !b.targetPoint()) this.toast('Önce bir hedef seç');
    else b.fire();
  }

  toast(text: string): void {
    $('toast').textContent = text;
    this.toastTimer = 1.8;
  }

  handle(e: BattleEvent): void {
    if (e.type === 'fired' && CHARGE_TEXT[e.charge]) this.toast(CHARGE_TEXT[e.charge]);
    if (e.type === 'cannonExploded') this.toast('HAZNE PATLADI!');
    if (e.type === 'interrupted') this.toast('Düşman atışı kesildi!');
    if (e.type === 'message') this.toast(e.text);
    if (e.type === 'gold') {
      const s = document.createElement('span');
      const at = this.view.project(e.at);
      s.textContent = `+${e.amount}`;
      s.style.left = `${at.x}px`;
      s.style.top = `${at.y}px`;
      $('float').append(s);
      setTimeout(() => s.remove(), 1000);
    }
    if (e.type === 'ended') {
      this.waiting = true;
      if (e.won) this.victory();
      else this.defeat();
    }
  }

  update(dt: number): void {
    const b = this.battle();
    const set = (id: string, text: string) => { const el = $(id); if (el.textContent !== text) el.textContent = text; };
    const bar = (id: string, ratio: number) => { $(id).style.width = `${Math.max(0, Math.min(1, ratio)) * 100}%`; };
    this.toastTimer -= dt;
    if (this.toastTimer <= 0) set('toast', '');

    set('hp-text', `${b.playerHp}`);
    bar('hp', b.playerHp / b.balance.player.maxHp);
    set('dur-text', `${b.durability}`);
    bar('dur', b.durability / b.balance.cannon.maxDurability);
    set('gold', `${this.run.gold + (b.result === 'won' ? 0 : b.gold)}`);
    set('ruin-text', `%${Math.round(b.destruction * 100)} / %${b.balance.victoryRatio * 100}`);
    bar('ruin', b.destruction / b.balance.victoryRatio);
    const alive = b.cannons.filter((c) => c.hp > 0);
    set('ec-text', alive.length ? `${alive.length} adet` : 'yıkıldı');
    bar('ec', b.cannons.reduce((sum, c) => sum + c.hp, 0) / (b.cannons.length * b.balance.enemy.cannonHp));
    set('warning', b.warningIn === null ? '' : `⚠ Ateş edecek: ${Math.ceil(b.warningIn)} sn`);
    const towers = b.activeArcherTowers().length;
    set('archers', towers ? `🏹 Okçu kulesi: ${towers}` : 'Okçular susturuldu');

    const t = b.target;
    const block = t?.type === 'block' ? b.blocks.get(t.id) : undefined;
    set('target', t?.type === 'enemyCannon' && b.cannons[t.index]?.hp > 0 ? `Düşman topu · ${Math.ceil(b.cannons[t.index].hp)} dayanıklılık`
      : block ? `${BLOCK_STATS[block.spec.kind].name} · ${Math.ceil(block.hp)} dayanıklılık` : 'Kalede bir yere dokun.');

    for (const el of $('ammo').children as HTMLCollectionOf<HTMLElement>) {
      const id = el.dataset.id as AmmoId;
      el.classList.toggle('selected', b.ammo === id);
      el.classList.toggle('empty', b.stock[id] <= 0);
      const count = el.querySelector('em')!;
      const text = b.stock[id] === Infinity ? '∞' : `${b.stock[id]}`;
      if (count.textContent !== text) count.textContent = text;
    }

    $('fill').style.height = `${b.powder * 100}%`;
    set('chamber-ammo', AMMO[b.ammo].icon);
    set('chamber-state', b.state === 'loaded' ? 'Hazır!' : b.state === 'filling' ? 'Doluyor…'
      : b.state === 'broken' ? `Tamir ${Math.ceil(b.cooldownLeft)} sn` : b.state === 'cooling' ? 'Soğuyor…' : 'Barut yok');
    $<HTMLButtonElement>('load').disabled = b.state !== 'empty' && b.state !== 'filling';
    $<HTMLButtonElement>('fire').disabled = b.state !== 'loaded';
  }
}
