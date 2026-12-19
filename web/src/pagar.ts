// Usar la plata sin sacar billetes: transferirla a un banco o enviarla a una alcancía tipo Decaf.
import type { Tramite } from "./ancla";
import { avisar, icono, refrescar, registrar } from "./app";
import { caja, enlaceDemo, enRed } from "./conexion";
import { pesos } from "./dinero";
import { dolarHoy } from "./rutas";

const MONTOS = [4_000, 5_000, 6_000];
const COMPRA = 2_000;
const MINIMO_NEQUI = 10; // USDC, según la ayuda de Decaf
const EJEMPLO = 40_000;
type Uso = "banco" | "decaf";

let uso: Uso = "banco";
let cop = 4_000;
let recibo: { cop: number; hash: string; llego: boolean } | null = null;
let tramite: Tramite | null = null;
let esperando = false;
let enviado: { cop: number; hash: string } | null = null;
let nequi = false; // muestra el ejemplo de Nequi
let dolar = 0;
let enDecaf: number | null = null; // pesos en la alcancía; null es "todavía no se sabe"

/** Lee la alcancía en Stellar. Las compras simuladas solo se restan en la pantalla. */
async function leerDecaf() {
  dolar ||= await dolarHoy().catch(() => 0);
  if (!enRed) return void (enDecaf ??= 0);
  const [{ saldoDecaf }, { USDC_PRUEBA }] = await Promise.all([import("./billetera"), import("./guichet")]);
  enDecaf = Math.floor((await saldoDecaf(USDC_PRUEBA)) * dolar);
}

const boton = (accion: string, valor: string, texto: string, elegido: boolean) =>
  `<button data-accion="${accion}" data-valor="${valor}" aria-pressed="${elegido}">${texto}</button>`;
const montos = () => `<div class="opciones">${MONTOS.map((m) => boton("monto", String(m), pesos(m), m === cop)).join("")}</div>`;

/** La ficha del banco de prueba está en inglés: aquí va cada dato, todos inventados. */
const ficha = (usdc: string) => `
  <div>
    <h2>Llene la ficha del banco</h2>
    <ul class="ficha">${[["Amount", usdc], ["First name", "Marta"], ["Last name", "Prueba"], ["Email", "marta@example.com"], ["Bank", "Prueba"], ["Account", "123456"]]
      .map(([campo, dato]) => `<li><span>${campo}</span> <b>${dato}</b></li>`).join("")}</ul>
  </div>
  ${esperando ? `<p class="llega" role="status">Esperando al banco de prueba…</p>` : `<button class="principal" data-accion="abrir">Abrir el banco</button>`}
  <p class="suave">Al terminar la ficha, esta página paga sola.</p>`;

const banco = () => tramite ? ficha(tramite.usdc) : recibo ? `
  <p class="llega" role="status"><b>${pesos(recibo.cop)}</b><br>${recibo.llego ? "El banco de prueba los recibió." : "Van en camino al banco de prueba."}</p>
  ${recibo.hash ? `<a class="seguir" href="https://stellar.expert/explorer/testnet/tx/${recibo.hash}" target="_blank" rel="noreferrer">Ver la prueba del pago</a>` : ""}
  <button data-accion="otra">Hacer otra transferencia</button>` : `
  <div>
    <h2>Banco de Prueba</h2>
    <p>Marta Prueba<br>Cuenta de ahorros •••• 3456</p>
  </div>
  ${montos()}
  <button class="principal" data-accion="transferir">Transferir ${pesos(cop)}</button>
  <p class="suave">${enRed ? "El pago en Stellar es de prueba. No llega plata a una cuenta real." : "Es una simulación: no llega plata a una cuenta real."}</p>`;

