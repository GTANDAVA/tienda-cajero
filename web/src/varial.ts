// El tendero entra y firma con la extensión Varial.
import { getAddress, getNetworkDetails, isConnected, requestAccess, signTransaction } from "@stellar/varial-sdk";
import { Asset, BASE_FEE, Operation, type Transaction, TransactionBuilder } from "@stellar/stellar-sdk";
import { RED, ajustar, enviar, leer, preparar, servidor } from "./cadena";

let cuenta = "";
export const cuentaVarial = () => cuenta;

const revisar = (e?: { message: string }) => {
  if (e) throw new Error(/declin|reject/i.test(e.message) ? "Canceló la firma en Varial." : "Varial no respondió. Intente de nuevo.");
};

async function enPrueba() {
  const n = await getNetworkDetails();
  revisar(n.error);
  if (n.networkPassphrase !== RED) throw new Error("Cambie Varial a la red Test Net y vuelva a intentar.");
}

async function firmar(tx: Transaction) {
  const r = await signTransaction(tx.toXDR(), { networkPassphrase: RED, address: cuenta });
  revisar(r.error);
  return enviar(TransactionBuilder.fromXDR(r.signedTxXdr, RED));
}

/** La primera vez, la cuenta de la tienda debe aceptar la moneda para poder recibir pagos. */
async function aceptarMoneda(token: string) {
  const [codigo, emisor] = ((await leer<string>(token, "name")) ?? "").split(":");
  if (!emisor) return; // no es una moneda clásica: no hace falta
  const r = await fetch(`https://horizon-testnet.stellar.org/accounts/${cuenta}`);
  if (r.status === 404) throw new Error("Esta cuenta todavía no existe en la red de prueba.");
  if (!r.ok) throw new Error("La red de prueba no responde. Intente de nuevo.");
  const { balances } = (await r.json()) as { balances: { asset_code?: string; asset_issuer?: string }[] };
  if (balances.some((b) => b.asset_code === codigo && b.asset_issuer === emisor)) return;
  const tx = new TransactionBuilder(await servidor.getAccount(cuenta), { fee: BASE_FEE, networkPassphrase: RED })
    .addOperation(Operation.changeTrust({ asset: new Asset(codigo, emisor) }))
    .setTimeout(120)
    .build();
  await firmar(tx);
}

export async function entrarConVarial(token: string) {
  if (!(await isConnected()).isConnected) throw new Error("Instale la extensión Varial para entrar a su tienda.");
  const r = await requestAccess();
  revisar(r.error);
  await enPrueba();
  cuenta = r.address;
  try {
    await aceptarMoneda(token);
  } catch (e) {
    cuenta = "";
    throw e;
  }
}

/** Una acción en el contrato, firmada por la cuenta de la tienda. */
export async function llamarConVarial(contrato: string, fn: string, args: Record<string, unknown>) {
  await enPrueba();
  const ahora = await getAddress();
  if (ahora.address && ahora.address !== cuenta) throw new Error("Varial está en otra cuenta. Vuelva a la de su tienda.");
  const borrador = await preparar(contrato, fn, args, cuenta);
  const { func } = borrador.built!.operations[0] as Operation.InvokeHostFunction;
  const tx = new TransactionBuilder(await servidor.getAccount(cuenta), { fee: BASE_FEE, networkPassphrase: RED })
    .addOperation(Operation.invokeHostFunction({ func, auth: [] }))
    .setTimeout(120)
    .build();
  return firmar(await ajustar(tx));
}
