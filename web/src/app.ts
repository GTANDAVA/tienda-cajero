// Marco de la página: un menú, una pantalla a la vez y botones con data-accion.
import { faltan } from "./dinero";

export type Pantalla = {
  ruta: string;
  nombre: string;
  oculta?: boolean; // no sale en el menú, pero su dirección funciona
  pintar: () => Promise<string>;
  acciones: Record<string, (valor: string) => unknown>;
};

const pantallas: Pantalla[] = [];
export const registrar = (p: Pantalla) => void pantallas.push(p);

const $ = (id: string) => document.getElementById(id)!;
const actual = () => pantallas.find((p) => `#${p.ruta}` === location.hash) ?? pantallas.find((p) => !p.oculta)!;

/** Los nombres pueden venir de afuera: nunca se pintan como HTML. */
export const limpio = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Dibujo al lado de la palabra; los lectores de pantalla solo leen la palabra. */
export const icono = (dibujo: string) => `<span class="icono" aria-hidden="true">${dibujo}</span> `;

let reloj = 0;
export function avisar(texto: string) {
  $("aviso").textContent = texto;
  $("aviso").hidden = false;
  clearTimeout(reloj);
  reloj = window.setTimeout(() => ($("aviso").hidden = true), 5000);
}

let turno = 0;
let pintado = "";
export async function refrescar() {
  const p = actual();
  const mio = ++turno;
  let html: string;
  try {
    html = await p.pintar();
  } catch {
    html = `<h1>Sin conexión</h1><p>No pudimos leer sus datos. Lo intentamos otra vez en unos segundos.</p>`;
  }
  if (mio !== turno) return; // ya hay una versión más nueva en camino
  $("menu").innerHTML = pantallas
    .filter((x) => !x.oculta)
    .map((x) => `<a href="#${x.ruta}"${x === p ? ' aria-current="page"' : ""}>${x.nombre}</a>`)
    .join("");
  if (html === pintado) return; // sin cambios: no se pierde el foco ni el toque
  pintado = html;
  $("pantalla").innerHTML = html;
}

let ocupado = false;
async function tocar(boton: HTMLButtonElement) {
  const accion = actual().acciones[boton.dataset.accion!];
  if (!accion || ocupado) return; // un solo toque a la vez: nunca se paga dos veces
  ocupado = true;
  boton.disabled = true;
  try {
    await accion(boton.dataset.valor ?? "");
  } catch (e) {
    avisar(e instanceof Error ? e.message : "Algo falló. Intente de nuevo.");
  } finally {
    ocupado = false;
    pintado = "";
    await refrescar();
  }
}

function segundo() {
  for (const el of document.querySelectorAll<HTMLElement>("[data-vence]")) {
    const vence = Number(el.dataset.vence);
    el.textContent = faltan(vence);
    if (vence <= Date.now() && !ocupado) void refrescar();
  }
}

export function iniciar(cinta: string) {
  $("cinta").textContent = cinta;
  $("cinta").hidden = !cinta;
  $("pantalla").addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-accion]");
    if (b) void tocar(b);
  });
  addEventListener("hashchange", () => void refrescar());
  addEventListener("storage", () => void refrescar()); // la otra pestaña cambió un pedido
  setInterval(segundo, 1000);
  setInterval(() => !ocupado && void refrescar(), 6000);
  void refrescar();
}
