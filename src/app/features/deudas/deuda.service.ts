import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  CargaMasivaResponse,
  DeudaFiltros,
  DeudaMasivaRequest,
  DeudaRequest,
  DeudaResponse,
} from './deuda.model';

const DEUDAS_URL = 'http://localhost:8080/api/deudas';

@Injectable({
  providedIn: 'root',
})
export class DeudaService {
  private readonly http = inject(HttpClient);

  listar(filtros?: DeudaFiltros): Observable<DeudaResponse[]> {
    let params = new HttpParams();

    if (filtros?.puestoId) {
      params = params.set('puestoId', filtros.puestoId.toString());
    }
    if (filtros?.socioId) {
      params = params.set('socioId', filtros.socioId.toString());
    }
    if (filtros?.estado) {
      params = params.set('estado', filtros.estado);
    }

    return this.http.get<DeudaResponse[]>(DEUDAS_URL, { params });
  }

  obtenerPorId(id: number): Observable<DeudaResponse> {
    return this.http.get<DeudaResponse>(`${DEUDAS_URL}/${id}`);
  }

  registrar(request: DeudaRequest): Observable<DeudaResponse> {
    return this.http.post<DeudaResponse>(DEUDAS_URL, request);
  }

  generarMasiva(request: DeudaMasivaRequest): Observable<CargaMasivaResponse> {
    return this.http.post<CargaMasivaResponse>(`${DEUDAS_URL}/masiva`, request);
  }
}
