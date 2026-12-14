import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EstadoGeneral } from '../socios/socio.model';
import { PuestoFiltros, PuestoRequest, PuestoResponse } from './puesto.model';

const PUESTOS_URL = 'http://localhost:8080/api/puestos';

@Injectable({
  providedIn: 'root',
})
export class PuestoService {
  private readonly http = inject(HttpClient);

  listar(filtros?: PuestoFiltros): Observable<PuestoResponse[]> {
    let params = new HttpParams();

    if (filtros?.estado) {
      params = params.set('estado', filtros.estado);
    }
    if (filtros?.tipoPropietario) {
      params = params.set('tipoPropietario', filtros.tipoPropietario);
    }
    if (filtros?.socioId) {
      params = params.set('socioId', filtros.socioId.toString());
    }

    return this.http.get<PuestoResponse[]>(PUESTOS_URL, { params });
  }

  obtenerPorId(id: number): Observable<PuestoResponse> {
    return this.http.get<PuestoResponse>(`${PUESTOS_URL}/${id}`);
  }

  registrar(request: PuestoRequest): Observable<PuestoResponse> {
    return this.http.post<PuestoResponse>(PUESTOS_URL, request);
  }

  actualizar(id: number, request: PuestoRequest): Observable<PuestoResponse> {
    return this.http.put<PuestoResponse>(`${PUESTOS_URL}/${id}`, request);
  }

  cambiarEstado(id: number, estado: EstadoGeneral): Observable<PuestoResponse> {
    const params = new HttpParams().set('estado', estado);
    return this.http.patch<PuestoResponse>(`${PUESTOS_URL}/${id}/estado`, null, { params });
  }
}
