import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CajaDiariaResponse, DeudaSocioResumenResponse } from './reporte.model';

const REPORTES_URL = 'http://localhost:8080/api/reportes';

@Injectable({
  providedIn: 'root',
})
export class ReporteService {
  private readonly http = inject(HttpClient);

  obtenerCajaDiaria(fecha?: string): Observable<CajaDiariaResponse> {
    let params = new HttpParams();
    if (fecha) {
      params = params.set('fecha', fecha);
    }
    return this.http.get<CajaDiariaResponse>(`${REPORTES_URL}/caja-diaria`, { params });
  }

  obtenerDeudasPorSocio(socioId?: number | null): Observable<DeudaSocioResumenResponse[]> {
    let params = new HttpParams();
    if (socioId !== null && socioId !== undefined) {
      params = params.set('socioId', String(socioId));
    }
    return this.http.get<DeudaSocioResumenResponse[]>(`${REPORTES_URL}/deudas-por-socio`, {
      params,
    });
  }
}
