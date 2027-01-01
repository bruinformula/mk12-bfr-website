# Contributing

Any BFR member can help. You don't need to know three.js: most pages are plain TypeScript, HTML and CSS.

## Set up

You need [Git](https://git-scm.com) and [Node.js 22](https://nodejs.org).

```bash
git clone https://github.com/bruinformula/mk12-bfr-website.git
cd mk12-bfr-website
npm install
npm run dev
```

Open the address it prints, usually http://localhost:5173. The page updates when you save a file.

To run `npm run build` too, ask a maintainer for the two values in the [README](README.md#run-it).

If you can't push a branch, ask a maintainer to add you to the repo, or work from a fork.

## Make a change

Nobody can push to `main`. Every change goes through a pull request.

1. Pick an [issue](https://github.com/bruinformula/mk12-bfr-website/issues) and comment that you're taking it. For an idea of your own, open an issue first.
2. Start a branch from the newest `main`:

   ```bash
   git switch main
   git pull
   git switch -c add-404-page
   ```

3. Make the change. Keep each commit to one thing, and say what it does: "Add a 404 page".
4. Check it:

   ```bash
   npm run build
   npm run preview
   ```

   Look at the pages you changed at 1440, 1024 and 375 pixels wide.
5. Push your branch and open a pull request into `main`:

   ```bash
   git push -u origin add-404-page
   ```

6. The `build` check runs by itself. Ask someone to review, and answer their comments.
7. Merging puts the site live, so merge only when it's ready for everyone to see.

## Where to start

| You want to | Look at |
| --- | --- |
| Change a subteam's words, photos or people | The editor at `/admin.html`, not the code. Ask a director for access |
| Add or change a sponsor | The same editor, under Sponsors |
| Change other words or photos | The `src/v2/data-*.ts` files |
| Work on a page | Its `.html` file, then the script it loads from `src/v2/` |
| Work on the 3D car | `src/v2/car.ts` and `src/v2/stage.ts`. This is the hardest part, so save it for later |

Before changing how a page looks, read `DESIGN_SYSTEM.md`. For what the site is for, read `PRD.md`.

## Rules

- **Use real facts only.** Never make up a name, number, price or result. Ask the team, or leave it out.
- **Use our own photos.** No stock photos or AI images.
- **Never commit a secret**, such as a password or private key. This repo is public. Anything in a `VITE_` variable ends up in the site for everyone to read, so secrets can't go there either.
- **Ask before adding a package.** Every visitor may have to download it.
- **For agents: `AGENTS.md` has instructions.
