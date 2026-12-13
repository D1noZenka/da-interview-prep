import { allQuestions, categories, categoryById, categoryQuestions, categoryTitle, questionsById } from '../content';
import { LEVELS, type Level, type Question } from '../content/types';
import { fmtDate, fmtDuration, plural, t } from '../i18n';
import { enhance, renderMarkdown } from '../markdown';
import {
  getActive,
  getPrefs,
  getSessions,
  setActive,
  setPrefs,
  upsertSession,
  type ActiveTraining,
  type Answer,
  type Grade,
  type SessionRecord,
  type TrainMode,
} from '../store';
import { esc, levelBadge, onLeave, shuffle, uid } from '../util';
import { progressBar } from './catalog';

export const POINTS: Record<Level, number> = { low: 1, medium: 3, high: 4 };
const PLANS: Record<Exclude<TrainMode, 'unlimited'>, Record<Level, number>> = {
  default: { low: 2, medium: 2, high: 1 },
  intensive: { low: 4, medium: 4, high: 2 },
};
const GRADE_FACTOR: Record<Grade, number> = { know: 1, partial: 0.5, dontknow: 0, skip: 0 };
const PASS_RATIO = 2 / 3;

const LEVEL_WORDS: Record<Level, [string, string, string]> = {
  low: ['низьке', 'низьких', 'низьких'],
  medium: ['середнє', 'середніх', 'середніх'],
  high: ['складне', 'складних', 'складних'],
};

/* ---------- Пул і відбір питань ---------- */

export function buildPool(cats: string[], courseOnly: boolean): Question[] {
  const list = cats.length
    ? cats.flatMap((id) => {
        const c = categoryById.get(id);
        return c ? categoryQuestions(c) : [];
      })
    : allQuestions;
  const seen = new Set<string>();
  return list.filter((q) => {
    if (seen.has(q.id)) return false;
    seen.add(q.id);
    return !courseOnly || q.source === 'course';
  });
}

function planCounts(mode: TrainMode, pool: Question[]): { counts: Record<Level, number>; missing: Level[] } {
  const counts = { low: 0, medium: 0, high: 0 } as Record<Level, number>;
  const missing: Level[] = [];
  if (mode === 'unlimited') return { counts, missing };
  for (const l of LEVELS) {
    const available = pool.filter((q) => q.level === l).length;
    counts[l] = Math.min(PLANS[mode][l], available);
    if (available < PLANS[mode][l]) missing.push(l);
  }
  return { counts, missing };
}

/** Відбір з перевагою різних категорій (як на воркшопі — «з різних тематик»). */
function pickBalanced(pool: Question[], n: number, usedCats: Map<string, number>): Question[] {
  const rest = shuffle(pool);
  const out: Question[] = [];
  while (out.length < n && rest.length) {
    let best = 0;
    let bestUse = Infinity;
    rest.forEach((q, i) => {
      const u = usedCats.get(q.category) ?? 0;
      if (u < bestUse) {
        bestUse = u;
        best = i;
      }
    });
    const [q] = rest.splice(best, 1);
    usedCats.set(q.category, (usedCats.get(q.category) ?? 0) + 1);
    out.push(q);
  }
  return out;
}

function buildQueue(mode: TrainMode, pool: Question[]): string[] {
  if (mode === 'unlimited') return shuffle(pool).map((q) => q.id);
  const { counts } = planCounts(mode, pool);
  const used = new Map<string, number>();
  // Від простого до складного, як на співбесіді.
  return LEVELS.flatMap((l) => pickBalanced(pool.filter((q) => q.level === l), counts[l], used)).map((q) => q.id);
}

/** Нове коло для «без лімітів»: перемішуємо так, щоб перше питання не повторювало останнє. */
function nextRound(pool: string[], last: string | undefined): string[] {
  const q = shuffle(pool);
  if (q.length > 1 && q[0] === last) [q[0], q[1]] = [q[1], q[0]];
  return q;
}

