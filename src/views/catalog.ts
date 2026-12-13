import { allQuestions, categories, categoryById, categoryQuestions, categoryTitle, questionsById } from '../content';
import { LEVELS, type Category, type Level, type Question } from '../content/types';
import { plural, t } from '../i18n';
import { enhance, renderMarkdown } from '../markdown';
import { getLearned, getPrefs, setLearned, setPrefs, type Prefs } from '../store';
import { esc, levelBadge, onLeave, toast } from '../util';
import { refreshSidebar } from './layout';

/** Які питання розгорнуті — пам'ятаємо, поки відкрита вкладка. */
const openIds = new Set<string>();

const qWord = (n: number) => `${n} ${plural(n, ['питання', 'питання', 'питань'])}`;

export function progressBar(done: number, total: number): string {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return `<div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></div>`;
}

/* ---------- Головна ---------- */

export function renderHome(view: HTMLElement): void {
  const learned = getLearned();
  const total = allQuestions.length;
  const done = allQuestions.filter((q) => learned.has(q.id)).length;

  const cards = categories
    .map((c) => {
      const qs = categoryQuestions(c);
      const d = qs.filter((q) => learned.has(q.id)).length;
      const counts = LEVELS.map((l) => qs.filter((q) => q.level === l).length);
      return `
      <a class="cat-card" href="#/c/${esc(c.id)}">
        <div class="cat-card-head">
          <h3>${esc(c.title)}</h3>
          <span class="muted">${qWord(qs.length)}</span>
        </div>
        <div class="lvl-dist">
          ${LEVELS.map((l, i) => `<span class="lvl-dot lvl-${l}" title="${t(`level_${l}`)}">${counts[i]}</span>`).join('')}
        </div>
        ${progressBar(d, qs.length)}
        <div class="muted small">${t('learnedOf', { a: d, b: qs.length })}</div>
      </a>`;
    })
    .join('');

  view.innerHTML = `
    <section class="hero">
      <div>
        <h1>${t('homeTitle')}</h1>
        <p class="lead">${t('homeLead')}</p>
        <div class="hero-progress">
          ${progressBar(done, total)}
          <span class="muted small">${t('learnedOf', { a: done, b: total })}</span>
        </div>
      </div>
      <a class="btn btn-primary btn-lg" href="#/train">${t('homeTrainCta')}</a>
    </section>
    <section class="cat-grid">${cards}</section>`;
}

/* ---------- Список питань (категорія / пошук) ---------- */

function passesFilters(q: Question, p: Prefs, learned: Set<string>): boolean {
  if (!p.levels.includes(q.level)) return false;
  if (p.source !== 'all' && q.source !== p.source) return false;
  if (p.status === 'learned' && !learned.has(q.id)) return false;
  if (p.status === 'notLearned' && learned.has(q.id)) return false;
  return true;
}

