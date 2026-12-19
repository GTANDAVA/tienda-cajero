import { defineConfig, loadEnv } from "vite";
import { moneygram } from "./servidor/moneygram.ts";

// Los valores públicos (contrato, tienda) llegan por variables VITE_*; ver .env.example.
// MONEYGRAM_SK no lleva VITE_: se queda en este servidor y nunca llega al navegador.
export default defineConfig(({ mode }) => ({
  base: "./",
  plugins: [moneygram(loadEnv(mode, process.cwd(), "MONEYGRAM_").MONEYGRAM_SK)],
  build: { target: "es2022", chunkSizeWarningLimit: 1500 },
  server: { port: 5173, strictPort: true },
}));
