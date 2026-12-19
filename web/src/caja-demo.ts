// Demostración sin red: las mismas reglas del contrato, con datos ficticios guardados en el navegador.
// Abre la mamá en una pestaña y el tendero en otra: comparten los pedidos.
import type { Accion, Caja, Pedido } from "./caja";

type Datos = { saldo: number; pedidos: Pedido[] };
const CLAVE = "tienda-cajero:demo";
const PLAZO = Number(import.meta.env.VITE_PLAZO_DEMO || 900) * 1000;
const ROSA = { id: "rosa", nombre: "Tienda Doña Rosa" };

function leer(): Datos {
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE) ?? "");
    if (Array.isArray(d.pedidos)) return d;
  } catch {
    // primera visita
  }
  return { saldo: 12_000, pedidos: [] };
}
const guardar = (d: Datos) => localStorage.setItem(CLAVE, JSON.stringify(d));

/** Cambia el pedido como lo haría el contrato. Responde si la plata vuelve a la clienta. */
function aplicar(p: Pedido, accion: Accion, ahora: number): boolean {
  if (p.estado !== "Abierto") throw new Error("Este pedido ya está cerrado.");
  const tarde = ahora >= p.vence;
  switch (accion) {
    case "recibi":
      p.estado = "Entregado";
      return false;
    case "rechazar":
      p.estado = "Rechazado";
      return true;
    case "entregue":
      if (p.tiendaOk) throw new Error("Ya marcó este pedido.");
      if (tarde) throw new Error("Se acabó el tiempo de este pedido.");
      p.tiendaOk = true;
      p.vence = ahora + PLAZO;
      return false;
    case "cobrar":
      if (!p.tiendaOk || !tarde) throw new Error("Todavía no puede cobrar.");
      p.estado = "Entregado";
      return false;
    case "disputar":
      if (!p.tiendaOk || tarde) throw new Error("Ya no se puede reclamar este pedido.");
      p.estado = "Disputa";
      return false;
    case "recuperar":
      if (p.tiendaOk || !tarde) throw new Error("Todavía no puede recuperar su plata.");
      p.estado = "Vencido";
      return true;
  }
}

export const cajaDemo: Caja = {
  cinta: "Demostración con datos ficticios",
  dentro: () => true,
  entrar: async () => {},
  saldo: async () => leer().saldo,
  tiendas: async () => [ROSA],
  pedidos: async () => leer().pedidos,
  async pedir(_tienda, cop, tipo) {
    const d = leer();
    if (cop > d.saldo) throw new Error("No le alcanza el saldo.");
    d.saldo -= cop;
    d.pedidos.push({
      id: d.pedidos.length + 1,
      clienta: "Doña Marta",
      tienda: ROSA,
      cop,
      tipo,
      vence: Date.now() + PLAZO,
      estado: "Abierto",
      tiendaOk: false,
    });
    guardar(d);
  },
  async hacer(accion, id) {
    const d = leer();
    const p = d.pedidos.find((x) => x.id === id);
    if (!p) throw new Error("No encontramos ese pedido.");
    if (aplicar(p, accion, Date.now())) d.saldo += p.cop;
    guardar(d);
  },
  async traer(cop) {
    const d = leer();
    d.saldo += cop;
    guardar(d);
    return true;
  },
  async retirar(cop) {
    const d = leer();
    if (cop > d.saldo) throw new Error("No le alcanza el saldo. Primero traiga plata de TuCOP.");
    d.saldo -= cop;
    guardar(d);
    return true;
  },
};
