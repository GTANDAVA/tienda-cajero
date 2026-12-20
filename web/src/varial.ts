// El tendero entra y firma con la extensión Varial.
import { getAddress, getNetworkDetails, isConnected, requestAccess, signTransaction } from "@stellar/varial-sdk";
import { Asset, BASE_FEE, type Keypair, Operation, type Transaction, TransactionBuilder } from "@stellar/stellar-sdk";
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

async function firmar(tx: Transaction, tambien?: Keypair) {
  const r = await signTransaction(tx.toXDR(), { networkPassphrase: RED, address: cuenta });
  revisar(r.error);
  const firmada = TransactionBuilder.fromXDR(r.signedTxXdr, RED);
  if (tambien) firmada.sign(tambien);
  return enviar(firmada);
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

/** Solo lee la dirección pública, sin firmar. Sirve en cualquier red. */
export async function direccionVarial() {
  if (!(await isConnected()).isConnected) throw new Error("Varial funciona en el computador. Aquí puede pegar su dirección.");
  const r = await requestAccess();
  revisar(r.error);
  return r.address;
}

async function conectar() {
  if (!(await isConnected()).isConnected) throw new Error("Varial funciona en el computador, con su extensión instalada.");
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

/** Llena la billetera de la mamá. Si es nueva, la misma firma la abre y acepta USDC: pasa todo o nada. */
export async function fondear(mama: Keypair, nueva: boolean, monto: number, emisor: string, reserva = 0) {
  await conectar();
  const tiene = await aceptarMoneda("USDC", emisor);
  if (tiene < monto) throw new Error(`Faltan USDC de prueba en Varial: tiene ${tiene} y necesita ${monto.toFixed(2)}.`);
  if (tiene - monto < reserva)
    throw new Error(`Varial tiene ${tiene} USDC y ${reserva} están guardados para el retiro en MoneyGram.`);
  const usdc = new Asset("USDC", emisor);
  const destination = mama.publicKey();
  const tx = new TransactionBuilder(await servidor.getAccount(cuenta), { fee: BASE_FEE, networkPassphrase: RED });
  if (nueva) {
    tx.addOperation(Operation.createAccount({ destination, startingBalance: "2" }));
    tx.addOperation(Operation.changeTrust({ asset: usdc, source: destination }));
  }
  tx.addOperation(Operation.payment({ destination, asset: usdc, amount: monto.toFixed(2) }));
  return firmar(tx.setTimeout(180).build(), nueva ? mama : undefined);
}

/** Paga XLM de prueba con una firma. Si la cuenta es nueva, la red de prueba la llena gratis. */
export async function pagarXlm(destination: string, amount: string) {
  await conectar();
  const r = await fetch(`https://horizon-testnet.stellar.org/accounts/${cuenta}`);
  if (r.status === 404 && !(await fetch(`https://friendbot.stellar.org/?addr=${cuenta}`)).ok)
    throw new Error("La red de prueba no responde. Intente de nuevo.");
  const tx = new TransactionBuilder(await servidor.getAccount(cuenta), { fee: BASE_FEE, networkPassphrase: RED })
    .addOperation(Operation.payment({ destination, asset: Asset.native(), amount }))
    .setTimeout(180)
    .build();
  return firmar(tx);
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
