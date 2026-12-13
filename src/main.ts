import './styles.css';
import { categoryById } from './content';
import { t } from './i18n';
import { runCleanups } from './util';
import { refreshSidebar, renderShell, setActiveNav } from './views/layout';
import { renderCategory, renderHome, renderQuestionLink, renderSearch } from './views/catalog';
import { renderTrainResult, renderTrainRun, renderTrainSetup } from './views/training';
import { renderStats } from './views/stats';

const { view, search } = renderShell(document.getElementById('app')!);

function notFound(): void {
  view.innerHTML = `<div class="narrow"><h1>404</h1><p>${t('notFound')}</p><a class="btn" href="#/">${t('backHome')}</a></div>`;
}

function route(): void {
  runCleanups();
  const hash = location.hash.replace(/^#\/?/, '');
  const [section, ...rest] = hash.split('/');
  const arg = rest.join('/');
  let activeCat: string | null = null;
  document.body.classList.toggle('focus-mode', section === 'train' && arg === 'run');

  if (section !== 'search' && document.activeElement !== search) search.value = '';

  switch (section) {
    case '':
      setActiveNav('questions');
      renderHome(view);
      break;
    case 'c': {
      const cat = categoryById.get(decodeURIComponent(arg));
      setActiveNav('questions');
      if (cat) {
        activeCat = cat.id;
        renderCategory(view, cat);
      } else notFound();
      break;
    }
    case 'q': {
      setActiveNav('questions');
      if (!renderQuestionLink(view, decodeURIComponent(arg))) notFound();
      break;
    }
    case 'search': {
      const q = decodeURIComponent(arg);
      setActiveNav('questions');
      if (search.value !== q) search.value = q;
      renderSearch(view, q);
      break;
    }
    case 'train':
      setActiveNav('train');
      if (arg === 'run') renderTrainRun(view);
      else if (rest[0] === 'result') renderTrainResult(view, rest[1] ?? '');
      else renderTrainSetup(view);
      break;
    case 'stats':
      setActiveNav('stats');
      renderStats(view);
      break;
    default:
      setActiveNav(null);
      notFound();
  }

  if (section === 'q') {
    const id = decodeURIComponent(arg);
    for (const [cid, c] of categoryById) if (c.own.some((x) => x.id === id)) activeCat = cid;
  }
  refreshSidebar(activeCat);
  if (section !== 'q') window.scrollTo({ top: 0 });
}

let searchTimer = 0;
search.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = window.setTimeout(() => {
    const v = search.value.trim();
    const target = v ? `#/search/${encodeURIComponent(v)}` : '#/';
    // з пошуку в пошук — без нових записів в історії
    if (location.hash.startsWith('#/search/')) location.replace(target);
    else location.hash = target;
  }, 200);
});
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && !(e.target instanceof HTMLInputElement) && !document.body.classList.contains('focus-mode')) {
    e.preventDefault();
    search.focus();
  }
});

window.addEventListener('hashchange', route);
route();