export function startTraining(opts: { mode: TrainMode; categories: string[]; courseOnly: boolean; timer: boolean }): void {
  const pool = buildPool(opts.categories, opts.courseOnly);
  if (!pool.length) return;
  const state: ActiveTraining = {
    id: uid(),
    ...opts,
    startedAt: Date.now(),
    pool: pool.map((q) => q.id),
    queue: buildQueue(opts.mode, pool),
    index: 0,
    round: 1,
    answers: [],
    revealed: false,
    cardStartedAt: Date.now(),
  };
  setActive(state);
  location.hash = '#/train/run';
}

function toRecord(s: ActiveTraining, completed: boolean): SessionRecord {
  const score = s.answers.reduce((a, x) => a + x.points, 0);
  const max = s.answers.reduce((a, x) => a + x.max, 0);
  const duration = s.answers.reduce((a, x) => a + x.timeSec, 0);
  const last = s.answers.at(-1)?.at ?? Date.now();
  return {
    id: s.id,
    startedAt: s.startedAt,
    endedAt: last,
    durationSec: duration,
    mode: s.mode,
    categories: s.categories,
    courseOnly: s.courseOnly,
    planned: s.mode === 'unlimited' ? null : s.queue.length,
    answers: s.answers,
    score,
    max,
    percent: max ? Math.round((score / max) * 100) : 0,
    passed: completed && s.mode !== 'unlimited' ? score >= max * PASS_RATIO - 1e-9 : null,
    completed,
  };
}

export function catsLabel(cats: string[]): string {
  return cats.length ? cats.map(categoryTitle).join(', ') : t('trainAllCats');
}

const fmtPts = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ','));

/* ---------- Налаштування ---------- */

