import { defineConfig } from 'vite';

export default defineConfig({
  // Caminhos relativos: o site fica em /apocalipse-horario-comercial/ no GitHub Pages.
  base: './',
  define: {
    __DATA_BUILD__: JSON.stringify(new Date().toISOString())
  },
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0,
    // A sala 3D (Three.js) é um pacote à parte, baixado depois que o jogo abre.
    chunkSizeWarningLimit: 700
  },
  test: {
    include: ['tests/**/*.test.js']
  }
});
