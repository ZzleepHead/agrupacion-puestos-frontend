import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ReporteService } from '../reportes/reporte.service';
import { CajaDiariaResponse, DeudaSocioResumenResponse } from '../reportes/reporte.model';
import { DeudaService } from '../deudas/deuda.service';
import { DeudaResponse } from '../deudas/deuda.model';
import { PuestoService } from '../puestos/puesto.service';
import { PuestoResponse } from '../puestos/puesto.model';

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [DatePipe, DecimalPipe, RouterLink],
  templateUrl: './inicio.component.html',
  styleUrl: './inicio.component.css',
})
export class InicioComponent implements OnInit {
  private readonly reporteService = inject(ReporteService);
  private readonly deudaService = inject(DeudaService);
  private readonly puestoService = inject(PuestoService);
  readonly authService = inject(AuthService);

  readonly loading = signal(false);
  readonly errorMsg = signal<string | null>(null);
  readonly fechaHoy = signal<string>(this.obtenerFechaLocalIso());

  readonly cajaHoy = signal<CajaDiariaResponse | null>(null);
  readonly deudas = signal<DeudaResponse[]>([]);
  readonly puestos = signal<PuestoResponse[]>([]);
  readonly resumenSocios = signal<DeudaSocioResumenResponse[]>([]);

  readonly recaudadoHoy = computed(() => Number(this.cajaHoy()?.montoTotalRecaudado ?? 0));

  readonly pagosHoyCount = computed(() => Number(this.cajaHoy()?.totalPagos ?? 0));

  readonly itemsCobradosHoyCount = computed(() => Number(this.cajaHoy()?.totalItemsCobrados ?? 0));

  readonly deudasPendientesCount = computed(
    () => this.deudas().filter((d) => d.estado === 'PENDIENTE').length,
  );

  readonly saldoPendienteTotal = computed(() =>
    this.deudas()
      .filter((d) => d.estado !== 'ANULADA')
      .reduce((acc, d) => acc + Number(d.montoPendiente || 0), 0),
  );

  readonly puestosActivosCount = computed(
    () => this.puestos().filter((p) => p.estado === 'ACTIVO').length,
  );

  readonly puestosTotalCount = computed(() => this.puestos().length);

  readonly resumenMotivosHoy = computed(() => this.cajaHoy()?.resumenPorMotivo ?? []);

  readonly ultimosPagosHoy = computed(() => (this.cajaHoy()?.pagos ?? []).slice(0, 5));

  readonly sociosConSaldoPendiente = computed(() =>
    [...this.resumenSocios()]
      .filter((s) => Number(s.montoTotalPendiente) > 0)
      .sort((a, b) => Number(b.montoTotalPendiente) - Number(a.montoTotalPendiente))
      .slice(0, 5),
  );

  readonly deudasRecientesPendientes = computed(() =>
    this.deudas()
      .filter((d) => d.estado === 'PENDIENTE')
      .slice(0, 5),
  );

  ngOnInit(): void {
    this.cargarResumen();
  }

  private obtenerFechaLocalIso(): string {
    const hoy = new Date();
    const yyyy = hoy.getFullYear();
    const mm = String(hoy.getMonth() + 1).padStart(2, '0');
    const dd = String(hoy.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  cargarResumen(): void {
    this.loading.set(true);
    this.errorMsg.set(null);

    const hoy = this.obtenerFechaLocalIso();
    this.fechaHoy.set(hoy);

    forkJoin({
      caja: this.reporteService.obtenerCajaDiaria(hoy),
      deudas: this.deudaService.listar(),
      puestos: this.puestoService.listar(),
      socios: this.reporteService.obtenerDeudasPorSocio(),
    }).subscribe({
      next: ({ caja, deudas, puestos, socios }) => {
        this.cajaHoy.set(caja);
        this.deudas.set(deudas);
        this.puestos.set(puestos);
        this.resumenSocios.set(socios);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(
          err?.error?.mensaje || 'No se pudo cargar el resumen general del sistema.',
        );
      },
    });
  }
}
