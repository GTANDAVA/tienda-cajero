// Transferir a un banco con el ancla de prueba oficial de Stellar (SEP-10 y SEP-24).
// El pago en testnet es de verdad; el banco, la cuenta y la persona son inventados.
import { type Keypair, Transaction, WebAuth } from "@stellar/stellar-sdk";
import { cerrarBilletera, pagarDesde, prepararBilletera } from "./billetera";
import { RED } from "./cadena";
import { USDC_PRUEBA } from "./guichet";

const DOMINIO = "testanchor.stellar.org";
const ANCLA = `https://${DOMINIO}`;
const FIRMANTE = "GCHLHDBOKG2JWMJQBTLSL5XG6NO7ESXI2TAQKZXCXWXB5WI2X6W233PR"; // llave pública del ancla
const CLAVE = "tienda-cajero:billetera-banco"; // aparte de la de MoneyGram

type Traslado = {
  status: string;
  amount_in?: string;
  amount_in_asset?: string;
  withdraw_anchor_account?: string;
  withdraw_memo?: string;
  withdraw_memo_type?: string;
};
export type Transferencia = { hash: string; llego: boolean };
/** Un trámite listo: falta llenar la ficha en la ventana del banco. */
export type Tramite = { usdc: string; abrir: () => Promise<Transferencia> };

async function pedir<T>(ruta: string, opciones: RequestInit = {}): Promise<T> {
  const r = await fetch(ANCLA + ruta, { ...opciones, signal: AbortSignal.timeout(15_000) }).catch(() => null);
  if (!r?.ok) throw new Error("El banco de prueba no responde. Intente de nuevo.");
  return r.json();
}
const enviar = (datos: unknown, permiso = {}): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json", ...permiso },
  body: JSON.stringify(datos),
});

/** Demuestra que la billetera es suya. El reto se revisa antes de firmarlo y nunca se envía a la red. */
async function entrar(mama: Keypair) {
  const { transaction } = await pedir<{ transaction: string }>(`/auth?account=${mama.publicKey()}&home_domain=${DOMINIO}`);
  const reto = WebAuth.readChallengeTx(transaction, FIRMANTE, RED, DOMINIO, DOMINIO);
  if (reto.clientAccountID !== mama.publicKey()) throw new Error("El banco de prueba respondió con otra cuenta.");
  const tx = new Transaction(transaction, RED);
  tx.sign(mama);
  const { token } = await pedir<{ token: string }>("/auth", enviar({ transaction: tx.toXDR() }));
  return { Authorization: `Bearer ${token}` };
}

/** Pregunta cada dos segundos hasta que el banco llegue a ese estado, o responde null si se acaba la espera. */
async function esperar(id: string, permiso: HeadersInit, estado: string, veces: number, sigue = () => true) {
  for (let i = 0; i < veces; i++) {
    const abierta = sigue(); // se mira antes de preguntar: así no se pierde la última respuesta
    const { transaction: t } = await pedir<{ transaction: Traslado }>(`/sep24/transaction?id=${id}`, { headers: permiso });
    if (t.status === estado) return t;
    if (["error", "expired", "refunded"].includes(t.status)) throw new Error("El banco de prueba no aceptó la transferencia.");
    if (!abierta) return null;
    await new Promise((listo) => setTimeout(listo, 2000));
  }
  return null;
}

/** Varial firma una vez para llenar la billetera de la mamá; ella misma abre el trámite en el banco. */
export async function prepararTransferencia(monto: number): Promise<Tramite> {
  const usdc = monto.toFixed(2);
  const mama = await prepararBilletera(Number(usdc), USDC_PRUEBA, CLAVE, 0);
  const permiso = await entrar(mama);
  const { id, url } = await pedir<{ id: string; url: string }>("/sep24/transactions/withdraw/interactive",
    enviar({ asset_code: "USDC", asset_issuer: USDC_PRUEBA, account: mama.publicKey(), amount: usdc, lang: "es" }, permiso));
  const { protocol, hostname } = new URL(url);
  if (protocol !== "https:" || !hostname.endsWith(".stellar.org")) throw new Error("La ventana del banco no es de Stellar.");

  return {
    usdc,
    async abrir() {
      const ventana = window.open("", "banco", "width=460,height=760"); // en el mismo toque, o el navegador la bloquea
      if (!ventana) throw new Error("Permita las ventanas emergentes y vuelva a intentar.");
      ventana.opener = null;
      ventana.location.href = url;
      const t = await esperar(id, permiso, "pending_user_transfer_start", 150, () => !ventana.closed);
      if (!t) throw new Error("Cerró el banco sin terminar. Su plata de prueba no se movió.");
      // Antes de pagar: misma moneda de prueba, mismo monto y un número de control válido.
      if (t.amount_in_asset !== `stellar:USDC:${USDC_PRUEBA}` || Number(t.amount_in) !== Number(usdc))
        throw new Error(`En el banco el monto debe ser ${usdc}. No se pagó nada.`);
      if (!t.withdraw_anchor_account || t.withdraw_memo_type !== "id" || !/^\d+$/.test(t.withdraw_memo ?? ""))
        throw new Error("Falta el número de control del banco de prueba.");
      const hash = await pagarDesde(mama, t.withdraw_anchor_account, usdc, t.withdraw_memo!, USDC_PRUEBA);
      cerrarBilletera(CLAVE);
      const fin = await esperar(id, permiso, "completed", 15).catch(() => null); // el pago ya salió: nunca se repite
      return { hash, llego: !!fin };
    },
  };
}
