import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { LoginRequest, LoginResponse, SesionUsuario } from '../models/auth.model';

const STORAGE_KEY = 'agrupacion_sesion';
const API_URL = 'http://localhost:8080/api';

interface JwtPayload {
  sub?: string;
  rol?: string;
  role?: string;
  exp?: number;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly sesionSignal = signal<SesionUsuario | null>(this.leerSesionInicial());

  readonly sesion = this.sesionSignal.asReadonly();
  readonly isLoggedIn = computed(() => this.sesionSignal() !== null && !this.tokenExpirado());
  readonly rol = computed(() => this.sesionSignal()?.rol ?? '');
  readonly isAdmin = computed(() => {
    const r = this.rol().toUpperCase();
    return r === 'ROLE_ADMIN' || r === 'ADMIN';
  });

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${API_URL}/auth/login`, credentials).pipe(
      tap((res) => {
        const payload = this.decodificarJwt(res.token);
        const sesion: SesionUsuario = {
          token: res.token,
          username: res.username ?? payload?.sub ?? credentials.username,
          nombreCompleto:
            res.nombreCompleto ?? res.username ?? payload?.sub ?? credentials.username,
          rol: res.rol ?? payload?.rol ?? payload?.role ?? '',
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(sesion));
        this.sesionSignal.set(sesion);
      }),
    );
  }

  getToken(): string | null {
    const token = this.sesionSignal()?.token ?? null;
    if (!token) return null;

    if (this.tokenExpirado(token)) {
      this.logout(false);
      return null;
    }
    return token;
  }

  logout(redirigirALogin = true): void {
    localStorage.removeItem(STORAGE_KEY);
    this.sesionSignal.set(null);
    if (redirigirALogin) {
      this.router.navigate(['/login']);
    }
  }

  private leerSesionInicial(): SesionUsuario | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const sesion = JSON.parse(raw) as SesionUsuario;
      if (!sesion.token || this.tokenExpirado(sesion.token)) {
        localStorage.removeItem(STORAGE_KEY);
        return null;
      }
      return sesion;
    } catch {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
  }

  private tokenExpirado(token = this.sesionSignal()?.token): boolean {
    if (!token) return true;
    const payload = this.decodificarJwt(token);
    if (!payload?.exp) return false;
    const ahoraSegundos = Math.floor(Date.now() / 1000);
    return payload.exp <= ahoraSegundos;
  }

  private decodificarJwt(token: string): JwtPayload | null {
    try {
      const partes = token.split('.');
      if (partes.length !== 3) return null;
      const base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/');
      const json = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join(''),
      );
      return JSON.parse(json) as JwtPayload;
    } catch {
      return null;
    }
  }
}
