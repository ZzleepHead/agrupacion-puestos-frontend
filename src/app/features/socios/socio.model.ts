export type EstadoGeneral = 'ACTIVO' | 'INACTIVO';

export interface SocioResponse {
  id: number;
  documento: string;
  nombresApellidos: string;
  telefono: string;
  estado: EstadoGeneral;
  fechaRegistro: string;
}

export interface SocioRequest {
  documento: string;
  nombresApellidos: string;
  telefono: string;
}
