// En el computador, Vite responde /api/moneygram con la misma función que usa Vercel.
import type { Connect, Plugin } from "vite";
import { atender } from "../api/moneygram.js";

async function leer(req: Connect.IncomingMessage) {
  let texto = "";
  for await (const parte of req) {
    texto += parte;
    if (texto.length > 1_000) break; // muy largo: atender lo rechaza
  }
  return texto;
}

export function moneygram(clave = ""): Plugin {
  const puente: Connect.NextHandleFunction = async (req, res) => {
    const { host = "localhost", origin = "" } = req.headers;
    const body = req.method === "POST" ? await leer(req) : undefined;
    const r = await atender(new Request(`http://${host}/api/moneygram`, { method: req.method, headers: { host, origin }, body }), clave);
    res.writeHead(r.status, Object.fromEntries(r.headers));
    res.end(await r.text());
  };
  return {
    name: "moneygram-prueba",
    configureServer: (s) => void s.middlewares.use("/api/moneygram", puente),
    configurePreviewServer: (s) => void s.middlewares.use("/api/moneygram", puente),
  };
}
