import MarkdownIt from 'markdown-it';
import katexModule from '@vscode/markdown-it-katex';
import hljs from 'highlight.js/lib/core';
import sql from 'highlight.js/lib/languages/sql';
import python from 'highlight.js/lib/languages/python';
import excel from 'highlight.js/lib/languages/excel';
import json from 'highlight.js/lib/languages/json';
import plaintext from 'highlight.js/lib/languages/plaintext';
import 'katex/dist/katex.min.css';

hljs.registerLanguage('sql', sql);
hljs.registerLanguage('python', python);
hljs.registerLanguage('excel', excel);
hljs.registerLanguage('json', json);
hljs.registerLanguage('plaintext', plaintext);
// Формули Sheets і DAX — підсвічуємо як Excel-формули (найближче, що є в highlight.js).
hljs.registerAliases(['sheets', 'formula', 'dax', 'm'], { languageName: 'excel' });
hljs.registerAliases(['py'], { languageName: 'python' });
hljs.registerAliases(['output', 'text'], { languageName: 'plaintext' });

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const md = new MarkdownIt({
  html: true, // дозволяє вбудовані SVG/<figure> у відповідях (контент наш, довірений)
  linkify: true,
  typographer: false,
  highlight(code, lang) {
    const language = lang && hljs.getLanguage(lang) ? lang : 'plaintext';
    return hljs.highlight(code, { language, ignoreIllegals: true }).value;
  },
});

const katexPlugin = ((katexModule as unknown as { default?: unknown }).default ??
  katexModule) as (m: typeof md, o?: object) => void;
md.use(katexPlugin, { throwOnError: false });

// ```mermaid → <pre class="mermaid">, далі рендериться лінивим імпортом mermaid.
// ```output → блок «Результат виконання».
const defaultFence = md.renderer.rules.fence!;
md.renderer.rules.fence = (tokens, idx, options, env, self) => {
  const token = tokens[idx];
  const lang = token.info.trim().split(/\s+/)[0];
  if (lang === 'mermaid') {
    return `<pre class="mermaid">${escapeHtml(token.content)}</pre>`;
  }
  const html = defaultFence(tokens, idx, options, env, self);
  if (lang === 'output') return `<div class="code-output"><div class="code-output-label">Результат</div>${html}</div>`;
  if (lang) return `<div class="code-block" data-lang="${escapeHtml(lang)}">${html}</div>`;
  return html;
};

// Посилання назовні — у новій вкладці.
const defaultLinkOpen =
  md.renderer.rules.link_open ?? ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));
md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  const href = String(tokens[idx].attrGet('href') ?? '');
  if (/^https?:/.test(href)) {
    tokens[idx].attrSet('target', '_blank');
    tokens[idx].attrSet('rel', 'noopener');
  }
  return defaultLinkOpen(tokens, idx, options, env, self);
};

const cache = new Map<string, string>();

export function renderMarkdown(src: string, key?: string): string {
  if (key && cache.has(key)) return cache.get(key)!;
  const html = md.render(src);
  if (key) cache.set(key, html);
  return html;
}

export function renderInline(src: string): string {
  return md.renderInline(src);
}

let mermaidPromise: Promise<typeof import('mermaid').default> | null = null;

/** Рендерить діаграми Mermaid усередині елемента (бібліотека вантажиться лише за потреби). */
export async function enhance(root: HTMLElement): Promise<void> {
  const nodes = root.querySelectorAll<HTMLElement>('pre.mermaid:not([data-processed])');
  if (!nodes.length) return;
  if (!mermaidPromise) {
    mermaidPromise = import('mermaid').then((m) => {
      const dark = document.documentElement.dataset.theme === 'dark';
      m.default.initialize({ startOnLoad: false, theme: dark ? 'dark' : 'neutral', fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif' });
      return m.default;
    });
  }
  const mermaid = await mermaidPromise;
  await mermaid.run({ nodes: [...nodes] });
}