const decaf = () => `
  <div>
    <h2>Enviar a mi Decaf</h2>
    <p class="suave">${enRed ? "El pago en Stellar es de prueba, a una cuenta de demostración." : "Es una simulación."}</p>
  </div>
  ${enviado ? `<p class="llega" role="status"><b>${pesos(enviado.cop)}</b><br>llegaron a su Decaf de demostración.</p>
    ${enviado.hash ? `<a class="seguir" href="https://stellar.expert/explorer/testnet/tx/${enviado.hash}" target="_blank" rel="noreferrer">Ver la prueba del pago</a>` : ""}` : ""}
  ${montos()}
  <button class="principal" data-accion="decaf">Enviar ${pesos(cop)}</button>
  <div class="simulado">
    <h2>Mi Decaf <span class="etiqueta">simulado</span></h2>
    <div class="plastico">
      <span>Tarjeta Visa virtual</span>
      <strong>${enDecaf === null ? "…" : pesos(enDecaf)}</strong>
      <span>•••• •••• •••• 0000<br>MARTA PRUEBA</span>
    </div>
    <button data-accion="comprar"${(enDecaf ?? 0) < COMPRA ? " disabled" : ""}>Pagar ${pesos(COMPRA)} en la tienda</button>
    ${nequi ? `<p class="llega" role="status">Ejemplo: <b>${pesos(EJEMPLO)}</b><br>irían a Nequi •••• 0000. Nada se movió.</p>` : ""}
    <button data-accion="nequi">Retirar a Nequi</button>
    <p class="suave">Nequi: mínimo ${MINIMO_NEQUI} USDC${dolar ? `, unos ${pesos(Math.ceil((MINIMO_NEQUI * dolar) / 100) * 100)}` : ""}.
      Esta página no está conectada con Decaf, Visa ni Nequi.</p>
  </div>`;

registrar({
  ruta: "pagar",
  nombre: icono("💳") + "Usar",
  pintar: async () => `
    <h1>Usar mi plata</h1>
    <section class="tarjeta">
      <div class="opciones">
        ${boton("uso", "banco", icono("🏦") + "A mi banco", uso === "banco")}
        ${boton("uso", "decaf", icono("🐷") + "A mi Decaf", uso === "decaf")}
      </div>
      ${uso === "banco" ? banco() : decaf()}
    </section>
    ${enRed ? enlaceDemo("pagar") : ""}`,
  acciones: {
    async uso(v) {
      uso = v === "decaf" ? "decaf" : "banco";
      nequi = false;
      enviado = null;
      if (uso === "decaf" && enDecaf === null) void leerDecaf().catch(() => {}).then(refrescar);
    },
    monto(v) {
      cop = Number(v);
    },
    async transferir() {
      if (enRed) {
        const [{ prepararTransferencia }, dolar] = await Promise.all([import("./ancla"), dolarHoy()]);
        tramite = await prepararTransferencia(Math.ceil((cop / dolar) * 100) / 100);
        return;
      }
      await caja.retirar(cop); // en la demostración baja el saldo ficticio
      recibo = { cop, hash: "", llego: true };
      avisar("Listo. Transferencia simulada.");
    },
    async abrir() {
      if (!tramite) return;
      const pago = tramite.abrir(); // primero la ventana, en el mismo toque
      esperando = true;
      void refrescar();
      try {
        recibo = { cop, ...(await pago) };
        avisar("Listo. Stellar confirmó el pago de prueba.");
      } finally {
        tramite = null; // si algo falló, se empieza otro trámite con la misma billetera
        esperando = false;
      }
    },
    otra() {
      recibo = null;
    },
    async decaf() {
      let hash = "";
      if (enRed) {
        const [{ enviarADecaf }, { USDC_PRUEBA }] = await Promise.all([import("./billetera"), import("./guichet")]);
        dolar = await dolarHoy();
        hash = await enviarADecaf(Math.ceil((cop / dolar) * 100) / 100, USDC_PRUEBA);
        await leerDecaf().catch(() => {}); // el pago ya salió: un corte aquí no lo repite
      } else {
        await caja.retirar(cop);
        enDecaf = (enDecaf ?? 0) + cop;
      }
      enviado = { cop, hash };
      avisar(enRed ? "Listo. Stellar confirmó el pago de prueba." : "Listo. Envío simulado.");
    },
    nequi() {
      nequi = true;
    },
    comprar() {
      if (enDecaf === null || enDecaf < COMPRA) return;
      enDecaf -= COMPRA;
      avisar(`Simulación: pagó ${pesos(COMPRA)} en la tienda.`);
    },
  },
});
