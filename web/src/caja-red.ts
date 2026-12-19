// La caja de verdad: lee y mueve los pedidos del contrato en Stellar testnet.
import type { Caja, Estado, Pedido, Rol, Tienda } from "./caja";
import { leer } from "./cadena";
import { aPesos, aUnidades } from "./dinero";
import { crearCuenta, cuentaHuella, entrarConHuella, llamarConHuella } from "./huella";
import { cuentaVarial, entrarConVarial, llamarConVarial } from "./varial";

type PedidoRed = { clienta: string; tienda: string; usdc: bigint; cop: bigint; vence: bigint; estado: unknown; tienda_ok: boolean };
const MAXIMO = 200; // pedidos que se leen en la demo

/** El estado llega como texto, lista, objeto o número según la versión de la librería. */
function nombreEstado(e: unknown): Estado {
  const orden: Estado[] = ["Abierto", "Entregado", "Rechazado", "Vencido", "Disputa"];
  if (typeof e === "number") return orden[e];
  if (Array.isArray(e)) return e[0];
  return (typeof e === "object" && e ? (e as { tag: Estado }).tag : e) as Estado;
}

export function cajaRed(contrato: string, token: string, idTienda: string): Caja {
  const nombres = new Map<string, string>();
  const cerrados = new Map<number, Pedido>(); // un pedido cerrado ya no cambia

  async function tienda(id: string): Promise<Tienda> {
    if (!nombres.has(id)) nombres.set(id, (await leer<{ nombre: string }>(contrato, "tienda", { tienda: id }))?.nombre ?? "Tienda");
    return { id, nombre: nombres.get(id)! };
  }

  const duenas = new Map<number, string>(); // cuenta completa de cada clienta
  async function pedido(id: number): Promise<Pedido | null> {
    const p = await leer<PedidoRed>(contrato, "pedido", { id });
    if (!p) return null;
    duenas.set(id, p.clienta);
    return {
      id,
      clienta: `Clienta ${p.clienta.slice(-4)}`,
      tienda: await tienda(p.tienda),
      cop: Number(p.cop),
      vence: Number(p.vence) * 1000,
      estado: nombreEstado(p.estado),
      tiendaOk: p.tienda_ok,
    };
  }

  const cuentaDe = (rol: Rol) => (rol === "mama" ? cuentaHuella() : cuentaVarial());

  return {
    cinta: "Red de prueba: esta plata no es real",
    dentro: (rol) => !!cuentaDe(rol),
    entrar: (rol, nueva) => (rol === "tendero" ? entrarConVarial(token) : nueva ? crearCuenta() : entrarConHuella()),
    codigo: cuentaHuella,
    async saldo() {
      return aPesos((await leer<bigint>(token, "balance", { id: cuentaHuella() })) ?? 0n);
    },
    async tiendas() {
      const t = await leer<{ activa: boolean }>(contrato, "tienda", { tienda: idTienda });
      return t?.activa ? [await tienda(idTienda)] : [];
    },
    async pedidos(rol) {
      const lista: Pedido[] = [];
      for (let id = 0; id < MAXIMO; id++) {
        const p = cerrados.get(id) ?? (await pedido(id));
        if (!p) break;
        if (p.estado !== "Abierto" && p.estado !== "Disputa") cerrados.set(id, p);
        if ((rol === "mama" ? duenas.get(id) : p.tienda.id) === cuentaDe(rol)) lista.push(p);
      }
      return lista;
    },
    async pedir(tiendaId, cop) {
      await llamarConHuella(contrato, "pedir", { clienta: cuentaHuella(), tienda: tiendaId, usdc: aUnidades(cop), cop: BigInt(cop) });
    },
    async hacer(accion, id) {
      const deTienda = accion === "entregue" || accion === "rechazar" || accion === "cobrar";
      await (deTienda ? llamarConVarial : llamarConHuella)(contrato, accion, { id });
    },
    traer: async () => false, // el puente es simulado: el saldo real no cambia
    retirar: async () => false, // MoneyGram es simulado: el saldo real no cambia
  };
}