function questionItem(q: Question, ctxCategory: string | null): HTMLDetailsElement {
  const learned = getLearned();
  const d = document.createElement('details');
  d.className = 'q';
  d.id = `q-${q.id}`;
  d.dataset.id = q.id;
  if (learned.has(q.id)) d.classList.add('is-learned');

  const foreign = ctxCategory !== null && q.category !== ctxCategory;
  const origin =
    foreign || ctxCategory === null
      ? `<span class="badge badge-ghost">${esc(foreign ? t('fromCategory', { c: categoryTitle(q.category) }) : categoryTitle(q.category))}</span>`
      : '';
  const num = q.num != null ? `<span class="q-num" title="${t('source_course')}">${q.num}</span>` : `<span class="q-num q-num-extra">+</span>`;

  d.innerHTML = `
    <summary>
      ${num}
      <span class="q-title">${esc(q.title)}</span>
      <span class="q-badges">
        ${origin}
        ${levelBadge(q.level)}
        <span class="badge ${q.source === 'course' ? 'badge-course' : 'badge-extra'}">${t(`source_${q.source}`)}</span>
        <span class="q-check" aria-label="${t('learned')}">✓</span>
      </span>
      <span class="q-chevron" aria-hidden="true"></span>
    </summary>
    <div class="q-body"></div>
    <div class="q-footer">
      <label class="check"><input type="checkbox" ${learned.has(q.id) ? 'checked' : ''}> ${t('learned')}</label>
      <span class="q-tags">${q.tags.map((tg) => `<span class="tag">#${esc(tg)}</span>`).join('')}</span>
      <button class="btn btn-ghost btn-sm" data-act="link">🔗 ${t('copyLink')}</button>
    </div>`;

  const body = d.querySelector<HTMLElement>('.q-body')!;
  const fill = () => {
    if (!body.dataset.ready) {
      body.innerHTML = renderMarkdown(q.body, q.id);
      body.dataset.ready = '1';
      void enhance(body);
    }
  };
  d.addEventListener('toggle', () => {
    if (d.open) {
      openIds.add(q.id);
      fill();
    } else openIds.delete(q.id);
  });
  if (openIds.has(q.id)) {
    d.open = true;
    fill();
  }

  d.querySelector<HTMLInputElement>('.q-footer input')!.addEventListener('change', (e) => {
    const v = (e.target as HTMLInputElement).checked;
    setLearned(q.id, v);
    document.querySelectorAll<HTMLElement>(`details.q[data-id="${CSS.escape(q.id)}"]`).forEach((x) => x.classList.toggle('is-learned', v));
    refreshSidebar();
    document.dispatchEvent(new CustomEvent('learned-change'));
  });
  d.querySelector<HTMLButtonElement>('[data-act="link"]')!.addEventListener('click', async () => {
    const url = `${location.origin}${location.pathname}#/q/${q.id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast(t('linkCopied'));
    } catch {
      prompt('URL', url);
    }
  });
  return d;
}

function toolbarHtml(p: Prefs): string {
  const seg = (name: string, value: string, items: Array<[string, string]>) =>
    `<div class="seg" data-name="${name}">${items
      .map(([v, label]) => `<button type="button" class="${v === value ? 'on' : ''}" data-v="${v}">${label}</button>`)
      .join('')}</div>`;
  return `
    <div class="toolbar">
      <div class="filter-group">
        <span class="filter-label">${t('filterLevel')}</span>
        <div class="chips" data-name="levels">
          ${LEVELS.map((l) => `<button type="button" class="chip lvl-${l} ${p.levels.includes(l) ? 'on' : ''}" data-v="${l}">${t(`level_${l}`)}</button>`).join('')}
        </div>
      </div>
      <div class="filter-group">
        <span class="filter-label">${t('filterSource')}</span>
        ${seg('source', p.source, [['all', t('filterAll')], ['course', t('filterCourse')], ['extra', t('filterExtra')]])}
      </div>
      <div class="filter-group">
        <span class="filter-label">${t('filterStatus')}</span>
        ${seg('status', p.status, [['all', t('filterAll')], ['notLearned', t('filterNotLearned')], ['learned', t('filterLearned')]])}
      </div>
      <div class="toolbar-actions">
        <button type="button" class="btn btn-ghost btn-sm" data-act="expand">${t('expandAll')}</button>
        <button type="button" class="btn btn-ghost btn-sm" data-act="collapse">${t('collapseAll')}</button>
      </div>
    </div>
    <div class="shown muted small"></div>`;
}

interface ListGroup {
  title?: string;
  questions: Question[];
}

