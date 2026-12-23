// Usar la plata sin sacar billetes: transferirla a un banco o enviarla a una alcancía tipo Decaf.
import type { Tramite } from "./ancla";
import { avisar, icono, refrescar, registrar } from "./app";
import { caja, enlaceDemo, enRed, pideDemo } from "./conexion";
import { pesos } from "./dinero";
import { dolarHoy } from "./rutas";

const MONTOS = [4_000, 5_000, 6_000];
const COMPRA = 2_000;
const MINIMO_NEQUI = 10; // USDC, según la ayuda de Decaf
const EJEMPLO = 40_000;
/** Lo que la app Decaf ya ofrece, según su ayuda (20/12/2026). Aquí solo se muestra: nada está conectado. */
const EN_DECAF = [
  ["👤", "Enviar a un usuario Decaf", "Con su nombre de usuario"],
  ["🌱", "Ahorrar con rendimiento", "Tiene riesgo: puede perder plata"],
  ["🇺🇸", "Recibir dólares", "Con una cuenta en USD a su nombre"],
  ["🏪", "Pagar en comercios Decaf", "En los que reciben USDC"],
];
type Uso = "banco" | "decaf";

let uso: Uso = "banco";
let cop = 4_000;
let recibo: { cop: number; hash: string; llego: boolean } | null = null;
let tramite: Tramite | null = null;
let esperando = false;
let enviado: { cop: number; hash: string } | null = null;
let nequi = false; // muestra el ejemplo de Nequi
let dolar = 0;
let huella = false; // en internet, con lector de huella: pagos de prueba firmados por la persona
let cuenta = "";
let enDecaf: number | null = null; // pesos en la alcancía; null es "todavía no se sabe"

if (!enRed && !pideDemo && window.PublicKeyCredential)
  void PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
    .then((hay) => {
      huella = hay;
      if (hay) void refrescar();
    })
    .catch(() => {});

/** Firma con la huella o con Varial, o simula si el aparato no la tiene. Responde el número del pago. */
async function pagar(cop: number, firma: string) {
  if (!huella) {
    await caja.retirar(cop); // baja el saldo ficticio
    return "";
  }
  if ((await caja.saldo()) < cop) throw new Error("No le alcanza el saldo. Primero traiga plata de TuCOP.");
  const { pagarConHuella, pagarConVarial } = await import("./pago-huella");
  const hash = await (firma === "varial" ? pagarConVarial : pagarConHuella)(cop);
  await caja.retirar(cop).catch(() => {}); // el pago ya salió: nunca se repite
  return hash;
}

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

