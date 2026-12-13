# DA: Technical Interview Prep

A single-page app with questions for a Data Analyst technical interview: an accordion catalog grouped by category, search, filters, "learned" marks, a training mode and statistics.

Question content is in Ukrainian; the project is set up so other languages can be added later.

Stack: Vite + TypeScript (no framework), markdown-it, KaTeX, highlight.js, Mermaid (loaded only when a diagram is on the page).

## Getting started

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build into dist/
npm run preview  # serve the production build locally
```

## Project structure

```
content/uk/*.md      — questions: one file per category
public/images/       — images used in answers (link as images/name.svg)
src/i18n/uk.ts       — UI strings
src/content/         — Markdown parser and content loading
src/views/           — pages: catalog, training, statistics
```

## Category file format

```markdown
---
category: sql          # category ID
title: SQL             # name shown in the UI
order: 2               # position in the menu
includeTag: metrics    # (optional) also show questions from other categories that have this tag
---

---
id: sql-05             # stable ID — do not change once published (progress is stored by it)
num: 5                 # number in the course file (omit for extra questions)
level: medium          # low | medium | high
source: course         # course | extra
tags: [sql]
---
## Question text (verbatim, as in the course file)

> **Коротко:** a 30–60 second answer.

### Детальніше
...
```

Rules:

- A metadata block contains only `key: value` lines between two `---` lines. Use `***` for a horizontal rule inside an answer.
- Math: `$...$` inline, `$$...$$` as a block. Avoid a bare dollar sign in prose (write USD instead).
- Code: ` ```sql `, ` ```python `, ` ```sheets `, ` ```dax `. Program output: ` ```output `.
- Diagrams: ` ```mermaid `.
- Images: `<figure><img src="images/file.svg" alt="..."><figcaption>...</figcaption></figure>`.

## Translations (planned)

Content in another language goes to `content/en/*.md` with the same `id`s; UI strings go to `src/i18n/en.ts`. The active language is set in `src/i18n/index.ts`.

## Deploying to GitHub Pages

1. Push the code to the `main` branch on GitHub.
2. In the repository: **Settings → Pages → Source: GitHub Actions**.
3. Every push to `main` runs `.github/workflows/deploy.yml`, which builds and publishes the site. You can also start it manually from the **Actions** tab (**Run workflow**).

Thanks to `base: './'` in `vite.config.ts` and hash routing (`#/c/sql`), the repository name doesn't matter and reloading a page never returns a 404.

## User data

Progress and training history are stored in the browser's `localStorage` (keys `daprep.*`). The Statistics page has JSON export/import to move data between devices.
