# Bruin Formula Racing website

The site for Bruin Formula Racing, UCLA's electric Formula SAE team. It's plain TypeScript, CSS and three.js, built with Vite.

## Run it

```bash
npm install
npm run dev
```

Then open the address it prints, usually http://localhost:5173.

`npm run build` and the editor also need the database's address and public key. Ask a maintainer for the two values and put them in a file called `.env.local`, which Git ignores:

```
VITE_SUPABASE_URL=
VITE_SUPABASE_KEY=
```

Without them, `npm run dev` shows the older words saved in the code.

## Check it before it goes live

```bash
npm run build
npm run preview
```

`npm run build` also checks the types. Look at the pages you changed in the preview, because the built site can differ from `npm run dev`.

## Put it live

The site is on Cloudflare Workers. Open a pull request into `main`; merging it puts the site live. Nobody can push to `main` directly, and the `build` check has to pass first.

GitHub does the deploy (`.github/workflows/deploy.yml`), so the Cloudflare GitHub app isn't needed. Someone with admin access sets it up once:

1. In GitHub, go to Settings > Environments and make one called `production`. Allow only the `main` branch to use it.
2. In Cloudflare, make an API token from the "Edit Cloudflare Workers" template, limited to the team's account.
3. Add two secrets to the `production` environment: `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

Don't connect the repo in the Cloudflare dashboard too, or every merge deploys twice.

To put it live by hand, if the automatic deploy is down:

```bash
npx wrangler login
npm run deploy
```

This uploads the folder on your computer as it is, whichever branch you're on, so switch to `main` first.

## Test the editor locally

Run `npm run editor` after `npm install`. Open [Alex's editor](http://127.0.0.1:4174/admin.html?as=alex) and, in a private window, [Sam's editor](http://127.0.0.1:4174/admin.html?as=sam). Check for **(local test)** beside the name. The regular Vite dev and preview servers block the editor URL because their configuration can point at production.

Publishing here rebuilds a temporary copy of the site. “Live” means that local copy. Stop with Ctrl+C and restart to reset the database. Restart after source changes too.

The server runs PostgreSQL in memory with PGlite, loads the migration seeds and skips the GitHub deploy trigger. It overrides both Supabase settings. No Docker, Google account or `.env.local` is needed. Sign-in, the REST endpoints and workflow status are simulated. The publish function, version checks, history, permission policies and Vite builds run locally. This sandbox covers sponsor and subteam publishing. Uploads, draft writes and managing people aren't implemented.

To run the automated tests with installed Google Chrome and Playwright's Firefox and WebKit, run

```bash
npx playwright-core install firefox webkit
npm run test:editor
```

Each run starts its own fresh database. Chrome emulates touch input. Check Safari and a physical phone separately.

## The live editor

Leads and REs edit their own subteam's page at `/admin.html`. Directors and committee heads can edit every subteam page, and add or remove people. They and the business subteam can also edit the sponsor list. Everyone signs in with their bruinracing.org Google account.

- **Publishing updates the live site** in a minute or two, by starting the Deploy workflow. The editor says when the changes are live. If it doesn't, open the Actions tab on GitHub, choose Deploy and click "Run workflow". GitHub shows these deploys under the name of whoever made the token, not whoever published.
- **The GitHub token for this expires.** It's in Supabase's Vault as `github_deploy_token`. To replace it, make a fine-grained token for this repo with only Actions set to read and write, have an organization owner approve it, and update that secret. Without it, publishing still saves, but the site doesn't update by itself.
- **Taking a photo down for good:** remove it in the editor and publish. Then delete the file in Supabase, under Storage > photos, and deploy. Remove a sponsor's logo the same way: a sponsor whose file is gone is left off the page. Until the file is deleted, anyone with its link can still open it.
- **Don't upload anything secret**, such as a livery before its reveal, even in a draft.

The words, photos, drafts, history and the list of people are in Supabase. The rules for who can do what are in the database too, in `supabase/migrations/`. To change them, add a new numbered file and run it once in Supabase's SQL Editor. Never edit a file that has already been run, and never put names or emails in one, because this repo is public.

## Branches

- `main`: the current site.
- `old-site`: the old React site, kept for reference. Don't merge it.

## Where things are

- `*.html`: one file per page
- `src/v2/`: all the code and styles
- `public/`: photos, video and sponsor logos
- `supabase/migrations/`: the database's tables and rules

| Read this | For |
| --- | --- |
| `CONTRIBUTING.md` | How to make your first change |
| `PRD.md` | The goal, the audience, and the facts we can prove |
| `DESIGN_SYSTEM.md` | Visual rules, code structure, and where new photos, video and costs go |
| `AGENTS.md` | Instructions for AI coding tools, and useful preview links |
