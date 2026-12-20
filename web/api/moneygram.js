// Abre sesiones en el guichet de prueba de MoneyGram. Guarda la clave: el navegador nunca la ve.
// Vercel usa GET y POST; en el computador, Vite usa la misma función atender (ver servidor/moneygram.ts).
const PRUEBA = "https://playground.xramps.moneygram.com/api/v1/sessions"; // solo el ambiente de prueba
const MAXIMO = 100; // sesiones por hora y por servidor
/** @type {number[]} */
let usos = [];

/** @param {number} status @param {unknown} cuerpo */
const responder = (status, cuerpo) => Response.json(cuerpo, { status, headers: { "Cache-Control": "no-store" } });

/** Solo esta misma página puede abrir sesiones. @param {Request} pedido */
function esDeLaPagina(pedido) {
  try {
    return new URL(pedido.headers.get("origin") ?? "").host === pedido.headers.get("host");
  } catch {
    return false;
  }
}

/** @param {Request} pedido @param {string} [clave] */
export async function atender(pedido, clave = "") {
  const lista = clave.startsWith("ramps_sk_sbox_"); // una clave de producción nunca se usa aquí
  if (pedido.method === "GET") return responder(200, { lista });
  if (pedido.method !== "POST" || !esDeLaPagina(pedido)) return responder(403, { error: "No permitido." });
  if (!lista) return responder(503, { error: "Falta la clave de prueba de MoneyGram." });
  usos = usos.filter((t) => Date.now() - t < 3_600_000);
  if (usos.length >= MAXIMO) return responder(429, { error: "Muchos intentos. Espere un rato." });
  try {
    const texto = await pedido.text();
    const cuenta = texto.length > 1_000 ? "" : JSON.parse(texto).cuenta;
    if (typeof cuenta !== "string" || !/^G[A-Z2-7]{55}$/.test(cuenta)) return responder(400, { error: "Cuenta no válida." });
    usos.push(Date.now());
    const r = await fetch(PRUEBA, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": clave },
      body: JSON.stringify({ walletAddress: cuenta, chain: "stellar" }),
      signal: AbortSignal.timeout(15_000),
    });
    const s = await r.json();
    if (!r.ok || !s.sessionToken || !s.widgetUrl) return responder(502, { error: `MoneyGram no abrió la sesión (${r.status}).` });
    return responder(200, { sesion: s.sessionToken, direccion: s.widgetUrl });
  } catch {
    return responder(502, { error: "MoneyGram no respondió. Intente de nuevo." });
  }
}

/** @param {Request} pedido */
export const GET = (pedido) => atender(pedido, process.env.MONEYGRAM_SK?.trim());
export const POST = GET;
