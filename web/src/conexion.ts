// Elige de dónde salen los datos: el contrato publicado o la demostración.
import type { Caja } from "./caja";
import { cajaDemo } from "./caja-demo";

const { VITE_CONTRATO: contrato, VITE_TOKEN: token, VITE_TIENDA: tienda } = import.meta.env;

/** Las librerías de la red solo se descargan cuando hay un contrato. */
export const caja: Caja =
  contrato && token && tienda ? (await import("./caja-red")).cajaRed(contrato, token, tienda) : cajaDemo;
