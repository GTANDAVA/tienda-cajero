// El guichet de prueba de MoneyGram, dentro de una ventana de la página.
// Recibe USDC de prueba de Circle y entrega un número de referencia de práctica.
import { cerrarBilletera, pagarDesde, prepararBilletera } from "./billetera";

const SDK = "https://playground.xramps.moneygram.com/sdk/index.global.js";
export const USDC_PRUEBA = "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";

type Cobro = { to: string; amount: string; asset?: string; memo?: string | number; issuer?: string; requiredNetwork?: string };
type Guichet = { open(): void; destroy(): void };
declare global {
  interface Window {
    RampsSDK?: { createRamps(opciones: Record<string, unknown>): Guichet };
  }
}

/** Una mamá de Envigado inventada: ningún dato es de una persona real. */
const FICTICIA = {
  firstName: "Marta",
  lastName: "Prueba",
  dateOfBirth: "1980-01-15",
  email: "marta.prueba@example.com",
  phoneCountryDialCode: "+57",
  phone: "2145550100",
  addressLine1: "Calle 32a Sur",
  city: "Envigado",
  postalCode: "055422",
  countryCode: "COL",
  idType: "PAS", // pasaporte
  idNumber: "AY345FE",
  idIssueCountry: "COL",
};

function cargar() {
  if (window.RampsSDK) return Promise.resolve();
  return new Promise<void>((listo, mal) => {
    const s = Object.assign(document.createElement("script"), { src: SDK, onload: () => listo() });
    s.onerror = () => {
      s.remove();
      mal(new Error("MoneyGram no respondió. Intente de nuevo."));
    };
    document.head.append(s);
  });
}

async function abrirSesion(cuenta: string) {
  const r = await fetch("/api/moneygram", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cuenta }),
  });
  const s = (await r.json()) as { sesion: string; direccion: string; error?: string };
  if (!r.ok) throw new Error(s.error ?? "MoneyGram no abrió la sesión.");
  return s;
}

/** Revisa lo que pide MoneyGram antes de pagar: solo la moneda de prueba y el monto que la persona eligió. */
async function enviarUsdc(mama: Awaited<ReturnType<typeof prepararBilletera>>, usdc: number, c: Cobro) {
  if (c.requiredNetwork !== "testnet" || (c.asset ?? "USDC") !== "USDC" || (c.issuer ?? USDC_PRUEBA) !== USDC_PRUEBA)
    throw new Error("MoneyGram pidió una moneda que no es de prueba.");
  if (Number(c.amount) !== usdc) throw new Error("MoneyGram pidió otro monto.");
  const memo = String(c.memo ?? "").trim();
  if (memo && !/^\d+$/.test(memo)) throw new Error("El número de control de MoneyGram no es válido.");
  return pagarDesde(mama, c.to, c.amount, memo, USDC_PRUEBA);
}

/** Abre el guichet y responde con el número de referencia, o vacío si la persona lo cierra. */
export async function retirarEnGuichet(usdc: number): Promise<string> {
  const mama = await prepararBilletera(usdc, USDC_PRUEBA);
  const cuenta = mama.publicKey();
  const [s] = await Promise.all([abrirSesion(cuenta), cargar()]);
  const ventana = document.createElement("dialog");
  ventana.className = "guichet";
  ventana.innerHTML = `<button type="button">Cerrar</button><div></div>`;
  document.body.append(ventana);
  let referencia = "";
  const guichet = window.RampsSDK!.createRamps({
    container: ventana.querySelector("div"),
    sessionToken: s.sesion,
    widgetUrl: s.direccion,
    mode: "off-ramp",
    wallet: { address: cuenta, chain: "stellar", asset: "USDC", walletType: "non-custodial", displayName: "Tienda-Cajero" },
    transaction: { type: "off-ramp", amount: usdc, destinationCountry: "COL", destinationCurrency: "COP" },
    customer: FICTICIA,
    onSignTransaction: (c: Cobro) => enviarUsdc(mama, usdc, c),
    onComplete: (t: { referenceNumber?: string }) => {
      referencia = t?.referenceNumber ?? "";
      cerrarBilletera();
    },
    onClose: () => ventana.close(),
  });
  try {
    return await new Promise<string>((listo) => {
      ventana.addEventListener("close", () => listo(referencia));
      ventana.querySelector("button")!.addEventListener("click", () => ventana.close());
      ventana.showModal();
      guichet.open();
    });
  } finally {
    guichet.destroy();
    ventana.remove();
  }
}
