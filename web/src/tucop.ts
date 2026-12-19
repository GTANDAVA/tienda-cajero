// Traer plata de la billetera TuCOP. Este paso es una simulación: ninguna red se toca.
import { avisar, icono, registrar } from "./app";
import { caja } from "./conexion";
import { pesos, TASA_DEMO } from "./dinero";

const MONTOS = [5_000, 10_000, 20_000];
const PASOS = [
  "Sus pesos digitales (COPm) salen de TuCOP, en la red Celo.",
  "Se cambian a dólares digitales (USDC).",
  "Cruzan el puente hacia la red Stellar.",
  "Llegan a su saldo en Tienda-Cajero.",
];
let cop = 10_000;
let hechos = 0;

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Marca un paso sin repintar toda la pantalla. */
function marcar(n: number) {
  hechos = n;
  document.querySelectorAll(".pasos li").forEach((li, i) => li.classList.toggle("hecho", i < n));
}

registrar({
  ruta: "tucop",
  nombre: icono("📲") + "TuCOP",
  pintar: async () => `
    <h1>Traer mi plata de TuCOP</h1>
    <p class="suave"><b>Simulación.</b> Tasa de demo: 1 USDC = ${pesos(TASA_DEMO)}.</p>
    <section class="tarjeta">
      <div class="opciones">${MONTOS.map((m) =>
        `<button data-accion="monto" data-valor="${m}" aria-pressed="${m === cop}">${pesos(m)}</button>`).join("")}</div>
      <ol class="pasos">${PASOS.map((t, i) => `<li data-n="${i + 1}" class="${i < hechos ? "hecho" : ""}">${t}</li>`).join("")}</ol>
      <button class="principal" data-accion="traer">Traer ${pesos(cop)}</button>
    </section>`,
  acciones: {
    monto(v) {
      cop = Number(v);
      hechos = 0;
    },
    async traer() {
      marcar(0);
      for (let i = 1; i <= PASOS.length; i++) {
        await espera(700);
        marcar(i);
      }
      const llego = await caja.traer(cop);
      avisar(llego ? `Listo, ${pesos(cop)} más en su saldo.` : "Simulación terminada. Su saldo no cambió.");
    },
  },
});
