import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Served from the apex domain steventkiss.com, so assets resolve from "/".
export default defineConfig({
  plugins: [react()],
  base: "/",
});
