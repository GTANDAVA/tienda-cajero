// Entrar y firmar con la huella (passkey). La llave nunca sale del celular.
import { startAuthentication, startRegistration, type AuthenticatorTransportFuture } from "@simplewebauthn/browser";
import { Operation, TransactionBuilder } from "@stellar/stellar-sdk";
import { IndexedDBStorage } from "passkey-kit/storage";
import { PasskeyClient, PasskeyKit, type PasskeyKitConfig } from "passkey-kit";
import { RED, RPC_URL, enviarPagado, pagador, preparar } from "./cadena";

const WASM_CUENTA = "97ce047884106b1c6c3bb40b8973cc48db1c4dad95c9e20462bf2c701daa764e"; // Passkey Kit, testnet
const LLAVE = "tienda-cajero:llave";
const ORIGEN = "tienda-cajero:llave-origen";

// Recordamos si la llave vive en este aparato: así no se abre por error la ventana "usa su celular".
const webAuthn: NonNullable<PasskeyKitConfig["WebAuthn"]> = {
  async startRegistration({ optionsJSON }) {
    // Con el celular, el navegador muestra directo el código QR.
    const celular = optionsJSON.authenticatorSelection?.authenticatorAttachment === "cross-platform";
    const r = await startRegistration({ optionsJSON: celular ? { ...optionsJSON, hints: ["hybrid"] } : optionsJSON });
    const origen: AuthenticatorTransportFuture[] = r.authenticatorAttachment === "platform" ? ["internal"] : (r.response.transports ?? []);
    localStorage.setItem(ORIGEN, JSON.stringify({ id: r.id, origen }));
    return r;
  },
  async startAuthentication({ optionsJSON }) {
    const { id, origen } = JSON.parse(localStorage.getItem(ORIGEN) ?? "{}");
    const allowCredentials = optionsJSON.allowCredentials?.map((c) => (c.id === id && origen?.length ? { ...c, transports: origen } : c));
    return startAuthentication({ optionsJSON: { ...optionsJSON, ...(allowCredentials ? { allowCredentials } : {}) } });
  },
};

const kit = new PasskeyKit({ rpcUrl: RPC_URL, networkPassphrase: RED, walletWasmHash: WASM_CUENTA, storage: new IndexedDBStorage(), WebAuthn: webAuthn });
let cuenta = "";
export const cuentaHuella = () => cuenta;

async function conHuella<T>(paso: () => Promise<T>, creando = false): Promise<T> {
  try {
    return await paso();
  } catch (e) {
    const texto = `${(e as Error)?.name} ${(e as Error)?.message}`;
    // Si el computador no guarda la llave (por ejemplo, Windows Hello falla), se propone el celular.
    if (creando && /registration failed|NotAllowed|InvalidState|NotSupported|abort|Unknown/i.test(texto))
      throw new Error("Este computador no guardó la llave. Toque «Usar mi celular».");
    if (/NotAllowed|abort|authentication failed/i.test(texto)) throw new Error("No se leyó la huella. Intente de nuevo.");
    throw e;
  }
}

/** Primera vez: crea la llave y la cuenta. Con el celular, la llave queda en el teléfono (código QR). */
export async function crearCuenta(celular = false) {
  await pagador();
  const nueva = await conHuella(
    () =>
      kit.createWallet("Mano a Mano", "Mi cuenta Mano a Mano", {
        authenticatorSelection: {
          residentKey: "required",
          userVerification: "required",
          ...(celular ? { authenticatorAttachment: "cross-platform" as const } : {}),
        },
      }),
    true,
  );
  const tx = TransactionBuilder.fromXDR(nueva.signedTx, RED);
  const op = tx.operations[0] as Operation.InvokeHostFunction;
  const hash = await enviarPagado(op.func, op.auth ?? []);
  await kit.confirmWalletCreation(nueva, hash);
  kit.wallet = new PasskeyClient({ contractId: nueva.contractId, rpcUrl: RPC_URL, networkPassphrase: RED });
  kit.keyId = nueva.keyIdBase64;
  localStorage.setItem(LLAVE, nueva.keyIdBase64);
  cuenta = nueva.contractId;
}

export async function entrarConHuella() {
  const keyId = localStorage.getItem(LLAVE);
  const c = await conHuella(() => kit.connectWallet(keyId ? { keyId } : {}));
  localStorage.setItem(LLAVE, c.keyIdBase64);
  cuenta = c.contractId;
}

/** Una acción en el contrato, autorizada con la huella. */
export async function llamarConHuella(contrato: string, fn: string, args: Record<string, unknown>) {
  const kp = await pagador();
  const tx = await preparar(contrato, fn, args, kp.publicKey());
  await conHuella(() => kit.sign(tx));
  const op = tx.built!.operations[0] as Operation.InvokeHostFunction;
  return enviarPagado(op.func, op.auth ?? []);
}