export function renderTrainSetup(view: HTMLElement): void {
  const prefs = getPrefs();
  let sel = { ...prefs.train, categories: prefs.train.categories.filter((c) => categoryById.has(c)) };
  const active = getActive();

  const resumeHtml = active
    ? `<div class="notice">
        <span>${t('trainResume', {
          info: `${t(`mode_${active.mode}`)} · ${esc(catsLabel(active.categories))} · ${active.answers.length} ${plural(active.answers.length, ['відповідь', 'відповіді', 'відповідей'])}`,
        })}</span>
        <span class="notice-actions">
          <button class="btn btn-primary btn-sm" data-act="resume">${t('trainResumeBtn')}</button>
          <button class="btn btn-ghost btn-sm" data-act="discard">${t('trainDiscardBtn')}</button>
        </span>
      </div>`
    : '';

  const modes: TrainMode[] = ['default', 'intensive', 'unlimited'];
  view.innerHTML = `
    <div class="narrow">
      <h1>${t('trainTitle')}</h1>
      <p class="lead">${t('trainLead')}</p>
      ${resumeHtml}
      <section class="panel">
        <h2 class="panel-title">${t('trainCategories')}</h2>
        <div class="chips" data-name="cats">
          <button type="button" class="chip" data-v="">${t('trainAllCats')}</button>
          ${categories.map((c) => `<button type="button" class="chip" data-v="${esc(c.id)}">${esc(c.title)}</button>`).join('')}
        </div>
      </section>
      <section class="panel">
        <h2 class="panel-title">${t('trainMode')}</h2>
        <div class="mode-grid">
          ${modes
            .map(
              (m) => `<label class="mode-card">
                <input type="radio" name="mode" value="${m}">
                <b>${t(`mode_${m}`)}</b>
                <span class="muted small">${t(`mode_${m}_desc`)}</span>
              </label>`,
            )
            .join('')}
        </div>
        <div class="toggles">
          <label class="check"><input type="checkbox" name="courseOnly"> ${t('trainCourseOnly')}</label>
          <label class="check"><input type="checkbox" name="timer"> ${t('trainTimer')}</label>
        </div>
      </section>
      <section class="panel preview">
        <div class="preview-text"></div>
        <p class="muted small">${t('trainScoring')}</p>
        <button class="btn btn-primary btn-lg" data-act="start">${t('trainStart')}</button>
      </section>
    </div>`;

  const catChips = view.querySelector<HTMLElement>('.chips[data-name="cats"]')!;
  const preview = view.querySelector<HTMLElement>('.preview-text')!;
  const startBtn = view.querySelector<HTMLButtonElement>('[data-act="start"]')!;

  const sync = () => {
    setPrefs({ train: sel });
    catChips.querySelectorAll<HTMLElement>('.chip').forEach((c) => {
      const v = c.dataset.v!;
      c.classList.toggle('on', v === '' ? sel.categories.length === 0 : sel.categories.includes(v));
    });
    view.querySelectorAll<HTMLInputElement>('input[name="mode"]').forEach((r) => (r.checked = r.value === sel.mode));
    view.querySelector<HTMLInputElement>('input[name="courseOnly"]')!.checked = sel.courseOnly;
    view.querySelector<HTMLInputElement>('input[name="timer"]')!.checked = sel.timer;

    const pool = buildPool(sel.categories, sel.courseOnly);
    startBtn.disabled = pool.length === 0;
    if (!pool.length) {
      preview.innerHTML = `<p class="warn">${t('trainPoolEmpty')}</p>`;
      return;
    }
    if (sel.mode === 'unlimited') {
      preview.innerHTML = `<p>${t('trainPreviewUnlimited', { n: `${pool.length} ${plural(pool.length, ['питання', 'питання', 'питань'])}` })}</p>`;
      return;
    }
    const { counts, missing } = planCounts(sel.mode, pool);
    const list = LEVELS.filter((l) => counts[l] > 0)
      .map((l) => `${counts[l]} ${plural(counts[l], LEVEL_WORDS[l])}`)
      .join(', ');
    const max = LEVELS.reduce((a, l) => a + counts[l] * POINTS[l], 0);
    preview.innerHTML =
      `<p><b>${t('trainPreview', { list })}</b> · ${t('trainPreviewMax', { max })}</p>` +
      missing.map((l) => `<p class="warn small">${t('trainLevelMissing', { l: t(`level_${l}`) })}</p>`).join('');
  };
  sync();

  catChips.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('.chip');
    if (!b) return;
    const v = b.dataset.v!;
    if (v === '') sel.categories = [];
    else
      sel.categories = sel.categories.includes(v) ? sel.categories.filter((x) => x !== v) : [...sel.categories, v];
    if (sel.categories.length === categories.length) sel.categories = [];
    sync();
  });
  view.querySelectorAll<HTMLInputElement>('input[name="mode"]').forEach((r) =>
    r.addEventListener('change', () => {
      sel.mode = r.value as TrainMode;
      sync();
    }),
  );
  view.querySelector<HTMLInputElement>('input[name="courseOnly"]')!.addEventListener('change', (e) => {
    sel.courseOnly = (e.target as HTMLInputElement).checked;
    sync();
  });
  view.querySelector<HTMLInputElement>('input[name="timer"]')!.addEventListener('change', (e) => {
    sel.timer = (e.target as HTMLInputElement).checked;
    sync();
  });
  startBtn.addEventListener('click', () => {
    if (active && !confirm(t('cardFinishConfirm'))) return;
    if (active) finishActive(active, false, false);
    startTraining(sel);
  });
  view.querySelector('[data-act="resume"]')?.addEventListener('click', () => {
    const a = getActive();
    if (!a) return;
    a.cardStartedAt = Date.now();
    setActive(a);
    location.hash = '#/train/run';
  });
  view.querySelector('[data-act="discard"]')?.addEventListener('click', () => {
    const a = getActive();
    if (a) finishActive(a, false, false);
    renderTrainSetup(view);
  });
}

/** Закриває активне тренування: зберігає запис (якщо є відповіді) і, за потреби, показує результат. */
function finishActive(s: ActiveTraining, completed: boolean, showResult = true): void {
  setActive(null);
  if (s.answers.length) {
    upsertSession(toRecord(s, completed));
    if (showResult) location.hash = `#/train/result/${s.id}`;
  } else if (showResult) location.hash = '#/train';
}

/* ---------- Картка ---------- */

