import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MotivoCobroService } from './motivo-cobro.service';
import { MotivoCobroResponse } from './motivo-cobro.model';
import { EstadoGeneral } from '../socios/socio.model';

@Component({
  selector: 'app-motivos-cobro',
  standalone: true,
  imports: [ReactiveFormsModule, DecimalPipe],
  templateUrl: './motivos-cobro.component.html',
  styleUrl: './motivos-cobro.component.css',
})
export class MotivosCobroComponent implements OnInit {
  private readonly motivoService = inject(MotivoCobroService);
  private readonly fb = inject(FormBuilder);

  readonly motivos = signal<MotivoCobroResponse[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly togglingId = signal<number | null>(null);
  readonly errorMsg = signal<string | null>(null);
  readonly feedbackMsg = signal<string | null>(null);

  readonly filtroEstado = signal<EstadoGeneral | 'TODOS'>('TODOS');
  readonly busqueda = signal('');

  readonly modalAbierto = signal(false);
  readonly motivoEditando = signal<MotivoCobroResponse | null>(null);
  readonly modalError = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    descripcion: this.fb.control<string>(''),
    montoSugerido: this.fb.control<number | null>(null, [
      Validators.required,
      Validators.min(0.01),
    ]),
    estado: ['ACTIVO' as EstadoGeneral, [Validators.required]],
  });

  readonly totalCount = computed(() => this.motivos().length);
  readonly activosCount = computed(
    () => this.motivos().filter((m) => m.estado === 'ACTIVO').length,
  );
  readonly inactivosCount = computed(
    () => this.motivos().filter((m) => m.estado === 'INACTIVO').length,
  );

  readonly motivosFiltrados = computed(() => {
    const estadoSel = this.filtroEstado();
    const termino = this.busqueda().trim().toLowerCase();

    return this.motivos().filter((motivo) => {
      if (estadoSel !== 'TODOS' && motivo.estado !== estadoSel) return false;
      if (!termino) return true;

      const desc = (motivo.descripcion || '').toLowerCase();
      return (
        motivo.nombre.toLowerCase().includes(termino) ||
        desc.includes(termino) ||
        motivo.montoSugerido.toString().includes(termino)
      );
    });
  });

  ngOnInit(): void {
    this.cargarMotivos();
  }

  cargarMotivos(): void {
    this.loading.set(true);
    this.errorMsg.set(null);

    this.motivoService.listar().subscribe({
      next: (data) => {
        this.motivos.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(
          err?.error?.mensaje || 'No se pudo cargar el catálogo de motivos de cobro.',
        );
      },
    });
  }

  setFiltroEstado(estado: EstadoGeneral | 'TODOS'): void {
    this.filtroEstado.set(estado);
  }

  onBusquedaInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.busqueda.set(input.value);
  }

  abrirNuevo(): void {
    this.motivoEditando.set(null);
    this.modalError.set(null);
    this.form.reset({
      nombre: '',
      descripcion: '',
      montoSugerido: null,
      estado: 'ACTIVO',
    });
    this.modalAbierto.set(true);
  }

  abrirEditar(motivo: MotivoCobroResponse): void {
    this.motivoEditando.set(motivo);
    this.modalError.set(null);
    this.form.reset({
      nombre: motivo.nombre,
      descripcion: motivo.descripcion || '',
      montoSugerido: motivo.montoSugerido,
      estado: motivo.estado,
    });
    this.modalAbierto.set(true);
  }

  cerrarModal(): void {
    if (this.saving()) return;
    this.modalAbierto.set(false);
    this.motivoEditando.set(null);
    this.modalError.set(null);
  }

  guardarMotivo(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    if (raw.montoSugerido === null || raw.montoSugerido <= 0) {
      this.form.controls.montoSugerido.markAsTouched();
      return;
    }

    this.saving.set(true);
    this.modalError.set(null);
    this.feedbackMsg.set(null);

    const descLimpia = (raw.descripcion || '').trim();
    const payload = {
      nombre: raw.nombre.trim(),
      descripcion: descLimpia ? descLimpia : null,
      montoSugerido: Number(raw.montoSugerido),
      estado: raw.estado,
    };

    const editando = this.motivoEditando();
    const peticion$ = editando
      ? this.motivoService.actualizar(editando.id, payload)
      : this.motivoService.registrar(payload);

    peticion$.subscribe({
      next: (guardado) => {
        this.saving.set(false);
        this.modalAbierto.set(false);
        this.motivoEditando.set(null);

        if (editando) {
          this.motivos.update((lista) =>
            lista.map((item) => (item.id === guardado.id ? guardado : item)),
          );
          this.feedbackMsg.set(`Motivo "${guardado.nombre}" actualizado correctamente.`);
        } else {
          this.motivos.update((lista) => [guardado, ...lista]);
          this.feedbackMsg.set(`Motivo "${guardado.nombre}" registrado correctamente.`);
        }
      },
      error: (err) => {
        this.saving.set(false);
        this.modalError.set(
          err?.error?.mensaje || 'No se pudo guardar el motivo de cobro. Verifica los datos.',
        );
      },
    });
  }

  alternarEstado(motivo: MotivoCobroResponse): void {
    if (this.togglingId() !== null) return;

    const nuevoEstado: EstadoGeneral = motivo.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    this.togglingId.set(motivo.id);
    this.feedbackMsg.set(null);
    this.errorMsg.set(null);

    this.motivoService.cambiarEstado(motivo.id, nuevoEstado).subscribe({
      next: (actualizado) => {
        this.togglingId.set(null);
        this.motivos.update((lista) =>
          lista.map((item) => (item.id === actualizado.id ? actualizado : item)),
        );
        this.feedbackMsg.set(`Estado de "${actualizado.nombre}" cambiado a ${actualizado.estado}.`);
      },
      error: (err) => {
        this.togglingId.set(null);
        this.errorMsg.set(
          err?.error?.mensaje || 'No se pudo cambiar el estado del motivo de cobro.',
        );
      },
    });
  }
}
