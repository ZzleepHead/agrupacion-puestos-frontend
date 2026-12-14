import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SocioService } from './socio.service';
import { EstadoGeneral, SocioResponse } from './socio.model';

@Component({
  selector: 'app-socios',
  standalone: true,
  imports: [ReactiveFormsModule, DatePipe],
  templateUrl: './socios.component.html',
  styleUrl: './socios.component.css',
})
export class SociosComponent implements OnInit {
  private readonly socioService = inject(SocioService);
  private readonly fb = inject(FormBuilder);

  readonly socios = signal<SocioResponse[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly togglingId = signal<number | null>(null);
  readonly errorMsg = signal<string | null>(null);
  readonly feedbackMsg = signal<string | null>(null);

  readonly filtroEstado = signal<EstadoGeneral | 'TODOS'>('TODOS');
  readonly busqueda = signal('');

  readonly modalAbierto = signal(false);
  readonly socioEditando = signal<SocioResponse | null>(null);
  readonly modalError = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    documento: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(20)]],
    nombresApellidos: [
      '',
      [Validators.required, Validators.minLength(3), Validators.maxLength(120)],
    ],
    telefono: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(20)]],
  });

  readonly totalCount = computed(() => this.socios().length);
  readonly activosCount = computed(() => this.socios().filter((s) => s.estado === 'ACTIVO').length);
  readonly inactivosCount = computed(
    () => this.socios().filter((s) => s.estado === 'INACTIVO').length,
  );

  readonly sociosFiltrados = computed(() => {
    const estadoSel = this.filtroEstado();
    const termino = this.busqueda().trim().toLowerCase();

    return this.socios().filter((socio) => {
      const cumpleEstado = estadoSel === 'TODOS' || socio.estado === estadoSel;
      if (!cumpleEstado) return false;

      if (!termino) return true;
      return (
        socio.documento.toLowerCase().includes(termino) ||
        socio.nombresApellidos.toLowerCase().includes(termino) ||
        socio.telefono.toLowerCase().includes(termino)
      );
    });
  });

  ngOnInit(): void {
    this.cargarSocios();
  }

  cargarSocios(): void {
    this.loading.set(true);
    this.errorMsg.set(null);

    this.socioService.listar().subscribe({
      next: (data) => {
        this.socios.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(err?.error?.mensaje || 'No se pudo cargar el padrón de socios.');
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
    this.socioEditando.set(null);
    this.modalError.set(null);
    this.form.reset({
      documento: '',
      nombresApellidos: '',
      telefono: '',
    });
    this.modalAbierto.set(true);
  }

  abrirEditar(socio: SocioResponse): void {
    this.socioEditando.set(socio);
    this.modalError.set(null);
    this.form.reset({
      documento: socio.documento,
      nombresApellidos: socio.nombresApellidos,
      telefono: socio.telefono,
    });
    this.modalAbierto.set(true);
  }

  cerrarModal(): void {
    if (this.saving()) return;
    this.modalAbierto.set(false);
    this.socioEditando.set(null);
    this.modalError.set(null);
  }

  guardarSocio(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.modalError.set(null);
    this.feedbackMsg.set(null);

    const payload = this.form.getRawValue();
    const editando = this.socioEditando();

    const peticion$ = editando
      ? this.socioService.actualizar(editando.id, payload)
      : this.socioService.registrar(payload);

    peticion$.subscribe({
      next: (guardado) => {
        this.saving.set(false);
        this.modalAbierto.set(false);
        this.socioEditando.set(null);

        if (editando) {
          this.socios.update((lista) =>
            lista.map((item) => (item.id === guardado.id ? guardado : item)),
          );
          this.feedbackMsg.set(`Socio "${guardado.nombresApellidos}" actualizado correctamente.`);
        } else {
          this.socios.update((lista) => [guardado, ...lista]);
          this.feedbackMsg.set(`Socio "${guardado.nombresApellidos}" registrado correctamente.`);
        }
      },
      error: (err) => {
        this.saving.set(false);
        this.modalError.set(
          err?.error?.mensaje || 'No se pudo guardar el socio. Revisa los datos ingresados.',
        );
      },
    });
  }

  alternarEstado(socio: SocioResponse): void {
    if (this.togglingId() !== null) return;

    const nuevoEstado: EstadoGeneral = socio.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    this.togglingId.set(socio.id);
    this.feedbackMsg.set(null);
    this.errorMsg.set(null);

    this.socioService.cambiarEstado(socio.id, nuevoEstado).subscribe({
      next: (actualizado) => {
        this.togglingId.set(null);
        this.socios.update((lista) =>
          lista.map((item) => (item.id === actualizado.id ? actualizado : item)),
        );
        this.feedbackMsg.set(
          `Estado de ${actualizado.nombresApellidos} cambiado a ${actualizado.estado}.`,
        );
      },
      error: (err) => {
        this.togglingId.set(null);
        this.errorMsg.set(err?.error?.mensaje || 'No se pudo cambiar el estado del socio.');
      },
    });
  }
}
