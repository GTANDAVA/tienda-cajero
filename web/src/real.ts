// Pantalla aparte para mover plata de verdad: de TuCOP (Celo) a Varial (Stellar), con montos mínimos.
import { renderSVG } from "uqr";
import { avisar, limpio, refrescar, registrar } from "./app";
import { COPM } from "./cambio";
import { pesos } from "./dinero";
import { alcanza, cotizarEnvio, type Envio, esperarPermiso, permiso, revisarLlegada, seguirEnvio } from "./envio-real";
import { STELLAR_LIFI, USDC_STELLAR } from "./puentes";
import { direccionVarial } from "./varial";
import { Cancelado, conectarTucop, cuentaTucop, desconectarTucop, firmarEnTucop, hayWalletConnect } from "./wallet-connect";

const MONTOS = [4_000, 8_000];
let cop = 4_000;
let llegada = "";
let codigo: { uri: string; enlace: string } | null = null;
let envio: Envio | null = null;
let paso = "";
let hash = "";
let llego: { usdc: number; enlace: string } | null = null;

const corta = (d: string) => `${limpio(d.slice(0, 5))}…${limpio(d.slice(-4))}`;
const usdc = (n: number) => `${n.toFixed(2).replace(".", ",")} USDC`;

async function decir(texto: string) {
  paso = texto;
  await refrescar();
}

/** Jumper abre con todo escrito: moneda, monto, red y la cuenta de llegada. */
const jumper = () => "https://jumper.xyz/?" + new URLSearchParams({
  fromChain: "42220", fromToken: COPM, fromAmount: String(cop),
  toChain: STELLAR_LIFI, toToken: USDC_STELLAR, toAddress: llegada,
});

/** El camino que ya probamos: la persona envía USDC desde TuCOP, sin conectar la billetera. */
const layerswap = () => "https://layerswap.io/app?" + new URLSearchParams({
  from: "CELO_MAINNET", fromAsset: "USDC", to: "STELLAR_MAINNET", toAsset: "USDC",
  amount: "1", depositMethod: "deposit_address", ...(llegada ? { destAddress: llegada } : {}),
});

const pasoLlegada = () => llegada
  ? `<p>Llega a su Varial: <b>${corta(llegada)}</b></p><button data-accion="otra">Cambiar la cuenta</button>`
  : `<button class="principal" data-accion="varial">Usar mi Varial</button>
     <label>O pegue su dirección de Stellar<input id="llegada" autocomplete="off" spellcheck="false" placeholder="G…" /></label>
     <button data-accion="pegar">Usar esta dirección</button>`;

function pasoTucop() {
  if (!hayWalletConnect()) return `<p>En Jumper, toque <b>Connect</b> y <b>WalletConnect</b>. Escanee el código desde TuCOP: <b>Dapps conectadas</b>.</p>`;
  if (cuentaTucop()) return `<p>TuCOP conectado: <b>${corta(cuentaTucop())}</b></p><button data-accion="soltar">Desconectar</button>`;
  if (codigo) return `
    <p>En TuCOP, abra <b>Dapps conectadas</b> y escanee este código:</p>
    <div class="qr" role="img" aria-label="Código para conectar TuCOP">${renderSVG(codigo.uri, { border: 2 })}</div>
    <a class="seguir" href="${limpio(codigo.enlace)}">Estoy en el celular: abrir TuCOP</a>`;
  return `<button class="principal" data-accion="conectar">Conectar mi TuCOP</button>`;
}

const pasoPuente = () => {
  const montos = `<p><b>COPm</b> (Celo) → <b>USDC</b> (Stellar)</p>
    <div class="opciones">${MONTOS.map((m) =>
      `<button data-accion="monto" data-valor="${m}" aria-pressed="${m === cop}">${pesos(m)}</button>`).join("")}</div>`;
  if (!llegada) return montos + `<p class="suave">Primero diga a qué Varial llega.</p>`;
  if (!hayWalletConnect()) return `${montos}
    <a class="seguir" href="${limpio(jumper())}" target="_blank" rel="noreferrer">Hacer el puente en Jumper</a>
    <p class="suave">Antes de firmar, revise el monto y que la cuenta sea <b>${corta(llegada)}</b>.</p>`;
  if (!cuentaTucop()) return montos + `<p class="suave">Primero conecte su TuCOP.</p>`;
  return `${montos}
  ${envio ? `<p class="llega">Le llegan al menos <b>${usdc(envio.minimo)}</b> en unos ${Math.max(1, Math.ceil(envio.segundos))} segundos</p>
    <button class="principal" data-accion="enviar">Enviar ${pesos(cop)}</button>`
    : `<button class="principal" data-accion="precio">Ver cuánto llega</button>`}`;
};

