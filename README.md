# Steven Kiss — Machine learning portfolio

Opening the homepage presents a choice between the original 3D expedition at `/climb/` and the compact portfolio. Direct section links and `/?view=compact` skip the prompt. Both views use the same career records and thumbnails. The case studies are under `/work/`.

Graphics default to Auto on the journey. Full and Lite are manual overrides stored in the browser. Auto uses local device hints and reduces quality after sustained slow motion.

## Local development

Use Node 22 or newer. Install dependencies with `npm ci`, then run `npm run dev`.
Use the production preview for the final review.

```sh
npm run build
npm run preview -- --port 5174 --strictPort
```

In another terminal, run `npm test` with Chrome installed. The suite uses Playwright
and axe against the local production preview. Set `PORTFOLIO_URL` to override
the default http://localhost:5174 and `CHROME_CHANNEL` to select another installed
Chromium channel.

## Content and delivery

- Shared career records, personal projects, papers and gallery data live in
  `src/data.ts`. Edit the homepage summaries in `src/Home.tsx` alongside those records.
- Case study copy lives in `src/case/content.tsx`. Interactive examples live in
  `src/Explorer.tsx`. Fictional examples are labeled separately from measured results.
- The Vite build prerenders the homepage using React and excludes the original
  transcript PDF from the production output. Serve only `dist/` publicly.
- The homepage illustration is generated artwork. Project previews use the public
  guest demos. The expedition retains its original terrain attribution.
- Pushing to `main` deploys to GitHub Pages. Review locally before merging.
  The pre-redesign commit is `7693430`. To compare it without modifying the
  redesign, use a separate Git worktree at that revision.
