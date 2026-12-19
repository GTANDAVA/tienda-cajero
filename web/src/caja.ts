// Lo que las pantallas pueden hacer, sin saber si hablan con la demostración o con el contrato.

export type Rol = "mama" | "tendero";
export type Tipo = "Efectivo" | "Mercado";
export type Estado = "Abierto" | "Entregado" | "Rechazado" | "Vencido" | "Disputa";
export type Accion = "recibi" | "rechazar" | "recuperar" | "entregue" | "cobrar" | "disputar";
export type Tienda = { id: string; nombre: string };

export type Pedido = {
  id: number;
  clienta: string; // alias, nunca el nombre real
  tienda: Tienda;
  cop: number;
  tipo?: Tipo;
  vence: number; // milisegundos
  estado: Estado;
  tiendaOk: boolean;
};

export interface Caja {
  cinta: string;
  dentro(rol: Rol): boolean;
  entrar(rol: Rol, nueva?: boolean): Promise<void>;
  /** Código de la cuenta de la clienta, para que otra persona le envíe plata. */
  codigo?(): string;
  saldo(): Promise<number>;
  tiendas(): Promise<Tienda[]>;
  pedidos(rol: Rol): Promise<Pedido[]>;
  pedir(tienda: string, cop: number, tipo: Tipo): Promise<void>;
  hacer(accion: Accion, id: number): Promise<void>;
  /** Trae plata de TuCOP. Responde si el saldo cambió de verdad. */
  traer(cop: number): Promise<boolean>;
  /** Cambia saldo por billetes en MoneyGram. Responde si el saldo cambió de verdad. */
  retirar(cop: number): Promise<boolean>;
}

/** Un pedido sigue vivo mientras la plata está guardada. */
export const vivo = (p: Pedido) => p.estado === "Abierto" || p.estado === "Disputa";
