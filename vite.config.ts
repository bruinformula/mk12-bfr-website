import { defineConfig, loadEnv } from 'vite';

/** Subteam text that leads edit, read once per build */
async function subteamText(mode: string, building: boolean) {
  const env = loadEnv(mode, '.');
  try {
    const url = `${env.VITE_SUPABASE_URL}/rest/v1/subteams`;
    const response = await fetch(`${url}?select=id,blurb,makes,organized`, {
      headers: { apikey: env.VITE_SUPABASE_KEY },
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(`Supabase said ${response.status}`);
    const rows = await response.json();
    if (!rows.length) throw new Error('Supabase sent no subteams');
    return rows;
  } catch (error) {
    //stop build
    if (building) throw error;
    console.warn('Using the subteam text in data-teams.ts', error);
    return [];
  }
}

export default defineConfig(async ({ command, mode }) => ({
  define: {
    __SUBTEAMS__: JSON.stringify(
      await subteamText(mode, command === 'build'),
    ),
  },

  plugins: [
    {
      // Asks search engines not to list any page while the site is a draft. Remove this plugin at launch.
      name: 'unlisted',
      transformIndexHtml: () => [{ tag: 'meta', attrs: { name: 'robots', content: 'noindex, nofollow' }, injectTo: 'head' as const }],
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
}));
