# mk12-bfr-website

Bruin Formula Racing (UCLA Formula SAE Electric) Mk. XII website prototype.

## Local Development

```bash
npm install
npm run dev
```

## Production Build & Hosting

```bash
npm run build
```

Configured for free static hosting on **Cloudflare Pages**:
- Build command: `npm run build`
- Output directory: `dist`

## Dropping in Real Assets

- **Track hero video:** Place compressed `track-loop.mp4` / `track-loop.webm` + `hero-poster.webp` in `public/media/` and uncomment the `<video>` slot in `src/components/VideoHero.tsx`.
- **3D Car Model:** Replace the placeholder prism in `src/components/PrismScene.tsx` with a Draco/KTX2-compressed `.glb` loaded via `GLTFLoader`.
- **Photos & Sponsor Logos:** Place files in `public/media/` matching the paths in `src/data/site.ts`.
