import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The frontend talks to the Express API on the same origin.
// In dev, Vite proxies API + uploaded images to the backend so that
// there is no CORS setup needed and cookies/headers behave like production.
const API_TARGET = process.env.API_TARGET || "http://127.0.0.1:5000";

export default defineConfig({
  plugins: [react()],
  server: {
    host: "0.0.0.0",
    port: 5173,
    strictPort: true,
    allowedHosts: true,
    proxy: {
      "/api": { target: API_TARGET, changeOrigin: true },
      "/auth": { target: API_TARGET, changeOrigin: true },
      "/uploads": { target: API_TARGET, changeOrigin: true },
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
});
