// Conecta la billetera TuCOP con WalletConnect. La página pide; la firma siempre se hace en el celular.
import { CELO } from "./cambio";

type Cliente = Awaited<ReturnType<(typeof import("@walletconnect/sign-client"))["SignClient"]["init"]>>;

const PROYECTO = import.meta.env.VITE_WALLETCONNECT ?? ""; // identificador público, no es una clave secreta
const RED = `eip155:${CELO.id}`;
const ENLACE = "https://tucop.xyz/wc?uri="; // abre TuCOP si la página está en el mismo celular

export type Transaccion = { to: string; data: string; value: string };
export const hayWalletConnect = () => PROYECTO !== "";

let cliente: Promise<Cliente> | undefined;
let sesion = "";
let cuenta = "";
export const cuentaTucop = () => cuenta;

function abrir() {
  cliente ??= import("@walletconnect/sign-client").then(async ({ SignClient }) => {
    const c = await SignClient.init({
      projectId: PROYECTO,
      metadata: { name: "Mano a Mano", description: "Su plata de TuCOP, en billetes.", url: location.origin, icons: [] },
    });
    c.on("session_delete", olvidar);
    c.on("session_expire", olvidar);
    return c;
  });
  cliente.catch(() => (cliente = undefined)); // si falla, el siguiente toque vuelve a intentar
  return cliente;
}

function olvidar() {
  sesion = "";
  cuenta = "";
}

/** WalletConnect reintenta sin avisar: después de 20 segundos, la página lo dice. */
const conLimite = <T>(p: Promise<T>) => Promise.race([p, new Promise<never>((_, no) =>
  setTimeout(() => no(new Error("WalletConnect no responde. Puede usar el puente sin conectar.")), 20_000))]);

/** Entrega el código para escanear y una promesa que termina cuando TuCOP acepta. */
export async function conectarTucop() {
  const { uri, approval } = await conLimite(abrir().then((c) => c.connect({
    optionalNamespaces: {
      eip155: { chains: [RED], methods: ["eth_sendTransaction"], events: ["accountsChanged", "chainChanged"] },
    },
  })));
  if (!uri) throw new Error("No se pudo crear el código. Intente de nuevo.");
  const lista = approval().then((s) => {
    const enCelo = s.namespaces.eip155?.accounts.find((a) => a.startsWith(`${RED}:`));
    if (!enCelo) throw new Error("Esa billetera no abrió una cuenta en la red Celo.");
    sesion = s.topic;
    cuenta = enCelo.split(":")[2];
  });
  return { uri, enlace: ENLACE + encodeURIComponent(uri), lista };
}

export async function desconectarTucop() {
  const topic = sesion;
  olvidar();
  if (topic) await (await abrir()).disconnect({ topic, reason: { code: 6000, message: "La persona cerró la conexión." } });
}

/** La persona dijo que no: es seguro volver a intentar. */
export class Cancelado extends Error {}

/** Le pide a TuCOP que firme y envíe. Devuelve el número de la transacción en Celo. */
export async function firmarEnTucop(tx: Transaccion): Promise<string> {
  const pedido = (await abrir()).request<string>({
    topic: sesion,
    chainId: RED,
    request: { method: "eth_sendTransaction", params: [{ from: cuenta, ...tx }] },
  });
  const hash = await pedido.catch((e: { message?: string }) => {
    if (/reject|denied|cancel/i.test(e?.message ?? "")) throw new Cancelado("Canceló la firma en TuCOP.");
    throw new Error("TuCOP no confirmó. Revise su saldo en TuCOP antes de repetir.");
  });
  if (!/^0x[0-9a-f]{64}$/i.test(hash)) throw new Error("TuCOP respondió algo raro. Revise su saldo antes de repetir.");
  return hash;
}
