import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // Wajib relatif agar aman di GitHub Pages repo subpath & custom domain
  build: {
    target: 'es2020',
    minify: 'esbuild',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('jspdf')) return 'chunk-pdf';
          if (id.includes('xlsx')) return 'chunk-xlsx';
        }
      }
    }
  }
});