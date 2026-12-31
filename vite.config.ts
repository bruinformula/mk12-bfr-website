import { defineConfig, loadEnv } from 'vite';

interface Framed { photo?: { src: string } }
interface Row { id: string; content: Framed & { steps: Framed[]; leads?: Framed[] } }

/** Subteam text that leads edit, read once per build */
async function subteamText(mode: string, building: boolean): Promise<Row[]> {
  const env = loadEnv(mode, '.');
  try {
    const url = `${env.VITE_SUPABASE_URL}/rest/v1/pages`;
    const response = await fetch(`${url}?select=id,content`, {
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

/**
 * Downloads every published photo, so visitors get them from our own site and not from Supabase.
 * A photo that was deleted on purpose is left out, and its frame goes back to the placeholder.
 */
async function photosIn(rows: Row[], mode: string) {
  const env = loadEnv(mode, '.');
  const files = new Map<string, Uint8Array>();
  const frames = rows.flatMap(({ content }) => [content, ...content.steps, ...(content.leads ?? [])]);
  await Promise.all(frames.map(async (frame) => {
    if (!frame.photo) return;
    const { src } = frame.photo;
    const response = await fetch(`${env.VITE_SUPABASE_URL}/storage/v1/object/public/photos/${src}`, {
      signal: AbortSignal.timeout(30000),
    });
    if (response.ok) {
      files.set(src, new Uint8Array(await response.arrayBuffer()));
      return;
    }
    // Supabase answers a missing file with this code. Anything else is a real problem, so the build stops.
    const problem = await response.text();
    if (!problem.includes('NoSuchKey')) throw new Error(`Photo ${src}: ${response.status} ${problem}`);
    console.warn(`Left out ${src}, because it was deleted from Supabase.`);
    delete frame.photo;
  }));
  return files;
}

export default defineConfig(async ({ command, mode }) => {
  const building = command === 'build';
  const rows = await subteamText(mode, building);
  const photos = building ? await photosIn(rows, mode) : new Map<string, Uint8Array>();
  return {
    define: { __SUBTEAMS__: JSON.stringify(rows) },

    plugins: [
      {
        name: 'photos',
        generateBundle() {
          for (const [src, source] of photos) {
            this.emitFile({ type: 'asset', fileName: `photos/${src}`, source });
          }
        },
      },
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
  };
});
