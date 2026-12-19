// El pedido en curso, visto por la mamá: qué pasa ahora y qué puede tocar.
import { avisar, icono, limpio } from "./app";
import type { Pedido } from "./caja";
import { caja } from "./conexion";
import { faltan, pesos } from "./dinero";

export const cuenta = (p: Pedido) => `<b class="reloj" data-vence="${p.vence}">${faltan(p.vence)}</b>`;
const boton = (accion: string, id: number, texto: string, clase = "principal confirma") =>
  `<button class="${clase}" data-accion="${accion}" data-valor="${id}">${texto}</button>`;

const RECIBI = `${icono("✅")}Recibí`;

export function pedidoEnCurso(p: Pedido) {
  const tienda = limpio(p.tienda.nombre);
  const tarde = p.vence <= Date.now();
  let cuerpo: string;
  if (p.estado === "Disputa") {
    cuerpo = `<p>La comunidad está revisando su caso. Su plata sigue guardada.</p>`;
  } else if (p.tiendaOk) {
    cuerpo = `<p>${tienda} dice que ya le entregó. ¿Es verdad?</p>
      ${boton("recibi", p.id, RECIBI)}
      ${tarde ? `<p class="suave">Se acabó el tiempo para reclamar. La tienda ya puede cobrar.</p>`
        : `${boton("disputar", p.id, `${icono("✋")}Algo salió mal`, "alerta")}<p class="suave">Tiene ${cuenta(p)} para avisar.</p>`}`;
  } else if (tarde) {
    cuerpo = `<p>La tienda no alcanzó a atenderle.</p>${boton("recuperar", p.id, "Recuperar mi plata")}`;
  } else {
    cuerpo = `<p>Vaya a ${tienda} y muestre este pedido. Toque “Recibí” solo cuando tenga todo en la mano.</p>
      ${boton("recibi", p.id, RECIBI)}
      <p class="suave">Si no le atienden en ${cuenta(p)}, recupera su plata aquí mismo.</p>`;
  }
  return `<section class="tarjeta">
      <h2>Pedido ${p.id}${p.tipo ? `: ${p.tipo.toLowerCase()}` : ""}</h2>
      <p class="monto">${pesos(p.cop)}</p>${cuerpo}
    </section>`;
}

/** Cómo terminó el último pedido. */
export function ultimoCerrado(pedidos: Pedido[]) {
  const p = pedidos.at(-1);
  if (!p) return "";
  const texto = p.estado === "Entregado"
    ? `${icono("✅")}Listo, ${limpio(p.tienda.nombre)} recibió su pago de ${pesos(p.cop)}.`
    : `${icono("↩️")}Sus ${pesos(p.cop)} volvieron a su saldo.`;
  return `<p class="tarjeta bien"><span>${texto}</span></p>`;
}

export const accionesPedido = {
  recibi: (id: string) => caja.hacer("recibi", Number(id)),
  recuperar: (id: string) => caja.hacer("recuperar", Number(id)),
  async disputar(id: string) {
    await caja.hacer("disputar", Number(id));
    avisar("Avisamos a la comunidad. Su plata sigue guardada.");
  },
};
