import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EstadoGeneral, SocioRequest, SocioResponse } from './socio.model';

const SOCIOS_URL = 'http://localhost:8080/api/socios';

@Injectable({
  providedIn: 'root',
})
export class SocioService {
  private readonly http = inject(HttpClient);

  listar(estado?: EstadoGeneral | ''): Observable<SocioResponse[]> {
    let params = new HttpParams();
    if (estado) {
      params = params.set('estado', estado);
    }
    return this.http.get<SocioResponse[]>(SOCIOS_URL, { params });
  }

  obtenerPorId(id: number): Observable<SocioResponse> {
    return this.http.get<SocioResponse>(`${SOCIOS_URL}/${id}`);
  }

  registrar(request: SocioRequest): Observable<SocioResponse> {
    return this.http.post<SocioResponse>(SOCIOS_URL, request);
  }

  actualizar(id: number, request: SocioRequest): Observable<SocioResponse> {
    return this.http.put<SocioResponse>(`${SOCIOS_URL}/${id}`, request);
  }

  cambiarEstado(id: number, estado: EstadoGeneral): Observable<SocioResponse> {
    const params = new HttpParams().set('estado', estado);
    return this.http.patch<SocioResponse>(`${SOCIOS_URL}/${id}/estado`, null, { params });
  }
}
