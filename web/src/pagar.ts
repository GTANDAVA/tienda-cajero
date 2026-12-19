// Usar la plata sin sacar billetes: transferirla a un banco o pagar con una tarjeta virtual.
import type { Tramite } from "./ancla";
import { avisar, icono, refrescar, registrar } from "./app";
import { caja, enlaceDemo, enRed } from "./conexion";
import { pesos } from "./dinero";
import { dolarHoy } from "./rutas";

const MONTOS = [4_000, 5_000, 6_000];
const COMPRA = 2_000;
type Uso = "banco" | "tarjeta";

let uso: Uso = "banco";
let cop = 4_000;
let recibo: { cop: number; hash: string; llego: boolean } | null = null;
let tramite: Tramite | null = null;
let esperando = false;
let enTarjeta = 0; // saldo de la tarjeta simulada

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

const tarjeta = () => `
  <div class="plastico">
    <span>Tarjeta virtual · simulación</span>
    <strong>${pesos(enTarjeta)}</strong>
    <span>•••• •••• •••• 0000<br>MARTA PRUEBA</span>
  </div>
  ${montos()}
  <button class="principal" data-accion="cargar">Cargar ${pesos(cop)}</button>
  <button data-accion="comprar"${enTarjeta < COMPRA ? " disabled" : ""}>Pagar ${pesos(COMPRA)} en la tienda</button>
  <p class="suave">Esta tarjeta no existe y no sirve para comprar. Solo muestra cómo sería.</p>`;

registrar({
  ruta: "pagar",
  nombre: icono("💳") + "Usar",
  pintar: async () => `
    <h1>Usar mi plata</h1>
    <section class="tarjeta">
      <div class="opciones">
        ${boton("uso", "banco", icono("🏦") + "A mi banco", uso === "banco")}
        ${boton("uso", "tarjeta", icono("💳") + "Tarjeta", uso === "tarjeta")}
      </div>
      ${uso === "banco" ? banco() : tarjeta()}
    </section>
    ${enRed ? enlaceDemo("pagar") : ""}`,
  acciones: {
    uso(v) {
      uso = v === "tarjeta" ? "tarjeta" : "banco";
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
    async cargar() {
      await caja.retirar(cop);
      enTarjeta += cop;
      avisar(`Simulación: ${pesos(cop)} en la tarjeta.`);
    },
    comprar() {
      if (enTarjeta < COMPRA) return;
      enTarjeta -= COMPRA;
      avisar(`Simulación: pagó ${pesos(COMPRA)} en la tienda.`);
    },
  },
});
