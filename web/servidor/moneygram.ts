// Servidor local para el guichet de prueba de MoneyGram. Guarda la clave: el navegador nunca la ve.
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Connect, Plugin } from "vite";

const PRUEBA = "https://playground.xramps.moneygram.com/api/v1/sessions"; // solo el ambiente de prueba
const MAXIMO = 100; // sesiones por hora

function responder(res: ServerResponse, estado: number, cuerpo: unknown) {
  res.writeHead(estado, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(cuerpo));
}

async function cuerpoDe(req: IncomingMessage) {
  let texto = "";
  for await (const parte of req) {
    texto += parte;
    if (texto.length > 1_000) throw new Error("Pedido muy largo.");
  }
  return JSON.parse(texto) as { cuenta?: unknown };
}

export function moneygram(clave = ""): Plugin {
  const lista = clave.startsWith("ramps_sk_sbox_"); // una clave de producción nunca se usa aquí
  let usos: number[] = [];

  const atender: Connect.NextHandleFunction = async (req, res) => {
    if (req.method === "GET") return responder(res, 200, { lista });
    // Solo esta misma página puede abrir sesiones.
    if (req.method !== "POST" || req.headers.origin !== `http://${req.headers.host}`) return responder(res, 403, { error: "No permitido." });
    if (!lista) return responder(res, 503, { error: "Falta la clave de prueba de MoneyGram." });
    usos = usos.filter((t) => Date.now() - t < 3_600_000);
    if (usos.length >= MAXIMO) return responder(res, 429, { error: "Muchos intentos. Espere un rato." });
    try {
      const { cuenta } = await cuerpoDe(req);
      if (typeof cuenta !== "string" || !/^G[A-Z2-7]{55}$/.test(cuenta)) return responder(res, 400, { error: "Cuenta no válida." });
      usos.push(Date.now());
      const r = await fetch(PRUEBA, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": clave },
        body: JSON.stringify({ walletAddress: cuenta, chain: "stellar" }),
        signal: AbortSignal.timeout(15_000),
      });
      const s = await r.json();
      if (!r.ok || !s.sessionToken || !s.widgetUrl) return responder(res, 502, { error: `MoneyGram no abrió la sesión (${r.status}).` });
      responder(res, 200, { sesion: s.sessionToken, direccion: s.widgetUrl });
    } catch {
      responder(res, 502, { error: "MoneyGram no respondió. Intente de nuevo." });
    }
  };

  return {
    name: "moneygram-prueba",
    configureServer: (s) => void s.middlewares.use("/api/moneygram", atender),
    configurePreviewServer: (s) => void s.middlewares.use("/api/moneygram", atender),
  };
}
