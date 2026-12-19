import { defineConfig } from "vite";

// Los valores públicos (contrato, tienda) llegan por variables VITE_*; ver .env.example.
export default defineConfig({
  base: "./",
  build: { target: "es2022", chunkSizeWarningLimit: 1500 },
  server: { port: 5181, strictPort: true },
});
