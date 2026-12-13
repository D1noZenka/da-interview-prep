import type { Category, Level, Question, Source } from './types';

/**
 * Формат файлу категорії (content/<lang>/<category>.md):
 *
 *   ---
 *   category: sql
 *   title: SQL
 *   order: 2
 *   ---
 *
 *   ---
 *   id: sql-05
 *   num: 5
 *   level: medium
 *   source: course
 *   tags: [sql]
 *   ---
 *   ## Текст питання
 *   Відповідь у Markdown...
 *
 * Блок метаданих — це рядок `---`, далі лише рядки `ключ: значення`, і знову `---`.
 * Тому звичайний `---` (горизонтальна лінія) у відповіді не ламає парсер,
 * але краще використовувати `***`.
 */

type Meta = Record<string, string | number | string[]>;

const META_BLOCK = /(?:^|\n)---[ \t]*\r?\n((?:[A-Za-z_][\w-]*[ \t]*:.*\r?\n)+)---[ \t]*(?:\r?\n|$)/g;

function parseValue(raw: string): string | number | string[] {
  const v = raw.trim();
  if (v.startsWith('[') && v.endsWith(']')) {
    return v
      .slice(1, -1)
      .split(',')
      .map((s) => unquote(s.trim()))
      .filter(Boolean);
  }
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  return unquote(v);
}

function unquote(s: string): string {
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1);
  }
  return s;
}

function parseMeta(block: string): Meta {
  const meta: Meta = {};
  for (const line of block.split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z_][\w-]*)\s*:(.*)$/);
    if (m) meta[m[1]] = parseValue(m[2]);
  }
  return meta;
}

export function toSearchText(title: string, body: string): string {
  return (title + '\n' + body)
    .replace(/```[\w-]*\n?/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#>*_`|$\\[\]()-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

const LEVEL_SET = new Set<Level>(['low', 'medium', 'high']);

export function parseCategoryFile(text: string, fileName: string): Category {
  const matches = [...text.matchAll(META_BLOCK)];
  if (!matches.length) throw new Error(`${fileName}: не знайдено метаданих категорії`);

  const head = parseMeta(matches[0][1]);
  const catId = String(head.category ?? fileName);
  const category: Category = {
    id: catId,
    title: String(head.title ?? catId),
    order: Number(head.order ?? 99),
    includeTag: head.includeTag ? String(head.includeTag) : undefined,
    own: [],
  };

  for (let i = 1; i < matches.length; i++) {
    const m = matches[i];
    const meta = parseMeta(m[1]);
    const start = m.index! + m[0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index! : text.length;
    const chunk = text.slice(start, end).trim();

    const titleMatch = chunk.match(/^##[ \t]+(.+)$/m);
    if (!titleMatch) {
      console.warn(`${fileName}: у питання ${meta.id} немає заголовка "## ..."`);
      continue;
    }
    const title = titleMatch[1].trim();
    const body = chunk.slice(titleMatch.index! + titleMatch[0].length).trim();

    const level = String(meta.level) as Level;
    if (!LEVEL_SET.has(level)) console.warn(`${fileName}: невідомий level у ${meta.id}`);
    const id = String(meta.id ?? `${catId}-${i}`);
    const tags = Array.isArray(meta.tags) ? meta.tags : meta.tags ? [String(meta.tags)] : [];

    const q: Question = {
      id,
      num: typeof meta.num === 'number' ? meta.num : undefined,
      level: LEVEL_SET.has(level) ? level : 'medium',
      source: (meta.source === 'course' ? 'course' : 'extra') as Source,
      tags,
      category: catId,
      title,
      body,
      searchText: toSearchText(title, body),
    };
    category.own.push(q);
  }
  // Питання з курсу — за номером із файлу, додаткові — після них у порядку файлу.
  category.own.sort((a, b) => (a.num ?? Infinity) - (b.num ?? Infinity));
  return category;
}
