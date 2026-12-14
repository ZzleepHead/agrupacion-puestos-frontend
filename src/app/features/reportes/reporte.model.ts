import { DeudaResponse } from '../deudas/deuda.model';
import { PagoResponse } from '../pagos/pago.model';

export interface ResumenMotivoCajaResponse {
  motivoCobroId: number;
  motivoCobroNombre: string;
  cantidadItems: number;
  montoTotal: number;
}

export interface CajaDiariaResponse {
  fecha: string;
  totalPagos: number;
  totalItemsCobrados: number;
  montoTotalRecaudado: number;
  resumenPorMotivo: ResumenMotivoCajaResponse[];
  pagos: PagoResponse[];
}

export interface DeudaSocioResumenResponse {
  socioId: number;
  documento: string;
  nombresApellidos: string;
  totalDeudas: number;
  totalItemsPendientes: number;
  montoTotalEmitido: number;
  montoTotalPagado: number;
  montoTotalPendiente: number;
  deudas: DeudaResponse[];
}
