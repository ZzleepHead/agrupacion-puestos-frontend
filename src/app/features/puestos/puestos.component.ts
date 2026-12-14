import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { PuestoService } from './puesto.service';
import { PuestoResponse, TipoPropietario } from './puesto.model';
import { SocioService } from '../socios/socio.service';
import { EstadoGeneral, SocioResponse } from '../socios/socio.model';

@Component({
  selector: 'app-puestos',
  standalone: true,
  imports: [ReactiveFormsModule, DatePipe],
  templateUrl: './puestos.component.html',
  styleUrl: './puestos.component.css',
})
export class PuestosComponent implements OnInit {
  private readonly puestoService = inject(PuestoService);
  private readonly socioService = inject(SocioService);
  private readonly fb = inject(FormBuilder);

  readonly puestos = signal<PuestoResponse[]>([]);
  readonly sociosDisponibles = signal<SocioResponse[]>([]);

  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly togglingId = signal<number | null>(null);
  readonly errorMsg = signal<string | null>(null);
  readonly feedbackMsg = signal<string | null>(null);

  readonly filtroEstado = signal<EstadoGeneral | 'TODOS'>('TODOS');
  readonly filtroTipo = signal<TipoPropietario | 'TODOS'>('TODOS');
  readonly busqueda = signal('');

