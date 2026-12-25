import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      // Vite builds only index.html unless every page is listed.
      input: ['index.html', 'home.html', 'sponsors.html', 'sponsor.html'],
      output: {
        manualChunks: {
          three: ['three'],
        },
      },
    },
  },
});
