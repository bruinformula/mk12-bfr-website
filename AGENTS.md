# Working in this repo

Plain TypeScript, CSS and three.js, all in `src/v2/`. The pages are `index.html` (main page), `sponsors.html` and `sponsor.html`.

The old React site was removed. It's saved on the `old-site` branch.

Before changing a page, read:

1. `DESIGN_SYSTEM.md`: visual rules, code structure, known issues (including scroll)
2. `PRD.md`: goal, audience, story, facts we can prove

Design skills are in `.agents/skills/` (`.claude/skills/` links to the same files):

- `design-council`: judging a design decision
- `design-ops`: handoff and design checks

## Commands

```bash
npm install
npm run dev
npx tsc --noEmit   # must pass
```

- `/?only=race,people` shows only those sections.
- `/?still` shows the reduced-motion version.
- `/?novideo` shows the opening as a slow connection gets it.

The build can load stylesheets in a different order than `npm run dev`. A page should import only `base.css` and its own CSS file, never another page's. Before a deploy, look at the changed pages with `npm run build && npm run preview`.

After a visual change, look at it at 1440, 1024 and 375 pixels wide, and scroll through the sections before and after it.
