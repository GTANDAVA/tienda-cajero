// Pantalla del tendero: pedidos por atender y pagos por cobrar.
import { avisar, icono, limpio, registrar } from "./app";
import { type Pedido, vivo } from "./caja";
import { caja, enlaceDemo } from "./conexion";
import { pesos } from "./dinero";
import { cuenta } from "./pedido";

function tarjeta(p: Pedido) {
  const tarde = p.vence <= Date.now();
  const b = (accion: string, texto: string, clase: string) =>
    `<button class="${clase}" data-accion="${accion}" data-valor="${p.id}">${texto}</button>`;
  let cuerpo: string;
  if (p.estado === "Disputa") cuerpo = `<p>La clienta reclamó. La comunidad va a decidir.</p>`;
  else if (p.tiendaOk && tarde) cuerpo = b("cobrar", `${icono("💰")}Cobrar ${pesos(p.cop)}`, "principal confirma");
  else if (p.tiendaOk) cuerpo = `<p>Esperando que la clienta confirme. Si no responde, cobra en ${cuenta(p)}.</p>`;
  else if (tarde) cuerpo = `<p>Se acabó el tiempo. No entregue este pedido.</p>`;
  else
    cuerpo = `${b("entregue", `${icono("🤝")}Entregué`, "principal confirma")}${b("rechazar", "No tengo efectivo", "alerta")}
      <p class="suave">Tiene ${cuenta(p)} para atender.</p>`;
  return `<section class="tarjeta">
      <h2>Pedido ${p.id}: ${limpio(p.clienta)}</h2>
      <p class="monto">${pesos(p.cop)}</p>
      ${p.tipo ? `<p>Quiere ${icono(p.tipo === "Mercado" ? "🛒" : "💵")}<b>${p.tipo.toLowerCase()}</b>.</p>` : ""}${cuerpo}
    </section>`;
}

registrar({
  ruta: "tendero",
  oculta: true,
  nombre: icono("🏪") + "Tendero",
  async pintar() {
    if (!caja.dentro("tendero"))
      return `<h1>Hola, vecino</h1><p>Entre con la cuenta de su tienda para ver los pedidos.</p>
        <button class="principal" data-accion="entrar">Entrar a mi tienda</button>
        ${enlaceDemo("tendero")}`;
    const pedidos = await caja.pedidos("tendero");
    const abiertos = pedidos.filter(vivo).reverse();
    const ganado = pedidos.filter((p) => p.estado === "Entregado").reduce((s, p) => s + p.cop, 0);
    return `<h1>Pedidos de su tienda</h1>
      <section class="saldo"><span class="etiqueta">Ya cobró</span><strong>${pesos(ganado)}</strong></section>
      ${abiertos.map(tarjeta).join("") || `<p class="tarjeta">No hay pedidos por ahora. Esta página se actualiza sola.</p>`}`;
  },
  acciones: {
    entrar: () => caja.entrar("tendero"),
    async entregue(id) {
      await caja.hacer("entregue", Number(id));
      avisar("Anotado. Pídale a la clienta que toque “Recibí”.");
    },
    async rechazar(id) {
      await caja.hacer("rechazar", Number(id));
      avisar("La plata volvió a la clienta.");
    },
    async cobrar(id) {
      await caja.hacer("cobrar", Number(id));
      avisar("Listo, recibió su pago.");
    },
  },
});
