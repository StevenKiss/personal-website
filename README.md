# steventkiss.com — Summit Push

Personal portfolio built as a climb up Kilimanjaro: the page opens at the
trailhead and you scroll **up** through five climate zones, one camp per stage
of my career, to Uhuru Peak. "Heli drop" switches to a plain résumé view.

- Vite + React + TypeScript, no UI framework.
- All content lives in `src/data.ts`.
- `main` deploys to GitHub Pages via `.github/workflows/deploy.yml`;
  `public/CNAME` points it at steventkiss.com.

```sh
npm install
npm run dev      # http://localhost:5173
npm run build    # outputs dist/
```
