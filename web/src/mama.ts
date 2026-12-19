// Pantalla de la mamá: su saldo en pesos y el pedido en tres toques.
import { avisar, icono, limpio, registrar } from "./app";
import { type Tipo, vivo } from "./caja";
import { caja } from "./conexion";
import { pesos } from "./dinero";
import { accionesPedido, pedidoEnCurso, ultimoCerrado } from "./pedido";

const DIBUJOS: Record<Tipo, string> = { Efectivo: "💵", Mercado: "🛒" };
const MONTOS = [2_000, 5_000, 10_000];
let cop = 5_000;
let tipo: Tipo = "Efectivo";
let tienda = "";

const opcion = (accion: string, valor: string, texto: string, elegida: boolean, dibujo = "", apagada = false) =>
  `<button data-accion="${accion}" data-valor="${limpio(valor)}" aria-pressed="${elegida}"${apagada ? " disabled" : ""}>${dibujo && icono(dibujo)}${limpio(texto)}</button>`;

async function formulario(saldo: number) {
  const tiendas = await caja.tiendas();
  if (!tiendas.some((t) => t.id === tienda)) tienda = tiendas[0]?.id ?? "";
  return `
    <section class="tarjeta">
      <div><h2>¿Cuánto necesita?</h2><div class="opciones">
        ${MONTOS.map((m) => opcion("monto", String(m), pesos(m), m === cop, "", m > saldo)).join("")}</div></div>
      <div><h2>¿Cómo lo quiere?</h2><div class="opciones">
        ${(["Efectivo", "Mercado"] as Tipo[]).map((t) => opcion("tipo", t, t, t === tipo, DIBUJOS[t])).join("")}</div></div>
      <div><h2>¿En qué tienda?</h2><div class="opciones">
        ${tiendas.map((t) => opcion("tienda", t.id, t.nombre, t.id === tienda, "🏪")).join("") || "<p>No hay tiendas aliadas abiertas.</p>"}</div></div>
      <button class="principal" data-accion="pedir"${cop > saldo || !tienda ? " disabled" : ""}>Pedir ${pesos(cop)}</button>
      ${cop > saldo ? `<p class="suave">No le alcanza el saldo para este monto.</p>` : ""}
    </section>
    <p class="confianza">${icono("🔒")}<span>Su plata queda guardada hasta que usted diga “Recibí”.</span></p>`;
}

registrar({
  ruta: "mama",
  nombre: icono("🌺") + "Mamá",
  async pintar() {
    if (!caja.dentro("mama"))
      return `<h1>Hola</h1><p>Su huella es su llave. Nadie más puede mover su plata.</p>
        <button class="principal" data-accion="entrar">${icono("👆")}Entrar con mi huella</button>
        <button data-accion="crear">Es mi primera vez</button>`;
    const [saldo, pedidos] = await Promise.all([caja.saldo(), caja.pedidos("mama")]);
    const enCurso = pedidos.filter(vivo).at(-1);
    return `<h1>Hola, Doña Marta</h1>
      <section class="saldo"><span class="etiqueta">Su saldo</span><strong>${pesos(saldo)}</strong></section>
      ${enCurso ? pedidoEnCurso(enCurso) : ultimoCerrado(pedidos) + (await formulario(saldo))}`;
  },
  acciones: {
    entrar: () => caja.entrar("mama"),
    crear: () => caja.entrar("mama", true),
    monto: (v) => void (cop = Number(v)),
    tipo: (v) => void (tipo = v as Tipo),
    tienda: (v) => void (tienda = v),
    async pedir() {
      await caja.pedir(tienda, cop, tipo);
      avisar("Pedido enviado. Ya puede ir a la tienda.");
    },
    ...accionesPedido,
  },
});
