import { defineConfig, loadEnv, type Connect } from 'vite';
import type { Sponsor, SponsorList } from './src/v2/data-sponsors';

interface Framed { photo?: { src: string } }
interface Row { id: string; version: number; content: unknown }
interface Subteam extends Framed { steps: Framed[]; leads?: Framed[] }

// A development or preview build can have the live database credentials.
// Only the isolated editor server should serve the admin page locally.
const protectEditor: Connect.NextHandleFunction = (req, res, next) => {
  const path = req.url?.split('?')[0];
  if (path !== '/admin.html' && path !== '/admin') return next();
  res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('This preview may use the live database. Run npm run editor to test changes locally.');
};

/** Everything published in the editor, read once per build */
async function published(mode: string, building: boolean): Promise<Row[]> {
  const env = loadEnv(mode, '.');
  try {
    const url = `${env.VITE_SUPABASE_URL}/rest/v1/pages`;
    const response = await fetch(`${url}?select=id,version,content`, {
      headers: { apikey: env.VITE_SUPABASE_KEY },
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(`Supabase said ${response.status}`);
    const rows = await response.json();
    if (!rows.length) throw new Error('Supabase sent no pages');
    return rows;
  } catch (error) {
    //stop build
    if (building) throw error;
    console.warn('Using the words saved in the code', error);
    return [];
  }
}

/**
 * Downloads every published photo, so visitors get them from our own site and not from Supabase.
 * A photo that was deleted on purpose is left out, and its frame goes back to the placeholder.
 */
async function photosIn(rows: Pick<Row, 'content'>[], sponsors: SponsorList | null, mode: string) {
  const env = loadEnv(mode, '.');
  const files = new Map<string, Uint8Array>();
  const frames = rows.flatMap(({ content }) => {
    const page = content as Subteam;
    return [page, ...page.steps, ...(page.leads ?? [])];
  });
  /** Says whether the file is there. */
  async function download(src: string) {
    const response = await fetch(`${env.VITE_SUPABASE_URL}/storage/v1/object/public/photos/${src}`, {
      signal: AbortSignal.timeout(30000),
    });
    if (response.ok) {
      files.set(src, new Uint8Array(await response.arrayBuffer()));
      return true;
    }
    // Supabase answers a missing file with this code. Anything else is a real problem, so the build stops.
    const problem = await response.text();
    if (!problem.includes('NoSuchKey')) throw new Error(`Photo ${src}: ${response.status} ${problem}`);
    console.warn(`Left out ${src}, because it was deleted from Supabase.`);
    return false;
  }
  await Promise.all(frames.map(async (frame) => {
    if (frame.photo && !await download(frame.photo.src)) delete frame.photo;
  }));
  // A sponsor is only its logo, so without one it's left out. Logos that start with a slash are in public/ already.
  const gone = new Set<Sponsor>();
  const tiers = ['first', 'second', 'third'] as const;
  await Promise.all(tiers.flatMap((tier) => sponsors?.[tier] ?? []).map(async (sponsor) => {
    const { src } = sponsor.logo;
    if (!src.startsWith('/') && !await download(src)) gone.add(sponsor);
  }));
  if (sponsors) for (const tier of tiers) sponsors[tier] = sponsors[tier].filter((s) => !gone.has(s));
  return files;
}

export default defineConfig(async ({ command, mode }) => {
  const building = command === 'build';
  const pages = await published(mode, building);
  const rows = pages.filter(({ id }) => id !== 'sponsors').map(({ id, content }) => ({ id, content }));
  const versions = Object.fromEntries(pages.map(({ id, version }) => [id, version]));
  const sponsors = (pages.find(({ id }) => id === 'sponsors')?.content ?? null) as SponsorList | null;
  if (building && !sponsors) console.warn('No sponsor list in Supabase, so this uses data-sponsors.ts.');
  const photos = building ? await photosIn(rows, sponsors, mode) : new Map<string, Uint8Array>();
  return {
    define: { __SUBTEAMS__: JSON.stringify(rows), __SPONSORS__: JSON.stringify(sponsors) },

    plugins: [
      {
        name: 'protect-local-editor',
        configureServer(server) { server.middlewares.use(protectEditor); },
        configurePreviewServer(server) { server.middlewares.use(protectEditor); },
      },
      {
        // Which version of each page this build has. The editor reads it to tell when a publish is live.
        name: 'published',
        generateBundle() {
          this.emitFile({ type: 'asset', fileName: 'published.json', source: JSON.stringify(versions) });
        },
      },
      {
        name: 'photos',
        generateBundle() {
          for (const [src, source] of photos) {
            this.emitFile({ type: 'asset', fileName: `photos/${src}`, source });
          }
        },
      },
      {
        // The build picks its own stylesheet order, and base.css could land last and override the page's own styles.
        // This puts it first, as in `npm run dev`.
        name: 'base-first',
        transformIndexHtml: {
          order: 'post' as const,
          handler(html: string) {
            const base = html.match(/[ \t]*<link rel="stylesheet"[^>]*href="\/assets\/base-[^"]*\.css"[^>]*>\n?/)?.[0];
            if (!base) return html;
            return html.replace(base, '').replace(/[ \t]*<link rel="stylesheet"[^>]*href="\/assets\//, (first) => base + first);
          },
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
        input: ['index.html', 'sponsors.html', 'sponsor.html', 'join.html', 'car.html', 'subteams.html', 'subteam.html', 'history.html', 'gallery.html', 'shop.html', 'admin.html'],
        output: {
          manualChunks: {
            three: ['three'],
          },
        },
      },
    },
  };
});
