// Para quien abre la página en internet: un pago de verdad en Stellar testnet, firmado con su huella.
// Usa XLM de prueba, que es gratis. No necesita extensión ni claves.
import { preparar, leer, pagador, enviarPagado } from "./cadena";
import { crearCuenta, cuentaHuella, entrarConHuella, llamarConHuella } from "./huella";
import type { Operation } from "@stellar/stellar-sdk";
import { pagarXlm } from "./varial";

const XLM = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC"; // contrato de XLM en testnet
const DESTINO = "GDEHN7V37D6G7BQCENJDYBJRG3V54GADWHAYMJXNTQWKIDPBF4QQO2IB"; // cuenta de demostración, sin dueño real
const RECARGA = 500_000_000n; // 50 XLM de prueba

/** $1.000 se muestran como 1 XLM de prueba: es un ejemplo, no un precio. */
export const enXlm = (cop: number) => cop / 1_000;
const unidades = (cop: number) => BigInt(cop) * 10_000n;

/** La cuenta de prueba del navegador le regala XLM a la cuenta de la huella. */
async function recargar() {
  const kp = await pagador();
  const tx = await preparar(XLM, "transfer", { from: kp.publicKey(), to: cuentaHuella(), amount: RECARGA }, kp.publicKey());
  const op = tx.built!.operations[0] as Operation.InvokeHostFunction;
  await enviarPagado(op.func, op.auth ?? []);
}

/** Los mensajes de las librerías están en inglés: la gente ve uno claro. */
async function claro<T>(paso: () => Promise<T>, mensaje: string): Promise<T> {
  try {
    return await paso();
  } catch (e) {
    const texto = e instanceof Error ? e.message : "";
    throw /huella|llave|red de prueba|La red|La operación|Varial/.test(texto) ? e : new Error(mensaje);
  }
}

/** "nueva": llave en este aparato; "celular": llave en el teléfono; "": la llave que ya existe. */
export async function abrirCuenta(modo: string) {
  if (modo === "nueva" || modo === "celular")
    await claro(() => crearCuenta(modo === "celular"), "No se pudo crear la cuenta. Intente de nuevo.");
  else await claro(entrarConHuella, "No encontramos su cuenta en este aparato. Cree una nueva.");
}

/** Pide la huella una vez y responde con el número del pago. */
export async function pagarConHuella(cop: number): Promise<string> {
  return claro(async () => {
    const amount = unidades(cop);
    if (((await leer<bigint>(XLM, "balance", { id: cuentaHuella() })) ?? 0n) < amount) await recargar();
    return llamarConHuella(XLM, "transfer", { from: cuentaHuella(), to: DESTINO, amount });
  }, "El pago no salió. Intente de nuevo.");
}

/** El mismo pago, firmado con la extensión Varial. */
export const pagarConVarial = (cop: number) =>
  claro(() => pagarXlm(DESTINO, enXlm(cop).toFixed(7)), "El pago no salió. Intente de nuevo.");
