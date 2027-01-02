# Bruin Formula Racing website

The site for Bruin Formula Racing, UCLA's electric Formula SAE team. It's plain TypeScript, CSS and three.js, built with Vite.

## Run it

```bash
npm install
npm run dev
```

Then open the address it prints, usually http://localhost:5173.

`npm run build` also needs the database's address and public key. Ask a maintainer for the two values and put them in a file called `.env.local`, which Git ignores:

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

Run `npm run editor`, then open http://127.0.0.1:4174/admin.html?as=alex. It uses a temporary database, so nothing you publish reaches the real site. [docs/test-the-editor.md](docs/test-the-editor.md) has the rest: two people editing at once, trying a branch and the automated tests.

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
