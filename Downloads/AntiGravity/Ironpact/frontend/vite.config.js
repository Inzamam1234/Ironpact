import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Proxy /save and /data to backend (optional convenience)
      "/save": "http://localhost:3001",
      "/data": "http://localhost:3001",
    },
  },
});
