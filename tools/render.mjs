import { createServer } from "vite";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { readFile, writeFile, rm } from "node:fs/promises";
// Keep the original transcript out of the Pages artifact.
await rm("dist/transcript/Steven-Kiss-Transcript.pdf", { force: true });
const server = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: "custom",
  optimizeDeps: { noDiscovery: true },
});
try {
  const { default: Home } = await server.ssrLoadModule("/src/Home.tsx");
  const file = "dist/index.html";
  const html = await readFile(file, "utf8");
  await writeFile(
    file,
    html.replace(
      '<div id="root"></div>',
      () => '<div id="root">' + renderToString(createElement(Home)) + "</div>",
    ),
  );
} finally {
  await server.close();
}
