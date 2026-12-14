import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DeudaService } from './deuda.service';
import { CargaMasivaResponse, DeudaResponse, EstadoDeuda, ItemDeudaRequest } from './deuda.model';
import { PuestoService } from '../puestos/puesto.service';
import { PuestoResponse, TipoPropietario } from '../puestos/puesto.model';
import { SocioService } from '../socios/socio.service';
import { SocioResponse } from '../socios/socio.model';
import { MotivoCobroService } from '../motivos-cobro/motivo-cobro.service';
import { MotivoCobroResponse } from '../motivos-cobro/motivo-cobro.model';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-deudas',
  standalone: true,
  imports: [ReactiveFormsModule, DatePipe, DecimalPipe],
  templateUrl: './deudas.component.html',
  styleUrl: './deudas.component.css',
})
export class DeudasComponent implements OnInit {
  private readonly deudaService = inject(DeudaService);
  private readonly puestoService = inject(PuestoService);
  private readonly socioService = inject(SocioService);
  private readonly motivoService = inject(MotivoCobroService);
  private readonly fb = inject(FormBuilder);
  readonly authService = inject(AuthService);

  readonly deudas = signal<DeudaResponse[]>([]);
  readonly puestos = signal<PuestoResponse[]>([]);
  readonly socios = signal<SocioResponse[]>([]);
  readonly motivosActivos = signal<MotivoCobroResponse[]>([]);

  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMsg = signal<string | null>(null);
  readonly feedbackMsg = signal<string | null>(null);
  readonly resumenMasivo = signal<CargaMasivaResponse | null>(null);

  readonly filtroEstado = signal<EstadoDeuda | 'TODOS'>('TODOS');
  readonly filtroPuestoId = signal<number | null>(null);
  readonly filtroSocioId = signal<number | null>(null);
  readonly busqueda = signal('');

  readonly deudaDetalle = signal<DeudaResponse | null>(null);

  readonly modalIndividualAbierto = signal(false);
  readonly modalIndividualError = signal<string | null>(null);

  readonly busquedaPuesto = signal('');
  readonly dropdownPuestoAbierto = signal(false);

  readonly formIndividual = this.fb.group({
    puestoId: this.fb.control<number | null>(null, [Validators.required]),
    items: this.fb.array([this.crearItemGroup()]),
  });

  readonly modalMasivaAbierto = signal(false);
  readonly modalMasivaError = signal<string | null>(null);
  readonly puestosSeleccionadosMasiva = signal<number[]>([]);

  readonly formMasiva = this.fb.group({
    tipoPropietario: this.fb.control<TipoPropietario | ''>(''),
    items: this.fb.array([this.crearItemGroup()]),
  });

  readonly totalDeudasCount = computed(() => this.deudas().length);
  readonly pendientesCount = computed(
    () => this.deudas().filter((d) => d.estado === 'PENDIENTE').length,
  );
  readonly montoPendienteTotal = computed(() =>
    this.deudas()
      .filter((d) => d.estado !== 'ANULADA')
      .reduce((acc, d) => acc + Number(d.montoPendiente || 0), 0),
  );

