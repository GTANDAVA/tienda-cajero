// Prepara un envío de verdad: COPm en Celo → USDC en Stellar, con el motor de Jumper (LI.FI).
// Aquí nada se firma: solo se arma el pedido y se revisa antes de mostrarlo en TuCOP.
import { CELO, COPM, leer, palabra } from "./cambio";
import { STELLAR_LIFI, USDC_EMISOR, USDC_STELLAR } from "./puentes";
import type { Transaccion } from "./wallet-connect";

const LIFI = "0x1231DEB6f5749EF6cE6943a275A1D3E7486F4EaE"; // contrato de LI.FI en Celo: el único permitido
export const TOPE = 8_000; // montos mínimos: es una demostración con plata de verdad

const igual = (a: unknown, b: string) => typeof a === "string" && a.toLowerCase() === b.toLowerCase();
const enCopm = (cop: number) => BigInt(cop) * 10n ** 18n;

/** La cuenta de llegada debe existir en la red pública y aceptar USDC; si no, la plata no llega. */
export async function revisarLlegada(cuenta: string) {
  if (!/^G[A-Z2-7]{55}$/.test(cuenta)) throw new Error("Esa dirección no es de Stellar. Debe empezar por G.");
  const r = await fetch(`https://horizon.stellar.org/accounts/${cuenta}`, { signal: AbortSignal.timeout(12_000) });
  if (r.status === 404 || r.status === 400) throw new Error("Esa cuenta no existe en la red pública de Stellar.");
  if (!r.ok) throw new Error("No pudimos revisar la cuenta. Intente de nuevo.");
  const { balances } = (await r.json()) as { balances: { asset_code?: string; asset_issuer?: string }[] };
  if (!balances.some((b) => b.asset_code === "USDC" && b.asset_issuer === USDC_EMISOR))
    throw new Error("Esa cuenta todavía no acepta USDC. Actívelo primero en Varial.");
}

export type Envio = { tx: Transaccion; minimo: number; segundos: number; hora: number };

/** Pide el envío a LI.FI y lo rechaza si cambia la red, el contrato, el monto o la llegada. */
export async function cotizarEnvio(cop: number, desde: string, hasta: string): Promise<Envio> {
  if (cop > TOPE) throw new Error("Ese monto es muy alto para esta demostración.");
  const q = new URLSearchParams({
    fromChain: String(CELO.id), toChain: STELLAR_LIFI, fromToken: COPM, toToken: USDC_STELLAR,
    fromAmount: String(enCopm(cop)), fromAddress: desde, toAddress: hasta,
  });
  const r = await fetch(`https://li.quest/v1/quote?${q}`, { signal: AbortSignal.timeout(20_000) });
  if (!r.ok) throw new Error("El puente no dio precio ahora. Intente más tarde.");
  const { action, estimate, transactionRequest: t } = await r.json();
  const bien = action.toAddress === hasta && igual(action.fromToken.address, COPM) && action.toToken.address === USDC_STELLAR &&
    action.fromAmount === String(enCopm(cop)) && String(action.toChainId) === STELLAR_LIFI && t.chainId === CELO.id &&
    igual(t.to, LIFI) && igual(estimate.approvalAddress, LIFI) && BigInt(t.value) === 0n;
  if (!bien) throw new Error("El puente respondió algo distinto a lo pedido. No se envió nada.");
  return { tx: { to: t.to, data: t.data, value: "0x0" }, minimo: Number(estimate.toAmountMin) / 1e7,
    segundos: Number(estimate.executionDuration), hora: Date.now() };
}

export async function alcanza(cuenta: string, cop: number) {
  const [saldo] = await leer(CELO, COPM, "70a08231" + palabra(cuenta));
  return saldo >= enCopm(cop);
}

async function tienePermiso(cuenta: string, cop: number) {
  const [permiso] = await leer(CELO, COPM, "dd62ed3e" + palabra(cuenta) + palabra(LIFI));
  return permiso >= enCopm(cop);
}

/** El permiso que falta, por el monto exacto y nunca ilimitado. Si ya existe, null. */
export async function permiso(cuenta: string, cop: number): Promise<Transaccion | null> {
  if (await tienePermiso(cuenta, cop)) return null;
  return { to: COPM, data: "0x095ea7b3" + palabra(LIFI) + palabra(enCopm(cop)), value: "0x0" };
}

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function esperarPermiso(cuenta: string, cop: number) {
  for (let i = 0; i < 20; i++) {
    if (await tienePermiso(cuenta, cop).catch(() => false)) return;
    await espera(3_000);
  }
  throw new Error("El permiso no se confirmó en Celo. Todavía no se envió plata.");
}

/** Mira el viaje hasta que llega. Devuelve el enlace del pago en Stellar. */
export async function seguirEnvio(hash: string): Promise<{ usdc: number; enlace: string }> {
  for (let i = 0; i < 60; i++) {
    const r = await fetch(`https://li.quest/v1/status?txHash=${hash}&fromChain=${CELO.id}`).catch(() => null);
    const s = r?.ok ? await r.json().catch(() => null) : null;
    if (s?.status === "DONE" && s.substatus === "COMPLETED")
      return { usdc: Number(s.receiving.amount) / 1e7, enlace: `https://stellar.expert/explorer/public/tx/${encodeURIComponent(s.receiving.txHash)}` };
    if (s?.status === "FAILED" || s?.status === "DONE")
      throw new Error("El viaje no terminó como se esperaba. Abra la transacción para ver qué pasó.");
    await espera(5_000);
  }
  throw new Error("El viaje sigue en camino. No lo repita: mire la transacción en Celo.");
}
