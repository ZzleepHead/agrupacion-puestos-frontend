export interface ItemPagadoResponse {
  itemDeudaId: number;
  deudaId: number;
  puestoId: number;
  puestoCorrelativo: string;
  motivoCobroNombre: string;
  montoPagado: number;
  estadoItem: string;
}

export interface PagoResponse {
  id: number;
  fechaPago: string;
  montoTotal: number;
  usuarioId: number;
  usuarioUsername: string;
  usuarioNombreCompleto: string;
  cantidadItemsPagados: number;
  itemsPagados: ItemPagadoResponse[];
}

export interface PagoRequest {
  itemDeudaIds: number[];
}