const viaje = () => `
  <section class="tarjeta" role="status">
    <p><b>${limpio(paso)}</b></p>
    ${hash ? `<a class="seguir" href="https://celoscan.io/tx/${limpio(hash)}" target="_blank" rel="noreferrer">Ver la salida en Celo</a>` : ""}
    ${llego ? `<a class="seguir" href="${limpio(llego.enlace)}" target="_blank" rel="noreferrer">Ver la llegada en Stellar</a>` : ""}
  </section>`;

registrar({
  ruta: "real",
  nombre: "Envío real",
  oculta: true,
  pintar: async () => `
    <h1>De TuCOP a Varial</h1>
    <p class="suave con-plata"><b>Aquí se mueve plata real.</b> Usted firma en TuCOP; esta página nunca ve sus claves.</p>
    <p class="confianza"><span>✅ Ya lo hicimos con Jumper: salieron 4.393 COPm y llegaron 1,27 USDC en 10 segundos.
      <a href="https://stellar.expert/explorer/public/tx/ce25178a9bf88ec10fa8132905da3f3e52b84d8b755e472a359e54d6b5a701d2" target="_blank" rel="noreferrer">Ver la llegada en Stellar</a></span></p>
    ${paso ? viaje() : `<section class="tarjeta"><h2>1. Conecte su TuCOP</h2>${pasoTucop()}</section>
    <section class="tarjeta"><h2>2. ¿A qué Varial llega?</h2>${pasoLlegada()}</section>
    <section class="tarjeta"><h2>3. El puente</h2>${pasoPuente()}</section>`}
    ${paso ? "" : `<section class="confianza"><p>✅ <b>Otra opción, también probada: Layerswap.</b> Cambie a dólares (USDC) en TuCOP
      y envíelos a la dirección que da el puente. Salió 1 USDC y llegaron 0,967 a Varial.
      <a href="${limpio(layerswap())}" target="_blank" rel="noreferrer">Abrir Layerswap</a></p></section>`}
    <a class="enlace" href="#tucop">Volver</a>`,
  acciones: {
    async varial() {
      const cuenta = await direccionVarial();
      await revisarLlegada(cuenta);
      llegada = cuenta;
    },
    async pegar() {
      const cuenta = (document.getElementById("llegada") as HTMLInputElement).value.trim();
      await revisarLlegada(cuenta);
      llegada = cuenta;
    },
    otra() {
      llegada = "";
      envio = null;
    },
    async conectar() {
      const { uri, enlace, lista } = await conectarTucop();
      codigo = { uri, enlace };
      const fin = (texto: string) => {
        codigo = null;
        avisar(texto);
        void refrescar();
      };
      lista.then(() => fin("TuCOP conectado."), () => fin("TuCOP no aceptó la conexión. Pida un código nuevo."));
    },
    async soltar() {
      envio = null;
      await desconectarTucop();
    },
    monto(v) {
      cop = Number(v);
      envio = null;
    },
    async precio() {
      if (!(await alcanza(cuentaTucop(), cop))) throw new Error("No le alcanzan los pesos (COPm) en TuCOP.");
      envio = await cotizarEnvio(cop, cuentaTucop(), llegada);
    },
    async enviar() {
      const desde = cuentaTucop();
      const visto = envio;
      if (!desde || !visto) throw new Error("Vuelva a conectar TuCOP.");
      try {
        const falta = await permiso(desde, cop);
        if (falta) {
          await decir("Firma 1 de 2: acepte el permiso en TuCOP. Tenga la app abierta.");
          await firmarEnTucop(falta);
          await decir("Esperando el permiso en Celo…");
          await esperarPermiso(desde, cop);
        }
        const nuevo = await cotizarEnvio(cop, desde, llegada); // el precio vence: se pide otra vez antes de firmar
        if (nuevo.minimo < visto.minimo * 0.99) {
          envio = nuevo;
          throw new Error("El precio bajó. Mire el nuevo valor antes de enviar.");
        }
        await decir("Última firma: acepte el envío en TuCOP. Tenga la app abierta.");
        try {
          hash = await firmarEnTucop(nuevo.tx);
        } catch (e) {
          if (e instanceof Cancelado) throw e;
          paso = (e as Error).message; // pudo salir: no se ofrece repetir
          return;
        }
      } catch (e) {
        paso = "";
        throw e;
      }
      // Desde aquí la plata ya salió: la pantalla no ofrece repetir.
      await decir("Su plata va en camino a Stellar…");
      try {
        llego = await seguirEnvio(hash);
        paso = `Listo: llegaron ${usdc(llego.usdc)} a su Varial.`;
      } catch (e) {
        paso = e instanceof Error ? e.message : "Mire la transacción en Celo.";
      }
    },
  },
});
