import { createServer } from 'node:http';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { PGlite } from '@electric-sql/pglite';
import sirv from 'sirv';
import { build } from 'vite';

// In-memory PostgreSQL. Supply the Supabase objects referenced by the migrations.
const db = new PGlite();
await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create function auth.jwt() returns jsonb language sql stable as
      $$ select current_setting('request.jwt.claims', true)::jsonb $$;
    create schema storage;
    create table storage.buckets(id text, name text, public boolean, file_size_limit int, allowed_mime_types text[]);
    create table storage.objects(bucket_id text, name text);
`);
for (const file of (await readdir('supabase/migrations')).sort()) {
    if (!file.endsWith('.sql') || file === '0008_publish_deploys.sql') continue;
    await db.exec(await readFile(join('supabase/migrations', file), 'utf8'));
}
await db.exec(`insert into people(email,name,role) values
    ('alex@example.test','Alex (local test)','director'),
    ('sam@example.test','Sam (local test)','director')`);

// Only the REST operations used by the publish tests. Never forward a request.
async function rest(req, path, params) {
    const user = req.headers.authorization?.match(/^Bearer (alex|sam)$/)?.[1];
    const eq = key => params.get(key)?.replace(/^eq\./, '') ?? null;
    let body = '';
    for await (const chunk of req) body += chunk;
    return db.transaction(async tx => {
        await tx.exec(user ? 'set local role authenticated' : 'set local role anon');
        await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({email: user && user + '@example.test'})]);
        const rows = async (sql, args) => (await tx.query(sql, args)).rows;
        if (req.method === 'POST' && path === 'rpc/publish_page') {
            const { page_id, new_content, from_version } = JSON.parse(body);
            const [row] = await rows('select publish_page($1,$2,$3)', [page_id, new_content, from_version]);
            return row.publish_page;
        }
        if (req.method !== 'GET') throw Error('Unsupported local operation');
        switch (path) {
            case 'people': return rows('select * from people where $1::text is null or email=$1', [eq('email')]);
            case 'drafts': return rows('select * from drafts where page=$1', [eq('page')]);
            case 'page_history': return rows('select published_by from page_history where page=$1 and version=$2', [eq('page'), eq('version')]);
            case 'pages':
                if (params.get('select')?.includes('page_history')) return rows(`
                    select id, array(select row_to_json(h) from page_history h where h.page=pages.id order by h.version desc limit 1) page_history,
                    array[]::int[] drafts from pages`);
                return rows('select * from pages where $1::text is null or id=$1', [eq('id')]);
            default: throw Error('Unknown local table');
        }
    });
}

let assets;
let previous;
let run;
let pending = false;
const server = createServer(async (req, res) => {
    const json = value => res.end(JSON.stringify(value));
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Security-Policy', "connect-src 'self'");
    if (req.headers.host !== new URL(origin).host) return res.writeHead(403).end();
    const { pathname, searchParams } = new URL(req.url, origin);
    if (pathname.startsWith('/rest/v1/')) {
        res.setHeader('Content-Type', 'application/json');
        try {
            const result = await rest(req, pathname.slice(9), searchParams);
            if (req.method === 'POST') void rebuild();
            return json(req.headers.accept?.includes('vnd.pgrst.object') ? result[0] : result);
        } catch (error) {
            res.statusCode = error.code === 'PT409' ? 409 : 400;
            return json({ code: error.code, message: error.message });
        }
    }
    if (pathname.startsWith('/actions/')) {
        if (pathname.endsWith('/jobs')) return json({jobs:[{ conclusion:run.conclusion, steps:[{name:'build', status:run.status}] }]});
        return json({workflow_runs: run ? [run] : []});
    }
    if (!assets) return res.writeHead(503).end();
    // A tab can still be loading the previous HTML when the new build goes live.
    assets(req, res, () => {
        if (previous && pathname.startsWith('/assets/')) return previous(req, res);
        res.writeHead(404).end();
    });
});
server.listen(Number(process.env.EDITOR_PORT ?? 4174), '127.0.0.1');
await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;
// Override both Vite's build-time fetch and the browser client, even with .env.local present.
process.env.VITE_SUPABASE_URL = origin;
process.env.VITE_SUPABASE_KEY = 'local-only';
const dir = await mkdtemp(join(tmpdir(), 'bfr-editor-'));

// Stand in for Google sign-in. Use separate browser profiles for concurrent editors.
const login = `<script>
    const user = new URLSearchParams(location.search).get('as') || 'alex';
    localStorage.setItem('sb-127-auth-token', JSON.stringify({
        access_token:user, refresh_token:'local', expires_at:Date.now()/1000+86400,
        user:{email:user+'@example.test'}
    }));
</script>`;

async function rebuild() {
    if (run?.status === 'in_progress') {
        pending = true;
        return;
    }
    const id = (run?.id ?? 0) + 1;
    run = { id, created_at:new Date().toISOString(), status:'in_progress', conclusion:null, html_url:origin };
    const outDir = join(dir, String(id % 2));
    try {
        await build({
            logLevel: 'error',
            build: { outDir, emptyOutDir:true },
            plugins: [{
                name:'local-editor',
                enforce:'pre',
                transform(code, file) {
                    if (file.endsWith('/admin-toast.ts')) return code.replace('https://api.github.com/repos/bruinformula/mk12-bfr-website/actions/', '/actions/');
                },
                transformIndexHtml(html, ctx) {
                    if (ctx.path === '/admin.html') return html.replace('<head>', '<head>' + login);
                },
            }],
        });
        previous = assets;
        assets = sirv(outDir, {dev:true});
        run.conclusion = 'success';
    } catch (error) {
        if (!assets) throw error;
        console.error(error);
        run.conclusion = 'failure';
    } finally {
        run.status = 'completed';
        if (pending) {
            pending = false;
            void rebuild();
        }
    }
}
for (const signal of ['SIGINT','SIGTERM']) process.once(signal, async () => {
    server.close();
    await rm(dir, {recursive:true, force:true});
    process.exit();
});
await rebuild();
console.log('Local editor ready ' + origin + '/admin.html?as=alex');
process.send?.(origin);
