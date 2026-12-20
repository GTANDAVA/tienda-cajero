// Retirar billetes en un punto MoneyGram, con su guichet de prueba.
// Sin la clave de prueba, la pantalla muestra una simulación.
import { avisar, icono, refrescar, registrar } from "./app";
import { caja } from "./conexion";
import { pesos } from "./dinero";
import { dolarHoy } from "./rutas";
const pideDemo = new URLSearchParams(location.search).has("demo");
/** En internet, quien no tiene Varial (por ejemplo, en el celular) ve la simulación y no un error. */
const hayVarial = async () =>
  location.hostname === "localhost" || (await (await import("@stellar/varial-sdk")).isConnected()).isConnected;

/** Hay un servidor con la clave de prueba; con ?demo siempre se simula. */
const hayGuichet = async () => {
  if (pideDemo) return false;
  try {
    const r = await fetch("/api/moneygram");
    return r.ok && (await r.json()).lista === true && (await hayVarial());
  } catch {
    return false;
  }
};

const INFO = "https://stellar.moneygram.com/stellaradapterservice/sep24/info"; // página pública de MoneyGram
const MONTOS = [20_000, 40_000, 60_000];
type Limites = { desde: number; hasta: number };

let cop = 20_000;
let codigo = "";
let limites: Limites | null | undefined; // null es "no respondió"
let guichet = false;

/** Lo mínimo y lo máximo que MoneyGram acepta hoy, en pesos. */
async function leerLimites(): Promise<Limites> {
  const [r, dolar] = await Promise.all([fetch(INFO, { signal: AbortSignal.timeout(8_000) }), dolarHoy()]);
  const usdc = (await r.json()).withdraw?.USDC;
  if (!usdc?.enabled) throw new Error("MoneyGram no está recibiendo retiros.");
  return { desde: Math.ceil(usdc.min_amount * dolar), hasta: Math.floor(usdc.max_amount * dolar) };
}

async function consultar() {
  limites = null; // una sola pregunta por visita
  [limites, guichet] = await Promise.all([leerLimites().catch(() => null), hayGuichet()]);
  await refrescar();
}

const elegir = () => `
  <div class="opciones">${MONTOS.map((m) =>
    `<button data-accion="monto" data-valor="${m}" aria-pressed="${m === cop}">${pesos(m)}</button>`).join("")}</div>
  ${limites ? `<p class="suave">MoneyGram recibe retiros desde ${pesos(limites.desde)} hasta ${pesos(limites.hasta)}.</p>` : ""}
  ${guichet ? `<p class="suave">MoneyGram descuenta su tarifa. La ve antes de aceptar.</p>` : ""}
  <button class="principal" data-accion="retirar">Retirar ${pesos(cop)}</button>`;

const listo = () => `
  <p class="llega" role="status">Su número de práctica<br><b>${codigo}</b></p>
  <ol class="pasos">
    <li data-n="1">Vaya a un punto MoneyGram.</li>
    <li data-n="2">Muestre el número y su documento.</li>
    <li data-n="3">Reciba ${guichet ? "sus billetes, menos la tarifa de MoneyGram" : `${pesos(cop)} en billetes`}.</li>
  </ol>
  <button data-accion="otro">Hacer otro retiro</button>`;

registrar({
  ruta: "moneygram",
  nombre: icono("💵") + "Billetes",
  pintar: async () => {
    if (limites === undefined) void consultar();
    return `
    <h1>Retirar en MoneyGram</h1>
    <p class="suave">Cambie su saldo por billetes. <b>${guichet ? "Es el ambiente de prueba de MoneyGram" : "Es una simulación"}: el número no sirve en un punto real.</b></p>
    <section class="tarjeta">${codigo ? listo() : elegir()}</section>`;
  },
  acciones: {
    monto(v) {
      cop = Number(v);
    },
    async retirar() {
      if (limites && (cop < limites.desde || cop > limites.hasta)) throw new Error("MoneyGram no recibe ese monto hoy.");
      if (guichet) {
        const { retirarEnGuichet } = await import("./guichet");
        codigo = await retirarEnGuichet(Math.ceil((cop / (await dolarHoy())) * 100) / 100);
        return avisar(codigo ? "Listo. MoneyGram recibió sus USDC de prueba." : "Cerró el guichet sin terminar.");
      }
      const salio = await caja.retirar(cop);
      codigo = "DEMO-" + String(crypto.getRandomValues(new Uint32Array(1))[0] % 10_000).padStart(4, "0");
      avisar(salio ? `Listo. ${pesos(cop)} salieron de su saldo.` : "Simulación terminada. Su saldo no cambió.");
    },
    otro() {
      codigo = "";
    },
  },
});
