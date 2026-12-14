import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';
import { guestGuard } from './core/guards/guest.guard';
import { MainLayoutComponent } from './layout/main-layout/main-layout.component';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        redirectTo: 'inicio',
        pathMatch: 'full',
      },
      {
        path: 'inicio',
        loadComponent: () =>
          import('./features/inicio/inicio.component').then((m) => m.InicioComponent),
      },
      {
        path: 'pagos',
        loadComponent: () =>
          import('./features/pagos/pagos.component').then((m) => m.PagosComponent),
      },
      {
        path: 'deudas',
        loadComponent: () =>
          import('./features/deudas/deudas.component').then((m) => m.DeudasComponent),
      },
      {
        path: 'reportes',
        loadComponent: () =>
          import('./features/reportes/reportes.component').then((m) => m.ReportesComponent),
      },
      {
        path: 'socios',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/socios/socios.component').then((m) => m.SociosComponent),
      },
      {
        path: 'puestos',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/puestos/puestos.component').then((m) => m.PuestosComponent),
      },
      {
        path: 'motivos-cobro',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/motivos-cobro/motivos-cobro.component').then(
            (m) => m.MotivosCobroComponent,
          ),
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];
