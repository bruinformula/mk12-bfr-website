import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rollupOptions: {
      // Vite builds only index.html unless every page is listed.
      input: ['index.html', 'sponsors.html', 'sponsor.html', 'join.html', 'car.html', 'subteams.html', 'subteam.html', 'history.html', 'gallery.html'],
      output: {
        manualChunks: {
          three: ['three'],
        },
      },
    },
  },
});
