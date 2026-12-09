import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  root: "frontend",
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/salud": "http://localhost:3001",
      "/auth": "http://localhost:3001",
      "/cooperativas": "http://localhost:3001",
      "/productos": "http://localhost:3001",
      "/mis-productos": "http://localhost:3001",
      "/pedidos": "http://localhost:3001",
      "/panel": "http://localhost:3001",
    },
  },
});
