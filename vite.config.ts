import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { contentPlugin } from "./scripts/vite-plugin-content";

export default defineConfig({
  plugins: [react(), tailwindcss(), contentPlugin()],
  build: {
    manifest: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(process.cwd(), "src"),
    },
  },
  ssr: {
    noExternal: ["kubai-icons-react", "motion", "react-router"],
  },
});
