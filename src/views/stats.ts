import { allQuestions, categoryTitle, questionsById } from '../content';
import { fmtDate, fmtDuration, t } from '../i18n';
import { clearAll, exportData, getLearned, getSessions, importData, type SessionRecord } from '../store';
import { esc, levelBadge, toast } from '../util';
import { catsLabel, statusBadge } from './training';
import { refreshSidebar } from './layout';

function chartSvg(sessions: SessionRecord[]): string {
  const data = sessions.filter((s) => s.max > 0).slice(-30);
  if (!data.length) return `<p class="muted">${t('statsChartEmpty')}</p>`;
  const W = 640, H = 200, pl = 34, pr = 12, pt = 12, pb = 24;
  const iw = W - pl - pr, ih = H - pt - pb;
  const x = (i: number) => pl + (data.length === 1 ? iw / 2 : (i / (data.length - 1)) * iw);
  const y = (p: number) => pt + ih - (p / 100) * ih;
  const pts = data.map((s, i) => `${x(i).toFixed(1)},${y(s.percent).toFixed(1)}`).join(' ');
  const grid = [0, 25, 50, 75, 100]
    .map((p) => `<line x1="${pl}" x2="${W - pr}" y1="${y(p)}" y2="${y(p)}" class="grid"/><text x="${pl - 6}" y="${y(p) + 4}" class="axis" text-anchor="end">${p}</text>`)
    .join('');
  const pass = y((2 / 3) * 100);
  const dots = data
    .map(
      (s, i) =>
        `<circle cx="${x(i)}" cy="${y(s.percent)}" r="4" class="dot ${s.passed === true ? 'ok' : s.passed === false ? 'fail' : ''}"><title>${fmtDate(s.startedAt)} — ${s.percent}%</title></circle>`,
    )
    .join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="${t('statsChart')}">
    ${grid}
    <line x1="${pl}" x2="${W - pr}" y1="${pass}" y2="${pass}" class="pass"/>
    <polyline points="${pts}" class="line"/>
    ${dots}
  </svg>`;
}

export function renderStats(view: HTMLElement): void {
  const sessions = getSessions();
  const learned = getLearned();
  const answers = sessions.flatMap((s) => s.answers);
  const scored = sessions.filter((s) => s.max > 0);
  const avg = scored.length ? Math.round(scored.reduce((a, s) => a + s.percent, 0) / scored.length) : 0;
  const learnedCount = allQuestions.filter((q) => learned.has(q.id)).length;

  // Слабкі питання: «Не знаю»/«Пропущено» = 1, «Частково» = 0.5
  const agg = new Map<string, { n: number; weak: number }>();
  for (const a of answers) {
    const e = agg.get(a.qid) ?? { n: 0, weak: 0 };
    e.n++;
    e.weak += a.grade === 'partial' ? 0.5 : a.grade === 'know' ? 0 : 1;
    agg.set(a.qid, e);
  }
  const weak = [...agg.entries()]
    .filter(([id, e]) => e.weak > 0 && questionsById.has(id))
    .sort((a, b) => b[1].weak / b[1].n - a[1].weak / a[1].n || b[1].weak - a[1].weak)
    .slice(0, 10);

  const history = [...sessions]
    .reverse()
    .map(
      (s) => `<tr>
        <td><a href="#/train/result/${esc(s.id)}">${fmtDate(s.startedAt)}</a></td>
        <td>${t(`mode_${s.mode}`)}</td>
        <td>${esc(catsLabel(s.categories))}</td>
        <td>${fmtDuration(s.durationSec)}</td>
        <td>${s.score.toString().replace('.', ',')} / ${s.max}</td>
        <td>${statusBadge(s)}</td>
      </tr>`,
    )
    .join('');

  view.innerHTML = `
    <h1>${t('statsTitle')}</h1>
    <section class="kpis">
      <div class="kpi"><span>${t('statsSessions')}</span><b>${sessions.length}</b></div>
      <div class="kpi"><span>${t('statsAnswers')}</span><b>${answers.length}</b></div>
      <div class="kpi"><span>${t('statsAvg')}</span><b>${avg}%</b></div>
      <div class="kpi"><span>${t('statsLearned')}</span><b>${learnedCount}<small>/${allQuestions.length}</small></b></div>
    </section>
    <section class="panel">
      <h2 class="panel-title">${t('statsChart')}</h2>
      ${chartSvg(sessions)}
    </section>
    <div class="two-col">
      <section class="panel">
        <h2 class="panel-title">${t('statsWeak')}</h2>
        <p class="muted small">${t('statsWeakLead')}</p>
        ${
          weak.length
            ? `<ul class="weak-list">${weak
                .map(([id, e]) => {
                  const q = questionsById.get(id)!;
                  return `<li><a href="#/q/${esc(id)}">${esc(q.title)}</a>
                    <span class="muted small">${esc(categoryTitle(q.category))} · ${levelBadge(q.level)} · ${t('statsAttempts', { n: e.n })}</span></li>`;
                })
                .join('')}</ul>`
            : `<p class="muted">${t('statsWeakEmpty')}</p>`
        }
      </section>
      <section class="panel">
        <h2 class="panel-title">${t('statsData')}</h2>
        <p class="muted small">${t('statsDataLead')}</p>
        <div class="row-actions">
          <button class="btn" data-act="export">${t('statsExport')}</button>
          <label class="btn">${t('statsImport')}<input type="file" accept="application/json,.json" hidden></label>
          <button class="btn btn-danger" data-act="clear">${t('statsClear')}</button>
        </div>
      </section>
    </div>
    ${
      sessions.length
        ? `<section class="panel">
        <h2 class="panel-title">${t('statsHistory')}</h2>
        <div class="table-wrap"><table class="table">
          <thead><tr><th>${t('colDate')}</th><th>${t('colMode')}</th><th>${t('colCats')}</th><th>${t('colDuration')}</th><th>${t('colScore')}</th><th>${t('colStatus')}</th></tr></thead>
          <tbody>${history}</tbody>
        </table></div>
      </section>`
        : ''
    }`;

  view.querySelector('[data-act="export"]')!.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(exportData(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `da-prep-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  view.querySelector<HTMLInputElement>('input[type="file"]')!.addEventListener('change', async (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      const res = importData(JSON.parse(await file.text()));
      toast(t('statsImported', { s: res.sessions, l: res.learned }));
      refreshSidebar();
      renderStats(view);
    } catch {
      toast(t('statsImportError'));
    }
  });
  view.querySelector('[data-act="clear"]')!.addEventListener('click', () => {
    if (!confirm(t('statsClearConfirm'))) return;
    clearAll();
    refreshSidebar();
    renderStats(view);
  });
}
