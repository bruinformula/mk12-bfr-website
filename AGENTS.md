# Working in this repo

There are two sites here:

- **New main page:** `home.html` and `src/v2/`. Plain TypeScript, CSS and three.js. This is where new work goes.
- **Old prototype:** `index.html`, the rest of `src/`, and `DESIGN.md`. React. Leave it alone unless asked.

Before changing the new page, read:

1. `DESIGN_SYSTEM.md`: visual rules, code structure, known issues (including scroll)
2. `PRD.md`: goal, audience, story, facts we can prove

Design skills are in `.agents/skills/` (`.claude/skills/` links to the same files):

- `design-council`: judging a design decision
- `design-ops`: handoff and design checks

## Commands

```bash
npm install
npm run dev        # then open /home.html
npx tsc --noEmit   # must pass
```

- `home.html?only=race,people` shows only those sections.
- `home.html?still` shows the reduced-motion version.

After a visual change, look at it at 1440, 1024 and 375 pixels wide, and scroll through the sections before and after it.
