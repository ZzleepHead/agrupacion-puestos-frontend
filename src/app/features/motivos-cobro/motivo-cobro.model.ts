import { EstadoGeneral } from '../socios/socio.model';

export interface MotivoCobroResponse {
  id: number;
  nombre: string;
  descripcion: string | null;
  montoSugerido: number;
  estado: EstadoGeneral;
}

export interface MotivoCobroRequest {
  nombre: string;
  descripcion: string | null;
  montoSugerido: number;
  estado?: EstadoGeneral;
}
