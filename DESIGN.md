# Bruin Formula Racing — Design System

## Direction
**California Wind Tunnel / Engineering Monograph.** Contrasts a dark dusk-track opening hero with a sunlit alabaster engineering studio for 3D inspection, vehicle archives, team roster, sponsors, and recruitment, closing on deep UCLA midnight.

## Palette
- **Hero Ground:** `#090C11` (cinema tarmac), ink `#F6F8FA` / `#A6B6C9`
- **Studio Ground:** `#F1F3F6` / `#E4E9EF` (cool alabaster), ink `#0B131E` / `#4A5B6E`
- **Closing Band:** `#0A1624` (UCLA midnight), ink `#F6F8FA`
- **Brand Accents:** UCLA Blue `#2774AE` (deep `#155382`), UCLA Gold `#F2BE00`
- **3D Materials:** Satin carbon outer shell `#18212D` (transitions to frosted `#2774AE` glass in X-Ray), anodized `#F2BE00` internal powertrain block, soft radial floor contact shadow.

## Typography
- **Display & UI:** `Archivo` (400, 500, 600, 700), tight `-0.03em` display tracking.
- **Measurements Only:** `IBM Plex Mono` with `tabular-nums` strictly for numeric specs and file slot paths.

## Performance & Craft Rules
- Zero GSAP/Lenis runtime overhead; `three` split into its own lazy chunk (`React.lazy`).
- Demand-driven WebGL rendering (`0 FPS` when idle), `1.5×` DPR cap, no `backdrop-filter: blur()` over WebGL, and pure CSS GPU-composited hero light layers.
- Motion choreography: CSS `clip-path` cube-to-hero intro expansion (`VideoHero`), scroll-highlighted manifesto lines (`ScrollManifesto`), sticky `DESIGN. BUILD. RACE.` stack with `translate3d` photo fly-by (`PhotoFlybySection`), scroll-driven 3D studio prism tour (`ScrollShowcase`), and interactive `How Mk. XII works` engineering schematics (`SystemsViz` — Power Flow, Aero Map, Traction Envelope) inside an architectural hairline grid.
- Zero glassmorphic cards, zero eyebrows above headings, zero gradient text, zero section numbers.
- Five hash-routed views (`#story`, `#cars`, `#team`, `#sponsors`, `#join`) with drop-in `/media/*` asset slots in `src/data/site.ts`.
