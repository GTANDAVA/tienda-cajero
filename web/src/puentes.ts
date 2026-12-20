// Precio real de llevar dólares digitales de Celo a Stellar. Son cotizaciones: ninguna plata se mueve.
import { ARBITRUM, CELO, COPM, type Cambio, leer, palabra, USDT } from "./cambio";

const USDC_BASE = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const USDC_EMISOR = "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN";
export const USDC_STELLAR = "CCW67TSZV3SSS2HXMBQ5JFGCKJNXKZM7UQUWUZPUTHXSTZLEO7SJMI75"; // el mismo USDC, visto como contrato
export const STELLAR_LIFI = "1201081091099710"; // así llama LI.FI a la red Stellar
const USDT0_EMISOR = "GATISXX6BZ6NC7IKQBY37CJD4SOZL3CYZJWXEDG6JVIY4WBS6KXJHN6Q";
const USDT0_CELO = "0xf10e161027410128e63e75d0200fb6d34b2db243";
const USDT0_ARBITRUM = "0x14e4a1b13bf7f943c8ff7c51fb60fa964a298d92";
const NADIE = "0x1111111111111111111111111111111111111111"; // dirección de relleno para cotizar
const HORIZON = "https://horizon.stellar.org";

export type Llegada = { nombre: string; usdc: number; segundos: number };

async function json(url: string, cuerpo?: unknown) {
  const r = await fetch(url, {
    signal: AbortSignal.timeout(12_000),
    ...(cuerpo ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) } : {}),
  });
  if (!r.ok) throw new Error("Sin cotización.");
  return r.json();
}

const suma = (costos: { amountUSD: string }[] = []) => costos.reduce((t, c) => t + Number(c.amountUSD), 0);

/** Una cuenta pública que ya acepta USDC: sirve de destino para cotizar. */
async function destino(): Promise<string> {
  return (await json(`${HORIZON}/accounts?asset=USDC:${USDC_EMISOR}&limit=1`))._embedded.records[0].account_id;
}

/** Directo de Celo a Stellar con LI.FI: cambio y puente en una sola operación. */
export async function porLifi(monto: number): Promise<Llegada> {
  const q = new URLSearchParams({
    fromChain: String(CELO.id), toChain: STELLAR_LIFI, fromToken: COPM, toToken: USDC_STELLAR,
    fromAmount: String(BigInt(monto) * 10n ** 18n), fromAddress: NADIE, toAddress: await destino(),
  });
  const { estimate: e, includedSteps } = await json(`https://li.quest/v1/quote?${q}`);
  const puente = includedSteps.find((p: { type: string }) => p.type === "cross")?.toolDetails.name ?? "directo";
  return { nombre: `LI.FI (${puente}) → Stellar`, usdc: Number(e.toAmount) / 1e7 - suma(e.gasCosts), segundos: Number(e.executionDuration) };
}

/** De Celo a Base, buscando entre varios puentes a la vez. */
async function hastaBase(token: string, cantidad: bigint) {
  const q = new URLSearchParams({
    fromChain: String(CELO.id), toChain: "8453", fromToken: token, toToken: USDC_BASE,
    fromAmount: String(cantidad), fromAddress: NADIE,
  });
  const { estimate: e } = await json(`https://li.quest/v1/quote?${q}`);
  return { usdc: Number(e.toAmount) / 1e6 - suma(e.gasCosts), segundos: Number(e.executionDuration) };
}

/** De Base a Stellar con NEAR Intents, en modo de prueba: no crea ningún depósito. */
async function hastaStellar(usdc: number) {
  const [monedas, recipient] = await Promise.all([
    json("https://1click.chaindefuser.com/v0/tokens"),
    destino(),
  ]);
  const usdcEn = (red: string) =>
    monedas.find((m: { blockchain: string; symbol: string }) => m.blockchain === red && m.symbol === "USDC").assetId;
  const { quote } = await json("https://1click.chaindefuser.com/v0/quote", {
    dry: true, swapType: "EXACT_INPUT", slippageTolerance: 100,
    originAsset: usdcEn("base"), depositType: "ORIGIN_CHAIN", refundTo: NADIE, refundType: "ORIGIN_CHAIN",
    destinationAsset: usdcEn("stellar"), recipient, recipientType: "DESTINATION_CHAIN",
    amount: String(Math.floor(usdc * 1e6)), deadline: new Date(Date.now() + 3_600_000).toISOString(),
  });
  return { usdc: Number(quote.amountOutFormatted), segundos: Number(quote.timeEstimate) };
}

/** USDC pasando por Base: rápido y barato para montos pequeños. */
export async function porBase(c: Cambio): Promise<Llegada> {
  const a = await hastaBase(c.token, c.cantidad);
  const b = await hastaStellar(a.usdc);
  return { nombre: `${c.nombre} → Base → Stellar`, usdc: b.usdc, segundos: a.segundos + b.segundos };
}

/** Lo que cobra un contrato USDT0 por enviar, en la moneda de su red. */
async function tarifa(red: typeof CELO, contrato: string, destino: number, cantidad: bigint) {
  const envio = [destino, NADIE, cantidad, 0, 0xe0, 0x100, 0x120, 0, 0, 0].map(palabra).join("");
  const [costo] = await leer(red, contrato, "3b6f743b" + palabra(0x40) + palabra(0) + envio);
  const { priceUSD } = await json(`https://li.quest/v1/token?chain=${red.id}&token=${red.moneda}`);
  return (Number(costo) / 1e18) * Number(priceUSD);
}

/** USDT0 pasando por Arbitrum: tarifa casi fija, conviene en montos grandes. */
export async function porArbitrum(c: Cambio): Promise<Llegada> {
  if (c.token !== USDT) throw new Error("Esta ruta solo lleva USDT.");
  const llega = (c.cantidad * 9_997n) / 10_000n; // el puente cobra 0,03 %
  const [salida, entrada, cambio] = await Promise.all([
    tarifa(CELO, USDT0_CELO, 30110, c.cantidad),
    tarifa(ARBITRUM, USDT0_ARBITRUM, 30600, llega),
    json(`${HORIZON}/paths/strict-send?source_asset_type=credit_alphanum12&source_asset_code=USDT0` +
      `&source_asset_issuer=${USDT0_EMISOR}&source_amount=${Number(llega) / 1e6}&destination_assets=USDC:${USDC_EMISOR}`),
  ]);
  const usdc = Math.max(...cambio._embedded.records.map((r: { destination_amount: string }) => Number(r.destination_amount)));
  return { nombre: `${c.nombre} → USDT0 → Stellar`, usdc: usdc - salida - entrada, segundos: 1_200 };
}
