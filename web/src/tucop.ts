// Traer plata de la billetera TuCOP. Los precios son reales; el viaje de la plata es una simulación.
import { avisar, icono, refrescar, registrar } from "./app";
import { caja } from "./conexion";
import { pesos } from "./dinero";
import { type Busqueda, buscar } from "./rutas";

const MONTOS = [20_000, 40_000, 60_000];
const PASOS = ["Su plata sale de TuCOP.", "Viaja por la mejor ruta.", "Llega a su saldo."];
let cop = 20_000;
let hechos = 0;

/** Lo último que respondió el buscador para cada monto; null es "sin precios ahora". */
const precios = new Map<number, Busqueda | null>();

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
const minutos = (n: number) => `${n} ${n === 1 ? "minuto" : "minutos"}`;

/** Pregunta los precios sin hacer esperar a la pantalla. */
async function consultar(monto: number) {
  precios.set(monto, await buscar(monto).catch(() => null));
  await refrescar();
}

/** Marca un paso sin repintar toda la pantalla. */
function marcar(n: number) {
  hechos = n;
  document.querySelectorAll(".pasos li").forEach((li, i) => li.classList.toggle("hecho", i < n));
}

/** Sin la ruta directa, la página explica por qué hay menos rutas y por qué tardan más. */
const respaldo = (b: Busqueda) => b.rutas.some((r) => r.nombre.startsWith("LI.FI")) ? "" : `
    <p class="suave respaldo"><b>Esta es una ruta de respaldo.</b> La ruta rápida, de cerca de 1 minuto, no dio precio ahora:
      su servicio limita las consultas. Vuelva a mirar más tarde.</p>`;

function resumen(b: Busqueda | null | undefined) {
  if (b === undefined) return `<p class="llega" role="status">Buscando la mejor ruta…</p>`;
  if (b === null) return `<p class="llega" role="status">Sin precios en este momento. Puede ver la simulación.</p>`;
  return `
    <p class="llega" role="status">Le llegarían <b>${pesos(b.mejor.cop)}</b> en unos ${minutos(b.mejor.minutos)}</p>${respaldo(b)}
    <details class="rutas">
      <summary>Ver cómo viaja</summary>
      <ul>${b.rutas.map((r) =>
        `<li${r === b.mejor ? ' class="mejor"' : ""}><span>${r.nombre}</span> <b>${pesos(r.cop)}</b> <small>${minutos(r.minutos)}</small></li>`).join("")}</ul>
      <p class="suave">Precios reales de este momento, con los costos del viaje incluidos.
        <b>Hoy 1 dólar vale unos <a href="https://www.google.com/finance/quote/USD-COP" target="_blank" rel="noreferrer">${pesos(b.dolar)}</a>.</b></p>
    </details>`;
}

registrar({
  ruta: "tucop",
  nombre: icono("📲") + "TuCOP",
  pintar: async () => {
    if (!precios.has(cop)) void consultar(cop);
    return `
    <h1>Traer mi plata de TuCOP</h1>
    <p class="suave">Buscamos por usted la ruta que más le deja. <b>El viaje de la plata es una simulación.</b></p>
    <section class="tarjeta">
      <div class="opciones">${MONTOS.map((m) =>
        `<button data-accion="monto" data-valor="${m}" aria-pressed="${m === cop}">${pesos(m)}</button>`).join("")}</div>
      ${resumen(precios.get(cop))}
      <ol class="pasos">${PASOS.map((t, i) => `<li data-n="${i + 1}" class="${i < hechos ? "hecho" : ""}">${t}</li>`).join("")}</ol>
      <button class="principal" data-accion="traer">Traer mi plata</button>
      ${hechos === PASOS.length ? `<a class="seguir" href="#pagar">Enviar a mi banco</a><a class="seguir" href="#moneygram">Retirar en MoneyGram</a>` : ""}
    </section>
    <section class="confianza"><p><b>Ya lo hicimos con plata de verdad.</b> El 20 de diciembre salió 1 USDC de TuCOP
      y llegaron 0,967 USDC a Varial, en Stellar, en 17 segundos. <a href="#real">Ver cómo se hace</a></p></section>`;
  },
  acciones: {
    monto(v) {
      cop = Number(v);
      hechos = 0;
      void consultar(cop); // si el precio sigue vigente, responde de una vez
    },
    async traer() {
      marcar(0);
      const [busqueda] = await Promise.all([buscar(cop).catch(() => null), espera(700)]);
      precios.set(cop, busqueda);
      const llega = busqueda?.mejor.cop ?? cop;
      for (let i = 1; i <= PASOS.length; i++) {
        marcar(i);
        await espera(700);
      }
      const llego = await caja.traer(llega);
      avisar(llego ? `Listo, ${pesos(llega)} más en su saldo.` : "Simulación terminada. Su saldo no cambió.");
    },
  },
});