function renderList(
  view: HTMLElement,
  heading: string,
  groups: ListGroup[],
  ctxCategory: string | null,
  focusId?: string,
): void {
  const all = groups.flatMap((g) => g.questions);
  const learned = getLearned();
  const done = all.filter((q) => learned.has(q.id)).length;

  view.innerHTML = `
    <div class="list-head">
      <h1>${heading}</h1>
      ${ctxCategory ? `<div class="list-progress">${progressBar(done, all.length)}<span class="muted small">${t('learnedOf', { a: done, b: all.length })}</span></div>` : ''}
    </div>
    ${toolbarHtml(getPrefs())}
    <div class="q-list"></div>`;

  const listEl = view.querySelector<HTMLElement>('.q-list')!;
  const shownEl = view.querySelector<HTMLElement>('.shown')!;

  const draw = () => {
    const p = getPrefs();
    const learnedNow = getLearned();
    listEl.innerHTML = '';
    let shown = 0;
    for (const g of groups) {
      const qs = g.questions.filter((q) => passesFilters(q, p, learnedNow) || q.id === focusId);
      if (!qs.length) continue;
      if (g.title) listEl.append(Object.assign(document.createElement('h2'), { className: 'group-title', textContent: g.title }));
      for (const q of qs) listEl.append(questionItem(q, ctxCategory));
      shown += qs.length;
    }
    if (!all.length) listEl.innerHTML = `<p class="empty">${ctxCategory ? t('emptyCategory') : t('searchEmpty')}</p>`;
    else if (!shown) listEl.innerHTML = `<p class="empty">${t('noMatchFilters')}</p>`;
    shownEl.textContent = all.length ? t('shownOf', { a: shown, b: all.length }) : '';
  };
  draw();

  // Фільтри
  view.querySelector('.chips[data-name="levels"]')!.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b) return;
    const l = b.dataset.v as Level;
    const p = getPrefs();
    let levels = p.levels.includes(l) ? p.levels.filter((x) => x !== l) : [...p.levels, l];
    if (!levels.length) levels = [l]; // хоча б один рівень
    setPrefs({ levels });
    view.querySelectorAll<HTMLElement>('.chips[data-name="levels"] .chip').forEach((c) =>
      c.classList.toggle('on', levels.includes(c.dataset.v as Level)),
    );
    draw();
  });
  view.querySelectorAll<HTMLElement>('.seg').forEach((seg) =>
    seg.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (!b) return;
      setPrefs({ [seg.dataset.name!]: b.dataset.v } as Partial<Prefs>);
      seg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      draw();
    }),
  );
  view.querySelector('[data-act="expand"]')!.addEventListener('click', () =>
    listEl.querySelectorAll<HTMLDetailsElement>('details.q').forEach((d) => (d.open = true)),
  );
  view.querySelector('[data-act="collapse"]')!.addEventListener('click', () =>
    listEl.querySelectorAll<HTMLDetailsElement>('details.q').forEach((d) => (d.open = false)),
  );

  // Оновлюємо прогрес у шапці, коли змінюється «вивчено»
  const onLearned = () => {
    const l = getLearned();
    const dn = all.filter((q) => l.has(q.id)).length;
    const lp = view.querySelector('.list-progress');
    if (lp) lp.innerHTML = `${progressBar(dn, all.length)}<span class="muted small">${t('learnedOf', { a: dn, b: all.length })}</span>`;
    if (getPrefs().status !== 'all') draw();
  };
  document.addEventListener('learned-change', onLearned);
  onLeave(() => document.removeEventListener('learned-change', onLearned));

  if (focusId) {
    const target = listEl.querySelector<HTMLDetailsElement>(`#q-${CSS.escape(focusId)}`);
    if (target) {
      target.open = true;
      target.classList.add('flash');
      requestAnimationFrame(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  }
}

export function renderCategory(view: HTMLElement, cat: Category, focusId?: string): void {
  const groups: ListGroup[] = [{ questions: cat.own }];
  if (cat.includeTag) {
    const included = categoryQuestions(cat).filter((q) => q.category !== cat.id);
    if (included.length) groups.push({ title: t('alsoInOther'), questions: included });
  }
  renderList(view, esc(cat.title), groups, cat.id, focusId);
}

export function renderQuestionLink(view: HTMLElement, qid: string): boolean {
  const q = questionsById.get(qid);
  if (!q) return false;
  renderCategory(view, categoryById.get(q.category)!, qid);
  return true;
}

export function searchQuestions(query: string): Question[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return allQuestions.filter((q) => words.every((w) => q.searchText.includes(w)));
}

export function renderSearch(view: HTMLElement, query: string): void {
  const found = searchQuestions(query);
  renderList(view, esc(t('searchResults', { q: query })), [{ questions: found }], null);
}
