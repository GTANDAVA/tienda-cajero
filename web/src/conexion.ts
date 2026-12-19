// Elige de dónde salen los datos: el contrato publicado o la demostración.
import type { Caja } from "./caja";
import { cajaDemo } from "./caja-demo";

const { VITE_CONTRATO: contrato, VITE_TOKEN: token, VITE_TIENDA: tienda } = import.meta.env;

/** Con ?demo en la dirección, cualquiera prueba la página sin cuenta ni huella. */
const pideDemo = new URLSearchParams(location.search).has("demo");

/** Las librerías de la red solo se descargan cuando hay un contrato. */
export const caja: Caja =
  contrato && token && tienda && !pideDemo ? (await import("./caja-red")).cajaRed(contrato, token, tienda) : cajaDemo;

/** Enlace para la pantalla de entrada: abre la misma pantalla con datos ficticios. */
export const enlaceDemo = (ruta: string) =>
  `<a class="enlace" href="?demo#${ruta}">Probar sin cuenta, con datos ficticios</a>`;
