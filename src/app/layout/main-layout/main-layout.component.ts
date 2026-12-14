import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

interface NavItem {
  label: string;
  route: string;
  section: 'OPERACIÓN' | 'ADMINISTRACIÓN';
  soloAdmin?: boolean;
}

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.css',
})
export class MainLayoutComponent {
  readonly authService = inject(AuthService);
  readonly sidebarOpen = signal(false);

  private readonly allNavItems: NavItem[] = [
    { label: 'Inicio', route: '/inicio', section: 'OPERACIÓN' },
    { label: 'Caja y Pagos', route: '/pagos', section: 'OPERACIÓN' },
    { label: 'Deudas', route: '/deudas', section: 'OPERACIÓN' },
    { label: 'Reportes', route: '/reportes', section: 'OPERACIÓN' },
    { label: 'Socios', route: '/socios', section: 'ADMINISTRACIÓN', soloAdmin: true },
    { label: 'Puestos', route: '/puestos', section: 'ADMINISTRACIÓN', soloAdmin: true },
    {
      label: 'Motivos de Cobro',
      route: '/motivos-cobro',
      section: 'ADMINISTRACIÓN',
      soloAdmin: true,
    },
  ];

  readonly operacionItems = computed(() =>
    this.allNavItems.filter(
      (item) => item.section === 'OPERACIÓN' && (!item.soloAdmin || this.authService.isAdmin()),
    ),
  );

  readonly adminItems = computed(() =>
    this.allNavItems.filter(
      (item) =>
        item.section === 'ADMINISTRACIÓN' && (!item.soloAdmin || this.authService.isAdmin()),
    ),
  );

  readonly rolLegible = computed(() => (this.authService.isAdmin() ? 'Administrador' : 'Cajero'));

  toggleSidebar(): void {
    this.sidebarOpen.update((v) => !v);
  }

  closeSidebar(): void {
    this.sidebarOpen.set(false);
  }
}
