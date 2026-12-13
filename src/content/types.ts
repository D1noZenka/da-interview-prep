export type Level = 'low' | 'medium' | 'high';
export type Source = 'course' | 'extra';

export const LEVELS: Level[] = ['low', 'medium', 'high'];

export interface Question {
  /** Стабільний ID, не залежить від мови та порядку: `sql-05`, `metrics-retention`. */
  id: string;
  /** Номер у файлі курсу (якщо питання звідти). */
  num?: number;
  level: Level;
  source: Source;
  tags: string[];
  /** ID «рідної» категорії (файлу, в якому лежить питання). */
  category: string;
  title: string;
  /** Відповідь у Markdown. */
  body: string;
  /** Текст для пошуку (нижній регістр, без розмітки). */
  searchText: string;
}

export interface Category {
  id: string;
  title: string;
  order: number;
  /** Питання з інших категорій з цим тегом теж показуються тут. */
  includeTag?: string;
  /** Власні питання категорії. */
  own: Question[];
}
