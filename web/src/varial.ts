// El tendero entra y firma con la extensión Varial.
import { getAddress, getNetworkDetails, isConnected, requestAccess, signTransaction } from "@stellar/varial-sdk";
import { Asset, BASE_FEE, Memo, Operation, type Transaction, TransactionBuilder } from "@stellar/stellar-sdk";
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

/** La primera vez, la cuenta debe aceptar la moneda para poder recibirla. Responde cuánto tiene. */
async function aceptarMoneda(codigo: string, emisor: string) {
  const r = await fetch(`https://horizon-testnet.stellar.org/accounts/${cuenta}`);
  if (r.status === 404) throw new Error("Esta cuenta todavía no existe en la red de prueba.");
  if (!r.ok) throw new Error("La red de prueba no responde. Intente de nuevo.");
  const { balances } = (await r.json()) as { balances: { asset_code?: string; asset_issuer?: string; balance: string }[] };
  const ya = balances.find((b) => b.asset_code === codigo && b.asset_issuer === emisor);
  if (ya) return Number(ya.balance);
  const tx = new TransactionBuilder(await servidor.getAccount(cuenta), { fee: BASE_FEE, networkPassphrase: RED })
    .addOperation(Operation.changeTrust({ asset: new Asset(codigo, emisor) }))
    .setTimeout(120)
    .build();
  await firmar(tx);
  return 0;
}

async function conectar() {
  if (!(await isConnected()).isConnected) throw new Error("Instale la extensión Varial para continuar.");
  const r = await requestAccess();
  revisar(r.error);
  await enPrueba();
  cuenta = r.address;
}

export async function entrarConVarial(token: string) {
  await conectar();
  try {
    const [codigo, emisor] = ((await leer<string>(token, "name")) ?? "").split(":");
    if (emisor) await aceptarMoneda(codigo, emisor); // solo las monedas clásicas lo piden
  } catch (e) {
    cuenta = "";
    throw e;
  }
}

/** Conecta Varial y revisa que haya plata de prueba suficiente. Responde la cuenta. */
export async function entrarConMoneda(codigo: string, emisor: string, necesita: number) {
  await conectar();
  const tiene = await aceptarMoneda(codigo, emisor);
  if (tiene < necesita) throw new Error(`Faltan ${codigo} de prueba: tiene ${tiene} y necesita ${necesita}. Pídalos en faucet.circle.com.`);
  return cuenta;
}

/** Envía USDC de prueba. El memo es el número con el que se reconoce el retiro. */
export async function pagar(destino: string, monto: string, memo: string, emisor: string) {
  await enPrueba();
  const tx = new TransactionBuilder(await servidor.getAccount(cuenta), { fee: BASE_FEE, networkPassphrase: RED })
    .addOperation(Operation.payment({ destination: destino, asset: new Asset("USDC", emisor), amount: monto }))
    .setTimeout(180);
  if (memo) tx.addMemo(Memo.id(memo));
  return firmar(tx.build());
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
