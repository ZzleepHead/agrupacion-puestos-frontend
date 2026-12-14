import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PagoRequest, PagoResponse } from './pago.model';

const PAGOS_URL = 'http://localhost:8080/api/pagos';

@Injectable({
  providedIn: 'root',
})
export class PagoService {
  private readonly http = inject(HttpClient);

  listar(): Observable<PagoResponse[]> {
    return this.http.get<PagoResponse[]>(PAGOS_URL);
  }

  obtenerPorId(id: number): Observable<PagoResponse> {
    return this.http.get<PagoResponse>(`${PAGOS_URL}/${id}`);
  }

  registrar(request: PagoRequest): Observable<PagoResponse> {
    return this.http.post<PagoResponse>(PAGOS_URL, request);
  }
}