const llave = () => localStorage.getItem("tienda-cajero:llave");
/** El botón de pagar; antes, la primera vez, la cuenta con huella. */
const principal = (accion: string, texto: string) => {
  if (!huella) return `<button class="principal" data-accion="${accion}">${texto}</button>`;
  const tiene = !!llave();
  const boton = cuenta
    ? `<button class="principal" data-accion="${accion}">${icono("👆")}${texto}</button>`
    : `<button class="principal" data-accion="cuenta" data-valor="${tiene ? "" : "nueva"}">${icono("👆")}${tiene ? "Entrar con mi huella" : "Activar mi huella"}</button>`;
  return `<div class="firma">${boton}<button class="otra" data-accion="${accion}" data-valor="varial">o firmar con Varial</button></div>
  ${tiene && !cuenta ? `<button data-accion="cuenta" data-valor="nueva">Crear una cuenta nueva</button>` : ""}
  ${cuenta ? "" : `<button class="otra" data-accion="cuenta" data-valor="celular">${icono("📱")}Usar mi celular</button>`}`;
};
const aviso = () => `Pago de prueba en Stellar: ${cop / 1_000} XLM sin valor, a una cuenta de demostración. No llega plata a una cuenta real.`;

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
  <p class="llega" role="status"><b>${pesos(recibo.cop)}</b><br>${recibo.llego ? (huella ? "Llegaron a la cuenta de demostración." : "El banco de prueba los recibió.") : "Van en camino al banco de prueba."}</p>
  ${recibo.hash ? `<a class="seguir" href="https://stellar.expert/explorer/testnet/tx/${recibo.hash}" target="_blank" rel="noreferrer">Ver la prueba del pago</a>` : ""}
  <button data-accion="otra">Hacer otra transferencia</button>` : `
  <div>
    <h2>Banco de Prueba</h2>
    <p>Marta Prueba<br>Cuenta de ahorros •••• 3456</p>
  </div>
  ${montos()}
  ${principal("transferir", `Transferir ${pesos(cop)}`)}
  <p class="suave">${huella ? aviso() : enRed ? "El pago en Stellar es de prueba. No llega plata a una cuenta real." : "Es una simulación: no llega plata a una cuenta real."}</p>`;

const decaf = () => `
  <div>
    <h2>Enviar a mi Decaf</h2>
    <p class="suave">${huella ? aviso() : enRed ? "El pago en Stellar es de prueba, a una cuenta de demostración." : "Es una simulación."}</p>
  </div>
  ${enviado ? `<p class="llega" role="status"><b>${pesos(enviado.cop)}</b><br>llegaron a su Decaf de demostración.</p>
    ${enviado.hash ? `<a class="seguir" href="https://stellar.expert/explorer/testnet/tx/${enviado.hash}" target="_blank" rel="noreferrer">Ver la prueba del pago</a>` : ""}` : ""}
  ${montos()}
  ${principal("decaf", `Enviar ${pesos(cop)}`)}
  <div class="simulado">
    <h2>Mi Decaf <span class="etiqueta">simulado</span></h2>
    <div class="plastico">
      <span class="pronto">Tarjeta Visa virtual <em>próximamente</em></span>
      <strong>${enDecaf === null ? "…" : pesos(enDecaf)}</strong>
      <span>•••• •••• •••• 0000<br>MARTA PRUEBA</span>
    </div>
    <button data-accion="comprar"${(enDecaf ?? 0) < COMPRA ? " disabled" : ""}>Pagar ${pesos(COMPRA)} en la tienda</button>
    ${nequi ? `<p class="llega" role="status">Ejemplo: <b>${pesos(EJEMPLO)}</b><br>irían a Nequi •••• 0000. Nada se movió.</p>` : ""}
    <button data-accion="nequi">Retirar a Nequi</button>
    <p class="suave">Nequi: mínimo ${MINIMO_NEQUI} USDC${dolar ? `, unos ${pesos(Math.ceil((MINIMO_NEQUI * dolar) / 100) * 100)}` : ""}.
      Esta página no está conectada con Decaf, Visa ni Nequi.</p>
    <h2>En la app Decaf también puede</h2>
    <div class="posible">${EN_DECAF.map(([dibujo, que, como]) =>
      `<button disabled>${icono(dibujo)}<span>${que}<small>${como}</small></span><em>simulado</em></button>`).join("")}</div>
    <p class="suave">Estos servicios son de Decaf. Aquí no se pueden usar todavía.
      <a href="https://intercom.help/decaf/en/" target="_blank" rel="noreferrer">Ver la ayuda de Decaf (en inglés)</a></p>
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
    ${enRed || huella ? enlaceDemo("pagar") : ""}`,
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
    async cuenta(v) {
      const [{ abrirCuenta }, { cuentaHuella }] = await Promise.all([import("./pago-huella"), import("./huella")]);
      avisar(v === "celular" ? "Escanee el código QR con su celular." : "Un momento. Toque el lector cuando se lo pida.");
      await abrirCuenta(v ?? "");
      cuenta = cuentaHuella();
      avisar("Listo. Su huella ya es su llave.");
    },
    async transferir(v) {
      // Con Varial, también en internet: el formulario del banco de prueba de Stellar (SEP-24).
      if (enRed || v === "varial") {
        const [{ prepararTransferencia }, dolar] = await Promise.all([import("./ancla"), dolarHoy()]);
        tramite = await prepararTransferencia(Math.ceil((cop / dolar) * 100) / 100);
        return;
      }
      recibo = { cop, hash: await pagar(cop, v), llego: true };
      avisar(recibo.hash ? "Listo. Stellar confirmó el pago de prueba." : "Listo. Transferencia simulada.");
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
    async decaf(v) {
      let hash = "";
      if (enRed) {
        const [{ enviarADecaf }, { USDC_PRUEBA }] = await Promise.all([import("./billetera"), import("./guichet")]);
        dolar = await dolarHoy();
        hash = await enviarADecaf(Math.ceil((cop / dolar) * 100) / 100, USDC_PRUEBA);
        await leerDecaf().catch(() => {}); // el pago ya salió: un corte aquí no lo repite
      } else {
        hash = await pagar(cop, v);
        enDecaf = (enDecaf ?? 0) + cop;
      }
      enviado = { cop, hash };
      avisar(hash ? "Listo. Stellar confirmó el pago de prueba." : "Listo. Envío simulado.");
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
