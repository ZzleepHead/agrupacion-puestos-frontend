import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EstadoGeneral } from '../socios/socio.model';
import { MotivoCobroRequest, MotivoCobroResponse } from './motivo-cobro.model';

const MOTIVOS_COBRO_URL = 'http://localhost:8080/api/motivos-cobro';

@Injectable({
  providedIn: 'root',
})
export class MotivoCobroService {
  private readonly http = inject(HttpClient);

  listar(estado?: EstadoGeneral | ''): Observable<MotivoCobroResponse[]> {
    let params = new HttpParams();
    if (estado) {
      params = params.set('estado', estado);
    }
    return this.http.get<MotivoCobroResponse[]>(MOTIVOS_COBRO_URL, { params });
  }

  obtenerPorId(id: number): Observable<MotivoCobroResponse> {
    return this.http.get<MotivoCobroResponse>(`${MOTIVOS_COBRO_URL}/${id}`);
  }

  registrar(request: MotivoCobroRequest): Observable<MotivoCobroResponse> {
    return this.http.post<MotivoCobroResponse>(MOTIVOS_COBRO_URL, request);
  }

  actualizar(id: number, request: MotivoCobroRequest): Observable<MotivoCobroResponse> {
    return this.http.put<MotivoCobroResponse>(`${MOTIVOS_COBRO_URL}/${id}`, request);
  }

  cambiarEstado(id: number, estado: EstadoGeneral): Observable<MotivoCobroResponse> {
    const params = new HttpParams().set('estado', estado);
    return this.http.patch<MotivoCobroResponse>(`${MOTIVOS_COBRO_URL}/${id}/estado`, null, {
      params,
    });
  }
}
