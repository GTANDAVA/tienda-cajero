// La billetera de prueba de la mamá para un retiro: la página la crea, Varial la llena
// con una sola firma y ella misma paga a MoneyGram. Solo testnet, sin valor real.
import { Asset, BASE_FEE, Keypair, Memo, Operation, TransactionBuilder } from "@stellar/stellar-sdk";
import { RED, enviar, servidor } from "./cadena";
import { fondear } from "./varial";

const CLAVE = "tienda-cajero:billetera";
const MARGEN = 0.1; // cubre un cambio pequeño del dólar entre dos visitas

/** Cuánto USDC tiene, o null si la billetera todavía no existe en la red. */
async function saldo(cuenta: string, emisor: string): Promise<number | null> {
  const r = await fetch(`https://horizon-testnet.stellar.org/accounts/${cuenta}`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("La red de prueba no responde. Intente de nuevo.");
  const { balances } = (await r.json()) as { balances: { asset_code?: string; asset_issuer?: string; balance: string }[] };
  return Number(balances.find((b) => b.asset_code === "USDC" && b.asset_issuer === emisor)?.balance ?? 0);
}

/** Si un retiro quedó a medias, usa la misma billetera y no pide la plata dos veces. */
export async function prepararBilletera(usdc: number, emisor: string, clave = CLAVE, margen = MARGEN): Promise<Keypair> {
  const guardada = localStorage.getItem(clave);
  const mama = guardada ? Keypair.fromSecret(guardada) : Keypair.random();
  const tiene = await saldo(mama.publicKey(), emisor);
  if ((tiene ?? 0) >= usdc) return mama;
  localStorage.setItem(clave, mama.secret()); // antes de enviar: así la plata nunca se pierde
  await fondear(mama, tiene === null, usdc + margen - (tiene ?? 0), emisor);
  return mama;
}

/** Paga a MoneyGram o al banco. El memo es el número con el que reconocen el retiro. */
export async function pagarDesde(mama: Keypair, destino: string, monto: string, memo: string, emisor: string) {
  const tx = new TransactionBuilder(await servidor.getAccount(mama.publicKey()), { fee: BASE_FEE, networkPassphrase: RED })
    .addOperation(Operation.payment({ destination: destino, asset: new Asset("USDC", emisor), amount: monto }))
    .setTimeout(180);
  if (memo) tx.addMemo(Memo.id(memo));
  const lista = tx.build();
  lista.sign(mama);
  return enviar(lista);
}

/** Retiro terminado: el siguiente empieza con una billetera nueva. */
export const cerrarBilletera = (clave = CLAVE) => localStorage.removeItem(clave);
