import { categories, categoryQuestions } from '../content';
import { t } from '../i18n';
import { getLearned, setPrefs } from '../store';
import { esc } from '../util';
import { rerenderDiagrams } from '../markdown';

export function renderShell(root: HTMLElement): { view: HTMLElement; search: HTMLInputElement } {
  root.innerHTML = `
    <header class="topbar">
      <a class="brand" href="#/">
        <span class="brand-logo" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="brand-text"><b>${t('appTitle')}</b><small>${t('appSubtitle')}</small></span>
      </a>
      <nav class="mainnav">
        <a href="#/" data-nav="questions">${t('navQuestions')}</a>
        <a href="#/train" data-nav="train">${t('navTraining')}</a>
        <a href="#/stats" data-nav="stats">${t('navStats')}</a>
      </nav>
      <label class="search">
        <span aria-hidden="true">⌕</span>
        <input type="search" placeholder="${t('searchPlaceholder')}" aria-label="${t('searchPlaceholder')}">
      </label>
      <button class="icon-btn" data-act="theme" title="${t('themeToggle')}" aria-label="${t('themeToggle')}">◐</button>
    </header>
    <div class="shell">
      <aside class="sidebar"></aside>
      <main id="view" tabindex="-1"></main>
    </div>`;

  root.querySelector('[data-act="theme"]')!.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    setPrefs({ theme: next });
    void rerenderDiagrams();
  });

  refreshSidebar();
  return {
    view: root.querySelector<HTMLElement>('#view')!,
    search: root.querySelector<HTMLInputElement>('.search input')!,
  };
}

export function refreshSidebar(activeCat?: string | null): void {
  const side = document.querySelector<HTMLElement>('.sidebar');
  if (!side) return;
  if (activeCat === undefined) activeCat = side.dataset.active ?? null;
  side.dataset.active = activeCat ?? '';
  const learned = getLearned();
  side.innerHTML = `<nav class="catnav">${categories
    .map((c) => {
      const qs = categoryQuestions(c);
      const done = qs.filter((q) => learned.has(q.id)).length;
      const pct = qs.length ? (done / qs.length) * 100 : 0;
      return `<a href="#/c/${esc(c.id)}" class="${c.id === activeCat ? 'active' : ''}">
        <span class="catnav-title">${esc(c.title)}</span>
        <span class="catnav-count">${done}/${qs.length}</span>
        <span class="catnav-bar"><span style="width:${pct}%"></span></span>
      </a>`;
    })
    .join('')}</nav>`;
}

export function setActiveNav(section: 'questions' | 'train' | 'stats' | null): void {
  document.querySelectorAll<HTMLElement>('.mainnav a').forEach((a) => a.classList.toggle('active', a.dataset.nav === section));
}
