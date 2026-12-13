import { t } from './i18n';
import type { Level } from './content/types';

export const esc = (s: string | number) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const levelBadge = (l: Level) => `<span class="badge lvl-${l}">${t(`level_${l}`)}</span>`;

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  html = '',
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.innerHTML = html;
  return e;
}

/** Обробники, які треба зняти при зміні сторінки (таймери, слухачі клавіатури). */
const cleanups: Array<() => void> = [];
export const onLeave = (fn: () => void) => cleanups.push(fn);
export function runCleanups(): void {
  while (cleanups.length) cleanups.pop()!();
}

export function toast(msg: string): void {
  const n = el('div', { class: 'toast', role: 'status' }, esc(msg));
  document.body.append(n);
  setTimeout(() => n.classList.add('show'), 10);
  setTimeout(() => {
    n.classList.remove('show');
    setTimeout(() => n.remove(), 300);
  }, 2200);
}
