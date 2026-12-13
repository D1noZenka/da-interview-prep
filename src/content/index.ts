import { parseCategoryFile } from './parse';
import type { Category, Question } from './types';
import { LANG } from '../i18n';

// Усі .md вшиваються в збірку як рядки. Парсинг відбувається один раз при старті.
const files = import.meta.glob('/content/*/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

function load(lang: string): Category[] {
  const cats: Category[] = [];
  for (const [path, text] of Object.entries(files)) {
    const m = path.match(/^\/content\/([^/]+)\/([^/]+)\.md$/);
    if (!m || m[1] !== lang || m[2].startsWith('_')) continue;
    try {
      cats.push(parseCategoryFile(text, m[2]));
    } catch (e) {
      console.error(e);
    }
  }
  return cats.sort((a, b) => a.order - b.order);
}

export const categories: Category[] = load(LANG);

export const questionsById = new Map<string, Question>();
for (const c of categories) {
  for (const q of c.own) {
    if (questionsById.has(q.id)) console.warn(`Дубль ID питання: ${q.id}`);
    questionsById.set(q.id, q);
  }
}

export const allQuestions: Question[] = [...questionsById.values()];

export const categoryById = new Map(categories.map((c) => [c.id, c]));

/** Усі питання, які показуються в категорії: власні + з інших категорій за тегом. */
export function categoryQuestions(cat: Category): Question[] {
  if (!cat.includeTag) return cat.own;
  const extra = allQuestions.filter(
    (q) => q.category !== cat.id && q.tags.includes(cat.includeTag!),
  );
  return [...cat.own, ...extra];
}

export function categoryTitle(id: string): string {
  return categoryById.get(id)?.title ?? id;
}
