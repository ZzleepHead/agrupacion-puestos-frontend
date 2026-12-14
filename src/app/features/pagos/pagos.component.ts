import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { PagoService } from './pago.service';
import { PagoResponse } from './pago.model';
import { DeudaService } from '../deudas/deuda.service';
import { DeudaResponse, ItemDeudaResponse } from '../deudas/deuda.model';
import { PuestoService } from '../puestos/puesto.service';
import { PuestoResponse } from '../puestos/puesto.model';

export interface ItemCobroDisponible extends ItemDeudaResponse {
  deudaId: number;
  puestoCorrelativo: string;
  puestoNombreModulo: string;
  socioNombresApellidos: string | null;
  fechaEmision: string;
}

@Component({
  selector: 'app-pagos',
  standalone: true,
  imports: [DatePipe, DecimalPipe],
  templateUrl: './pagos.component.html',
  styleUrl: './pagos.component.css',
})
export class PagosComponent implements OnInit {
  private readonly pagoService = inject(PagoService);
  private readonly deudaService = inject(DeudaService);
  private readonly puestoService = inject(PuestoService);

  readonly pagos = signal<PagoResponse[]>([]);
  readonly puestos = signal<PuestoResponse[]>([]);
  readonly deudasPendientesPuesto = signal<DeudaResponse[]>([]);

  readonly loading = signal(false);
  readonly loadingDeudas = signal(false);
  readonly saving = signal(false);
  readonly errorMsg = signal<string | null>(null);
  readonly feedbackMsg = signal<string | null>(null);

  readonly busqueda = signal('');

  readonly pagoDetalle = signal<PagoResponse | null>(null);

  readonly modalPagoAbierto = signal(false);
  readonly modalPagoError = signal<string | null>(null);
  readonly puestoCobroId = signal<number | null>(null);
  readonly busquedaPuestoCobro = signal('');
  readonly dropdownPuestoAbierto = signal(false);
  readonly itemsSeleccionadosIds = signal<number[]>([]);

  readonly totalPagosCount = computed(() => this.pagos().length);
  readonly montoRecaudadoTotal = computed(() =>
    this.pagos().reduce((acc, p) => acc + Number(p.montoTotal || 0), 0),
  );
  readonly totalItemsCobrados = computed(() =>
    this.pagos().reduce((acc, p) => acc + Number(p.cantidadItemsPagados || 0), 0),
  );

  readonly puestosSugeridos = computed(() => {
    const termino = this.busquedaPuestoCobro().trim().toLowerCase();
    const lista = this.puestos();

    if (!termino) {
      return lista.slice(0, 12);
    }

    return lista
      .filter((p) => {
        const responsable = (p.socioNombresApellidos || 'Asociación').toLowerCase();
        return (
          p.correlativo.toLowerCase().includes(termino) ||
          p.nombreModulo.toLowerCase().includes(termino) ||
          responsable.includes(termino)
        );
      })
      .slice(0, 12);
  });

  readonly itemsPendientesDisponibles = computed<ItemCobroDisponible[]>(() => {
    const resultado: ItemCobroDisponible[] = [];
    for (const deuda of this.deudasPendientesPuesto()) {
      for (const item of deuda.items || []) {
        if (item.estado === 'PENDIENTE') {
          resultado.push({
            ...item,
            deudaId: deuda.id,
            puestoCorrelativo: deuda.puestoCorrelativo,
            puestoNombreModulo: deuda.puestoNombreModulo,
            socioNombresApellidos: deuda.socioNombresApellidos,
            fechaEmision: deuda.fechaEmision,
          });
        }
      }
    }
    return resultado;
  });

  readonly montoACobrarSeleccionado = computed(() => {
    const ids = new Set(this.itemsSeleccionadosIds());
    return this.itemsPendientesDisponibles()
      .filter((item) => ids.has(item.id))
      .reduce((acc, item) => acc + Number(item.monto || 0), 0);
  });

  readonly pagosFiltrados = computed(() => {
    const termino = this.busqueda().trim().toLowerCase();
    if (!termino) return this.pagos();

    return this.pagos().filter((pago) => {
      const cajero = (pago.usuarioNombreCompleto || pago.usuarioUsername || '').toLowerCase();
      const conceptos = (pago.itemsPagados || [])
        .map((i) => `${i.puestoCorrelativo} ${i.motivoCobroNombre}`.toLowerCase())
        .join(' ');

      return (
        `#${pago.id}`.includes(termino) ||
        cajero.includes(termino) ||
        conceptos.includes(termino) ||
        pago.montoTotal.toString().includes(termino)
      );
    });
  });

  ngOnInit(): void {
    this.cargarPagos();
    this.cargarPuestos();
  }

  cargarPagos(): void {
    this.loading.set(true);
    this.errorMsg.set(null);

    this.pagoService.listar().subscribe({
      next: (data) => {
        this.pagos.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(err?.error?.mensaje || 'No se pudo cargar el historial de pagos.');
      },
    });
  }

