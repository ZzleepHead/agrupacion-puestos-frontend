import { TipoPropietario } from '../puestos/puesto.model';

export type EstadoDeuda = 'PENDIENTE' | 'PAGADA' | 'ANULADA';
export type EstadoItemDeuda = 'PENDIENTE' | 'PAGADO' | string;

export interface ItemDeudaResponse {
  id: number;
  motivoCobroId: number;
  motivoCobroNombre: string;
  monto: number;
  estado: EstadoItemDeuda;
  pagoId: number | null;
}

export interface DeudaResponse {
  id: number;
  puestoId: number;
  puestoCorrelativo: string;
  puestoNombreModulo: string;
  socioId: number | null;
  socioNombresApellidos: string | null;
  fechaEmision: string;
  estado: EstadoDeuda;
  montoTotal: number;
  montoPendiente: number;
  items: ItemDeudaResponse[];
}

export interface ItemDeudaRequest {
  motivoCobroId: number;
  monto: number;
}

export interface DeudaRequest {
  puestoId: number;
  items: ItemDeudaRequest[];
}

export interface DeudaMasivaRequest {
  tipoPropietario?: TipoPropietario | null;
  puestoIds?: number[] | null;
  items: ItemDeudaRequest[];
}

export interface CargaMasivaResponse {
  totalDeudasGeneradas: number;
  totalItemsGenerados: number;
  montoTotalGenerado: number;
  deudas: DeudaResponse[];
}

export interface DeudaFiltros {
  puestoId?: number | null;
  socioId?: number | null;
  estado?: EstadoDeuda | '';
}