  readonly puestosSugeridos = computed(() => {
    const termino = this.busquedaPuesto().trim().toLowerCase();
    const lista = this.puestos();

    if (!termino) {
      return lista.slice(0, 8);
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
      .slice(0, 8);
  });

  readonly puestosElegiblesMasiva = computed(() => {
    const tipo = this.formMasiva.controls.tipoPropietario.value;
    const activos = this.puestos().filter((p) => p.estado === 'ACTIVO');
    if (!tipo) return activos;
    return activos.filter((p) => p.tipoPropietario === tipo);
  });

  readonly deudasFiltradas = computed(() => {
    const estadoSel = this.filtroEstado();
    const puestoSel = this.filtroPuestoId();
    const socioSel = this.filtroSocioId();
    const termino = this.busqueda().trim().toLowerCase();

    return this.deudas().filter((deuda) => {
      if (estadoSel !== 'TODOS' && deuda.estado !== estadoSel) return false;
      if (puestoSel !== null && deuda.puestoId !== puestoSel) return false;
      if (socioSel !== null && deuda.socioId !== socioSel) return false;

      if (!termino) return true;
      const responsable = (deuda.socioNombresApellidos || 'Administración').toLowerCase();
      const conceptos = deuda.items.map((i) => i.motivoCobroNombre.toLowerCase()).join(' ');

      return (
        `#${deuda.id}`.includes(termino) ||
        deuda.puestoCorrelativo.toLowerCase().includes(termino) ||
        deuda.puestoNombreModulo.toLowerCase().includes(termino) ||
        responsable.includes(termino) ||
        conceptos.includes(termino)
      );
    });
  });

  get itemsIndividualArray(): FormArray {
    return this.formIndividual.controls.items;
  }

  get itemsMasivaArray(): FormArray {
    return this.formMasiva.controls.items;
  }

  ngOnInit(): void {
    this.cargarDeudas();
    this.cargarCatalogos();
  }

  private crearItemGroup() {
    return this.fb.group({
      motivoCobroId: this.fb.control<number | null>(null, [Validators.required]),
      monto: this.fb.control<number | null>(null, [Validators.required, Validators.min(0.01)]),
    });
  }

  cargarDeudas(): void {
    this.loading.set(true);
    this.errorMsg.set(null);

    this.deudaService.listar().subscribe({
      next: (data) => {
        this.deudas.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(err?.error?.mensaje || 'No se pudo cargar el listado de deudas.');
      },
    });
  }

  private cargarCatalogos(): void {
    this.puestoService.listar().subscribe({
      next: (lista) => this.puestos.set(lista),
      error: () => {},
    });

    this.socioService.listar().subscribe({
      next: (lista) => this.socios.set(lista),
      error: () => {},
    });

    this.motivoService.listar('ACTIVO').subscribe({
      next: (lista) => this.motivosActivos.set(lista),
      error: () => {},
    });
  }

  onMotivoSeleccionado(array: FormArray, index: number): void {
    const group = array.at(index);
    const motivoId = group.get('motivoCobroId')?.value as number | null;
    if (!motivoId) return;

    const motivo = this.motivosActivos().find((m) => m.id === motivoId);
    if (motivo) {
      group.get('monto')?.setValue(motivo.montoSugerido);
    }
  }

  agregarItem(array: FormArray): void {
    array.push(this.crearItemGroup());
  }

  quitarItem(array: FormArray, index: number): void {
    if (array.length > 1) {
      array.removeAt(index);
    }
  }

  calcularSubtotal(array: FormArray): number {
    return array.controls.reduce((sum, ctrl) => {
      const m = Number(ctrl.get('monto')?.value || 0);
      return sum + (m > 0 ? m : 0);
    }, 0);
  }

  setFiltroEstado(estado: EstadoDeuda | 'TODOS'): void {
    this.filtroEstado.set(estado);
  }

  onFiltroPuestoChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    this.filtroPuestoId.set(val ? Number(val) : null);
  }

  onFiltroSocioChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    this.filtroSocioId.set(val ? Number(val) : null);
  }

  onBusquedaInput(event: Event): void {
    this.busqueda.set((event.target as HTMLInputElement).value);
  }

  limpiarFiltros(): void {
    this.filtroEstado.set('TODOS');
    this.filtroPuestoId.set(null);
    this.filtroSocioId.set(null);
    this.busqueda.set('');
  }

  verDetalle(deuda: DeudaResponse): void {
    this.deudaDetalle.set(deuda);
  }

  cerrarDetalle(): void {
    this.deudaDetalle.set(null);
  }

  onPuestoInput(event: Event): void {
    const valor = (event.target as HTMLInputElement).value;
    this.busquedaPuesto.set(valor);
    this.dropdownPuestoAbierto.set(true);

    if (this.formIndividual.controls.puestoId.value !== null) {
      this.formIndividual.controls.puestoId.setValue(null);
    }
  }

  onPuestoFocus(): void {
    this.dropdownPuestoAbierto.set(true);
  }

  onPuestoBlur(): void {
    setTimeout(() => {
      this.dropdownPuestoAbierto.set(false);
      this.formIndividual.controls.puestoId.markAsTouched();
    }, 150);
  }

  seleccionarPuesto(puesto: PuestoResponse): void {
    this.formIndividual.controls.puestoId.setValue(puesto.id);
    this.formIndividual.controls.puestoId.markAsTouched();
    this.busquedaPuesto.set(`${puesto.correlativo} — ${puesto.nombreModulo}`);
    this.dropdownPuestoAbierto.set(false);
  }

  limpiarPuestoSeleccionado(): void {
    this.formIndividual.controls.puestoId.setValue(null);
    this.busquedaPuesto.set('');
    this.dropdownPuestoAbierto.set(true);
  }

  abrirNuevaDeuda(): void {
    this.modalIndividualError.set(null);
    this.busquedaPuesto.set('');
    this.dropdownPuestoAbierto.set(false);
    this.formIndividual.reset({ puestoId: null });
    this.itemsIndividualArray.clear();
    this.itemsIndividualArray.push(this.crearItemGroup());
    this.modalIndividualAbierto.set(true);
  }

  cerrarNuevaDeuda(): void {
    if (this.saving()) return;
    this.dropdownPuestoAbierto.set(false);
    this.modalIndividualAbierto.set(false);
    this.modalIndividualError.set(null);
  }

  guardarDeudaIndividual(): void {
    if (this.formIndividual.invalid || this.saving()) {
      this.formIndividual.markAllAsTouched();
      return;
    }

    const raw = this.formIndividual.getRawValue();
    if (!raw.puestoId) {
      this.formIndividual.controls.puestoId.markAsTouched();
      return;
    }

    const itemsPayload: ItemDeudaRequest[] = raw.items.map((i) => ({
      motivoCobroId: Number(i.motivoCobroId),
      monto: Number(i.monto),
    }));

    this.saving.set(true);
    this.modalIndividualError.set(null);
    this.feedbackMsg.set(null);
    this.resumenMasivo.set(null);

    this.deudaService
      .registrar({
        puestoId: Number(raw.puestoId),
        items: itemsPayload,
      })
      .subscribe({
        next: (creada) => {
          this.saving.set(false);
          this.modalIndividualAbierto.set(false);
          this.deudas.update((lista) => [creada, ...lista]);
          this.feedbackMsg.set(
            `Deuda #${creada.id} registrada para el puesto ${creada.puestoCorrelativo}.`,
          );
        },
        error: (err) => {
          this.saving.set(false);
          this.modalIndividualError.set(
            err?.error?.mensaje || 'No se pudo registrar la deuda. Verifica los datos.',
          );
        },
      });
  }

  abrirCargaMasiva(): void {
    this.modalMasivaError.set(null);
    this.puestosSeleccionadosMasiva.set([]);
    this.formMasiva.reset({ tipoPropietario: '' });
    this.itemsMasivaArray.clear();
    this.itemsMasivaArray.push(this.crearItemGroup());
    this.modalMasivaAbierto.set(true);
  }

  cerrarCargaMasiva(): void {
    if (this.saving()) return;
    this.modalMasivaAbierto.set(false);
    this.modalMasivaError.set(null);
  }

  onTipoPropietarioMasivaChange(event: Event): void {
    const tipo = (event.target as HTMLSelectElement).value as TipoPropietario | '';
    this.formMasiva.controls.tipoPropietario.setValue(tipo);
    const elegiblesIds = new Set(this.puestosElegiblesMasiva().map((p) => p.id));
    this.puestosSeleccionadosMasiva.update((actuales) =>
      actuales.filter((id) => elegiblesIds.has(id)),
    );
  }

  togglePuestoMasiva(puestoId: number): void {
    this.puestosSeleccionadosMasiva.update((actuales) =>
      actuales.includes(puestoId)
        ? actuales.filter((id) => id !== puestoId)
        : [...actuales, puestoId],
    );
  }

  guardarCargaMasiva(): void {
    if (this.formMasiva.invalid || this.saving()) {
      this.formMasiva.markAllAsTouched();
      return;
    }

    const raw = this.formMasiva.getRawValue();
    const itemsPayload: ItemDeudaRequest[] = raw.items.map((i) => ({
      motivoCobroId: Number(i.motivoCobroId),
      monto: Number(i.monto),
    }));

    const seleccionados = this.puestosSeleccionadosMasiva();

    this.saving.set(true);
    this.modalMasivaError.set(null);
    this.feedbackMsg.set(null);
    this.resumenMasivo.set(null);

    this.deudaService
      .generarMasiva({
        tipoPropietario: raw.tipoPropietario ? raw.tipoPropietario : null,
        puestoIds: seleccionados.length > 0 ? seleccionados : null,
        items: itemsPayload,
      })
      .subscribe({
        next: (resultado) => {
          this.saving.set(false);
          this.modalMasivaAbierto.set(false);
          this.resumenMasivo.set(resultado);
          this.cargarDeudas();
        },
        error: (err) => {
          this.saving.set(false);
          this.modalMasivaError.set(
            err?.error?.mensaje || 'No se pudo ejecutar la generación masiva de deudas.',
          );
        },
      });
  }
}
