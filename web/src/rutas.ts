// El buscador: pide precio a todas las rutas al mismo tiempo y se queda con la mejor.
import { mento, uniswap } from "./cambio";
import { type Llegada, porArbitrum, porBase, porLifi } from "./puentes";

export type Ruta = { nombre: string; cop: number; minutos: number };
export type Busqueda = { mejor: Ruta; rutas: Ruta[]; hora: number };

const VALE = 60_000; // una cotización sirve un minuto
const guardadas = new Map<number, { hora: number; busca: Promise<Busqueda> }>();

/** Cuántos pesos vale hoy un dólar. */
export async function dolarHoy() {
  const r = await fetch("https://open.er-api.com/v6/latest/USD", { signal: AbortSignal.timeout(8_000) });
  const cop = Number((await r.json()).rates?.COP);
  if (!(cop > 0)) throw new Error("Sin precio del dólar.");
  return cop;
}

/** Si dos rutas pagan casi igual (menos de 1 %), gana la más rápida. */
export function elegir(rutas: Ruta[]) {
  const tope = Math.max(...rutas.map((r) => r.cop));
  return rutas.filter((r) => r.cop >= tope * 0.99).sort((a, b) => a.minutos - b.minutos || b.cop - a.cop)[0];
}

async function cotizar(monto: number): Promise<Busqueda> {
  const deUniswap = uniswap(monto);
  const deMento = mento(monto);
  const [dolar, ...pruebas] = await Promise.allSettled([
    dolarHoy(),
    porLifi(monto),
    deUniswap.then(porBase),
    deUniswap.then(porArbitrum),
    deMento.then(porBase),
  ]);
  if (dolar.status === "rejected") throw dolar.reason;
  const rutas = pruebas
    .flatMap((p) => (p.status === "fulfilled" ? [p.value as Llegada] : [])) // una ruta cerrada no daña las demás
    .filter((l) => l.usdc > 0)
    .map((l) => ({ nombre: l.nombre, cop: Math.floor(l.usdc * dolar.value), minutos: Math.max(1, Math.ceil(l.segundos / 60)) }))
    .sort((a, b) => b.cop - a.cop);
  if (!rutas.length) throw new Error("Ninguna ruta respondió.");
  return { mejor: elegir(rutas), rutas, hora: Date.now() };
}

/** Busca la mejor ruta para un monto; repite la respuesta mientras siga vigente. */
export function buscar(monto: number, nueva = false): Promise<Busqueda> {
  const antes = guardadas.get(monto);
  if (antes && !nueva && Date.now() - antes.hora < VALE) return antes.busca;
  const busca = cotizar(monto);
  guardadas.set(monto, { hora: Date.now(), busca });
  return busca;
}
