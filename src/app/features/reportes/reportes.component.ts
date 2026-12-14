import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { ReporteService } from './reporte.service';
import { CajaDiariaResponse, DeudaSocioResumenResponse } from './reporte.model';
import { SocioService } from '../socios/socio.service';
import { SocioResponse } from '../socios/socio.model';

type TabReporte = 'CAJA_DIARIA' | 'DEUDAS_SOCIO';

@Component({
  selector: 'app-reportes',
  standalone: true,
  imports: [DatePipe, DecimalPipe],
  templateUrl: './reportes.component.html',
  styleUrl: './reportes.component.css',
})
export class ReportesComponent implements OnInit {
  private readonly reporteService = inject(ReporteService);
  private readonly socioService = inject(SocioService);

  readonly tabActiva = signal<TabReporte>('CAJA_DIARIA');
  readonly socios = signal<SocioResponse[]>([]);


  readonly fechaCaja = signal<string>(this.obtenerFechaLocalIso());
  readonly loadingCaja = signal(false);
  readonly errorCaja = signal<string | null>(null);
  readonly cajaData = signal<CajaDiariaResponse | null>(null);


  readonly filtroSocioId = signal<number | null>(null);
  readonly loadingSocios = signal(false);
  readonly errorSocios = signal<string | null>(null);
  readonly resumenSocios = signal<DeudaSocioResumenResponse[]>([]);
  readonly socioDetalle = signal<DeudaSocioResumenResponse | null>(null);


  readonly totalEmitidoSocios = computed(() =>
    this.resumenSocios().reduce((acc, s) => acc + Number(s.montoTotalEmitido || 0), 0),
  );
  readonly totalPagadoSocios = computed(() =>
    this.resumenSocios().reduce((acc, s) => acc + Number(s.montoTotalPagado || 0), 0),
  );
  readonly totalPendienteSocios = computed(() =>
    this.resumenSocios().reduce((acc, s) => acc + Number(s.montoTotalPendiente || 0), 0),
  );

  ngOnInit(): void {
    this.cargarSociosCatalogo();
    this.consultarCajaDiaria();
    this.consultarDeudasPorSocio();
  }

  private obtenerFechaLocalIso(): string {
    const hoy = new Date();
    const yyyy = hoy.getFullYear();
    const mm = String(hoy.getMonth() + 1).padStart(2, '0');
    const dd = String(hoy.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  private cargarSociosCatalogo(): void {
    this.socioService.listar().subscribe({
      next: (lista) => this.socios.set(lista),
      error: () => {},
    });
  }

  cambiarTab(tab: TabReporte): void {
    this.tabActiva.set(tab);
  }


  onFechaChange(event: Event): void {
    const valor = (event.target as HTMLInputElement).value;
    this.fechaCaja.set(valor || this.obtenerFechaLocalIso());
    this.consultarCajaDiaria();
  }

  consultarCajaDiaria(): void {
    this.loadingCaja.set(true);
    this.errorCaja.set(null);

    this.reporteService.obtenerCajaDiaria(this.fechaCaja()).subscribe({
      next: (data) => {
        this.cajaData.set(data);
        this.loadingCaja.set(false);
      },
      error: (err) => {
        this.loadingCaja.set(false);
        this.errorCaja.set(
          err?.error?.mensaje || 'No se pudo consultar el reporte de caja diaria.',
        );
      },
    });
  }


  onFiltroSocioChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    this.filtroSocioId.set(val ? Number(val) : null);
    this.consultarDeudasPorSocio();
  }

  limpiarFiltroSocio(): void {
    this.filtroSocioId.set(null);
    this.consultarDeudasPorSocio();
  }

  consultarDeudasPorSocio(): void {
    this.loadingSocios.set(true);
    this.errorSocios.set(null);

    this.reporteService.obtenerDeudasPorSocio(this.filtroSocioId()).subscribe({
      next: (data) => {
        this.resumenSocios.set(data);
        this.loadingSocios.set(false);
      },
      error: (err) => {
        this.loadingSocios.set(false);
        this.errorSocios.set(
          err?.error?.mensaje || 'No se pudo consultar el reporte de deudas por socio.',
        );
      },
    });
  }

  verDetalleSocio(socio: DeudaSocioResumenResponse): void {
    this.socioDetalle.set(socio);
  }

  cerrarDetalleSocio(): void {
    this.socioDetalle.set(null);
  }
}
