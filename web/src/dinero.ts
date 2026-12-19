// La gente siempre ve pesos. Por dentro el contrato guarda dólares digitales con 7 decimales.

/** Tasa de demo fija: 1 dólar digital = 4.000 pesos. */
export const TASA_DEMO = 4_000;
const UNIDADES_POR_PESO = 10_000_000n / BigInt(TASA_DEMO); // 2.500 unidades = 1 peso, sin decimales

export const pesos = (cop: number) => "$" + String(Math.floor(cop)).replace(/\B(?=(\d{3})+$)/g, ".");

export const aUnidades = (cop: number) => BigInt(cop) * UNIDADES_POR_PESO;
export const aPesos = (unidades: bigint) => Number(unidades / UNIDADES_POR_PESO);

/** Minutos y segundos que faltan, por ejemplo 14:05. */
export function faltan(vence: number, ahora = Date.now()) {
  const s = Math.max(0, Math.ceil((vence - ahora) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