export function renderTrainRun(view: HTMLElement): void {
  const s = getActive();
  if (!s) {
    location.replace('#/train');
    return;
  }
  const qid = s.queue[s.index];
  const q = questionsById.get(qid);
  if (!q) {
    // питання видалили з контенту — пропускаємо
    s.queue.splice(s.index, 1);
    if (s.mode !== 'unlimited' && s.index >= s.queue.length) return finishActive(s, true);
    setActive(s);
    return renderTrainRun(view);
  }

  const unlimited = s.mode === 'unlimited';
  const total = unlimited ? s.pool.length : s.queue.length;
  const counter = unlimited
    ? t('cardRound', { r: s.round, i: s.index + 1, n: total })
    : t('cardOf', { i: s.index + 1, n: total });
  const score = s.answers.reduce((a, x) => a + x.points, 0);
  const max = s.answers.reduce((a, x) => a + x.max, 0);
  const pts = POINTS[q.level];

  view.innerHTML = `
    <div class="run narrow">
      <div class="run-top">
        <div>
          <div class="run-counter">${counter}</div>
          <div class="muted small">${t(`mode_${s.mode}`)} · ${esc(catsLabel(s.categories))}${s.answers.length ? ` · ${fmtPts(score)} / ${fmtPts(max)}` : ''}</div>
        </div>
        <button class="btn btn-ghost btn-sm" data-act="finish">${t('cardFinish')}</button>
      </div>
      ${progressBar(s.index, total)}
      <article class="card">
        <div class="card-meta">
          <span class="badge badge-ghost">${esc(categoryTitle(q.category))}</span>
          ${levelBadge(q.level)}
          ${q.num != null ? `<span class="badge badge-course">${t('source_course')} · ${t('numShort', { n: q.num })}</span>` : `<span class="badge badge-extra">${t('source_extra')}</span>`}
          ${s.timer ? '<span class="timer" aria-live="off">0:00</span>' : ''}
        </div>
        <h2 class="card-title">${esc(q.title)}</h2>
        <div class="card-actions" data-stage="ask">
          <button class="btn btn-primary" data-act="reveal">${t('cardReveal')}</button>
          <button class="btn btn-ghost" data-act="skip">${t('cardSkip')}</button>
        </div>
        <div class="card-answer q-body" hidden></div>
        <div class="grade" hidden>
          <button class="btn grade-know" data-grade="know"><b>1</b> ${t('gradeKnow')} <small>+${fmtPts(pts)}</small></button>
          <button class="btn grade-partial" data-grade="partial"><b>2</b> ${t('gradePartial')} <small>+${fmtPts(pts / 2)}</small></button>
          <button class="btn grade-dontknow" data-grade="dontknow"><b>3</b> ${t('gradeDontKnow')} <small>+0</small></button>
        </div>
      </article>
      <p class="muted small hotkeys">${t('hotkeys')}</p>
    </div>`;

  const answerEl = view.querySelector<HTMLElement>('.card-answer')!;
  const gradeEl = view.querySelector<HTMLElement>('.grade')!;
  const askEl = view.querySelector<HTMLElement>('.card-actions')!;

  const reveal = () => {
    if (!answerEl.hidden) return;
    answerEl.innerHTML = renderMarkdown(q.body, q.id);
    answerEl.hidden = false;
    gradeEl.hidden = false;
    askEl.hidden = true;
    void enhance(answerEl);
    if (!s.revealed) {
      s.revealed = true;
      setActive(s);
    }
  };
  if (s.revealed) reveal();

  const grade = (g: Grade) => {
    const now = Date.now();
    const a: Answer = {
      qid: q.id,
      level: q.level,
      category: q.category,
      grade: g,
      points: pts * GRADE_FACTOR[g],
      max: pts,
      timeSec: Math.round((now - s.cardStartedAt) / 1000),
      round: s.round,
      at: now,
    };
    s.answers.push(a);
    s.index++;
    s.revealed = false;
    s.cardStartedAt = now;

    if (!unlimited && s.index >= s.queue.length) return finishActive(s, true);
    if (unlimited && s.index >= s.queue.length) {
      s.queue = nextRound(s.pool, qid);
      s.index = 0;
      s.round++;
    }
    setActive(s);
    upsertSession(toRecord(s, false)); // проміжне збереження — нічого не загубиться при закритті вкладки
    renderTrainRun(view);
    window.scrollTo({ top: 0 });
  };

  view.querySelector('[data-act="reveal"]')!.addEventListener('click', reveal);
  view.querySelector('[data-act="skip"]')!.addEventListener('click', () => grade('skip'));
  gradeEl.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-grade]');
    if (b) grade(b.dataset.grade as Grade);
  });
  view.querySelector('[data-act="finish"]')!.addEventListener('click', () => {
    if (!unlimited && !confirm(t('cardFinishConfirm'))) return;
    finishActive(s, unlimited);
  });

  const onKey = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === ' ' && answerEl.hidden) {
      e.preventDefault();
      reveal();
    } else if (!answerEl.hidden && ['1', '2', '3'].includes(e.key)) {
      grade((['know', 'partial', 'dontknow'] as Grade[])[Number(e.key) - 1]);
    } else if (e.key.toLowerCase() === 's' || e.key.toLowerCase() === 'і') {
      grade('skip');
    }
  };
  document.addEventListener('keydown', onKey);
  onLeave(() => document.removeEventListener('keydown', onKey));

  const timerEl = view.querySelector<HTMLElement>('.timer');
  if (timerEl) {
    const tick = () => (timerEl.textContent = fmtDuration((Date.now() - s.cardStartedAt) / 1000));
    tick();
    const iv = setInterval(tick, 1000);
    onLeave(() => clearInterval(iv));
  }
}

