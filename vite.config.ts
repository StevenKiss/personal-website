import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Served from the apex domain steventkiss.com, so assets resolve from "/".
export default defineConfig({
  plugins: [react()],
  base: "/",
  build: { chunkSizeWarningLimit: 700 },
  // Stamped at build time, so every deploy updates the "Last updated" date on the site.
  define: { __BUILD_DATE__: JSON.stringify(new Date().toISOString()) },
});
