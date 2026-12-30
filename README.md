# Bruin Formula Racing website

The site for Bruin Formula Racing, UCLA's electric Formula SAE team. It's plain TypeScript, CSS and three.js, built with Vite.

## Run it

```bash
npm install
npm run dev
```

Then open the address it prints, usually http://localhost:5173.

## Check it before it goes live

```bash
npm run build
npm run preview
```

`npm run build` also checks the types. Look at the pages you changed in the preview, because the built site can differ from `npm run dev`.

## Put it live

The site is on Cloudflare Workers. Open a pull request into `main`; merging it puts the site live. Nobody can push to `main` directly, and the `build` check has to pass first.

To put it live by hand, if the automatic deploy is down:

```bash
npx wrangler login
npm run deploy
```

This uploads the folder on your computer as it is, whichever branch you're on, so switch to `main` first.

## Branches

- `main`: the current site.
- `old-site`: the old React site, kept for reference. Don't merge it.

## Where things are

- `*.html`: one file per page
- `src/v2/`: all the code and styles
- `public/`: photos, video and sponsor logos

| Read this | For |
| --- | --- |
| `PRD.md` | The goal, the audience, and the facts we can prove |
| `DESIGN_SYSTEM.md` | Visual rules, code structure, and where new photos, video and costs go |
| `AGENTS.md` | Instructions for AI coding tools, and useful preview links |
