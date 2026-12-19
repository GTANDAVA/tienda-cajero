// Precio real de cambiar COPm en Celo. Solo se leen contratos: nada se firma ni se envía.
export const CELO = { id: 42220, rpc: "https://forno.celo.org", moneda: "0x471EcE3750Da237f93B8E339c536989b8978a438" };
export const ARBITRUM = { id: 42161, rpc: "https://arb1.arbitrum.io/rpc", moneda: "0x0000000000000000000000000000000000000000" };

export const COPM = "0x8A567e2aE79CA692Bd748aB832081C45de4041eA";
export const USDT = "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e";
export const USDM = "0x765DE816845861e75A25fCA122bb6898B8B1282a";

const UNISWAP_V4 = "0x28566da1093609182dff2cb2a91cfd72e61d66cd"; // V4Quoter
const MENTO = "0x777A8255cA72412f0d706dc03C9D1987306B4CaD"; // Broker
const MENTO_POOLS = "0x22d9db95E6Ae61c104A7B6F6C78D7993B94ec901"; // BiPoolManager
const MENTO_COPM = "1c9378bd0973ff313a599d3effc654ba759f8ccca655ab6d6ce5bd39a212943b"; // par COPm/USDm

/** Un número o una dirección en 32 bytes, como los pide un contrato. */
export const palabra = (x: string | number | bigint) => BigInt(x).toString(16).padStart(64, "0");

/** Lee un contrato y devuelve la respuesta en trozos de 32 bytes. */
export async function leer(red: { rpc: string }, contrato: string, datos: string) {
  const r = await fetch(red.rpc, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_call", params: [{ to: contrato, data: "0x" + datos }, "latest"] }),
    signal: AbortSignal.timeout(8_000),
  });
  const { result, error } = await r.json();
  if (error || !result || result === "0x") throw new Error("El contrato no dio precio.");
  return (result.slice(2).match(/.{64}/g) as string[]).map((t) => BigInt("0x" + t));
}

export type Cambio = { nombre: string; token: string; cantidad: bigint };
const aCopm = (cop: number) => BigInt(cop) * 10n ** 18n;

/** Pool COPm/USDT de 0,01 % en Uniswap V4: abierta a toda hora. */
export async function uniswap(cop: number): Promise<Cambio> {
  const pool = [USDT, COPM, 100, 1, 0].map(palabra).join(""); // monedas, comisión, paso, sin hook
  const datos = "aa9d21cb" + palabra(0x20) + pool + palabra(0) + palabra(aCopm(cop)) + palabra(0x100) + palabra(0);
  const [cantidad] = await leer(CELO, UNISWAP_V4, datos);
  return { nombre: "Uniswap", token: USDT, cantidad };
}

/** Mento: precio oficial y mucha capacidad, pero cierra el fin de semana. */
export async function mento(cop: number): Promise<Cambio> {
  const datos = "a20f2305" + palabra(MENTO_POOLS) + MENTO_COPM + palabra(COPM) + palabra(USDM) + palabra(aCopm(cop));
  const [cantidad] = await leer(CELO, MENTO, datos);
  return { nombre: "Mento", token: USDM, cantidad };
}
