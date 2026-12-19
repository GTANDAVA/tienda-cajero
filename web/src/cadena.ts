// Conexión con Stellar testnet. La clienta solo firma su permiso con la huella:
// una cuenta de prueba, creada en este navegador, paga el costo de la red.
import { BASE_FEE, Keypair, Networks, Operation, type Transaction, TransactionBuilder, contract, rpc, type xdr } from "@stellar/stellar-sdk";

export const RPC_URL = "https://soroban-testnet.stellar.org";
export const RED = Networks.TESTNET;
export const servidor = new rpc.Server(RPC_URL);

const CLAVE = "tienda-cajero:pagador";

/** Cuenta de prueba que paga la red (solo testnet, sin valor real). */
export async function pagador(): Promise<Keypair> {
  const guardada = localStorage.getItem(CLAVE);
  const kp = guardada ? Keypair.fromSecret(guardada) : Keypair.random();
  if (!guardada) localStorage.setItem(CLAVE, kp.secret());
  try {
    await servidor.getAccount(kp.publicKey());
  } catch {
    const r = await fetch(`https://friendbot.stellar.org/?addr=${kp.publicKey()}`);
    if (!r.ok) throw new Error("La red de prueba no responde. Intente de nuevo.");
  }
  return kp;
}

const clientes = new Map<string, Promise<contract.Client>>();

/** Cliente que lee las funciones directamente del contrato publicado. */
function cliente(contractId: string, publicKey?: string) {
  const clave = `${contractId}:${publicKey ?? ""}`;
  let c = clientes.get(clave);
  if (!c) {
    c = contract.Client.from({ contractId, rpcUrl: RPC_URL, networkPassphrase: RED, ...(publicKey ? { publicKey } : {}) });
    clientes.set(clave, c);
    c.catch(() => clientes.delete(clave)); // tras un corte de red, se intenta otra vez
  }
  return c;
}

type Args = Record<string, unknown>;

/** Prepara una llamada (simulada, sin enviar). */
export async function preparar(contrato: string, fn: string, args: Args, origen?: string) {
  const c = (await cliente(contrato, origen)) as unknown as Record<string, (a: Args) => Promise<contract.AssembledTransaction<any>>>;
  return c[fn](args);
}

/** Lee un dato del contrato. Responde null si el contrato dice que no existe. */
export async function leer<T>(contrato: string, fn: string, args: Args = {}): Promise<T | null> {
  const r = (await preparar(contrato, fn, args)).result;
  if (r && typeof r === "object" && "isOk" in r) return r.isOk() ? (r.unwrap() as T) : null;
  return (r ?? null) as T | null;
}

/** Simula de nuevo con las firmas y deja un margen en el costo de la red. */
export async function ajustar(tx: Transaction): Promise<Transaction> {
  const sim = await servidor.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) throw new Error("La red no aceptó la operación. Actualice e intente de nuevo.");
  const costo = ((BigInt(sim.minResourceFee) * 3n) / 2n).toString();
  sim.minResourceFee = costo;
  sim.transactionData.setResourceFee(costo);
  return rpc.assembleTransaction(tx, sim).build();
}

/** Envía una llamada ya autorizada; el pagador cubre el costo. */
export async function enviarPagado(func: xdr.HostFunction, auth: xdr.SorobanAuthorizationEntry[]) {
  const kp = await pagador();
  const tx = new TransactionBuilder(await servidor.getAccount(kp.publicKey()), { fee: BASE_FEE, networkPassphrase: RED })
    .addOperation(Operation.invokeHostFunction({ func, auth }))
    .setTimeout(60)
    .build();
  const lista = await ajustar(tx);
  lista.sign(kp);
  return enviar(lista);
}

/** Envía y espera la confirmación. */
export async function enviar(tx: Parameters<typeof servidor.sendTransaction>[0]) {
  const { hash, status } = await servidor.sendTransaction(tx);
  if (status === "ERROR") throw new Error("La red rechazó la operación. Intente de nuevo.");
  for (let i = 0; i < 30; i++) {
    const r = await servidor.getTransaction(hash);
    if (r.status === "SUCCESS") return hash;
    if (r.status === "FAILED") throw new Error("La operación no pasó. Su plata no se movió.");
    await new Promise((listo) => setTimeout(listo, 1500));
  }
  throw new Error("La red está lenta. Actualice en un momento para ver el resultado.");
}