/* ---------- Результат ---------- */

const gradeLabel = (g: Grade) =>
  ({ know: t('gradeKnow'), partial: t('gradePartial'), dontknow: t('gradeDontKnow'), skip: t('gradeSkip') })[g];

export function statusBadge(r: SessionRecord): string {
  if (!r.completed) return `<span class="status status-unfinished">${t('resultUnfinished')}</span>`;
  if (r.passed === null) return `<span class="status status-neutral">${r.percent}%</span>`;
  return r.passed
    ? `<span class="status status-ok">${t('resultPassed')}</span>`
    : `<span class="status status-fail">${t('resultFailed')}</span>`;
}

export function renderTrainResult(view: HTMLElement, id: string): void {
  const r = getSessions().find((x) => x.id === id);
  if (!r) {
    location.replace('#/train');
    return;
  }

  const rows = r.answers
    .map((a) => {
      const q = questionsById.get(a.qid);
      return `<li class="res-row">
        <span class="grade-pill g-${a.grade}">${gradeLabel(a.grade)}</span>
        <a href="#/q/${esc(a.qid)}" class="res-title">${esc(q?.title ?? a.qid)}</a>
        <span class="res-meta">${levelBadge(a.level)} <span class="muted small">${fmtPts(a.points)}/${a.max} · ${fmtDuration(a.timeSec)}</span></span>
      </li>`;
    })
    .join('');

  view.innerHTML = `
    <div class="narrow">
      <h1>${t('resultTitle')}</h1>
      <section class="panel result-hero">
        <div class="result-score">
          <div class="big">${fmtPts(r.score)}<span>/${r.max}</span></div>
          <div class="muted">${t('resultPercent', { p: r.percent })}</div>
        </div>
        <div class="result-info">
          ${r.completed && r.passed === null ? '' : statusBadge(r)}
          <div class="muted small">${fmtDate(r.startedAt)} · ${t(`mode_${r.mode}`)} · ${esc(catsLabel(r.categories))}</div>
          <div class="muted small">${t('resultDuration')}: ${fmtDuration(r.durationSec)} · ${t('resultAnswered')}: ${r.answers.length}</div>
        </div>
      </section>
      <ul class="res-list">${rows}</ul>
      <div class="row-actions">
        <button class="btn btn-primary" data-act="again">${t('resultAgain')}</button>
        <a class="btn btn-ghost" href="#/train">${t('resultNew')}</a>
      </div>
    </div>`;

  view.querySelector('[data-act="again"]')!.addEventListener('click', () =>
    startTraining({ mode: r.mode, categories: r.categories, courseOnly: r.courseOnly, timer: getPrefs().train.timer }),
  );
}
