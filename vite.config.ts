import { defineConfig } from 'vite';

// base './' — відносні шляхи до файлів. Разом із hash-роутингом це працює
// на GitHub Pages з будь-якою назвою репозиторію (локально збірку дивимось через `npm run preview`).
export default defineConfig({
  base: './',
  build: {
    chunkSizeWarningLimit: 1500,
  },
});