  readonly modalAbierto = signal(false);
  readonly puestoEditando = signal<PuestoResponse | null>(null);
  readonly modalError = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    correlativo: ['', [Validators.required, Validators.maxLength(30)]],
    nombreModulo: ['', [Validators.required, Validators.maxLength(120)]],
    tipoPropietario: ['SOCIO' as TipoPropietario, [Validators.required]],
    socioId: this.fb.control<number | null>(null),
    estado: ['ACTIVO' as EstadoGeneral, [Validators.required]],
  });

  readonly totalCount = computed(() => this.puestos().length);
  readonly sociosCount = computed(
    () => this.puestos().filter((p) => p.tipoPropietario === 'SOCIO').length,
  );
  readonly asociacionCount = computed(
    () => this.puestos().filter((p) => p.tipoPropietario === 'ASOCIACION').length,
  );

  readonly puestosFiltrados = computed(() => {
    const estadoSel = this.filtroEstado();
    const tipoSel = this.filtroTipo();
    const termino = this.busqueda().trim().toLowerCase();

    return this.puestos().filter((puesto) => {
      if (estadoSel !== 'TODOS' && puesto.estado !== estadoSel) return false;
      if (tipoSel !== 'TODOS' && puesto.tipoPropietario !== tipoSel) return false;

      if (!termino) return true;
      const responsable = (
        puesto.socioNombresApellidos || 'Administración de la Agrupación'
      ).toLowerCase();
      const documento = (puesto.socioDocumento || '').toLowerCase();

      return (
        puesto.correlativo.toLowerCase().includes(termino) ||
        puesto.nombreModulo.toLowerCase().includes(termino) ||
        responsable.includes(termino) ||
        documento.includes(termino)
      );
    });
  });

  constructor() {
    this.form.controls.tipoPropietario.valueChanges.subscribe((tipo) => {
      this.sincronizarCampoSocio(tipo);
    });
  }

  ngOnInit(): void {
    this.cargarPuestos();
    this.cargarSocios();
  }

  private sincronizarCampoSocio(tipo: TipoPropietario): void {
    const socioCtrl = this.form.controls.socioId;
    if (tipo === 'SOCIO') {
      socioCtrl.setValidators([Validators.required]);
      socioCtrl.enable({ emitEvent: false });
    } else {
      socioCtrl.clearValidators();
      socioCtrl.setValue(null, { emitEvent: false });
      socioCtrl.disable({ emitEvent: false });
    }
    socioCtrl.updateValueAndValidity({ emitEvent: false });
  }

  cargarPuestos(): void {
    this.loading.set(true);
    this.errorMsg.set(null);

    this.puestoService.listar().subscribe({
      next: (data) => {
        this.puestos.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(err?.error?.mensaje || 'No se pudo cargar el listado de puestos.');
      },
    });
  }

  cargarSocios(): void {
    this.socioService.listar().subscribe({
      next: (lista) => {
        this.sociosDisponibles.set(lista);
      },
      error: () => {

      },
    });
  }

  setFiltroEstado(estado: EstadoGeneral | 'TODOS'): void {
    this.filtroEstado.set(estado);
  }

  setFiltroTipo(tipo: TipoPropietario | 'TODOS'): void {
    this.filtroTipo.set(tipo);
  }

  onBusquedaInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.busqueda.set(input.value);
  }

  abrirNuevo(): void {
    this.puestoEditando.set(null);
    this.modalError.set(null);
    this.form.reset({
      correlativo: '',
      nombreModulo: '',
      tipoPropietario: 'SOCIO',
      socioId: null,
      estado: 'ACTIVO',
    });
    this.sincronizarCampoSocio('SOCIO');
    this.modalAbierto.set(true);
  }

  abrirEditar(puesto: PuestoResponse): void {
    this.puestoEditando.set(puesto);
    this.modalError.set(null);
    this.form.reset({
      correlativo: puesto.correlativo,
      nombreModulo: puesto.nombreModulo,
      tipoPropietario: puesto.tipoPropietario,
      socioId: puesto.socioId,
      estado: puesto.estado,
    });
    this.sincronizarCampoSocio(puesto.tipoPropietario);
    this.modalAbierto.set(true);
  }

  cerrarModal(): void {
    if (this.saving()) return;
    this.modalAbierto.set(false);
    this.puestoEditando.set(null);
    this.modalError.set(null);
  }

  guardarPuesto(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.modalError.set(null);
    this.feedbackMsg.set(null);

    const raw = this.form.getRawValue();
    const esSocio = raw.tipoPropietario === 'SOCIO';

    const payload = {
      correlativo: raw.correlativo.trim(),
      nombreModulo: raw.nombreModulo.trim(),
      tipoPropietario: raw.tipoPropietario,
      socioId: esSocio ? raw.socioId : null,
      estado: raw.estado,
    };

    const editando = this.puestoEditando();
    const peticion$ = editando
      ? this.puestoService.actualizar(editando.id, payload)
      : this.puestoService.registrar(payload);

    peticion$.subscribe({
      next: (guardado) => {
        this.saving.set(false);
        this.modalAbierto.set(false);
        this.puestoEditando.set(null);

        if (editando) {
          this.puestos.update((lista) =>
            lista.map((item) => (item.id === guardado.id ? guardado : item)),
          );
          this.feedbackMsg.set(`Puesto "${guardado.correlativo}" actualizado correctamente.`);
        } else {
          this.puestos.update((lista) => [guardado, ...lista]);
          this.feedbackMsg.set(`Puesto "${guardado.correlativo}" registrado correctamente.`);
        }
      },
      error: (err) => {
        this.saving.set(false);
        this.modalError.set(
          err?.error?.mensaje || 'No se pudo guardar el puesto. Verifica los datos.',
        );
      },
    });
  }

  alternarEstado(puesto: PuestoResponse): void {
    if (this.togglingId() !== null) return;

    const nuevoEstado: EstadoGeneral = puesto.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    this.togglingId.set(puesto.id);
    this.feedbackMsg.set(null);
    this.errorMsg.set(null);

    this.puestoService.cambiarEstado(puesto.id, nuevoEstado).subscribe({
      next: (actualizado) => {
        this.togglingId.set(null);
        this.puestos.update((lista) =>
          lista.map((item) => (item.id === actualizado.id ? actualizado : item)),
        );
        this.feedbackMsg.set(
          `Estado del puesto ${actualizado.correlativo} cambiado a ${actualizado.estado}.`,
        );
      },
      error: (err) => {
        this.togglingId.set(null);
        this.errorMsg.set(err?.error?.mensaje || 'No se pudo cambiar el estado del puesto.');
      },
    });
  }
}
