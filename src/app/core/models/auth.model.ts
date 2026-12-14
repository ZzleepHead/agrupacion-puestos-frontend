export type RolUsuario = 'ROLE_ADMIN' | 'ROLE_CAJERO' | 'ADMIN' | 'CAJERO';

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  username?: string;
  nombreCompleto?: string;
  rol?: string;
}

export interface SesionUsuario {
  token: string;
  username: string;
  nombreCompleto: string;
  rol: string;
}
