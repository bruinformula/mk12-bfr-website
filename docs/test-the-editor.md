# Test the editor locally

```bash
npm install
npm run editor
```

This runs the editor with a temporary database, so nothing you publish reaches the real site. You don't need `.env.local` or a Google account.

1. Open [Alex's editor](http://127.0.0.1:4174/admin.html?as=alex). It should say **(local test)** beside the name.
2. To try two people editing at once, open [Sam's editor](http://127.0.0.1:4174/admin.html?as=sam) in a private window.
3. Press Ctrl+C to stop. Starting it again resets the database and picks up changes to the code.

If it says `address already in use`, the test editor is already running in another terminal. Stop that one, or use another port and change 4174 in the links to match:

```bash
EDITOR_PORT=4175 npm run editor
```

To try a branch that isn't merged yet, switch to it first:

```bash
git fetch
git switch branch-name
```

You can publish sponsors and subteam pages. Uploading photos, saving drafts and managing people don't work here. “Live” means the local copy of the site, which is rebuilt each time you publish.

`/admin.html` is blocked under `npm run dev` and `npm run preview`, because those can use the real database.

The database is PostgreSQL in memory (PGlite), set up from `supabase/migrations/`, so the publishing rules and permissions are the real ones. Sign-in and GitHub's deploy status are simulated. It's all in `tests/editor-server.mjs`.

## Automated tests

You need Google Chrome, and Playwright's Firefox and WebKit:

```bash
npx playwright-core install firefox webkit
npm run test:editor
```

Each run starts its own fresh database. Chrome emulates touch input. Check Safari and a physical phone separately.
