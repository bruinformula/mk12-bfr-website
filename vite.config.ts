import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    {
      // Asks search engines not to list any page while the site is a draft. Remove this plugin at launch.
      name: 'unlisted',
      transformIndexHtml: () => [{ tag: 'meta', attrs: { name: 'robots', content: 'noindex, nofollow' }, injectTo: 'head' }],
    },
  ],
  build: {
    rollupOptions: {
      // Vite builds only index.html unless every page is listed.
      input: ['index.html', 'sponsors.html', 'sponsor.html', 'join.html', 'car.html', 'subteams.html', 'subteam.html', 'history.html', 'gallery.html', 'shop.html', 'arcade.html', 'admin.html'],
      output: {
        manualChunks: {
          three: ['three'],
        },
      },
    },
  },
});
