import { EstadoGeneral } from '../socios/socio.model';

export type TipoPropietario = 'SOCIO' | 'ASOCIACION';

export interface PuestoResponse {
  id: number;
  correlativo: string;
  nombreModulo: string;
  tipoPropietario: TipoPropietario;
  socioId: number | null;
  socioDocumento: string | null;
  socioNombresApellidos: string | null;
  estado: EstadoGeneral;
  fechaRegistro: string;
}

export interface PuestoRequest {
  correlativo: string;
  nombreModulo: string;
  tipoPropietario: TipoPropietario;
  socioId: number | null;
  estado?: EstadoGeneral;
}

export interface PuestoFiltros {
  estado?: EstadoGeneral | '';
  tipoPropietario?: TipoPropietario | '';
  socioId?: number | null;
}
