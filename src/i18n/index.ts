import { uk, type Dict } from './uk';

// Поки одна мова. Пізніше: визначати мову з налаштувань і підвантажувати словник та content/<lang>.
export const LANG = 'uk';

const dicts: Record<string, Dict> = { uk };
const dict = dicts[LANG];

export type TKey = keyof Dict;

export function t(key: TKey, vars?: Record<string, string | number>): string {
  let s: string = dict[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

/** Українські форми множини: [1 питання, 2 питання, 5 питань]. */
export function plural(n: number, forms: [string, string, string]): string {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return forms[2];
  if (b === 1) return forms[0];
  if (b >= 2 && b <= 4) return forms[1];
  return forms[2];
}

export const fmtDate = (ts: number) =>
  new Date(ts).toLocaleString(LANG === 'uk' ? 'uk-UA' : LANG, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export function fmtDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  const pad = (x: number) => String(x).padStart(2, '0');
  return h ? `${h}:${pad(m % 60)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
}