  private cargarPuestos(): void {
    this.puestoService.listar().subscribe({
      next: (lista) => this.puestos.set(lista),
      error: () => {},
    });
  }

  onBusquedaInput(event: Event): void {
    this.busqueda.set((event.target as HTMLInputElement).value);
  }

  verDetalle(pago: PagoResponse): void {
    this.pagoDetalle.set(pago);
  }

  cerrarDetalle(): void {
    this.pagoDetalle.set(null);
  }

  abrirNuevoPago(): void {
    this.modalPagoError.set(null);
    this.puestoCobroId.set(null);
    this.busquedaPuestoCobro.set('');
    this.dropdownPuestoAbierto.set(false);
    this.deudasPendientesPuesto.set([]);
    this.itemsSeleccionadosIds.set([]);
    this.modalPagoAbierto.set(true);
  }

  cerrarNuevoPago(): void {
    if (this.saving()) return;
    this.dropdownPuestoAbierto.set(false);
    this.modalPagoAbierto.set(false);
    this.modalPagoError.set(null);
  }

  onPuestoCobroInput(event: Event): void {
    const valor = (event.target as HTMLInputElement).value;
    this.busquedaPuestoCobro.set(valor);
    this.dropdownPuestoAbierto.set(true);

    if (this.puestoCobroId() !== null) {
      this.puestoCobroId.set(null);
      this.deudasPendientesPuesto.set([]);
      this.itemsSeleccionadosIds.set([]);
    }
  }

  onPuestoCobroFocus(): void {
    this.dropdownPuestoAbierto.set(true);
  }

  onPuestoCobroBlur(): void {
    setTimeout(() => {
      this.dropdownPuestoAbierto.set(false);
    }, 150);
  }

  seleccionarPuestoCobro(puesto: PuestoResponse): void {
    this.puestoCobroId.set(puesto.id);
    this.busquedaPuestoCobro.set(`${puesto.correlativo} — ${puesto.nombreModulo}`);
    this.dropdownPuestoAbierto.set(false);
    this.modalPagoError.set(null);
    this.itemsSeleccionadosIds.set([]);
    this.cargarDeudasPendientesPorPuesto(puesto.id);
  }

  limpiarPuestoCobro(): void {
    this.puestoCobroId.set(null);
    this.busquedaPuestoCobro.set('');
    this.deudasPendientesPuesto.set([]);
    this.itemsSeleccionadosIds.set([]);
    this.dropdownPuestoAbierto.set(true);
  }

  private cargarDeudasPendientesPorPuesto(puestoId: number): void {
    this.loadingDeudas.set(true);
    this.deudaService.listar({ puestoId, estado: 'PENDIENTE' }).subscribe({
      next: (deudas) => {
        this.deudasPendientesPuesto.set(deudas);
        this.loadingDeudas.set(false);
      },
      error: (err) => {
        this.loadingDeudas.set(false);
        this.modalPagoError.set(
          err?.error?.mensaje || 'No se pudieron consultar las deudas pendientes del puesto.',
        );
      },
    });
  }

  toggleItemPago(itemId: number): void {
    this.itemsSeleccionadosIds.update((actuales) =>
      actuales.includes(itemId) ? actuales.filter((id) => id !== itemId) : [...actuales, itemId],
    );
  }

  todosSeleccionados(): boolean {
    const disponibles = this.itemsPendientesDisponibles();
    if (disponibles.length === 0) return false;
    const seleccionados = new Set(this.itemsSeleccionadosIds());
    return disponibles.every((item) => seleccionados.has(item.id));
  }

  alternarTodosItems(): void {
    if (this.todosSeleccionados()) {
      this.itemsSeleccionadosIds.set([]);
    } else {
      this.itemsSeleccionadosIds.set(this.itemsPendientesDisponibles().map((i) => i.id));
    }
  }

  confirmarPago(): void {
    const ids = this.itemsSeleccionadosIds();
    if (ids.length === 0) {
      this.modalPagoError.set('Selecciona al menos un ítem pendiente para registrar el pago.');
      return;
    }
    if (this.saving()) return;

    this.saving.set(true);
    this.modalPagoError.set(null);
    this.feedbackMsg.set(null);

    this.pagoService.registrar({ itemDeudaIds: ids }).subscribe({
      next: (registrado) => {
        this.saving.set(false);
        this.modalPagoAbierto.set(false);
        this.pagos.update((lista) => [registrado, ...lista]);
        this.feedbackMsg.set(
          `Pago #${registrado.id} registrado por S/ ${Number(registrado.montoTotal).toFixed(2)}.`,
        );
      },
      error: (err) => {
        this.saving.set(false);
        this.modalPagoError.set(
          err?.error?.mensaje || 'No se pudo registrar el pago. Intenta nuevamente.',
        );
      },
    });
  }
}
