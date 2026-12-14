import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);

  const esPeticionApi = req.url.startsWith('http://localhost:8080/api');
  const esLogin = req.url.includes('/api/auth/login');
  const token = authService.getToken();

  let requestFinal = req;
  if (esPeticionApi && !esLogin && token) {
    requestFinal = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  return next(requestFinal).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && !esLogin) {
        authService.logout(true);
      }
      return throwError(() => error);
    }),
  );
};
